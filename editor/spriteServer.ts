import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, resolve } from 'node:path';
import { buildSheetFrames, getAtlasJsonFile, parseAtlasFrames } from './spriteFrames';
import { inspectImageBuffer, parseDataUrlImage } from './spriteImageInfo';
import { SPRITE_BY_FILE, SPRITE_CATALOG } from './spriteMeta';

const MAX_BYTES = 5 * 1024 * 1024;

function sendJson(res: ServerResponse, code: number, body: object): void {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function isLocalAllowed(req: IncomingMessage): boolean {
  const host = req.headers.host ?? '';
  if (!/^127\.0\.0\.1:\d+$/.test(host) || req.socket.remoteAddress !== '127.0.0.1') return false;
  if (req.method !== 'GET' && req.headers.origin !== 'http://' + host) return false;
  return true;
}

function formatLabel(mime: string): string {
  return mime === 'image/webp' ? 'WebP' : mime === 'image/png' ? 'PNG' : mime;
}

function computeFileRevision(path: string): string {
  if (!existsSync(path)) return '';
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function parseExpectedRevision(req: IncomingMessage, bodyValue?: unknown): string | undefined {
  if (typeof bodyValue === 'string' && bodyValue.trim().length > 0) return bodyValue.trim();
  const header = req.headers['x-expected-revision'];
  if (typeof header === 'string' && header.trim().length > 0) return header.trim();
  return undefined;
}

function ensureDirFor(filePath: string): void {
  const dir = dirname(filePath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function removeIfExists(filePath: string): void {
  try {
    if (existsSync(filePath)) unlinkSync(filePath);
  } catch {
    /* Ignorar si ya fue eliminado. */
  }
}

async function readBody(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

function atomicWrite(path: string, data: Buffer): void {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, data, { flag: 'wx' });
    renameSync(temp, path);
  } finally {
    try {
      unlinkSync(temp);
    } catch {
      /* Ya se renombró. */
    }
  }
}

async function callGeminiImageEdit(
  baseBuffer: Buffer,
  mimeType: string,
  prompt: string
): Promise<{ dataUrl: string; mimeType: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('NO_API_KEY');
  const model = process.env.GEMINI_IMAGE_MODEL ?? 'gemini-2.5-flash-image-preview';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: baseBuffer.toString('base64') } }
          ]
        }
      ],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
    })
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`API_ERROR:${response.status}:${text.slice(0, 160)}`);
  }
  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
    }>;
  };
  const part = payload.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) throw new Error('NO_IMAGE_RETURNED');
  const outMime = part.inlineData.mimeType ?? 'image/png';
  return { dataUrl: `data:${outMime};base64,${part.inlineData.data}`, mimeType: outMime };
}

export function createSpriteMiddleware(spritesDir = resolve('public/assets/sprites')) {
  const backupDir = resolve(spritesDir, '.backups');

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!isLocalAllowed(req)) {
      return sendJson(res, 403, { error: 'Solo se admite acceso local' });
    }
    const urlPath = (req.url ?? '/').split('?')[0];

    try {
      // GET /api/sprites -> catalog + live metadata
      if ((urlPath === '/' || urlPath === '') && req.method === 'GET') {
        const items = SPRITE_CATALOG.map((entry) => {
          const full = resolve(spritesDir, entry.file);
          const bak = resolve(backupDir, entry.file);
          const prev = resolve(backupDir, `${entry.file}.prev`);
          const exists = existsSync(full);
          const stat = exists ? statSync(full) : undefined;
          return {
            ...entry,
            exists,
            bytes: stat?.size ?? 0,
            mtimeMs: stat?.mtimeMs ?? 0,
            revision: exists ? computeFileRevision(full) : '',
            hasBackup: existsSync(bak),
            hasPrevious: existsSync(prev)
          };
        });
        return sendJson(res, 200, {
          items,
          hasGeminiKey: Boolean(process.env.GEMINI_API_KEY)
        });
      }

      // Parse /:file or /:file/:action
      const match = /^\/([a-z0-9_.-]+)(?:\/(restore|undo|enhance|frames))?$/.exec(urlPath);
      if (!match) return sendJson(res, 404, { error: 'Sprite desconocido' });
      const [, file, action] = match;
      const entry = SPRITE_BY_FILE.get(file);
      if (!entry) return sendJson(res, 404, { error: 'Sprite no permitido' });

      const targetPath = resolve(spritesDir, entry.file);
      const backupPath = resolve(backupDir, entry.file);
      const prevPath = resolve(backupDir, `${entry.file}.prev`);

      // GET /api/sprites/:file/frames -> frame rects for PNG sheets and atlases
      if (action === 'frames' && req.method === 'GET') {
        const atlasJsonFile = getAtlasJsonFile(entry.file);
        if (atlasJsonFile) {
          const atlasPath = resolve(spritesDir, atlasJsonFile);
          if (!existsSync(atlasPath)) {
            return sendJson(res, 404, { error: `Falta el atlas ${atlasJsonFile}` });
          }
          const json = JSON.parse(readFileSync(atlasPath, 'utf8')) as {
            frames?: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
          };
          return sendJson(res, 200, { atlasJson: atlasJsonFile, frames: parseAtlasFrames(json) });
        }
        return sendJson(res, 200, { atlasJson: null, frames: buildSheetFrames(entry.file) });
      }

      // PUT /api/sprites/:file -> save PNG/WebP atomically with backup
      if (!action && req.method === 'PUT') {
        if (entry.readOnly) {
          return sendJson(res, 403, { error: 'Este recurso es de solo lectura.' });
        }
        const contentType = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
        let buffer: Buffer;
        let declaredMime: string;
        let expectedRevision: string | undefined;
        if (contentType.startsWith('image/')) {
          declaredMime = contentType;
          expectedRevision = parseExpectedRevision(req);
          buffer = await readBody(req, MAX_BYTES);
        } else if (contentType === 'application/json') {
          const raw = await readBody(req, Math.ceil(MAX_BYTES * 1.4));
          let json: { dataUrl?: unknown; expectedRevision?: unknown };
          try {
            json = JSON.parse(raw.toString('utf8')) as { dataUrl?: unknown; expectedRevision?: unknown };
          } catch {
            return sendJson(res, 400, { error: 'JSON de imagen no válido' });
          }
          if (typeof json.dataUrl !== 'string') return sendJson(res, 400, { error: 'Imagen no válida' });
          const parsed = parseDataUrlImage(json.dataUrl);
          if (!parsed) return sendJson(res, 400, { error: 'Imagen dataUrl no válida' });
          declaredMime = parsed.mime;
          expectedRevision = parseExpectedRevision(req, json.expectedRevision);
          buffer = parsed.buffer;
        } else {
          return sendJson(res, 415, { error: 'Formato no soportado (usa PNG o WebP)' });
        }

        if (buffer.length > MAX_BYTES) return sendJson(res, 413, { error: 'Imagen demasiado grande (máx. 5 MB)' });
        if (declaredMime !== entry.mime) {
          return sendJson(res, 400, {
            error: `Formato incompatible: ${entry.file} requiere ${formatLabel(entry.mime)}, pero se recibió ${formatLabel(declaredMime)}.`
          });
        }
        const info = inspectImageBuffer(buffer);
        if (!info) {
          return sendJson(res, 400, {
            error: `El archivo no es un ${formatLabel(entry.mime)} válido o está truncado.`
          });
        }
        if (info.mime !== entry.mime) {
          return sendJson(res, 400, {
            error: `El contenido real es ${formatLabel(info.mime)}, pero ${entry.file} requiere ${formatLabel(entry.mime)}.`
          });
        }
        if (info.width !== entry.width || info.height !== entry.height) {
          return sendJson(res, 400, {
            error: `Dimensiones incompatibles: se esperaba ${entry.width}×${entry.height} px y se recibió ${info.width}×${info.height} px.`
          });
        }

        const currentRevision = computeFileRevision(targetPath);
        if (expectedRevision !== undefined && currentRevision !== expectedRevision) {
          return sendJson(res, 409, {
            code: 'REVISION_CONFLICT',
            currentRevision,
            error: `Conflicto de revisión: ${entry.file} cambió en disco o en otra pestaña. Exporta tu propuesta o recarga la versión del disco antes de guardar.`
          });
        }

        if (existsSync(targetPath)) {
          ensureDirFor(backupPath);
          if (!existsSync(backupPath)) {
            copyFileSync(targetPath, backupPath);
          }
          ensureDirFor(prevPath);
          copyFileSync(targetPath, prevPath);
        }
        atomicWrite(targetPath, buffer);
        const stat = statSync(targetPath);
        return sendJson(res, 200, {
          ok: true,
          mime: info.mime,
          width: info.width,
          height: info.height,
          bytes: stat.size,
          mtimeMs: stat.mtimeMs,
          revision: computeFileRevision(targetPath),
          hasBackup: existsSync(backupPath),
          hasPrevious: existsSync(prevPath)
        });
      }

      // POST /api/sprites/:file/undo -> undo the last replacement only
      if (action === 'undo' && req.method === 'POST') {
        if (entry.readOnly) {
          return sendJson(res, 403, { error: 'Este recurso es de solo lectura.' });
        }
        const raw = await readBody(req, 16 * 1024);
        let body: { expectedRevision?: unknown } = {};
        if (raw.length > 0) {
          try {
            body = JSON.parse(raw.toString('utf8')) as { expectedRevision?: unknown };
          } catch {
            return sendJson(res, 400, { error: 'JSON no válido' });
          }
        }
        const expectedRevision = parseExpectedRevision(req, body.expectedRevision);
        const currentRevision = computeFileRevision(targetPath);
        if (expectedRevision !== undefined && currentRevision !== expectedRevision) {
          return sendJson(res, 409, {
            code: 'REVISION_CONFLICT',
            currentRevision,
            error: `Conflicto de revisión: ${entry.file} cambió en disco o en otra pestaña. Recarga antes de deshacer.`
          });
        }
        if (!existsSync(prevPath)) {
          return sendJson(res, 404, { error: 'No hay un reemplazo anterior para deshacer.' });
        }
        const previous = readFileSync(prevPath);
        atomicWrite(targetPath, previous);
        removeIfExists(prevPath);
        const stat = statSync(targetPath);
        return sendJson(res, 200, {
          ok: true,
          bytes: stat.size,
          mtimeMs: stat.mtimeMs,
          revision: computeFileRevision(targetPath),
          hasBackup: existsSync(backupPath),
          hasPrevious: false
        });
      }

      // POST /api/sprites/:file/restore -> restore original backup
      if (action === 'restore' && req.method === 'POST') {
        if (entry.readOnly) {
          return sendJson(res, 403, { error: 'Este recurso es de solo lectura.' });
        }
        const raw = await readBody(req, 16 * 1024);
        let body: { expectedRevision?: unknown } = {};
        if (raw.length > 0) {
          try {
            body = JSON.parse(raw.toString('utf8')) as { expectedRevision?: unknown };
          } catch {
            return sendJson(res, 400, { error: 'JSON no válido' });
          }
        }
        const expectedRevision = parseExpectedRevision(req, body.expectedRevision);
        const currentRevision = computeFileRevision(targetPath);
        if (expectedRevision !== undefined && currentRevision !== expectedRevision) {
          return sendJson(res, 409, {
            code: 'REVISION_CONFLICT',
            currentRevision,
            error: `Conflicto de revisión: ${entry.file} cambió en disco o en otra pestaña. Recarga antes de restaurar el original.`
          });
        }
        if (!existsSync(backupPath)) return sendJson(res, 404, { error: 'No hay copia original para restaurar' });
        const original = readFileSync(backupPath);
        atomicWrite(targetPath, original);
        removeIfExists(prevPath);
        const stat = statSync(targetPath);
        return sendJson(res, 200, {
          ok: true,
          bytes: stat.size,
          mtimeMs: stat.mtimeMs,
          revision: computeFileRevision(targetPath),
          hasBackup: true,
          hasPrevious: false
        });
      }

      // POST /api/sprites/:file/enhance -> optional Gemini / Nano Banana API enhancement
      if (action === 'enhance' && req.method === 'POST') {
        if (!process.env.GEMINI_API_KEY) {
          return sendJson(res, 501, {
            error: 'GEMINI_API_KEY no está configurada. Usa "Copiar prompt" + "Abrir Nano Banana" e importa la imagen local.'
          });
        }
        const raw = await readBody(req, 64 * 1024);
        const body = raw.length ? (JSON.parse(raw.toString('utf8')) as { prompt?: string }) : {};
        const prompt = (body.prompt?.trim() || entry.nanoPrompt).slice(0, 2000);
        const base = readFileSync(targetPath);
        const result = await callGeminiImageEdit(base, entry.mime, prompt);
        return sendJson(res, 200, result);
      }

      return sendJson(res, 405, { error: 'Método no permitido' });
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, { error: 'Imagen demasiado grande (máx. 5 MB)' });
      }
      if (err instanceof Error && err.message.startsWith('API_ERROR:')) {
        return sendJson(res, 502, { error: 'Error al consultar Nano Banana / Gemini API.' });
      }
      return sendJson(res, 500, { error: 'No se pudo procesar el sprite local.' });
    }
  };
}

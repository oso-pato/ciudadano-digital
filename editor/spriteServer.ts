import { randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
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

function isValidImageBuffer(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return isPng || isWebp;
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
          const exists = existsSync(full);
          const stat = exists ? statSync(full) : undefined;
          return {
            ...entry,
            exists,
            bytes: stat?.size ?? 0,
            mtimeMs: stat?.mtimeMs ?? 0,
            hasBackup: existsSync(bak)
          };
        });
        return sendJson(res, 200, {
          items,
          hasGeminiKey: Boolean(process.env.GEMINI_API_KEY)
        });
      }

      // Parse /:file or /:file/:action
      const match = /^\/([a-z0-9_.-]+)(?:\/(restore|enhance))?$/.exec(urlPath);
      if (!match) return sendJson(res, 404, { error: 'Sprite desconocido' });
      const [, file, action] = match;
      const entry = SPRITE_BY_FILE.get(file);
      if (!entry) return sendJson(res, 404, { error: 'Sprite no permitido' });

      const targetPath = resolve(spritesDir, entry.file);
      const backupPath = resolve(backupDir, entry.file);

      // PUT /api/sprites/:file -> save PNG/WebP atomically with backup
      if (!action && req.method === 'PUT') {
        const contentType = String(req.headers['content-type'] ?? '');
        let buffer: Buffer;
        if (contentType.startsWith('image/')) {
          buffer = await readBody(req, MAX_BYTES);
        } else if (contentType.includes('application/json')) {
          const json = JSON.parse((await readBody(req, MAX_BYTES * 1.4)).toString('utf8')) as {
            dataUrl?: string;
          };
          const b64 = json.dataUrl?.split(',')[1];
          if (!b64) return sendJson(res, 400, { error: 'Imagen no válida' });
          buffer = Buffer.from(b64, 'base64');
        } else {
          return sendJson(res, 415, { error: 'Formato no soportado (usa PNG o WebP)' });
        }

        if (buffer.length > MAX_BYTES) return sendJson(res, 413, { error: 'Imagen demasiado grande (máx. 5 MB)' });
        if (!isValidImageBuffer(buffer)) return sendJson(res, 400, { error: 'El archivo no es un PNG o WebP válido' });

        if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });
        if (existsSync(targetPath) && !existsSync(backupPath)) {
          copyFileSync(targetPath, backupPath);
        }
        atomicWrite(targetPath, buffer);
        const stat = statSync(targetPath);
        return sendJson(res, 200, { ok: true, bytes: stat.size, mtimeMs: stat.mtimeMs, hasBackup: true });
      }

      // POST /api/sprites/:file/restore -> restore original backup
      if (action === 'restore' && req.method === 'POST') {
        if (!existsSync(backupPath)) return sendJson(res, 404, { error: 'No hay copia original para restaurar' });
        const original = readFileSync(backupPath);
        atomicWrite(targetPath, original);
        const stat = statSync(targetPath);
        return sendJson(res, 200, { ok: true, bytes: stat.size, mtimeMs: stat.mtimeMs, hasBackup: true });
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

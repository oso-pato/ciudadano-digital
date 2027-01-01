import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'src');
const MAPS_DIR = join(ROOT, 'src', 'data', 'levelDefs', 'maps');
const MAX_LINES = 300;
const WARN_LINES = 285;
const FORBIDDEN_TS_DIRECTIVE_RE = /@ts-(ignore|nocheck)\b/;

function walk(dir, filter) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...walk(full, filter));
    } else if (filter(full)) {
      results.push(full);
    }
  }
  return results.sort();
}

function countLines(content) {
  if (content.length === 0) return 0;
  const lines = content.split('\n');
  return lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
}

const errors = [];
const warnings = [];

const sourceFiles = walk(SRC_DIR, (p) => /\.(ts|tsx)$/.test(p));
for (const file of sourceFiles) {
  const rel = relative(ROOT, file);
  const content = readFileSync(file, 'utf8');
  const lines = countLines(content);

  if (lines > MAX_LINES) {
    errors.push(`${rel}: ${lines} líneas (límite máximo: ${MAX_LINES})`);
  } else if (lines >= WARN_LINES) {
    warnings.push(`${rel}: ${lines}/${MAX_LINES} líneas (cerca del límite)`);
  }

  const fileLines = content.split('\n');
  for (let i = 0; i < fileLines.length; i += 1) {
    const match = fileLines[i].match(FORBIDDEN_TS_DIRECTIVE_RE);
    if (match) {
      errors.push(`${rel}:${i + 1}: directiva prohibida ${match[0]}`);
    }
  }
}

const mapFiles = walk(MAPS_DIR, (p) => p.endsWith('.json'));
for (const file of mapFiles) {
  const rel = relative(ROOT, file);
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`${rel}: JSON inválido (${message})`);
  }
}

if (warnings.length > 0) {
  console.log(`[check:rules] Advertencias (${warnings.length}):`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
}

if (errors.length > 0) {
  console.error(`[check:rules] Fallos (${errors.length}):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log(
  `[check:rules] OK — ${sourceFiles.length} archivos TS/TSX en src/ (≤${MAX_LINES} líneas, sin @ts-ignore/@ts-nocheck) y ${mapFiles.length} JSON de mapas válidos.`
);

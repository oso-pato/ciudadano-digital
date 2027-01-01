import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const runAll = args.includes('--all');
const baseIndex = args.indexOf('--base');
const baseRef = baseIndex >= 0 ? args[baseIndex + 1] : null;
const explicitFiles = args.filter(
  (arg, i) => arg !== '--dry-run' && arg !== '--all' && arg !== '--base' && i !== baseIndex + 1
);

const CODE_OR_ASSET_RE = /^(editor\/|editor\.html$|src\/|tests\/|public\/|index\.html$|vite\.config\.|tsconfig\.|playwright\.config\.)/;

/** @type {Array<[RegExp, string[]]>} */
const DOMAIN_SPECS = [
  [/^(editor[/.]|src\/data\/levelDefs\/(maps\/|mapSchema))/, ['tests/editor.spec.ts']],
  [/maps\/impuestos/, ['tests/nivel1-polish.spec.ts']],
  [/maps\/derechos_reales/, ['tests/nivel2-polish.spec.ts', 'tests/stamp-press.spec.ts']],
  [/(nivel1|gargoyle|bossroar|taxboss|taxmonster|taxarena|traptextures)/i, [
    'tests/nivel1-onboarding.spec.ts',
    'tests/nivel1-polish.spec.ts'
  ]],
  [/(nivel2|registry|carbon)/i, [
    'tests/nivel2-onboarding.spec.ts',
    'tests/nivel2-polish.spec.ts',
    'tests/carbon-copy.spec.ts'
  ]],
  [/(nivel3|transit|traffic)/i, ['tests/nivel3-transito.spec.ts']],
  [/(nivel4|customs|aduana)/i, ['tests/nivel4-aduana.spec.ts']],
  [/(nivel5|minibus)/i, [
    'tests/nivel5-minibus.spec.ts',
    'tests/nivel5-superficies.spec.ts',
    'tests/nivel5-trafico.spec.ts'
  ]],
  [/(nivel6|salud|ficha|receta)/i, ['tests/nivel6-salud.spec.ts']],
  [/(mobile|touch)/i, ['tests/mobile-controls.spec.ts']],
  [/boost/i, ['tests/boost-pad.spec.ts']],
  [/stamp/i, ['tests/stamp-press.spec.ts']],
  [/slow/i, ['tests/slow-zone-feedback.spec.ts']],
  [/(turno|extra)/i, ['tests/turno-extra.spec.ts']]
];

function git(cmdArgs) {
  return execFileSync('git', cmdArgs, { encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function getChangedFiles() {
  if (explicitFiles.length > 0) return explicitFiles;
  if (baseRef) return git(['diff', '--name-only', baseRef, 'HEAD']);

  const dirty = new Set([
    ...git(['diff', '--name-only']),
    ...git(['diff', '--name-only', '--cached']),
    ...git(['ls-files', '--others', '--exclude-standard'])
  ]);
  if (dirty.size > 0) return [...dirty];

  return git(['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']);
}

function selectSpecs(files) {
  const specs = new Set();
  const directSpecs = files.filter((file) => /^tests\/.*\.spec\.ts$/.test(file) && existsSync(file));
  for (const spec of directSpecs) specs.add(spec);

  for (const file of files) {
    if (/^tests\/.*\.spec\.ts$/.test(file)) continue;
    for (const [pattern, mapped] of DOMAIN_SPECS) {
      if (pattern.test(file)) {
        for (const spec of mapped) {
          if (existsSync(spec)) specs.add(spec);
        }
      }
    }
  }

  if (specs.size === 0 && existsSync('tests/smoke.spec.ts')) {
    specs.add('tests/smoke.spec.ts');
  }

  return [...specs].sort();
}

function main() {
  if (runAll) {
    console.log('[test:changed] --all especificado: ejecutando toda la suite Playwright.');
    if (dryRun) return;
    const res = spawnSync('npx', ['playwright', 'test'], { stdio: 'inherit' });
    process.exit(res.status ?? 1);
  }

  const changed = getChangedFiles();
  const relevant = changed.filter((file) => CODE_OR_ASSET_RE.test(file));

  if (relevant.length === 0) {
    console.log('[test:changed] Sin cambios en código/tests/assets; se omiten pruebas Playwright.');
    return;
  }

  const specs = selectSpecs(relevant);
  console.log(`[test:changed] Archivos relevantes detectados: ${relevant.length}`);
  console.log(`[test:changed] Specs seleccionados (${specs.length}): ${specs.join(', ')}`);

  if (dryRun) return;

  const res = spawnSync('npx', ['playwright', 'test', ...specs], { stdio: 'inherit' });
  process.exit(res.status ?? 1);
}

main();

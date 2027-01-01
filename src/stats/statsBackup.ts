import { z } from 'zod';
import { STATS_ALIAS_MAX, STATS_MAX_RUNS, type StatsRepository, type StatsSnapshot } from './statsTypes';

const runSchema = z.object({
  id: z.string().min(1).max(80),
  levelId: z.string().min(1).max(64),
  difficulty: z.enum(['normal', 'dificil', 'experto']),
  elapsedMs: z.number().finite().nonnegative().max(3_600_000),
  outcome: z.enum(['victory', 'defeat', 'abort']),
  tokens: z.number().finite().nonnegative().max(10_000),
  deaths: z.number().finite().nonnegative().max(10_000),
  recordedAt: z.number().finite().nonnegative(),
  migrated: z.boolean().optional()
});

export const statsBackupSchema = z.object({
  version: z.literal(1),
  alias: z.string().max(STATS_ALIAS_MAX),
  runs: z.array(runSchema).max(STATS_MAX_RUNS),
  currentStreak: z.number().int().nonnegative().max(STATS_MAX_RUNS),
  bestStreak: z.number().int().nonnegative().max(STATS_MAX_RUNS),
  legacyMigrated: z.boolean()
});

export interface StatsBackupResult {
  ok: boolean;
  message: string;
  snapshot?: StatsSnapshot;
}

export function exportStatsBackup(repo: StatsRepository): string {
  return JSON.stringify(repo.load(), null, 2);
}

export function parseStatsBackup(raw: string): StatsBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, message: 'El respaldo no es JSON válido.' };
  }
  const result = statsBackupSchema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, message: 'El respaldo no cumple el contrato de estadísticas.' };
  }
  return { ok: true, message: 'Respaldo válido.', snapshot: result.data };
}

export function importStatsBackup(repo: StatsRepository, raw: string): StatsBackupResult {
  const parsed = parseStatsBackup(raw);
  if (!parsed.ok || !parsed.snapshot) return parsed;
  const previous = repo.load();
  try {
    repo.save(parsed.snapshot);
    const restored = repo.load();
    if (restored.alias !== parsed.snapshot.alias || restored.runs.length !== parsed.snapshot.runs.length) {
      repo.save(previous);
      return { ok: false, message: 'No se pudo guardar el respaldo; se conservaron los datos previos.' };
    }
    return { ok: true, message: 'Respaldo importado.', snapshot: restored };
  } catch {
    repo.save(previous);
    return { ok: false, message: 'No se pudo guardar el respaldo; se conservaron los datos previos.' };
  }
}

export function downloadStatsBackup(json: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ciudadano-digital-stats.json';
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

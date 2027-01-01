import type { MedalKind, TargetTimes } from '../types/game';
import { DIFFICULTY_ORDER, getDifficulty, type DifficultyId } from './difficulty';
import type { PlayerStatsSummary, RunOutcome, StatsLevelKey } from './statsTypes';

export const NEAR_MEDAL_MS = 2000;

export type ImprovementTipKind =
  | 'empty'
  | 'first_record'
  | 'new_pb'
  | 'near_medal'
  | 'tie'
  | 'slower'
  | 'tokens'
  | 'damage'
  | 'retries'
  | 'difficulty'
  | 'next_challenge';

export interface ImprovementTip {
  kind: ImprovementTipKind;
  message: string;
  gapMs?: number;
}

export interface ImprovementRunInput {
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
  elapsedMs: number;
  outcome: RunOutcome;
  tokens?: number;
  deaths?: number;
}

export interface ImprovementTipsInput {
  run?: ImprovementRunInput;
  summary?: PlayerStatsSummary;
  /** Récord previo a esta corrida; con solo resumen, el mejor tiempo actual. */
  personalBestMs?: number | null;
  targetTimes?: TargetTimes;
  expectedTokens?: number;
  priorAttempts?: number;
  otherBests?: Partial<Record<DifficultyId, number>>;
}

export interface ImprovementTipsResult {
  headline: string;
  tips: ImprovementTip[];
}

const MEDAL_LABEL: Record<Exclude<MedalKind, null>, string> = {
  gold: 'Oro',
  silver: 'Plata',
  bronze: 'Bronce'
};

export function formatGapSeconds(ms: number): string {
  return `${(Math.max(0, Math.round(ms)) / 1000).toFixed(2)}s`;
}

export function medalForTime(elapsedMs: number, targets: TargetTimes): MedalKind {
  if (elapsedMs <= targets.goldMs) return 'gold';
  if (elapsedMs <= targets.silverMs) return 'silver';
  if (elapsedMs <= targets.bronzeMs) return 'bronze';
  return null;
}

export function nextMedalGap(
  elapsedMs: number,
  targets: TargetTimes
): { next: Exclude<MedalKind, null>; gapMs: number } | null {
  if (elapsedMs <= targets.goldMs) return null;
  if (elapsedMs <= targets.silverMs) return { next: 'gold', gapMs: elapsedMs - targets.goldMs };
  if (elapsedMs <= targets.bronzeMs) return { next: 'silver', gapMs: elapsedMs - targets.silverMs };
  return { next: 'bronze', gapMs: elapsedMs - targets.bronzeMs };
}

function tip(kind: ImprovementTipKind, message: string, gapMs?: number): ImprovementTip {
  return gapMs === undefined ? { kind, message } : { kind, message, gapMs };
}

function hasHistory(input: ImprovementTipsInput): boolean {
  if (input.run) return true;
  if (typeof input.personalBestMs === 'number' && input.personalBestMs > 0) return true;
  return (input.summary?.attempts ?? 0) > 0;
}

function referenceTime(input: ImprovementTipsInput): number | null {
  if (input.run?.outcome === 'victory') return Math.max(0, Math.round(input.run.elapsedMs));
  if (typeof input.personalBestMs === 'number' && input.personalBestMs > 0) {
    return Math.round(input.personalBestMs);
  }
  return null;
}

function previousBest(input: ImprovementTipsInput): number | null {
  if (typeof input.personalBestMs === 'number' && input.personalBestMs > 0) {
    return Math.round(input.personalBestMs);
  }
  return null;
}

function outcomeTips(input: ImprovementTipsInput): ImprovementTip[] {
  const run = input.run;
  const best = previousBest(input);
  if (!run) {
    if (best === null) {
      return [tip('empty', 'Aún no hay un récord en este nivel. Completa el trámite para fijar tu primer tiempo.')];
    }
    return [tip('next_challenge', `Tu récord actual es ${formatGapSeconds(best)}. Recorta ese tiempo en la siguiente corrida.`)];
  }
  if (run.outcome !== 'victory') {
    if (best === null) {
      return [tip('empty', 'Esta vez no cerraste el trámite y aún no hay récord. Termina el nivel para registrar tu primer tiempo.')];
    }
    return [tip('slower', `Esta vez no cerraste el trámite. Tu récord sigue en ${formatGapSeconds(best)}; inténtalo de nuevo.`)];
  }
  const elapsed = Math.max(0, Math.round(run.elapsedMs));
  if (best === null) {
    return [tip('first_record', `Primer récord: ${formatGapSeconds(elapsed)}. Ya tienes una marca que defender.`)];
  }
  if (elapsed < best) {
    const gapMs = best - elapsed;
    return [tip('new_pb', `Nuevo récord: mejoraste ${formatGapSeconds(gapMs)} respecto a ${formatGapSeconds(best)}.`, gapMs)];
  }
  if (elapsed === best) {
    return [tip('tie', `Empataste tu récord de ${formatGapSeconds(best)}. Un recorte mínimo te pone otra vez al frente.`, 0)];
  }
  const gapMs = elapsed - best;
  return [tip('slower', `Quedaste a ${formatGapSeconds(gapMs)} de tu récord de ${formatGapSeconds(best)}. Recorta ese margen.`, gapMs)];
}

function medalTips(input: ImprovementTipsInput): ImprovementTip[] {
  const targets = input.targetTimes;
  const elapsed = referenceTime(input);
  if (!targets || elapsed === null) return [];
  const gap = nextMedalGap(elapsed, targets);
  if (!gap) {
    return [tip('next_challenge', 'Ya tienes Oro. El siguiente reto es bajar tu propio récord o subir de dificultad.')];
  }
  const from = medalForTime(elapsed, targets);
  const fromLabel = from ? MEDAL_LABEL[from] : 'sin medalla';
  const toLabel = MEDAL_LABEL[gap.next];
  const near = gap.gapMs > 0 && gap.gapMs <= NEAR_MEDAL_MS;
  const kind: ImprovementTipKind = near ? 'near_medal' : 'next_challenge';
  const prefix = near ? 'Estás cerca: ' : '';
  const path = from ? `${fromLabel} → ${toLabel}` : `hacia ${toLabel}`;
  return [tip(kind, `${prefix}Te faltan ${formatGapSeconds(gap.gapMs)} para ${path}.`, gap.gapMs)];
}

function habitTips(input: ImprovementTipsInput): ImprovementTip[] {
  const tips: ImprovementTip[] = [];
  const tokens = input.run?.tokens ?? input.summary?.tokens;
  const deaths = input.run?.deaths ?? input.summary?.deaths ?? 0;
  const expected = input.expectedTokens ?? 0;
  if (typeof tokens === 'number' && (tokens <= 0 || (expected > 0 && tokens < expected))) {
    tips.push(tip('tokens', 'No usaste todas las fichas QR o atajos. Cada token recorta el cronómetro.'));
  }
  if (deaths > 0) {
    const noun = deaths === 1 ? 'baja' : 'bajas';
    tips.push(tip('damage', `Sufriste ${deaths} ${noun}. Evitar daño suele ahorrar más de un segundo.`));
  }
  const attempts = input.priorAttempts ?? Math.max(0, (input.summary?.attempts ?? 0) - (input.run ? 1 : 0));
  if (attempts > 0 && input.run?.outcome !== 'victory') {
    tips.push(tip('retries', `Llevas ${attempts} ${attempts === 1 ? 'intento previo' : 'intentos previos'}. Revisa el tramo donde más tiempo pierdes.`));
  } else if (attempts >= 3 && input.run?.outcome === 'victory' && previousBest(input) !== null) {
    const elapsed = input.run.elapsedMs;
    const best = previousBest(input);
    if (best !== null && elapsed >= best) {
      tips.push(tip('retries', `Van ${attempts} intentos sin mejorar el récord. Cambia la ruta o usa el dash en el tramo lento.`));
    }
  }
  return tips;
}

function difficultyTips(input: ImprovementTipsInput): ImprovementTip[] {
  const difficulty = input.run?.difficulty;
  const others = input.otherBests;
  if (!difficulty || !others) return [];
  const currentBest = previousBest(input) ?? (input.run?.outcome === 'victory' ? input.run.elapsedMs : null);
  const harder = DIFFICULTY_ORDER[DIFFICULTY_ORDER.indexOf(difficulty) + 1];
  const easier = DIFFICULTY_ORDER[DIFFICULTY_ORDER.indexOf(difficulty) - 1];
  const tips: ImprovementTip[] = [];
  if (easier && typeof others[easier] === 'number' && currentBest !== null) {
    const otherMs = others[easier] as number;
    const label = getDifficulty(easier).label;
    if (currentBest > otherMs) {
      tips.push(
        tip(
          'difficulty',
          `En ${label} tu mejor marca es ${formatGapSeconds(otherMs)}; aquí vas ${formatGapSeconds(currentBest - otherMs)} más lento.`,
          currentBest - otherMs
        )
      );
    }
  }
  if (harder && typeof others[harder] !== 'number') {
    const medal = input.targetTimes && currentBest !== null ? medalForTime(currentBest, input.targetTimes) : null;
    if (medal === 'gold' || medal === 'silver') {
      tips.push(
        tip('difficulty', `Cuando el ritmo se sienta estable, prueba ${getDifficulty(harder).label} en este mismo nivel.`)
      );
    }
  } else if (harder && typeof others[harder] === 'number') {
    tips.push(
      tip(
        'difficulty',
        `Ya corriste ${getDifficulty(harder).label}: tu marca allí es ${formatGapSeconds(others[harder] as number)}.`
      )
    );
  }
  return tips;
}

function nextChallengeTip(input: ImprovementTipsInput): ImprovementTip {
  const difficulty = input.run?.difficulty ?? 'normal';
  const elapsed = referenceTime(input);
  const targets = input.targetTimes;
  if (elapsed !== null && targets) {
    const gap = nextMedalGap(elapsed, targets);
    if (gap) {
      const current = medalForTime(elapsed, targets);
      const fromLabel = current ? MEDAL_LABEL[current] : 'sin medalla';
      return tip(
        'next_challenge',
        `Reto siguiente: recorta ${formatGapSeconds(gap.gapMs)} y sube de ${fromLabel} a ${MEDAL_LABEL[gap.next]}.`,
        gap.gapMs
      );
    }
  }
  const harder = DIFFICULTY_ORDER[DIFFICULTY_ORDER.indexOf(difficulty) + 1];
  if (harder) {
    return tip('next_challenge', `Reto siguiente: iguala tu Oro y luego corre ${getDifficulty(harder).label}.`);
  }
  return tip('next_challenge', 'Reto siguiente: baja tu récord en Experto, aunque sea unas centésimas.');
}

export function buildImprovementTips(input: ImprovementTipsInput = {}): ImprovementTipsResult {
  if (!hasHistory(input)) {
    const empty = tip('empty', 'Aún no hay tiempos. Completa un nivel para ver tu primera sugerencia.');
    const start = tip('next_challenge', 'Empieza en Normal y busca la medalla de Bronce.');
    return { headline: empty.message, tips: [empty, start] };
  }
  const tips = [...outcomeTips(input), ...medalTips(input), ...habitTips(input), ...difficultyTips(input)];
  const challenge = nextChallengeTip(input);
  if (!tips.some((item) => item.kind === 'next_challenge' && item.message === challenge.message)) {
    tips.push(challenge);
  }
  return { headline: tips[0]?.message ?? challenge.message, tips };
}

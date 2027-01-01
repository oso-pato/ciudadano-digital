import { expect, test, type Page } from '@playwright/test';
import {
  NEAR_MEDAL_MS,
  buildImprovementTips,
  formatGapSeconds,
  nextMedalGap
} from '../src/stats/improvementTips';

const TARGETS = { goldMs: 28000, silverMs: 42000, bronzeMs: 65000 };

async function openMenu(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  return errors;
}

function kinds(result: ReturnType<typeof buildImprovementTips>): string[] {
  return result.tips.map((item) => item.kind);
}

test.describe('ST2 · Motor de sugerencias para mejorar tiempos', () => {
  test('sin datos aún invita a completar el primer nivel', () => {
    const result = buildImprovementTips();
    expect(result.headline).toContain('Aún no hay tiempos');
    expect(kinds(result)).toEqual(['empty', 'next_challenge']);
    expect(result.tips[1]?.message).toContain('Bronce');
  });

  test('primer récord celebra la marca y marca la brecha de medalla', () => {
    const result = buildImprovementTips({
      run: {
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 50000,
        outcome: 'victory',
        tokens: 2,
        deaths: 0
      },
      personalBestMs: null,
      targetTimes: TARGETS
    });
    expect(kinds(result)).toContain('first_record');
    expect(result.headline).toContain('Primer récord');
    expect(result.headline).toContain('50.00s');
    const medal = result.tips.find((item) => item.gapMs === 8000);
    expect(medal?.message).toContain('8.00s');
    expect(medal?.message).toContain('Bronce');
  });

  test('nuevo PB informa la mejora exacta en segundos', () => {
    const result = buildImprovementTips({
      run: {
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 40000,
        outcome: 'victory',
        tokens: 3,
        deaths: 0
      },
      personalBestMs: 41200,
      targetTimes: TARGETS
    });
    const pb = result.tips.find((item) => item.kind === 'new_pb');
    expect(pb?.gapMs).toBe(1200);
    expect(pb?.message).toContain('1.20s');
    expect(result.headline).toContain('Nuevo récord');
  });

  test('cerca de medalla avisa la distancia corta hacia Plata', () => {
    const elapsedMs = TARGETS.silverMs + 840;
    expect(elapsedMs - TARGETS.silverMs).toBeLessThanOrEqual(NEAR_MEDAL_MS);
    const result = buildImprovementTips({
      run: {
        levelId: 'derechos_reales',
        difficulty: 'normal',
        elapsedMs,
        outcome: 'victory',
        tokens: 1,
        deaths: 0
      },
      personalBestMs: 50000,
      targetTimes: TARGETS
    });
    const near = result.tips.find((item) => item.kind === 'near_medal');
    expect(near?.gapMs).toBe(840);
    expect(near?.message).toContain('0.84s');
    expect(near?.message).toContain('Bronce → Plata');
  });

  test('empate y tiempo más lento comparan contra el récord personal', () => {
    const tie = buildImprovementTips({
      run: {
        levelId: 'transito',
        difficulty: 'dificil',
        elapsedMs: 36000,
        outcome: 'victory',
        tokens: 2,
        deaths: 0
      },
      personalBestMs: 36000,
      targetTimes: TARGETS
    });
    expect(kinds(tie)).toContain('tie');
    expect(tie.headline).toContain('Empataste');

    const slower = buildImprovementTips({
      run: {
        levelId: 'transito',
        difficulty: 'dificil',
        elapsedMs: 37500,
        outcome: 'victory',
        tokens: 2,
        deaths: 0
      },
      personalBestMs: 36000,
      targetTimes: TARGETS
    });
    const gap = slower.tips.find((item) => item.kind === 'slower');
    expect(gap?.gapMs).toBe(1500);
    expect(gap?.message).toContain('1.50s');
  });

  test('avisa tokens, daño, reintentos y compara dificultades', () => {
    const result = buildImprovementTips({
      run: {
        levelId: 'aduana',
        difficulty: 'normal',
        elapsedMs: 27000,
        outcome: 'victory',
        tokens: 0,
        deaths: 2
      },
      personalBestMs: 26000,
      targetTimes: TARGETS,
      expectedTokens: 3,
      priorAttempts: 4,
      otherBests: { dificil: 30000 }
    });
    expect(kinds(result)).toEqual(expect.arrayContaining(['slower', 'tokens', 'damage', 'retries', 'difficulty']));
    expect(result.tips.some((item) => item.message.includes('fichas QR'))).toBe(true);
    expect(result.tips.some((item) => item.message.includes('2 bajas'))).toBe(true);
    expect(result.tips.some((item) => item.message.includes('Difícil'))).toBe(true);
    expect(result.tips.some((item) => item.kind === 'next_challenge')).toBe(true);
  });

  test('el resumen por nivel cubre derrota, Oro y formato de segundos', () => {
    expect(formatGapSeconds(1234)).toBe('1.23s');
    expect(nextMedalGap(27000, TARGETS)).toBeNull();
    expect(nextMedalGap(43000, TARGETS)).toEqual({ next: 'silver', gapMs: 1000 });
    expect(nextMedalGap(40000, TARGETS)).toEqual({ next: 'gold', gapMs: 12000 });

    const defeat = buildImprovementTips({
      run: {
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 12000,
        outcome: 'defeat',
        tokens: 0,
        deaths: 3
      },
      personalBestMs: 31000,
      priorAttempts: 2,
      targetTimes: TARGETS
    });
    expect(defeat.headline).toContain('no cerraste el trámite');
    expect(kinds(defeat)).toEqual(expect.arrayContaining(['slower', 'tokens', 'damage', 'retries']));

    const goldSummary = buildImprovementTips({
      summary: {
        alias: 'Ana',
        attempts: 6,
        victories: 4,
        defeats: 2,
        deaths: 1,
        tokens: 8,
        currentStreak: 2,
        bestStreak: 3,
        totalPlayMs: 180000
      },
      personalBestMs: 25000,
      targetTimes: TARGETS
    });
    expect(goldSummary.headline).toContain('25.00s');
    expect(goldSummary.tips.some((item) => item.message.includes('Oro'))).toBe(true);
  });

  test('el menú arranca sin errores de consola tras añadir el motor', async ({ page }) => {
    const errors = await openMenu(page);
    const scene = await page.evaluate(() => window.__GAME_DEBUG__?.scene);
    expect(scene).toBe('MenuScene');
    expect(errors).toEqual([]);
  });
});

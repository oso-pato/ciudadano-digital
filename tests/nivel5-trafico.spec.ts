import { expect, test } from '@playwright/test';
import { MINIBUS_CONFIG as config, MINIBUS_LEVEL } from '../src/data/levelDefs/minibus';
import { MinibusRun } from '../src/entities/MinibusRun';

test('la carrocería detecta un cruce lateral completo entre cuadros y un solo impacto', () => {
  const taxi = config.vehicles[0];
  const run = new MinibusRun({
    ...config, vehicles: [{ ...taxi, y: config.startY - 50 }],
    potholes: [], signals: [], barriers: [], cones: [], retenes: [], tokens: [], drinks: []
  });
  run.x = config.lanes[0];
  run.laneIndex = 2;
  run.update(300);
  expect(run.x).toBeGreaterThan(config.lanes[1] + 48);
  expect(run.traffic.hits).toBe(1);
  run.moveLane(-1);
  for (let i = 0; i < 80; i++) run.update(16);
  expect(run.traffic.hits).toBe(1);
  expect(run.traffic.dodged).toBe(0);
  expect(run.hp).toBe(config.maxHp - 1);
  expect(run.consumeEvents().filter(e => e.type === 'collision')).toHaveLength(1);
});

test('sin turbo ni coimas queda una ruta limpia de plata con los cuatro rivales', () => {
  for (const step of [8, 16, 33, 50]) {
    const run = new MinibusRun(config);
    const warnings = new Set<number>();
    while (run.status === 'playing' && run.traffic.clock < 25000) {
      if (run.duel.active) {
        if (run.duel.phase === 'dodge') run.moveLane(run.duel.side);
        else if (run.duel.phase === 'counter') run.pressHorn();
        run.update(step);
        continue;
      }
      const y = run.y;
      // Recorrer los verdes y pasar por fuera de los tres retenes.
      const lane = y > 3940 ? 1 : y > 3500 ? 0 : y > 3060 ? 1 : y > 2170 ? 2 :
        y > 1320 ? 0 : y > 1170 ? 2 : y > 930 ? 1 : 0;
      if (run.laneIndex !== lane) run.moveLane(lane < run.laneIndex ? -1 : 1);
      run.update(step);
      for (const car of run.traffic.vehicles) {
        if (car.warning) warnings.add(car.def.y);
        if (car.turn > 0 && !warnings.has(car.def.y)) throw Error('Giro sin intermitente');
      }
    }
    expect(run.status).toBe('victory');
    expect(run.hp).toBe(config.maxHp);
    expect(run.greenStreak).toBe(6);
    expect(run.bribes).toBe(0);
    expect(run.traffic.dodged).toBe(config.vehicles.length);
    expect(run.elapsedMs).toBeGreaterThan(MINIBUS_LEVEL.targetTimes.goldMs);
    expect(run.elapsedMs).toBeLessThanOrEqual(MINIBUS_LEVEL.targetTimes.silverMs);
  }
});

test('dos esquivas y dos contraataques reanudan el mismo viaje sin gastar turbo ni cambiar de carril', () => {
  const run = new MinibusRun({ ...config, startY: config.duel.y + 1,
    signals: [], cones: [], barriers: [], vehicles: [], retenes: [], tokens: [], drinks: [], potholes: [] });
  run.update(16);
  run.update(config.duel.readyMs);
  for (const direction of config.duel.dodges) {
    expect(run.duel.phase).toBe('dodge');
    run.pressHorn();
    expect(run.duel.phase).toBe('dodge');
    run.moveLane(direction);
    expect(run.duel.phase).toBe('counter');
    run.pressHorn();
    run.pressHorn();
    run.update(config.duel.reactionMs);
  }
  expect(run.duel.phase).toBe('won');
  run.update(config.duel.reactionMs);
  expect(run.duel.hits).toBe(2);
  expect(run.duel.phase).toBe('done');
  expect(run.traffic.clock).toBe(16);
  expect(run.turboReadyRatio).toBe(1);
  expect(run.laneIndex).toBe(1);
  run.update(16);
  expect(run.traffic.clock).toBe(32);
});

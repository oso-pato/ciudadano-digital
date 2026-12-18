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

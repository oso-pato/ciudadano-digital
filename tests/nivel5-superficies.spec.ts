import { MinibusCrossings } from '../src/entities/MinibusCrossings';
import { test, expect } from '@playwright/test';
import { MINIBUS_CONFIG } from '../src/data/levelDefs/minibus';
import { MinibusHazards } from '../src/entities/MinibusHazards';
import { MinibusDrinks } from '../src/entities/MinibusDrinks';

test('las franjas detectan la entrada lateral, pero solo una vez y nunca después de salir', () => {
  const strips = MINIBUS_CONFIG.potholes.filter(def => def.lengthPx);
  expect(strips.map(s => s.kind)).toEqual(expect.arrayContaining(['asphalt', 'calamina']));
  for (const strip of strips) {
    const { lane, y, slowMs } = strip;
    const half = strip.lengthPx! / 2;
    const otherLane = (lane + 1) % MINIBUS_CONFIG.lanes.length;
    const road = new MinibusHazards([strip]);
    expect(road.update(25, y + half + 2, y + half - 2, otherLane, false)).toBeUndefined();
    expect(road.update(25, y + 5, y, lane, false)?.surface).toBe(strip.kind);
    expect(road.slowMs).toBe(slowMs);
    expect(road.update(25, y, y - 5, lane, false)).toBeUndefined();
    expect(road.slowMs).toBe(slowMs - 25);
    expect(road.breakActive()).toBe(true);
    expect(road.breakActive()).toBe(false);
    expect(road.slowMs).toBe(0);
    expect(road.broken).toBe(1);
    const avoided = new MinibusHazards([strip]);
    avoided.update(50, y, y - half - 1, otherLane, false);
    expect(avoided.update(16, y - half - 1, y - half - 4, lane, false)).toBeUndefined();
    expect(avoided.slowMs).toBe(0);
  }
});

test('el turbo atraviesa cualquier superficie sin aplicar ralentización siquiera durante un cuadro', () => {
  for (const def of MINIBUS_CONFIG.potholes) {
    const road = new MinibusHazards([def]);
    const event = road.update(16, def.y + 100, def.y - 100, def.lane, true);
    expect(event?.broken).toBe(true);
    expect(road.broken).toBe(1);
    expect(road.slowMs).toBe(0);
    expect(road.notice).toBe('');
    expect(road.update(16, def.y, def.y - 4, def.lane, false)).toBeUndefined();
  }
});

test('cada marca derrapa en su sentido inicial y conserva la trayectoria al variar delta', () => {
  for (const beer of MINIBUS_CONFIG.drinks) {
    const single = new MinibusDrinks([beer]);
    const stepped = new MinibusDrinks([beer]);
    for (const drinks of [single, stepped]) drinks.cross(beer.y, beer.lane, 0);
    for (let eighth = 1; eighth <= 8; eighth++) {
      single.tick(beer.durationMs / 8);
      for (let i = 0; i < 15; i++) stepped.tick(beer.durationMs / 120);
      expect(stepped.drift).toBeCloseTo(single.drift, 6);
      if (eighth === 1) expect(single.drift).toBe(beer.driftPx * beer.skidDirection);
      if (eighth === 3) expect(single.drift).toBe(-beer.driftPx * beer.skidDirection);
    }
    expect(stepped.skidNotice).toBe('');
    expect(stepped.inverted).toBe(false);
  }
});

test('un cruce anterior al inicio no se cobra y un frenazo no consume el derrape restante', () => {
  const [first, second] = MINIBUS_CONFIG.crossings;
  const crossings = new MinibusCrossings({ ...MINIBUS_CONFIG, startY: first.y - 1 });
  expect(crossings.approach(first.y - 5, first.lane)).toBeUndefined();
  expect(crossings.approach(second.y + second.stopPx, second.lane)).toBe(second);
  expect(crossings.stops).toBe(1);
  const drinks = new MinibusDrinks(MINIBUS_CONFIG.drinks);
  const beer = MINIBUS_CONFIG.drinks[0];
  drinks.cross(beer.y, beer.lane, 0);
  drinks.tick(crossings.tick(second.brakeMs + 50));
  expect(drinks.remainingMs).toBe(beer.durationMs - 50);
});

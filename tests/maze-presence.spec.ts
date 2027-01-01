import { expect, test } from '@playwright/test';
import { build } from 'vite';
import {
  describeMaze, WebSocketPresenceStub, type MazeObservation, type MazePacket
} from '../src/stats/mazePresence';

const scope = { levelId: 'laberinto-impuestos', difficulty: 'normal' } as const;
const packet = (...observations: MazeObservation[]): MazePacket => ({ ...scope, version: 1, observations });
const ana = packet(
  { kind: 'visit', playerId: 'ana', roomId: 'archivo', from: 'entrada', step: 1 },
  { kind: 'hint', playerId: 'ana', roomId: 'archivo', text: 'Sigue las carpetas verdes' }
);
const luis = packet(
  { kind: 'visit', playerId: 'luis', roomId: 'salida', from: 'archivo', step: 2 },
  { kind: 'exit', playerId: 'luis', roomId: 'salida' }
);
const fork = packet(
  { kind: 'visit', playerId: 'ana', roomId: 'patio', from: 'entrada', step: 1 },
  { kind: 'visit', playerId: 'ana', roomId: 'entrada', step: 0 }
);

test('réplicas desconectadas convergen al intercambiar recorridos, pistas y salidas', async () => {
  const a = new WebSocketPresenceStub();
  const b = new WebSocketPresenceStub();
  const left = await a.merge(scope, ana);
  await b.merge(scope, fork);
  const right = await b.merge(scope, luis);
  const result = await a.merge(scope, right);
  expect(await b.merge(scope, left)).toEqual(result);
  expect(await a.merge(scope, right)).toEqual(result);
  const map = describeMaze(result);
  expect(map.rooms).toEqual(['archivo', 'entrada', 'patio', 'salida']);
  expect(map.edges).toHaveLength(3);
  expect(map.edges).toContainEqual({ from: 'archivo', to: 'salida' });
  expect(map.players).toEqual([
    { playerId: 'ana', position: { step: 1, roomId: 'patio' }, visited: ['archivo', 'entrada', 'patio'] },
    { playerId: 'luis', position: { step: 2, roomId: 'salida' }, visited: ['archivo', 'salida'] }
  ]);
  expect(map.hints).toEqual([ana.observations[1]]);
  expect(map.exits).toEqual([luis.observations[1]]);
  result.observations.length = 0;
  expect(await a.read(scope)).toEqual(await b.read(scope));
});

test('dos pestañas guardan a la vez y recuperan el progreso tras recargar sin conexión', async ({ context, page }) => {
  const compiled = await build({
    configFile: false, logLevel: 'error', publicDir: false,
    build: { write: false, lib: { entry: 'src/stats/mazePresence.ts', formats: ['es'], fileName: 'presence' } }
  });
  const bundle = Array.isArray(compiled) ? compiled[0] : compiled;
  if (!('output' in bundle)) throw new Error('La compilación sigue en modo observación');
  const output = bundle.output[0];
  if (output.type !== 'chunk') throw new Error('Falta el módulo de presencia');
  await context.route('**/maze-test', route => route.fulfill({
    contentType: 'text/html', body: '<link rel="icon" href="data:,"><title>Prueba de presencia</title>'
  }));
  await context.route('**/maze-test.js', route => route.fulfill({ contentType: 'text/javascript', body: output.code }));
  const other = await context.newPage();
  const errors: string[] = [];
  const requests: string[] = [];
  for (const tab of [page, other]) {
    tab.on('pageerror', err => errors.push(err.message));
    tab.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    tab.on('websocket', ws => requests.push(ws.url()));
    tab.on('request', req => { if (!new URL(req.url()).pathname.startsWith('/maze-test')) requests.push(req.url()); });
    await tab.goto('/maze-test');
  }
  const modulePath = '/maze-test.js';
  const save = async ({ data, path }: { data: MazePacket; path: string }) => {
    const { LocalMazePresence }: typeof import('../src/stats/mazePresence') = await import(path);
    return new LocalMazePresence().merge(data, data);
  };
  await context.setOffline(true);
  await Promise.all([page.evaluate(save, { data: ana, path: modulePath }), other.evaluate(save, { data: luis, path: modulePath })]);
  await page.reload();
  const recovered = await page.evaluate(async ({ path, scope, ana }) => {
    const { LocalMazePresence }: typeof import('../src/stats/mazePresence') = await import(path);
    const local = new LocalMazePresence();
    const rejected: boolean[] = [];
    for (const bad of [{ ...ana, levelId: 'otro' }, { ...ana, observations: [...ana.observations, {}] }]) {
      try { await local.merge(scope, bad as MazePacket); rejected.push(false); }
      catch { rejected.push(true); }
    }
    return {
      saved: await local.read(scope), different: await local.read({ ...scope, difficulty: 'dificil' }),
      otherMaze: await local.read({ ...scope, levelId: 'otro' }), rejected
    };
  }, { path: modulePath, scope, ana });
  expect(recovered.saved.observations).toHaveLength(4);
  expect(recovered.saved.observations).toEqual(expect.arrayContaining([...ana.observations, ...luis.observations]));
  expect(recovered.different.observations).toEqual([]);
  expect(recovered.otherMaze.observations).toEqual([]);
  expect(recovered.rejected).toEqual([true, true]);
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

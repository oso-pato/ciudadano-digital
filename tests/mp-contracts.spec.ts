import { expect, test } from '@playwright/test';
import {
  confirmBrowserNick,
  loadBrowserIdentity,
  MP_IDENTITY_STORAGE_KEY,
  saveSessionToken,
  validateNick
} from '../src/multiplayer/identityStore';
import {
  parseClientMessage,
  parseServerMessage
} from '../src/multiplayer/mpProtocol';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    }
  };
}

test('valida y normaliza nicks con tildes, espacios simples y límites de longitud', () => {
  expect(validateNick('  Ana   Pérez  ')).toEqual({ ok: true, nick: 'Ana Pérez' });
  expect(validateNick('ab').ok).toBe(false);
  expect(validateNick('NombreDemasiadoLargo123').ok).toBe(false);
  expect(validateNick('mal<script>').ok).toBe(false);
  expect(validateNick('Ciudadano_01').ok).toBe(true);
});

test('persiste deviceId, nick confirmado y sessionToken ante recargas y JSON corrupto', () => {
  const store = createMemoryStorage();
  const initial = loadBrowserIdentity(store);
  expect(initial.deviceId.length).toBeGreaterThanOrEqual(8);
  expect(initial.nickConfirmed).toBe(false);

  const confirmed = confirmBrowserNick('  Marco_LP  ', store);
  expect(confirmed.ok).toBe(true);
  if (confirmed.ok) {
    expect(confirmed.identity.nick).toBe('Marco_LP');
    expect(confirmed.identity.deviceId).toBe(initial.deviceId);
  }

  saveSessionToken('tok-abc-123', store);
  const reloaded = loadBrowserIdentity(store);
  expect(reloaded.nick).toBe('Marco_LP');
  expect(reloaded.nickConfirmed).toBe(true);
  expect(reloaded.sessionToken).toBe('tok-abc-123');

  // JSON corrupto no rompe la carga
  store.setItem(MP_IDENTITY_STORAGE_KEY, '{corrupto');
  const recovered = loadBrowserIdentity(store);
  expect(recovered.nickConfirmed).toBe(false);
  expect(recovered.deviceId.length).toBeGreaterThanOrEqual(8);
});

test('valida paquetes cliente/servidor del protocolo multijugador y rechaza entradas inválidas', () => {
  const hello = parseClientMessage(
    JSON.stringify({ type: 'hello', nick: '  Sofía  ', deviceId: 'dev-12345678' })
  );
  expect(hello).toEqual({ type: 'hello', nick: 'Sofía', deviceId: 'dev-12345678' });

  expect(parseClientMessage('no-es-json')).toBeNull();
  expect(parseClientMessage(JSON.stringify({ type: 'hello', nick: 'x', deviceId: '123' }))).toBeNull();
  expect(parseClientMessage(JSON.stringify({ type: 'move', x: 10, y: 20 }))).toBeNull();

  const snapshot = parseServerMessage(
    JSON.stringify({
      type: 'snapshot',
      serverNow: 12345,
      roomId: 'laberinto-1',
      totalPlayers: 42,
      finishedCount: 3,
      players: [
        {
          id: 'p1',
          nick: 'Sofía',
          x: 120,
          y: 300,
          vx: 0,
          vy: 0,
          facing: 1,
          roomCell: 'A1',
          progressPct: 14,
          finished: false
        }
      ],
      signals: [],
      winners: [{ rank: 1, playerId: 'p9', nick: 'Carlos', elapsedMs: 41200 }]
    })
  );
  expect(snapshot?.type).toBe('snapshot');
});

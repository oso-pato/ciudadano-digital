import { getLocalStatsRepository } from '../stats/statsStore';
import { MpNickSchema, normalizeNick } from './mpProtocol';

export const MP_IDENTITY_STORAGE_KEY = 'ciudadano_digital_mp_identity_v1';

export interface BrowserIdentity {
  deviceId: string;
  nick: string;
  nickConfirmed: boolean;
  sessionToken?: string;
}

export interface NickValidationResult {
  ok: boolean;
  nick?: string;
  error?: string;
}

function createDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const part = () => Math.random().toString(36).slice(2, 10);
  return `dev-${Date.now().toString(36)}-${part()}`;
}

export function suggestDefaultNick(): string {
  const num = 100 + Math.floor(Math.random() * 900);
  return `Ciudadano-${num}`;
}

export function validateNick(raw: string): NickValidationResult {
  const parsed = MpNickSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Nick inválido' };
  }
  return { ok: true, nick: parsed.data };
}

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadBrowserIdentity(storage?: Storage): BrowserIdentity {
  const store = getStorage(storage);
  if (store) {
    try {
      const raw = store.getItem(MP_IDENTITY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BrowserIdentity>;
        if (typeof parsed.deviceId === 'string' && parsed.deviceId.length >= 8) {
          const check = typeof parsed.nick === 'string' ? validateNick(parsed.nick) : { ok: false };
          return {
            deviceId: parsed.deviceId,
            nick: check.ok && check.nick ? check.nick : suggestDefaultNick(),
            nickConfirmed: Boolean(parsed.nickConfirmed && check.ok),
            sessionToken: typeof parsed.sessionToken === 'string' ? parsed.sessionToken : undefined
          };
        }
      }
    } catch {
      // Fallback a identidad nueva si localStorage está corrupto
    }
  }
  const created: BrowserIdentity = {
    deviceId: createDeviceId(),
    nick: suggestDefaultNick(),
    nickConfirmed: false
  };
  saveBrowserIdentity(created, storage);
  return created;
}

export function saveBrowserIdentity(identity: BrowserIdentity, storage?: Storage): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.setItem(MP_IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignorar errores de cuota en modo privado
  }
}

export function confirmBrowserNick(
  rawNick: string,
  storage?: Storage
): { ok: true; identity: BrowserIdentity } | { ok: false; error: string } {
  const check = validateNick(rawNick);
  if (!check.ok || !check.nick) {
    return { ok: false, error: check.error ?? 'Nick inválido' };
  }
  const current = loadBrowserIdentity(storage);
  const updated: BrowserIdentity = {
    ...current,
    nick: normalizeNick(check.nick),
    nickConfirmed: true
  };
  saveBrowserIdentity(updated, storage);
  if (!storage && typeof window !== 'undefined') {
    getLocalStatsRepository().setAlias(updated.nick);
  }
  return { ok: true, identity: updated };
}

export function saveSessionToken(token: string | undefined, storage?: Storage): BrowserIdentity {
  const current = loadBrowserIdentity(storage);
  const updated: BrowserIdentity = { ...current, sessionToken: token };
  saveBrowserIdentity(updated, storage);
  return updated;
}

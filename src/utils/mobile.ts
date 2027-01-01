export type MobileModePreference = 'auto' | 'on' | 'off';

const MOBILE_MODE_KEY = 'cd_mobile_mode_v1';
const AUTO_SHOOT_KEY = 'cd_mobile_autoshoot_v1';

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jumpQueued: boolean;
  dashQueued: boolean;
  autoShoot: boolean;
}

const touchState: TouchInputState = {
  left: false,
  right: false,
  jumpQueued: false,
  dashQueued: false,
  autoShoot: false
};

export function getTouchInputState(): Readonly<TouchInputState> {
  return touchState;
}

export function setTouchMove(left: boolean, right: boolean): void {
  touchState.left = left;
  touchState.right = right;
}

export function queueTouchJump(): void {
  touchState.jumpQueued = true;
}

export function queueTouchDash(): void {
  touchState.dashQueued = true;
}

export function consumeTouchJump(): boolean {
  const queued = touchState.jumpQueued;
  touchState.jumpQueued = false;
  return queued;
}

export function consumeTouchDash(): boolean {
  const queued = touchState.dashQueued;
  touchState.dashQueued = false;
  return queued;
}

export function setAutoShootActive(active: boolean): void {
  touchState.autoShoot = active;
}

export function resetTouchInput(): void {
  touchState.left = false;
  touchState.right = false;
  touchState.jumpQueued = false;
  touchState.dashQueued = false;
  touchState.autoShoot = false;
}

function readQueryMobileOverride(): MobileModePreference | null {
  try {
    const value = new URLSearchParams(window.location.search).get('mobile');
    if (value === '1' || value === 'true' || value === 'on') return 'on';
    if (value === '0' || value === 'false' || value === 'off') return 'off';
  } catch {
    // Ignorar entorno sin location válido
  }
  return null;
}

export function getMobileModePreference(): MobileModePreference {
  const override = readQueryMobileOverride();
  if (override) return override;
  try {
    const saved = window.localStorage.getItem(MOBILE_MODE_KEY);
    if (saved === 'on' || saved === 'off' || saved === 'auto') return saved;
  } catch {
    // localStorage opcional
  }
  return 'auto';
}

export function setMobileModePreference(mode: MobileModePreference): void {
  try {
    window.localStorage.setItem(MOBILE_MODE_KEY, mode);
  } catch {
    // localStorage opcional
  }
}

export function cycleMobileModePreference(): MobileModePreference {
  const current = getMobileModePreference();
  const next: MobileModePreference =
    current === 'auto' ? 'on' : current === 'on' ? 'off' : 'auto';
  setMobileModePreference(next);
  return next;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints > 0 : false;
  const hasOntouch = 'ontouchstart' in window;
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return maxTouch || hasOntouch || coarsePointer;
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function isMobileControlsEnabled(): boolean {
  const pref = getMobileModePreference();
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return isTouchDevice();
}

export function isAutoShootPreferenceEnabled(): boolean {
  try {
    const saved = window.localStorage.getItem(AUTO_SHOOT_KEY);
    if (saved === 'off') return false;
  } catch {
    // localStorage opcional
  }
  return true;
}

export function toggleAutoShootPreference(): boolean {
  const next = !isAutoShootPreferenceEnabled();
  try {
    window.localStorage.setItem(AUTO_SHOOT_KEY, next ? 'on' : 'off');
  } catch {
    // localStorage opcional
  }
  return next;
}

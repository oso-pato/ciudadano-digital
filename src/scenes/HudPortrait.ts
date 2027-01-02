import { isPortraitViewport } from '../utils/mobile';

export interface HudPortraitScale {
  portrait: boolean;
  hp: number;
  timer: number;
  medal: number;
  level: number;
  notice: number;
  overlayTitle: number;
  overlayBody: number;
  overlayButtonW: number;
  overlayButtonH: number;
  overlayButtonFont: number;
}

export function hudPortraitScale(portrait = isPortraitViewport()): HudPortraitScale {
  if (!portrait) {
    return {
      portrait: false,
      hp: 15,
      timer: 20,
      medal: 12,
      level: 14,
      notice: 15,
      overlayTitle: 26,
      overlayBody: 14,
      overlayButtonW: 140,
      overlayButtonH: 42,
      overlayButtonFont: 13
    };
  }
  return {
    portrait: true,
    hp: 22,
    timer: 28,
    medal: 17,
    level: 20,
    notice: 19,
    overlayTitle: 32,
    overlayBody: 18,
    overlayButtonW: 156,
    overlayButtonH: 52,
    overlayButtonFont: 16
  };
}

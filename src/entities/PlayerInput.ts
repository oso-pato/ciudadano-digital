import Phaser from 'phaser';
import {
  consumeTouchDash,
  consumeTouchJump,
  getTouchInputState
} from '../utils/mobile';
import type { PlayerKeys } from './PlayerAnims';

export interface PlayerInputSnapshot {
  leftDown: boolean;
  rightDown: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  shootDown: boolean;
}

/**
 * Combina entradas de teclado de PC y controles táctiles Mobile-First
 * sin regresiones entre ambos modos.
 */
export function readPlayerInput(
  cursors: Phaser.Types.Input.Keyboard.CursorKeys | null,
  keys: PlayerKeys | null
): PlayerInputSnapshot {
  const touch = getTouchInputState();

  const leftDown = Boolean(cursors?.left.isDown || keys?.left.isDown || touch.left);
  const rightDown = Boolean(cursors?.right.isDown || keys?.right.isDown || touch.right);
  const jumpPressed = Boolean(
    (cursors && Phaser.Input.Keyboard.JustDown(cursors.up)) ||
      (keys && Phaser.Input.Keyboard.JustDown(keys.up)) ||
      (keys && Phaser.Input.Keyboard.JustDown(keys.jumpSpace)) ||
      consumeTouchJump()
  );
  const dashPressed = Boolean(
    (keys && Phaser.Input.Keyboard.JustDown(keys.dashShift)) ||
      (keys && Phaser.Input.Keyboard.JustDown(keys.dashAlt)) ||
      consumeTouchDash()
  );
  const shootDown = Boolean(
    keys?.shootPrimary.isDown ||
      keys?.shootAlt.isDown ||
      (keys && Phaser.Input.Keyboard.JustDown(keys.shootPrimary)) ||
      (keys && Phaser.Input.Keyboard.JustDown(keys.shootAlt)) ||
      touch.autoShoot
  );

  return { leftDown, rightDown, jumpPressed, dashPressed, shootDown };
}

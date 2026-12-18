import Phaser from 'phaser';
import type { Minion } from './Minion';
import type { Player } from './Player';
import type { BaseBoss } from './bosses/BaseBoss';
import { RegistrySealBoss } from './bosses/RegistrySealBoss';
import { isAutoShootPreferenceEnabled, isMobileControlsEnabled } from '../utils/mobile';

const MAX_RANGE_X = 460;
const MIN_RANGE_X = -14;

function isInFront(
  player: Player,
  targetX: number,
  targetY: number,
  maxDeltaY: number
): boolean {
  const forwardDx = (targetX - player.x) * player.facing;
  if (forwardDx < MIN_RANGE_X || forwardDx > MAX_RANGE_X) return false;
  return Math.abs(targetY - player.y) <= maxDeltaY;
}

/**
 * Auto-Disparo Inteligente para modo móvil: dispara automáticamente
 * cuando hay un esbirro, Folio Verde o jefe activo al frente del jugador.
 */
export function shouldAutoShoot(
  player: Player,
  minions: Minion[],
  boss: BaseBoss | undefined
): boolean {
  if (!isMobileControlsEnabled() || !isAutoShootPreferenceEnabled()) return false;
  if (player.hp <= 0 || player.isFrozen) return false;

  for (const minion of minions) {
    if (minion.active && minion.hp > 0 && isInFront(player, minion.x, minion.y, 96)) {
      return true;
    }
  }

  if (boss && boss.isBossActive && !boss.isDefeated) {
    if (boss instanceof RegistrySealBoss && boss.isFolioActive()) {
      for (const child of boss.getFolioGroup().getChildren()) {
        const folio = child as Phaser.Physics.Arcade.Sprite;
        if (folio.active && isInFront(player, folio.x, folio.y, 110)) {
          return true;
        }
      }
    }
    if (isInFront(player, boss.x, boss.y, 130)) {
      return true;
    }
  }

  return false;
}

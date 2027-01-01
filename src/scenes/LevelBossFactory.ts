import type Phaser from 'phaser';
import { CustomsHolderBoss } from '../entities/bosses/CustomsHolderBoss';
import { RecetaIlegibleBoss } from '../entities/bosses/RecetaIlegibleBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import { TrafficRadarBoss } from '../entities/bosses/TrafficRadarBoss';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import type { LevelDefinition } from '../types/game';

export function createLevelBoss(
  scene: Phaser.Scene,
  level: LevelDefinition,
  enemyShots: Phaser.Physics.Arcade.Group,
  onDefeated: () => void
): BaseBoss {
  if (level.boss.kind === 'registry_seal') {
    return new RegistrySealBoss(scene, level.boss, enemyShots, onDefeated);
  }
  if (level.boss.kind === 'traffic_radar') {
    return new TrafficRadarBoss(scene, level.boss, enemyShots, onDefeated);
  }
  if (level.boss.kind === 'customs_holder') {
    return new CustomsHolderBoss(scene, level.boss, enemyShots, onDefeated);
  }
  if (level.boss.kind === 'receta_ilegible') {
    return new RecetaIlegibleBoss(scene, level.boss, enemyShots, onDefeated);
  }
  return new TaxMonsterBoss(scene, level.boss, enemyShots, onDefeated);
}

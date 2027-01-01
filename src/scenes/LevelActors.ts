import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import { TrafficRadarBoss } from '../entities/bosses/TrafficRadarBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { CustomsHolderBoss } from '../entities/bosses/CustomsHolderBoss';
import type Phaser from 'phaser';
import { DEFAULT_ACTORS, resolveActors } from '../data/levelDefs/actors';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { Minion } from '../entities/Minion';
import { Player } from '../entities/Player';
import type { LevelDefinition } from '../types/game';
import {
  applyBossPresentation,
  applyMinionPresentation,
  applyPlayerPresentation,
  writePresentationDebug
} from './LevelPresentation';

export function applyLevelGravity(scene: Phaser.Scene, level: LevelDefinition): void {
  if (scene.physics?.world) scene.physics.world.gravity.y = resolveActors(level.actors).gravity;
}

export function restoreLevelGravity(scene: Phaser.Scene): void {
  if (scene.physics?.world) scene.physics.world.gravity.y = DEFAULT_ACTORS.gravity;
}

export function createLevelPlayer(
  scene: Phaser.Scene,
  level: LevelDefinition,
  shots: Phaser.Physics.Arcade.Group
): Player {
  applyLevelGravity(scene, level);
  scene.data.set('enemyShotsFired', 0);
  const player = new Player(scene, level.spawnX, level.spawnY, shots, level.actors);
  scene.data.set('playerPresentationFallback', applyPlayerPresentation(player, level));
  return player;
}

export function spawnLevelMinions(
  scene: Phaser.Scene,
  level: LevelDefinition,
  enemyShots: Phaser.Physics.Arcade.Group,
  group: Phaser.Physics.Arcade.Group
): Minion[] {
  let fallback = false;
  const minions = level.minions.map((spawn) => {
    const minion = new Minion(
      scene, spawn.x, spawn.y, spawn.kind, spawn.patrolMinX, spawn.patrolMaxX, enemyShots, level.actors
    );
    fallback = applyMinionPresentation(minion, level) || fallback;
    group.add(minion);
    return minion;
  });
  scene.data.set('minionPresentationFallback', fallback);
  return minions;
}

export function presentLevelBoss(scene: Phaser.Scene, level: LevelDefinition, boss: BaseBoss): BaseBoss {
  const fallback = Boolean(scene.data.get('playerPresentationFallback'))
    || Boolean(scene.data.get('minionPresentationFallback'))
    || Boolean(scene.data.get('bgPresentationFallback'))
    || applyBossPresentation(boss, level);
  writePresentationDebug(scene, level, fallback);
  return boss;
}

export function createLevelBoss(
  scene: Phaser.Scene, level: LevelDefinition, shots: Phaser.Physics.Arcade.Group, onDefeated: () => void
): BaseBoss {
  if (level.boss.kind === 'registry_seal') {
    return new RegistrySealBoss(scene, level.boss, shots, onDefeated);
  }
  if (level.boss.kind === 'traffic_radar') {
    return new TrafficRadarBoss(scene, level.boss, shots, onDefeated);
  }
  if (level.boss.kind === 'customs_holder') {
    return new CustomsHolderBoss(scene, level.boss, shots, onDefeated);
  }
  return new TaxMonsterBoss(scene, level.boss, shots, onDefeated);
}

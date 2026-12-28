import type Phaser from 'phaser';
import { DEFAULT_ACTORS, resolveActors } from '../data/levelDefs/actors';
import { Minion } from '../entities/Minion';
import { Player } from '../entities/Player';
import type { LevelDefinition } from '../types/game';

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
  return new Player(scene, level.spawnX, level.spawnY, shots, level.actors);
}

export function spawnLevelMinions(
  scene: Phaser.Scene,
  level: LevelDefinition,
  enemyShots: Phaser.Physics.Arcade.Group,
  group: Phaser.Physics.Arcade.Group
): Minion[] {
  return level.minions.map((spawn) => {
    const minion = new Minion(
      scene, spawn.x, spawn.y, spawn.kind, spawn.patrolMinX, spawn.patrolMaxX, enemyShots, level.actors
    );
    group.add(minion);
    return minion;
  });
}

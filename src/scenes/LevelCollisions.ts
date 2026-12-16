import type Phaser from 'phaser';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { Minion } from '../entities/Minion';
import type { Player } from '../entities/Player';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { collectToken, triggerTemporaryPlatform, type TokenPickup } from './LevelBuilders';

export interface LevelCollisionRefs {
  scene: Phaser.Scene;
  player: Player;
  boss: BaseBoss;
  minionsGroup: Phaser.Physics.Arcade.Group;
  platforms: Phaser.Physics.Arcade.StaticGroup;
  tempPlatforms: Phaser.Physics.Arcade.StaticGroup;
  slowZones: Phaser.Physics.Arcade.StaticGroup;
  spikeZones: Phaser.Physics.Arcade.StaticGroup;
  playerShots: Phaser.Physics.Arcade.Group;
  enemyShots: Phaser.Physics.Arcade.Group;
  collectibles: Phaser.Physics.Arcade.Group;
  onFrontShieldBlocked: () => void;
  onTokenPicked: (pickup: TokenPickup) => void;
}

export function bindLevelCollisions(refs: LevelCollisionRefs): void {
  const {
    scene,
    player,
    boss,
    minionsGroup,
    platforms,
    tempPlatforms,
    slowZones,
    spikeZones,
    playerShots,
    enemyShots,
    collectibles
  } = refs;

  scene.physics.add.collider(player, platforms);
  scene.physics.add.collider(player, tempPlatforms, (_p, platObj) => {
    if (player.arcadeBody.touching.down) {
      triggerTemporaryPlatform(scene, platObj as Phaser.Physics.Arcade.Image);
    }
  });
  scene.physics.add.collider(minionsGroup, platforms);
  scene.physics.add.collider(minionsGroup, tempPlatforms);

  const onEnemyShotGround = (shotObj: unknown): void => {
    const shot = shotObj as Phaser.Physics.Arcade.Sprite;
    if (shot.getData('kind') === 'debt') spawnBurst(scene, shot.x, shot.y + 8, 0xffd33d, 3, 45, 3);
    else shot.destroy();
  };
  scene.physics.add.collider(enemyShots, platforms, onEnemyShotGround);
  scene.physics.add.collider(enemyShots, tempPlatforms, onEnemyShotGround);

  scene.physics.add.overlap(player, slowZones, () => player.applySlow(150));
  scene.physics.add.overlap(player, spikeZones, () => {
    player.takeDamage(1, player.facing * -220);
  });

  // Group vs Group mantiene orden (shot, minion) y limpia minions destruidos automáticamente
  scene.physics.add.overlap(playerShots, minionsGroup, (shotObj, minionObj) => {
    const shot = shotObj as Phaser.Physics.Arcade.Sprite;
    const minion = minionObj as Minion;
    if (!shot.active || !minion.active) return;
    const shotVx = (shot.body as Phaser.Physics.Arcade.Body).velocity.x;
    shot.destroy();
    const result = minion.takeDamage(1, shotVx);
    if (result.blocked) refs.onFrontShieldBlocked();
  });

  // Sprite vs Group siempre pasa (boss, shot) en Phaser
  scene.physics.add.overlap(boss, playerShots, (_bossObj, shotObj) => {
    const shot = shotObj as Phaser.Physics.Arcade.Sprite;
    if (!boss.isBossActive || !shot.active) return;
    shot.destroy();
    boss.takeDamage(1);
  });

  scene.physics.add.overlap(player, minionsGroup, (_p, minionObj) => {
    const minion = minionObj as Minion;
    if (!minion.active) return;
    if (player.isDashing && minion.kind === 'tramoyista_escudo') {
      minion.exposeFromDash(2200);
      return;
    }
    player.takeDamage(1, player.x < minion.x ? -220 : 220);
  });

  scene.physics.add.overlap(player, boss, () => {
    if (boss.isBossActive) player.takeDamage(1, -260);
  });

  if (boss instanceof RegistrySealBoss) {
    const sealBoss = boss;
    scene.physics.add.overlap(player, sealBoss.getSealHitbox(), () => {
      if (sealBoss.isBossActive) player.takeDamage(1, -240);
    });
    scene.physics.add.overlap(player, sealBoss.getInkPuddles(), () => {
      player.applySlow(180);
    });
    scene.physics.add.overlap(playerShots, sealBoss.getFolioGroup(), (shotObj, folioObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      const folio = folioObj as Phaser.Physics.Arcade.Sprite;
      if (!shot.active || !folio.active) return;
      shot.destroy();
      sealBoss.damageFolio(1);
    });
  }

  scene.physics.add.overlap(player, enemyShots, (_p, shotObj) => {
    const shot = shotObj as Phaser.Physics.Arcade.Sprite;
    const kind = shot.getData('kind') as string | undefined;
    if (kind === 'freeze') {
      player.applyFreeze(1200);
    } else if (kind === 'push_wave') {
      const dir = (shot.getData('pushDir') as number | undefined) ?? -1;
      player.applyKnockback(dir * 340, -180);
      spawnShockwaveRing(scene, shot.x, shot.y, 0xffa657, 36);
      spawnFloatingText(scene, player.x, player.y - 30, '¡EMPUJADO!', '#ffa657', '12px');
    } else {
      player.takeDamage(1, shot.x > player.x ? -200 : 200);
    }
    shot.destroy();
  });

  scene.physics.add.overlap(player, collectibles, (_p, tokenObj) => {
    const pickup = collectToken(scene, tokenObj as Phaser.Physics.Arcade.Sprite);
    refs.onTokenPicked(pickup);
  });
}

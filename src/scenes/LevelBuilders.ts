import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst } from '../effects/GameJuice';
import type { LevelDefinition } from '../types/game';

export interface BuiltLevelGeometry {
  platforms: Phaser.Physics.Arcade.StaticGroup;
  tempPlatforms: Phaser.Physics.Arcade.StaticGroup;
  slowZones: Phaser.Physics.Arcade.StaticGroup;
  spikeZones: Phaser.Physics.Arcade.StaticGroup;
  collectibles: Phaser.Physics.Arcade.Group;
}

export function buildLevelGeometry(scene: Phaser.Scene, level: LevelDefinition): BuiltLevelGeometry {
  const platforms = scene.physics.add.staticGroup();
  const tempPlatforms = scene.physics.add.staticGroup();
  const slowZones = scene.physics.add.staticGroup();
  const spikeZones = scene.physics.add.staticGroup();
  const collectibles = scene.physics.add.group({ allowGravity: false });

  for (const p of level.platforms) {
    const group = p.temporary ? tempPlatforms : platforms;
    const tex = p.temporary ? 'tile_temp_platform' : 'tile_floor';
    const tile = group.create(p.x, p.y, tex) as Phaser.Physics.Arcade.Image;
    tile.setDisplaySize(p.width, p.height).setDepth(10);
    if (p.tint !== undefined) tile.setTint(p.tint);
    tile.refreshBody();

    if (p.temporary) {
      tile.setData('crumbling', false);
      if (p.label) {
        scene.add
          .text(p.x, p.y + 18, p.label, { fontSize: '9px', fontStyle: 'bold', color: '#ffd33d' })
          .setOrigin(0.5)
          .setDepth(9);
      }
    }
  }

  for (const h of level.hazards) {
    if (h.kind === 'fine_spikes') {
      const spikes = spikeZones.create(h.x, h.y, 'tile_spikes') as Phaser.Physics.Arcade.Image;
      spikes.setDisplaySize(h.width, h.height).setDepth(12);
      spikes.refreshBody();
    } else {
      const tex = h.kind === 'ink_puddle' ? 'tile_ink' : 'tile_slow';
      const zone = slowZones.create(h.x, h.y, tex) as Phaser.Physics.Arcade.Image;
      zone.setDisplaySize(h.width, h.height).setDepth(11);
      zone.refreshBody();
    }

    if (h.label) {
      scene.add
        .text(h.x, h.y - 18, h.label, { fontSize: '10px', fontStyle: 'bold', color: '#c9d1d9' })
        .setOrigin(0.5)
        .setDepth(12);
    }
  }

  for (const t of level.tokens ?? []) {
    const token = collectibles.create(t.x, t.y, 'qr_token') as Phaser.Physics.Arcade.Sprite;
    token.setDepth(16);
    token.setData('bonusMs', t.bonusMs ?? 500);
    const body = token.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);

    scene.tweens.add({
      targets: token,
      y: t.y - 8,
      duration: 850,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
  }

  return { platforms, tempPlatforms, slowZones, spikeZones, collectibles };
}

export function triggerTemporaryPlatform(
  scene: Phaser.Scene,
  platform: Phaser.Physics.Arcade.Image
): void {
  if (platform.getData('crumbling') || !platform.active) return;
  platform.setData('crumbling', true);
  SoundFX.getInstance().playPlatformCrack();

  scene.tweens.add({
    targets: platform,
    alpha: 0.25,
    duration: 110,
    yoyo: true,
    repeat: 2,
    onComplete: () => {
      if (!platform.active) return;
      platform.disableBody(true, true);
      spawnBurst(scene, platform.x, platform.y, 0xffd33d, 8, 90, 4);
      scene.time.delayedCall(2000, () => {
        if (!scene.scene.isActive('LevelScene')) return;
        platform.enableBody(false, platform.x, platform.y, true, true);
        platform.setAlpha(1);
        platform.setData('crumbling', false);
      });
    }
  });
}

import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { LevelDefinition, TokenDef } from '../types/game';

export interface BuiltLevelGeometry {
  platforms: Phaser.Physics.Arcade.StaticGroup;
  tempPlatforms: Phaser.Physics.Arcade.StaticGroup;
  slowZones: Phaser.Physics.Arcade.StaticGroup;
  spikeZones: Phaser.Physics.Arcade.StaticGroup;
  collectibles: Phaser.Physics.Arcade.Group;
}

export interface TokenPickup {
  bonusMs: number;
  dashCutMs: number;
  golden: boolean;
}

const QR_BONUS_MS = 500;
const QR_DASH_CUT_MS = 90;
const GOLDEN_DASH_CUT_MS = 180;

function shadeTint(color: number, factor: number): number {
  const channel = (shift: number) => Math.min(255, Math.round(((color >> shift) & 255) * factor));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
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

    if (p.temporary) tile.setData('crumbling', false);
    else {
      const edge = scene.add.graphics().setDepth(10);
      const x = p.x - p.width / 2, y = p.y - p.height / 2;
      const body = p.tint ?? 0x152133;
      const panel = p.tint === undefined ? 0x273546 : shadeTint(p.tint, 0.72);
      edge.fillStyle(body).fillRect(x, y, p.width, p.height);
      edge.fillStyle(0xffdeb0).fillRect(x, y, p.width, 2);
      edge.fillStyle(level.accentColor, 0.68).fillRect(x, y + 2, p.width, 3);
      for (let n = 4; n < p.width - 8; n += 40) {
        const w = Math.min(36, p.width - n - 3);
        edge.fillStyle(panel).fillRect(x + n, y + 7, w, p.height - 10);
        if (w < 18) continue;
        edge.lineStyle(1, 0xecba74, 0.32).strokeRect(x + n + 2, y + 9, w - 4, p.height - 14);
        const mid = x + n + w / 2;
        const cy = y + p.height / 2 + 2;
        edge.fillStyle(0xf4c581, 0.64).fillTriangle(mid - 3, cy, mid + 3, cy, mid, cy - 3);
        edge.fillStyle(0xd79352, 0.48).fillTriangle(mid - 3, cy, mid + 3, cy, mid, cy + 3);
      }
    }
    if (p.label) {
      const color = p.temporary ? '#ffd33d' : '#f2cc60';
      scene.add
        .text(p.x, p.y + (p.labelOffsetY ?? 18), p.label, {
          fontSize: '9px', fontStyle: 'bold', color,
          stroke: '#0d1117', strokeThickness: 3
        })
        .setOrigin(0.5)
        .setDepth(9);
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
      const color =
        h.kind === 'fine_spikes' ? '#ff7b72' : h.kind === 'ink_puddle' ? '#d2a8ff' : '#ffd33d';
      scene.add
        .text(h.x + (h.labelOffsetX ?? 0), h.y + (h.labelOffsetY ?? -18), h.label, {
          fontSize: '10px', fontStyle: 'bold', color,
          stroke: '#0d1117', strokeThickness: 3
        })
        .setOrigin(0.5)
        .setDepth(12);
    }
  }

  for (const t of level.tokens ?? []) {
    buildToken(scene, collectibles, t, level.qrBonusMs ?? QR_BONUS_MS, level.goldenBonusMs ?? 1500);
  }

  return { platforms, tempPlatforms, slowZones, spikeZones, collectibles };
}

function buildToken(
  scene: Phaser.Scene,
  collectibles: Phaser.Physics.Arcade.Group,
  def: TokenDef,
  qrBonusMs: number,
  goldenBonusMs: number
): void {
  const golden = def.golden === true;
  const texture = golden ? 'token_qr_gold' : 'qr_token';
  const token = collectibles.create(def.x, def.y, texture) as Phaser.Physics.Arcade.Sprite;
  token.setDepth(golden ? 18 : 16);
  token.setData('bonusMs', def.bonusMs ?? (golden ? goldenBonusMs : qrBonusMs));
  token.setData('dashCutMs', golden ? GOLDEN_DASH_CUT_MS : QR_DASH_CUT_MS);
  token.setData('golden', golden);
  if (def.label) token.setData('pickupLabel', def.label);

  const body = token.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
  body.setImmovable(true);

  if (golden) {
    const aux: Phaser.GameObjects.GameObject[] = [];
    const glow = scene.add.image(def.x, def.y, 'token_gold_glow').setDepth(15).setAlpha(0.55);
    aux.push(glow);
    scene.tweens.add({
      targets: glow,
      alpha: 0.9,
      scale: 1.22,
      duration: 700,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
    if (def.label) {
      const labelObj = scene.add
        .text(def.x, def.y + 28, def.label, {
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#ffd33d',
          stroke: '#0d1117',
          strokeThickness: 2
        })
        .setOrigin(0.5)
        .setDepth(17);
      aux.push(labelObj);
    }
    token.setData('auxObjects', aux);
  }

  scene.tweens.add({
    targets: token,
    y: def.y - (golden ? 10 : 8),
    duration: golden ? 780 : 850,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1
  });
}

/**
 * Resuelve la recogida de un token (QR normal o dorado "Turno Extra"): aplica
 * VFX/SFX diferenciados y devuelve los datos que la escena necesita para
 * descontar tiempo del cronómetro y del cooldown del dash.
 */
export function collectToken(
  scene: Phaser.Scene,
  token: Phaser.Physics.Arcade.Sprite
): TokenPickup {
  const golden = token.getData('golden') === true;
  const bonusMs = (token.getData('bonusMs') as number | undefined) ?? QR_BONUS_MS;
  const dashCutMs = (token.getData('dashCutMs') as number | undefined) ?? QR_DASH_CUT_MS;
  const label = token.getData('pickupLabel') as string | undefined;
  const aux = token.getData('auxObjects') as Phaser.GameObjects.GameObject[] | undefined;
  if (aux) {
    for (const obj of aux) {
      if (obj.active) obj.destroy();
    }
  }
  const { x, y } = token;
  token.destroy();

  SoundFX.getInstance().playPickup();
  if (golden) {
    spawnBurst(scene, x, y, 0xffd33d, 16, 170, 6);
    spawnShockwaveRing(scene, x, y, 0xffd33d, 56);
    spawnFloatingText(
      scene,
      x,
      y - 22,
      label ?? `¡TURNO EXTRA! -${(bonusMs / 1000).toFixed(1)}s`,
      '#ffd33d',
      '14px'
    );
    scene.cameras.main.shake(90, 0.005);
  } else {
    spawnBurst(scene, x, y, 0x00f5d4, 10, 120, 5);
    spawnFloatingText(scene, x, y - 16, `-${(bonusMs / 1000).toFixed(1)}s ⚡ QR`, '#00f5d4');
  }

  return { bonusMs, dashCutMs, golden };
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

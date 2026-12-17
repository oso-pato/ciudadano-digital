import Phaser from 'phaser';
import type { MedalKind, TargetTimes } from '../types/game';

export function getMedalForTime(elapsedMs: number, targets: TargetTimes): MedalKind {
  if (elapsedMs <= targets.goldMs) return 'gold';
  if (elapsedMs <= targets.silverMs) return 'silver';
  if (elapsedMs <= targets.bronzeMs) return 'bronze';
  return null;
}

export function formatMedalBadge(medal: MedalKind): { label: string; color: string } {
  switch (medal) {
    case 'gold':
      return { label: '★ ORO', color: '#ffd33d' };
    case 'silver':
      return { label: '★ PLATA', color: '#c9d1d9' };
    case 'bronze':
      return { label: '★ BRONCE', color: '#e39652' };
    default:
      return { label: 'SIN MEDALLA', color: '#8b949e' };
  }
}

export function spawnBurst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  count = 8,
  speed = 110,
  size = 5
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
    const dist = Phaser.Math.FloatBetween(speed * 0.22, speed * 0.48);
    const spark = scene.add
      .image(x, y, 'fx_spark')
      .setTint(color)
      .setDisplaySize(size, size)
      .setDepth(50)
      .setAlpha(0.95);

    scene.tweens.add({
      targets: spark,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist,
      scale: 0.15,
      alpha: 0,
      duration: Phaser.Math.Between(180, 340),
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (spark.active) spark.destroy();
      }
    });
  }
}

export function spawnFloatingText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color = '#00f5d4',
  fontSize = '13px'
): void {
  const label = scene.add
    .text(x, y, text, {
      fontSize,
      fontStyle: 'bold',
      color,
      stroke: '#0d1117',
      strokeThickness: 3
    })
    .setOrigin(0.5)
    .setDepth(80);

  scene.tweens.add({
    targets: label,
    y: y - 34,
    alpha: 0,
    duration: 720,
    ease: 'Cubic.easeOut',
    onComplete: () => {
      if (label.active) label.destroy();
    }
  });
}

export function spawnDashAfterimage(
  scene: Phaser.Scene,
  source: Phaser.GameObjects.Sprite
): void {
  const ghost = scene.add
    .sprite(source.x, source.y, source.texture.key, source.frame?.name)
    .setTint(0x00f5d4)
    .setAlpha(0.45)
    .setFlipX(source.flipX)
    .setDepth(source.depth - 1);

  scene.tweens.add({
    targets: ghost,
    alpha: 0,
    scaleX: 1.12,
    duration: 210,
    ease: 'Quad.easeOut',
    onComplete: () => {
      if (ghost.active) ghost.destroy();
    }
  });
}

export function spawnShockwaveRing(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  radius = 36
): void {
  const ring = scene.add.circle(x, y, 8, color, 0).setStrokeStyle(3, color, 0.9).setDepth(45);
  scene.tweens.add({
    targets: ring,
    scale: radius / 8,
    alpha: 0,
    duration: 280,
    ease: 'Quad.easeOut',
    onComplete: () => {
      if (ring.active) ring.destroy();
    }
  });
}

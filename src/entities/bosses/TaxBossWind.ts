import type Phaser from 'phaser';
import { ROAR_ACCENT, ROAR_WIND } from '../../data/levelDefs/gargoyle';
import type { Player } from '../Player';

/** The leading edge controls both the visible stream and Arcade displacement. */
export function blowTaxWind(
  g: Phaser.GameObjects.Graphics, x: number, y: number, dir: number,
  t: number, ms: number, enraged: boolean, player: Player
): void {
  const { reach, travelMs, speed, rageSpeed } = ROAR_WIND;
  const front = reach * Math.min(1, ms / travelMs);
  const pulse = Math.max(0, 1 - Math.abs(t - ROAR_ACCENT) / 0.14);
  const power = Math.min(1, (1 - t) / 0.18) * (0.78 + pulse * 0.42 + 0.12 * Math.sin(ms / 42));
  const hot = enraged ? 0xff6855 : 0xffb755;
  const center = (d: number) => y + Math.min(42, d * 0.24);
  const spread = (d: number) => 17 + Math.min(60, d * 0.17);

  // Successive pressure fronts expand from the mouth and skim the floor.
  for (let d = (ms * reach / travelMs) % 145; d <= front; d += 145) {
    const h = spread(d);
    const cx = x + d * dir;
    const cy = center(d);
    g.lineStyle(3, hot, power * (1 - d / reach) * 0.8).beginPath();
    for (let i = -8; i <= 8; i++) {
      const px = cx - dir * h * 0.42 * (i / 8) ** 2;
      const py = cy + i / 8 * h * 0.8;
      if (i === -8) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }
  for (let i = 0; i < 26; i++) {
    const d = (ms * (1.1 + (i % 4) * 0.25) + i * 107) % reach;
    if (d > front) continue;
    const lane = Math.sin(i * 17) * 0.78;
    const tail = Math.max(0, d - 32 - (i % 5) * 15);
    const pointY = (s: number) => center(s) + lane * spread(s) + 5 * Math.sin(s / 36 - ms / 84 + i);
    g.lineStyle(i % 3 ? 2 : 5, i % 3 ? 0xfff6d5 : hot, power * (0.64 - d / reach * 0.25))
      .lineBetween(x + dir * tail, pointY(tail), x + dir * d, pointY(d));
  }

  const body = player.arcadeBody;
  const distance = Math.max(0, (body.center.x - x) * dir);
  const overlap = spread(distance) + body.halfHeight - Math.abs(body.center.y - center(distance));
  if (distance > front || overlap <= 0 || player.isDashing || player.isFrozen || player.hp <= 0) return;
  const pressure = power * Math.min(1, overlap / 22, (front - distance) / 64) * (1 - distance / reach * 0.4);
  body.setVelocityX(body.velocity.x + dir * pressure * (enraged ? rageSpeed : speed));
  player.setAngle(dir * pressure * 16);

  // Split the flow around the body so contact stays visible against the filing cabinets.
  for (const side of [-1, 1]) {
    g.lineStyle(2, 0xfff3cd, Math.min(1, pressure * 1.6)).beginPath();
    for (let i = 0; i <= 12; i++) {
      const px = body.center.x + dir * (i * 6 - 23);
      const py = body.center.y + side * (10 + 11 * Math.sin(i / 5) + 2 * Math.cos(ms / 52 + i / 2));
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }

  // Wake around the silhouette and grit at the heels while sliding.
  for (let i = 0; i < 9; i++) {
    const u = (ms / 235 + i / 9) % 1;
    const px = body.center.x + dir * (12 + 63 * u);
    const dust = i % 3 === 0 && (body.onFloor() || body.touching.down);
    const py = dust ? body.bottom - u * 13 : body.center.y + (i % 2 ? 1 : -1) * (14 + 9 * u + i);
    g.fillStyle(dust ? 0xe6bb84 : 0xfff3cd, Math.min(1, pressure * 1.8) * (1 - u));
    if (dust) g.fillCircle(px, py, 3 + 6 * u);
    else g.fillRect(px, py, 15, 2);
  }
}

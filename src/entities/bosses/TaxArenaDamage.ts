import Phaser from 'phaser';
import { PLASTER_BREAKS, TAX_CLOCKS } from '../../data/levelDefs/gargoyle';

export class TaxArenaDamage {
  private readonly clocks;
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly rubble: Phaser.GameObjects.Graphics;
  private readonly fragments: { x: number; y: number; vx: number; vy: number; size: number }[] = [];
  private breaks = 0;
  private roaring = false;
  private stress = 0;

  constructor(scene: Phaser.Scene, owned: Phaser.GameObjects.GameObject[], private readonly shiftX = 0) {
    this.cracks = scene.add.graphics().setDepth(-6);
    this.rubble = scene.add.graphics().setDepth(-3);
    owned.push(this.cracks, this.rubble);
    this.clocks = TAX_CLOCKS.map((x, index) => {
      const face = scene.add.graphics();
      face.fillStyle(0x080e18, 0.65).fillCircle(2, 35, 25);
      face.fillStyle(0xad8246).fillCircle(0, 32, 24);
      face.fillStyle(0x172234).fillCircle(0, 32, 22);
      face.fillStyle(0xe5d6ad).fillCircle(0, 32, 19);
      face.lineStyle(2, 0x253146);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const r = i % 3 ? 16 : 13;
        face.lineBetween(r * Math.sin(a), 32 + r * Math.cos(a), 18 * Math.sin(a), 32 + 18 * Math.cos(a));
      }
      face.lineStyle(3, 0x192439).lineBetween(0, 32, -9, 27).lineBetween(0, 32, 7, 20);
      const hand = scene.add.graphics().setPosition(0, 32);
      hand.lineStyle(1.5, 0xbe3627).lineBetween(0, 3, 0, -16).fillStyle(0xbe3627).fillCircle(0, 0, 2);
      const mount = scene.add.container(x + this.shiftX, 94, [face, hand]).setDepth(-4);
      owned.push(mount);
      return { mount, hand, index, velocity: 0 };
    });
  }

  update(dt: number, ms: number, wind: number, jolt: number, floor: number): void {
    for (const c of this.clocks) {
      const force = -wind * (13 + 9 * Math.sin(ms * 0.015 + c.index * 2)) + jolt * 20;
      c.velocity += (force - (44 + c.index * 11) * c.mount.rotation - 3 * c.velocity) * dt;
      c.mount.rotation += c.velocity * dt;
      c.hand.rotation = Math.floor(ms / 1000) * Math.PI / 30 + c.index * 2 - c.mount.rotation * 2.7;
    }

    if (Math.abs(wind) > 0.5) {
      this.stress += dt;
      if (!this.roaring && this.stress > 0.28 && this.breaks < PLASTER_BREAKS.length) {
        this.breakWall(PLASTER_BREAKS[this.breaks++] + this.shiftX, wind);
        this.roaring = true;
      }
    } else {
      this.stress = 0;
      this.roaring = false;
    }
    if (!this.fragments.length) return;
    const g = this.rubble.clear();
    for (let i = this.fragments.length - 1; i >= 0; i--) {
      const f = this.fragments[i];
      f.vy += dt * 980;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.y >= floor - 2) {
        f.y = floor - 2;
        if (f.vy < 100) {
          this.fragments.splice(i, 1);
          this.cracks.fillStyle(0x887c70).fillTriangle(f.x - f.size, floor, f.x, floor - f.size, f.x + f.size, floor);
          continue;
        }
        f.vy *= -0.26;
        f.vx *= 0.52;
      }
      const s = f.size;
      g.fillStyle(0x998f82, 0.14).fillCircle(f.x - f.vx * 0.04, f.y - f.vy * 0.04, s * 2);
      g.fillStyle(0x564f4a).fillTriangle(f.x - s, f.y, f.x, f.y - s, f.x + s, f.y + s);
      g.lineStyle(2, 0xc5b99f).lineBetween(f.x - s, f.y, f.x, f.y - s);
    }
  }

  private breakWall(x: number, wind: number): void {
    const g = this.cracks;
    g.fillStyle(0x111622).fillTriangle(x - 36, 69, x + 34, 69, x + 4, 103);
    for (const side of [-1, 1]) {
      g.lineStyle(3, 0x101522).beginPath().moveTo(x, 91)
        .lineTo(x + side * 17, 108).lineTo(x + side * 12, 114).lineTo(x + side * 26, 135).strokePath();
    }
    for (let i = 0; i < 14; i++) {
      this.fragments.push({
        x: x + Phaser.Math.Between(-29, 29), y: Phaser.Math.Between(72, 91),
        vx: wind * 46 + Phaser.Math.Between(-96, 96), vy: Phaser.Math.Between(-54, 130),
        size: Phaser.Math.Between(2, 9)
      });
    }
  }
}

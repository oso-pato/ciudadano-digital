import Phaser from 'phaser';
import type { BossRoarPhase } from './BossRoarState';
import { drawImpactSparks, drawPortcullis, drawWind } from './PrisonFX';

type IntroPhase = Exclude<BossRoarPhase, 'none'>;
const smooth = (v: number): number => Phaser.Math.SmoothStep(Phaser.Math.Clamp(v, 0, 1), 0, 1);

// Anclaje en las plantas de los pies. Los fotogramas 5–7 tienen distinta altura de mandíbula.
function pose(phase: IntroPhase, t: number): number {
  switch (phase) {
    case 'gate': return 0;
    case 'stare': return t < 0.17 ? 0 : t < 0.83 ? 1 : 2;
    case 'inhale': return t < 0.29 ? 2 : t < 0.76 ? 3 : 4;
    case 'roar': return t < 0.07 ? 5 : t < 0.64 ? 6 : 7;
    case 'recover': return t < 0.14 ? 7 : 8;
  }
}

export class GargoyleArena {
  private readonly stage: Phaser.GameObjects.Container;
  private readonly actors: Phaser.GameObjects.Container;
  private readonly gate: Phaser.GameObjects.Graphics;
  private readonly fx: Phaser.GameObjects.Graphics;
  private readonly curtains: Phaser.GameObjects.Graphics;
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly monster: Phaser.GameObjects.Image;
  private readonly citizen: Phaser.GameObjects.Image;
  private readonly title: Phaser.GameObjects.Text;
  private readonly hasSheet: boolean;
  private readonly hasCitizen: boolean;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private clock = 0;
  public closed = false;

  constructor(scene: Phaser.Scene, name: string) {
    this.hasSheet = scene.textures.exists('gargola') && scene.textures.get('gargola').has('8');
    this.hasCitizen = scene.textures.exists('ciudadano-prision');
    const bg = scene.add.image(480, 270, scene.textures.exists('prision') ? 'prision' : 'bg_sky_impuestos')
      .setDisplaySize(960, 540);
    this.gate = scene.add.graphics();
    this.shade = scene.add.rectangle(480, 270, 960, 540, 0x03091b, 0.24);
    this.stage = scene.add.container(0, 0, [bg, this.gate, this.shade]).setDepth(100).setVisible(false);
    this.monster = scene.add.image(664, 449, this.hasSheet ? 'gargola' : 'boss_gargoyle_stone', 0)
      .setOrigin(0.5, 370 / 384).setFlipX(!this.hasSheet);
    this.citizen = scene.add.image(242, 449, this.hasCitizen ? 'ciudadano-prision' : 'player')
      .setOrigin(0.5, 168 / 176).setScale(this.hasCitizen ? 1 : 3.5);
    this.shadow = scene.add.ellipse(242, 446, 155, 20, 0x030713, 0.76);
    this.fx = scene.add.graphics();
    this.actors = scene.add.container(0, 0, [
      scene.add.ellipse(665, 446, 384, 39, 0x030713, 0.73),
      this.shadow,
      this.monster, this.fx, this.citizen
    ]);
    this.stage.add(this.actors).setScrollFactor(0, 0, true);
    this.curtains = scene.add.graphics().setScrollFactor(0).setDepth(101);
    this.title = scene.add.text(480, 505, name, {
      fontFamily: 'Georgia, serif', fontSize: '25px', fontStyle: 'bold', color: '#ffda94'
    }).setLetterSpacing(4).setDepth(102).setOrigin(0.5).setScrollFactor(0).setVisible(false);
  }

  public get frame(): number | undefined {
    return this.hasSheet && this.actors.active ? Number(this.monster.frame.name) : undefined;
  }

  public show(phase: IntroPhase, t: number, delta: number): void {
    this.clock += delta;
    const opening = phase === 'gate';
    const exit = phase === 'recover';
    const reveal = opening ? smooth((t - 0.21) / 0.36) : 1;
    const cut = exit && t >= 0.55;
    if (opening) {
      this.stage.setVisible(t >= 0.21);
      drawPortcullis(this.gate, smooth((t - 0.38) / 0.62) ** 2);
    } else if (!this.closed) {
      this.closed = true;
      drawPortcullis(this.gate, 1);
    }

    // Se abre el plano de combate bajo el cierre de bandas, sin tocar la cámara ni los cuerpos.
    if (cut) {
      this.stage.setDepth(1).setPosition(0, 0);
      this.shade.setFillStyle(0x03091b, 0.46);
      this.actors.setVisible(false);
    } else {
      this.animateActors(phase, t);
    }
    const band = opening
      ? t < 0.21 ? 272 * smooth(t / 0.21) : 272 - reveal * 206
      : exit ? cut ? 272 * (1 - smooth((t - 0.55) / 0.45)) : 66 + 206 * smooth(t / 0.55) : 66;
    this.drawBands(band, !opening && !exit);
  }

  private animateActors(phase: IntroPhase, t: number): void {
    const f = pose(phase, t);
    const roaring = phase === 'roar';
    const inhaling = phase === 'inhale';
    const shake = roaring ? 6 * (1 - t) : phase === 'stare' ? 6 * Math.max(0, 1 - t * 5) : 0;
    const jolt = Math.sin(this.clock * 0.098) * shake;
    const lunge = roaring ? smooth(t * 10) : phase === 'recover' ? 1 - smooth(t * 2) : 0;
    const push = inhaling ? smooth(t) : roaring ? 1 : lunge;
    const glare = phase === 'stare' ? 1 - smooth(t * 1.35) : phase === 'gate' ? 1 : 0;
    this.shade.setFillStyle(0x03091b, 0.18 + glare * 0.28);
    if (this.hasSheet) this.monster.setFrame(f);
    else {
      const key = f === 0 ? 'stone' : inhaling ? 'inhale' : roaring ? 'roar' : 'idle';
      this.monster.setTexture('boss_gargoyle_' + key);
    }
    const magnify = 1 + 0.06 * push + 0.047 * lunge;
    this.monster.setScale(magnify * (this.hasSheet ? 1 : 3))
      .setPosition(664 - 34 * lunge + jolt, 449 + jolt * 0.4);
    if (this.hasCitizen) {
      const idle = Math.floor(this.clock / 240) % 2;
      const brace = t < 0.4 ? 2 : t < 0.76 ? 3 : 4;
      const recoil = t < 0.15 ? 4 : t < 0.65 ? 5 : t < 0.9 ? 4 : 3;
      this.citizen.setFrame(roaring ? recoil : inhaling ? brace : phase === 'recover' ? 2 : idle);
    }
    const slide = roaring ? smooth((t - 0.12) / 0.32) : phase === 'recover' ? 1 : 0;
    this.citizen.setX(242 - slide * 55).setAngle(roaring ? -4 * slide : 0);
    this.shadow.setX(this.citizen.x);
    this.actors.setY(Math.round(jolt * 0.7));
    const g = this.fx.clear();
    if (phase === 'stare') {
      for (const x of [360, 425, 540, 600]) drawImpactSparks(g, x, 390, t * 2);
      if (f === 1 && this.hasSheet) {
        const glint = Math.sin(Math.PI * (t - 0.17) / 0.66);
        g.fillStyle(0xff791b, 0.32 * glint).fillCircle(600, 246, 15);
        g.fillStyle(0xffea85, glint).fillEllipse(600, 246, 82 * glint, 3);
      }
    }
    if (inhaling) {
      for (let i = 0; i < 22; i++) {
        const d = 1 - (t + i / 22) % 1;
        const y = f === 2 ? 215 : f === 3 ? 189 : 146;
        g.fillStyle(0xffd189, Math.sin(d * Math.PI)).fillRect(592 - 268 * d, y + Math.sin(i * 9) * 131 * d, 6, 2);
      }
    }
    if (roaring) {
      drawWind(g, t, this.monster.x - (f === 5 ? 162 : 182), f === 7 ? 254 : 184);
      if (f === 7) drawImpactSparks(g, 484, 444, (t - 0.64) * 3);
    }
  }

  private drawBands(height: number, showTitle: boolean): void {
    const g = this.curtains.clear();
    g.fillStyle(0x040711).fillRect(0, 0, 960, height).fillRect(0, 540 - height, 960, height);
    this.title.setVisible(showTitle);
    if (!showTitle) return;
    for (const side of [-1, 1]) {
      const x = 480 + side * (this.title.width / 2 + 24);
      g.lineStyle(1, 0xc99555).lineBetween(x, 505, x + 104 * side, 505);
      g.fillStyle(0xf3bb6d).fillTriangle(x, 500, x + side * 8, 505, x, 510);
    }
  }

  public finish(): void {
    this.actors.destroy();
    this.curtains.destroy();
    this.title.destroy();
  }

  public destroy(): void {
    this.stage.destroy();
    this.curtains.destroy();
    this.title.destroy();
  }
}

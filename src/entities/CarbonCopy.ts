import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { LevelDefinition } from '../types/game';
import type { BaseBoss } from './bosses/BaseBoss';
import { RegistrySealBoss } from './bosses/RegistrySealBoss';
import type { Player } from './Player';

const LIFE_MS = 3200;
const INK = 0x63f6e4;
const REFLECTABLE = new Set(['debt', 'citation', 'freeze', 'traffic_cone', 'customs_crate']);

/** El mismo duplicado ocupa un sello o recibe un ataque. Solo existe una copia por jugador. */
export class CarbonCopy {
  private readonly copy: Phaser.Physics.Arcade.Image;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly links: Phaser.Physics.Arcade.Collider[] = [];
  private remaining = 0;
  private dashing = false;
  public stamped = false;
  public solved = false;
  public counters = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly level: LevelDefinition,
    private readonly player: Player,
    private readonly boss: BaseBoss,
    shots: Phaser.Physics.Arcade.Group
  ) {
    this.ink = scene.add.graphics().setDepth(15);
    this.copy = scene.physics.add.image(0, 0, player.texture.key, player.frame.name)
      .setDepth(17).setTintFill(INK).setImmovable(true);
    const body = this.copy.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false).setSize(28, 42).setOffset(this.copy.width / 2 - 14, this.copy.height - 42);
    this.clear();
    const intercept = scene.physics.add.overlap(this.copy, shots, (_copy, item) => {
      const shot = item as Phaser.Physics.Arcade.Sprite;
      if (!shot.active || !this.canCounter() || !REFLECTABLE.has(shot.getData('kind'))) return;
      shot.destroy();
      this.counter();
    });
    this.links.push(intercept);
    if (boss instanceof RegistrySealBoss) {
      this.links.push(scene.physics.add.overlap(this.copy, boss.getSealHitbox(), () => {
        if (this.canCounter()) this.counter();
      }));
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  get active(): boolean { return this.remaining > 0; }

  private canCounter(): boolean {
    return this.active && this.player.hp > 0 && this.boss.isBossActive && !!this.boss.bossDef.counterDamage;
  }

  private counter(): void {
    const { scene, copy, boss } = this;
    const damage = boss.bossDef.counterDamage ?? 0;
    this.clear();
    this.counters++;
    spawnShockwaveRing(scene, copy.x, copy.y, INK, 56);
    spawnFloatingText(scene, copy.x, copy.y - 59, '¡DEVUELTO!', '#7affeb');
    SoundFX.getInstance().playShieldBreak();
    if (boss instanceof RegistrySealBoss && boss.isShieldActive()) boss.damageFolio(damage);
    else boss.takeDamage(damage);
  }

  private clear(): void {
    this.remaining = 0;
    this.stamped = false;
    this.copy.disableBody(true, true);
  }

  /** Devuelve la bonificación una sola vez. La vida de la copia usa tiempo de simulación. */
  public update(delta: number): number {
    const { player, copy, ink } = this;
    const puzzle = this.level.copyPuzzle;
    if (this.active) {
      this.remaining -= delta;
      if (this.remaining <= 0 || player.hp <= 0) this.clear();
    }
    if (player.isDashing && !this.dashing && player.hp > 0) {
      this.remaining = LIFE_MS;
      copy.setTexture(player.texture.key, player.frame.name).setFlipX(player.flipX);
      copy.enableBody(true, player.x, player.y, true, true);
      this.stamped = !!puzzle && !this.solved && this.onSeal(puzzle.source);
    }
    this.dashing = player.isDashing;
    ink.clear();
    if (this.active) {
      const life = this.remaining / LIFE_MS;
      copy.setAlpha(0.24 + life * 0.36);
      ink.fillStyle(INK, 0.95).fillRect(copy.x - 16, copy.y + 21, 32 * life, 2);
    }
    if (!puzzle || this.solved) return 0;
    this.drawSeal(puzzle.source, this.stamped, 1);
    this.drawSeal(puzzle.target, this.onSeal(puzzle.target), 2);
    if (!this.stamped || !this.onSeal(puzzle.target)) return 0;
    this.solved = true;
    this.clear();
    ink.clear();
    spawnBurst(this.scene, player.x, player.y, INK, 12);
    spawnFloatingText(this.scene, player.x, player.y - 46, 'COPIA LEGALIZADA  −' + puzzle.bonusMs / 1000 + ' s');
    SoundFX.getInstance().playPickup();
    return puzzle.bonusMs;
  }

  private onSeal(p: { x: number; y: number }): boolean {
    const body = this.player.arcadeBody;
    return Math.abs(body.center.x - p.x) <= 36 && Math.abs(body.bottom - p.y) <= 5 && body.blocked.down;
  }

  private drawSeal(p: { x: number; y: number }, lit: boolean, count: number): void {
    const color = lit ? INK : 0xffdc90;
    this.ink.fillStyle(0x132534).fillRoundedRect(p.x - 36, p.y - 4, 72, 12, 4);
    this.ink.lineStyle(2, color).lineBetween(p.x - 33, p.y - 3, p.x + 33, p.y - 3);
    this.ink.fillStyle(color);
    for (let i = 0; i < count; i++) this.ink.fillRect(p.x - count * 3 + 6 * i, p.y, 3, 6);
  }

  private destroy(): void {
    for (const link of this.links) if (link.world) link.destroy();
    this.ink.destroy();
    this.copy.destroy();
  }
}

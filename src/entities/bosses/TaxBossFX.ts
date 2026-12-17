import Phaser from 'phaser';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';

export type TaxTelegraphKind = 'none' | 'citacion' | 'congelamiento';

/**
 * Visual telegraphing and Phase 2 rage aura for the Tax Monster Boss.
 * Keeps TaxMonsterBoss.ts lean and ensures deterministic cleanup on SHUTDOWN/defeat.
 */
export class TaxBossFX {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private telegraphKind: TaxTelegraphKind = 'none';
  private telegraphTimerMs = 0;
  private telegraphDurationMs = 320;
  private targetX = 0;
  private targetY = 0;
  private pulseMs = 0;
  private sparkTimerMs = 0;
  private destroyed = false;

  constructor(private readonly scene: Phaser.Scene, x: number, y: number) {
    this.gfx = scene.add.graphics().setDepth(18);
    this.label = scene.add
      .text(x, y - 62, '', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffa657',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(24)
      .setVisible(false);
  }

  public startTelegraph(
    kind: Exclude<TaxTelegraphKind, 'none'>,
    durationMs: number,
    targetX: number,
    targetY: number
  ): void {
    if (this.destroyed) return;
    this.telegraphKind = kind;
    this.telegraphDurationMs = Math.max(1, durationMs);
    this.telegraphTimerMs = durationMs;
    this.targetX = targetX;
    this.targetY = targetY;

    if (kind === 'citacion') {
      this.label.setText('⚠ APUNTANDO CITACIÓN').setColor('#ffa657').setVisible(true);
    } else {
      this.label.setText('❄ CARGANDO CONGELAMIENTO').setColor('#7dd3fc').setVisible(true);
    }
  }

  public clearTelegraph(): void {
    this.telegraphKind = 'none';
    this.telegraphTimerMs = 0;
    if (!this.destroyed) this.label.setVisible(false);
  }

  public getWarningText(): string {
    if (this.telegraphKind === 'citacion') return '⚠ CITACIÓN: ¡PREPÁRATE!';
    if (this.telegraphKind === 'congelamiento') return '❄ CONGELAMIENTO: ¡MUÉVETE!';
    return '';
  }

  public update(deltaMs: number, bossX: number, bossY: number, enraged: boolean): void {
    if (this.destroyed) return;
    this.pulseMs += deltaMs;
    this.gfx.clear();

    if (enraged) {
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseMs * 0.014);
      this.gfx.fillStyle(0xf85149, 0.12 + 0.1 * pulse);
      this.gfx.fillCircle(bossX, bossY, 54 + pulse * 8);
      this.gfx.lineStyle(2, 0xff7b72, 0.55 + 0.35 * pulse);
      this.gfx.strokeCircle(bossX, bossY, 50 + pulse * 6);

      this.sparkTimerMs -= deltaMs;
      if (this.sparkTimerMs <= 0) {
        this.sparkTimerMs = 340;
        spawnBurst(this.scene, bossX + Phaser.Math.Between(-24, 24), bossY - 26, 0xffd33d, 2, 55, 3);
      }
    }

    if (this.telegraphKind === 'none') return;

    this.telegraphTimerMs = Math.max(0, this.telegraphTimerMs - deltaMs);
    const ratio = 1 - this.telegraphTimerMs / this.telegraphDurationMs;
    this.label.setPosition(bossX, bossY - 62);

    if (this.telegraphKind === 'citacion') {
      this.gfx.lineStyle(2, 0xffa657, 0.35 + 0.55 * ratio);
      this.gfx.lineBetween(bossX - 24, bossY, this.targetX, this.targetY);
      this.gfx.lineStyle(2, 0xf85149, 0.5 + 0.45 * ratio);
      this.gfx.strokeCircle(this.targetX, this.targetY, Math.max(10, 26 - ratio * 14));
    } else if (this.telegraphKind === 'congelamiento') {
      const radius = 26 + ratio * 30;
      this.gfx.fillStyle(0x38bdf8, 0.14 + 0.16 * ratio);
      this.gfx.fillCircle(bossX - 24, bossY + 6, radius);
      this.gfx.lineStyle(2, 0x7dd3fc, 0.65 + 0.3 * ratio);
      this.gfx.strokeCircle(bossX - 24, bossY + 6, radius);
    }
  }

  public triggerPhaseTwoTransition(bossX: number, bossY: number): void {
    if (this.destroyed) return;
    this.scene.cameras.main.shake(180, 0.012);
    spawnShockwaveRing(this.scene, bossX, bossY, 0xf85149, 82);
    spawnBurst(this.scene, bossX, bossY, 0xff7b72, 14, 150, 5);
    spawnFloatingText(this.scene, bossX, bossY - 58, '¡MORA ACUMULADA! FASE 2', '#ff7b72', '14px');
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.gfx.active) this.gfx.destroy();
    if (this.label.active) this.label.destroy();
  }
}

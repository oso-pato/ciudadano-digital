import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import {
  spawnBurst,
  spawnFloatingText,
  spawnShockwaveRing
} from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';
import { BossRoarState, type BossRoarTelemetry } from './BossRoarState';
import { TaxBossFX } from './TaxBossFX';

type TaxAttackPattern = 'deudas_infinitas' | 'citacion' | 'congelamiento';

export class TaxMonsterBoss extends BaseBoss {
  private attackCooldownMs = 1150;
  private patternIndex = 0;
  private floatPhase = 0;
  private phaseTwoTriggered = false;
  private strikingMs = 0;
  private pendingAttack: Exclude<TaxAttackPattern, 'deudas_infinitas'> | null = null;
  private telegraphRemainingMs = 0;
  private aimedX = 0;
  private aimedY = 0;
  private cleanedUp = false;

  private readonly bossFx: TaxBossFX;
  private readonly roarState: BossRoarState | null;
  private readonly useGargoyleVisual: boolean;
  private readonly onSceneShutdown: () => void;
  private readonly patterns: TaxAttackPattern[] = [
    'deudas_infinitas',
    'citacion',
    'congelamiento'
  ];

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_taxes', enemyShots, onDefeated);
    this.useGargoyleVisual = Boolean(
      def.roar?.useGargoyleVisual &&
        scene.textures.exists('boss_gargoyle_stone') &&
        scene.textures.exists('boss_gargoyle_roar')
    );
    if (this.useGargoyleVisual) {
      this.setTexture('boss_gargoyle_stone');
      this.setFlipX(true);
    }
    this.setDepth(19);
    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(66, 76);
    body.setOffset(Math.round((this.width - 66) / 2), Math.round((this.height - 76) / 2));

    this.bossFx = new TaxBossFX(scene, def.spawnX, def.spawnY);
    this.roarState = def.roar?.enabled ? new BossRoarState(scene, def.roar, def.name) : null;
    this.onSceneShutdown = (): void => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public get inIntro(): boolean {
    return this.roarState?.inIntro ?? false;
  }

  public stopAudio(): void {
    this.roarState?.stopAudio();
  }

  public override activate(): void {
    super.activate();
    if (this.roarState) {
      this.roarState.trigger('intro', this.x, this.y);
      this.applyVisualPose();
    }
  }

  public override takeDamage(amount = 1): boolean {
    const scene = this.scene;
    const { x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;

    spawnBurst(scene, x, y, 0xffd33d, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwoTriggered && this.hp <= this.maxHp / 2) {
      this.phaseTwoTriggered = true;
      this.bossFx.triggerPhaseTwoTransition(x, y);
      if (this.roarState && this.bossDef.roar?.phaseTwoRoar) {
        this.pendingAttack = null;
        this.telegraphRemainingMs = 0;
        this.bossFx.clearTelegraph();
        this.roarState.trigger('enraged', x, y);
      } else {
        SoundFX.getInstance().playBossAttack();
      }
    }

    if (defeated) {
      spawnBurst(scene, x, y, 0xffd33d, 22, 210, 7);
      spawnShockwaveRing(scene, x, y, 0x00f5d4, 96);
      spawnFloatingText(scene, x, y - 40, '¡IMPUESTOS DIGITALIZADOS!', '#00f5d4', '16px');
      scene.cameras.main.shake(220, 0.014);
    }

    return defeated;
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    this.roarState?.destroy();
    this.bossFx.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;
    if (this.roarState?.inIntro) {
      this.roarState.update(deltaMs, this.x, this.y, this.flipX);
      this.applyVisualPose();
      return;
    }

    const enraged = this.hp <= this.maxHp / 2;
    const roaring = this.roarState?.isActive() ?? false;
    this.floatPhase += deltaMs * (enraged ? 0.0045 : 0.003);
    this.y = this.bossDef.spawnY - (roaring ? 24 : 40) + Math.sin(this.floatPhase) * (roaring ? 10 : 42);
    this.setFlipX(player.x < this.x);
    this.strikingMs = Math.max(0, this.strikingMs - deltaMs);
    this.roarState?.update(deltaMs, this.x, this.y, this.flipX);
    const scale = this.roarState?.getScaleOffset() ?? { sx: 1, sy: 1 };
    this.setScale(scale.sx, scale.sy);
    this.applyVisualPose();
    this.bossFx.update(deltaMs, this.x, this.y, enraged);

    if (this.roarState?.isActive()) return;

    const pace = enraged ? 0.78 : 1;

    if (this.pendingAttack) {
      this.telegraphRemainingMs -= deltaMs;
      if (this.telegraphRemainingMs > 0) return;

      this.strikingMs = 260;
      const attack = this.pendingAttack;
      this.pendingAttack = null;
      this.bossFx.clearTelegraph();
      if (attack === 'citacion') {
        this.castCitation(enraged);
        this.attackCooldownMs = Math.round(1120 * pace);
      } else {
        this.castAccountFreeze();
        this.attackCooldownMs = Math.round(1550 * pace);
      }
      return;
    }

    this.attackCooldownMs -= deltaMs;
    if (this.attackCooldownMs > 0) return;

    const pattern = this.patterns[this.patternIndex % this.patterns.length];
    this.patternIndex += 1;

    if (pattern === 'deudas_infinitas') {
      this.strikingMs = 260;
      this.castInfiniteDebts(enraged);
      this.attackCooldownMs = Math.round(1500 * pace);
      return;
    }

    this.pendingAttack = pattern;
    this.aimedX = player.x;
    this.aimedY = player.y;
    const telegraphMs = Math.round((pattern === 'citacion' ? 320 : 340) * pace);
    this.telegraphRemainingMs = telegraphMs;
    this.bossFx.startTelegraph(pattern, telegraphMs, this.aimedX, this.aimedY);
  }

  public getWarningText(): string {
    return this.roarState?.getWarningText() || this.bossFx.getWarningText();
  }

  public getRoarTelemetry(): BossRoarTelemetry | undefined {
    return this.roarState?.getTelemetry();
  }

  private applyVisualPose(): void {
    if (!this.useGargoyleVisual) {
      this.pose(this.pendingAttack ? 'ready' : this.strikingMs ? 'attack' : 'idle');
      return;
    }
    const roarPhase = this.roarState?.getPhase() ?? 'none';
    let key = 'boss_gargoyle_idle';
    if (!this.isBossActive || this.inIntro) key = 'boss_gargoyle_stone';
    else if (roarPhase === 'inhale') key = 'boss_gargoyle_inhale';
    else if (roarPhase === 'roar' || this.strikingMs > 0 || this.pendingAttack) {
      key = 'boss_gargoyle_roar';
    }
    if (this.texture.key !== key) this.setTexture(key);
  }

  private castInfiniteDebts(enraged: boolean): void {
    const velocities = enraged
      ? [
          { vx: -200, vy: -280 },
          { vx: -290, vy: -330 },
          { vx: -380, vy: -260 },
          { vx: -460, vy: -290 }
        ]
      : [
          { vx: -220, vy: -265 },
          { vx: -315, vy: -315 },
          { vx: -410, vy: -235 }
        ];

    spawnFloatingText(this.scene, this.x - 10, this.y - 48, 'DEUDAS INFINITAS', '#ffd33d', '11px');
    SoundFX.getInstance().playBossAttack();

    for (const v of velocities) {
      const debt = this.enemyShots.create(
        this.x - 30,
        this.y - 10,
        'proj_debt'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!debt) continue;

      const body = debt.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setBounce(0.84, 0.84);
      body.setVelocity(v.vx, v.vy);
      body.setAngularVelocity(-240);
      debt.setDepth(22);
      debt.setData('kind', 'debt');
      debt.setData('bornAt', this.scene.time.now);
    }
  }

  private castCitation(enraged: boolean): void {
    const offsets = enraged ? [-0.14, 0, 0.14] : [0];
    const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, this.aimedX, this.aimedY);
    const speed = enraged ? 420 : 390;

    spawnFloatingText(this.scene, this.x - 10, this.y - 48, '¡CITACIÓN!', '#ffa657', '11px');

    for (const offset of offsets) {
      const citation = this.enemyShots.create(
        this.x - 24,
        this.y,
        'proj_citation'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!citation) continue;

      const body = citation.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      const angle = baseAngle + offset;
      body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      citation.setRotation(angle);
      citation.setDepth(22);
      citation.setData('kind', 'citation');
      citation.setData('bornAt', this.scene.time.now);
    }
  }

  private castAccountFreeze(): void {
    spawnShockwaveRing(this.scene, this.x - 26, this.y + 8, 0x38bdf8, 34);
    spawnFloatingText(this.scene, this.x - 10, this.y - 48, 'CONGELAR CUENTA', '#7dd3fc', '11px');
    SoundFX.getInstance().playFreezeAttack();

    const orb = this.enemyShots.create(
      this.x - 26,
      this.y + 8,
      'proj_freeze'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!orb) return;

    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, this.aimedX, this.aimedY);
    const speed = 310;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    orb.setDepth(22);
    orb.setData('kind', 'freeze');
    orb.setData('bornAt', this.scene.time.now);
  }
}

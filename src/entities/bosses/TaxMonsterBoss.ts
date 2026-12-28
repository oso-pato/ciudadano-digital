import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { GARGOYLE_FRAMES, GARGOYLE_SCALE } from '../../data/levelDefs/gargoyle';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';
import { BossRoarState, type BossRoarTelemetry } from './BossRoarState';
import { BOSS_SHELF_SPRITE_Y, TaxArenaStage } from './TaxArenaStage';
import {
  resolveGargoyleSheetFrame,
  spawnAccountFreezeOrb,
  spawnCitationShots,
  spawnInfiniteDebts,
  type TaxAttackPattern
} from './TaxBossCombat';
import { TaxBossFX } from './TaxBossFX';

export class TaxMonsterBoss extends BaseBoss {
  private attackCooldownMs = 920;
  private patternIndex = 0;
  private floatPhase = 0;
  private phaseTwoTriggered = false;
  private pendingPhaseTwoRoar = false;
  private strikingMs = 0;
  private windupMs = 0;
  private hurtMs = 0;
  private lastAttack: TaxAttackPattern = 'deudas_infinitas';
  private pendingAttack: Exclude<TaxAttackPattern, 'deudas_infinitas'> | null = null;
  private telegraphRemainingMs = 0;
  private aimedX = 0;
  private aimedY = 0;
  private activeFrame: number = GARGOYLE_FRAMES.PERCH_IDLE;
  private cleanedUp = false;

  private readonly arenaStage: TaxArenaStage;
  private readonly bossFx: TaxBossFX;
  private readonly roarState: BossRoarState | null;
  private readonly hasGargoyleSheet: boolean;
  private readonly useFallbackGargoyle: boolean;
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
    this.arenaStage = new TaxArenaStage(scene, def.arenaLeftX, def.arenaRightX);

    this.hasGargoyleSheet = Boolean(
      def.roar?.useGargoyleVisual &&
        scene.textures.exists('gargola') &&
        scene.textures.get('gargola').has('29')
    );
    this.useFallbackGargoyle = Boolean(
      !this.hasGargoyleSheet &&
        def.roar?.useGargoyleVisual &&
        scene.textures.exists('boss_gargoyle_stone')
    );

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);

    if (this.hasGargoyleSheet) {
      this.setTexture('gargola', GARGOYLE_FRAMES.PERCH_IDLE);
      this.setScale(GARGOYLE_SCALE);
      this.setFlipX(false);
      this.setPosition(def.spawnX, BOSS_SHELF_SPRITE_Y);
      const uw = Math.round(70 / GARGOYLE_SCALE);
      const uh = Math.round(86 / GARGOYLE_SCALE);
      body.setSize(uw, uh);
      body.setOffset(Math.round((240 - uw) / 2), Math.round((208 - uh) / 2) + 12);
    } else {
      if (this.useFallbackGargoyle) {
        this.setTexture('boss_gargoyle_stone').setFlipX(true);
      }
      body.setSize(66, 76);
      body.setOffset(Math.round((this.width - 66) / 2), Math.round((this.height - 76) / 2));
    }

    this.setDepth(19);
    this.bossFx = new TaxBossFX(scene, def.spawnX, def.spawnY);
    this.roarState = def.roar?.enabled ? new BossRoarState(scene, def.roar, this.arenaStage) : null;
    this.onSceneShutdown = (): void => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public get inIntro(): boolean { return false; }
  public get currentFrameIndex(): number { return this.activeFrame; }
  public tickArena(deltaMs: number): void { this.arenaStage.update(deltaMs); }

  public stopAudio(): void {
    this.roarState?.stopAudio();
    this.arenaStage.setRoarTremor(0, -1);
  }

  public override activate(): void {
    super.activate();
    if (this.roarState) {
      this.roarState.trigger('intro', this.x, this.y);
      this.applyVisualPose();
    } else {
      this.arenaStage.closeArenaGate();
    }
  }

  public override takeDamage(amount = 1): boolean {
    const scene = this.scene;
    const { x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;

    this.hurtMs = 190;
    spawnBurst(scene, x, y, 0xffd33d, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwoTriggered && this.hp <= (this.bossDef.phaseTwoHp ?? this.maxHp / 2)) {
      this.phaseTwoTriggered = true;
      this.bossFx.triggerPhaseTwoTransition(x, y);
      if (this.roarState && this.bossDef.roar?.phaseTwoRoar) {
        if (this.roarState.isActive()) this.pendingPhaseTwoRoar = true;
        else this.startPhaseTwoRoar();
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

  private startPhaseTwoRoar(): void {
    this.pendingPhaseTwoRoar = false;
    this.pendingAttack = null;
    this.windupMs = 0;
    this.telegraphRemainingMs = 0;
    this.bossFx.clearTelegraph();
    this.roarState?.trigger('enraged', this.x, this.y);
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    this.arenaStage.setRoarTremor(0, -1);
    this.roarState?.destroy();
    this.bossFx.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    const facingLeft = player.x <= this.x;
    this.strikingMs = Math.max(0, this.strikingMs - deltaMs);
    this.windupMs = Math.max(0, this.windupMs - deltaMs);
    this.hurtMs = Math.max(0, this.hurtMs - deltaMs);

    if (this.roarState?.isActive()) {
      const faceRoarLeft = this.roarState.getPhase() === 'perch' ? true : facingLeft;
      this.setFlipX(this.hasGargoyleSheet ? !faceRoarLeft : faceRoarLeft);
      this.roarState.update(deltaMs, this.x, this.y, faceRoarLeft, player);
      const pos = this.roarState.position;
      this.setPosition(pos.x, pos.y);
      const scale = this.roarState.getScaleOffset();
      const base = this.hasGargoyleSheet ? GARGOYLE_SCALE : 1;
      this.setScale(base * scale.sx, base * scale.sy);
      this.applyVisualPose();
      this.bossFx.update(deltaMs, this.x, this.y, this.hp <= (this.bossDef.phaseTwoHp ?? this.maxHp / 2));
      return;
    }

    if (this.pendingPhaseTwoRoar) {
      this.startPhaseTwoRoar();
      return;
    }

    const enraged = this.hp <= (this.bossDef.phaseTwoHp ?? this.maxHp / 2);
    this.floatPhase += deltaMs * (enraged ? 0.0046 : 0.0032);
    const targetY = this.bossDef.spawnY - 40 + Math.sin(this.floatPhase) * 42;
    this.x = Phaser.Math.Linear(this.x, this.bossDef.spawnX - 36, Math.min(1, deltaMs * 0.005));
    this.y = Phaser.Math.Linear(this.y, targetY, Math.min(1, deltaMs * 0.01));
    this.setFlipX(this.hasGargoyleSheet ? !facingLeft : facingLeft);

    const base = this.hasGargoyleSheet ? GARGOYLE_SCALE : 1;
    this.setScale(base, base);
    this.roarState?.update(deltaMs, this.x, this.y, facingLeft, player);
    this.applyVisualPose();
    this.bossFx.update(deltaMs, this.x, this.y, enraged);

    const pace = enraged ? 0.78 : 1;
    if (this.windupMs > 0) {
      if (this.windupMs <= deltaMs) {
        this.windupMs = 0;
        this.strikingMs = 280;
        spawnInfiniteDebts(this.scene, this.enemyShots, this.x, this.y, enraged);
        this.attackCooldownMs = Math.round(1380 * pace);
      }
      return;
    }

    if (this.pendingAttack) {
      this.telegraphRemainingMs -= deltaMs;
      if (this.telegraphRemainingMs > 0) return;

      this.strikingMs = 280;
      const attack = this.pendingAttack;
      this.lastAttack = attack;
      this.pendingAttack = null;
      this.bossFx.clearTelegraph();
      if (attack === 'citacion') {
        spawnCitationShots(this.scene, this.enemyShots, this.x, this.y, this.aimedX, this.aimedY, enraged);
        this.attackCooldownMs = Math.round(1120 * pace);
      } else {
        spawnAccountFreezeOrb(this.scene, this.enemyShots, this.x, this.y, this.aimedX, this.aimedY);
        this.attackCooldownMs = Math.round(1520 * pace);
      }
      return;
    }

    this.attackCooldownMs -= deltaMs;
    if (this.attackCooldownMs > 0) return;

    const pattern = this.patterns[this.patternIndex % this.patterns.length];
    this.patternIndex += 1;
    this.lastAttack = pattern;
    if (pattern === 'deudas_infinitas') {
      this.windupMs = Math.round(210 * pace);
      return;
    }
    this.pendingAttack = pattern;
    this.aimedX = player.x;
    this.aimedY = player.y;
    this.telegraphRemainingMs = Math.round((pattern === 'citacion' ? 320 : 340) * pace);
    this.bossFx.startTelegraph(pattern, this.telegraphRemainingMs, this.aimedX, this.aimedY);
  }

  public getWarningText(): string {
    return this.roarState?.getWarningText() || this.bossFx.getWarningText();
  }

  public getRoarTelemetry(): BossRoarTelemetry | undefined {
    return this.roarState?.getTelemetry();
  }

  private applyVisualPose(): void {
    if (this.hasGargoyleSheet) {
      const frame = resolveGargoyleSheetFrame({
        isBossActive: this.isBossActive,
        roarActive: Boolean(this.roarState?.isActive()),
        roarFrame: this.roarState?.frame ?? GARGOYLE_FRAMES.PERCH_IDLE,
        hurtMs: this.hurtMs,
        pendingAttack: this.pendingAttack,
        lastAttack: this.lastAttack,
        windupMs: this.windupMs,
        strikingMs: this.strikingMs,
        floatPhase: this.floatPhase,
        y: this.y
      });
      this.activeFrame = frame;
      if (Number(this.frame.name) !== frame) this.setFrame(frame);
      return;
    }
    if (!this.useFallbackGargoyle) {
      this.pose(this.pendingAttack || this.windupMs > 0 ? 'ready' : this.strikingMs ? 'attack' : 'idle');
      return;
    }
    const roarPhase = this.roarState?.getPhase() ?? 'none';
    let key = 'boss_gargoyle_idle';
    if (!this.isBossActive || roarPhase === 'perch') key = 'boss_gargoyle_stone';
    else if (roarPhase === 'inhale' || this.pendingAttack) key = 'boss_gargoyle_inhale';
    else if (roarPhase === 'roar') key = 'boss_gargoyle_roar';
    else if (this.strikingMs > 0) key = 'boss_gargoyle_strike';
    if (this.texture.key !== key) this.setTexture(key);
  }
}

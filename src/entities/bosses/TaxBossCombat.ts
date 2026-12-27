import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { GARGOYLE_FRAMES } from '../../data/levelDefs/gargoyle';
import { spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';

export type TaxAttackPattern = 'deudas_infinitas' | 'citacion' | 'congelamiento';

export interface GargoylePoseInputs {
  isBossActive: boolean;
  roarActive: boolean;
  roarFrame: number;
  hurtMs: number;
  pendingAttack: Exclude<TaxAttackPattern, 'deudas_infinitas'> | null;
  lastAttack: TaxAttackPattern;
  windupMs: number;
  strikingMs: number;
  floatPhase: number;
  y: number;
}

export function resolveGargoyleSheetFrame(state: GargoylePoseInputs): number {
  const F = GARGOYLE_FRAMES;
  if (!state.isBossActive) return F.PERCH_IDLE;
  if (state.roarActive) return state.roarFrame;
  if (state.hurtMs > 0) return F.HURT_RECOIL;
  if (
    state.pendingAttack === 'congelamiento' ||
    (state.strikingMs > 0 && state.lastAttack === 'congelamiento')
  ) {
    return F.ATTACK_FREEZE;
  }
  if (state.pendingAttack === 'citacion' || state.windupMs > 0) {
    return F.ATTACK_WINDUP;
  }
  if (state.strikingMs > 0) {
    return F.ATTACK_THROW;
  }
  const wingBeat = Math.sin(state.floatPhase * 2.4);
  if (state.y > 418) {
    return wingBeat > 0 ? F.GROUND_READY_1 : F.GROUND_READY_2;
  }
  return wingBeat > 0 ? F.HOVER_UP : F.HOVER_DOWN;
}

export function spawnInfiniteDebts(
  scene: Phaser.Scene,
  enemyShots: Phaser.Physics.Arcade.Group,
  x: number,
  y: number,
  enraged: boolean
): void {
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

  spawnFloatingText(scene, x - 10, y - 54, 'DEUDAS INFINITAS', '#ffd33d', '11px');
  SoundFX.getInstance().playBossAttack();

  for (const v of velocities) {
    const debt = enemyShots.create(x - 34, y - 10, 'proj_debt') as Phaser.Physics.Arcade.Sprite | undefined;
    if (!debt) continue;
    const body = debt.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setBounce(0.84, 0.84);
    body.setVelocity(v.vx, v.vy);
    body.setAngularVelocity(-240);
    debt.setDepth(22).setData('kind', 'debt').setData('bornAt', scene.time.now);
  }
}

export function spawnCitationShots(
  scene: Phaser.Scene,
  enemyShots: Phaser.Physics.Arcade.Group,
  x: number,
  y: number,
  aimedX: number,
  aimedY: number,
  enraged: boolean
): void {
  const offsets = enraged ? [-0.14, 0, 0.14] : [0];
  const baseAngle = Phaser.Math.Angle.Between(x, y, aimedX, aimedY);
  const speed = enraged ? 420 : 390;

  spawnFloatingText(scene, x - 10, y - 54, '¡CITACIÓN!', '#ffa657', '11px');

  for (const offset of offsets) {
    const citation = enemyShots.create(x - 30, y, 'proj_citation') as Phaser.Physics.Arcade.Sprite | undefined;
    if (!citation) continue;
    const body = citation.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = baseAngle + offset;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    citation.setRotation(angle).setDepth(22).setData('kind', 'citation').setData('bornAt', scene.time.now);
  }
}

export function spawnAccountFreezeOrb(
  scene: Phaser.Scene,
  enemyShots: Phaser.Physics.Arcade.Group,
  x: number,
  y: number,
  aimedX: number,
  aimedY: number
): void {
  spawnShockwaveRing(scene, x - 30, y + 8, 0x38bdf8, 36);
  spawnFloatingText(scene, x - 10, y - 54, 'CONGELAR CUENTA', '#7dd3fc', '11px');
  SoundFX.getInstance().playFreezeAttack();

  const orb = enemyShots.create(x - 30, y + 8, 'proj_freeze') as Phaser.Physics.Arcade.Sprite | undefined;
  if (!orb) return;
  const body = orb.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false);
  const angle = Phaser.Math.Angle.Between(x, y, aimedX, aimedY);
  body.setVelocity(Math.cos(angle) * 310, Math.sin(angle) * 310);
  orb.setDepth(22).setData('kind', 'freeze').setData('bornAt', scene.time.now);
}

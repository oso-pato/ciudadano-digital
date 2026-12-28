import Phaser from 'phaser';
import { spawnBurst } from '../effects/GameJuice';

export function firePlayerShot(
  scene: Phaser.Scene,
  shots: Phaser.Physics.Arcade.Group,
  x: number,
  y: number,
  facing: 1 | -1
): void {
  const shot = shots.create(x + facing * 20, y - 2, 'player_shot') as Phaser.Physics.Arcade.Sprite | undefined;
  if (!shot) return;
  const shotBody = shot.body as Phaser.Physics.Arcade.Body;
  shotBody.setAllowGravity(false);
  shotBody.setVelocityX(facing * 660);
  shot.setFlipX(facing < 0);
  shot.setDepth(25);
  shot.setData('bornAt', scene.time.now);
  spawnBurst(scene, shot.x, shot.y, 0x00f5d4, 4, 65, 4);
}

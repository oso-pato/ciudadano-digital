import Phaser from 'phaser';
import type { LevelDefinition } from '../types/game';

const PANORAMAS = { impuestos: 0, derechos_reales: 1, aduana: 2, transito: 3, minibus: 3 };

export function buildLevelBackground(scene: Phaser.Scene, level: LevelDefinition): void {
  const width = scene.scale.width;
  const extra = 204;
  const parallax = extra / Math.max(1, level.worldWidth - width);
  if (scene.textures.exists('panoramas')) {
    scene.add.image(0, -22, 'panoramas', PANORAMAS[level.id]).setOrigin(0)
      .setDisplaySize(width + extra, 610).setDepth(-30).setScrollFactor(parallax, 0);
  }
  if (level.id === 'transito') addCableCars(scene);
  scene.add.rectangle(0, 0, width, 540, 0x071627, 0.23).setOrigin(0).setDepth(-25).setScrollFactor(0);
  addPaperDrift(scene, -17);

  const signs = {
    impuestos: ['SAQUE FICHA', 'VUELVA MAÑANA', 'SISTEMA CAÍDO'],
    derechos_reales: ['ARCHIVO CENTRAL', 'FOLIO OBSERVADO', 'SELLO PENDIENTE'],
    transito: ['PARE EN ROJO', 'FOTOMULTA ACTIVA', 'NO HAY SISTEMA'],
    aduana: ['ADUANA NACIONAL', 'DECLARE MERCANCÍA', 'EN REVISIÓN'],
    minibus: []
  };
  signs[level.id].forEach((label, i) => {
    const x = 112 + i * 658;
    const g = scene.add.graphics().setDepth(-15).setScrollFactor(0.53, 0);
    for (const offset of [-54, 54]) {
      g.lineStyle(2, 0x1a1923).lineBetween(x + offset, 0, x + offset, 103);
    }
    g.fillStyle(0x101d28, 0.95).fillRoundedRect(x - 73, 100, 146, 30, 4);
    g.lineStyle(1, 0xd8b47e).strokeRoundedRect(x - 70, 103, 140, 24, 3);
    scene.add.text(x, 115, label, {
      fontSize: '12px', fontStyle: 'bold', color: '#ffdda7'
    }).setOrigin(0.5).setDepth(-14).setScrollFactor(0.53, 0);
  });

  const arenaX = level.boss.arenaLeftX;
  scene.add.rectangle(arenaX, 0, level.boss.arenaRightX - arenaX, level.worldHeight,
    0x240a29, 0.26).setOrigin(0).setDepth(-10);
}

export function addPaperDrift(scene: Phaser.Scene, depth: number): void {
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  let clock = 0;
  const drift = (_time: number, dt: number) => {
    clock += dt * 0.001;
    g.clear();
    for (let i = 0; i < 32; i++) {
      const angle = clock * (1 + i % 3 * 0.3) + i * 12;
      const x = (i * 317 + clock * (9 + i % 6) + 14 * Math.sin(angle)) % 1010 - 25;
      const y = (i * 137 + clock * (10 + i % 5) + Math.sin(angle) * 6) % 560 - 30;
      if (i % 4) {
        g.fillStyle(0xffe6ab, 0.45 + 0.3 * Math.sin(angle)).fillCircle(x, y, 1.3);
      } else {
        const tilt = Math.sin(angle) * 4;
        const fold = Math.cos(angle * 1.6) * 6;
        g.fillStyle(0xfff1cd, 0.68).fillTriangle(x - 6, y + tilt, x + 6, y - tilt, x + 3, y + fold);
        g.fillStyle(0xedcfa1, 0.54).fillTriangle(x - 6, y + tilt, x - 3, y + tilt + fold, x + 3, y + fold);
      }
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, drift);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, drift);
    g.destroy();
  });
}

function addCableCars(scene: Phaser.Scene): void {
  const line = scene.add.graphics().setDepth(-29).setScrollFactor(0.26, 0);
  line.lineStyle(2, 0x192332).lineBetween(0, 139, 1500, 289);
  for (let i = 0; i < 4; i++) {
    const car = scene.add.graphics().setDepth(-28).setScrollFactor(0.26, 0);
    car.lineStyle(3, 0x192332).lineBetween(0, 0, 0, 15);
    car.fillStyle(0x151e2c).fillRoundedRect(-18, 12, 36, 28, 6);
    car.fillStyle(0xd64d38).fillRoundedRect(-16, 13, 32, 25, 5);
    car.fillStyle(0x263647).fillRect(-16, 16, 32, 13);
    for (const x of [-13, -4, 5]) car.fillStyle(0xffc68d, 0.8).fillRect(x, 17, 7, 9);
    const position = (distance: number) => {
      const x = (distance + 215 + i * 375) % 1500 - 30;
      car.setPosition(x, 139 + x * 0.1);
    };
    position(0);
    scene.tweens.addCounter({
      from: 0, to: 1500, duration: 60000, repeat: -1,
      onUpdate: tween => position(tween.getValue() ?? 0)
    });
  }
}

import Phaser from 'phaser';
import { generateGargoyleTextures } from './GargoyleTextures';
import { createTexture, generateWorldAndFxTextures } from './WorldTextures';

function drawPlayerBase(
  g: Phaser.GameObjects.Graphics,
  opts: {
    bodyColor: number;
    leftLegY: number;
    rightLegY: number;
    leftLegX: number;
    rightLegX: number;
    armLift: number;
    dashTrail?: boolean;
  }
): void {
  g.fillStyle(0x00f5d4, opts.dashTrail ? 0.9 : 0.75);
  g.fillRoundedRect(opts.dashTrail ? 0 : 2, 16, opts.dashTrail ? 7 : 5, 13, 2);
  g.fillStyle(opts.bodyColor, 1);
  g.fillRoundedRect(6, 14, 20, 22, 5);
  g.fillStyle(0x79c0ff, 0.35);
  g.fillRect(8, 16, 16, 4);
  g.fillStyle(0x00f5d4, 1);
  g.fillRect(16, 20, 6, 4);
  g.fillStyle(0x58a6ff, 1);
  g.fillRoundedRect(7, 2, 19, 14, 5);
  g.fillStyle(0xa5d6ff, 0.65);
  g.fillRect(10, 3, 12, 2);
  g.fillStyle(0x0d1117, 1);
  g.fillRoundedRect(14, 6, 12, 6, 2);
  g.fillStyle(0x00f5d4, 1);
  g.fillRect(15, 7, 10, 4);
  g.fillStyle(0xffffff, 0.9);
  g.fillRect(21, 7, 3, 2);
  g.fillStyle(0x388bfd, 1);
  g.fillRoundedRect(23, 18 - opts.armLift, 5, 9, 2);
  g.fillStyle(0x0d419d, 1);
  g.fillRoundedRect(opts.leftLegX, opts.leftLegY, 7, 8, 2);
  g.fillRoundedRect(opts.rightLegX, opts.rightLegY, 7, 8, 2);
  g.fillStyle(0x00f5d4, 0.85);
  g.fillRect(opts.leftLegX + 1, opts.leftLegY + 6, 5, 2);
  g.fillRect(opts.rightLegX + 1, opts.rightLegY + 6, 5, 2);
}

export function generateProceduralTextures(scene: Phaser.Scene): void {
  // Ciudadano Digital — frames de animación procedurales
  createTexture(scene, 'player', 32, 44, (g) => {
    drawPlayerBase(g, { bodyColor: 0x1f6feb, leftLegX: 8, leftLegY: 36, rightLegX: 17, rightLegY: 36, armLift: 0 });
  });
  createTexture(scene, 'player_walk_1', 32, 44, (g) => {
    drawPlayerBase(g, { bodyColor: 0x1f6feb, leftLegX: 5, leftLegY: 35, rightLegX: 20, rightLegY: 36, armLift: 2 });
  });
  createTexture(scene, 'player_walk_2', 32, 44, (g) => {
    drawPlayerBase(g, { bodyColor: 0x1f6feb, leftLegX: 11, leftLegY: 36, rightLegX: 15, rightLegY: 34, armLift: -1 });
  });
  createTexture(scene, 'player_jump', 32, 44, (g) => {
    drawPlayerBase(g, { bodyColor: 0x2577f5, leftLegX: 6, leftLegY: 33, rightLegX: 19, rightLegY: 35, armLift: 6 });
  });
  createTexture(scene, 'player_dash', 32, 44, (g) => {
    drawPlayerBase(g, { bodyColor: 0x00d9bd, leftLegX: 4, leftLegY: 35, rightLegX: 17, rightLegY: 34, armLift: 3, dashTrail: true });
  });

  // Disparo del jugador (Firma Digital luminosa)
  createTexture(scene, 'player_shot', 20, 10, (g) => {
    g.fillStyle(0x00f5d4, 0.35);
    g.fillRoundedRect(0, 0, 20, 10, 5);
    g.fillStyle(0x00f5d4, 1);
    g.fillRoundedRect(2, 2, 16, 6, 3);
    g.fillStyle(0xffffff, 1);
    g.fillRect(10, 3, 6, 4);
  });

  // Esbirro 1: Inspector Maltratador
  createTexture(scene, 'minion_inspector', 32, 42, (g) => {
    g.fillStyle(0x484f58, 1);
    g.fillRoundedRect(4, 14, 24, 22, 4);
    g.fillStyle(0x6e7681, 0.6);
    g.fillRect(6, 15, 20, 4);
    g.fillStyle(0xe3b341, 1);
    g.fillRoundedRect(7, 2, 18, 12, 4);
    g.fillStyle(0xf85149, 1);
    g.fillRect(14, 15, 4, 14);
    g.fillStyle(0x9e6a03, 1);
    g.fillRoundedRect(1, 19, 9, 13, 2);
    g.fillStyle(0xf0f6fc, 1);
    g.fillRect(3, 21, 5, 8);
    g.fillStyle(0x161b22, 1);
    g.fillRect(9, 6, 5, 3);
    g.fillRect(18, 6, 5, 3);
    g.fillStyle(0x21262d, 1);
    g.fillRect(7, 36, 7, 6);
    g.fillRect(18, 36, 7, 6);
  });

  // Esbirro 2: Cajero Impaciente
  createTexture(scene, 'minion_cajero', 34, 42, (g) => {
    g.fillStyle(0x8a4b08, 1);
    g.fillRoundedRect(4, 14, 26, 22, 5);
    g.fillStyle(0xd29922, 1);
    g.fillRoundedRect(7, 2, 20, 13, 4);
    g.fillStyle(0x2ea043, 1);
    g.fillRect(6, 1, 22, 4);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(9, 7, 6, 4);
    g.fillRect(19, 7, 6, 4);
    g.fillStyle(0xffa657, 1);
    g.fillRect(15, 8, 4, 2);
    g.fillStyle(0xf0883e, 1);
    g.fillRoundedRect(25, 17, 8, 9, 2);
    g.fillStyle(0x21262d, 1);
    g.fillRect(8, 36, 7, 6);
    g.fillRect(19, 36, 7, 6);
  });

  // Esbirro 3: Archivador Hostil
  createTexture(scene, 'minion_archivador', 34, 42, (g) => {
    g.fillStyle(0x484f58, 1);
    g.fillRoundedRect(3, 10, 28, 28, 4);
    g.fillStyle(0x8b949e, 1);
    g.fillRect(6, 14, 22, 6);
    g.fillRect(6, 23, 22, 6);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(12, 6, 3);
    g.fillCircle(22, 6, 3);
  });

  // Esbirro 4: Tramoyista con Escudo Frontal (el escudo va en el lado derecho, flipX lo invierte)
  createTexture(scene, 'minion_tramoyista', 40, 44, (g) => {
    // Cuerpo y uniforme oscuro de Derechos Reales
    g.fillStyle(0x3b2f63, 1);
    g.fillRoundedRect(4, 15, 22, 22, 4);
    g.fillStyle(0x6e40c9, 0.75);
    g.fillRect(6, 17, 16, 5);
    // Casco / cabeza
    g.fillStyle(0x8b949e, 1);
    g.fillRoundedRect(6, 3, 18, 12, 4);
    g.fillStyle(0xa371f7, 1);
    g.fillRect(7, 2, 16, 4);
    // Visor
    g.fillStyle(0x0d1117, 1);
    g.fillRect(14, 7, 9, 4);
    g.fillStyle(0xff7b72, 1);
    g.fillRect(18, 8, 4, 2);
    // Piernas
    g.fillStyle(0x21262d, 1);
    g.fillRect(6, 37, 7, 7);
    g.fillRect(16, 37, 7, 7);
    // Escudo frontal blindado (carpeta metálica de registro)
    g.fillStyle(0x58a6ff, 0.3);
    g.fillRoundedRect(27, 6, 12, 34, 4);
    g.fillStyle(0x30363d, 1);
    g.fillRoundedRect(29, 8, 9, 30, 3);
    g.lineStyle(2, 0x79c0ff, 1);
    g.strokeRoundedRect(29, 8, 9, 30, 3);
    g.fillStyle(0xa5d6ff, 0.9);
    g.fillRect(32, 12, 3, 22);
  });

  // Proyectiles enemigos
  createTexture(scene, 'enemy_stamp', 16, 16, (g) => {
    g.fillStyle(0xf85149, 1);
    g.fillRoundedRect(0, 0, 16, 16, 3);
    g.lineStyle(2, 0xffffff, 1);
    g.strokeRect(2, 2, 12, 12);
    g.fillStyle(0xffffff, 1);
    g.fillRect(5, 7, 6, 2);
  });

  createTexture(scene, 'enemy_push_wave', 22, 34, (g) => {
    g.lineStyle(4, 0xffa657, 1);
    g.beginPath();
    g.arc(6, 17, 13, -Math.PI * 0.42, Math.PI * 0.42);
    g.strokePath();
    g.lineStyle(2, 0xffd33d, 0.9);
    g.beginPath();
    g.arc(2, 17, 9, -Math.PI * 0.35, Math.PI * 0.35);
    g.strokePath();
  });

  // Boss 1: Monstruo de Impuestos
  createTexture(scene, 'boss_taxes', 82, 88, (g) => {
    g.fillStyle(0x6e1419, 1);
    g.fillRoundedRect(5, 14, 72, 68, 14);
    g.fillStyle(0x9e1c24, 1);
    g.fillRoundedRect(9, 17, 64, 58, 11);
    g.fillStyle(0xd29922, 1);
    g.fillRoundedRect(16, 4, 50, 14, 4);
    g.fillStyle(0xffd33d, 1);
    g.fillTriangle(20, 6, 27, 0, 34, 6);
    g.fillTriangle(35, 6, 41, 0, 47, 6);
    g.fillTriangle(48, 6, 55, 0, 62, 6);
    g.fillCircle(28, 37, 8);
    g.fillCircle(54, 37, 8);
    g.fillStyle(0x0d1117, 1);
    g.fillCircle(26, 37, 3.5);
    g.fillCircle(52, 37, 3.5);
    g.lineStyle(3, 0x0d1117, 1);
    g.lineBetween(19, 28, 35, 33);
    g.lineBetween(63, 28, 47, 33);
    g.fillRoundedRect(20, 53, 42, 16, 4);
    g.fillStyle(0xf0f6fc, 1);
    for (let tx = 24; tx <= 54; tx += 9) g.fillRect(tx, 54, 6, 6);
    g.fillStyle(0xf85149, 1);
    g.fillRect(24, 63, 34, 3);
  });

  // Proyectiles Boss 1
  createTexture(scene, 'proj_debt', 20, 24, (g) => {
    g.fillStyle(0xf0f6fc, 1);
    g.fillRoundedRect(0, 0, 20, 24, 2);
    g.fillStyle(0xf85149, 1);
    g.fillRect(2, 2, 16, 5);
    g.fillStyle(0x57606a, 1);
    g.fillRect(3, 10, 14, 2);
    g.fillRect(3, 14, 11, 2);
    g.fillStyle(0x2ea043, 1);
    g.fillRect(11, 18, 6, 4);
  });

  createTexture(scene, 'proj_citation', 24, 14, (g) => {
    g.fillStyle(0xffa657, 1);
    g.fillRoundedRect(0, 0, 24, 14, 4);
    g.lineStyle(1.5, 0xffd33d, 1);
    g.strokeRoundedRect(1, 1, 22, 12, 3);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(5, 5, 14, 4);
  });

  createTexture(scene, 'proj_freeze', 22, 22, (g) => {
    g.fillStyle(0x38bdf8, 0.45);
    g.fillCircle(11, 11, 11);
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(11, 11, 8);
    g.fillStyle(0xe0f2fe, 1);
    g.fillRect(10, 3, 2, 16);
    g.fillRect(3, 10, 16, 2);
  });

  generateGargoyleTextures(scene);
  generateWorldAndFxTextures(scene);
}

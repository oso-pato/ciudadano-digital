import Phaser from 'phaser';

function createTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

export function generateProceduralTextures(scene: Phaser.Scene): void {
  // Ciudadano Digital (protagonista ciber-cívico)
  createTexture(scene, 'player', 32, 44, (g) => {
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
  });

  // Animación de caminando (idle)
  createTexture(scene, 'player_idle', 32, 44, (g) => {
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (caminando)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
  });

  // Animación de caminando con movimiento
  createTexture(scene, 'player_walk', 32, 44, (g) => {
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (caminando)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
    // Pies en movimiento
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 42, 7, 2);
    g.fillRect(18, 42, 7, 2);
  });

  // Animación de salto con movimiento
  createTexture(scene, 'player_jump', 32, 44, (g) => {
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (en el aire)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
    // Brazos en el aire
    g.fillStyle(0x58a6ff, 1);
    g.fillRect(4, 20, 3, 8);
    g.fillRect(25, 20, 3, 8);
  });

  // Animación de dash con estela
  createTexture(scene, 'player_dash', 32, 44, (g) => {
    g.fillStyle(0x00f5d4, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (en dash)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
    // Estela
    g.fillStyle(0x00f5d4, 0.3);
    g.fillRoundedRect(2, 40, 8, 4, 2);
    g.fillRoundedRect(22, 40, 8, 4, 2);
  });

  // Animación de salto
  createTexture(scene, 'player_jump', 32, 44, (g) => {
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (en el aire)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
  });

  // Animación de dash
  createTexture(scene, 'player_dash', 32, 44, (g) => {
    g.fillStyle(0x00f5d4, 1);
    g.fillRoundedRect(4, 14, 24, 24, 5);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(6, 2, 20, 14, 4);
    // Visor digital
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(14, 6, 10, 5);
    // Piernas (en dash)
    g.fillStyle(0x0d419d, 1);
    g.fillRect(7, 38, 7, 6);
    g.fillRect(18, 38, 7, 6);
  });

  // Disparo del jugador (Firma Digital)
  createTexture(scene, 'player_shot', 16, 8, (g) => {
    g.fillStyle(0x00f5d4, 1);
    g.fillRoundedRect(0, 1, 16, 6, 3);
    g.fillStyle(0xffffff, 1);
    g.fillRect(9, 2, 5, 4);
  });

  // Esbirro 1: Inspector Maltratador
  createTexture(scene, 'minion_inspector', 32, 42, (g) => {
    g.fillStyle(0x6e7681, 1);
    g.fillRoundedRect(4, 14, 24, 22, 4);
    g.fillStyle(0xd29922, 1);
    g.fillRoundedRect(7, 2, 18, 12, 3);
    // Corbata roja + carpeta
    g.fillStyle(0xf85149, 1);
    g.fillRect(14, 15, 4, 12);
    g.fillRect(2, 20, 8, 11);
    // Ojos enojados
    g.fillStyle(0x161b22, 1);
    g.fillRect(9, 6, 5, 3);
    g.fillRect(18, 6, 5, 3);
  });

  // Esbirro 2: Archivador Hostil
  createTexture(scene, 'minion_archivador', 34, 42, (g) => {
    g.fillStyle(0x484f58, 1);
    g.fillRoundedRect(3, 10, 28, 28, 4);
    g.fillStyle(0x8b949e, 1);
    g.fillRect(6, 14, 22, 5);
    g.fillRect(6, 22, 22, 5);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(12, 6, 3);
    g.fillCircle(22, 6, 3);
  });

  // Proyectil de esbirro (Sello RECHAZADO)
  createTexture(scene, 'enemy_stamp', 14, 14, (g) => {
    g.fillStyle(0xf85149, 1);
    g.fillRoundedRect(0, 0, 14, 14, 3);
    g.lineStyle(2, 0xffffff, 1);
    g.strokeRect(2, 2, 10, 10);
  });

  // Boss 1: Monstruo de Impuestos
  createTexture(scene, 'boss_taxes', 76, 84, (g) => {
    g.fillStyle(0x8b1e24, 1);
    g.fillRoundedRect(6, 12, 64, 64, 12);
    g.fillStyle(0xd29922, 1);
    g.fillRect(16, 4, 44, 12);
    // Ojos brillantes de cobranza
    g.fillStyle(0xffd33d, 1);
    g.fillCircle(26, 34, 7);
    g.fillCircle(50, 34, 7);
    g.fillStyle(0x0d1117, 1);
    g.fillCircle(25, 34, 3);
    g.fillCircle(49, 34, 3);
    // Boca de formulario
    g.fillStyle(0xffffff, 1);
    g.fillRect(20, 52, 36, 12);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(24, 56, 28, 2);
  });

  // Proyectil Boss 1: Deuda Infinita (Factura)
  createTexture(scene, 'proj_debt', 18, 22, (g) => {
    g.fillStyle(0xf0f6fc, 1);
    g.fillRect(0, 0, 18, 22);
    g.fillStyle(0xf85149, 1);
    g.fillRect(2, 3, 14, 4);
    g.fillStyle(0x8b949e, 1);
    g.fillRect(3, 10, 12, 2);
    g.fillRect(3, 15, 10, 2);
  });

  // Proyectil Boss 1: Citación Judicial
  createTexture(scene, 'proj_citation', 22, 14, (g) => {
    g.fillStyle(0xffa657, 1);
    g.fillRoundedRect(0, 0, 22, 14, 4);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(4, 5, 14, 4);
  });

  // Proyectil Boss 1: Congelamiento de Cuenta
  createTexture(scene, 'proj_freeze', 20, 20, (g) => {
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(10, 10, 10);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(10, 10, 5);
  });

  // Boss 2: Guardián de Derechos Reales
  createTexture(scene, 'boss_registry', 76, 86, (g) => {
    g.fillStyle(0x3b2f63, 1);
    g.fillRoundedRect(8, 10, 60, 68, 10);
    g.fillStyle(0xa371f7, 1);
    g.fillRect(14, 2, 48, 10);
    // Ojo único de registro
    g.fillStyle(0xf0f6fc, 1);
    g.fillCircle(38, 34, 12);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(38, 34, 6);
    // Ranura de sellos
    g.fillStyle(0x161b22, 1);
    g.fillRect(18, 56, 40, 10);
  });

  // Segmento del Tentáculo y Sello Gigante (Boss 2)
  createTexture(scene, 'tentacle_segment', 20, 20, (g) => {
    g.fillStyle(0x6e40c9, 1);
    g.fillCircle(10, 10, 9);
    g.fillStyle(0xa371f7, 1);
    g.fillCircle(10, 10, 4);
  });

  createTexture(scene, 'tentacle_seal', 56, 36, (g) => {
    g.fillStyle(0x8957e5, 1);
    g.fillRoundedRect(4, 0, 48, 22, 6);
    g.fillStyle(0xf85149, 1);
    g.fillRect(0, 22, 56, 14);
    g.fillStyle(0xffffff, 1);
    g.fillRect(8, 26, 40, 4);
  });

  // Tiles de escenario
  createTexture(scene, 'tile_floor', 64, 32, (g) => {
    g.fillStyle(0x21262d, 1);
    g.fillRect(0, 0, 64, 32);
    g.fillStyle(0x30363d, 1);
    g.fillRect(0, 0, 64, 6);
    g.lineStyle(1, 0x161b22, 1);
    g.strokeRect(0, 0, 64, 32);
  });

  createTexture(scene, 'tile_slow', 64, 16, (g) => {
    g.fillStyle(0x9e6a03, 0.85);
    g.fillRect(0, 0, 64, 16);
    g.fillStyle(0xd29922, 1);
    g.fillRect(4, 3, 24, 4);
    g.fillRect(36, 3, 24, 4);
  });

  createTexture(scene, 'tile_spikes', 32, 18, (g) => {
    g.fillStyle(0xf85149, 1);
    g.fillTriangle(0, 18, 8, 0, 16, 18);
    g.fillTriangle(16, 18, 24, 0, 32, 18);
  });

  createTexture(scene, 'tile_ink', 64, 14, (g) => {
    g.fillStyle(0x6e40c9, 0.85);
    g.fillRoundedRect(0, 2, 64, 12, 5);
  });

  // QR Token
  createTexture(scene, 'qr_token', 20, 20, (g) => {
    g.fillStyle(0x00f5d4, 1);
    g.fillRoundedRect(2, 2, 16, 16, 3);
    g.fillStyle(0xffffff, 1);
    g.fillRect(6, 6, 8, 8);
    g.fillRect(4, 10, 12, 2);
    g.fillRect(10, 4, 2, 12);
  });
}

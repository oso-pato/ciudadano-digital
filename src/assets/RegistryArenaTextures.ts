import Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del despacho de Derechos Reales:
 * planos de casas, mapas de terrenos/lotes, escritorios, archivadores y sellos.
 */
export function ensureRegistryArenaTextures(scene: Phaser.Scene): void {
  // Plano arquitectónico de casa (fondo azul cyan con grilla y planta)
  createTexture(scene, 'rr_house_blueprint', 48, 34, (g) => {
    g.fillStyle(0x0c3c78, 1);
    g.fillRect(0, 0, 48, 34);
    g.lineStyle(1, 0x38bdf8, 0.25);
    for (let x = 6; x < 48; x += 6) g.lineBetween(x, 0, x, 34);
    for (let y = 6; y < 34; y += 6) g.lineBetween(0, y, 48, y);
    g.lineStyle(2, 0xe0f2fe, 0.95);
    g.strokeRect(2, 2, 44, 30);
    // Planta de vivienda con techo y cuartos
    g.strokeRect(9, 10, 22, 16);
    g.lineBetween(20, 10, 20, 26);
    g.lineBetween(9, 18, 20, 18);
    g.lineBetween(9, 10, 20, 5);
    g.lineBetween(20, 5, 31, 10);
    // Cotas / marcas laterals
    g.fillStyle(0x7dd3fc, 0.9);
    g.fillRect(35, 10, 7, 2);
    g.fillRect(35, 15, 7, 2);
    g.fillRect(35, 20, 5, 2);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(2, 2, 4, 4);
  });

  // Plano de terreno / loteo con subdivisiones
  createTexture(scene, 'rr_land_plot', 48, 32, (g) => {
    g.fillStyle(0xfef3c7, 1);
    g.fillRect(0, 0, 48, 32);
    g.lineStyle(2, 0x78350f, 0.9);
    g.strokeRect(1, 1, 46, 30);
    // Parcelas / terrenos
    g.fillStyle(0xd9f99d, 0.85);
    g.fillRect(5, 5, 17, 11);
    g.fillStyle(0xbef264, 0.7);
    g.fillRect(24, 5, 19, 11);
    g.fillStyle(0xfde68a, 0.8);
    g.fillRect(5, 18, 38, 9);
    g.lineStyle(1, 0x451a03, 0.9);
    g.strokeRect(5, 5, 17, 11);
    g.strokeRect(24, 5, 19, 11);
    g.strokeRect(5, 18, 38, 9);
    // Sello rojo de registro
    g.fillStyle(0xdc2626, 0.8);
    g.fillCircle(36, 22, 4);
  });

  // Escritorio de oficina con gavetas y carpeta
  createTexture(scene, 'rr_office_desk', 58, 36, (g) => {
    g.fillStyle(0x451a03, 1);
    g.fillRect(0, 6, 58, 7);
    g.fillStyle(0x92400e, 1);
    g.fillRect(2, 7, 54, 4);
    g.fillStyle(0x78350f, 1);
    g.fillRect(4, 13, 14, 22);
    g.fillRect(40, 13, 14, 22);
    g.fillStyle(0x1f2937, 0.85);
    g.fillRect(18, 13, 22, 10);
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(9, 18, 4, 2);
    g.fillRect(9, 27, 4, 2);
    g.fillRect(45, 18, 4, 2);
    g.fillRect(45, 27, 4, 2);
    // Carpetas encima
    g.fillStyle(0xfef9c3, 1);
    g.fillRect(8, 2, 14, 4);
    g.fillStyle(0xa855f7, 1);
    g.fillRect(28, 3, 12, 3);
  });

  // Archivador alto de expedientes
  createTexture(scene, 'rr_filing_cabinet', 34, 54, (g) => {
    g.fillStyle(0x1f2937, 1);
    g.fillRect(0, 0, 34, 54);
    g.fillStyle(0x4b5563, 1);
    g.fillRect(2, 2, 30, 50);
    for (let i = 0; i < 3; i += 1) {
      const y = 5 + i * 16;
      g.fillStyle(0x374151, 1);
      g.fillRect(4, y, 26, 13);
      g.fillStyle(0x9ca3af, 1);
      g.fillRect(12, y + 6, 10, 3);
      g.fillStyle(i === 0 ? 0x38bdf8 : i === 1 ? 0xa855f7 : 0x4ade80, 1);
      g.fillRect(11, y + 2, 12, 2);
    }
  });

  // Sello de madera / goma sobre escritorio
  createTexture(scene, 'rr_desk_stamp', 22, 26, (g) => {
    g.fillStyle(0x451a03, 1);
    g.fillCircle(11, 6, 5);
    g.fillRect(8, 8, 6, 8);
    g.fillStyle(0x92400e, 1);
    g.fillCircle(10, 5, 3);
    g.fillStyle(0x7c2d12, 1);
    g.fillRect(2, 16, 18, 6);
    g.fillStyle(0xef4444, 1);
    g.fillRect(3, 22, 16, 4);
  });

  // Proyectil giratorio de sello / plano en frenesí
  createTexture(scene, 'rr_stamp_proj', 22, 22, (g) => {
    g.fillStyle(0x7f1d1d, 1);
    g.fillCircle(11, 11, 10);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(11, 11, 8);
    g.fillStyle(0xfef2f2, 1);
    g.fillRect(6, 9, 10, 4);
    g.lineStyle(2, 0xfca5a5, 0.9);
    g.strokeCircle(11, 11, 8);
  });

  // Escombros de madera y papel
  createTexture(scene, 'rr_debris_wood', 12, 8, (g) => {
    g.fillStyle(0x78350f, 1);
    g.fillRect(0, 0, 12, 8);
    g.fillStyle(0xb45309, 1);
    g.fillRect(1, 1, 10, 3);
  });

  createTexture(scene, 'rr_debris_paper', 14, 10, (g) => {
    g.fillStyle(0xe0f2fe, 1);
    g.fillRect(0, 0, 14, 10);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(2, 2, 10, 2);
    g.fillRect(2, 6, 7, 1);
  });
}

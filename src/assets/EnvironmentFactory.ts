import Phaser from 'phaser';
import type { BuiltinLevelId, LevelDefinition } from '../types/game';
import {
  addAmbientDrift,
  addBossArenaAtmosphere,
  addGodRays,
  addMechanicalProps,
  addPainterlyClouds
} from './BackgroundAtmosphereFX';
import { visualLevelId } from '../data/levelVisual';
import { type BackgroundTheme, LEVEL_BG_THEMES, themeForLevel } from './BackgroundThemes';
import { RegistryArenaFX } from '../entities/RegistryArenaFX';
import {
  paintLayer,
  resolveLayerLook,
  resolveLevelPresentation,
  type LayerLook
} from './BackgroundPresentation';
import type { ResolvedPresentation } from '../data/levelDefs/presentation';

export function buildLevelBackground(scene: Phaser.Scene, level: LevelDefinition): void {
  const visualId = visualLevelId(level);
  const theme = themeForLevel(level);
  const presentation = resolveLevelPresentation(level);
  drawLayeredBackdrop(scene, visualId, theme, presentation);
  addAmbientDrift(scene, theme, -17, 1);
  drawBureaucraticSigns(scene, theme);
  addBossArenaAtmosphere(scene, theme, level.boss.arenaLeftX, level.boss.arenaRightX, level.worldHeight);
  if (visualId === 'derechos_reales' && scene.physics) {
    const arenaFx = new RegistryArenaFX(scene, level.worldWidth, 492);
    const tick = (_time: number, delta: number): void => arenaFx.update(delta);
    scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
      arenaFx.destroy();
    });
  }
}

export function buildMenuBackground(scene: Phaser.Scene): void {
  const theme = LEVEL_BG_THEMES.impuestos;
  drawLayeredBackdrop(scene, 'impuestos', theme);
  addAmbientDrift(scene, theme, -5, 0.85);
}

export function addPaperDrift(scene: Phaser.Scene, depth: number): void {
  addAmbientDrift(scene, LEVEL_BG_THEMES.impuestos, depth, 1);
}

function drawLayeredBackdrop(
  scene: Phaser.Scene,
  id: BuiltinLevelId,
  theme: BackgroundTheme,
  presentation?: ResolvedPresentation
): void {
  drawPainterlySky(scene, id, theme);
  addPainterlyClouds(scene, id, theme, -36);
  drawFarHorizon(scene, id, theme, presentation);
  addGodRays(scene, id, theme, -29);
  drawMidArchitecture(scene, id, theme, presentation);
  addMechanicalProps(scene, id, theme, -23);
  drawNearColumnsAndMist(scene, id, theme, presentation);
}

function drawPainterlySky(scene: Phaser.Scene, id: BuiltinLevelId, theme: BackgroundTheme): void {
  // El cielo permanece fijo en cada cámara, incluso en el panorama del editor.
  const { width, height } = scene.cameras.main;
  const texKey = `bg_sky_${id}_${width}x${height}`;
  if (!scene.textures.exists(texKey)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const stops = theme.skyStops;
    const bands = 28;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const seg = Math.min(2, Math.floor(t * 3));
      const color = lerpHex(stops[seg], stops[seg + 1], t * 3 - seg);
      g.fillStyle(color, 1).fillRect(0, (i / bands) * height, width, height / bands + 2);
    }
    const glowX = width * 0.28;
    g.fillStyle(theme.glowColor, 0.08).fillEllipse(width * 0.5, theme.glowY, width * 1.15, 220);
    g.fillStyle(theme.glowColor, 0.1).fillCircle(glowX, theme.glowY - 120, 155);
    g.fillStyle(theme.glowColor, 0.14).fillCircle(glowX, theme.glowY - 120, 88);
    g.fillStyle(theme.moteColor, 0.22).fillCircle(glowX, theme.glowY - 120, 38);
    for (let i = 0; i < 6; i++) {
      g.fillStyle(theme.cloudColor, 0.055).fillEllipse(140 + i * 170, 85 + (i % 3) * 44, 340, 36);
    }
    g.generateTexture(texKey, width, height);
    g.destroy();
  }
  scene.add.image(0, 0, texKey).setOrigin(0).setDepth(-40).setScrollFactor(0);
}

function bakeFarTexture(scene: Phaser.Scene, id: BuiltinLevelId, theme: BackgroundTheme): void {
  const texKey = `bg_far_${id}`;
  const tileW = 1380;
  if (scene.textures.exists(texKey)) return;
  {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(theme.farSilhouette, 0.72);
    g.fillPoints(
      [
        { x: 0, y: 540 }, { x: 0, y: 318 }, { x: 110, y: 268 }, { x: 220, y: 298 },
        { x: 360, y: 215 }, { x: 470, y: 256 }, { x: 610, y: 235 }, { x: 760, y: 302 },
        { x: 920, y: 222 }, { x: 1080, y: 278 }, { x: 1260, y: 262 }, { x: tileW, y: 318 },
        { x: tileW, y: 540 }
      ],
      true
    );
    g.fillStyle(theme.farSilhouette, 0.96);
    if (theme.horizonStyle === 'tax_cathedral') {
      for (let x = 20; x < 1260; x += 250) {
        g.fillRect(x, 280, 120, 260);
        g.fillCircle(x + 60, 280, 52);
        g.fillRect(x + 56, 206, 8, 28);
        g.fillRect(x + 145, 250, 72, 290);
        drawWindowGrid(g, x + 156, 272, 3, 5, 16, 22, theme.windowLit, 0.35);
      }
    } else if (theme.horizonStyle === 'gothic_archive') {
      for (let x = 10; x < 1280; x += 210) {
        g.fillRect(x, 240, 68, 300);
        g.fillTriangle(x - 4, 240, x + 34, 155, x + 72, 240);
        g.fillRect(x + 92, 292, 92, 248);
        drawWindowGrid(g, x + 104, 312, 4, 4, 18, 24, theme.windowLit, 0.3);
      }
    } else if (theme.horizonStyle === 'transit_viaduct') {
      for (let x = 0; x < 1300; x += 130) {
        const h = 150 + ((x * 37) % 130);
        g.fillRect(x, 540 - h, 102, h);
        drawWindowGrid(g, x + 14, 540 - h + 18, 4, 4, 20, 22, theme.windowLit, 0.36);
      }
    } else {
      for (let x = 30; x < 1280; x += 260) {
        g.fillRect(x, 310, 130, 230);
        g.lineStyle(5, theme.farSilhouette, 0.95);
        g.lineBetween(x + 165, 540, x + 185, 205);
        g.lineBetween(x + 125, 215, x + 260, 185);
        g.lineStyle(2, theme.windowLit, 0.35).lineBetween(x + 245, 188, x + 245, 270);
        drawWindowGrid(g, x + 18, 330, 4, 3, 24, 26, theme.windowLit, 0.3);
      }
    }
    g.generateTexture(texKey, tileW, 540);
    g.destroy();
  }
}

function ensureBackdropTexture(scene: Phaser.Scene, key: string): void {
  const match = /^bg_(far|mid|near)_(impuestos|derechos_reales|transito|aduana|salud)$/.exec(key);
  if (!match || scene.textures.exists(key)) return;
  const id = match[2] as BuiltinLevelId;
  const theme = LEVEL_BG_THEMES[id];
  if (match[1] === 'far') bakeFarTexture(scene, id, theme);
  else if (match[1] === 'mid') bakeMidTexture(scene, id, theme);
  else bakeNearTexture(scene, id, theme);
}

function drawFarHorizon(
  scene: Phaser.Scene,
  id: BuiltinLevelId,
  theme: BackgroundTheme,
  presentation?: ResolvedPresentation
): void {
  bakeFarTexture(scene, id, theme);
  addPresentedParallax(scene, 'far', id, presentation, -33, 0.08);
}

function bakeMidTexture(scene: Phaser.Scene, id: BuiltinLevelId, theme: BackgroundTheme): void {
  const texKey = `bg_mid_${id}`;
  if (scene.textures.exists(texKey)) return;
  {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    for (let x = 0; x < 1760; x += 220) {
      // High-contrast SMB-style architectural pillars & open cathedral/industrial arches
      g.fillStyle(theme.midSilhouette, 0.88).fillRect(x, 0, 34, 540).fillRect(x, 0, 220, 46);
      g.fillStyle(theme.midSilhouette, 0.72).fillTriangle(x + 34, 46, x + 76, 46, x + 34, 92);
      g.fillStyle(theme.midSilhouette, 0.72).fillTriangle(x + 220, 46, x + 178, 46, x + 220, 92);
      g.lineStyle(4, theme.midSilhouette, 0.9);
      g.beginPath();
      g.arc(x + 127, 110, 93, Math.PI, Math.PI * 2, false);
      g.strokePath();
      g.fillStyle(theme.windowLit, 0.16).fillRoundedRect(x + 70, 56, 114, 7, 3);
      g.fillStyle(theme.windowLit, 0.45).fillRect(x + 82, 58, 90, 2.5);
      if (theme.horizonStyle === 'customs_harbor') {
        g.lineStyle(3, theme.midSilhouette, 0.85);
        g.lineBetween(x + 34, 46, x + 220, 128);
        g.lineBetween(x + 220, 46, x + 34, 128);
      } else if (theme.horizonStyle === 'gothic_archive') {
        for (let shelfY = 270; shelfY <= 440; shelfY += 48) {
          g.fillStyle(theme.midSilhouette, 0.65).fillRect(x + 34, shelfY, 186, 7);
        }
      } else if (theme.horizonStyle === 'transit_viaduct') {
        g.fillStyle(theme.midSilhouette, 0.8).fillRect(x, 376, 220, 14);
      }
    }
    g.generateTexture(texKey, 1760, 540);
    g.destroy();
  }
}

function drawMidArchitecture(
  scene: Phaser.Scene,
  id: BuiltinLevelId,
  theme: BackgroundTheme,
  presentation?: ResolvedPresentation
): void {
  bakeMidTexture(scene, id, theme);
  addPresentedParallax(scene, 'mid', id, presentation, -26, 0.22);
}

function bakeNearTexture(scene: Phaser.Scene, id: BuiltinLevelId, theme: BackgroundTheme): void {
  const texKey = `bg_near_${id}`;
  if (scene.textures.exists(texKey)) return;
  {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    for (let x = 90; x < 1680; x += 420) {
      g.fillStyle(theme.nearArch, 0.45).fillRect(x, 0, 22, 540);
      g.fillStyle(theme.nearArch, 0.55).fillRect(x - 6, 0, 34, 24);
    }
    g.generateTexture(texKey, 1680, 540);
    g.destroy();
  }
}

function drawNearColumnsAndMist(
  scene: Phaser.Scene,
  id: BuiltinLevelId,
  theme: BackgroundTheme,
  presentation?: ResolvedPresentation
): void {
  bakeNearTexture(scene, id, theme);
  addPresentedParallax(scene, 'near', id, presentation, -20, 0.42);
  scene.add.rectangle(0, 380, scene.scale.width, 160, theme.glowColor, 0.06).setOrigin(0).setDepth(-19).setScrollFactor(0);
  scene.add.rectangle(0, 0, scene.scale.width, 34, theme.nearArch, 0.24).setOrigin(0).setDepth(-19).setScrollFactor(0);
}

function addPresentedParallax(
  scene: Phaser.Scene,
  layer: 'far' | 'mid' | 'near',
  id: BuiltinLevelId,
  presentation: ResolvedPresentation | undefined,
  depth: number,
  factor: number
): void {
  const look: LayerLook = presentation
    ? resolveLayerLook(scene, layer, id, presentation, ensureBackdropTexture)
    : { key: `bg_${layer}_${id}`, parallax: factor, opacity: 1, tint: 0xffffff, depth, fallback: false };
  if (look.fallback) scene.data.set('bgPresentationFallback', true);
  addSeamlessParallax(scene, look.key, look.depth, look.parallax, look);
}

function addSeamlessParallax(
  scene: Phaser.Scene,
  texKey: string,
  depth: number,
  factor: number,
  look?: LayerLook
): void {
  // El panorama usa varias cámaras. Phaser aplica el factor al desplazamiento de cada una.
  const camera = scene.cameras.main;
  const worldWidth = camera.useBounds ? camera.getBounds().width : camera.width;
  const span = camera.width + Math.ceil(Math.max(0, worldWidth - camera.width) * factor);
  const sprite = scene.add.tileSprite(0, 0, span, camera.height, texKey).setOrigin(0);
  if (look) paintLayer(sprite, look);
  else sprite.setDepth(depth).setScrollFactor(factor, 0);
}

function drawBureaucraticSigns(scene: Phaser.Scene, theme: BackgroundTheme): void {
  theme.signs.forEach((label, i) => {
    const x = 140 + i * 540;
    const g = scene.add.graphics().setDepth(-15).setScrollFactor(0.5, 0);
    for (const offset of [-56, 56]) g.lineStyle(2, theme.nearArch, 0.9).lineBetween(x + offset, 0, x + offset, 96);
    g.fillStyle(theme.nearArch, 0.92).fillRoundedRect(x - 76, 94, 152, 30, 5);
    g.lineStyle(1.5, theme.signBorder, 0.85).strokeRoundedRect(x - 73, 97, 146, 24, 4);
    scene.add
      .text(x, 109, label, { fontSize: '11px', fontStyle: 'bold', color: theme.signText })
      .setOrigin(0.5)
      .setDepth(-14)
      .setScrollFactor(0.5, 0);
  });
}

function drawWindowGrid(
  g: Phaser.GameObjects.Graphics, startX: number, startY: number,
  cols: number, rows: number, stepX: number, stepY: number, color: number, alpha: number
): void {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r * 5 + c * 3 + Math.floor(startX)) % 3 === 0) continue;
      g.fillStyle(color, alpha).fillRect(startX + c * stepX, startY + r * stepY, 8, 10);
    }
  }
}

function lerpHex(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff, ag = (a >> 8) & 0xff, ab = a & 0xff;
  const br = (b >> 16) & 0xff, bg = (b >> 8) & 0xff, bb = b & 0xff;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

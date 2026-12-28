import type Phaser from 'phaser';
import {
  resolvePresentation,
  type PresentationMap,
  type ResolvedPresentation
} from '../data/levelDefs/presentation';
import { isRuleTemplate, type RuleTemplate } from '../data/levelDefs/rules';
import { visualLevelId } from '../data/levelVisual';
import type { LevelDefinition } from '../types/game';

export type PresentationDebug = {
  playerScale: number;
  playerOpacity: number;
  playerTint: number;
  playerFrame: string;
  bgFarParallax: number;
  bgMidParallax: number;
  bgNearParallax: number;
  bgFarOpacity: number;
  presentationFallback: boolean;
};

function templateOf(level: LevelDefinition): RuleTemplate {
  const id = String(level.templateId ?? visualLevelId(level));
  return isRuleTemplate(id) ? id : 'impuestos';
}

export function levelPresentation(level: LevelDefinition): ResolvedPresentation {
  return resolvePresentation(templateOf(level), level);
}

function hasFrame(texture: Phaser.Textures.Texture, frame: number): string | number | undefined {
  if (texture.has(String(frame))) return frame;
  const names = texture.getFrameNames();
  return names[frame];
}

function applyExplicit(
  sprite: Phaser.GameObjects.Sprite,
  raw: PresentationMap | undefined,
  prefix: 'player' | 'minion' | 'boss',
  multiplyScale: boolean
): boolean {
  if (!raw) return false;
  let fallback = false;
  const key = raw[`${prefix}Key`];
  const frame = raw[`${prefix}Frame`];
  if (typeof key === 'string' && key) {
    if (sprite.scene.textures.exists(key)) {
      const texture = sprite.scene.textures.get(key);
      const chosen = typeof frame === 'number' ? hasFrame(texture, frame) : undefined;
      sprite.setTexture(key, chosen);
      sprite.setData('presentationKey', key);
      if (typeof frame === 'number') sprite.setData('presentationFrame', frame);
    } else {
      fallback = true;
    }
  } else if (typeof frame === 'number') {
    const chosen = hasFrame(sprite.texture, frame);
    if (chosen !== undefined) sprite.setFrame(chosen);
  }
  const scale = raw[`${prefix}Scale`];
  if (typeof scale === 'number') {
    const factor = scale / 100;
    if (multiplyScale) sprite.setScale(sprite.scaleX * factor, sprite.scaleY * factor);
    else sprite.setScale(factor);
  }
  const anchorX = raw[`${prefix}AnchorX`];
  const anchorY = raw[`${prefix}AnchorY`];
  if (typeof anchorX === 'number' || typeof anchorY === 'number') {
    sprite.setOrigin(
      typeof anchorX === 'number' ? anchorX / 100 : sprite.originX,
      typeof anchorY === 'number' ? anchorY / 100 : sprite.originY
    );
  }
  const depth = raw[`${prefix}Depth`];
  if (typeof depth === 'number') sprite.setDepth(depth);
  const opacity = raw[`${prefix}Opacity`];
  if (typeof opacity === 'number') {
    sprite.setAlpha(opacity / 100);
    sprite.setData('baseAlpha', opacity / 100);
  } else {
    sprite.setData('baseAlpha', sprite.alpha);
  }
  const tint = raw[`${prefix}Tint`];
  if (typeof tint === 'number') {
    sprite.setTint(tint);
    sprite.setData('baseTint', tint);
  }
  return fallback;
}

export function restoreBaseTint(sprite: Phaser.GameObjects.Sprite): void {
  const tint = sprite.getData('baseTint');
  if (typeof tint === 'number') sprite.setTint(tint);
  else sprite.clearTint();
}

export function applyPlayerPresentation(player: Phaser.Physics.Arcade.Sprite, level: LevelDefinition): boolean {
  return applyExplicit(player, level.presentation, 'player', false);
}

export function applyMinionPresentation(minion: Phaser.Physics.Arcade.Sprite, level: LevelDefinition): boolean {
  return applyExplicit(minion, level.presentation, 'minion', false);
}

export function applyBossPresentation(boss: Phaser.Physics.Arcade.Sprite, level: LevelDefinition): boolean {
  return applyExplicit(boss, level.presentation, 'boss', true);
}

export function writePresentationDebug(scene: Phaser.Scene, level: LevelDefinition, fallback: boolean): void {
  const p = levelPresentation(level);
  const debug: PresentationDebug = {
    playerScale: p.playerScale,
    playerOpacity: p.playerOpacity,
    playerTint: p.playerTint,
    playerFrame: String(p.playerFrame),
    bgFarParallax: p.farParallax,
    bgMidParallax: p.midParallax,
    bgNearParallax: p.nearParallax,
    bgFarOpacity: p.farOpacity,
    presentationFallback: fallback
  };
  scene.data.set('presentationDebug', debug);
}

export function readPresentationDebug(scene: Phaser.Scene | null | undefined): PresentationDebug | undefined {
  const value = scene?.data.get('presentationDebug');
  return value && typeof value === 'object' ? value as PresentationDebug : undefined;
}

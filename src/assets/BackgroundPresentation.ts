import Phaser from 'phaser';
import type { BuiltinLevelId } from '../types/game';
import { resolvePresentation, type ResolvedPresentation } from '../data/levelDefs/presentation';
import type { LevelDefinition } from '../types/game';
import { visualLevelId } from '../data/levelVisual';
import { isRuleTemplate, type RuleTemplate } from '../data/levelDefs/rules';

export type LayerLook = {
  key: string;
  parallax: number;
  opacity: number;
  tint: number;
  depth: number;
  fallback: boolean;
};

export function presentationTemplate(level: LevelDefinition): RuleTemplate {
  const id = String(level.templateId ?? visualLevelId(level));
  return isRuleTemplate(id) ? id : 'impuestos';
}

export function resolveLevelPresentation(level: LevelDefinition): ResolvedPresentation {
  return resolvePresentation(presentationTemplate(level), level);
}

export function defaultLayerKey(layer: 'far' | 'mid' | 'near', id: BuiltinLevelId): string {
  return `bg_${layer}_${id}`;
}

export function resolveLayerLook(
  scene: Phaser.Scene,
  layer: 'far' | 'mid' | 'near',
  id: BuiltinLevelId,
  presentation: ResolvedPresentation,
  ensure: (scene: Phaser.Scene, key: string) => void
): LayerLook {
  const fallbackKey = defaultLayerKey(layer, id);
  const requested = presentation[`${layer}Key`];
  const wanted = requested || fallbackKey;
  ensure(scene, wanted);
  const exists = scene.textures.exists(wanted);
  return {
    key: exists ? wanted : fallbackKey,
    parallax: presentation[`${layer}Parallax`] / 100,
    opacity: presentation[`${layer}Opacity`] / 100,
    tint: presentation[`${layer}Tint`],
    depth: presentation[`${layer}Depth`],
    fallback: Boolean(requested) && !exists
  };
}

export function paintLayer(
  sprite: Phaser.GameObjects.TileSprite,
  look: LayerLook
): void {
  sprite.setDepth(look.depth).setScrollFactor(look.parallax, 0).setAlpha(look.opacity);
  if (look.tint !== 0xffffff) sprite.setTint(look.tint);
  else sprite.clearTint();
}

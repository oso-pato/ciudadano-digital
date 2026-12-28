import type { BossDef, LevelDefinition } from '../../types/game';
import type { LevelMap } from './mapSchema';
import { applyRulesToLevel, isRuleTemplate, rulesIssue } from './rules';

export const DEFAULT_WORLD_WIDTH = 2800;
export const MIN_WORLD_WIDTH = 1920;
export const MAX_WORLD_WIDTH = 8400;
export const WORLD_HEIGHT = 540;
export const DEFAULT_ARENA_RIGHT_X = 2780;

export function resolveWorldWidth(map: { worldWidth?: number }): number {
  return map.worldWidth ?? DEFAULT_WORLD_WIDTH;
}

export function arenaShift(worldWidth: number): number {
  return worldWidth - DEFAULT_WORLD_WIDTH;
}

export function taxCombatShift(arenaRightX: number): number {
  return arenaRightX - DEFAULT_ARENA_RIGHT_X;
}

export function shiftBoss(boss: BossDef, worldWidth: number): BossDef {
  const dx = arenaShift(worldWidth);
  if (dx === 0) return boss;
  return {
    ...boss,
    spawnX: boss.spawnX + dx,
    triggerX: boss.triggerX + dx,
    arenaLeftX: boss.arenaLeftX + dx,
    arenaRightX: boss.arenaRightX + dx,
    registrySeal: boss.registrySeal && {
      ...boss.registrySeal,
      folioSpawns: boss.registrySeal.folioSpawns.map((spawn) => ({ ...spawn, x: spawn.x + dx }))
    }
  };
}

export function restoreBoss(boss: BossDef, worldWidth: number): BossDef {
  return shiftBoss(boss, DEFAULT_WORLD_WIDTH - arenaShift(worldWidth));
}

export function applyMapToLevel(level: LevelDefinition, map: LevelMap): LevelDefinition {
  const worldWidth = resolveWorldWidth(map);
  const template = isRuleTemplate(String(level.templateId ?? level.id))
    ? (level.templateId ?? level.id) as 'impuestos' | 'derechos_reales' | 'transito' | 'aduana'
    : 'impuestos';
  const issue = rulesIssue(template, map);
  if (issue) throw new Error(issue);
  const geometry = { ...map, actors: map.actors, presentation: map.presentation };
  delete geometry.rules;
  const shifted = {
    ...level,
    boostPads: undefined, conveyors: undefined,
    trafficLights: undefined, stampPresses: undefined,
    ...geometry,
    worldWidth,
    boss: shiftBoss(restoreBoss(level.boss, level.worldWidth), worldWidth)
  };
  return applyRulesToLevel(shifted, template, map);
}

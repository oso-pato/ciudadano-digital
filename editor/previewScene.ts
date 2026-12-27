import Phaser from 'phaser';
import { buildLevelBackground } from '../src/assets/EnvironmentFactory';
import { packRegistrySealSheet } from '../src/assets/RegistrySealSheet';
import { generateProceduralTextures } from '../src/assets/TextureFactory';
import { GARGOYLE_CELL_H, GARGOYLE_CELL_W, GARGOYLE_FRAMES } from '../src/data/levelDefs/gargoyle';
import { LEVELS } from '../src/data/levels';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import {
  ACTIONS_KEY,
  PLAYER_FRAME_H,
  PLAYER_FRAME_W,
  PLAYER_SHEET_KEY,
  PLAYER_SHEET_PATH,
  registerPlayerAnimations
} from '../src/entities/PlayerAnims';
import type { LevelDefinition } from '../src/types/game';

const GENERATED_SPRITES: Array<{ key: string; path: string }> = [
  { key: 'player', path: '/assets/sprites/player.png' },
  { key: 'player_walk_1', path: '/assets/sprites/player_walk_1.png' },
  { key: 'player_walk_2', path: '/assets/sprites/player_walk_2.png' },
  { key: 'player_jump', path: '/assets/sprites/player_jump.png' },
  { key: 'player_dash', path: '/assets/sprites/player_dash.png' },
  { key: 'boss_taxes', path: '/assets/sprites/boss_taxes.png' },
  { key: 'boss_registry', path: '/assets/sprites/boss_registry.png' },
  { key: 'minion_inspector', path: '/assets/sprites/minion_inspector.png' },
  { key: 'minion_cajero', path: '/assets/sprites/minion_cajero.png' },
  { key: 'minion_tramoyista', path: '/assets/sprites/minion_tramoyista.png' }
];

const MINION_ATLAS_FRAMES: Record<string, string> = {
  archivador_hostil: 'minion_archivador1',
  cajero_impaciente: 'minion_cajero1',
  inspector_maltratador: 'minion_inspector1',
  tramoyista_escudo: 'minion_tramoyista1'
};

export interface PreviewPayload {
  id: MapId;
  map: LevelMap;
  scrollX: number;
  scrollY: number;
  zoom: number;
}

class EditorPreviewBoot extends Phaser.Scene {
  constructor() {
    super({ key: 'EditorPreviewBoot' });
  }

  public preload(): void {
    const bust = `?v=${Date.now()}`;
    this.load.spritesheet('gargola', `/assets/sprites/gargola.webp${bust}`, {
      frameWidth: GARGOYLE_CELL_W,
      frameHeight: GARGOYLE_CELL_H
    });
    this.load.image('boss_shelf', `/assets/sprites/boss_shelf.webp${bust}`);
    for (const name of ['funcionarios', 'jefes']) {
      this.load.atlas(
        name,
        `/assets/sprites/${name}.png${bust}`,
        `/assets/sprites/${name}.json${bust}`
      );
    }
    this.load.spritesheet(ACTIONS_KEY, `/assets/sprites/player_actions.png${bust}`, {
      frameWidth: PLAYER_FRAME_W,
      frameHeight: PLAYER_FRAME_H
    });
    this.load.spritesheet(PLAYER_SHEET_KEY, `${PLAYER_SHEET_PATH.startsWith('/') ? '' : '/'}${PLAYER_SHEET_PATH}${bust}`, {
      frameWidth: PLAYER_FRAME_W,
      frameHeight: PLAYER_FRAME_H
    });
    for (const sprite of GENERATED_SPRITES) {
      this.load.image(sprite.key, `${sprite.path}${bust}`);
    }
    this.load.image('boss_nivel_2_src', `/assets/sprites/incoming/boss_nivel_2.png${bust}`);
  }

  public create(): void {
    for (const key of ['funcionarios', 'jefes', ACTIONS_KEY, PLAYER_SHEET_KEY, ...GENERATED_SPRITES.map((s) => s.key)]) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
    packRegistrySealSheet(this);
    generateProceduralTextures(this);
    registerPlayerAnimations(this);
    this.scene.start('EditorPreviewScene');
  }
}

export class EditorPreviewScene extends Phaser.Scene {
  private layer?: Phaser.GameObjects.Container;
  private currentId?: MapId;
  private pending?: PreviewPayload;
  private ready = false;
  private onReady?: () => void;

  constructor(onReady?: () => void) {
    super({ key: 'EditorPreviewScene' });
    this.onReady = onReady;
  }

  public create(): void {
    this.ready = true;
    this.layer = this.add.container(0, 0).setDepth(5);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.ready = false;
      this.layer = undefined;
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.ready = false;
      this.layer = undefined;
    });
    if (this.pending) this.apply(this.pending);
    this.onReady?.();
  }

  public apply(payload: PreviewPayload): void {
    this.pending = payload;
    if (!this.ready || !this.sys?.isActive() || !this.add) return;
    if (!this.layer || !this.layer.scene) {
      this.layer = this.add.container(0, 0).setDepth(5);
    }
    if (this.currentId !== payload.id) {
      this.currentId = payload.id;
      this.rebuildBackground(payload.id, payload.map);
    }
    this.rebuildObjects(payload.id, payload.map);
    this.syncCamera(payload.scrollX, payload.scrollY, payload.zoom);
  }

  public syncCamera(scrollX: number, scrollY: number, zoom: number): void {
    if (!this.ready || !this.cameras?.main) return;
    const cam = this.cameras.main;
    const safeZoom = Math.max(0.12, zoom);
    cam.setZoom(safeZoom);
    cam.setOrigin(0, 0);
    cam.setScroll(scrollX, scrollY);
  }

  private reloading = false;
  private reloadQueued = false;

  public reloadSprites(onDone?: () => void): void {
    if (!this.ready || !this.sys?.isActive()) return;
    if (this.reloading) {
      this.reloadQueued = true;
      return;
    }
    this.reloading = true;
    this.reloadQueued = false;
    // Clear rendered objects before removing textures so WebGL never reads a removed glTexture mid-reload.
    this.layer?.removeAll(true);
    const bust = `?v=${Date.now()}`;
    const loader = this.load;
    for (const sprite of GENERATED_SPRITES) {
      if (this.textures.exists(sprite.key)) this.textures.remove(sprite.key);
      loader.image(sprite.key, `${sprite.path}${bust}`);
    }
    for (const name of ['funcionarios', 'jefes']) {
      if (this.textures.exists(name)) this.textures.remove(name);
      loader.atlas(name, `/assets/sprites/${name}.png${bust}`, `/assets/sprites/${name}.json${bust}`);
    }
    if (this.textures.exists('gargola')) this.textures.remove('gargola');
    loader.spritesheet('gargola', `/assets/sprites/gargola.webp${bust}`, {
      frameWidth: GARGOYLE_CELL_W,
      frameHeight: GARGOYLE_CELL_H
    });
    if (this.textures.exists('boss_shelf')) this.textures.remove('boss_shelf');
    loader.image('boss_shelf', `/assets/sprites/boss_shelf.webp${bust}`);
    if (this.textures.exists(PLAYER_SHEET_KEY)) this.textures.remove(PLAYER_SHEET_KEY);
    loader.spritesheet(PLAYER_SHEET_KEY, `${PLAYER_SHEET_PATH.startsWith('/') ? '' : '/'}${PLAYER_SHEET_PATH}${bust}`, {
      frameWidth: PLAYER_FRAME_W,
      frameHeight: PLAYER_FRAME_H
    });
    if (this.textures.exists(ACTIONS_KEY)) this.textures.remove(ACTIONS_KEY);
    loader.spritesheet(ACTIONS_KEY, `/assets/sprites/player_actions.png${bust}`, {
      frameWidth: PLAYER_FRAME_W,
      frameHeight: PLAYER_FRAME_H
    });

    loader.once(Phaser.Loader.Events.COMPLETE, () => {
      this.reloading = false;
      for (const key of ['funcionarios', 'jefes', ACTIONS_KEY, PLAYER_SHEET_KEY, ...GENERATED_SPRITES.map((s) => s.key)]) {
        if (this.textures.exists(key)) {
          this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        }
      }
      if (!this.ready || !this.sys?.isActive()) return;
      if (this.pending) this.rebuildObjects(this.pending.id, this.pending.map);
      if (this.reloadQueued) this.reloadSprites(onDone);
      else onDone?.();
    });
    loader.start();
  }

  private getLevelDef(id: MapId, map: LevelMap): LevelDefinition {
    const base = LEVELS[id];
    return {
      ...base,
      boostPads: undefined,
      conveyors: undefined,
      trafficLights: undefined,
      stampPresses: undefined,
      ...map
    };
  }

  private rebuildBackground(id: MapId, map: LevelMap): void {
    const levelDef = this.getLevelDef(id, map);
    this.children.list.slice().forEach((child) => {
      if (child !== this.layer) child.destroy();
    });
    this.cameras.main.setBackgroundColor(levelDef.backgroundColor);
    buildLevelBackground(this, levelDef);
  }

  private rebuildObjects(id: MapId, map: LevelMap): void {
    const levelDef = this.getLevelDef(id, map);
    this.layer?.removeAll(true);
    if (!this.layer) return;

    const add = (obj: Phaser.GameObjects.GameObject) => this.layer!.add(obj);

    // Platforms
    for (const p of levelDef.platforms) {
      const tex = p.temporary ? 'tile_temp_platform' : 'tile_floor';
      const tile = this.add.image(p.x, p.y, tex).setDisplaySize(p.width, p.height);
      if (p.tint !== undefined) tile.setTint(p.tint);
      add(tile);

      if (!p.temporary) {
        const edge = this.add.graphics();
        const x = p.x - p.width / 2;
        const y = p.y - p.height / 2;
        edge.fillStyle(0x152133).fillRect(x, y, p.width, p.height);
        edge.fillStyle(0xffdeb0).fillRect(x, y, p.width, 2);
        edge.fillStyle(levelDef.accentColor, 0.68).fillRect(x, y + 2, p.width, 3);
        for (let n = 4; n < p.width - 8; n += 40) {
          const w = Math.min(36, p.width - n - 3);
          edge.fillStyle(0x273546).fillRect(x + n, y + 7, w, p.height - 10);
          if (w < 18) continue;
          edge.lineStyle(1, 0xecba74, 0.32).strokeRect(x + n + 2, y + 9, w - 4, p.height - 14);
          const mid = x + n + w / 2;
          const cy = y + p.height / 2 + 2;
          edge.fillStyle(0xf4c581, 0.64).fillTriangle(mid - 3, cy, mid + 3, cy, mid, cy - 3);
          edge.fillStyle(0xd79352, 0.48).fillTriangle(mid - 3, cy, mid + 3, cy, mid, cy + 3);
        }
        add(edge);
      }

      if (p.label) {
        const color = p.temporary ? '#ffd33d' : '#f2cc60';
        add(
          this.add.text(p.x, p.y + (p.labelOffsetY ?? 18), p.label, {
            fontSize: '9px',
            fontStyle: 'bold',
            color,
            stroke: '#0d1117',
            strokeThickness: 3
          }).setOrigin(0.5)
        );
      }
    }

    // Hazards
    for (const h of levelDef.hazards) {
      const tex =
        h.kind === 'fine_spikes' ? 'tile_spikes' : h.kind === 'ink_puddle' ? 'tile_ink' : 'tile_slow';
      add(this.add.image(h.x, h.y, tex).setDisplaySize(h.width, h.height));
      if (h.label) {
        const color =
          h.kind === 'fine_spikes' ? '#ff7b72' : h.kind === 'ink_puddle' ? '#d2a8ff' : '#ffd33d';
        add(
          this.add.text(h.x + (h.labelOffsetX ?? 0), h.y + (h.labelOffsetY ?? -18), h.label, {
            fontSize: '10px',
            fontStyle: 'bold',
            color,
            stroke: '#0d1117',
            strokeThickness: 3
          }).setOrigin(0.5)
        );
      }
    }

    // Boost pads
    for (const b of levelDef.boostPads ?? []) {
      const h = b.height ?? 16;
      const cy = b.floorY - h / 2;
      add(this.add.image(b.x, cy, 'boost_pad_base').setDisplaySize(b.width ?? 52, h));
      add(this.add.image(b.x, cy - 4, 'boost_pad_glow').setAlpha(0.75));
      if (b.label) {
        add(
          this.add.text(b.x, b.floorY + (b.labelOffsetY ?? -28), b.label, {
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#58ecd8',
            stroke: '#0d1117',
            strokeThickness: 3
          }).setOrigin(0.5)
        );
      }
    }

    // Conveyors
    for (const c of levelDef.conveyors ?? []) {
      const h = c.height ?? 14;
      add(this.add.tileSprite(c.x, c.floorY - h / 2, c.width, h, 'conveyor_belt'));
      if (c.label) {
        add(
          this.add.text(c.x, c.floorY - h - 10, c.label, {
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            stroke: '#0d1117',
            strokeThickness: 3
          }).setOrigin(0.5)
        );
      }
    }

    // Traffic lights
    for (const t of levelDef.trafficLights ?? []) {
      const housingY = t.floorY - 120;
      add(this.add.image(t.x, t.floorY - 75, 'traffic_light_pole'));
      add(this.add.image(t.x, housingY, 'traffic_light_housing'));
      add(this.add.image(t.x, housingY - 28, 'traffic_lamp_red').setAlpha(0.35));
      add(this.add.image(t.x, housingY, 'traffic_lamp_yellow').setAlpha(0.35));
      add(this.add.image(t.x, housingY + 28, 'traffic_lamp_green'));
    }

    // Stamp presses
    for (const s of levelDef.stampPresses ?? []) {
      const travel = s.travel ?? 130;
      const plateW = s.plateWidth ?? 96;
      const raisedY = s.floorY - travel;
      add(this.add.image(s.x, s.floorY, 'stamp_press_zone').setDisplaySize(plateW, 10));
      add(this.add.image(s.x, raisedY - 75, 'stamp_press_frame'));
      add(this.add.image(s.x, raisedY, 'stamp_press_plate').setDisplaySize(plateW, 24));
    }

    // Tokens
    for (const t of levelDef.tokens ?? []) {
      const golden = t.golden === true;
      if (golden) {
        add(this.add.image(t.x, t.y, 'token_gold_glow').setAlpha(0.65));
      }
      add(this.add.image(t.x, t.y, golden ? 'token_qr_gold' : 'qr_token'));
      if (t.label) {
        add(
          this.add.text(t.x, t.y + 26, t.label, {
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#ffd33d',
            stroke: '#0d1117',
            strokeThickness: 2
          }).setOrigin(0.5)
        );
      }
    }

    // Minions
    for (const m of levelDef.minions) {
      const atlasFrame = MINION_ATLAS_FRAMES[m.kind];
      const fallbackTex =
        m.kind === 'inspector_maltratador'
          ? 'minion_inspector'
          : m.kind === 'cajero_impaciente'
            ? 'minion_cajero'
            : m.kind === 'tramoyista_escudo'
              ? 'minion_tramoyista'
              : 'minion_archivador';
      if (this.textures.exists('funcionarios') && atlasFrame) {
        add(this.add.image(m.x, m.y, 'funcionarios', atlasFrame));
      } else {
        add(this.add.image(m.x, m.y, fallbackTex));
      }
    }

    // Player spawn
    if (this.textures.exists(PLAYER_SHEET_KEY)) {
      add(this.add.image(levelDef.spawnX, levelDef.spawnY, PLAYER_SHEET_KEY, 0));
    } else {
      add(this.add.image(levelDef.spawnX, levelDef.spawnY, 'player'));
    }

    // Boss preview
    const boss = levelDef.boss;
    if (boss.kind === 'tax_monster') {
      if (this.textures.exists('boss_shelf')) {
        add(this.add.image(boss.spawnX, boss.spawnY + 12, 'boss_shelf').setOrigin(0.5, 1));
      }
      if (this.textures.exists('gargola')) {
        add(this.add.image(boss.spawnX, boss.spawnY - 40, 'gargola', GARGOYLE_FRAMES.PERCH_IDLE).setOrigin(0.5, 1));
      } else {
        add(this.add.image(boss.spawnX, boss.spawnY, 'boss_taxes'));
      }
    } else if (boss.kind === 'registry_seal') {
      add(this.add.image(boss.spawnX, boss.spawnY, 'boss_registry'));
    } else if (boss.kind === 'traffic_radar') {
      add(this.add.image(boss.spawnX, boss.spawnY, 'boss_traffic_radar'));
    } else if (boss.kind === 'customs_holder') {
      add(this.add.image(boss.spawnX, boss.spawnY, 'boss_customs_holder'));
    }
  }
}

export function createEditorPreviewGame(
  parent: HTMLElement,
  width: number,
  height: number,
  onReady: (scene: EditorPreviewScene) => void
): Phaser.Game {
  let sceneRef: EditorPreviewScene | undefined;
  sceneRef = new EditorPreviewScene(() => {
    if (sceneRef) onReady(sceneRef);
  });
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: Math.max(320, Math.floor(width)),
    height: Math.max(200, Math.floor(height)),
    pixelArt: true,
    antialias: false,
    backgroundColor: '#101520',
    audio: { noAudio: true },
    scene: [EditorPreviewBoot, sceneRef],
    scale: { mode: Phaser.Scale.NONE }
  });
}

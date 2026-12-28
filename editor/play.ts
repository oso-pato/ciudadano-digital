import Phaser from 'phaser';
import { config } from '../src/gameConfig';
import { LEVELS } from '../src/data/levels';
import { mapSchema, type MapId } from '../src/data/levelDefs/mapSchema';
import { isMapId } from '../src/data/levelDefs/mapCatalog';
import { draftLevel } from './draft';
import { createEditorBootScene, type SpriteOverrides } from './spriteOverrides';
import { HudScene } from '../src/scenes/HudScene';
import { LevelScene } from '../src/scenes/LevelScene';

const root = document.querySelector('#root')!;
root.id = 'game-container';
const payload = JSON.parse(window.name) as {
  id: string;
  template?: MapId;
  map: unknown;
  title?: string;
  spriteVersion?: number;
  spriteOverrides?: SpriteOverrides;
};
window.name = '';
const template = payload.template && isMapId(payload.template) ? payload.template
  : isMapId(payload.id) ? payload.id : 'derechos_reales';
LEVELS[payload.id] = draftLevel({
  id: payload.id, template, map: mapSchema.parse(payload.map), title: payload.title
});
function leave() { parent.postMessage('exit-preview', location.origin); }
window.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });

class Preview extends Phaser.Scene {
  constructor() { super('MenuScene'); }
  create() { this.scene.start('LevelScene', { levelId: payload.id }); }
}
const EditorBootScene = createEditorBootScene(payload.spriteVersion ?? 0, payload.spriteOverrides);
new Phaser.Game({ ...config, scene: [EditorBootScene, Preview, LevelScene, HudScene] });
window.focus();

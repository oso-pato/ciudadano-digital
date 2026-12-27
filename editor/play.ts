import Phaser from 'phaser';
import { config } from '../src/gameConfig';
import { LEVELS } from '../src/data/levels';
import { mapSchema, type MapId } from '../src/data/levelDefs/mapSchema';
import { draftLevel } from './draft';
import { BootScene } from '../src/scenes/BootScene';
import { HudScene } from '../src/scenes/HudScene';
import { LevelScene } from '../src/scenes/LevelScene';

const root = document.querySelector('#root')!;
root.id = 'game-container';
const { id, map } = JSON.parse(window.name) as { id: MapId; map: unknown };
window.name = '';
LEVELS[id] = draftLevel({ id, map: mapSchema.parse(map) });
function leave() { parent.postMessage('exit-preview', location.origin); }
window.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });

class Preview extends Phaser.Scene {
  constructor() { super('MenuScene'); }
  create() { this.scene.start('LevelScene', { levelId: id }); }
}
new Phaser.Game({ ...config, scene: [BootScene, Preview, LevelScene, HudScene] });
window.focus();

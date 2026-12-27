import Phaser from 'phaser';
import { loadCompiledCustomMaps } from './data/customMaps';
import { LEVELS } from './data/levels';
import { config } from './gameConfig';

await loadCompiledCustomMaps(LEVELS);
new Phaser.Game(config);

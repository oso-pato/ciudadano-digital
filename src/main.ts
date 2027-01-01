import Phaser from 'phaser';
import { loadCompiledCustomMaps, registerBundledCustomMaps } from './data/customMaps';
import { LEVELS } from './data/levels';
import { config } from './gameConfig';
import { bootStats } from './stats/statsStore';

const bundledMaps = import.meta.glob('./data/levelDefs/maps/custom/*.json', {
  eager: true,
  import: 'default'
}) as Record<string, unknown>;

registerBundledCustomMaps(LEVELS, bundledMaps);
await loadCompiledCustomMaps(LEVELS);
bootStats();
new Phaser.Game(config);

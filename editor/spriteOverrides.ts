import type Phaser from 'phaser';
import { BootScene } from '../src/scenes/BootScene';

export type SpriteOverrides = Record<string, string>;

export interface SpriteOverridePayload {
  file: string;
  label: string;
  dataUrl: string;
}

const SPRITE_PREFIX = 'assets/sprites/';

function extractSpriteFile(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const clean = url.split('?')[0].replace(/^\.?\//, '');
  if (!clean.startsWith(SPRITE_PREFIX)) return null;
  return clean.slice(SPRITE_PREFIX.length);
}

function resolveSpriteUrl(
  url: unknown,
  spriteVersion: number,
  overrides?: SpriteOverrides
): unknown {
  if (typeof url !== 'string') return url;
  const file = extractSpriteFile(url);
  if (!file) return url;
  if (overrides && Object.prototype.hasOwnProperty.call(overrides, file)) {
    return overrides[file];
  }
  if (spriteVersion > 0) {
    const base = url.split('?')[0];
    return `${base}?v=${spriteVersion}`;
  }
  return url;
}

export function createEditorBootScene(
  spriteVersion = 0,
  overrides?: SpriteOverrides
): new () => BootScene {
  const safeOverrides: SpriteOverrides | undefined =
    overrides && Object.keys(overrides).length > 0 ? { ...overrides } : undefined;

  return class EditorBootScene extends BootScene {
    public override preload(): void {
      const loader = this.load;
      const origImage = loader.image.bind(loader);
      const origSpritesheet = loader.spritesheet.bind(loader);
      const origAtlas = loader.atlas.bind(loader);

      loader.image = ((key: string | Phaser.Types.Loader.FileTypes.ImageFileConfig, url?: string | string[], xhrSettings?: Phaser.Types.Loader.XHRSettingsObject) => {
        if (typeof key === 'string' && typeof url === 'string') {
          return origImage(key, resolveSpriteUrl(url, spriteVersion, safeOverrides) as string, xhrSettings);
        }
        return origImage(key, url, xhrSettings);
      }) as typeof loader.image;

      loader.spritesheet = ((key: string | Phaser.Types.Loader.FileTypes.SpriteSheetFileConfig, url?: string, frameConfig?: Phaser.Types.Loader.FileTypes.ImageFrameConfig, xhrSettings?: Phaser.Types.Loader.XHRSettingsObject) => {
        if (typeof key === 'string' && typeof url === 'string') {
          return origSpritesheet(key, resolveSpriteUrl(url, spriteVersion, safeOverrides) as string, frameConfig, xhrSettings);
        }
        return origSpritesheet(key, url, frameConfig, xhrSettings);
      }) as typeof loader.spritesheet;

      loader.atlas = ((key: string | Phaser.Types.Loader.FileTypes.AtlasJSONFileConfig, textureURL?: string | string[], atlasURL?: object | string, textureXhrSettings?: Phaser.Types.Loader.XHRSettingsObject, atlasXhrSettings?: Phaser.Types.Loader.XHRSettingsObject) => {
        if (typeof key === 'string' && typeof textureURL === 'string') {
          return origAtlas(
            key,
            resolveSpriteUrl(textureURL, spriteVersion, safeOverrides) as string,
            atlasURL,
            textureXhrSettings,
            atlasXhrSettings
          );
        }
        return origAtlas(key, textureURL, atlasURL, textureXhrSettings, atlasXhrSettings);
      }) as typeof loader.atlas;

      try {
        super.preload();
      } finally {
        loader.image = origImage;
        loader.spritesheet = origSpritesheet;
        loader.atlas = origAtlas;
      }
    }
  };
}

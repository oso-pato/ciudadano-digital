import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import { createEditorPreviewGame, type EditorPreviewScene } from './previewScene';

interface GameViewProps {
  id: MapId;
  map: LevelMap;
  scrollX: number;
  scrollY: number;
  zoom: number;
  viewportW: number;
  viewportH: number;
  spriteVersion: number;
}

export function GameView({
  id,
  map,
  scrollX,
  scrollY,
  zoom,
  viewportW,
  viewportH,
  spriteVersion
}: GameViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<EditorPreviewScene | null>(null);
  const latestRef = useRef({ id, map, scrollX, scrollY, zoom });
  const lastSpriteVerRef = useRef(spriteVersion);

  latestRef.current = { id, map, scrollX, scrollY, zoom };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const game = createEditorPreviewGame(host, viewportW, viewportH, (scene) => {
      sceneRef.current = scene;
      scene.apply(latestRef.current);
    });
    gameRef.current = game;
    return () => {
      sceneRef.current = null;
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    const w = Math.max(320, Math.floor(viewportW));
    const h = Math.max(200, Math.floor(viewportH));
    game.scale.resize(w, h);
    sceneRef.current?.syncCamera(scrollX, scrollY, zoom);
  }, [viewportW, viewportH]);

  useEffect(() => {
    sceneRef.current?.apply({ id, map, scrollX, scrollY, zoom });
  }, [id, map]);

  useEffect(() => {
    sceneRef.current?.syncCamera(scrollX, scrollY, zoom);
  }, [scrollX, scrollY, zoom]);

  useEffect(() => {
    if (lastSpriteVerRef.current === spriteVersion) return;
    lastSpriteVerRef.current = spriteVersion;
    sceneRef.current?.reloadSprites();
  }, [spriteVersion]);

  return (
    <div
      ref={hostRef}
      data-testid="game-view-canvas"
      className="game-view-layer"
      aria-hidden="true"
    />
  );
}

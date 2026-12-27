import { useEffect, useRef } from 'react';
import type { Draft } from './draft';
import { createEditorPreviewGame } from './previewScene';

export function GameView({ id, map }: Draft) {
  const host = useRef<HTMLDivElement>(null);
  const draft = useRef({ id, map });
  const gameRef = useRef<Phaser.Game | null>(null);
  useEffect(() => {
    draft.current = { id, map };
    gameRef.current?.resume();
  }, [id, map]);
  useEffect(() => {
    const game = createEditorPreviewGame(host.current!, () => draft.current);
    gameRef.current = game;
    return () => {
      gameRef.current = null;
      game.destroy(true);
    };
  }, []);
  return <div ref={host} data-testid="game-view-canvas" className="game-view-layer" aria-hidden="true"/>;
}

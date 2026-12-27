import { useEffect, useRef } from 'react';
import type { Draft } from './draft';
import { createEditorPreviewGame } from './previewScene';

export function GameView({ id, template, map, title }: Draft) {
  const host = useRef<HTMLDivElement>(null);
  const draft = useRef({ id, template, map, title });
  const gameRef = useRef<Phaser.Game | null>(null);
  useEffect(() => {
    draft.current = { id, template, map, title };
    gameRef.current?.resume();
  }, [id, template, map, title]);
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

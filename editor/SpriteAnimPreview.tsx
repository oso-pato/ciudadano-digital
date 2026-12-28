import { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { SpriteFrameDef } from './spriteFrames';

interface SpriteAnimPreviewProps {
  file: string;
  frames: SpriteFrameDef[];
  activeFrame: SpriteFrameDef;
  originalThumbs: Record<string, string>;
  proposalUrl: string | null;
  realScale: boolean;
  onToggleRealScale: (value: boolean) => void;
}

const SHEET_CLIP_GROUPS: Record<string, Array<{ name: string; ids: number[] }>> = {
  'player_sheet.png': [
    { name: 'Reposo', ids: [0, 1, 3, 4] },
    { name: 'Caminar', ids: [6, 7, 8, 9, 10, 11, 12] },
    { name: 'Disparo', ids: [15, 16, 17, 18] },
    { name: 'Daño', ids: [20, 21, 22, 23, 24] },
    { name: 'Correr', ids: [27, 28, 29, 30, 31, 32] },
    { name: 'Giro', ids: [33, 34, 35, 36, 37, 38] }
  ],
  'player_actions.png': [
    { name: 'Salto', ids: [1, 2, 3, 4, 5, 6, 0, 7] },
    { name: 'Dash', ids: [8, 9, 10, 11] }
  ]
};

function getClipForFrame(
  file: string,
  frames: SpriteFrameDef[],
  activeFrame: SpriteFrameDef
): { name: string; clipFrames: SpriteFrameDef[] } {
  const groups = SHEET_CLIP_GROUPS[file];
  if (groups) {
    const numId = Number(activeFrame.id);
    const found = groups.find((g) => g.ids.includes(numId));
    if (found) {
      const byId = new Map(frames.map((f) => [Number(f.id), f]));
      const clipFrames = found.ids.map((id) => byId.get(id)).filter((f): f is SpriteFrameDef => Boolean(f));
      if (clipFrames.length > 0) return { name: found.name, clipFrames };
    }
  }
  const prefix = activeFrame.id.replace(/\d+$/, '');
  if (prefix !== activeFrame.id) {
    const clipFrames = frames.filter((f) => f.id.startsWith(prefix) && /^\d+$/.test(f.id.slice(prefix.length)));
    if (clipFrames.length > 1) return { name: prefix, clipFrames };
  }
  return { name: activeFrame.label, clipFrames: [activeFrame] };
}

export function SpriteAnimPreview({
  file,
  frames,
  activeFrame,
  originalThumbs,
  proposalUrl,
  realScale,
  onToggleRealScale
}: SpriteAnimPreviewProps) {
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState(0);

  const clip = useMemo(
    () => getClipForFrame(file, frames, activeFrame),
    [file, frames, activeFrame]
  );

  useEffect(() => {
    setStep(0);
  }, [clip.name, file]);

  useEffect(() => {
    if (!playing || clip.clipFrames.length <= 1) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % clip.clipFrames.length);
    }, 160);
    return () => window.clearInterval(timer);
  }, [playing, clip.clipFrames.length]);

  const currentFrame = clip.clipFrames[step % clip.clipFrames.length] ?? activeFrame;
  const isPatchedFrame = currentFrame.id === activeFrame.id && Boolean(proposalUrl);
  const origSrc = originalThumbs[currentFrame.id] ?? '';
  const propSrc = isPatchedFrame ? proposalUrl! : origSrc;

  return (
    <div className="anim-preview" data-testid="sprite-anim-preview">
      <div className="anim-head">
        <strong>Animación: {clip.name}</strong>
        <span className="anim-meta">
          Cuadro {step % clip.clipFrames.length + 1}/{clip.clipFrames.length} · {currentFrame.label}
          {isPatchedFrame ? ' (propuesta)' : ''}
        </span>
        <span className="grow" />
        <label className="check-row">
          <input
            type="checkbox"
            checked={realScale}
            onChange={(e) => onToggleRealScale(e.target.checked)}
          />
          Escala real 1:1
        </label>
        <button
          type="button"
          className="anim-toggle-btn"
          aria-pressed={playing}
          disabled={clip.clipFrames.length <= 1}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pausar' : 'Reproducir'}
        </button>
      </div>
      <div className="anim-compare">
        <div className="checker anim-box">
          <small>Original</small>
          {origSrc && (
            <img
              src={origSrc}
              alt={`Animación original ${currentFrame.label}`}
              style={
                realScale
                  ? { width: currentFrame.w, height: currentFrame.h, maxWidth: 'none', maxHeight: 'none' }
                  : undefined
              }
            />
          )}
        </div>
        <div className="checker anim-box">
          <small>{proposalUrl ? 'Con propuesta' : 'Sin propuesta'}</small>
          {propSrc && (
            <img
              src={propSrc}
              alt={`Animación propuesta ${currentFrame.label}`}
              style={
                realScale
                  ? { width: currentFrame.w, height: currentFrame.h, maxWidth: 'none', maxHeight: 'none' }
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

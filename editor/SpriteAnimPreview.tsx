import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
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

interface AnimClip {
  id: string;
  name: string;
  baseFps: number;
  clipFrames: SpriteFrameDef[];
}

interface EdgeTouches {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

const EMPTY_EDGES: EdgeTouches = { top: false, right: false, bottom: false, left: false };

const SHEET_CLIP_GROUPS: Record<string, Array<{ id: string; name: string; baseFps: number; ids: number[] }>> = {
  'player_sheet.png': [
    { id: 'idle', name: 'Reposo', baseFps: 5, ids: [0, 1, 3, 4] },
    { id: 'walk', name: 'Caminar', baseFps: 10, ids: [6, 7, 8, 9, 10, 11, 12] },
    { id: 'shoot', name: 'Disparo', baseFps: 16, ids: [15, 16, 17, 18] },
    { id: 'hurt', name: 'Daño', baseFps: 13, ids: [20, 21, 22, 23, 24] },
    { id: 'run', name: 'Correr', baseFps: 16, ids: [27, 28, 29, 30, 31, 32] },
    { id: 'turn', name: 'Giro', baseFps: 14, ids: [33, 34, 35, 36, 37, 38] }
  ],
  'player_actions.png': [
    { id: 'jump_cycle', name: 'Salto', baseFps: 12, ids: [1, 2, 3, 4, 5, 6, 0, 7] },
    { id: 'dash', name: 'Dash', baseFps: 24, ids: [8, 9, 10, 11] }
  ]
};

function buildClips(file: string, frames: SpriteFrameDef[]): AnimClip[] {
  const groups = SHEET_CLIP_GROUPS[file];
  if (groups) {
    const byId = new Map(frames.map((f) => [Number(f.id), f]));
    const clips: AnimClip[] = [];
    for (const g of groups) {
      const clipFrames = g.ids
        .map((id) => byId.get(id))
        .filter((f): f is SpriteFrameDef => Boolean(f));
      if (clipFrames.length > 0) {
        clips.push({ id: g.id, name: g.name, baseFps: g.baseFps, clipFrames });
      }
    }
    if (clips.length > 0) return clips;
  }

  const byPrefix = new Map<string, SpriteFrameDef[]>();
  for (const frame of frames) {
    const prefix = frame.id.replace(/\d+$/, '');
    const list = byPrefix.get(prefix) ?? [];
    list.push(frame);
    byPrefix.set(prefix, list);
  }
  return Array.from(byPrefix.entries()).map(([prefix, clipFrames]) => ({
    id: prefix,
    name: prefix,
    baseFps: 6,
    clipFrames
  }));
}

function findClipIdForFrame(clips: AnimClip[], activeFrame: SpriteFrameDef): string {
  const match = clips.find((c) => c.clipFrames.some((f) => f.id === activeFrame.id));
  return match?.id ?? clips[0]?.id ?? '';
}

function useEdgeTouches(src: string, w: number, h: number): EdgeTouches {
  const [edges, setEdges] = useState<EdgeTouches>(EMPTY_EDGES);

  useEffect(() => {
    if (!src) {
      setEdges(EMPTY_EDGES);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const cw = Math.max(1, w || img.naturalWidth);
      const ch = Math.max(1, h || img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      const data = ctx.getImageData(0, 0, cw, ch).data;
      const opaque = (x: number, y: number) => data[(y * cw + x) * 4 + 3] > 16;

      let top = false;
      let bottom = false;
      let left = false;
      let right = false;
      for (let x = 0; x < cw; x++) {
        if (opaque(x, 0)) top = true;
        if (opaque(x, ch - 1)) bottom = true;
      }
      for (let y = 0; y < ch; y++) {
        if (opaque(0, y)) left = true;
        if (opaque(cw - 1, y)) right = true;
      }
      setEdges({ top, right, bottom, left });
    };
    img.onerror = () => {
      if (!cancelled) setEdges(EMPTY_EDGES);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, w, h]);

  return edges;
}

function formatEdgeSummary(edges: EdgeTouches): { text: string; isWarning: boolean } {
  const cropEdges: string[] = [];
  if (edges.left) cropEdges.push('izq');
  if (edges.right) cropEdges.push('der');
  if (edges.top) cropEdges.push('sup');
  if (cropEdges.length > 0) {
    return {
      text: `Posible recorte (${cropEdges.join(', ')})`,
      isWarning: true
    };
  }
  if (edges.bottom) {
    return { text: 'Base apoyada en borde inf', isWarning: false };
  }
  return { text: 'Sin recortes en bordes', isWarning: false };
}

function getClipForFrame(
  clips: AnimClip[],
  selectedClipId: string,
  activeFrame: SpriteFrameDef
): AnimClip {
  return (
    clips.find((c) => c.id === selectedClipId) ??
    clips[0] ?? {
      id: activeFrame.id,
      name: activeFrame.label,
      baseFps: 6,
      clipFrames: [activeFrame]
    }
  );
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
  const [speed, setSpeed] = useState(1);
  const [showGuides, setShowGuides] = useState(true);
  const [selectedClipId, setSelectedClipId] = useState('');

  const clips = useMemo(() => buildClips(file, frames), [file, frames]);

  useEffect(() => {
    setSelectedClipId(findClipIdForFrame(clips, activeFrame));
    setStep(0);
  }, [file, activeFrame.id, clips]);

  useEffect(() => {
    if (!proposalUrl) return;
    const targetClipId = findClipIdForFrame(clips, activeFrame);
    const targetClip = clips.find((c) => c.id === targetClipId);
    const frameIndex = targetClip?.clipFrames.findIndex((f) => f.id === activeFrame.id) ?? -1;
    if (targetClipId && selectedClipId !== targetClipId) {
      setSelectedClipId(targetClipId);
    }
    if (frameIndex >= 0) {
      setStep(frameIndex);
    }
  }, [proposalUrl]);

  const clip = useMemo(
    () => getClipForFrame(clips, selectedClipId, activeFrame),
    [clips, selectedClipId, activeFrame]
  );

  const effectiveFps = Math.max(1, Number((clip.baseFps * speed).toFixed(1)));
  const intervalMs = Math.max(30, Math.round(1000 / effectiveFps));

  useEffect(() => {
    if (!playing || clip.clipFrames.length <= 1) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % clip.clipFrames.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, clip.clipFrames.length, intervalMs]);

  const frameCount = clip.clipFrames.length;
  const currentIndex = frameCount > 0 ? step % frameCount : 0;
  const currentFrame = clip.clipFrames[currentIndex] ?? activeFrame;
  const isPatchedFrame = currentFrame.id === activeFrame.id && Boolean(proposalUrl);
  const origSrc = originalThumbs[currentFrame.id] ?? '';
  const propSrc = isPatchedFrame ? proposalUrl! : origSrc;

  const origEdges = useEdgeTouches(origSrc, currentFrame.w, currentFrame.h);
  const propEdges = useEdgeTouches(propSrc, currentFrame.w, currentFrame.h);
  const propSummary = formatEdgeSummary(propEdges);

  const footPercent =
    currentFrame.footLineY !== undefined
      ? ((currentFrame.footLineY + 1) / currentFrame.h) * 100
      : 100;
  const anchorPercent =
    currentFrame.anchorX !== undefined
      ? (currentFrame.anchorX / currentFrame.w) * 100
      : null;

  function stepBy(delta: number) {
    if (frameCount <= 1) return;
    setPlaying(false);
    setStep((s) => (s + delta + frameCount) % frameCount);
  }

  function renderCellBox(
    label: string,
    src: string,
    alt: string,
    edges: EdgeTouches,
    isProposal: boolean
  ) {
    const borderClasses = [
      'anim-cell-wrap',
      showGuides ? 'show-guides' : '',
      showGuides && edges.top ? 'edge-hit-top' : '',
      showGuides && edges.right ? 'edge-hit-right' : '',
      showGuides && edges.left ? 'edge-hit-left' : '',
      showGuides && edges.bottom ? 'edge-hit-bottom' : ''
    ]
      .filter(Boolean)
      .join(' ');
    const summary = formatEdgeSummary(edges);

    return (
      <div className="checker anim-box">
        <small>{label}</small>
        {src && (
          <div
            className={borderClasses}
            data-testid={isProposal ? 'anim-proposal-cell' : 'anim-original-cell'}
            style={
              realScale
                ? { width: currentFrame.w, height: currentFrame.h }
                : { aspectRatio: `${currentFrame.w} / ${currentFrame.h}`, height: '100%' }
            }
          >
            <img
              src={src}
              alt={alt}
              style={
                realScale
                  ? { width: currentFrame.w, height: currentFrame.h, maxWidth: 'none', maxHeight: 'none' }
                  : undefined
              }
            />
            {showGuides && (
              <>
                <span
                  className="foot-guide"
                  style={{ top: `${Math.min(99, footPercent)}%` }}
                  aria-hidden="true"
                />
                {anchorPercent !== null && (
                  <span
                    className="anchor-guide"
                    style={{ left: `${anchorPercent}%` }}
                    aria-hidden="true"
                  />
                )}
              </>
            )}
          </div>
        )}
        {showGuides && src && (
          <span
            className={`anim-edge-badge ${summary.isWarning ? 'is-warning' : 'is-ok'}`}
            data-testid={isProposal ? 'anim-edge-warning' : undefined}
          >
            {summary.isWarning && <AlertTriangle />}
            {summary.text}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="anim-preview" data-testid="sprite-anim-preview">
      <div className="anim-head">
        <label className="anim-clip-select">
          <strong>Animación:</strong>
          <select
            aria-label="Ciclo de animación"
            value={clip.id}
            onChange={(e) => {
              setSelectedClipId(e.target.value);
              setStep(0);
            }}
          >
            {clips.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.clipFrames.length}f · {c.baseFps} fps)
              </option>
            ))}
          </select>
        </label>
        <span className="anim-meta" data-testid="anim-frame-counter">
          Cuadro {currentIndex + 1}/{frameCount} · {currentFrame.label}
          {isPatchedFrame ? ' (propuesta)' : ''}
        </span>
        <span className="grow" />
        <label className="check-row">
          <input
            type="checkbox"
            checked={showGuides}
            onChange={(e) => setShowGuides(e.target.checked)}
          />
          Anclas y bordes
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={realScale}
            onChange={(e) => onToggleRealScale(e.target.checked)}
          />
          Escala real 1:1
        </label>
      </div>

      <div className="anim-controls">
        <button
          type="button"
          className="anim-step-btn"
          aria-label="Cuadro anterior"
          disabled={frameCount <= 1}
          onClick={() => stepBy(-1)}
        >
          <ChevronLeft />
          Anterior
        </button>
        <button
          type="button"
          className="anim-toggle-btn"
          aria-pressed={playing}
          disabled={frameCount <= 1}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pausar' : 'Reproducir'}
        </button>
        <button
          type="button"
          className="anim-step-btn"
          aria-label="Cuadro siguiente"
          disabled={frameCount <= 1}
          onClick={() => stepBy(1)}
        >
          Siguiente
          <ChevronRight />
        </button>
        <span className="grow" />
        <label className="anim-speed">
          <span>
            Velocidad {speed.toFixed(2)}× ({effectiveFps} fps)
          </span>
          <input
            type="range"
            aria-label="Velocidad de animación"
            min={0.25}
            max={2}
            step={0.25}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="anim-compare">
        {renderCellBox(
          'Original',
          origSrc,
          `Animación original ${currentFrame.label}`,
          origEdges,
          false
        )}
        {renderCellBox(
          proposalUrl ? 'Con propuesta' : 'Sin propuesta',
          propSrc,
          `Animación propuesta ${currentFrame.label}`,
          propEdges,
          true
        )}
      </div>
      {propSummary.isWarning && (
        <div className="anim-crop-alert" role="status">
          <AlertTriangle />
          <span>
            El cuadro actual toca el borde ({propSummary.text}). Ajusta la escala o posición antes de guardar para evitar recortes.
          </span>
        </div>
      )}
    </div>
  );
}

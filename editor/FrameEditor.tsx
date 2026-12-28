import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, ImagePlus, Pipette, RotateCcw, Upload } from 'lucide-react';
import { SpriteAnimPreview } from './SpriteAnimPreview';
import {
  DEFAULT_FRAME_PLACEMENT,
  patchSheetSingleFrame,
  renderFrameThumb,
  renderPatchedFramePreview,
  type FramePlacement
} from './spriteFramePatch';
import type { SpriteFrameDef } from './spriteFrames';
import { detectCornerColor, fileToDataUrl, loadImage } from './spriteProcessor';

interface FrameEditorProps {
  file: string;
  cacheBust: number;
  busy: boolean;
  onPreviewInStage: (payload: { file: string; label: string; dataUrl: string }) => void;
  onConfirmSave: (payload: {
    dataUrl: string;
    width: number;
    height: number;
    frameLabel: string;
    frameRect: string;
  }) => Promise<boolean>;
  onError: (message: string) => void;
}

export function FrameEditor({
  file,
  cacheBust,
  busy,
  onPreviewInStage,
  onConfirmSave,
  onError
}: FrameEditorProps) {
  const [frames, setFrames] = useState<SpriteFrameDef[]>([]);
  const [atlasJson, setAtlasJson] = useState<string | null>(null);
  const [sheetImg, setSheetImg] = useState<HTMLImageElement | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceName, setSourceName] = useState('');
  const [placement, setPlacement] = useState<FramePlacement>(DEFAULT_FRAME_PLACEMENT);
  const [showFootGuide, setShowFootGuide] = useState(true);
  const [realScale, setRealScale] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const res = await fetch(`/api/sprites/${file}/frames`);
      if (!res.ok) throw new Error('No se pudieron cargar los cuadros de la hoja.');
      const data = (await res.json()) as { atlasJson: string | null; frames: SpriteFrameDef[] };
      const img = await loadImage(`/assets/sprites/${file}?v=${cacheBust}`);
      if (cancelled) return;
      const nextThumbs: Record<string, string> = {};
      for (const frame of data.frames) {
        nextThumbs[frame.id] = renderFrameThumb(img, frame);
      }
      setAtlasJson(data.atlasJson);
      setFrames(data.frames);
      setSheetImg(img);
      setThumbs(nextThumbs);
      setSelectedId((prev) =>
        data.frames.some((f) => f.id === prev) ? prev : (data.frames[0]?.id ?? '')
      );
    }

    load().catch((err) => {
      if (!cancelled) onError(err instanceof Error ? err.message : 'Error al cargar cuadros.');
    });

    return () => {
      cancelled = true;
    };
  }, [file, cacheBust]);

  useEffect(() => {
    setSourceImg(null);
    setSourceName('');
    setPlacement(DEFAULT_FRAME_PLACEMENT);
  }, [file]);

  const activeFrame = useMemo(
    () => frames.find((f) => f.id === selectedId) ?? frames[0],
    [frames, selectedId]
  );

  const visibleFrames = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return frames;
    return frames.filter(
      (f) => f.label.toLowerCase().includes(q) || f.id.toLowerCase().includes(q)
    );
  }, [frames, query]);

  const cellPreviewUrl = useMemo(() => {
    if (!sourceImg || !activeFrame) return null;
    try {
      return renderPatchedFramePreview(sourceImg, activeFrame, placement);
    } catch {
      return null;
    }
  }, [sourceImg, activeFrame, placement]);

  async function handleFile(blob: Blob, label: string) {
    onError('');
    try {
      const dataUrl = await fileToDataUrl(blob);
      const img = await loadImage(dataUrl);
      setSourceImg(img);
      setSourceName(label);
      setPlacement((prev) => ({
        ...DEFAULT_FRAME_PLACEMENT,
        keyColor: detectCornerColor(img),
        chromaKey: prev.chromaKey,
        tolerance: prev.tolerance,
        autoTrim: prev.autoTrim
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo cargar la imagen del cuadro.');
    }
  }

  function handlePreviewStage() {
    if (!sheetImg || !sourceImg || !activeFrame || busy) return;
    try {
      const patched = patchSheetSingleFrame(sheetImg, sourceImg, activeFrame, placement);
      onPreviewInStage({
        file,
        label: `${file} · ${activeFrame.label}`,
        dataUrl: patched.dataUrl
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo generar la vista previa del cuadro.');
    }
  }

  async function handleConfirm() {
    if (!sheetImg || !sourceImg || !activeFrame || busy) return;
    try {
      const patched = patchSheetSingleFrame(sheetImg, sourceImg, activeFrame, placement);
      const saved = await onConfirmSave({
        dataUrl: patched.dataUrl,
        width: patched.width,
        height: patched.height,
        frameLabel: activeFrame.label,
        frameRect: `${activeFrame.x},${activeFrame.y} ${activeFrame.w}×${activeFrame.h}`
      });
      if (saved) {
        setSourceImg(null);
        setSourceName('');
        setPlacement(DEFAULT_FRAME_PLACEMENT);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo aplicar el cuadro.');
    }
  }

  if (!activeFrame) {
    return <div className="frame-editor-loading">Cargando cuadros de {file}…</div>;
  }

  const footPercent = activeFrame.footLineY !== undefined
    ? ((activeFrame.footLineY + 1) / activeFrame.h) * 100
    : 100;
  const anchorPercent = activeFrame.anchorX !== undefined
    ? (activeFrame.anchorX / activeFrame.w) * 100
    : null;

  return (
    <div className="frame-editor" data-testid="single-frame-editor">
      <div className="frame-picker-head">
        <strong>
          Cuadros de {file} ({frames.length})
        </strong>
        {atlasJson && <span className="frame-atlas-note">Metadatos intactos: {atlasJson}</span>}
        <span className="grow" />
        <input
          type="search"
          aria-label="Buscar cuadro"
          placeholder="Filtrar pose o id…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="frame-grid" role="listbox" aria-label="Selector de cuadros">
        {visibleFrames.map((frame) => (
          <button
            key={frame.id}
            type="button"
            role="option"
            aria-selected={frame.id === activeFrame.id}
            data-frame-id={frame.id}
            className={`frame-chip ${frame.id === activeFrame.id ? 'chosen' : ''}`}
            onClick={() => setSelectedId(frame.id)}
          >
            <span className="checker frame-chip-thumb">
              {thumbs[frame.id] && <img src={thumbs[frame.id]} alt={frame.label} />}
            </span>
            <span className="frame-chip-label">{frame.label}</span>
          </button>
        ))}
      </div>

      <div className="frame-work">
        <div className="frame-compare">
          <div className="compare-card">
            <small>ORIGINAL · {activeFrame.label} ({activeFrame.w}×{activeFrame.h})</small>
            <div className="checker frame-stage">
              <div
                className="frame-cell-overlay"
                style={
                  realScale
                    ? { width: activeFrame.w, height: activeFrame.h, flex: 'none' }
                    : { aspectRatio: `${activeFrame.w} / ${activeFrame.h}` }
                }
              >
                {thumbs[activeFrame.id] && (
                  <img src={thumbs[activeFrame.id]} alt={`Original ${activeFrame.label}`} />
                )}
                {showFootGuide && (
                  <span
                    className="foot-guide"
                    style={{ top: `${Math.min(99, footPercent)}%` }}
                    aria-hidden="true"
                  />
                )}
                {showFootGuide && anchorPercent !== null && (
                  <span
                    className="anchor-guide"
                    style={{ left: `${anchorPercent}%` }}
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="compare-card">
            <small>
              {cellPreviewUrl
                ? `PROPUESTA EN CELDA · ${sourceName}`
                : 'IMPORTA LA IMAGEN DEL CUADRO'}
            </small>
            <div
              className="checker frame-stage drop-target"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0];
                if (dropped && dropped.type.startsWith('image/')) {
                  void handleFile(dropped, dropped.name);
                }
              }}
            >
              {cellPreviewUrl ? (
                <div
                  className="frame-cell-overlay"
                  style={
                    realScale
                      ? { width: activeFrame.w, height: activeFrame.h, flex: 'none' }
                      : { aspectRatio: `${activeFrame.w} / ${activeFrame.h}` }
                  }
                >
                  <img src={cellPreviewUrl} alt={`Propuesta ${activeFrame.label}`} />
                  {showFootGuide && (
                    <span
                      className="foot-guide"
                      data-testid="foot-guide-line"
                      style={{ top: `${Math.min(99, footPercent)}%` }}
                      aria-hidden="true"
                    />
                  )}
                  {showFootGuide && anchorPercent !== null && (
                    <span
                      className="anchor-guide"
                      style={{ left: `${anchorPercent}%` }}
                      aria-hidden="true"
                    />
                  )}
                </div>
              ) : (
                <div className="drop-empty">
                  <ImagePlus />
                  <span>Haz clic o arrastra una imagen PNG/WebP para este cuadro</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <SpriteAnimPreview
          file={file}
          frames={frames}
          activeFrame={activeFrame}
          originalThumbs={thumbs}
          proposalUrl={cellPreviewUrl}
          realScale={realScale}
          onToggleRealScale={setRealScale}
        />

        <input
          ref={fileRef}
          type="file"
          hidden
          data-testid="frame-file-input"
          accept="image/png,image/webp,image/jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f, f.name);
            e.target.value = '';
          }}
        />

        <div className="frame-controls">
          <label className="frame-slider">
            <span>Escala {placement.scale}%</span>
            <input
              type="range"
              aria-label="Escala del cuadro"
              min={25}
              max={250}
              value={placement.scale}
              onChange={(e) => setPlacement((p) => ({ ...p, scale: Number(e.target.value) }))}
            />
          </label>
          <label className="frame-slider">
            <span>Posición X {placement.offsetX} px</span>
            <input
              type="range"
              aria-label="Posición X del cuadro"
              min={-activeFrame.w}
              max={activeFrame.w}
              value={placement.offsetX}
              onChange={(e) => setPlacement((p) => ({ ...p, offsetX: Number(e.target.value) }))}
            />
          </label>
          <label className="frame-slider">
            <span>Posición Y {placement.offsetY} px</span>
            <input
              type="range"
              aria-label="Posición Y del cuadro"
              min={-activeFrame.h}
              max={activeFrame.h}
              value={placement.offsetY}
              onChange={(e) => setPlacement((p) => ({ ...p, offsetY: Number(e.target.value) }))}
            />
          </label>
        </div>

        <div className="proc-controls">
          <label className="check-row">
            <input
              type="checkbox"
              checked={showFootGuide}
              onChange={(e) => setShowFootGuide(e.target.checked)}
            />
            Guía de pies
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={placement.alignBottom}
              onChange={(e) => setPlacement((p) => ({ ...p, alignBottom: e.target.checked }))}
            />
            Apoyar pies abajo
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={placement.chromaKey}
              onChange={(e) => setPlacement((p) => ({ ...p, chromaKey: e.target.checked }))}
            />
            Chroma-key
          </label>
          <label className="inline-field">
            <Pipette />
            <input
              type="color"
              aria-label="Color de fondo del cuadro"
              value={placement.keyColor}
              onChange={(e) => setPlacement((p) => ({ ...p, keyColor: e.target.value }))}
            />
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={placement.autoTrim}
              onChange={(e) => setPlacement((p) => ({ ...p, autoTrim: e.target.checked }))}
            />
            Recortar bordes
          </label>
          <button
            type="button"
            onClick={() =>
              setPlacement((p) => ({ ...p, scale: 100, offsetX: 0, offsetY: 0, alignBottom: true }))
            }
          >
            <RotateCcw />
            Centrar pies
          </button>
        </div>

        <div className="frame-actions">
          <button type="button" onClick={() => fileRef.current?.click()}>
            <Upload />
            Importar cuadro
          </button>
          <span className="runtime-note">
            Celda ({activeFrame.x}, {activeFrame.y}) · {activeFrame.w}×{activeFrame.h} px.
            Los demás cuadros y metadatos no se modifican.
          </span>
          <span className="grow" />
          <button
            type="button"
            disabled={!sourceImg || !cellPreviewUrl || busy}
            onClick={handlePreviewStage}
          >
            <Eye />
            Probar en escenario
          </button>
          <button
            type="button"
            className="play"
            disabled={!sourceImg || !cellPreviewUrl || busy}
            onClick={() => void handleConfirm()}
          >
            <Check />
            Confirmar cambio de cuadro
          </button>
        </div>
      </div>
    </div>
  );
}

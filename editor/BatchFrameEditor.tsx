import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Eye, ImagePlus, Upload, X } from 'lucide-react';
import {
  analyzeBatchFiles,
  patchSheetBatchFrames,
  type BatchMatchResult
} from './spriteBatchMatch';
import {
  DEFAULT_FRAME_PLACEMENT,
  renderFrameThumb,
  renderPatchedFramePreview,
  type FramePlacement
} from './spriteFramePatch';
import type { SpriteFrameDef } from './spriteFrames';
import { fileToDataUrl, loadImage } from './spriteProcessor';

interface LoadedBatchItem {
  frame: SpriteFrameDef;
  filename: string;
  image?: HTMLImageElement;
  error?: string;
}

interface BatchFrameEditorProps {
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

const EMPTY_ANALYSIS: BatchMatchResult = {
  matched: [],
  missing: [],
  duplicates: [],
  unmatched: []
};

export function BatchFrameEditor({
  file,
  cacheBust,
  busy,
  onPreviewInStage,
  onConfirmSave,
  onError
}: BatchFrameEditorProps) {
  const [frames, setFrames] = useState<SpriteFrameDef[]>([]);
  const [atlasJson, setAtlasJson] = useState<string | null>(null);
  const [sheetImg, setSheetImg] = useState<HTMLImageElement | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [analysis, setAnalysis] = useState<BatchMatchResult>(EMPTY_ANALYSIS);
  const [loadedItems, setLoadedItems] = useState<LoadedBatchItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [showFootGuide, setShowFootGuide] = useState(true);
  const [placement, setPlacement] = useState<FramePlacement>(DEFAULT_FRAME_PLACEMENT);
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
    }

    load().catch((err) => {
      if (!cancelled) onError(err instanceof Error ? err.message : 'Error al cargar cuadros.');
    });

    return () => {
      cancelled = true;
    };
  }, [file, cacheBust]);

  useEffect(() => {
    setAnalysis(EMPTY_ANALYSIS);
    setLoadedItems([]);
    setPlacement(DEFAULT_FRAME_PLACEMENT);
  }, [file]);

  const invalidItems = useMemo(
    () => loadedItems.filter((item) => Boolean(item.error) || !item.image),
    [loadedItems]
  );

  const previews = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of loadedItems) {
      if (!item.image) continue;
      try {
        map[item.frame.id] = renderPatchedFramePreview(item.image, item.frame, placement);
      } catch {
        /* Error reflected via validation */
      }
    }
    return map;
  }, [loadedItems, placement]);

  const hasSelection =
    analysis.matched.length > 0 ||
    analysis.duplicates.length > 0 ||
    analysis.unmatched.length > 0;

  const hasValidationErrors =
    analysis.duplicates.length > 0 || invalidItems.length > 0;

  const canApply =
    Boolean(sheetImg) &&
    analysis.matched.length > 0 &&
    !hasValidationErrors &&
    !loadingFiles &&
    !busy;

  function clearBatch() {
    onError('');
    setAnalysis(EMPTY_ANALYSIS);
    setLoadedItems([]);
  }

  async function handleIncomingFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0 || frames.length === 0) return;

    onError('');
    setLoadingFiles(true);
    const result = analyzeBatchFiles(incoming, frames);
    setAnalysis(result);

    const decoded: LoadedBatchItem[] = [];
    for (const entry of result.matched) {
      try {
        const dataUrl = await fileToDataUrl(entry.file);
        const image = await loadImage(dataUrl);
        decoded.push({ frame: entry.frame, filename: entry.filename, image });
      } catch {
        decoded.push({
          frame: entry.frame,
          filename: entry.filename,
          error: `No se pudo leer "${entry.filename}" como imagen válida.`
        });
      }
    }
    setLoadedItems(decoded);
    setLoadingFiles(false);
  }

  function buildBatchPatch() {
    if (!sheetImg) return null;
    const validEntries = loadedItems
      .filter((item): item is LoadedBatchItem & { image: HTMLImageElement } => Boolean(item.image))
      .map((item) => ({ frame: item.frame, image: item.image }));
    return patchSheetBatchFrames(sheetImg, validEntries, placement);
  }

  function handlePreviewStage() {
    if (!canApply) return;
    try {
      const patched = buildBatchPatch();
      if (!patched) return;
      onPreviewInStage({
        file,
        label: `${file} · Lote (${analysis.matched.length} cuadros)`,
        dataUrl: patched.dataUrl
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo generar la vista previa del lote.');
    }
  }

  async function handleConfirmBatch() {
    if (!canApply) return;
    try {
      const patched = buildBatchPatch();
      if (!patched) return;
      const saved = await onConfirmSave({
        dataUrl: patched.dataUrl,
        width: patched.width,
        height: patched.height,
        frameLabel: `lote (${analysis.matched.length} cuadros)`,
        frameRect: `${patched.width}×${patched.height}`
      });
      if (saved) {
        setAnalysis(EMPTY_ANALYSIS);
        setLoadedItems([]);
        setPlacement(DEFAULT_FRAME_PLACEMENT);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo aplicar el lote.');
    }
  }

  if (frames.length === 0) {
    return <div className="frame-editor-loading">Cargando cuadros de {file}…</div>;
  }

  return (
    <div className="batch-editor" data-testid="batch-frame-editor">
      <div className="frame-picker-head">
        <strong>Reemplazo por lote · {file} ({frames.length} cuadros)</strong>
        {atlasJson && <span className="frame-atlas-note">Metadatos intactos: {atlasJson}</span>}
        <span className="grow" />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={loadingFiles || busy}>
          <Upload />
          Importar varios cuadros
        </button>
      </div>

      <p className="runtime-note">
        Nombra cada archivo con el id o pose del cuadro (p. ej. <code>8.png</code>, <code>dash_9.png</code> o <code>minion_inspector1.png</code>). Se validan todos los archivos antes de escribir en disco.
      </p>

      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        data-testid="batch-file-input"
        accept="image/png,image/webp,image/jpeg"
        onChange={(e) => {
          if (e.target.files) void handleIncomingFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!hasSelection ? (
        <div
          className="checker batch-dropzone drop-target"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) void handleIncomingFiles(e.dataTransfer.files);
          }}
        >
          <div className="drop-empty">
            <ImagePlus />
            <span>Arrastra o selecciona varios PNG/WebP para reemplazar cuadros por nombre</span>
          </div>
        </div>
      ) : (
        <>
          <div className="batch-summary" data-testid="batch-summary">
            <span className="batch-badge is-ok">Coincidencias: {analysis.matched.length}</span>
            <span className="batch-badge is-muted">Faltantes: {analysis.missing.length}</span>
            <span className={`batch-badge ${analysis.duplicates.length > 0 ? 'is-error' : 'is-muted'}`}>
              Duplicados: {analysis.duplicates.length}
            </span>
            <span className={`batch-badge ${invalidItems.length > 0 ? 'is-error' : 'is-muted'}`}>
              Inválidos: {invalidItems.length}
            </span>
            <span className={`batch-badge ${analysis.unmatched.length > 0 ? 'is-warning' : 'is-muted'}`}>
              Sin coincidencia: {analysis.unmatched.length}
            </span>
          </div>

          {hasValidationErrors && (
            <div className="batch-alert" role="alert" data-testid="batch-validation-alert">
              <AlertTriangle />
              <span>
                El lote tiene errores de validación ({analysis.duplicates.length} duplicado(s), {invalidItems.length} inválido(s)). No se escribirá ningún cambio parcial en disco.
              </span>
            </div>
          )}

          {analysis.duplicates.length > 0 && (
            <div className="batch-list-box is-error" data-testid="batch-duplicates-list">
              <strong>Duplicados detectados ({analysis.duplicates.length})</strong>
              <ul>
                {analysis.duplicates.map((dup) => (
                  <li key={dup.frame.id}>
                    <code>{dup.frame.label}</code>: {dup.filenames.join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {invalidItems.length > 0 && (
            <div className="batch-list-box is-error" data-testid="batch-errors-list">
              <strong>Archivos inválidos ({invalidItems.length})</strong>
              <ul>
                {invalidItems.map((item) => (
                  <li key={`${item.frame.id}-${item.filename}`}>
                    <code>{item.filename}</code>: {item.error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.unmatched.length > 0 && (
            <div className="batch-list-box is-warning" data-testid="batch-unmatched-list">
              <strong>Sin coincidencia ({analysis.unmatched.length})</strong>
              <p>{analysis.unmatched.join(', ')}</p>
            </div>
          )}

          {analysis.missing.length > 0 && (
            <div className="batch-list-box" data-testid="batch-missing-list">
              <strong>Faltantes que se conservarán intactos ({analysis.missing.length})</strong>
              <p>{analysis.missing.map((f) => f.label).join(', ')}</p>
            </div>
          )}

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
            <label className="check-row">
              <input
                type="checkbox"
                checked={placement.autoTrim}
                onChange={(e) => setPlacement((p) => ({ ...p, autoTrim: e.target.checked }))}
              />
              Recortar bordes
            </label>
            <label className="inline-field">
              Escala {placement.scale}%
              <input
                type="range"
                aria-label="Escala del lote"
                min={25}
                max={200}
                value={placement.scale}
                onChange={(e) => setPlacement((p) => ({ ...p, scale: Number(e.target.value) }))}
              />
            </label>
          </div>

          {loadedItems.length > 0 && (
            <div className="batch-compare-grid" data-testid="batch-compare-grid">
              {loadedItems.map((item) => {
                const footPercent =
                  item.frame.footLineY !== undefined
                    ? ((item.frame.footLineY + 1) / item.frame.h) * 100
                    : 100;
                const isDup = analysis.duplicates.some((d) => d.frame.id === item.frame.id);
                return (
                  <div
                    key={item.frame.id}
                    className={`batch-card ${item.error || isDup ? 'has-error' : ''}`}
                    data-batch-frame={item.frame.id}
                  >
                    <div className="batch-card-head">
                      <strong>{item.frame.label}</strong>
                      <small>{item.filename}</small>
                    </div>
                    <div className="batch-pair">
                      <div className="checker batch-cell">
                        <small>ORIG</small>
                        <div className="frame-cell-overlay" style={{ aspectRatio: `${item.frame.w} / ${item.frame.h}` }}>
                          {thumbs[item.frame.id] && (
                            <img src={thumbs[item.frame.id]} alt={`Original ${item.frame.label}`} />
                          )}
                          {showFootGuide && (
                            <span
                              className="foot-guide"
                              style={{ top: `${Math.min(99, footPercent)}%` }}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </div>
                      <div className="checker batch-cell">
                        <small>NUEVO</small>
                        {previews[item.frame.id] ? (
                          <div className="frame-cell-overlay" style={{ aspectRatio: `${item.frame.w} / ${item.frame.h}` }}>
                            <img src={previews[item.frame.id]} alt={`Nuevo ${item.frame.label}`} />
                            {showFootGuide && (
                              <span
                                className="foot-guide"
                                style={{ top: `${Math.min(99, footPercent)}%` }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        ) : (
                          <span className="batch-cell-err">Error</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="frame-actions">
        <button type="button" onClick={clearBatch} disabled={!hasSelection || busy}>
          <X />
          Cancelar lote
        </button>
        <span className="grow" />
        <button type="button" disabled={!canApply} onClick={handlePreviewStage}>
          <Eye />
          Probar lote en escenario
        </button>
        <button
          type="button"
          className="play"
          disabled={!canApply}
          onClick={() => void handleConfirmBatch()}
        >
          <Check />
          Aplicar lote ({analysis.matched.length})
        </button>
      </div>
    </div>
  );
}

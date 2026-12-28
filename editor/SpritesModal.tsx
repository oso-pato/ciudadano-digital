import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  ImagePlus,
  Pipette,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  Upload,
  X
} from 'lucide-react';
import { BatchFrameEditor } from './BatchFrameEditor';
import { FrameEditor } from './FrameEditor';
import { supportsSingleFrameEdit } from './spriteFrames';
import { CATEGORY_LABELS, ROLE_LABELS, type SpriteEntry } from './spriteMeta';
import type { SpriteOverridePayload } from './spriteOverrides';
import {
  detectCornerColor,
  fileToDataUrl,
  loadImage,
  processSprite,
  type ProcessOptions
} from './spriteProcessor';

interface LiveSprite extends SpriteEntry {
  exists: boolean;
  bytes: number;
  mtimeMs: number;
  revision: string;
  hasBackup: boolean;
  hasPrevious: boolean;
}

interface ConflictState {
  file: string;
  message: string;
  exportDataUrl?: string;
  exportFilename?: string;
}

const SYNC_CHANNEL = 'cd-sprites-sync';

interface SpritesModalProps {
  onClose: () => void;
  onSpritesChanged: (file?: string) => void;
  onPreviewInStage: (payload: SpriteOverridePayload) => void;
  activeOverrideFile?: string;
}

export function SpritesModal({
  onClose,
  onSpritesChanged,
  onPreviewInStage,
  activeOverrideFile
}: SpritesModalProps) {
  const [items, setItems] = useState<LiveSprite[]>([]);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string>(activeOverrideFile ?? 'player.png');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [nanoOpen, setNanoOpen] = useState(false);
  const [editMode, setEditMode] = useState<'full' | 'frame' | 'batch'>('full');
  const [realScale, setRealScale] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [processed, setProcessed] = useState<{
    dataUrl: string;
    width: number;
    height: number;
    mime: 'image/png' | 'image/webp';
  } | null>(null);
  const [cacheBust, setCacheBust] = useState(() => Date.now());
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [externalNotice, setExternalNotice] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const [options, setOptions] = useState<ProcessOptions>({
    chromaKey: true,
    keyColor: '#ff00ff',
    tolerance: 24,
    autoTrim: true,
    resize: true,
    targetWidth: 44,
    targetHeight: 46,
    alignBottom: true,
    outputMime: 'image/png'
  });

  const active = useMemo(
    () => items.find((item) => item.file === selectedFile) ?? items[0],
    [items, selectedFile]
  );

  async function refreshCatalog() {
    const res = await fetch('/api/sprites');
    if (!res.ok) throw new Error('No se pudo cargar el catálogo de sprites.');
    const data = (await res.json()) as { items: LiveSprite[]; hasGeminiKey: boolean };
    setItems(data.items);
    setHasGeminiKey(data.hasGeminiKey);
  }

  useEffect(() => {
    refreshCatalog().catch((err) => setError(err instanceof Error ? err.message : 'Error al cargar sprites'));
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(SYNC_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ file?: string; action?: string }>) => {
      const changedFile = event.data?.file;
      if (changedFile && changedFile === selectedFile) {
        setExternalNotice(
          `Otra pestaña modificó ${changedFile}. Recarga la versión del disco o exporta tu propuesta antes de guardar.`
        );
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [selectedFile]);

  function notifyOtherTabs(file: string, action: string) {
    try {
      channelRef.current?.postMessage({ file, action });
    } catch {
      /* Ignorar si el canal no está disponible. */
    }
  }

  function downloadProposal(dataUrl: string, filename: string) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function reloadFromDiskKeepingProposal() {
    setError('');
    setExternalNotice('');
    setConflict(null);
    setCacheBust(Date.now());
    try {
      await refreshCatalog();
      setStatus('Versión del disco recargada. Tu propuesta se conserva para que puedas revisarla, exportarla o volver a guardar.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo recargar el disco.');
    }
  }

  useEffect(() => {
    if (!active) return;
    setPrompt(active.nanoPrompt);
    setSourceImg(null);
    setProcessed(null);
    setEditMode('full');
    setStatus('');
    setError('');
    setConflict(null);
    setExternalNotice('');
    setOptions((prev) => ({
      ...prev,
      targetWidth: active.width,
      targetHeight: active.height,
      resize: active.kind === 'single',
      autoTrim: active.kind === 'single',
      chromaKey: active.kind === 'single',
      outputMime: active.mime
    }));
  }, [active?.file]);

  useEffect(() => {
    if (!sourceImg) {
      setProcessed(null);
      return;
    }
    try {
      setProcessed(processSprite(sourceImg, options));
    } catch (err) {
      setProcessed(null);
      setError(err instanceof Error ? err.message : 'No se pudo procesar la imagen.');
    }
  }, [sourceImg, options]);

  async function handleIncomingFile(blob: Blob, label = 'imagen local') {
    setError('');
    try {
      const dataUrl = await fileToDataUrl(blob);
      const img = await loadImage(dataUrl);
      const corner = detectCornerColor(img);
      setSourceImg(img);
      setOptions((prev) => ({
        ...prev,
        keyColor: corner
      }));
      setStatus(`Cargada ${label} (${img.naturalWidth}×${img.naturalHeight} px).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo importar la imagen.');
    }
  }

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        void handleIncomingFile(file, 'imagen pegada');
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  async function saveFramePatch(payload: {
    dataUrl: string;
    width: number;
    height: number;
    frameLabel: string;
    frameRect: string;
  }): Promise<boolean> {
    if (!active || busy) return false;
    setBusy(true);
    setError('');
    setConflict(null);
    try {
      const res = await fetch('/api/sprites/' + active.file, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: payload.dataUrl, expectedRevision: active.revision })
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (res.status === 409 || data.code === 'REVISION_CONFLICT') {
        const baseName = active.file.replace(/\.(png|webp)$/i, '');
        const ext = active.mime === 'image/webp' ? 'webp' : 'png';
        setConflict({
          file: active.file,
          message:
            data.error ??
            `Conflicto de revisión en ${active.file}. Tu propuesta se conserva para que puedas exportarla.`,
          exportDataUrl: payload.dataUrl,
          exportFilename: `${baseName}.propuesta.${ext}`
        });
        return false;
      }
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar el cuadro');
      setCacheBust(Date.now());
      setExternalNotice('');
      await refreshCatalog();
      onSpritesChanged(active.file);
      notifyOtherTabs(active.file, 'save');
      setStatus(`Cuadro ${payload.frameLabel} (${payload.frameRect}) guardado en ${active.file}.`);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el cuadro.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveSprite() {
    if (!active || !processed || busy) return;
    setBusy(true);
    setError('');
    setConflict(null);
    try {
      const res = await fetch('/api/sprites/' + active.file, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: processed.dataUrl, expectedRevision: active.revision })
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (res.status === 409 || data.code === 'REVISION_CONFLICT') {
        const baseName = active.file.replace(/\.(png|webp)$/i, '');
        const ext = processed.mime === 'image/webp' ? 'webp' : 'png';
        setConflict({
          file: active.file,
          message:
            data.error ??
            `Conflicto de revisión en ${active.file}. Tu propuesta se conserva para que puedas exportarla.`,
          exportDataUrl: processed.dataUrl,
          exportFilename: `${baseName}.propuesta.${ext}`
        });
        return;
      }
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar');
      setCacheBust(Date.now());
      setExternalNotice('');
      setSourceImg(null);
      setProcessed(null);
      await refreshCatalog();
      onSpritesChanged(active.file);
      notifyOtherTabs(active.file, 'save');
      setStatus(`Guardado ${active.file} (${processed.width}×${processed.height} px · ${processed.mime === 'image/webp' ? 'WebP' : 'PNG'}) y recargado en el editor.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el sprite.');
    } finally {
      setBusy(false);
    }
  }

  async function undoSprite() {
    if (!active || busy) return;
    setBusy(true);
    setError('');
    setConflict(null);
    try {
      const res = await fetch(`/api/sprites/${active.file}/undo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: active.revision })
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (res.status === 409 || data.code === 'REVISION_CONFLICT') {
        setConflict({
          file: active.file,
          message: data.error ?? `Conflicto de revisión al deshacer ${active.file}.`,
          exportDataUrl: processed?.dataUrl,
          exportFilename: processed ? `${active.file.replace(/\.(png|webp)$/i, '')}.propuesta.${processed.mime === 'image/webp' ? 'webp' : 'png'}` : undefined
        });
        return;
      }
      if (!res.ok) throw new Error(data.error ?? 'No se pudo deshacer el último reemplazo');
      setCacheBust(Date.now());
      setExternalNotice('');
      await refreshCatalog();
      onSpritesChanged(active.file);
      notifyOtherTabs(active.file, 'undo');
      setStatus(`Deshecho el último reemplazo en ${active.file}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al deshacer el último reemplazo.');
    } finally {
      setBusy(false);
    }
  }

  async function restoreSprite() {
    if (!active || busy) return;
    setBusy(true);
    setError('');
    setConflict(null);
    try {
      const res = await fetch(`/api/sprites/${active.file}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: active.revision })
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (res.status === 409 || data.code === 'REVISION_CONFLICT') {
        setConflict({
          file: active.file,
          message: data.error ?? `Conflicto de revisión al restaurar ${active.file}.`,
          exportDataUrl: processed?.dataUrl,
          exportFilename: processed ? `${active.file.replace(/\.(png|webp)$/i, '')}.propuesta.${processed.mime === 'image/webp' ? 'webp' : 'png'}` : undefined
        });
        return;
      }
      if (!res.ok) throw new Error(data.error ?? 'No se pudo restaurar');
      setCacheBust(Date.now());
      setExternalNotice('');
      await refreshCatalog();
      onSpritesChanged(active.file);
      notifyOtherTabs(active.file, 'restore');
      setStatus(`Restaurado el original de ${active.file}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restaurar.');
    } finally {
      setBusy(false);
    }
  }

  async function enhanceWithApi() {
    if (!active || busy) return;
    setBusy(true);
    setError('');
    setStatus('Consultando Nano Banana / Gemini API…');
    try {
      const res = await fetch(`/api/sprites/${active.file}/enhance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = (await res.json()) as { dataUrl?: string; error?: string };
      if (!res.ok || !data.dataUrl) throw new Error(data.error ?? 'No se pudo generar la imagen.');
      const img = await loadImage(data.dataUrl);
      setSourceImg(img);
      setOptions((prev) => ({ ...prev, keyColor: detectCornerColor(img) }));
      setStatus('Propuesta recibida de Nano Banana. Ajusta el recorte y pulsa Guardar en disco.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al llamar a Nano Banana.');
      setStatus('');
    } finally {
      setBusy(false);
    }
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  const visibleItems = items.filter(
    (item) =>
      item.label.toLowerCase().includes(filter.toLowerCase()) ||
      item.file.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Gestor de Sprites">
      <div className="sprites-modal">
        <div className="modal-head">
          <Sparkles className="accent-icon" />
          <div>
            <h2>Sprites y Nano Banana</h2>
            <p>Importa sprites locales, limpia fondos con chroma-key o prepara mejoras para Nano Banana.</p>
          </div>
          <span className="grow" />
          <button onClick={onClose} title="Cerrar · Esc">
            <X />
          </button>
        </div>

        <div className="sprites-body">
          <div className="sprites-list">
            <input
              type="search"
              placeholder="Buscar sprite…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {visibleItems.map((item) => (
              <button
                key={item.file}
                className={`sprite-row ${item.file === active?.file ? 'chosen' : ''}`}
                onClick={() => setSelectedFile(item.file)}
              >
                <span className="checker thumb">
                  <img
                    src={`/assets/sprites/${item.file}?v=${cacheBust}`}
                    alt={item.label}
                  />
                </span>
                <span className="sprite-meta">
                  <strong>{item.label}</strong>
                  <small className="sprite-row-sub">
                    <span className={`role-badge is-${item.runtime.role}`}>
                      {ROLE_LABELS[item.runtime.role]}
                    </span>
                    <span>
                      {CATEGORY_LABELS[item.category]} · {item.width}×{item.height}
                      {item.hasBackup ? ' · original guardado' : ''}
                    </span>
                  </small>
                </span>
              </button>
            ))}
          </div>

          <div
            className="sprites-detail"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (active?.readOnly) return;
              const file = e.dataTransfer.files?.[0];
              if (file && file.type.startsWith('image/')) void handleIncomingFile(file, file.name);
            }}
          >
            {active && (
              <>
                <div className="detail-top">
                  <div>
                    <small>{active.file}</small>
                    <h3>{active.label}</h3>
                    <p>{active.description} Tamaño objetivo: {active.width}×{active.height} px · {Math.max(1, Math.round(active.bytes / 1024))} KB.</p>
                  </div>
                  <div className="detail-btns">
                    <a className="btn-link" href={`/assets/sprites/${active.file}`} download={active.file.split('/').pop() ?? active.file}>
                      <Download />
                      Descargar
                    </a>
                    <button className={nanoOpen ? 'on' : ''} onClick={() => setNanoOpen((v) => !v)}>
                      <Sparkles />
                      Nano Banana
                    </button>
                  </div>
                </div>

                <div className={`runtime-info is-${active.runtime.role}`} data-testid="sprite-runtime-info">
                  <div className="runtime-head">
                    <span className={`role-badge is-${active.runtime.role}`}>
                      {active.runtime.role === 'active'
                        ? 'ACTIVO EN EL JUEGO'
                        : active.runtime.role === 'fallback'
                          ? 'PNG DE RESPALDO'
                          : 'PROP DE ESCENARIO'}
                    </span>
                    <span className="grow" />
                    {active.runtime.role === 'fallback' && (
                      <button
                        type="button"
                        className="shortcut-btn"
                        onClick={() => setSelectedFile(active.runtime.activeFile)}
                      >
                        Ir a la hoja activa: {active.runtime.activeFile}
                        <ArrowRight />
                      </button>
                    )}
                  </div>
                  <dl className="runtime-dl">
                    <div>
                      <dt>Archivo activo</dt>
                      <dd>{active.runtime.activeFile}</dd>
                    </div>
                    <div>
                      <dt>Clave Phaser</dt>
                      <dd>{active.runtime.textureKey}</dd>
                    </div>
                    {active.runtime.activeAtlas && (
                      <div>
                        <dt>Atlas / hoja</dt>
                        <dd>{active.runtime.activeAtlas}</dd>
                      </div>
                    )}
                    <div className="wide-row">
                      <dt>Cuadros / poses</dt>
                      <dd>{active.runtime.activeFrames}</dd>
                    </div>
                  </dl>
                  {active.runtime.note && <p className="runtime-note">{active.runtime.note}</p>}
                  {active.revision && (
                    <p className="runtime-note">Revisión en disco: <code>{active.revision.slice(0, 12)}</code></p>
                  )}
                </div>

                {externalNotice && !conflict && (
                  <div className="sprite-conflict is-warning" role="status" data-testid="sprite-external-notice">
                    <AlertTriangle />
                    <span>{externalNotice}</span>
                    <button type="button" onClick={() => void reloadFromDiskKeepingProposal()}>
                      <RefreshCw />
                      Recargar versión del disco
                    </button>
                  </div>
                )}

                {conflict && conflict.file === active.file && (
                  <div className="sprite-conflict" role="alert" data-testid="sprite-conflict-banner">
                    <AlertTriangle />
                    <span>{conflict.message}</span>
                    <div className="conflict-actions">
                      {conflict.exportDataUrl && conflict.exportFilename && (
                        <button
                          type="button"
                          onClick={() => downloadProposal(conflict.exportDataUrl!, conflict.exportFilename!)}
                        >
                          <Download />
                          Exportar propuesta
                        </button>
                      )}
                      <button type="button" onClick={() => void reloadFromDiskKeepingProposal()}>
                        <RefreshCw />
                        Recargar versión del disco
                      </button>
                    </div>
                  </div>
                )}

                {nanoOpen && (
                  <div className="nano-box">
                    <div className="nano-head">
                      <strong>Prompt para Nano Banana</strong>
                      <span className="grow" />
                      <button onClick={() => void copyPrompt()}>
                        {copied ? <Check /> : <Copy />}
                        {copied ? 'Copiado' : 'Copiar prompt'}
                      </button>
                      <a
                        className="btn-link"
                        href="https://aistudio.google.com/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink />
                        Abrir AI Studio
                      </a>
                      <button
                        className="play"
                        disabled={!hasGeminiKey || busy}
                        title={
                          hasGeminiKey
                            ? 'Llamar a la API de Gemini / Nano Banana con tu GEMINI_API_KEY'
                            : 'Configura GEMINI_API_KEY en tu entorno para generar directo desde aquí'
                        }
                        onClick={() => void enhanceWithApi()}
                      >
                        <Sparkles />
                        {hasGeminiKey ? 'Generar con API' : 'Sin API Key'}
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                    <small>
                      {hasGeminiKey
                        ? 'API local activa: puedes generar directo o importar/pegar (Ctrl+V) el resultado.'
                        : 'Descarga la imagen base, mejórala en Nano Banana / AI Studio con este prompt y pégala aquí (Ctrl+V) o impórtala desde local.'}
                    </small>
                  </div>
                )}

                {supportsSingleFrameEdit(active.file, active.mime, active.kind, active.readOnly) && (
                  <div className="edit-mode-bar" role="tablist" aria-label="Modo de edición">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editMode === 'full'}
                      className={editMode === 'full' ? 'on' : ''}
                      onClick={() => setEditMode('full')}
                    >
                      Hoja completa
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editMode === 'frame'}
                      className={editMode === 'frame' ? 'on' : ''}
                      onClick={() => setEditMode('frame')}
                    >
                      Un solo cuadro
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={editMode === 'batch'}
                      className={editMode === 'batch' ? 'on' : ''}
                      onClick={() => setEditMode('batch')}
                    >
                      Lote por nombre
                    </button>
                  </div>
                )}

                {editMode === 'batch' &&
                supportsSingleFrameEdit(active.file, active.mime, active.kind, active.readOnly) ? (
                  <>
                    <BatchFrameEditor
                      file={active.file}
                      cacheBust={cacheBust}
                      busy={busy}
                      onPreviewInStage={onPreviewInStage}
                      onConfirmSave={saveFramePatch}
                      onError={(msg) => setError(msg)}
                    />
                    {(status || error) && (
                      <div className={`sprite-feedback ${error ? 'is-error' : 'is-ok'}`}>
                        {error || status}
                      </div>
                    )}
                    <div className="modal-actions">
                      <span className="grow" />
                      <button
                        disabled={Boolean(active.readOnly) || !active.hasPrevious || busy}
                        onClick={() => void undoSprite()}
                      >
                        <Undo2 />
                        Deshacer último reemplazo
                      </button>
                      <button
                        disabled={Boolean(active.readOnly) || !active.hasBackup || busy}
                        onClick={() => void restoreSprite()}
                      >
                        <RotateCcw />
                        Restaurar original
                      </button>
                    </div>
                  </>
                ) : editMode === 'frame' &&
                supportsSingleFrameEdit(active.file, active.mime, active.kind, active.readOnly) ? (
                  <>
                    <FrameEditor
                      file={active.file}
                      cacheBust={cacheBust}
                      busy={busy}
                      onPreviewInStage={onPreviewInStage}
                      onConfirmSave={saveFramePatch}
                      onError={(msg) => setError(msg)}
                    />
                    {(status || error) && (
                      <div className={`sprite-feedback ${error ? 'is-error' : 'is-ok'}`}>
                        {error || status}
                      </div>
                    )}
                    <div className="modal-actions">
                      <span className="grow" />
                      <button
                        disabled={Boolean(active.readOnly) || !active.hasPrevious || busy}
                        onClick={() => void undoSprite()}
                      >
                        <Undo2 />
                        Deshacer último reemplazo
                      </button>
                      <button
                        disabled={Boolean(active.readOnly) || !active.hasBackup || busy}
                        onClick={() => void restoreSprite()}
                      >
                        <RotateCcw />
                        Restaurar original
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                <div className="compare-grid">
                  <div className="compare-card">
                    <small>
                      {active.runtime.role === 'fallback'
                        ? 'PNG DE RESPALDO (NO ACTIVO EN EL JUEGO)'
                        : 'ACTUAL EN EL JUEGO'}
                    </small>
                    <div className="checker preview-box">
                      <img
                        src={`/assets/sprites/${active.file}?v=${cacheBust}`}
                        alt="Actual"
                        style={
                          realScale
                            ? { width: active.width, height: active.height, maxWidth: 'none', maxHeight: 'none' }
                            : undefined
                        }
                      />
                    </div>
                  </div>
                  <div className="compare-card">
                    <small>
                      {processed
                        ? `NUEVO (${processed.width}×${processed.height} px · ${processed.mime === 'image/webp' ? 'WEBP' : 'PNG'})`
                        : `IMPORTA O PEGA UNA IMAGEN (CTRL+V) · SE GUARDARÁ COMO ${active.mime === 'image/webp' ? 'WEBP' : 'PNG'}`}
                    </small>
                    <div
                      className={`checker preview-box${active.readOnly ? '' : ' drop-target'}`}
                      onClick={() => { if (!active.readOnly) fileRef.current?.click(); }}
                    >
                      {processed ? (
                        <img
                          src={processed.dataUrl}
                          alt="Nuevo"
                          style={
                            realScale
                              ? { width: processed.width, height: processed.height, maxWidth: 'none', maxHeight: 'none' }
                              : undefined
                          }
                        />
                      ) : (
                        <div className="drop-empty">
                          <ImagePlus />
                          <span>
                            {active.readOnly
                              ? 'Recurso fuente de solo lectura en S1 (solo descarga).'
                              : 'Arrastra PNG/WebP, haz clic o pega (Ctrl+V)'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  accept="image/png,image/webp,image/jpeg"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleIncomingFile(file, file.name);
                    e.target.value = '';
                  }}
                />

                <div className="proc-controls">
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={options.chromaKey}
                      onChange={(e) => setOptions((o) => ({ ...o, chromaKey: e.target.checked }))}
                    />
                    Quitar fondo (chroma-key)
                  </label>
                  <label className="inline-field">
                    <Pipette />
                    <input
                      type="color"
                      aria-label="Color de fondo"
                      value={options.keyColor}
                      onChange={(e) => setOptions((o) => ({ ...o, keyColor: e.target.value }))}
                    />
                  </label>
                  <label className="inline-field">
                    Tol. {options.tolerance}
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={options.tolerance}
                      onChange={(e) => setOptions((o) => ({ ...o, tolerance: Number(e.target.value) }))}
                    />
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={options.autoTrim}
                      onChange={(e) => setOptions((o) => ({ ...o, autoTrim: e.target.checked }))}
                    />
                    Recortar bordes
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={options.resize}
                      onChange={(e) => setOptions((o) => ({ ...o, resize: e.target.checked }))}
                    />
                    Ajustar a {active.width}×{active.height} (pixel-art)
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={realScale}
                      onChange={(e) => setRealScale(e.target.checked)}
                    />
                    Escala real 1:1
                  </label>
                </div>

                {(status || error) && (
                  <div className={`sprite-feedback ${error ? 'is-error' : 'is-ok'}`}>
                    {error || status}
                  </div>
                )}

                <div className="modal-actions">
                  <button disabled={Boolean(active.readOnly)} onClick={() => fileRef.current?.click()}>
                    <Upload />
                    Importar desde local
                  </button>
                  {active.readOnly && (
                    <span className="runtime-note">Vista de referencia del recurso fuente (solo descarga en S1).</span>
                  )}
                  <span className="grow" />
                  <button
                    disabled={Boolean(active.readOnly) || !processed || busy}
                    onClick={() => {
                      if (!processed) return;
                      onPreviewInStage({
                        file: active.file,
                        label: active.file,
                        dataUrl: processed.dataUrl
                      });
                    }}
                  >
                    <Eye />
                    Probar en escenario
                  </button>
                  <button
                    disabled={Boolean(active.readOnly) || !active.hasPrevious || busy}
                    onClick={() => void undoSprite()}
                  >
                    <Undo2 />
                    Deshacer último reemplazo
                  </button>
                  <button
                    disabled={Boolean(active.readOnly) || !active.hasBackup || busy}
                    onClick={() => void restoreSprite()}
                  >
                    <RotateCcw />
                    Restaurar original
                  </button>
                  <button
                    className="play"
                    disabled={Boolean(active.readOnly) || !processed || busy}
                    onClick={() => void saveSprite()}
                  >
                    <Save />
                    Guardar en disco
                  </button>
                </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

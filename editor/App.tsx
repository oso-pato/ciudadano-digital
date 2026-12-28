import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Blocks, Check, Copy, Download, Layers, Play, Redo2, Save, Search, SlidersHorizontal, Sparkles, Undo2, Upload, X } from 'lucide-react';
import { LEVELS } from '../src/data/levels';
import { mapSchema, mapIds, type MapId } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { Icon } from './Art';
import { ExtendDialog } from './ExtendDialog';
import { GenerateDialog } from './GenerateDialog';
import { ActorsPanel } from './ActorsPanel';
import { RulesPanel } from './RulesPanel';
import { PresentationPanel } from './PresentationPanel';
import { Inspector } from './Inspector';
import { LibraryDialog, type LibraryMode } from './LibraryDialog';
import { createMap, renameMap } from './library';
import { SpritesModal } from './SpritesModal';
import type { SpriteOverridePayload, SpriteOverrides } from './spriteOverrides';
import { Stage } from './Stage';
import { DEFAULT_EXTEND_PX, arenaCutX, extendMap, parseExtendPx, restoreSavedExtent } from './extend';
import { DEFAULT_DIFFICULTY, DEFAULT_SEED, generateMap, parseGenerateParams, type GenerateParams } from './generate';
import { DEFAULT_STRETCH_DIFFICULTY, DEFAULT_STRETCH_SEED, generateStretch } from './generateStretch';
import { change, dirty, insert, library, loadCatalog, mapWidth, move, openMap, pieces, replace, save, step, title, top, update, useEditor, validate, type Piece } from './model';
import './style.css';

function duplicate(p: Piece) { insert(p, p.item.x + 32, top(p.item) - 16); }

function App() {
  const state = useEditor();
  const { map, id, template, title: mapTitle, catalog, busy, selected, undo, redo, error, saved } = state;
  const picker = useRef<HTMLInputElement>(null);
  const [tool, setTool] = useState<Piece>();
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState('');
  const [spritesOpen, setSpritesOpen] = useState(false);
  const [spriteVersion, setSpriteVersion] = useState(0);
  const [spriteOverride, setSpriteOverride] = useState<SpriteOverridePayload>();
  const [overrideRevision, setOverrideRevision] = useState(0);
  const [extendOpen, setExtendOpen] = useState(false);
  const [extendPx, setExtendPx] = useState(DEFAULT_EXTEND_PX);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateParams, setGenerateParams] = useState<GenerateParams>({
    length: DEFAULT_WORLD_WIDTH, difficulty: DEFAULT_DIFFICULTY, seed: DEFAULT_SEED
  });
  const [stretch, setStretch] = useState<typeof map>();
  const [stretchDifficulty, setStretchDifficulty] = useState(DEFAULT_STRETCH_DIFFICULTY);
  const [stretchSeed, setStretchSeed] = useState(DEFAULT_STRETCH_SEED);
  const [libraryMode, setLibraryMode] = useState<LibraryMode>();
  const [libraryId, setLibraryId] = useState('copia_folio');
  const [libraryTitle, setLibraryTitle] = useState('Copia del folio');
  const [libraryTemplate, setLibraryTemplate] = useState<MapId>('derechos_reales');
  const active = map && pieces(map).find(p => p.key === selected);
  const unsaved = dirty(state);
  const cutX = map ? arenaCutX(template, map) : 0;
  const shown = stretch ?? map;
  const previewPx = extendOpen && map && !stretch && typeof parseExtendPx(extendPx, map) === 'number' ? extendPx : 0;
  const stretchPx = stretch && map && typeof parseExtendPx(extendPx, map) === 'number' ? extendPx : 0;
  const activeOverrides: SpriteOverrides | undefined = spriteOverride
    ? { [spriteOverride.file]: spriteOverride.dataUrl }
    : undefined;
  const play = (draft = shown) => {
    if (draft && validate(draft)) {
      setPreview(JSON.stringify({
        id,
        template,
        title: mapTitle,
        map: draft,
        spriteVersion,
        spriteOverrides: activeOverrides
      }));
    }
  };
  function clearSpriteOverride() {
    setSpriteOverride(undefined);
    setOverrideRevision((v) => v + 1);
  }
  function previewSpriteInStage(payload: SpriteOverridePayload) {
    setSpriteOverride(payload);
    setOverrideRevision((v) => v + 1);
    setSpritesOpen(false);
  }
  function closeExtend() { setStretch(undefined); setExtendOpen(false); }
  function previewStretch(seed = stretchSeed) {
    if (!map) return;
    const extra = parseExtendPx(extendPx, map);
    if (typeof extra !== 'number') { update({ error: extra }); return; }
    try {
      setStretch(generateStretch(template, map, { extraPx: extra, difficulty: stretchDifficulty, seed }));
      setStretchSeed(seed);
    } catch (err) {
      update({ error: err instanceof Error ? err.message : 'No se pudo generar el tramo.' });
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (preview) { setPreview(''); return; }
        if (extendOpen) { closeExtend(); return; }
        if (generateOpen) { setGenerateOpen(false); return; }
        if (libraryMode) { setLibraryMode(undefined); return; }
        setPreview(''); setTool(undefined); update({ selected: '' }); return;
      }
      if (preview || busy || !map || extendOpen || generateOpen || libraryMode) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 's') {
        e.preventDefault();
        if (e.target instanceof HTMLInputElement) e.target.blur();
        void save(); return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (mod && k === 'z') { e.preventDefault(); step(!e.shiftKey); }
      if (mod && k === 'd' && active) { e.preventDefault(); duplicate(active); }
      if (k === 'delete' && active && active.group !== 'spawn') change(replace(map, active), '');
      if (k === 'f5') { e.preventDefault(); play(); }
      if (active && k.startsWith('arrow')) {
        e.preventDefault();
        const d = e.shiftKey ? 16 : 1;
        const item = active.item;
        change(replace(map, active, move(item, item.x + (k === 'arrowright' ? d : k === 'arrowleft' ? -d : 0),
          top(item) + (k === 'arrowdown' ? d : k === 'arrowup' ? -d : 0), mapWidth(map))));
      }
    }
    function warn(e: BeforeUnloadEvent) { if (unsaved) { e.preventDefault(); e.returnValue = true; } }
    function exit(e: MessageEvent) { if (e.origin === location.origin && e.data === 'exit-preview') setPreview(''); }
    window.addEventListener('keydown', key);
    window.addEventListener('beforeunload', warn);
    window.addEventListener('message', exit);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('message', exit);
    };
  });
  async function loadFile(file: File) {
    const previous = useEditor.getState().map;
    try {
      if (file.size > 1000000) throw Error();
      const data = mapSchema.parse(JSON.parse(await file.text()));
      if (!validate(data)) return;
      if (previous === useEditor.getState().map &&
          confirm('¿Reemplazar el borrador de ' + (mapTitle === template ? LEVELS[template].title : mapTitle) + '? Puedes deshacer antes de guardar.')) {
        change(data, '');
      }
    } catch { update({ error: 'Selecciona un mapa JSON válido del editor de hasta 1 MB.' }); }
  }
  function download() {
    const a = document.createElement('a');
    a.download = id + '.json';
    a.href = URL.createObjectURL(new Blob([JSON.stringify(map, null, 2) + '\n'], { type: 'application/json' }));
    a.click(); URL.revokeObjectURL(a.href);
  }
  function applyExtend(extraPx: number) {
    if (!map) return;
    const parsed = parseExtendPx(extraPx, map);
    if (typeof parsed !== 'number') { update({ error: parsed }); return; }
    change(extendMap(map, parsed, cutX), '');
    closeExtend();
  }
  async function applyLibrary() {
    if (!libraryMode) return;
    try {
      if (libraryMode === 'rename') {
        const entry = await renameMap(id, libraryTitle);
        update({ title: entry.title });
        await loadCatalog();
      } else {
        if (dirty(useEditor.getState()) && !confirm('Hay cambios sin guardar. ¿Crear la copia desde el archivo en disco?')) return;
        const entry = await createMap({
          id: libraryId, title: libraryTitle, template: libraryMode === 'create' ? libraryTemplate : template,
          sourceId: libraryMode === 'duplicate' ? id : libraryTemplate
        });
        setLibraryMode(undefined);
        await openMap(entry.id);
        return;
      }
      setLibraryMode(undefined);
    } catch (err) {
      update({ error: err instanceof Error ? err.message : 'No se pudo actualizar el catálogo.' });
    }
  }
  function applyGenerate(params: GenerateParams) {
    if (!map) return;
    const parsed = parseGenerateParams(params);
    if (typeof parsed === 'string') { update({ error: parsed }); return; }
    try {
      change(generateMap(template, map, parsed), '');
      setGenerateOpen(false);
    } catch (err) {
      update({ error: err instanceof Error ? err.message : 'No se pudo generar el recorrido.' });
    }
  }
  return <>
    <header>
      <span className="brand"><Layers/>Ciudadano Digital</span>
      <select aria-label="Nivel" value={id} disabled={busy} onChange={e => { setTool(undefined); void openMap(e.target.value); }}>
        {mapIds.map(key => <option key={key} value={key}>{LEVELS[key].title}</option>)}
        {catalog.filter(item => !item.builtin).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      <button title="Nuevo mapa" disabled={busy} onClick={() => {
        setLibraryMode('create'); setLibraryId('copia_folio'); setLibraryTitle('Copia del folio'); setLibraryTemplate(template);
      }}>Nuevo</button>
      <button title="Duplicar mapa" disabled={busy || !map} onClick={() => {
        setLibraryMode('duplicate'); setLibraryId(id + '_copia'); setLibraryTitle((mapTitle === template ? LEVELS[template].title : mapTitle) + ' (copia)');
        setLibraryTemplate(template);
      }}><Copy/>Duplicar</button>
      <button title="Nombrar mapa" disabled={busy || !map || template === id} onClick={() => {
        setLibraryMode('rename'); setLibraryTitle(mapTitle);
      }}>Nombrar</button>
      <span className="grow"/>
      <button title="Deshacer · Ctrl Z" disabled={!undo.length} onClick={() => step(true)}><Undo2/></button>
      <button title="Rehacer · Ctrl Mayús Z" disabled={!redo.length} onClick={() => step(false)}><Redo2/></button>
      <i/>
      <input type="file" ref={picker} hidden accept=".json" onChange={e => {
        const file = e.target.files?.[0];
        if (file) void loadFile(file);
        e.target.value = '';
      }}/>
      <button title="Importar JSON" disabled={!map || busy} onClick={() => picker.current?.click()}><Upload/></button>
      <button title="Exportar JSON"  disabled={!map} onClick={download}><Download/></button>
      <button title="Sprites y Nano Banana" onClick={() => setSpritesOpen(true)}><Sparkles/>Sprites</button>
      <button className="save" disabled={busy || !unsaved} onClick={() => void save()}><Save/>Guardar</button>
      <button className="play" disabled={busy || !map} onClick={() => play()}><Play fill="currentColor"/>Probar</button>
    </header>
    <div className="workspace">
      <aside>
        <h3><Blocks/>Objetos</h3>
        <label className="search"><Search/><input type="search" placeholder="Buscar objeto" value={query} onChange={e => setQuery(e.target.value)}/></label>
        {['Terreno', 'Obstáculos', 'Funcionarios', 'Coleccionables'].map((label, i) => {
          const list = library.slice([0, 4, 9, 13][i], [4, 9, 13, 15][i]).filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
          return list.length > 0 && <section key={label}><small>{label}</small><div className="tiles">
            {list.map(p => <button key={p.name} draggable className={tool === p ? 'chosen' : ''}
              onDragStart={e => { e.dataTransfer.setData('text/plain', p.name); setTool(p); }}
              onDragEnd={() => setTool(undefined)} onClick={() => setTool(tool === p ? undefined : p)}>
              <Icon piece={p}/>{p.name}
            </button>)}
          </div></section>;
        })}
      </aside>
      {map ? <Stage key={id} tool={tool} clear={() => setTool(undefined)} spriteVersion={spriteVersion}
        spriteOverrides={activeOverrides} overrideRevision={overrideRevision}
        extendPreview={previewPx} stretchPx={stretchPx} map={shown} locked={Boolean(stretch)}/> : <main/>}
      <aside className="right"><h3><SlidersHorizontal/>Propiedades</h3>
        <Inspector piece={active} onDuplicate={duplicate}
          onExtend={() => {
            setExtendPx(DEFAULT_EXTEND_PX); setStretch(undefined);
            setStretchDifficulty(DEFAULT_STRETCH_DIFFICULTY); setStretchSeed(DEFAULT_STRETCH_SEED);
            setExtendOpen(true);
          }}
          onGenerate={() => {
            setGenerateParams({ length: mapWidth(map), difficulty: DEFAULT_DIFFICULTY, seed: DEFAULT_SEED });
            setGenerateOpen(true);
          }}/>
        <ActorsPanel/>
        <RulesPanel/>
        <PresentationPanel/>
        {map && saved && mapWidth(map) > mapWidth(saved) && !active &&
          <div className="actions"><button onClick={() => change(restoreSavedExtent(map, saved, arenaCutX(template, saved)), '')}>
            Restaurar extensión original
          </button></div>}
      </aside>
    </div>
    <footer>
      <span className={unsaved ? 'pending' : 'ok'}>{busy ? 'Procesando…' : unsaved ? '● Sin guardar' : map ? <><Check/>Guardado en disco</> : 'Sin conexión'}</span>
      <span>{id}.json</span><span className="grow"/>
      {tool ? title(tool) + ' · Haz clic en el mapa para colocar' : 'Alt + arrastrar para desplazar　·　Rueda para acercar'}
    </footer>
    {spriteOverride && !spritesOpen && !preview && (
      <div className="sprite-preview-banner" data-testid="sprite-preview-banner" role="status">
        <span>
          <strong>Vista previa temporal:</strong> {spriteOverride.label} (sin guardar en disco)
        </span>
        <button type="button" onClick={() => setSpritesOpen(true)}>Editar sprites</button>
        <button type="button" className="play" onClick={() => play()}>Probar jugable</button>
        <button type="button" onClick={clearSpriteOverride}><X/>Cancelar vista previa</button>
      </div>
    )}
    {error && <div role="alert">{error}<button onClick={() => update({ error: '' })}><X/></button></div>}
    {spritesOpen && <SpritesModal
      activeOverrideFile={spriteOverride?.file}
      onClose={() => setSpritesOpen(false)}
      onPreviewInStage={previewSpriteInStage}
      onSpritesChanged={(changedFile) => {
        if (!changedFile || spriteOverride?.file === changedFile) {
          setSpriteOverride(undefined);
          setOverrideRevision((v) => v + 1);
        }
        setSpriteVersion((v) => v + 1);
      }}
    />}
    {extendOpen && map && <ExtendDialog map={map} length={extendPx} cutX={cutX}
      difficulty={stretchDifficulty} seed={stretchSeed} generated={Boolean(stretch)}
      onLength={value => { setStretch(undefined); setExtendPx(value); }}
      onDifficulty={value => { setStretch(undefined); setStretchDifficulty(value); }}
      onSeed={value => { setStretch(undefined); setStretchSeed(value); }}
      onCancel={closeExtend} onApply={applyExtend}
      onGenerate={() => previewStretch()}
      onRegenerate={() => previewStretch(Math.min(stretchSeed + 1, 999999))}
      onTest={() => play(stretch)}
      onAccept={() => { if (stretch) { change(stretch, ''); closeExtend(); } }}/>}
    {generateOpen && map && <GenerateDialog params={generateParams} onParams={setGenerateParams}
      onCancel={() => setGenerateOpen(false)} onApply={applyGenerate}/>}
    {libraryMode && <LibraryDialog mode={libraryMode} catalog={catalog} sourceId={id} sourceTemplate={template}
      id={libraryId} title={libraryTitle} template={libraryTemplate}
      onId={setLibraryId} onTitle={setLibraryTitle} onTemplate={setLibraryTemplate}
      onCancel={() => setLibraryMode(undefined)}
      onApply={() => { void applyLibrary(); }}/>}
    {preview && <div className="preview"><button onClick={() => setPreview('')}><X/>Volver al editor · Esc</button>
      <iframe title="Vista jugable" name={preview} src="/editor.html?play"/></div>}
  </>;
}

void loadCatalog().then(() => openMap('derechos_reales'));
createRoot(document.querySelector('#root')!).render(<App/>);

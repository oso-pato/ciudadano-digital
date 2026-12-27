import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Blocks, Check, Copy, Download, Layers, MousePointer2, Play, Redo2, Save, Search, SlidersHorizontal, Sparkles, Trash2, Undo2, Upload, X } from 'lucide-react';
import { LEVELS } from '../src/data/levels';
import { mapSchema, mapIds, type MapId } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH, MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { Icon } from './Art';
import { SpritesModal } from './SpritesModal';
import { Stage } from './Stage';
import { change, dirty, insert, library, mapWidth, move, openMap, pieces, replace, save, step, title, top, update, useEditor, validate, type Piece } from './model';
import './style.css';

const fields: Record<string,string> = {
  x:'X',y:'Y',floorY:'Y del suelo',width:'Ancho',height:'Alto',label:'Etiqueta',hudLabel:'Título HUD',
  patrolMinX:'Patrulla · inicio',patrolMaxX:'Patrulla · fin',bonusMs:'Premio (ms)',labelOffsetY:'Texto Y',
  labelOffsetX:'Texto X',temporary:'Temporal',golden:'Dorado',periodMs:'Ciclo (ms)',telegraphMs:'Aviso (ms)',
  slamMs:'Golpe (ms)',offsetMs:'Desfase (ms)',plateWidth:'Ancho',travel:'Recorrido',damage:'Daño',
  launchVelocityY:'Impulso Y',cooldownMs:'Pausa (ms)',greenMs:'Verde (ms)',yellowMs:'Ámbar (ms)',
  redMs:'Rojo (ms)',violationCooldownMs:'Multa (ms)',speed:'Velocidad',tint:'Tinte'
};
function duplicate(p:Piece) { insert(p,p.item.x+32,top(p.item)-16); }

function Inspector({piece}:{piece?:Piece}) {
  const {map,id,saved} = useEditor();
  if (!map) return null;
  if (!piece) {
    const width = mapWidth(map);
    const original = mapWidth(saved);
    const setWidth = (value: number) => {
      if (!Number.isInteger(value) || value < MIN_WORLD_WIDTH || value > MAX_WORLD_WIDTH) {
        update({error:`El ancho debe ser un entero entre ${MIN_WORLD_WIDTH} y ${MAX_WORLD_WIDTH} px.`});
        return;
      }
      change({...map, worldWidth:value});
    };
    return <div className="summary">
    <small>ESCENARIO 0{LEVELS[id].order}</small>
    <h2>{LEVELS[id].title.split(': ')[1]}</h2>
    <p>{LEVELS[id].description}</p>
    <dl>{[['Plataformas',map.platforms.length],['Funcionarios',map.minions.length],
      ['Obstáculos',map.hazards.length+(map.stampPresses?.length??0)+(map.trafficLights?.length??0)],
      ['Coleccionables',map.tokens.length]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <label className="wide">Ancho del mapa (px)
      <input aria-label="Ancho del mapa (px)" type="number" min={MIN_WORLD_WIDTH} max={MAX_WORLD_WIDTH}
        defaultValue={width} key={width}
        onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur();}}
        onBlur={e=>{
          const next = e.currentTarget.valueAsNumber;
          if (next !== width) setWidth(next);
        }}/>
    </label>
    <p>Rango {MIN_WORLD_WIDTH}–{MAX_WORLD_WIDTH} px. El valor inicial es {DEFAULT_WORLD_WIDTH} px.</p>
    <div className="actions">
      <button disabled={width===original} onClick={()=>setWidth(original)}>Restaurar ancho original</button>
    </div>
    <div className="hint"><MousePointer2/><p>Selecciona un objeto del mapa para editar sus propiedades.</p></div>
  </div>;
  }
  const {item} = piece;
  return <div className="summary">
    <div className="identity"><Icon piece={piece}/><strong>{title(piece)}</strong></div>
    <div className="fields">{Object.entries(item).map(([k,v])=>{
      if (!fields[k]) return null;
      const edit = (value: number|string|boolean)=>{
        const next = k==='x' ? move(item,Number(value),top(item),mapWidth(map)) : {...item,[k]:value};
        change(replace(map,piece,next));
      };
      return <label key={k} className={typeof v==='string'?'wide':''}>{fields[k]}
        {typeof v === 'boolean' ? <input type="checkbox" checked={v} onChange={e=>edit(e.target.checked)}/> :
          <input key={String(v)} type={typeof v==='number'?'number':'text'} defaultValue={v}
            onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur();}}
            onBlur={e=>{
              const input = e.currentTarget;
              if (typeof v==='number' && !Number.isInteger(input.valueAsNumber)) input.value=String(v);
              else if (input.value!==String(v)) edit(typeof v==='number'?input.valueAsNumber:input.value);
            }}/>}
      </label>;
    })}</div>
    {'patrolMinX' in item && <p>Arrastra los dos puntos verdes para cambiar el recorrido.</p>}
    {piece.group!=='spawn' && <div className="actions">
      <button onClick={()=>duplicate(piece)}><Copy/>Duplicar</button>
      <button className="danger" title="Eliminar" onClick={()=>change(replace(map,piece),'')}><Trash2/></button>
    </div>}
  </div>;
}

function App() {
  const state = useEditor();
  const {map,id,busy,selected,undo,redo,error} = state;
  const picker = useRef<HTMLInputElement>(null);
  const [tool,setTool] = useState<Piece>();
  const [query,setQuery] = useState('');
  const [preview,setPreview] = useState('');
  const [spritesOpen,setSpritesOpen] = useState(false);
  const [spriteVersion,setSpriteVersion] = useState(0);
  const active = map && pieces(map).find(p=>p.key===selected);
  const unsaved = dirty(state);
  const play = ()=>{ if (map && validate(map)) setPreview(JSON.stringify({id,map})); };
  useEffect(()=>{
    function key(e: KeyboardEvent) {
      if (e.key==='Escape') {setPreview('');setTool(undefined);update({selected:''});return;}
      if (preview || busy || !map) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k==='s') {
        e.preventDefault();
        if (e.target instanceof HTMLInputElement) e.target.blur();
        void save(); return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (mod && k==='z') {e.preventDefault();step(!e.shiftKey);}
      if (mod && k==='d' && active) {e.preventDefault();duplicate(active);}
      if (k==='delete' && active && active.group!=='spawn') change(replace(map,active),'');
      if (k==='f5') {e.preventDefault();play();}
      if (active && k.startsWith('arrow')) {
        e.preventDefault();
        const d=e.shiftKey?16:1;
        const item=active.item;
        change(replace(map,active,move(item,item.x+(k==='arrowright'?d:k==='arrowleft'?-d:0),
          top(item)+(k==='arrowdown'?d:k==='arrowup'?-d:0),mapWidth(map))));
      }
    }
    function warn(e: BeforeUnloadEvent) { if (unsaved) {e.preventDefault(); e.returnValue=true;} }
    function exit(e: MessageEvent) { if(e.origin===location.origin && e.data==='exit-preview')setPreview(''); }
    window.addEventListener('keydown',key);
    window.addEventListener('beforeunload',warn);
    window.addEventListener('message',exit);
    return ()=>{
      window.removeEventListener('keydown',key);
      window.removeEventListener('beforeunload',warn);
      window.removeEventListener('message',exit);
    };
  });
  async function loadFile(file: File) {
    const previous = useEditor.getState().map;
    try {
      if (file.size > 1000000) throw Error();
      const data = mapSchema.parse(JSON.parse(await file.text()));
      if (previous === useEditor.getState().map &&
          confirm('¿Reemplazar el borrador de '+LEVELS[id].title+'? Puedes deshacer antes de guardar.')) {
        change(data,'');
      }
    } catch { update({error:'Selecciona un mapa JSON válido del editor de hasta 1 MB.'}); }
  }
  function download() {
    const a=document.createElement('a');
    a.download=id+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(map,null,2)+'\n'],{type:'application/json'}));
    a.click(); URL.revokeObjectURL(a.href);
  }
  return <>
    <header>
      <span className="brand"><Layers/>Ciudadano Digital</span>
      <select aria-label="Nivel" value={id} disabled={busy} onChange={e=>{setTool(undefined);void openMap(e.target.value as MapId);}}>
        {mapIds.map(key=><option key={key} value={key}>{LEVELS[key].title}</option>)}
      </select>
      <span className="grow"/>
      <button title="Deshacer · Ctrl Z" disabled={!undo.length} onClick={()=>step(true)}><Undo2/></button>
      <button title="Rehacer · Ctrl Mayús Z" disabled={!redo.length} onClick={()=>step(false)}><Redo2/></button>
      <i/>
      <input type="file" ref={picker} hidden accept=".json" onChange={e=>{
        const file=e.target.files?.[0];
        if (file) void loadFile(file);
        e.target.value='';
      }}/>
      <button title="Importar JSON" disabled={!map || busy} onClick={()=>picker.current?.click()}><Upload/></button>
      <button title="Exportar JSON"  disabled={!map} onClick={download}><Download/></button>
      <button title="Sprites y Nano Banana" onClick={()=>setSpritesOpen(true)}><Sparkles/>Sprites</button>
      <button className="save" disabled={busy || !unsaved} onClick={()=>void save()}><Save/>Guardar</button>
      <button className="play" disabled={busy || !map} onClick={play}><Play fill="currentColor"/>Probar</button>
    </header>
    <div className="workspace">
      <aside>
        <h3><Blocks/>Objetos</h3>
        <label className="search"><Search/><input type="search" placeholder="Buscar objeto" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        {['Terreno','Obstáculos','Funcionarios','Coleccionables'].map((label,i)=>{
          const list=library.slice([0,4,9,13][i],[4,9,13,15][i]).filter(p=>p.name.toLowerCase().includes(query.toLowerCase()));
          return list.length>0 && <section key={label}><small>{label}</small><div className="tiles">
            {list.map(p=><button key={p.name} draggable className={tool===p?'chosen':''}
              onDragStart={e=>{e.dataTransfer.setData('text/plain',p.name);setTool(p);}}
              onDragEnd={()=>setTool(undefined)} onClick={()=>setTool(tool===p?undefined:p)}>
              <Icon piece={p}/>{p.name}
            </button>)}
          </div></section>;
        })}
      </aside>
      {map ? <Stage key={id} tool={tool} clear={()=>setTool(undefined)} spriteVersion={spriteVersion}/> : <main/>}
      <aside className="right"><h3><SlidersHorizontal/>Propiedades</h3><Inspector piece={active}/></aside>
    </div>
    <footer>
      <span className={unsaved?'pending':'ok'}>{busy?'Procesando…':unsaved?'● Sin guardar':map?<><Check/>Guardado en disco</>:'Sin conexión'}</span>
      <span>{id}.json</span><span className="grow"/>
      {tool ? title(tool)+' · Haz clic en el mapa para colocar' : 'Alt + arrastrar para desplazar　·　Rueda para acercar'}
    </footer>
    {error && <div role="alert">{error}<button onClick={()=>update({error:''})}><X/></button></div>}
    {spritesOpen && <SpritesModal onClose={()=>setSpritesOpen(false)} onSpritesChanged={()=>setSpriteVersion(v=>v+1)}/>}
    {preview && <div className="preview"><button onClick={()=>setPreview('')}><X/>Volver al editor · Esc</button>
      <iframe title="Vista jugable" name={preview} src="/editor.html?play"/></div>}
  </>;
}

void openMap('derechos_reales');
createRoot(document.querySelector('#root')!).render(<App/>);

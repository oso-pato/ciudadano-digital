import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eye, Grid3X3, Magnet, Minus, Plus, Scan, Hand, MousePointer2 } from 'lucide-react';
import { LEVELS } from '../src/data/levels';
import { resolveRules, type RuleTemplate } from '../src/data/levelDefs/rules';
import { Art, Backdrop, bounds } from './Art';
import { GameView } from './GameView';
import type { SpriteOverrides } from './spriteOverrides';
import { change, clamp, insert, library, mapWidth, move, pieces, replace, title, top, update, useEditor, type Piece } from './model';
import { setGrid, setSnap, setZoom, usePrefs } from './prefsStore';
import { RouteMarks } from './RouteMarks';
import { ROUTE_FOCUS, type RouteIssue } from './routeDiagnose';

type Drag = {piece:Piece; startX:number; startY:number; handle:string};
const H = 540;
export function Stage({tool,clear,spriteVersion,spriteOverrides,overrideRevision=0,extendPreview=0,stretchPx=0,map: mapProp,locked=false}:{tool?: Piece; clear:()=>void; spriteVersion:number; spriteOverrides?:SpriteOverrides; overrideRevision?:number; extendPreview?:number; stretchPx?:number; map?: ReturnType<typeof useEditor.getState>['map']; locked?:boolean}) {
  const {map: storeMap,id,template,title: mapTitle,selected} = useEditor();
  const map = mapProp ?? storeMap;
  const area = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { zoom, grid, snap, prefs } = usePrefs();
  const [gameView,setGameView] = useState(true);
  const [hand,setHand] = useState(false);
  const [pan,setPan] = useState<{x:number;y:number}>();
  const [drag,setDrag] = useState<Drag>();
  const [ghost,setGhost] = useState<Piece>();
  const [view,setView] = useState({x:0,y:0,w:800,h:540});
  const [pos,setPos] = useState('');
  const W = mapWidth(map);
  const compiled = LEVELS[template];
  const rules = map ? resolveRules(template as RuleTemplate, map) : resolveRules(template as RuleTemplate, { worldWidth: W });
  const boss = { ...compiled.boss, arenaLeftX: rules.arenaLeftX, arenaRightX: rules.arenaRightX, name: compiled.boss.name };
  function viewport() {
    const el = area.current!;
    const svgEl = svg.current;
    const elRect = el.getBoundingClientRect();
    const svgRect = svgEl?.getBoundingClientRect();
    const offsetX = svgRect ? (elRect.left - svgRect.left) / zoom : el.scrollLeft / zoom;
    const offsetY = svgRect ? (elRect.top - svgRect.top) / zoom : el.scrollTop / zoom;
    setView({x:offsetX,y:offsetY,w:el.clientWidth,h:el.clientHeight});
  }
  useEffect(()=>{
    const observer = new ResizeObserver(viewport);
    observer.observe(area.current!);
    viewport();
    return ()=>observer.disconnect();
  },[zoom]);
  useEffect(()=>{
    const el = area.current!;
    el.scrollTop=el.scrollHeight;
    requestAnimationFrame(viewport);
  },[]);
  useEffect(()=>{
    const onFocus = (event: Event) => {
      const issue = (event as CustomEvent<RouteIssue>).detail;
      const el = area.current;
      if (!el || !issue) return;
      el.scrollLeft = Math.max(0, issue.x * zoom - el.clientWidth / 2);
      if (issue.platformKey) update({ selected: issue.platformKey });
      requestAnimationFrame(viewport);
    };
    window.addEventListener(ROUTE_FOCUS, onFocus);
    return () => window.removeEventListener(ROUTE_FOCUS, onFocus);
  },[zoom]);
  useEffect(()=>{
    const el = area.current!;
    const key = (e:KeyboardEvent)=>{
      if (e.key === 'Escape') { setHand(false); setDrag(undefined); setGhost(undefined); }
    };
    function wheel(e:WheelEvent) {
      e.preventDefault();
      if (e.shiftKey) el.scrollLeft += e.deltaY;
      else {
        const factor = prefs.zoomWheel / 100;
        scale(zoom * (e.deltaY > 0 ? 1 / factor : factor), e.clientX-el.getBoundingClientRect().left);
      }
    }
    el.addEventListener('wheel',wheel,{passive:false});
    window.addEventListener('keydown',key);
    return ()=>{ el.removeEventListener('wheel',wheel); window.removeEventListener('keydown',key); };
  },[zoom, prefs.zoomWheel]);
  function scale(value:number,anchor=area.current!.clientWidth/2) {
    const el = area.current!;
    const next = Math.min(prefs.zoomMax / 100, Math.max(prefs.zoomMin / 100, value));
    const target = (el.scrollLeft+anchor)*next/zoom-anchor;
    setZoom(next);
    requestAnimationFrame(()=>{el.scrollLeft=target; el.scrollTop=(el.scrollHeight-el.clientHeight)/2;});
  }
  function coords(e:{clientX:number;clientY:number}) {
    const rect = svg.current!.getBoundingClientRect();
    return {x:(e.clientX-rect.left)/zoom,y:(e.clientY-rect.top)/zoom};
  }
  const align = (n:number) => snap ? Math.round(n / prefs.snapSize) * prefs.snapSize : Math.round(n);
  if (!map) return null;
  const objects = pieces(map);
  function start(e: PointerEvent<SVGSVGElement>) {
    const {x,y} = coords(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (locked) return;
    if ((hand && !tool) || e.button===1 || e.altKey) {
      setPan({x:e.clientX+area.current!.scrollLeft,y:e.clientY+area.current!.scrollTop}); return;
    }
    if (tool) { insert(tool,align(x),align(y)); clear(); return; }
    const target = e.target as SVGElement;
    const piece = objects.find(p=>p.key === target.closest('[data-key]')?.getAttribute('data-key'));
    update({selected:piece?.key ?? ''});
    if (piece) setDrag({piece,startX:x,startY:y,handle:target.dataset.handle ?? ''});
  }
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const {x,y} = coords(e);
    setPos(`X ${Math.round(x)}   Y ${Math.round(y)}`);
    if (pan) { area.current!.scrollTo(pan.x-e.clientX,pan.y-e.clientY); return; }
    if (!drag) return;
    const {piece,startX,startY,handle} = drag;
    const {item} = piece;
    let next = move(item,align(item.x+x-startX),align(top(item)+y-startY));
    if (handle==='size' && 'width' in item && 'height' in item) {
      next = {...item,width:Math.max(8,clamp(align(2*(x-item.x)),W)),height:Math.max(8,clamp(align(2*(y-top(item))),H))};
    } else if (handle && 'patrolMinX' in item) {
      next = {...item,[handle]:handle==='patrolMinX' ? Math.min(item.x,clamp(x,W)) : Math.max(item.x,clamp(x,W))};
    }
    setGhost({...piece,item:next});
  }
  function finish(commit:boolean) {
    if (commit && ghost && map) change(replace(map,ghost,ghost.item));
    setPan(undefined); setDrag(undefined); setGhost(undefined);
  }
  return <main>
    <div className="tools">
      <button className={!hand && !tool?'on':''} title="Seleccionar" onClick={()=>{clear();setHand(false);}}><MousePointer2/></button>
      <button className={hand && !tool?'on':''} title="Desplazar · Alt + arrastrar" onClick={()=>{clear();setHand(true);}}><Hand/></button>
      <i/>
      <button className={gameView?'on':''} title="Vista real del juego" onClick={()=>setGameView(v=>!v)}><Eye/>Juego</button>
      <button className={grid?'on':''} title={`Cuadrícula · ${prefs.shortcuts.grid.toUpperCase()}`} onClick={()=>setGrid(!grid)}><Grid3X3/></button>
      <button className={snap?'on':''} title={`Ajustar a ${prefs.snapSize} px · ${prefs.shortcuts.snap.toUpperCase()}`} onClick={()=>setSnap(!snap)}><Magnet/></button>
      <span className="grow"/>
      <button title="Alejar" onClick={()=>scale(zoom / (prefs.zoomStep / 100))}><Minus/></button>
      <button onClick={()=>scale(prefs.zoomDefault / 100)}>{Math.round(zoom*100)}%</button>
      <button title="Acercar" onClick={()=>scale(zoom * (prefs.zoomStep / 100))}><Plus/></button>
      <button title="Ver mapa completo" onClick={()=>scale(Math.min(area.current!.clientWidth/W,area.current!.clientHeight/H))}><Scan/></button>
    </div>
    <div className="area" ref={area} onScroll={viewport}>
      <div className="map-surface" style={{width:W*zoom,height:H*zoom}}>
      {gameView && map && <GameView key={`${spriteVersion}:${overrideRevision}:${W}`} id={id} template={template} title={mapTitle} map={map} spriteVersion={spriteVersion} spriteOverrides={spriteOverrides}/>}
      <svg ref={svg} data-testid="map" className={gameView ? 'overlay-stage' : ''} width={W*zoom} height={H*zoom} viewBox={`0 0 ${W} 540`}
        style={{cursor:tool?'crosshair':pan?'grabbing':hand?'grab':'default'}}
        onPointerDown={start} onPointerMove={pointer} onPointerUp={()=>finish(true)} onPointerCancel={()=>finish(false)}
        onDragOver={e=>e.preventDefault()} onDrop={e=>{
          e.preventDefault();
          const p = library.find(t=>t.name===e.dataTransfer.getData('text/plain'));
          const {x,y} = coords(e);
          if (!locked && p) insert(p,align(x),align(y));
          clear();
        }}>
        {gameView ? (
          <>
            <rect width="100%" height="100%" fill="transparent"/>
            {grid && <rect width="100%" height="100%" fill="url(#editor-grid)"/>}
          </>
        ) : <Backdrop grid={grid} gridSize={prefs.gridSize}/>}
        {gameView && grid && <defs>
          <pattern id="editor-grid" data-testid="grid-pattern" width={prefs.gridSize} height={prefs.gridSize} patternUnits="userSpaceOnUse">
            <path d={`M${prefs.gridSize} 0H0V${prefs.gridSize}`} fill="none" stroke="#c6cbff" strokeOpacity=".22"/>
          </pattern>
        </defs>}
        {locked && stretchPx > 0 && <g data-testid="stretch-preview">
          <rect x={boss.arenaLeftX - stretchPx} width={stretchPx} height={H} fill="#5fe2be22" stroke="#59dfbf" strokeDasharray="6 4"/>
          <text x={boss.arenaLeftX - stretchPx + 12} y={72} fill="#9ff5df">TRAMO · {stretchPx} px</text>
        </g>}
        {extendPreview > 0 && <g data-testid="extend-preview">
          <rect x={boss.arenaLeftX} width={extendPreview} height={H} fill="#5fe2be22" stroke="#59dfbf" strokeDasharray="6 4"/>
          <text x={boss.arenaLeftX+12} y={72} fill="#9ff5df">INSERCIÓN · {extendPreview} px</text>
          <rect x={boss.arenaLeftX+extendPreview} width={boss.arenaRightX-boss.arenaLeftX} height={H} fill="none" stroke="#9ff5df" strokeDasharray="4 6"/>
        </g>}
        <rect x={boss.arenaLeftX} width={boss.arenaRightX-boss.arenaLeftX} height={H} fill={gameView ? 'none' : '#f5807110'} stroke="#f58071" strokeDasharray="8 6"/>
        <text x={boss.arenaLeftX+20} y={42} fill="#ffb8a9">ARENA · {boss.name}</text>
        <RouteMarks id={template} map={map}/>
        {objects.map(obj=>{
          const p = ghost?.key === obj.key ? ghost : obj;
          const {item,key} = p, {w,h} = bounds(p);
          const active = key===selected;
          const y = top(item)-('floorY' in item?h:h/2);
          return <g key={key} data-key={key} aria-label={title(p)} transform={`translate(${item.x-w/2} ${y})`}
            style={{cursor:tool || hand?'inherit':'move'}}>
            <rect width={w} height={h} fill="transparent"/>
            {(!gameView || ghost?.key === key) && <Art piece={p}/>}
            {p.group==='spawn' && <text x={w/2} y={-14} fill="#77f9cf" textAnchor="middle" fontSize="12">INICIO</text>}
            {active && <g stroke="#64ffd1" strokeWidth={1.5/zoom} fill="#64ffd1">
              <rect x={-3} y={-3} width={w+6} height={h+6} fill="none"/>
              {'width' in item && 'height' in item && 'y' in item &&
                <rect data-handle="size" x={w-4} y={h-4} width="10" height="10" cursor="nwse-resize"/>}
              {'patrolMinX' in item && <g transform={`translate(${w/2-item.x} ${h+7})`}>
                <line x1={item.patrolMinX} x2={item.patrolMaxX} strokeDasharray="5 2"/>
                {(['patrolMinX','patrolMaxX'] as const).map(k=>
                  <circle key={k} data-handle={k} cx={item[k]} r="6" cursor="ew-resize"/>)}
              </g>}
            </g>}
          </g>;
        })}
      </svg>
      </div>
    </div>
    <div className="overview">
      <div className="row"><b>VISTA GENERAL</b><span className="grow"/>{pos}　 {W} × 540 px</div>
      <svg viewBox={`0 0 ${W} 540`} preserveAspectRatio="none" onPointerDown={e=>{
        const rect = e.currentTarget.getBoundingClientRect();
        const visibleW = Math.min(view.w/zoom,W);
        area.current!.scrollLeft=((e.clientX-rect.left)*W/rect.width-visibleW/2)*zoom;
      }}>
        {objects.map(p=><rect key={p.key} x={p.item.x-bounds(p).w/2} y={top(p.item)-16}
          width={Math.max(bounds(p).w,20)} height={36} fill={p.group==='platforms'?'#8883c6':p.group==='minions'?'#ff9679':'#59e1bf'}/>)}
        <rect x={Math.max(0,view.x)} width={Math.min(view.w/zoom,W)} height={540} fill="#5fe2be16" stroke="#59dfbf" vectorEffect="non-scaling-stroke"/>
      </svg>
    </div>
  </main>;
}

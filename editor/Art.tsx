import type Atlas from '../public/assets/sprites/funcionarios.json';
import type { Piece } from './model';

const atlas: typeof Atlas = await (await fetch('/assets/sprites/funcionarios.json')).json();
const frames = {
  archivador_hostil: atlas.frames.minion_archivador1.frame,
  cajero_impaciente: atlas.frames.minion_cajero1.frame,
  inspector_maltratador: atlas.frames.minion_inspector1.frame,
  tramoyista_escudo: atlas.frames.minion_tramoyista1.frame
};
export function bounds({group,item}: Piece) {
  if ('patrolMinX' in item) return frames[item.kind];
  if ('periodMs' in item) return { w:item.plateWidth ?? 96,h:item.travel ?? 130 };
  if (group === 'trafficLights') return {w:46,h:212};
  if ('launchVelocityY' in item) return {w:item.width ?? 72,h:item.height ?? 16};
  if ('speed' in item) return {w:item.width,h:item.height ?? 14};
  if (group === 'spawn') return {w:44,h:46};
  if (group === 'tokens') return {w:26,h:26};
  return { w:('width' in item && item.width) || 52, h:('height' in item && item.height) || 22 };
}

export function Art({ piece }: { piece: Piece }) {
  const {group,item} = piece;
  const {w,h} = bounds(piece);
  if ('patrolMinX' in item) {
    const {x,y} = frames[item.kind];
    return <svg width={w} height={h} viewBox={[x,y,w,h].join(' ')} overflow="hidden">
      <image width={416} height={432} href="/assets/sprites/funcionarios.png"/>
    </svg>;
  }
  if (group === 'spawn') return <image width={44} height={46} href="/assets/sprites/player.png"/>;
  if (group === 'tokens') return <g fill={'golden' in item && item.golden ? '#ffce60' : '#59edd6'}>
    <circle cx="13" cy="13" r="13" opacity=".2"/><rect x="3" y="3" width="20" height="20" rx="4"/>
    <path d="M6 6h6v6H6zm9 0h5v6h-5zM6 15h6v5H6zm9 0h3v3h-3zm3 3h2v2h-2z" fill="#141d30"/>
  </g>;
  if ('kind' in item) {
    if (item.kind === 'fine_spikes') {
      const n = Math.ceil(w/14);
      return <g fill="#ff7169">{Array.from({length:n},(_,i)=>
        <path key={i} d={`M${w*i/n} ${h}l${w/n/2} -${h} l${w/n/2} ${h}Z`}/>)}</g>;
    }
    return <g fill={item.kind === 'ink_puddle' ? '#bb83ff' : '#fdb553'}>
      <rect width={w} height={h} rx={h/2} opacity=".65"/>
      <rect width={w} height={4} rx="2"/>
      {Array.from({length:Math.floor(w/22)},(_,i)=><circle key={i} cx={10+i*22} cy={h*.65} r={2}/>)}
    </g>;
  }
  if (group === 'trafficLights') return <g><rect x="13" width="6" height={h} fill="#74819e"/>
    <rect width="32" height="65" rx="10" fill="#121526" stroke="#7888a2"/>
    {['#ff606c','#ffca54','#47e4a2'].map((c,i)=><circle key={c} cx="16" cy={14+i*18} r="7" fill={c}/>)}</g>;
  if (group === 'stampPresses') return <g>
    <path d={`M0 0h${w}v${h}H0Z`} fill="#ff6554" fillOpacity=".07" stroke="#ff847b" strokeDasharray="5 5"/>
    <rect x={w*.37} y="0" width={w*.26} height="25" rx="5" fill="#fa7462"/>
    <rect y="20" width={w} height="15" rx="3" fill="#b44551" stroke="#ff9c85" strokeWidth="2"/>
    <rect y={h-4} width={w} height="4" fill="#ff7363"/>
  </g>;
  const color = group !== 'platforms' ? '#58ecd8' : 'temporary' in item && item.temporary ? '#ffbf63' : '#ac9bff';
  const tint = 'tint' in item ? item.tint : undefined;
  const fill = tint !== undefined ? '#' + tint.toString(16).padStart(6, '0') : '#252945';
  const panel = tint === undefined ? '#41466a' : '#' + [16, 8, 0].map(shift =>
    Math.min(255, Math.round(((tint >> shift) & 255) * 0.72)).toString(16).padStart(2, '0')).join('');
  return <g><rect width={w} height={h} rx="2" fill={fill} stroke={color} strokeOpacity=".7"/>
    <rect width={w} height="4" fill={color}/><rect width={w} height="1" fill="#fff"/>
    {Array.from({length:Math.floor(w/32)},(_,i)=><g key={i} transform={`translate(${i*32+3} 6)`}>
      <rect width="27" height={Math.max(1,h-9)} rx="2" fill={panel}/>
      <path d="M10 4h7" stroke={color} strokeWidth="2"/>
    </g>)}
    {group === 'boostPads' && <path d="M15 14l11 -9 11 9" stroke={color} strokeWidth="4" fill="none"/>}
  </g>;
}

export function Icon({piece}: {piece: Piece}) {
  const {w,h} = bounds(piece);
  return <svg width="60" height="38" viewBox={`0 0 ${w} ${h}`}><Art piece={piece}/></svg>;
}

export function Backdrop({grid, gridSize = 16}: {grid: boolean; gridSize?: number}) {
  return <>
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor="#171d38"/><stop offset=".62" stopColor="#423965"/><stop offset="1" stopColor="#75506a"/>
      </linearGradient>
      <pattern id="windows" width="24" height="36" patternUnits="userSpaceOnUse">
        <rect width="24" height="36" fill="#222544"/><rect x="6" y="5" width="12" height="23" fill="#393858"/>
        <rect x="6" y="5" width="12" height="3" fill="#665270"/>
      </pattern>
      <pattern id="grid" data-testid="grid-pattern" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
        <path d={`M${gridSize} 0H0V${gridSize}`} fill="none" stroke="#c6cbff" strokeOpacity=".16"/>
      </pattern>
      <pattern id="city" width="720" height="540" patternUnits="userSpaceOnUse">
        {[235,140,200,315,260,170,290,220,150,270].map((y,i)=>
          <g key={i} transform={`translate(${i*72} ${y})`}>
            <rect x="10" y="-16" width="42" height="25" fill="#232744"/>
            <rect width="70" height="420" fill="url(#windows)"/>
            <rect x="6" y="41" width="12" height="23" fill="#efaa71" opacity=".3"/>
          </g>)}
        <path d="M0 350H50V296H180V404H250V345H470V414H554V315H680V350H720V540H0Z" fill="#13192e"/>
        {Array.from({length:16},(_,i)=><path key={i} d={`M${i*45} 424v116`} stroke="#232641" strokeWidth="36"/>)}
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#sky)"/>
    <rect width="100%" height="100%" fill="url(#city)" opacity=".65"/>
    {grid && <rect width="100%" height="100%" fill="url(#grid)"/>}
  </>;
}

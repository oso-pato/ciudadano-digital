import { create } from 'zustand';
import { mapSchema, type LevelMap, type MapId } from '../src/data/levelDefs/mapSchema';
import { resolveWorldWidth } from '../src/data/levelDefs/mapWorld';
import { isRuleTemplate, rulesIssue } from '../src/data/levelDefs/rules';
import { clearEdits, noteEdit } from './editLog';
import { fetchCatalog, templateOf, type ListedMap } from './library';

export const groups = ['platforms','hazards','boostPads','conveyors','trafficLights','stampPresses','tokens','minions'] as const;
export type Group = typeof groups[number];
type Item = NonNullable<LevelMap[Group]>[number];
export type Piece = { group: Group | 'spawn'; item: Item; key: string };
export const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));
export const top = (item: Item) => 'y' in item ? item.y : item.floorY;

function template<G extends Group>(name: string, group: G, item: NonNullable<LevelMap[G]>[number]) {
  return { name, group, item, key: name };
}
const point = { x: 0, y: 0 };
const floor = { x: 0, floorY: 0 };
const patrol = { ...point, patrolMinX: -60, patrolMaxX: 60 };
export const library = [
  template('Plataforma','platforms',{ ...point, width: 160, height: 22 }),
  template('Temporal','platforms',{ ...point, width: 140, height: 22, temporary: true }),
  template('Impulsor','boostPads',{ ...floor, width: 52, launchVelocityY: -900, cooldownMs: 700 }),
  template('Cinta','conveyors',{ ...floor, width: 170, height: 14, speed: 95 }),
  template('Pinchos','hazards',{ ...point, width: 64, height: 18, kind: 'fine_spikes' }),
  template('Tinta','hazards',{ ...point, width: 140, height: 14, kind: 'ink_puddle' }),
  template('Fila lenta','hazards',{ ...point, width: 140, height: 14, kind: 'slow_queue' }),
  template('Prensa','stampPresses',{ ...floor, periodMs: 2400, telegraphMs: 620, slamMs: 220, plateWidth: 96, travel: 130 }),
  template('Semáforo','trafficLights',{ ...floor, greenMs: 2400, yellowMs: 800, redMs: 1400, width: 220 }),
  template('Inspector','minions',{ ...patrol, kind: 'inspector_maltratador' }),
  template('Archivador','minions',{ ...patrol, kind: 'archivador_hostil' }),
  template('Cajero','minions',{ ...patrol, kind: 'cajero_impaciente' }),
  template('Tramoyista','minions',{ ...patrol, kind: 'tramoyista_escudo' }),
  template('Token QR','tokens',{ ...point }),
  template('Dorado','tokens',{ ...point, golden: true })
];
export function title({group,item}: Piece) {
  if ('kind' in item) return library.find(l => 'kind' in l.item && l.item.kind === item.kind)!.name;
  if ('temporary' in item && item.temporary) return 'Temporal';
  if ('golden' in item && item.golden) return 'Dorado';
  return library.find(l => l.group === group)?.name ?? 'Inicio';
}
export function pieces(map: LevelMap): Piece[] {
  const all: Piece[] = [];
  for (const group of groups) map[group]?.forEach((item,index) => all.push({group,item,key:group + index}));
  return [...all,{ group: 'spawn', item: { x: map.spawnX, y: map.spawnY }, key: 'spawn' }];
}
export function mapWidth(map?: LevelMap) {
  return resolveWorldWidth(map ?? {});
}
export function move(item: Item, x: number, y: number, worldWidth = mapWidth(read().map)): Item {
  const dx = clamp(x, worldWidth) - item.x;
  const next = { ...item, x: item.x + dx };
  if ('y' in next) next.y = clamp(y,540);
  else next.floorY = clamp(y,540);
  if ('patrolMinX' in next) {
    next.patrolMinX = clamp(Math.min(next.patrolMinX + dx, worldWidth - 1), worldWidth);
    next.patrolMaxX = clamp(Math.max(next.patrolMaxX + dx, 1), worldWidth);
  }
  return next;
}
export function replace(map: LevelMap, piece: Piece, item?: Item): LevelMap {
  const {group,key} = piece;
  if (group === 'spawn') return item ? {...map,spawnX:item.x,spawnY:top(item)} : map;
  const list: Item[] = [...(map[group] ?? [])];
  const index = Number(key.slice(group.length));
  if (item) list[index] = item;
  else list.splice(index,1);
  return { ...map, [group]:list };
}

type State = {
  id: string; template: MapId; title: string; catalog: ListedMap[];
  map?: LevelMap; saved?: LevelMap; revision: string; selected: string;
  undo: LevelMap[]; redo: LevelMap[]; busy: boolean; error: string;
};
export const useEditor = create<State>(() => ({
  id:'derechos_reales', template:'derechos_reales', title:'derechos_reales', catalog:[],
  revision:'', selected:'', undo:[], redo:[], busy:false, error:''
}));
export const update = useEditor.setState;
const read = useEditor.getState;
export const dirty = (s: State) => JSON.stringify(s.map) !== JSON.stringify(s.saved);
export function change(map: LevelMap, selected = read().selected) {
  const s = read();
  if (!s.map || s.busy) return;
  if (JSON.stringify(map) === JSON.stringify(s.map)) return;
  update({ map, selected, undo:[...s.undo.slice(-99),s.map], redo:[], error:'' });
  noteEdit('map');
}
export function insert(piece: Piece, x: number, y: number) {
  const {map} = read();
  const {group,item} = piece;
  if (!map || group === 'spawn') return;
  const list = map[group] ?? [];
  change({...map,[group]:[...list,move(item,x,y)]}, group + list.length);
}
export function step(back: boolean) {
  const {map,undo,redo,busy} = read();
  const target = (back ? undo : redo).at(-1);
  if (!target || !map || busy) return;
  update({ map:target, undo:back ? undo.slice(0,-1) : [...undo,map],
    redo:back ? [...redo,map] : redo.slice(0,-1), selected:'', error:'' });
}
export async function loadCatalog() {
  try { update({ catalog: await fetchCatalog() }); }
  catch { update({ error: 'No se pudo leer el catálogo de mapas.' }); }
}
export async function openMap(id: string) {
  if (read().busy || (dirty(read()) && !confirm('¿Descartar los cambios sin guardar?'))) return;
  update({busy:true,error:''});
  try {
    const catalog = await fetchCatalog();
    const response = await fetch('/api/maps/'+id);
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    const map = mapSchema.parse(data.map);
    const template = (data.template as MapId | undefined) ?? templateOf(id, catalog);
    const issue = isRuleTemplate(template) ? rulesIssue(template, map) : null;
    if (issue) throw Error(issue);
    update({
      id, template, title: data.title ?? id, catalog, map, saved:map,
      revision:data.revision, selected:'', undo:[], redo:[]
    });
    clearEdits();
  } catch { update({error:'No se pudo abrir el mapa. Inicia el editor con npm run editor.'}); }
  finally { update({busy:false}); }
}
export function validate(map: LevelMap) {
  const check = mapSchema.safeParse(map);
  if (!check.success) {
    const issue = check.error.issues[0];
    update({error:issue.path.join('.') + ' · ' + (issue.code==='custom' ? issue.message : 'Revisa el tipo y los límites del valor.')});
    return false;
  }
  const template = read().template;
  if (isRuleTemplate(template)) {
    const issue = rulesIssue(template, check.data);
    if (issue) {
      update({ error: issue });
      return false;
    }
  }
  return true;
}
export async function save() {
  const {id,map,revision,busy} = read();
  if (!map || busy || !validate(map)) return;
  update({busy:true,error:''});
  try {
    const response = await fetch('/api/maps/'+id,{method:'PUT',headers:{
      'Content-Type':'application/json','If-Match':revision
    },body:JSON.stringify(map)});
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    update({saved:map,revision:data.revision});
  } catch (err) { update({error:err instanceof Error ? err.message : 'Error al guardar'}); }
  finally { update({busy:false}); }
}

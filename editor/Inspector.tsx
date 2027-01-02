import { Copy, MousePointer2, Trash2 } from 'lucide-react';
import { LEVELS } from '../src/data/levels';
import { DEFAULT_WORLD_WIDTH, MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { Icon } from './Art';
import { arenaCutX, restoreSavedExtent, wasExtended } from './extend';
import {
  fieldOrigin, inheritField, parseField, shownValue, specsFor, toHex, writeField, type FieldSpec, type FieldValue
} from './inspectorFields';
import { change, mapWidth, move, replace, title, top, update, useEditor, validate, type Piece } from './model';
import { RoutePanel } from './RoutePanel';

function commit(piece: Piece, next: Piece['item']) {
  const { map } = useEditor.getState();
  if (!map) return;
  const draft = replace(map, piece, next);
  if (!validate(draft)) return;
  change(draft);
}

function Field({ piece, spec }: { piece: Piece; spec: FieldSpec }) {
  const { map } = useEditor();
  if (!map) return null;
  const origin = fieldOrigin(piece.item, spec);
  const value = shownValue(piece.item, spec);
  const worldWidth = mapWidth(map);
  const apply = (raw: string | boolean) => {
    const parsed = parseField(spec, raw, worldWidth);
    if (typeof parsed === 'string' && spec.kind !== 'text') {
      update({ error: parsed });
      return false;
    }
    const nextValue = parsed as FieldValue;
    const current = shownValue(piece.item, spec);
    if (nextValue === current) return true;
    const moved = spec.key === 'x' && typeof nextValue === 'number'
      ? move(piece.item, nextValue, top(piece.item), worldWidth)
      : writeField(piece.item, spec.key, nextValue);
    commit(piece, moved);
    return true;
  };
  const display = spec.kind === 'color'
    ? (typeof value === 'number' ? toHex(value) : '#ffffff')
    : value === undefined ? '' : String(value);
  return <label className={`${spec.kind === 'text' || spec.kind === 'color' ? 'wide' : ''} ${origin}`}
    data-field={spec.key} data-origin={origin}>
    <span>{spec.label}{origin === 'inherited' ? ' · heredado' : origin === 'explicit' ? ' · explícito' : ''}</span>
    {spec.kind === 'bool' ? <input aria-label={spec.label} type="checkbox" checked={Boolean(value)}
      onChange={e => apply(e.target.checked)}/> :
      spec.kind === 'color' ? <input aria-label={spec.label} type="color" key={display} defaultValue={display}
        onChange={e => apply(e.target.value)}/> :
      <input aria-label={spec.label} key={display} type={spec.kind === 'int' ? 'number' : 'text'} defaultValue={display}
        min={spec.min} max={spec.key === 'width' || spec.key === 'plateWidth' || spec.key === 'x' ? worldWidth : spec.max}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onBlur={e => {
          const input = e.currentTarget;
          if (!apply(input.value)) input.value = display;
        }}/>}
    {origin === 'explicit' && <button type="button" className="inherit" aria-label={`Heredar ${spec.label}`}
      onClick={() => commit(piece, inheritField(piece.item, spec.key))}>Heredar</button>}
  </label>;
}

export function Inspector({
  piece, onDuplicate, onExtend, onGenerate
}: {
  piece?: Piece;
  onDuplicate: (piece: Piece) => void;
  onExtend: () => void;
  onGenerate: () => void;
}) {
  const { map, template, title: mapTitle, saved } = useEditor();
  if (!map) return null;
  if (!piece) {
    const width = mapWidth(map);
    const original = mapWidth(saved);
    const setWidth = (value: number) => {
      if (!Number.isInteger(value) || value < MIN_WORLD_WIDTH || value > MAX_WORLD_WIDTH) {
        update({ error: `El ancho debe ser un entero entre ${MIN_WORLD_WIDTH} y ${MAX_WORLD_WIDTH} px.` });
        return;
      }
      change({ ...map, worldWidth: value });
    };
    return <div className="summary">
      <small>ESCENARIO 0{LEVELS[template].order}</small>
      <h2>{mapTitle === template ? LEVELS[template].title.split(': ')[1] : mapTitle}</h2>
      <p>{LEVELS[template].description}</p>
      <dl>{[['Plataformas', map.platforms.length], ['Funcionarios', map.minions.length],
        ['Obstáculos', map.hazards.length + (map.stampPresses?.length ?? 0) + (map.trafficLights?.length ?? 0)],
        ['Coleccionables', map.tokens.length]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <label className="wide">Ancho del mapa (px)
        <input aria-label="Ancho del mapa (px)" type="number" min={MIN_WORLD_WIDTH} max={MAX_WORLD_WIDTH}
          defaultValue={width} key={width}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={e => {
            const next = e.currentTarget.valueAsNumber;
            if (next !== width) setWidth(next);
          }}/>
      </label>
      <p>Rango {MIN_WORLD_WIDTH}–{MAX_WORLD_WIDTH} px. El valor inicial es {DEFAULT_WORLD_WIDTH} px.</p>
      <div className="actions">
        <button disabled={width === original} onClick={() => {
          if (saved && wasExtended(map, saved, arenaCutX(template, saved))) {
            change(restoreSavedExtent(map, saved, arenaCutX(template, saved)));
            return;
          }
          setWidth(original);
        }}>Restaurar ancho original</button>
      </div>
      <div className="actions">
        <button onClick={onExtend}>Extender nivel</button>
      </div>
      <div className="actions">
        <button onClick={onGenerate}>Generar recorrido</button>
      </div>
      <div className="hint"><MousePointer2/><p>Selecciona un objeto del mapa para editar sus propiedades.</p></div>
      <RoutePanel/>
    </div>;
  }
  const { item } = piece;
  return <div className="summary">
    <div className="identity"><Icon piece={piece}/><strong>{title(piece)}</strong></div>
    <div className="fields">{specsFor(piece, map).map(spec => <Field key={spec.key} piece={piece} spec={spec}/>)}</div>
    {'patrolMinX' in item && <p>Arrastra los dos puntos verdes para cambiar el recorrido.</p>}
    {piece.group !== 'spawn' && <div className="actions">
      <button onClick={() => onDuplicate(piece)}><Copy/>Duplicar</button>
      <button className="danger" title="Eliminar" onClick={() => change(replace(map, piece), '')}><Trash2/></button>
    </div>}
    <RoutePanel/>
  </div>;
}

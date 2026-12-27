import { Copy, MousePointer2, Trash2 } from 'lucide-react';
import { LEVELS } from '../src/data/levels';
import { DEFAULT_WORLD_WIDTH, MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { Icon } from './Art';
import { arenaCutX, restoreSavedExtent, wasExtended } from './extend';
import { change, mapWidth, move, replace, title, top, update, useEditor, type Piece } from './model';

const fields: Record<string, string> = {
  x: 'X', y: 'Y', floorY: 'Y del suelo', width: 'Ancho', height: 'Alto', label: 'Etiqueta', hudLabel: 'Título HUD',
  patrolMinX: 'Patrulla · inicio', patrolMaxX: 'Patrulla · fin', bonusMs: 'Premio (ms)', labelOffsetY: 'Texto Y',
  labelOffsetX: 'Texto X', temporary: 'Temporal', golden: 'Dorado', periodMs: 'Ciclo (ms)', telegraphMs: 'Aviso (ms)',
  slamMs: 'Golpe (ms)', offsetMs: 'Desfase (ms)', plateWidth: 'Ancho', travel: 'Recorrido', damage: 'Daño',
  launchVelocityY: 'Impulso Y', cooldownMs: 'Pausa (ms)', greenMs: 'Verde (ms)', yellowMs: 'Ámbar (ms)',
  redMs: 'Rojo (ms)', violationCooldownMs: 'Multa (ms)', speed: 'Velocidad', tint: 'Tinte'
};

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
    </div>;
  }
  const { item } = piece;
  return <div className="summary">
    <div className="identity"><Icon piece={piece}/><strong>{title(piece)}</strong></div>
    <div className="fields">{Object.entries(item).map(([k, v]) => {
      if (!fields[k]) return null;
      const edit = (value: number | string | boolean) => {
        const next = k === 'x' ? move(item, Number(value), top(item), mapWidth(map)) : { ...item, [k]: value };
        change(replace(map, piece, next));
      };
      return <label key={k} className={typeof v === 'string' ? 'wide' : ''}>{fields[k]}
        {typeof v === 'boolean' ? <input type="checkbox" checked={v} onChange={e => edit(e.target.checked)}/> :
          <input key={String(v)} type={typeof v === 'number' ? 'number' : 'text'} defaultValue={v}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            onBlur={e => {
              const input = e.currentTarget;
              if (typeof v === 'number' && !Number.isInteger(input.valueAsNumber)) input.value = String(v);
              else if (input.value !== String(v)) edit(typeof v === 'number' ? input.valueAsNumber : input.value);
            }}/>}
      </label>;
    })}</div>
    {'patrolMinX' in item && <p>Arrastra los dos puntos verdes para cambiar el recorrido.</p>}
    {piece.group !== 'spawn' && <div className="actions">
      <button onClick={() => onDuplicate(piece)}><Copy/>Duplicar</button>
      <button className="danger" title="Eliminar" onClick={() => change(replace(map, piece), '')}><Trash2/></button>
    </div>}
  </div>;
}

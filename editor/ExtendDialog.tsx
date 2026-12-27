import { DEFAULT_EXTEND_PX, MIN_EXTEND_PX, maxExtendPx, parseExtendPx } from './extend';
import { mapWidth } from './model';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export function ExtendDialog({
  map, length, cutX, onLength, onCancel, onApply
}: {
  map: LevelMap;
  length: number;
  cutX: number;
  onLength: (value: number) => void;
  onCancel: () => void;
  onApply: (extraPx: number) => void;
}) {
  const max = maxExtendPx(map);
  const parsed = parseExtendPx(length, map);
  const valid = typeof parsed === 'number';
  return <div className="modal-backdrop" role="presentation" onClick={onCancel}>
    <div className="extend-dialog" role="dialog" aria-labelledby="extend-title" aria-modal="true"
      onClick={e => e.stopPropagation()}>
      <h2 id="extend-title">Extender nivel</h2>
      <p>Inserta espacio antes de la arena en X {cutX} px. El inicio y el recorrido previo se conservan. El tramo final y sus objetos se desplazan.</p>
      <label className="wide">Longitud (px)
        <input aria-label="Longitud de extensión (px)" type="number" min={MIN_EXTEND_PX} max={max}
          value={Number.isFinite(length) ? length : ''}
          onChange={e => onLength(e.currentTarget.valueAsNumber)}
          onKeyDown={e => { if (e.key === 'Enter' && valid) onApply(parsed); }}/>
      </label>
      <p>Unidad: píxeles. Valor inicial {DEFAULT_EXTEND_PX} px. Rango {MIN_EXTEND_PX}–{max} px.
        El mapa pasará de {mapWidth(map)} a {valid ? mapWidth(map) + parsed : '—'} px.</p>
      {!valid && <p role="alert">{parsed}</p>}
      <div className="modal-actions">
        <button type="button" disabled={length === DEFAULT_EXTEND_PX}
          onClick={() => onLength(DEFAULT_EXTEND_PX)}>Restaurar longitud original</button>
        <span className="grow"/>
        <button type="button" onClick={onCancel}>Cancelar</button>
        <button type="button" className="play" disabled={!valid} onClick={() => valid && onApply(parsed)}>
          Extender
        </button>
      </div>
    </div>
  </div>;
}

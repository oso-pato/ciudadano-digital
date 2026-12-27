import { DEFAULT_EXTEND_PX, MIN_EXTEND_PX, maxExtendPx, parseExtendPx } from './extend';
import {
  DEFAULT_STRETCH_DIFFICULTY, DEFAULT_STRETCH_SEED, MAX_DIFFICULTY, MAX_SEED, MIN_DIFFICULTY, MIN_SEED,
  parseStretchParams
} from './generateStretch';
import { mapWidth } from './model';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export function ExtendDialog({
  map, length, cutX, difficulty, seed, generated, onLength, onDifficulty, onSeed,
  onCancel, onApply, onGenerate, onRegenerate, onTest, onAccept
}: {
  map: LevelMap;
  length: number;
  cutX: number;
  difficulty: number;
  seed: number;
  generated: boolean;
  onLength: (value: number) => void;
  onDifficulty: (value: number) => void;
  onSeed: (value: number) => void;
  onCancel: () => void;
  onApply: (extraPx: number) => void;
  onGenerate: () => void;
  onRegenerate: () => void;
  onTest: () => void;
  onAccept: () => void;
}) {
  const max = maxExtendPx(map);
  const parsed = parseExtendPx(length, map);
  const stretch = typeof parsed === 'number'
    ? parseStretchParams(map, { extraPx: parsed, difficulty, seed }) : parsed;
  const valid = typeof parsed === 'number';
  const stretchValid = typeof stretch !== 'string';
  const defaults = length === DEFAULT_EXTEND_PX
    && difficulty === DEFAULT_STRETCH_DIFFICULTY && seed === DEFAULT_STRETCH_SEED;
  return <div className="modal-backdrop" role="presentation" onClick={onCancel}>
    <div className="extend-dialog" role="dialog" aria-labelledby="extend-title" aria-modal="true"
      onClick={e => e.stopPropagation()}>
      <h2 id="extend-title">Extender nivel</h2>
      <p>Inserta espacio antes de la arena en X {cutX} px. El inicio y el recorrido previo se conservan. El tramo final y sus objetos se desplazan. «Generar tramo» rellena el hueco y enlaza ambos extremos.</p>
      <label className="wide">Longitud (px)
        <input aria-label="Longitud de extensión (px)" type="number" min={MIN_EXTEND_PX} max={max}
          value={Number.isFinite(length) ? length : ''}
          onChange={e => onLength(e.currentTarget.valueAsNumber)}
          onKeyDown={e => { if (e.key === 'Enter' && valid && !generated) onApply(parsed); }}/>
      </label>
      <label className="wide">Dificultad
        <input aria-label="Dificultad del tramo" type="number" min={MIN_DIFFICULTY} max={MAX_DIFFICULTY}
          value={Number.isFinite(difficulty) ? difficulty : ''}
          onChange={e => onDifficulty(e.currentTarget.valueAsNumber)}/>
      </label>
      <label className="wide">Semilla
        <input aria-label="Semilla del tramo" type="number" min={MIN_SEED} max={MAX_SEED}
          value={Number.isFinite(seed) ? seed : ''}
          onChange={e => onSeed(e.currentTarget.valueAsNumber)}
          onKeyDown={e => { if (e.key === 'Enter' && stretchValid) onGenerate(); }}/>
      </label>
      <p>Unidad: píxeles. Valor inicial {DEFAULT_EXTEND_PX} px. Rango {MIN_EXTEND_PX}–{max} px.
        Dificultad {MIN_DIFFICULTY}–{MAX_DIFFICULTY} (inicial {DEFAULT_STRETCH_DIFFICULTY}).
        Semilla {MIN_SEED}–{MAX_SEED} (inicial {DEFAULT_STRETCH_SEED}).
        El mapa pasará de {mapWidth(map)} a {valid ? mapWidth(map) + parsed : '—'} px.</p>
      {generated && <p>Tramo generado · semilla {seed}. Regenera, prueba, acepta o cancela.</p>}
      {!valid && <p role="alert">{parsed}</p>}
      {valid && !stretchValid && <p role="alert">{stretch}</p>}
      <div className="modal-actions">
        <button type="button" disabled={defaults}
          onClick={() => { onLength(DEFAULT_EXTEND_PX); onDifficulty(DEFAULT_STRETCH_DIFFICULTY); onSeed(DEFAULT_STRETCH_SEED); }}>
          Restaurar longitud original
        </button>
        <span className="grow"/>
        <button type="button" onClick={onCancel}>Cancelar</button>
        {generated ? <>
          <button type="button" disabled={!stretchValid} onClick={onRegenerate}>Regenerar</button>
          <button type="button" onClick={onTest}>Probar</button>
          <button type="button" className="play" onClick={onAccept}>Aceptar</button>
        </> : <>
          <button type="button" disabled={!stretchValid} onClick={onGenerate}>Generar tramo</button>
          <button type="button" className="play" disabled={!valid} onClick={() => valid && onApply(parsed)}>
            Extender
          </button>
        </>}
      </div>
    </div>
  </div>;
}

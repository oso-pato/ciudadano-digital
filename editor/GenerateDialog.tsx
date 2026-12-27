import { MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import {
  DEFAULT_DIFFICULTY, DEFAULT_GENERATE_LENGTH, DEFAULT_SEED, MAX_DIFFICULTY, MAX_SEED,
  MIN_DIFFICULTY, MIN_SEED, parseGenerateParams, type GenerateParams
} from './generate';

export function GenerateDialog({
  params, onParams, onCancel, onApply
}: {
  params: GenerateParams;
  onParams: (value: GenerateParams) => void;
  onCancel: () => void;
  onApply: (value: GenerateParams) => void;
}) {
  const parsed = parseGenerateParams(params);
  const valid = typeof parsed !== 'string';
  const set = (patch: Partial<GenerateParams>) => onParams({ ...params, ...patch });
  return <div className="modal-backdrop" role="presentation" onClick={onCancel}>
    <div className="extend-dialog" role="dialog" aria-labelledby="generate-title" aria-modal="true"
      onClick={e => e.stopPropagation()}>
      <h2 id="generate-title">Generar recorrido</h2>
      <p>Crea un borrador desde la plantilla del nivel. Conserva el inicio y el tramo del jefe. La misma semilla reproduce el mismo mapa.</p>
      <label className="wide">Longitud (px)
        <input aria-label="Longitud del recorrido (px)" type="number" min={MIN_WORLD_WIDTH} max={MAX_WORLD_WIDTH}
          value={Number.isFinite(params.length) ? params.length : ''}
          onChange={e => set({ length: e.currentTarget.valueAsNumber })}/>
      </label>
      <label className="wide">Dificultad
        <input aria-label="Dificultad" type="number" min={MIN_DIFFICULTY} max={MAX_DIFFICULTY}
          value={Number.isFinite(params.difficulty) ? params.difficulty : ''}
          onChange={e => set({ difficulty: e.currentTarget.valueAsNumber })}/>
      </label>
      <label className="wide">Semilla
        <input aria-label="Semilla" type="number" min={MIN_SEED} max={MAX_SEED}
          value={Number.isFinite(params.seed) ? params.seed : ''}
          onChange={e => set({ seed: e.currentTarget.valueAsNumber })}
          onKeyDown={e => { if (e.key === 'Enter' && valid) onApply(parsed); }}/>
      </label>
      <p>Longitud en px, rango {MIN_WORLD_WIDTH}–{MAX_WORLD_WIDTH}. Dificultad {MIN_DIFFICULTY}–{MAX_DIFFICULTY}.
        Semilla {MIN_SEED}–{MAX_SEED}. Valores iniciales: {DEFAULT_GENERATE_LENGTH} px, dificultad {DEFAULT_DIFFICULTY}, semilla {DEFAULT_SEED}.</p>
      {!valid && <p role="alert">{parsed}</p>}
      <div className="modal-actions">
        <button type="button" disabled={params.length === DEFAULT_GENERATE_LENGTH && params.difficulty === DEFAULT_DIFFICULTY && params.seed === DEFAULT_SEED}
          onClick={() => onParams({ length: DEFAULT_GENERATE_LENGTH, difficulty: DEFAULT_DIFFICULTY, seed: DEFAULT_SEED })}>
          Restaurar valores originales
        </button>
        <span className="grow"/>
        <button type="button" onClick={onCancel}>Cancelar</button>
        <button type="button" className="play" disabled={!valid} onClick={() => valid && onApply(parsed)}>
          Generar
        </button>
      </div>
    </div>
  </div>;
}

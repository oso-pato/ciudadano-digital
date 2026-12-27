import { mapIds, type MapId } from '../src/data/levelDefs/mapSchema';
import { LEVELS } from '../src/data/levels';
import { validateNewMap, type ListedMap } from './library';

export type LibraryMode = 'create' | 'duplicate' | 'rename';

export function LibraryDialog({
  mode, catalog, sourceId, sourceTemplate, id, title, template,
  onId, onTitle, onTemplate, onCancel, onApply
}: {
  mode: LibraryMode;
  catalog: ListedMap[];
  sourceId: string;
  sourceTemplate: MapId;
  id: string;
  title: string;
  template: MapId;
  onId: (value: string) => void;
  onTitle: (value: string) => void;
  onTemplate: (value: MapId) => void;
  onCancel: () => void;
  onApply: () => void;
}) {
  const heading = mode === 'rename' ? 'Nombrar mapa' : mode === 'duplicate' ? 'Duplicar mapa' : 'Nuevo mapa';
  const problem = mode === 'rename'
    ? (title.trim() ? null : 'El nombre debe tener entre 1 y 60 caracteres.')
    : validateNewMap(id, title, catalog);
  return <div className="modal-backdrop" role="presentation" onClick={onCancel}>
    <div className="extend-dialog" role="dialog" aria-labelledby="library-title" aria-modal="true"
      onClick={e => e.stopPropagation()}>
      <h2 id="library-title">{heading}</h2>
      <p>{mode === 'rename'
        ? 'El identificador del archivo no cambia. Los cuatro originales conservan su nombre.'
        : 'La copia queda independiente. Conserva la plantilla de jefe y no modifica los originales.'}</p>
      {mode !== 'rename' && <label className="wide">Identificador
        <input aria-label="Identificador del mapa" value={id} onChange={e => onId(e.currentTarget.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !problem) onApply(); }}/>
      </label>}
      <label className="wide">Nombre
        <input aria-label="Nombre del mapa" value={title} onChange={e => onTitle(e.currentTarget.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !problem) onApply(); }}/>
      </label>
      {mode === 'create' && <label className="wide">Plantilla de jefe
        <select aria-label="Plantilla de jefe" value={template} onChange={e => onTemplate(e.target.value as MapId)}>
          {mapIds.map(key => <option key={key} value={key}>{LEVELS[key].title}</option>)}
        </select>
      </label>}
      {mode === 'duplicate' && <p>Origen: {sourceId}. Plantilla: {LEVELS[sourceTemplate].title}.</p>}
      {problem && <p>{problem}</p>}
      <div className="modal-actions">
        <button onClick={onCancel}>Cancelar</button>
        <button className="play" disabled={Boolean(problem)} onClick={onApply}>
          {mode === 'rename' ? 'Guardar nombre' : 'Crear copia'}
        </button>
      </div>
    </div>
  </div>;
}

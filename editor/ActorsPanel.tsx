import {
  actorFields, actorOrigin, hasCustomActors, inheritActor, parseActor, restoreActors, shownActor, writeActor
} from './actorFields';
import { change, update, useEditor, validate } from './model';

function ActorField({ field }: { field: typeof actorFields[number] }) {
  const { map } = useEditor();
  if (!map) return null;
  const origin = actorOrigin(map, field.key);
  const value = shownActor(map, field.key);
  const apply = (raw: string) => {
    const parsed = parseActor(field.key, raw);
    if (typeof parsed === 'string') {
      update({ error: parsed });
      return false;
    }
    if (parsed === value && origin === 'explicit') return true;
    const draft = writeActor(map, field.key, parsed);
    if (!validate(draft)) return false;
    change(draft);
    return true;
  };
  return <label className={origin} data-actor={field.key} data-origin={origin}>
    <span>{field.label}{origin === 'inherited' ? ' · heredado' : ' · explícito'}</span>
    <input aria-label={field.label} key={value} type="number" defaultValue={value} min={field.min} max={field.max}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={e => {
        const input = e.currentTarget;
        if (!apply(input.value)) input.value = String(value);
      }}/>
    {origin === 'explicit' && <button type="button" className="inherit" aria-label={`Heredar ${field.label}`}
      onClick={() => {
        const draft = inheritActor(map, field.key);
        if (validate(draft)) change(draft);
      }}>Heredar</button>}
  </label>;
}

export function ActorsPanel() {
  const { map } = useEditor();
  if (!map) return null;
  return <div className="summary actors">
    <h3>Actores y física</h3>
    <p>Valores del nivel. Los heredados coinciden con el juego original.</p>
    <div className="fields">{actorFields.map(field => <ActorField key={field.key} field={field}/>)}</div>
    <div className="actions">
      <button disabled={!hasCustomActors(map)} onClick={() => change(restoreActors(map))}>
        Restaurar actores originales
      </button>
    </div>
  </div>;
}

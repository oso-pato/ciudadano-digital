import {
  hasCustomPresentation, inheritPresentation, inheritedPresentationLabel, parsePresentation,
  presentationFields, presentationOrigin, restorePresentation, shownPresentation, writePresentation
} from './presentationFields';
import { change, update, useEditor, validate } from './model';
import type { RuleTemplate } from '../src/data/levelDefs/rules';

function hex(value: number) {
  return '#' + value.toString(16).padStart(6, '0');
}

function PresentationField({ field }: { field: typeof presentationFields[number] }) {
  const { map, template } = useEditor();
  if (!map) return null;
  const origin = presentationOrigin(map, field.key);
  const value = shownPresentation(template as RuleTemplate, map, field.key);
  const apply = (raw: string) => {
    const parsed = parsePresentation(field.key, raw);
    if (typeof parsed === 'string' && field.kind !== 'key') {
      update({ error: parsed });
      return false;
    }
    if (field.kind === 'key' && typeof parsed === 'string' && parsed.includes('no admite')) {
      update({ error: parsed });
      return false;
    }
    if (parsed === value && origin === 'explicit') return true;
    const draft = writePresentation(map, field.key, parsed);
    if (!validate(draft)) return false;
    change(draft);
    return true;
  };
  return <label className={origin} data-presentation={field.key} data-origin={origin}>
    <span>{field.label}{origin === 'inherited' ? ' · heredado' : ' · explícito'}</span>
    {field.kind === 'key'
      ? <select aria-label={field.label} value={origin === 'inherited' ? '' : String(value)}
        onChange={e => apply(e.target.value)}>
        <option value="">Heredado · {inheritedPresentationLabel(template as RuleTemplate, field.key)}</option>
        {field.keys?.filter(Boolean).map(key => <option key={key} value={key}>{key}</option>)}
      </select>
      : field.kind === 'color'
        ? <input aria-label={field.label} type="color" value={hex(Number(value))}
          onChange={e => apply(e.target.value)}/>
        : <input aria-label={field.label} key={String(value)} type="number" defaultValue={Number(value)}
          min={field.min} max={field.max}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={e => {
            const input = e.currentTarget;
            if (!apply(input.value)) input.value = String(value);
          }}/>}
    {origin === 'explicit' && <button type="button" className="inherit" aria-label={`Heredar ${field.label}`}
      onClick={() => {
        const draft = inheritPresentation(map, field.key);
        if (validate(draft)) change(draft);
      }}>Heredar</button>}
  </label>;
}

export function PresentationPanel() {
  const { map } = useEditor();
  if (!map) return null;
  return <div className="summary actors">
    <h3>Presentación</h3>
    <p>Recursos de Gemini con respaldo procedural, cuadros, escala, ancla, capas, tintes, opacidad y paralaje. La vista Juego y Probar muestran el resultado.</p>
    <div className="fields">{presentationFields.map(field => <PresentationField key={field.key} field={field}/>)}</div>
    <div className="actions">
      <button disabled={!hasCustomPresentation(map)} onClick={() => change(restorePresentation(map))}>
        Restaurar presentación original
      </button>
    </div>
  </div>;
}

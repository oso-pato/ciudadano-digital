import {
  hasCustomRules, inheritRule, parseRule, restoreRules, ruleFields, ruleOrigin, shownRule, writeRule
} from './ruleFields';
import { change, update, useEditor, validate } from './model';
import type { RuleTemplate } from '../src/data/levelDefs/rules';

function RuleField({ field }: { field: ReturnType<typeof ruleFields>[number] }) {
  const { map, template } = useEditor();
  if (!map) return null;
  const origin = ruleOrigin(map, field.key);
  const value = shownRule(template as RuleTemplate, map, field.key);
  const apply = (raw: string | boolean) => {
    const parsed = parseRule(field.key, raw);
    if (typeof parsed === 'string') {
      update({ error: parsed });
      return false;
    }
    if (parsed === value && origin === 'explicit') return true;
    const draft = writeRule(map, field.key, parsed);
    if (!validate(draft)) return false;
    change(draft);
    return true;
  };
  return <label className={origin} data-rule={field.key} data-origin={origin}>
    <span>{field.label}{origin === 'inherited' ? ' · heredado' : ' · explícito'}</span>
    {field.kind === 'bool'
      ? <input aria-label={field.label} type="checkbox" checked={Boolean(value)}
        onChange={e => apply(e.target.checked)}/>
      : <input aria-label={field.label} key={String(value)} type="number" defaultValue={Number(value)}
        min={field.min} max={field.max}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onBlur={e => {
          const input = e.currentTarget;
          if (!apply(input.value)) input.value = String(value);
        }}/>}
    {origin === 'explicit' && <button type="button" className="inherit" aria-label={`Heredar ${field.label}`}
      onClick={() => {
        const draft = inheritRule(map, field.key);
        if (validate(draft)) change(draft);
      }}>Heredar</button>}
  </label>;
}

export function RulesPanel() {
  const { map, template } = useEditor();
  if (!map) return null;
  return <div className="summary actors">
    <h3>Jefes y reglas</h3>
    <p>Arena, activación, vida, fases, daño, tiempos, bonificaciones, copia y medallas.</p>
    <div className="fields">{ruleFields(template as RuleTemplate).map(field => <RuleField key={field.key} field={field}/>)}</div>
    <div className="actions">
      <button disabled={!hasCustomRules(map)} onClick={() => change(restoreRules(map))}>
        Restaurar reglas originales
      </button>
    </div>
  </div>;
}

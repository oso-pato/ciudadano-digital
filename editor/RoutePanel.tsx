import { isRuleTemplate, type RuleTemplate } from '../src/data/levelDefs/rules';
import { diagnoseRoute, focusRouteIssue } from './routeDiagnose';
import { useEditor } from './model';

export function RoutePanel() {
  const { map, template } = useEditor();
  if (!map || !isRuleTemplate(template)) return null;
  const issues = diagnoseRoute(template as RuleTemplate, map);
  return <section className="route-panel" data-testid="route-panel">
    <h3>Ruta</h3>
    {issues.length === 0
      ? <p data-testid="route-ok">La ruta al jefe es viable con salto y dash.</p>
      : <ul>
        {issues.map((issue) => (
          <li key={issue.id}>
            <p>{issue.reason}</p>
            <button type="button" onClick={() => focusRouteIssue(issue)}>Ir al tramo</button>
          </li>
        ))}
      </ul>}
  </section>;
}

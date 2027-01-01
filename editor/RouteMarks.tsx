import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import { isRuleTemplate } from '../src/data/levelDefs/rules';
import { diagnoseRoute } from './routeDiagnose';

export function RouteMarks({ id, map }: { id: string; map: LevelMap }) {
  if (!isRuleTemplate(id)) return null;
  const issues = diagnoseRoute(id as MapId, map);
  if (!issues.length) return null;
  return <g data-testid="route-marks" pointerEvents="none">
    {issues.map((issue) => {
      const midY = Math.round((issue.fromY + issue.toY) / 2) - 18;
      return <g key={issue.id} data-testid="route-issue" data-reason={issue.reason}>
        <line
          x1={issue.fromX} y1={issue.fromY} x2={issue.toX} y2={issue.toY}
          stroke="#ff7b72" strokeWidth="3" strokeDasharray="7 5"
        />
        <circle cx={issue.toX} cy={issue.toY} r="7" fill="#ff7b72"/>
        <text x={issue.x} y={midY} fill="#ffd0cc" textAnchor="middle" fontSize="12" stroke="#1a1020" strokeWidth="3" paintOrder="stroke">
          {issue.reason}
        </text>
      </g>;
    })}
  </g>;
}

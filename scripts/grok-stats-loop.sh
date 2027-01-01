#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PLAYWRIGHT_PORT=4177
once=false
if [[ "${1:-}" == "--once" ]]; then
  once=true
elif [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  echo "Uso: bash scripts/grok-stats-loop.sh [--once]"
  echo "Ejecuta el ciclo autónomo de Grok para estadísticas, rankings, sugerencias y dificultad en agent/grok/stats."
  exit 0
fi

exec 9>"$(git rev-parse --git-path stats-loop.lock)"
flock -n 9 || { echo "Ya hay un ciclo de estadísticas en ejecución"; exit 1; }

check_workspace() {
  [[ $(git branch --show-current) == agent/grok/stats ]] || {
    echo "Rama incorrecta: se espera agent/grok/stats (actual: $(git branch --show-current))"
    exit 1
  }
  [[ -z $(git status --porcelain) ]] || { echo "Hay cambios pendientes de revisión"; exit 1; }
}

while true; do
  check_workspace
  before=$(git rev-parse HEAD)
  count=$(git rev-list --count --no-merges --grep='[GROK/' --fixed-strings HEAD -- src/stats src/scenes/StatsScene.ts tests/stats*.spec.ts 2>/dev/null || echo 0)
  round=$((count + 1))
  echo "Grok (Stats) · vuelta $round en $before"
  grok --no-subagents --disable-web-search --permission-mode auto -p "Vuelta $round. $(cat <<'PROMPT'
Trabaja solo en el worktree actual agent/grok/stats. Lee AGENTS.md, COLLABORATION.md, AGENT_LOOP.md, ARCHITECTURE.md, TASKS.md y PROGRESS.md.
Resuelve exactamente una tarea pendiente [GROK] de la sección «Grok · Estadísticas, rankings, UI y sugerencias» (ST1 a ST5 y las siguientes que se añadan), respetando el orden.
Cada cuarta vuelta audita las tres anteriores y corrige una regresión o amplía una prueba de cobertura.
No toques las tareas [CODEX] (CX1–CX4) ni los archivos LevelScene.ts, ProgressMarkers.ts o mazePresence.ts.
Principios obligatorios:
- Visión de producto: el juego tendrá niveles largos/grandes, comparación social entre jugadores (mostrando dentro del nivel hasta dónde llegaron otros jugadores y en el ranking) y un Laberinto de Impuestos donde varios jugadores buscan la salida juntos.
- Arquitectura preparada para backend y multijugador futuro (StatsRepository, LeaderboardProvider, PresenceProvider) con implementación localStorage offline-first + rivales semilla claramente marcados como ejemplo, sin llamadas de red reales.
- Los niveles finales aún no están diseñados: desacopla estadísticas, progreso (maxProgressPct, farthestX/Y, reachedRoomId), rankings y dificultades (normal, dificil, experto) de geometría concreta usando contratos genéricos data-driven.
- Incluye sugerencias motivadoras y accionables basadas en récord personal, siguiente medalla y comparación con otros jugadores (percentil, distancia al siguiente jugador y progreso en el laberinto).
- Respeta estrictamente el límite de ≤300 líneas por archivo en src/ (verificado por npm run check:rules).
- No elimines ni renombres campos existentes de window.__GAME_DEBUG__; agrega solo campos opcionales.
- Desuscribe listeners y destruye recursos en SHUTDOWN.
- No cambies arte, sprites ni archivos de editor/ de otros agentes. No publiques, no integres ramas, no uses reset ni clean, no modifiques este script.
- Añade o amplía pruebas Playwright (tests/stats-*.spec.ts) verificando comportamiento real y cero console.error/pageerror.
Verifica con PLAYWRIGHT_PORT=4177 npm run verify y pruebas específicas de la tarea. Máximo cuatro intentos.
Incluye TASKS.md y PROGRESS.md y un único commit [GROK/<modelo>] por entrega verificada.
Si hay un bloqueo, deja el trabajo intacto y detalla el motivo. No delegues. Termina tras una sola vuelta.
PROMPT
)"
  check_workspace
  [[ $(git rev-list --count "$before"..HEAD) == 1 ]] || { echo "Se esperaba un único commit"; exit 1; }
  git log -1 --format=%s | grep -q '^\[GROK/' || { echo "Revisar la autoría del commit"; exit 1; }
  git log -1 --oneline
  if [[ "$once" == true ]]; then
    echo "Vuelta única completada."
    exit 0
  fi
  echo "Pausa de diez minutos antes de la siguiente vuelta"
  sleep 600
done

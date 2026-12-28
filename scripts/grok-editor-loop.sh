#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PLAYWRIGHT_PORT=4177
exec 9>"$(git rev-parse --git-path editor-loop.lock)"
flock -n 9 || { echo "Ya hay un ciclo en ejecución"; exit 1; }

check_workspace() {
  [[ $(git branch --show-current) == agent/grok/editor ]] || { echo "Rama incorrecta"; exit 1; }
  [[ -z $(git status --porcelain) ]] || { echo "Hay cambios pendientes de revisión"; exit 1; }
}

while true; do
  check_workspace
  before=$(git rev-parse HEAD)
  # Las entregas integradas siguen contando tras sincronizar con main.
  count=$(git rev-list --count --no-merges --grep='[GROK/' --fixed-strings HEAD -- editor tests/editor*.spec.ts)
  round=$((count + 1))
  echo "Grok · vuelta $round en $before"
  grok --no-subagents --disable-web-search --permission-mode auto -p "Vuelta $round. $(cat <<'PROMPT'
Trabaja solo en el worktree actual agent/grok/editor. Lee AGENTS.md y la documentación obligatoria.
Resuelve exactamente una tarea pendiente [GROK] del editor en TASKS.md, respetando el orden de E6 a E13 y las siguientes que se añadan.
Cada cuarta vuelta audita las tres anteriores y corrige una regresión o amplía una prueba de cobertura.
Al agotar la lista, identifica una opción de diseño aún fija o una mejora observable del editor, anótala y resuélvela.
No cambies arte ni archivos de otros agentes. No publiques, no integres ramas, no uses reset ni clean, no modifiques este script.
Verifica con PLAYWRIGHT_PORT=4177 npm run verify y pruebas específicas de la opción. Máximo cuatro intentos.
Incluye TASKS.md y PROGRESS.md y un único commit [GROK/<modelo>] por entrega verificada.
Si hay un bloqueo, deja el trabajo intacto y detalla el motivo. No delegues. Termina tras una sola vuelta.
PROMPT
)"
  check_workspace
  [[ $(git rev-list --count "$before"..HEAD) == 1 ]] || { echo "Se esperaba un commit"; exit 1; }
  git log -1 --format=%s | grep -q '^\[GROK/' || { echo "Revisar la autoría del commit"; exit 1; }
  git log -1 --oneline
  echo "Pausa de diez minutos antes de la siguiente vuelta"
  sleep 600
done

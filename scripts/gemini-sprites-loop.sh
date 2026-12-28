#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PLAYWRIGHT_PORT=4173
exec 9>"$(git rev-parse --git-path gemini-sprites.lock)"
flock -n 9 || { echo 'Gemini ya está trabajando en esta copia'; exit 1; }

check_branch() {
  [[ $(git branch --show-current) == agent/ag/arte-editor ]] || { echo 'Rama incorrecta'; exit 1; }
}
# El proceso local verifica y confirma la entrega. El modelo no necesita permisos de escritura en Git.
settings='{"permissions":{"allow":["command(git status -sb)","command(git log -n 5 --oneline)","command(git diff --stat)","command(git diff --check)","command(npm run typecheck)","command(npm run verify)","command(npx playwright test tests/editor.spec.ts)"]}}'
while true; do
  check_branch
  [[ -z $(git status --porcelain) ]] || { echo 'Hay cambios pendientes de revisión'; exit 1; }
  before=$(git rev-parse HEAD)
  task=$(sed -nE 's/^- \[ \] \[AG\] \*\*(S[0-9]+) · .*/\1/p' TASKS.md | sed -n '1p')
  if [[ -z "$task" ]]; then
    number=$(sed -nE 's/^- .*\*\*S([0-9]+) · .*/\1/p' TASKS.md | sort -n | tail -1)
    task="S$((number + 1))"
  fi
  echo "Gemini · inicio de $task en $before"
  agy --model gemini-helium-medium --mode accept-edits --settings "$settings" --print "Trabaja solo en agent/ag/arte-editor, tarea $task de reemplazo de sprites. Lee AGENTS.md y la documentación obligatoria. Si se agotó la cola, añade $task como una mejora concreta del cambio de sprites basada en un problema observable y resuélvela. Conserva mapas, recursos originales, claves de Phaser y anclas. Añade una prueba en tests/ y usa copias temporales en Playwright. Falla ante console.error y pageerror. No uses servicios de generación externos, no publiques ni delegues. Limita cambios a editor/, tests/, TASKS.md y PROGRESS.md. Usa herramientas nativas para leer, buscar y editar. Comandos disponibles, uno por ejecución sin prefijos: git status -sb, git log -n 5 --oneline, git diff --stat, git diff --check, npm run typecheck, npm run verify. El puerto ya está exportado. Ejecuta npm run verify, corrige errores y comprueba que terminó. Marca $task [x] [REVIEW] conservando el identificador **$task · y anota resultados en PROGRESS.md. No uses git add ni commit. El proceso local repetirá la verificación y creará el commit. Si hay bloqueo deja la tarea pendiente y explica el motivo."
  check_branch
  [[ $(git rev-parse HEAD) == "$before" ]]
  grep -Eq "^- \[x\] \[REVIEW\].*\*\*$task · " TASKS.md
  git diff --quiet HEAD -- PROGRESS.md && { echo 'Falta la bitácora'; exit 1; }
  [[ -z $(git status --porcelain --untracked-files=all | grep -Ev '^.. (editor/|tests/|PROGRESS\.md$|TASKS\.md$)' || true) ]] || { echo 'Revisar cambios fuera del editor'; exit 1; }
  git diff --check
  npm run verify
  check_branch
  [[ $(git rev-parse HEAD) == "$before" ]]
  git add -- editor tests TASKS.md PROGRESS.md
  if [[ "$task" != S8 ]] && git diff --cached --quiet -- editor; then
    echo "Falta el cambio en el editor"
    exit 1
  fi
  git diff --cached --quiet -- tests && { echo "Falta la prueba del cambio"; exit 1; }
  git diff --cached --check
  title=$(grep -F "**$task · " TASKS.md | head -1 | cut -d "*" -f3)
  git commit -m "[AG/Gemini-Helium-Medium] feat(editor): ${title:-reemplazo de sprites ($task)}"
  echo 'Pausa de diez minutos antes de la siguiente entrega'
  sleep 600
done

#!/usr/bin/env bash
set -euo pipefail

# Subagente/Worker local con OpenCode: detecta y rota dinámicamente entre modelos -free.
export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# shellcheck source=scripts/load-env.sh
source "$REPO_ROOT/scripts/load-env.sh"
load_project_env "$REPO_ROOT/.env"

export OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER="${OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER:-1}"
OPENCODE_CMD="${OPENCODE_BIN:-opencode}"

if ! command -v "$OPENCODE_CMD" >/dev/null 2>&1; then
  echo "[ERROR] '$OPENCODE_CMD' no está en PATH ($PATH)." >&2
  exit 127
fi

MODELS=()
while IFS= read -r m; do
  [ -n "$m" ] && MODELS+=("$m")
done < <(bash "$REPO_ROOT/scripts/opencode-cli.sh" --models | awk '/^  \[/{print $2}')

if [ "${#MODELS[@]}" -eq 0 ]; then
  MODELS=("opencode/deepseek-v4.1-flash-free" "opencode/mimo-v2.6-flash-free" "opencode/big-pickle")
fi

TURN_TIMEOUT="${OPENCODE_TURN_TIMEOUT:-${TURN_TIMEOUT:-1200}}"
START_INDEX="${OPENCODE_START_INDEX:-0}"
AUTO_COMMIT="${OPENCODE_AUTO_COMMIT:-${AUTO_COMMIT:-1}}"
AUTO_PUSH="${OPENCODE_AUTO_PUSH:-0}"
MAX_LINES="${MAX_SRC_LINES:-300}"
LOG_FILE="${OPENCODE_LOG_FILE:-${LOG_FILE:-/tmp/ciudadano-local-loop.log}}"
PROMPT_TEXT=""

if [ "${1:-}" = "--prompt-file" ]; then
  PROMPT_TEXT="$(cat "${2:?Falta ruta del archivo de prompt}")"
elif [ -n "${1:-}" ]; then
  PROMPT_TEXT="$*"
else
  echo "Uso: $0 \"<tarea>\" | --prompt-file <archivo>" >&2
  exit 2
fi

check_line_limits() {
  local bad=0
  while IFS= read -r file; do
    local lines
    lines="$(wc -l < "$file")"
    if [ "$lines" -gt "$MAX_LINES" ]; then
      echo "[GATE] ERROR: $file tiene $lines líneas (límite $MAX_LINES)." >&2
      bad=1
    fi
  done < <(find src -type f -name '*.ts' | sort)
  return "$bad"
}

TOTAL="${#MODELS[@]}"
for offset in $(seq 0 $((TOTAL - 1))); do
  idx=$(( (START_INDEX + offset) % TOTAL ))
  model="${MODELS[$idx]}"
  short_model="${model#opencode/}"
  before_head="$(git rev-parse HEAD)"

  echo "------------------------------------------------------------"
  echo "[$(date '+%H:%M:%S')] Delegando a OpenCode worker -> $model (índice $idx/$((TOTAL - 1)) | PLAYWRIGHT_PORT=${PLAYWRIGHT_PORT:-4173})"
  echo "------------------------------------------------------------"

  FULL_PROMPT="Eres el subagente OpenCode Builder ([OC/${short_model}]) trabajando en Ciudadano Digital.
REGLAS OBLIGATORIAS (COLLABORATION.md + AGENT_LOOP.md):
- NO lances subagentes (ni Explore ni Task).
- Ningún archivo en src/ puede superar ${MAX_LINES} líneas (verifica con wc -l).
- TypeScript estricto (cero any, cero @ts-ignore), texturas procedurales en src/assets/ o assets existentes.
- Nunca elimines ni renombres campos existentes de window.__GAME_DEBUG__.
- Limpia listeners y timers en SHUTDOWN.
- Ejecuta 'npm run verify' (typecheck, build y test:changed: solo las pruebas de los últimos cambios) antes de terminar y confirma exit code 0.
- Al terminar, actualiza TASKS.md ([x] [REVIEW] si era tarea [OC]), registra handoff en PROGRESS.md y haz commit con prefijo obligatorio:
  [OC/${short_model}] <tipo>(<alcance>): <resumen>

TAREA:
${PROMPT_TEXT}"

  TMP_LOG="$(mktemp)"
  set +e
  timeout "$TURN_TIMEOUT" "$OPENCODE_CMD" run --auto -m "$model" "$FULL_PROMPT" </dev/null 2>&1 | tee "$TMP_LOG" | tee -a "$LOG_FILE"
  RUN_RC="${PIPESTATUS[0]}"
  set -e

  if grep -qiE 'FreeUsageLimitError|rate.?limit|429|quota|overloaded|ProviderModelNotFoundError' "$TMP_LOG"; then
    echo "[$(date '+%H:%M:%S')] Límite/no disponible en $model; rotando al siguiente modelo..."
    rm -f "$TMP_LOG"
    git reset --hard "$before_head" >/dev/null 2>&1 || true
    git clean -fd -e node_modules >/dev/null 2>&1 || true
    continue
  fi
  rm -f "$TMP_LOG"

  if [ "$RUN_RC" -eq 124 ]; then
    echo "[$(date '+%H:%M:%S')] Timeout (${TURN_TIMEOUT}s) con $model; revirtiendo y rotando..."
    git reset --hard "$before_head" >/dev/null 2>&1 || true
    git clean -fd -e node_modules >/dev/null 2>&1 || true
    continue
  fi

  after_head="$(git rev-parse HEAD)"
  dirty="$(git status --porcelain)"
  if [ "$before_head" = "$after_head" ] && [ -z "$dirty" ]; then
    echo "[$(date '+%H:%M:%S')] $model no realizó cambios (rc=$RUN_RC); rotando al siguiente modelo..."
    continue
  fi

  echo "[$(date '+%H:%M:%S')] Validando gate (<=${MAX_LINES} líneas + npm run verify [test:changed])..."
  if check_line_limits && npm run verify </dev/null; then
    if [ "$AUTO_COMMIT" = "1" ] && [ -n "$(git status --porcelain)" ]; then
      git add -A
      git commit -m "[OC/${short_model}] feat(game): mejora continua verificada"
    fi
    if [ "$AUTO_PUSH" = "1" ]; then
      GIT_TERMINAL_PROMPT=0 git push </dev/null || echo "[$(date '+%H:%M:%S')] Nota: auto-push omitido."
    fi
    echo "[$(date '+%H:%M:%S')] ÉXITO con $model (HEAD=$(git rev-parse --short HEAD))"
    exit 0
  else
    echo "[$(date '+%H:%M:%S')] Gate falló tras $model; revirtiendo a $before_head y rotando..."
    git reset --hard "$before_head" >/dev/null 2>&1 || true
    git clean -fd -e node_modules >/dev/null 2>&1 || true
  fi
done

echo "[$(date '+%H:%M:%S')] Todos los modelos fallaron o alcanzaron límite en esta ronda." >&2
exit 1

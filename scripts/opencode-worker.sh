#!/usr/bin/env bash
set -euo pipefail

# Subagente/Worker local con OpenCode: rota automáticamente entre modelos -free
# Uso:
#   ./scripts/opencode-worker.sh "Descripción de la tarea"
#   ./scripts/opencode-worker.sh --prompt-file scripts/loop-prompt.txt
#   OPENCODE_START_INDEX=2 ./scripts/opencode-worker.sh "Tarea..."

export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
export OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER=1

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

MODELS=(
  "opencode/deepseek-v4.1-flash-free"
  "opencode/glm-5.3-flash-free"
  "opencode/mimo-v2.6-flash-free"
  "opencode/nemotron-3.5-lightning-free"
  "opencode/big-pickle"
  "opencode/flint-40b-free"
  "opencode/longcat-2.5-free"
)

TURN_TIMEOUT="${TURN_TIMEOUT:-600}"
START_INDEX="${OPENCODE_START_INDEX:-0}"
AUTO_COMMIT="${AUTO_COMMIT:-1}"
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
    if [ "$lines" -gt 300 ]; then
      echo "[GATE] ERROR: $file tiene $lines líneas (límite 300)." >&2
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

  echo "------------------------------------------------------------"
  echo "[$(date '+%H:%M:%S')] Delegando a OpenCode worker -> $model"
  echo "------------------------------------------------------------"

  FULL_PROMPT="Eres el subagente OpenCode ($short_model) trabajando en Ciudadano Digital.
REGLAS OBLIGATORIAS:
- NO lances subagentes (ni Explore ni Task).
- Ningún archivo en src/ puede superar 300 líneas.
- TypeScript estricto (sin any, sin @ts-ignore), texturas 100% procedurales en src/assets/.
- Nunca rompas los campos existentes de window.__GAME_DEBUG__.
- Ejecuta 'npm run verify' antes de terminar y asegúrate de que pase con exit code 0.
- Si haces commit, usa el prefijo: [OC/${short_model}] <tipo>(<alcance>): <resumen>

TAREA:
${PROMPT_TEXT}"

  TMP_LOG="$(mktemp)"
  set +e
  timeout "$TURN_TIMEOUT" opencode run --auto -m "$model" "$FULL_PROMPT" </dev/null 2>&1 | tee "$TMP_LOG"
  RUN_RC="${PIPESTATUS[0]}"
  set -e

  if grep -qiE 'FreeUsageLimitError|rate.?limit|429|quota|overloaded' "$TMP_LOG"; then
    echo "[$(date '+%H:%M:%S')] Rate limit detectado en $model; rotando al siguiente modelo..."
    rm -f "$TMP_LOG"
    git reset --hard HEAD >/dev/null 2>&1 || true
    git clean -fd >/dev/null 2>&1 || true
    continue
  fi
  rm -f "$TMP_LOG"

  if [ "$RUN_RC" -eq 124 ]; then
    echo "[$(date '+%H:%M:%S')] Timeout (${TURN_TIMEOUT}s) con $model; limpiando y probando siguiente modelo..."
    git reset --hard HEAD >/dev/null 2>&1 || true
    git clean -fd >/dev/null 2>&1 || true
    continue
  fi

  # Verifica que realmente haya cambios (o un commit nuevo hecho por el agente)
  echo "[$(date '+%H:%M:%S')] Validando gate (<=300 líneas + npm run verify)..."
  if check_line_limits && npm run verify </dev/null; then
    if [ "$AUTO_COMMIT" = "1" ] && [ -n "$(git status --porcelain)" ]; then
      git add -A
      git commit -m "[OC/${short_model}] feat(game): mejora continua verificada"
    fi
    echo "[$(date '+%H:%M:%S')] EXITO con $model"
    exit 0
  else
    echo "[$(date '+%H:%M:%S')] Gate falló tras $model; revirtiendo y rotando al siguiente modelo..."
    git reset --hard HEAD >/dev/null 2>&1 || true
    git clean -fd >/dev/null 2>&1 || true
  fi
done

echo "[$(date '+%H:%M:%S')] Todos los modelos -free fallaron o alcanzaron límite en esta ronda." >&2
exit 1

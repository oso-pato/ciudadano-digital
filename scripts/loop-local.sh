#!/usr/bin/env bash
set -euo pipefail

# Bucle local de mejora continua rotando dinámicamente por todos los modelos configurados.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# shellcheck source=scripts/load-env.sh
source "$REPO_ROOT/scripts/load-env.sh"
load_project_env "$REPO_ROOT/.env"

MAX_ROUNDS="${1:-${OPENCODE_MAX_ROUNDS:-0}}"
SLEEP_BETWEEN="${OPENCODE_SLEEP_BETWEEN:-${SLEEP_BETWEEN:-45}}"
SLEEP_ON_LIMIT="${OPENCODE_SLEEP_ON_LIMIT:-${SLEEP_ON_LIMIT:-600}}"
LOG_FILE="${OPENCODE_LOG_FILE:-${LOG_FILE:-/tmp/ciudadano-local-loop.log}}"
PROMPT_FILE="${OPENCODE_PROMPT_FILE:-scripts/loop-prompt.txt}"

MODEL_COUNT="$(bash "$REPO_ROOT/scripts/opencode-cli.sh" --models | grep -c '^  \[' || echo 1)"
[ "$MODEL_COUNT" -lt 1 ] && MODEL_COUNT=1

round=0
model_cursor="${OPENCODE_START_INDEX:-0}"

echo "[$(date '+%H:%M:%S')] Iniciando loop local multi-modelo ($MODEL_COUNT modelos | rondas: $MAX_ROUNDS | log: $LOG_FILE)" | tee -a "$LOG_FILE"

while true; do
  if [ "$MAX_ROUNDS" -gt 0 ] && [ "$round" -ge "$MAX_ROUNDS" ]; then
    echo "[$(date '+%H:%M:%S')] Completadas $MAX_ROUNDS rondas. Listo para auditoría [AG]." | tee -a "$LOG_FILE"
    break
  fi

  round=$((round + 1))
  echo "============================================================" | tee -a "$LOG_FILE"
  echo "[$(date '+%H:%M:%S')] === RONDA LOCAL #$round (cursor modelo: $model_cursor/$((MODEL_COUNT - 1))) ===" | tee -a "$LOG_FILE"
  echo "============================================================" | tee -a "$LOG_FILE"

  if OPENCODE_START_INDEX="$model_cursor" bash "$REPO_ROOT/scripts/opencode-worker.sh" --prompt-file "$REPO_ROOT/$PROMPT_FILE" 2>&1 | tee -a "$LOG_FILE"; then
    model_cursor=$(( (model_cursor + 1) % MODEL_COUNT ))
    echo "[$(date '+%H:%M:%S')] Ronda #$round completada. Pausa ${SLEEP_BETWEEN}s..." | tee -a "$LOG_FILE"
    sleep "$SLEEP_BETWEEN"
  else
    model_cursor=$(( (model_cursor + 1) % MODEL_COUNT ))
    echo "[$(date '+%H:%M:%S')] Todos los modelos ocupados/fallaron. Backoff ${SLEEP_ON_LIMIT}s..." | tee -a "$LOG_FILE"
    sleep "$SLEEP_ON_LIMIT"
  fi
done

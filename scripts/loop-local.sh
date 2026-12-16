#!/usr/bin/env bash
set -euo pipefail

# Bucle local de mejora continua rotando entre los 12 modelos -free de OpenCode.
# Uso:
#   ./scripts/loop-local.sh          # continuo sin tope (Ctrl+C para detener)
#   ./scripts/loop-local.sh 3        # corre 3 rondas (ciclo 3+1 con Antigravity)
#   SLEEP_BETWEEN=60 ./scripts/loop-local.sh

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

MAX_ROUNDS="${1:-0}"           # 0 = infinito
SLEEP_BETWEEN="${SLEEP_BETWEEN:-45}"
SLEEP_ON_LIMIT="${SLEEP_ON_LIMIT:-600}"
LOG_FILE="${LOG_FILE:-/tmp/ciudadano-local-loop.log}"
MODEL_COUNT=12

round=0
model_cursor=0

echo "[$(date '+%H:%M:%S')] Iniciando loop local multi-modelo OpenCode (log: $LOG_FILE)" | tee -a "$LOG_FILE"

while true; do
  if [ "$MAX_ROUNDS" -gt 0 ] && [ "$round" -ge "$MAX_ROUNDS" ]; then
    echo "[$(date '+%H:%M:%S')] Completadas $MAX_ROUNDS rondas. Listo para auditoría [AG]." | tee -a "$LOG_FILE"
    break
  fi

  round=$((round + 1))
  echo "============================================================" | tee -a "$LOG_FILE"
  echo "[$(date '+%H:%M:%S')] === RONDA LOCAL #$round (cursor modelo: $model_cursor/$((MODEL_COUNT - 1))) ===" | tee -a "$LOG_FILE"
  echo "============================================================" | tee -a "$LOG_FILE"

  if OPENCODE_START_INDEX="$model_cursor" ./scripts/opencode-worker.sh --prompt-file scripts/loop-prompt.txt 2>&1 | tee -a "$LOG_FILE"; then
    model_cursor=$(( (model_cursor + 1) % MODEL_COUNT ))
    echo "[$(date '+%H:%M:%S')] Ronda #$round completada. Pausa ${SLEEP_BETWEEN}s..." | tee -a "$LOG_FILE"
    sleep "$SLEEP_BETWEEN"
  else
    model_cursor=$(( (model_cursor + 1) % MODEL_COUNT ))
    echo "[$(date '+%H:%M:%S')] Todos los modelos ocupados/fallaron. Backoff ${SLEEP_ON_LIMIT}s..." | tee -a "$LOG_FILE"
    sleep "$SLEEP_ON_LIMIT"
  fi
done

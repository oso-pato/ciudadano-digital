#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# shellcheck source=scripts/load-env.sh
source "$REPO_ROOT/scripts/load-env.sh"
load_project_env "$REPO_ROOT/.env"

OPENCODE_CMD="${OPENCODE_BIN:-opencode}"
LOG_FILE="${OPENCODE_LOG_FILE:-${LOG_FILE:-/tmp/ciudadano-local-loop.log}}"
PROMPT_FILE="${OPENCODE_PROMPT_FILE:-scripts/loop-prompt.txt}"

PREFERRED_ORDER=(
  "opencode/deepseek-v4.1-flash-free"
  "opencode/glm-5.3-flash-free"
  "opencode/mimo-v2.6-flash-free"
  "opencode/nemotron-3.5-lightning-free"
  "opencode/big-pickle"
  "opencode/flint-40b-free"
  "opencode/longcat-2.5-free"
)

discover_free_models() {
  if [ -n "${OPENCODE_MODELS:-}" ]; then
    tr ',' '\n' <<< "$OPENCODE_MODELS" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | grep -v '^$'
    return
  fi

  local raw=""
  if command -v "$OPENCODE_CMD" >/dev/null 2>&1; then
    raw="$("$OPENCODE_CMD" models 2>/dev/null | grep -E '^opencode/.*(-free|big-pickle)$' || true)"
  fi
  if [ -z "$raw" ]; then
    printf '%s\n' "${PREFERRED_ORDER[@]}"
    return
  fi

  local ordered=()
  local m
  for m in "${PREFERRED_ORDER[@]}"; do
    if printf '%s\n' "$raw" | grep -Fxq "$m"; then
      ordered+=("$m")
    fi
  done
  while IFS= read -r m; do
    [ -z "$m" ] && continue
    local seen=0
    for existing in "${ordered[@]}"; do
      if [ "$existing" = "$m" ]; then
        seen=1
        break
      fi
    done
    if [ "$seen" -eq 0 ]; then
      ordered+=("$m")
    fi
  done <<< "$raw"

  printf '%s\n' "${ordered[@]}"
}

show_help() {
  cat <<'HELP'
Uso de OpenCode multi-modelo para Ciudadano Digital (lee .env si existe):

  npm run opencode -- --loop [N]        Inicia el loop rotando por todos los modelos -free
                                        (usa OPENCODE_MAX_ROUNDS de .env, o 0 = infinito)
  npm run opencode -- --once            Ejecuta exactamente 1 ronda delegada
  npm run opencode -- --task "<texto>"  Delega una tarea personalizada al worker
  npm run opencode -- --models          Muestra los modelos activos y su orden de rotación
  npm run opencode -- --log             Sigue en vivo el log configurado en OPENCODE_LOG_FILE

Atajos sin "--":
  npm run opencode:loop                 Equivalente a --loop
  npm run opencode:once                 Equivalente a --once
  npm run opencode:models               Equivalente a --models
HELP
}

cmd="${1:---help}"
shift || true

case "$cmd" in
  --loop|loop)
    exec bash "$REPO_ROOT/scripts/loop-local.sh" "${1:-${OPENCODE_MAX_ROUNDS:-0}}"
    ;;
  --once|once)
    exec bash "$REPO_ROOT/scripts/opencode-worker.sh" --prompt-file "$REPO_ROOT/$PROMPT_FILE"
    ;;
  --task|task)
    exec bash "$REPO_ROOT/scripts/opencode-worker.sh" "$@"
    ;;
  --models|models)
    echo "Modelos activos en orden de rotación:"
    i=0
    while IFS= read -r m; do
      [ -z "$m" ] && continue
      printf "  [%02d] %s\n" "$i" "$m"
      i=$((i + 1))
    done < <(discover_free_models)
    ;;
  --log|log)
    touch "$LOG_FILE"
    exec tail -n 60 -f "$LOG_FILE"
    ;;
  --help|-h|help)
    show_help
    ;;
  *)
    echo "Opción desconocida: $cmd" >&2
    echo "" >&2
    show_help >&2
    exit 2
    ;;
esac

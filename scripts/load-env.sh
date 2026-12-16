#!/usr/bin/env bash
# Carga variables desde .env en la raíz del proyecto sin sobrescribir
# las variables que ya se hayan pasado explícitamente por el entorno/CLI.

load_project_env() {
  local env_file="${1:-.env}"
  [ -f "$env_file" ] || return 0

  while IFS= read -r raw_line || [ -n "$raw_line" ]; do
    # Ignora comentarios y líneas vacías
    local line="${raw_line#"${raw_line%%[![:space:]]*}"}"
    [ -z "$line" ] && continue
    [[ "$line" == \#* ]] && continue
    [[ "$line" != *=* ]] && continue

    local key="${line%%=*}"
    local val="${line#*=}"
    key="${key%"${key##*[![:space:]]}"}"
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"

    # Quita comillas simples o dobles envolventes si existen
    if [[ "$val" =~ ^\".*\"$ ]] || [[ "$val" =~ ^\'.*\'$ ]]; then
      val="${val:1:${#val}-2}"
    fi

    # Solo asigna si la variable no estaba ya definida en el entorno
    if [ -z "${!key+x}" ]; then
      export "${key}=${val}"
    fi
  done < "$env_file"
}

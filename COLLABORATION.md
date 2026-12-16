# Protocolo de Colaboración Multi-Agente — Ciudadano Digital

Este documento define cómo colaboran **tres agentes de IA** sobre este repositorio sin pisarse cambios, sin degradar la arquitectura y manteniendo `main` siempre jugable y en verde:

- **Agente 1 — Antigravity (Arquitecto, Director de Game Feel y Auditor)**
- **Agente 2 — OpenCode + DeepSeek / otros modelos (Builder / Worker de Iteraciones)**
- **Agente 3 — Hermes Agent (Worker de Iteraciones y QA)**

Todos los agentes deben cumplir además las reglas base de [AGENT_LOOP.md](./AGENT_LOOP.md) y respetar la arquitectura de [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 1. División de Roles

| Responsabilidad | Antigravity (Arquitecto / Auditor) | OpenCode (DeepSeek / Worker) | Hermes Agent (Worker / QA) |
|---|---|---|---|
| **Diseño y contratos** (`GAME_DESIGN.md`, `src/types/game.ts`) | Define interfaces, contratos de `LevelDefinition`, `GameDebugState` y criterios de aceptación | Consume los contratos; solo extiende campos opcionales si la tarea lo pide | Consume los contratos; no cambia interfaces transversales sin documentarlo |
| **Implementación de features acotadas** (esbirros, trampas, nuevos niveles, HUD, tests) | Implementa sistemas complejos o transversales | Ejecuta el loop 1 tarea = 1 commit de forma rápida y económica | Toma tareas `[HERMES]` del backlog, implementa una mejora acotada y deja evidencia verificable |
| **Arte, VFX, audio y *game feel*** | Diseña dirección visual, pulido de físicas, *juice* y auditoría con capturas Playwright | Reutiliza `GameJuice.ts`, `SoundFX.ts` y genera texturas procedurales siguiendo el patrón | Reutiliza los sistemas existentes y prioriza mejoras testeables sin romper estilo procedural |
| **Calidad y refactor** | Audita cada 3–4 commits, corrige bugs complejos, aprueba e integra ramas a `main` | Mantiene archivos ≤300 líneas, limpia timers/listeners y entrega `npm run verify` en verde | Mantiene archivos ≤300 líneas, limpia timers/listeners, ejecuta `npm run verify` y reporta límites pendientes |
| **Pruebas E2E (`tests/`)** | Define estructura de pruebas y estabilidad general | Añade al menos 1 caso Playwright por cada mecánica o nivel nuevo | Añade o actualiza cobertura Playwright para cada cambio observable y verifica ausencia de errores JS |

---

## 2. Flujo de Trabajo y Git (Sin Conflictos)

Existen **dos modos de operación** según si trabajan por turnos o en paralelo:

### Modo A: Por turnos en `main` (más simple)
1. Un solo agente tiene el turno activo a la vez.
2. Antes de empezar, lee `PROGRESS.md`, `TASKS.md` y ejecuta `git status` + `git log -n 5 --oneline`.
3. Toma **una** tarea etiquetada para su rol, la implementa, valida `npm run verify` y hace **1 commit atómico**.
4. Actualiza `TASKS.md` y `PROGRESS.md` dejando claro el relevo.

### Modo B: En paralelo con `git worktree` (recomendado para velocidad)
Nunca pongas dos agentes editando la misma carpeta simultáneamente. Usa *worktrees* aislados:

```bash
# Desde la raíz del repo (main)
git worktree add ../ciudadano-digital-opencode -b agent/opencode/fase2-prensas
```

- **Antigravity** trabaja en `/ciudadano-digital` (rama `main` o `agent/antigravity/<tema>`).
- **OpenCode (DeepSeek)** trabaja en `../ciudadano-digital-opencode` (rama `agent/opencode/<tema>`).
- **Hermes Agent** trabaja en `../ciudadano-digital-hermes` (rama `agent/hermes/<tema>`); no debe compartir worktree con otro agente durante edición.
- **Regla anti-conflictos:** Asigna áreas disjuntas cuando corran en paralelo:
  - Ejemplo válido: OpenCode crea `src/entities/bosses/TrafficRadarBoss.ts` + Nivel 3; Antigravity pule `HudScene.ts` + sistema de medallas / Run Completo.
  - Evita que ambos modifiquen `src/scenes/LevelScene.ts` o `src/data/levels.ts` al mismo tiempo salvo cambios mínimos y acordados.
- **Integración:** Antigravity revisa el diff de la rama de OpenCode, corre `npm run verify` tras el *merge* y elimina el *worktree* al terminar:

```bash
git merge --no-ff agent/opencode/fase2-prensas
npm run verify
git worktree remove ../ciudadano-digital-opencode
git branch -d agent/opencode/fase2-prensas
```

---

## 3. Etiquetas de Coordinación en `TASKS.md`

Para que ambos agentes sepan qué tomar sin duplicar trabajo, se pueden usar etiquetas opcionales al inicio de cada ítem en `TASKS.md`:

- `[ ] [OC]` — Tarea lista para **OpenCode (DeepSeek)**: bien acotada, data-driven, con criterio claro.
- `[ ] [AG]` — Tarea reservada para **Antigravity**: arquitectura, arte/UX complejo, refactor mayor o auditoría.
- `[ ] [HERMES]` — Tarea lista para **Hermes Agent**: mejora acotada con criterio observable y cobertura verificable.
- `[~] [OC]` / `[~] [AG]` / `[~] [HERMES]` — En progreso por ese agente (evita que otro la tome).
- `[x] [REVIEW]` — Implementada con `npm run verify` en verde, pendiente de auditoría visual/técnica por Antigravity.
- `[x]` — Completada, verificada e integrada en `main`.
- `[!] [BLOCKED]` — Bloqueada tras 4 intentos (motivo documentado en `PROGRESS.md`).

Si una tarea no tiene etiqueta, cualquiera puede tomarla siguiendo el orden de prioridad de `TASKS.md`.

---

## 4. Ritmo Recomendado: Ciclo 3 + 1

1. **Bloque de construcción (3 iteraciones — OpenCode / DeepSeek y Hermes):**
   - Cada agente toma exactamente 1 tarea marcada con su etiqueta (`[OC]` o `[HERMES]`) por iteración.
   - Respeta estrictamente el límite de **≤300 líneas** por archivo en `src/`.
   - Ejecuta `npm run verify` (`typecheck && build && test:e2e`).
   - Commitea con prefijo obligatorio de agente y modelo (`[OC/<modelo>]`, `[HERMES/<modelo>]`; Antigravity usa `[AG/<modelo>]`) y anota el resumen en `PROGRESS.md`.
2. **Ronda de auditoría y diseño (1 iteración — Antigravity):**
   - Revisa `git log` y diffs de los últimos 3 commits de OpenCode.
   - Verifica calidad visual (capturas Playwright), *game feel* (incluyendo jugabilidad **mobile-first de 2–3 botones**), estabilidad de tests y deuda técnica.
   - Revisa la sección `## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)` de `TASKS.md` y promueve las mejores propuestas a tareas `[ ] [OC]` o `[ ] [AG]`.
   - Refactoriza si algún archivo roza las 300 líneas o hay lógica duplicada.
   - Diseña y etiqueta las siguientes 3 tareas `[OC]` en `TASKS.md` con contratos claros en `src/types/game.ts`.

---

## 5. Contratos Compartidos (No Romper Nunca)

1. **`npm run verify` obligatorio:** Ningún cambio entra a `main` si falla TypeScript, Vite o Playwright.
2. **Tamaño máximo:** Ningún archivo en `src/` puede superar **300 líneas**. Si crece, extrae un helper (`*FX.ts`, `*Builders.ts`, `*Telemetry.ts`).
3. **Zero hacks:** Prohibido `@ts-ignore`, `@ts-nocheck`, `any` sin justificación o desactivar/suavizar tests para "hacerlos pasar".
4. **Data-driven primero:** Parámetros de niveles, tiempos de medalla, enemigos y bosses van en `src/data/levels.ts`, no hardcodeados en escenas.
5. **Compatibilidad de `window.__GAME_DEBUG__`:** Nunca eliminar ni renombrar campos existentes en `GameDebugState`; solo añadir campos opcionales si nuevos tests los necesitan.
6. **Limpieza en `SHUTDOWN`:** Todo listener en `scene.events` / `game.events`, *tween* o recurso auxiliar debe limpiarse al reiniciar (`R`) o cambiar de escena.
7. **Límite de reintentos:** Máximo **4 intentos** por tarea. Si al 4º intento falla `npm run verify`, hacer `git reset --hard HEAD && git clean -fd`, documentar el bloqueo en `PROGRESS.md` y escalar la tarea a `[AG]`.
8. **Prefijo de agente y modelo en commits:** Todos los commits llevan `[AG/<modelo>]`, `[OC/<modelo>]` o `[HERMES/<modelo>]` indicando el agente y modelo activo. Ejemplos: `[AG/Gemini-4-Neon] feat(speedrun): ...`, `[OC/deepseek-v4.1-flash-free] feat(nivel3): ...` y `[HERMES/Nous-Welcome] feat(nivel1): ...`. Usa `PLAYWRIGHT_PORT=4174` cuando corras Playwright en paralelo en otro worktree.

---

## 6. Plantilla de Handoff en `PROGRESS.md`

Cada agente debe cerrar su iteración agregando un bloque breve en `PROGRESS.md`:

```markdown
## Fase X — Iteración N (<Agente: Antigravity | OpenCode/DeepSeek>)
- **Tarea:** <texto exacto de TASKS.md>
- **Rama / Commit:** `<rama>` @ `<hash>`
- **Cambios clave:**
  - <archivo> (<líneas> líneas): <resumen>
- **Verificación:** `npm run verify` en verde (`tsc`, `vite build`, X/X tests E2E).
- **Notas para el siguiente agente:** <riesgos, ideas de pulido o siguiente tarea recomendada>
```

---

## 7. Prompts Listos para Arrancar Cada Agente

### Prompt para OpenCode (DeepSeek u otro modelo)
> Lee `AGENT_LOOP.md`, `COLLABORATION.md`, `ARCHITECTURE.md`, `PROGRESS.md` y `TASKS.md`.
> Toma exactamente **una** tarea pendiente de mayor prioridad marcada `[OC]` (o la siguiente pendiente si no hay etiquetas).
> Lee solo los archivos necesarios, implementa el cambio de forma modular (ningún archivo en `src/` > 300 líneas, cero `any`/`@ts-ignore`, parámetros data-driven en `src/data/levels.ts`).
> Añade o actualiza un test Playwright en `tests/smoke.spec.ts` verificando la nueva mecánica sin errores JS.
> Ejecuta `npm run verify`. Si pasa todo, actualiza `TASKS.md` y `PROGRESS.md` con la plantilla de handoff y haz 1 commit limpio. Si falla tras 4 intentos, revierte y documenta el bloqueo en `PROGRESS.md`.

### Prompt para Antigravity (Auditoría e Integración)
> Lee `COLLABORATION.md`, `PROGRESS.md`, `TASKS.md` y revisa los últimos commits en `git log -n 5 --stat`.
> Audita el código reciente (calidad, ≤300 líneas, limpieza en `SHUTDOWN`, *game feel*, estabilidad de E2E), corrige cualquier fricción o deuda técnica, valida `npm run verify` en verde y prepara/etiqueta las próximas tareas `[OC]` y `[AG]` en `TASKS.md`.

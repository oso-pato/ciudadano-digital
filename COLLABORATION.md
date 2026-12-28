# Protocolo de Colaboración Multi-Agente — Ciudadano Digital

> **Excepción para Markdown.** Esta regla se aplica a todo el protocolo, incluidos los prompts, la auditoría y la integración. Si el cambio completo solo afecta archivos `.md`, basta revisar el diff. Omite `npm run verify`, typecheck, build y pruebas. Si hay algún archivo de otro tipo, sigue la verificación habitual.


Este documento define cómo colaboran **cuatro agentes de IA** sobre este repositorio sin pisarse cambios, sin degradar la arquitectura y manteniendo `main` siempre jugable y en verde:

- **Agente 1 — Antigravity (Arquitecto, Director de Game Feel y Auditor)**
- **Agente 2 — OpenCode + DeepSeek / otros modelos (Builder / Worker de Iteraciones)**
- **Agente 3 — Hermes Agent (Worker de Iteraciones y QA)**
- **Agente 4 — Codex (Ingeniero Senior de Revisión de Niveles, Refactor y Mecánicas Avanzadas)**

Todos los agentes deben cumplir además las reglas base de [AGENT_LOOP.md](./AGENT_LOOP.md) y respetar la arquitectura de [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 1. División de Roles

| Responsabilidad | Antigravity (Arquitecto / Auditor) | OpenCode (DeepSeek / Worker) | Hermes Agent (Worker / QA) | Codex (Senior Refactor & Gameplay) |
|---|---|---|---|---|
| **Diseño y contratos** (`GAME_DESIGN.md`, `src/types/game.ts`) | Define interfaces, contratos de `LevelDefinition`, `GameDebugState` y criterios de aceptación | Consume los contratos; solo extiende campos opcionales si la tarea lo pide | Consume los contratos; no cambia interfaces transversales sin documentarlo | Extiende contratos aditivos (`src/types/minibus.ts`, helpers de tipos) sin romper campos existentes |
| **Implementación de features acotadas** (esbirros, trampas, nuevos niveles, HUD, tests) | Implementa sistemas complejos o transversales | Ejecuta el loop 1 tarea = 1 commit de forma rápida y económica | Toma tareas `[HERMES]` del backlog, implementa una mejora acotada y deja evidencia verificable | Revisa y eleva niveles existentes (Niveles 1–2) y escala mecánicas/dificultad complejas (Nivel 5) |
| **Arte, VFX, audio y *game feel*** | Diseña dirección visual, pulido de físicas, *juice* y auditoría con capturas Playwright | Reutiliza `GameJuice.ts`, `SoundFX.ts` y genera texturas procedurales siguiendo el patrón | Reutiliza los sistemas existentes y prioriza mejoras testeables sin romper estilo procedural | Pule contraste, telegrafiado, feedback visual/audio y ritmo speedrun con módulos `*FX.ts` dedicados |
| **Calidad y refactor** | Audita cada 3–4 commits, corrige bugs complejos, aprueba e integra ramas a `main` | Mantiene archivos ≤300 líneas, limpia timers/listeners y entrega `npm run verify` en verde | Mantiene archivos ≤300 líneas, limpia timers/listeners, ejecuta `npm run verify` y reporta límites pendientes | Refactoriza preventivamente archivos al límite de 300 líneas (`MinibusStage.ts`, `RegistrySealBoss.ts`) y blinda limpieza en `SHUTDOWN` |
| **Pruebas E2E (`tests/`)** | Define estructura de pruebas y estabilidad general | Añade al menos 1 caso Playwright por cada mecánica o nivel nuevo | Añade o actualiza cobertura Playwright para cada cambio observable y verifica ausencia de errores JS | Añade tests deterministas guiados por reloj del juego cubriendo nuevas mecánicas, dificultad progresiva y reinicios con `R` |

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
git worktree add ../ciudadano-digital-opencode -b agent/opencode/fase4-nivel5
git worktree add ../ciudadano-digital-hermes   -b agent/hermes/nivel1-hud
git worktree add ../ciudadano-digital-codex    -b agent/codex/niveles-1-2
```

- **Antigravity (`[AG]`):** trabaja en `/ciudadano-digital` (rama `main` o `agent/antigravity/<tema>`, `PLAYWRIGHT_PORT=4173`).
- **OpenCode (`[OC]`):** trabaja en `../ciudadano-digital-opencode` (rama `agent/opencode/<tema>`, `PLAYWRIGHT_PORT=4174`).
- **Hermes Agent (`[HERMES]`):** trabaja en `../ciudadano-digital-hermes` (rama `agent/hermes/<tema>`, `PLAYWRIGHT_PORT=4175`); nunca debe compartir *worktree* con otro agente durante edición.
- **Codex (`[CODEX]`):** trabaja en `../ciudadano-digital-codex` (rama `agent/codex/<tema>`, `PLAYWRIGHT_PORT=4176`); usa su propio *worktree* cuando trabaje en paralelo con otros agentes.
- **Regla anti-conflictos:** Asigna áreas disjuntas cuando corran en paralelo:
  - Ejemplo válido: Codex refina Niveles 1–2 o expande el Nivel 5 (`Minibus*`); OpenCode adapta `MenuScene` o crea Nivel 6; Hermes pule onboarding/QA de Nivel 4; Antigravity diseña controles táctiles Mobile-First o audita.
  - Evita que dos agentes modifiquen `src/scenes/LevelScene.ts` o `src/data/levels.ts` al mismo tiempo salvo cambios mínimos y acordados.
- **Integración:** Antigravity revisa el diff de la rama de OpenCode, Hermes o Codex, corre `npm run verify` tras el *merge* y elimina el *worktree* al terminar:

```bash
git merge --no-ff agent/codex/niveles-1-2
npm run verify
git worktree remove ../ciudadano-digital-codex
git branch -d agent/codex/niveles-1-2
```

---

## 3. Etiquetas de Coordinación en `TASKS.md`

Para que los cuatro agentes sepan qué tomar sin duplicar trabajo, se usan etiquetas al inicio de cada ítem en `TASKS.md`:

- `[ ] [OC]` — Tarea lista para **OpenCode (DeepSeek)**: bien acotada, data-driven, con criterio claro.
- `[ ] [AG]` — Tarea reservada para **Antigravity**: arquitectura, arte/UX complejo, refactor mayor o auditoría.
- `[ ] [HERMES]` — Tarea lista para **Hermes Agent**: mejora acotada con criterio observable y cobertura verificable.
- `[ ] [CODEX]` — Tarea lista para **Codex**: revisión profunda de niveles, refactor preventivo (≤300 líneas) y sistemas/mecánicas avanzadas.
- `[~] [OC]` / `[~] [AG]` / `[~] [HERMES]` / `[~] [CODEX]` — En progreso por ese agente (evita que otro la tome).
- `[x] [REVIEW]` — Implementada con la revisión documental o la verificación correspondiente, pendiente de auditoría visual/técnica por Antigravity.
- `[x]` — Completada, verificada e integrada en `main`.
- `[!] [BLOCKED]` — Bloqueada tras 4 intentos (motivo documentado en `PROGRESS.md`).

Si una tarea no tiene etiqueta, cualquiera puede tomarla siguiendo el orden de prioridad de `TASKS.md`.

---

## 4. Ritmo Recomendado: Ciclo 3 + 1

1. **Bloque de construcción (3 iteraciones — OpenCode, Hermes y Codex):**
   - Cada agente toma exactamente 1 tarea marcada con su etiqueta (`[OC]`, `[HERMES]` o `[CODEX]`) por iteración, respetando el orden de prioridad indicado en `TASKS.md`.
   - Respeta estrictamente el límite de **≤300 líneas** por archivo en `src/`.
   - Ejecuta `npm run verify` (`typecheck && build && test:changed`, solo pruebas de los últimos cambios).
   - Commitea con prefijo obligatorio de agente y modelo (`[OC/<modelo>]`, `[HERMES/<modelo>]`, `[CODEX/<modelo>]`; Antigravity usa `[AG/<modelo>]`) y anota el resumen en `PROGRESS.md`.
2. **Ronda de auditoría y diseño (1 iteración — Antigravity):**
   - Revisa `git log` y diffs de los últimos 3 commits de OpenCode, Hermes y Codex.
   - Verifica calidad visual (capturas Playwright), *game feel* (incluyendo jugabilidad **mobile-first de 2–3 botones**), estabilidad de tests y deuda técnica.
   - Revisa la sección `## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)` de `TASKS.md` y promueve las mejores propuestas a tareas `[ ] [OC]`, `[ ] [HERMES]`, `[ ] [CODEX]` o `[ ] [AG]`.
   - Refactoriza si algún archivo roza las 300 líneas o hay lógica duplicada.
   - Diseña y etiqueta las siguientes tareas `[OC]`, `[HERMES]` y `[CODEX]` en `TASKS.md` con contratos claros en `src/types/game.ts` / `src/types/minibus.ts`.

---

## 5. Contratos Compartidos (No Romper Nunca)

1. **`npm run verify` obligatorio para código/tests/assets:** Ningún cambio en `src/`, `tests/`, `public/` o configuración entra a `main` si falla TypeScript, Vite o las pruebas Playwright de los últimos cambios (`npm run test:changed`). No se ejecuta la suite completa en cada iteración; `npm run verify:full` se reserva para auditorías globales o releases. **Excepción (solo documentación):** cuando una tarea modifique únicamente archivos `.md` (sin tocar código, assets ni tests), **no hace falta ejecutar Playwright**; basta validar `git status` / `git diff` y hacer el commit `docs(...)` correspondiente.
2. **Tamaño máximo:** Ningún archivo en `src/` puede superar **300 líneas**. Si crece, extrae un helper (`*FX.ts`, `*Builders.ts`, `*Telemetry.ts`).
3. **Zero hacks:** Prohibido `@ts-ignore`, `@ts-nocheck`, `any` sin justificación o desactivar/suavizar tests para "hacerlos pasar".
4. **Data-driven primero:** Parámetros de niveles, tiempos de medalla, enemigos y bosses van en `src/data/levels.ts` (o `src/data/levelDefs/*.ts`), no hardcodeados en escenas.
5. **Compatibilidad de `window.__GAME_DEBUG__`:** Nunca eliminar ni renombrar campos existentes en `GameDebugState`; solo añadir campos opcionales si nuevos tests los necesitan.
6. **Limpieza en `SHUTDOWN`:** Todo listener en `scene.events` / `game.events`, *tween* o recurso auxiliar debe limpiarse al reiniciar (`R`) o cambiar de escena.
7. **Límite de reintentos:** Máximo **4 intentos** por tarea. Si al 4º intento falla `npm run verify`, hacer `git reset --hard HEAD && git clean -fd`, documentar el bloqueo en `PROGRESS.md` y escalar la tarea a `[AG]`.
8. **Prefijo de agente y modelo en commits:** Todos los commits llevan `[AG/<modelo>]`, `[OC/<modelo>]`, `[HERMES/<modelo>]` o `[CODEX/<modelo>]` indicando el agente y modelo activo, seguido del tipo convencional (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). Ejemplos:
   - `[AG/Gemini-4-Neon] feat(speedrun): ...`
   - `[OC/deepseek-v4.1-flash-free] feat(nivel3): ...`
   - `[HERMES/Nous-Welcome] feat(nivel1): ...`
   - `[CODEX/gpt-5.4-codex] feat(nivel5): ...`
   Incluye los cambios de `TASKS.md` y `PROGRESS.md` dentro del **mismo commit atómico** (evita commits secundarios solo para anotar el hash). Usa `PLAYWRIGHT_PORT=4174` (OpenCode), `PLAYWRIGHT_PORT=4175` (Hermes) o `PLAYWRIGHT_PORT=4176` (Codex) cuando corras Playwright en paralelo en otro *worktree*.

---

## 6. Plantilla de Handoff en `PROGRESS.md`

Cada agente debe cerrar su iteración agregando un bloque breve en `PROGRESS.md` dentro del mismo commit de su tarea:

```markdown
## Fase X — Iteración N (<Agente: Antigravity/<modelo> | OpenCode/<modelo> | Hermes/<modelo> | Codex/<modelo>>)
- **Tarea:** <texto exacto de TASKS.md>
- **Rama / Commit:** `<rama>` (`[<PREFIJO>/<modelo>] <tipo>(<scope>): <resumen>`)
- **Cambios clave:**
  - <archivo> (<líneas> líneas): <resumen>
- **Verificación:** Revisión del diff si solo cambia Markdown. Para otros cambios, `npm run verify` en verde (`tsc`, `vite build`, X/X tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** <riesgos, ideas de pulido o siguiente tarea recomendada>
```

---

## 7. Prompts Listos para Arrancar Cada Agente

### Prompt para OpenCode (DeepSeek u otro modelo)
> Lee `AGENTS.md`, `AGENT_LOOP.md`, `COLLABORATION.md`, `ARCHITECTURE.md`, `PROGRESS.md` y `TASKS.md`.
> Ejecuta `git status` y `git log -n 5 --oneline` para verificar estado limpio.
> Toma exactamente **una** tarea pendiente de mayor prioridad marcada `[ ] [OC]` (o la siguiente `[ ]` sin etiqueta si no hay `[OC]`).
> Lee solo los archivos necesarios, implementa el cambio de forma modular (ningún archivo en `src/` > 300 líneas, cero `any`/`@ts-ignore`, parámetros data-driven en `src/data/levels.ts` o `src/data/levelDefs/`, limpieza en `SHUTDOWN`).
> Añade o actualiza un test Playwright en `tests/` verificando la nueva mecánica sin `console.error` ni `pageerror`.
> Ejecuta `PLAYWRIGHT_PORT=4174 npm run verify` (o `npm run verify` si trabajas solo en `main`). Si pasa todo, marca la tarea `[x] [REVIEW]` en `TASKS.md`, añade 1–2 propuestas `[PROPUESTA][OC/<modelo>]`, registra el handoff en `PROGRESS.md` y haz **1 único commit atómico** con prefijo obligatorio `[OC/<modelo>] <tipo>(<scope>): <resumen>`. Si falla tras 4 intentos, revierte (`git reset --hard HEAD && git clean -fd`) y documenta `[!] [BLOCKED]` en `PROGRESS.md`.

### Prompt para Hermes Agent (`[HERMES]`)
> Lee `AGENTS.md`, `AGENT_LOOP.md`, `COLLABORATION.md`, `ARCHITECTURE.md`, `PROGRESS.md` y `TASKS.md`.
> Ejecuta `git status` y `git log -n 5 --oneline` para verificar estado limpio.
> Toma exactamente **una** tarea pendiente de mayor prioridad marcada `[ ] [HERMES]` (o la siguiente `[ ]` sin etiqueta si no hay `[HERMES]`).
> Lee solo los archivos necesarios según `ARCHITECTURE.md`, implementa una mejora limpia, modular y verificable (ningún archivo en `src/` > 300 líneas, cero `any`/`@ts-ignore`, telemetría estrictamente aditiva en `window.__GAME_DEBUG__`, limpieza en `SHUTDOWN`).
> Añade o actualiza un test Playwright en `tests/` cubriendo el cambio observable y fallando ante cualquier `console.error` o `pageerror`.
> Verifica `wc -l $(find src -name '*.ts')` y ejecuta `PLAYWRIGHT_PORT=4175 npm run verify` (o `npm run verify` si trabajas solo en `main`).
> Si pasa todo, marca la tarea `[x] [REVIEW]` en `TASKS.md`, añade 1–2 propuestas concretas con formato `- [PROPUESTA][HERMES/<modelo>] (<área>): <descripción>` en `TASKS.md`, agrega tu bloque de handoff en `PROGRESS.md` y crea **1 único commit atómico** con el prefijo obligatorio `[HERMES/<modelo>] <tipo>(<scope>): <resumen>` (ej.: `[HERMES/Nous-Welcome] feat(nivel1): ...`).
> Si falla tras 4 intentos, ejecuta `git reset --hard HEAD && git clean -fd`, marca la tarea `[!] [BLOCKED]` y documenta el motivo en `PROGRESS.md`.

### Prompt para Codex (`[CODEX]`)
> Lee `AGENTS.md`, `AGENT_LOOP.md`, `COLLABORATION.md`, `ARCHITECTURE.md`, `PROGRESS.md` y `TASKS.md`.
> Ejecuta `git status` y `git log -n 5 --oneline` para verificar estado limpio.
> Toma exactamente **una** tarea pendiente marcada `[ ] [CODEX]` respetando el orden estricto de prioridad en `TASKS.md`: **Fase 4B — Prioridades 1 a 4 del Nivel 5** (sprites del Ciudadano Digital en minibús, trabas burocráticas y coimas de tránsito, malas carreteras y cervezas Paceña/Huari con patinaje, tráfico móvil rival y balance).
> Diseña con rigor de ingeniería senior: refactoriza preventivamente cualquier archivo cercano a 300 líneas (`MinibusRun.ts` en 274 líneas, `MinibusStage.ts`, `src/types/game.ts`) en helpers cohesivos (`*FX.ts`, `*RoadBuilder.ts`, `*Hazards.ts`, `*Traffic.ts`), mantén cero `any`/`@ts-ignore`, configuración 100% data-driven en `src/data/levelDefs/minibus.ts`, sprites con *fallback* procedural garantizado en `MinibusTextures.ts`, telemetría estrictamente aditiva en `window.__GAME_DEBUG__` (`src/types/minibus.ts`), limpieza total en `SHUTDOWN` y controles de Nivel 5 estrictamente limitados a los 3 botones (`IZQ`, `DER`, `TURBO/BOCINA`).
> Añade o amplía pruebas Playwright deterministas en `tests/` verificando las mejoras y reinicio limpio con `R` sin `console.error` ni `pageerror`, preservando todas las rutas E2E existentes.
> Verifica `wc -l $(find src -name '*.ts')` (todos ≤300 líneas) y ejecuta `PLAYWRIGHT_PORT=4176 npm run verify` (o `npm run verify` si trabajas solo en `main`).
> Si pasa todo, marca la tarea `[x] [REVIEW]` en `TASKS.md`, añade 1–2 propuestas concretas con formato `- [PROPUESTA][CODEX/<modelo>] (<área>): <descripción>` en `TASKS.md`, agrega tu bloque de handoff en `PROGRESS.md` y crea **1 único commit atómico** con el prefijo obligatorio `[CODEX/<modelo>] <tipo>(<scope>): <resumen>` (ej.: `[CODEX/gpt-5.4-codex] feat(nivel5): ...`).
> Si falla tras 4 intentos, ejecuta `git reset --hard HEAD && git clean -fd`, marca la tarea `[!] [BLOCKED]` y documenta el motivo en `PROGRESS.md`.

### Prompt para Antigravity (Auditoría e Integración)
> Lee `AGENTS.md`, `COLLABORATION.md`, `PROGRESS.md`, `TASKS.md` y revisa los últimos commits en `git log -n 5 --stat`.
> Audita el código reciente de `[OC]`, `[HERMES]` y `[CODEX]` (calidad, ≤300 líneas, limpieza en `SHUTDOWN`, *game feel*, estabilidad de E2E), corrige cualquier fricción o deuda técnica, valida `npm run verify` en verde, promueve buenas propuestas y etiqueta las próximas tareas `[OC]`, `[HERMES]`, `[CODEX]` y `[AG]` en `TASKS.md`. Commitea con prefijo `[AG/<modelo>] <tipo>(<scope>): <resumen>`.

## Editor · Ciclo local de Grok y arte de Gemini

Grok atiende `[ ] [GROK]` en `agent/grok/editor` con Playwright en 4177. Gemini atiende A1–A4 en `agent/ag/arte-editor` con 4173. Cada uno trabaja en su propia copia. Revisar e integrar los commits por separado. Ningún agente del ciclo publica cambios.

Para iniciar el ciclo desde el worktree de Grok con las dependencias instaladas y la CLI autenticada, ejecutar lo siguiente en una sesión de usuario con systemd.

```sh
systemd-run --user --collect --unit=ciudadano-grok-editor --working-directory="$PWD" --setenv="PATH=$PATH" /bin/bash scripts/grok-editor-loop.sh
journalctl --user -u ciudadano-grok-editor -f
systemctl --user stop ciudadano-grok-editor
```

El primer comando inicia el servicio, el segundo muestra el registro y el tercero lo detiene. Es un servicio transitorio de usuario. Cada vuelta consume cuota de Grok. Espera diez minutos entre entregas y se detiene ante errores, cambios pendientes o una entrega sin un único commit de Grok. Revisar el registro y el estado del árbol antes de reiniciarlo.

### Ciclo de Gemini para el gestor de sprites

En el worktree de `agent/ag/arte-editor`, con `agy` autenticado, iniciar el servicio con el primer comando. El segundo consulta la actividad y el tercero lo detiene.

```sh
systemd-run --user --collect --unit=ciudadano-gemini-sprites --working-directory="$PWD" --setenv="PATH=$PATH" /bin/bash scripts/gemini-sprites-loop.sh
journalctl --user -u ciudadano-gemini-sprites -f
systemctl --user stop ciudadano-gemini-sprites
```

Cada vuelta consume cuota de Gemini Helium Medium. El agente edita el gestor y las pruebas. El script comprueba el alcance, repite `npm run verify` en el puerto 4173 y crea un commit local si todo pasa. Espera diez minutos antes de la siguiente tarea S. Si la cola se agota, Gemini propone una mejora observable y la implementa. Ante un fallo, el trabajo se conserva para revisión. Ambos servicios son transitorios y las ramas se integran por separado.

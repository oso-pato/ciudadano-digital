# Reglas del Loop Autónomo (Para Agentes en VPS)

Si un agente autónomo ejecuta iteraciones en bucle sobre este proyecto, **debe cumplir estrictamente estas reglas** para evitar romper el juego o degradar la arquitectura:

## 1. Flujo por Iteración (1 Tarea = 1 Commit)
1. Ejecuta `git status` y `git log -n 5 --oneline` para confirmar el árbol limpio. Lee `PROGRESS.md` y `TASKS.md` y toma **exactamente una** tarea pendiente `[ ]` de mayor prioridad que coincida con tu etiqueta (`[OC]`, `[HERMES]`, `[CODEX]` `[GROK]` o `[AG]`, o la siguiente `[ ]` sin etiqueta).
2. Lee solo los archivos involucrados en esa tarea (consulta `ARCHITECTURE.md` para ubicarlos).
3. Implementa el cambio de forma limpia y modular, verificando el límite de 300 líneas (`wc -l $(find src -name '*.ts')`).
4. Si el cambio solo afecta archivos `.md`, revisa el diff y pasa al punto 5 sin ejecutar typecheck, build, pruebas ni `npm run verify`. Si incluye cualquier otro archivo, ejecuta la verificación obligatoria:
   ```bash
   npm run verify
   ```
   (`npm run typecheck && npm run build && npm run test:changed`, solo las pruebas de los últimos cambios; usa `PLAYWRIGHT_PORT=4174` para OpenCode, `PLAYWRIGHT_PORT=4175` para Hermes o `PLAYWRIGHT_PORT=4176` para Codex si corres en *worktrees* paralelos). No ejecutes la suite completa en cada iteración; `npm run verify:full` queda solo para auditorías globales o releases.
5. **Si pasa todo:**
   - Marca la tarea como `[x] [REVIEW]` en `TASKS.md` (o `[x]` tras auditoría `[AG]`).
   - Añade **1–2 propuestas concretas** en `## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)` de `TASKS.md` con formato `- [PROPUESTA][<PREFIJO>/<modelo>] (<área>): <descripción>` (por ejemplo `[HERMES/Nous-Welcome]`, `[OC/deepseek-v4.1-flash-free]` o `[CODEX/gpt-5.4-codex]`).
   - Anota el bloque de handoff en `PROGRESS.md` siguiendo la plantilla de `COLLABORATION.md`.
   - Haz `git add -A` y crea **1 único commit atómico** (incluyendo `TASKS.md` y `PROGRESS.md`) con el prefijo obligatorio de tu agente y modelo activo:
     - Antigravity: `[AG/<modelo>] <tipo>(<scope>): <resumen>`
     - OpenCode: `[OC/<modelo>] <tipo>(<scope>): <resumen>`
     - Hermes Agent: `[HERMES/<modelo>] <tipo>(<scope>): <resumen>` (ej.: `[HERMES/Nous-Welcome] feat(nivel1): ...`)
     - Grok: `[GROK/<modelo>] <tipo>(<scope>): <resumen>`
     - Codex: `[CODEX/<modelo>] <tipo>(<scope>): <resumen>` (ej.: `[CODEX/gpt-5.4-codex] feat(nivel5): ...`)
   - Finaliza la iteración para reiniciar con contexto fresco.
6. **Si falla:**
   - En el ciclo de Grok del editor, tras cuatro intentos conservar el trabajo y detener el proceso para revisión. Omitir las instrucciones de descarte y salto de tarea que siguen.
   - Lee el error exacto de TypeScript, Vite o Playwright y corrígelo.
   - Máximo **4 intentos** por tarea. Si al intento 4 sigue fallando:
     - Ejecuta `git reset --hard HEAD` y `git clean -fd`.
     - Marca la tarea `[!] [BLOCKED]` en `TASKS.md`, documenta el bloqueo en `PROGRESS.md` y salta a la siguiente tarea independiente.

## 2. Reglas de Calidad de Código
- **Cero errores de TypeScript:** No uses `@ts-ignore`, `@ts-nocheck` ni `any` sin justificación.
- **Límite de tamaño:** Ningún archivo en `src/` debe superar las **300 líneas**. Si crece más, divide responsabilidades en helpers o subclases.
- **Data-driven primero:** Geometría de niveles, tiempos objetivo y parámetros de enemigos deben ir en `src/data/levels.ts`, no hardcodeados dentro de `LevelScene.ts`.
- **Sin assets externos rotos:** Toda textura nueva debe generarse en `src/assets/TextureFactory.ts` salvo que el asset binario exista y se verifique su carga en Playwright.
- **Mantener `window.__GAME_DEBUG__`:** Nunca elimines ni rompas los campos existentes de `GameDebugState`; puedes añadir nuevos campos si agregas tests que los usen.
- **Limpieza de timers/listeners:** En Phaser, limpia cualquier evento en `scene.events` o `game.events` al apagar/reiniciar la escena (`SHUTDOWN`) para evitar fugas de memoria o duplicación de callbacks al pulsar `R`.

## 3. Reglas de Verificación con Playwright
- Cada nueva mecánica importante o nuevo nivel debe añadir un caso en `tests/smoke.spec.ts` (o un nuevo spec en `tests/`).
- Todo test debe fallar si ocurre cualquier `console.error` o `pageerror` en el navegador.

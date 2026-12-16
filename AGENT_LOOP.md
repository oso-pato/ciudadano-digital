# Reglas del Loop Autónomo (Para Agentes en VPS)

Si un agente autónomo ejecuta iteraciones en bucle sobre este proyecto, **debe cumplir estrictamente estas reglas** para evitar romper el juego o degradar la arquitectura:

## 1. Flujo por Iteración (1 Tarea = 1 Commit)
1. Lee `PROGRESS.md` y `TASKS.md`. Toma **exactamente una** tarea pendiente `[ ]` de mayor prioridad.
2. Lee solo los archivos involucrados en esa tarea (consulta `ARCHITECTURE.md` para ubicarlos).
3. Implementa el cambio de forma limpia y modular.
4. Ejecuta la verificación obligatoria:
   ```bash
   npm run verify
   ```
   (`npm run typecheck && npm run build && npm run test:e2e`)
5. **Si pasa todo:**
   - Marca la tarea como `[x]` en `TASKS.md`.
   - Añade **1–2 propuestas concretas** en `## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)` de `TASKS.md` (especialmente al iterar sobre Nivel 1 y Nivel 2: jugabilidad móvil de 2–3 botones, mejora visual de trampas/sprites o pulido speedrun) para futuras tareas.
   - Anota brevemente qué se hizo en `PROGRESS.md`.
   - Haz `git add -A` y crea 1 commit con uno de los prefijos obligatorios: `[AG/<modelo>]`, `[OC/<modelo>]` o `[HERMES/<modelo>]`, seguido de `feat/fix: <resumen>`.
   - Finaliza la iteración para reiniciar con contexto fresco.
6. **Si falla:**
   - Lee el error exacto de TypeScript, Vite o Playwright y corrígelo.
   - Máximo **4 intentos** por tarea. Si al intento 4 sigue fallando:
     - Ejecuta `git reset --hard HEAD` y `git clean -fd`.
     - Documenta el bloqueo en `PROGRESS.md` y salta a la siguiente tarea independiente.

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

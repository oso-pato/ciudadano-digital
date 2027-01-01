# AGENTS.md — Ciudadano Digital

Instrucciones operativas para agentes de código (**OpenCode / DeepSeek, Antigravity, Hermes Agent, Grok y Codex**) trabajando en este repositorio.

## Documentación obligatoria antes de tocar código
1. [COLLABORATION.md](./COLLABORATION.md) — Protocolo multi-agente (roles `[OC]` / `[AG]` / `[HERMES]` / `[CODEX]`, git worktrees, puertos Playwright, ciclo 3+1, handoff y prompts listos).
2. [AGENT_LOOP.md](./AGENT_LOOP.md) — Reglas estrictas del loop autónomo (1 tarea = 1 commit atómico, máx. 4 intentos).
3. [ARCHITECTURE.md](./ARCHITECTURE.md) — Mapa actualizado de módulos y contratos clave.
4. [TASKS.md](./TASKS.md) y [PROGRESS.md](./PROGRESS.md) — Backlog priorizado por agente y bitácora actual.

## Comandos esenciales
- Desarrollo local: `npm run dev`
- Typecheck estricto: `npm run typecheck`
- Build producción: `npm run build`
- Pruebas E2E Playwright (últimos cambios): `npm run test:changed`
- Pruebas E2E Playwright (suite completa opcional): `npm run test:e2e`
- **Verificación obligatoria para commits que incluyan archivos distintos de `.md`:** `npm run verify` (`check:rules && typecheck && build && test:changed`).
  - **Regla de pruebas rápidas (solo cambios hechos):** `test:changed` ejecuta **únicamente** los archivos `tests/*.spec.ts` modificados o añadidos en el cambio actual (y si no se tocó ningún spec, solo el spec puntual del dominio afectado). **No** ejecutes `npm run test:e2e` ni `npm run verify:full` en iteraciones normales; resérvalos solo para releases o cuando el usuario lo pida explícitamente.
  - Para lógica pura (protocolo, servidor, stats, física), prioriza pruebas unitarias sin abrir navegador (sin usar el fixture `page` de Playwright), ya que corren en milisegundos.
  - Usa `PLAYWRIGHT_PORT=4174` para OpenCode, `PLAYWRIGHT_PORT=4175` para Hermes, `PLAYWRIGHT_PORT=4176` para Codex o `PLAYWRIGHT_PORT=4177` para Grok si trabajas en *worktrees* paralelos.
- **Solo Markdown:** Si todos los archivos del cambio son `.md`, basta revisar el diff. Omite `npm run verify`, typecheck, build y pruebas. Esta excepción también aplica a la integración.

## Reglas no negociables
- **Tamaño de archivo:** Ningún archivo en `src/` puede superar **300 líneas**. Divide lógica en helpers (`*FX.ts`, `*Builders.ts`, `*Telemetry.ts`).
- **TypeScript estricto:** Cero errores de `tsc`, sin `@ts-ignore`, `@ts-nocheck` ni `any` sin justificación.
- **Data-driven primero:** Geometría de niveles, tiempos objetivo, enemigos y parámetros de bosses van en `src/data/levels.ts` (o `src/data/levelDefs/*.ts`).
- **Texturas 100% procedurales:** Toda textura nueva debe generarse en `src/assets/TextureFactory.ts` o `src/assets/WorldTextures.ts` (o existir como binario verificado en Playwright).
- **Telemetría E2E:** Nunca elimines ni renombres campos existentes de `window.__GAME_DEBUG__` (`GameDebugState`); solo agrega campos opcionales cuando añadas tests.
- **Limpieza en Phaser:** Desuscribe eventos (`scene.events`, `game.events`) y destruye objetos auxiliares en `SHUTDOWN` para evitar fugas al reiniciar con `R`.
- **Prefijo obligatorio en commits:** Todo commit debe iniciar con `[AG/<modelo>]` (Antigravity), `[OC/<modelo>]` (OpenCode), `[HERMES/<modelo>]` (Hermes Agent), `[GROK/<modelo>]` (Grok) o `[CODEX/<modelo>]` (Codex), indicando el modelo activo, seguido del tipo convencional (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). Ejemplos:
  - `[AG/Gemini-4-Neon] feat(speedrun): ...`
  - `[OC/deepseek-v4.1-flash-free] feat(nivel3): ...`
  - `[HERMES/Nous-Welcome] feat(nivel1): ...`
  - `[CODEX/gpt-5.4-codex] feat(nivel5): ...`
  Incluye la actualización de `TASKS.md` y `PROGRESS.md` en el **mismo commit atómico** (sin commits extra solo para enlazar hashes).
- **Tests E2E:** Toda mecánica importante o nivel nuevo requiere cobertura en `tests/smoke.spec.ts` (o nuevo `tests/*.spec.ts`) fallando ante cualquier `console.error` o `pageerror`.

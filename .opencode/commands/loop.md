---
description: Ejecuta una iteración del loop colaborativo tomando 1 tarea [OC] de TASKS.md
---
Sigue estrictamente `COLLABORATION.md` y `AGENT_LOOP.md` en tu rol de **OpenCode Builder (`[OC]`)**:

1. Ejecuta `git status` y `git log -n 5 --oneline` para confirmar estado limpio.
2. Lee `PROGRESS.md` y `TASKS.md`. Toma **exactamente una** tarea pendiente `[ ] [OC]` de mayor prioridad (o la siguiente `[ ]` sin etiqueta si no hay `[OC]`).
3. Lee únicamente los archivos involucrados según `ARCHITECTURE.md`.
4. Implementa la solución de forma limpia, modular y data-driven:
   - Ningún archivo en `src/` puede superar **300 líneas** (verifícalo con `wc -l $(find src -name '*.ts')`).
   - Cero `@ts-ignore`, `@ts-nocheck` o `any` sin justificación.
   - Limpia listeners/timers en `SHUTDOWN`.
   - Mantén intactos todos los campos existentes de `window.__GAME_DEBUG__`.
5. Añade o actualiza un test E2E en `tests/smoke.spec.ts` (o nuevo spec en `tests/`) que verifique la nueva mecánica sin `console.error` ni `pageerror`.
6. Ejecuta `npm run verify` (`typecheck`, `build` y `test:changed`: solo las pruebas de los últimos cambios).
   - **Si pasa todo:** marca la tarea en `TASKS.md` como `[x] [REVIEW]`, agrega **1–2 sugerencias concretas** en la sección `## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)` de `TASKS.md` (enfocadas en jugabilidad móvil de 2–3 botones, mejora visual de trampas o pulido de los primeros escenarios), registra el handoff en `PROGRESS.md` usando la plantilla de `COLLABORATION.md`, y haz `git add -A && git commit -m "[OC/<modelo-activo>] feat/fix(<scope>): <resumen>"` (por ejemplo `[OC/deepseek-v4.1-flash-free] feat(nivel3): ...`).
   - **Si falla:** corrige hasta un máximo de **4 intentos**. Si al 4º intento sigue fallando, ejecuta `git reset --hard HEAD && git clean -fd`, marca la tarea `[!] [BLOCKED]` y documenta el bloqueo en `PROGRESS.md`.

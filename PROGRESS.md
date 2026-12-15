# Bitácora de Progreso (PROGRESS.md)

## Sesión Inicial
- **Estado:** Esqueleto de proyecto creado (documentación, tipos, texturas procedurales, niveles 1 y 2, entidades, escenas, HUD y smoke test Playwright).
- **Verificación inicial completada:**
  - Ejecutado `npm install` (19 paquetes instalados, 0 vulnerabilidades) y confirmado Chromium de Playwright disponible.
  - Corregido `tsconfig.json` (`"moduleDetection": true` -> `"moduleDetection": "force"`) para resolver error `TS5024`.
  - Validado `npm run verify` (`typecheck`, `build` y `playwright test`: 1/1 smoke test E2E en verde).
- **Siguiente paso pendiente (Fase 1):** Añadir tokens coleccionables de "Firma Digital / QR" en el Nivel 1 que reduzcan el cooldown del dash o descuenten `-0.5s` al cronómetro speedrun.

# Bitácora de Progreso (PROGRESS.md)

## Sesión Inicial
- **Estado:** Esqueleto de proyecto creado (documentación, tipos, texturas procedurales, niveles 1 y 2, entidades, escenas, HUD y smoke test Playwright).
- **Verificación inicial completada:**
  - Ejecutado `npm install` (19 paquetes instalados, 0 vulnerabilidades) y confirmado Chromium de Playwright disponible.
  - Corregido `tsconfig.json` (`"moduleDetection": true` -> `"moduleDetection": "force"`) para resolver error `TS5024`.
  - Validado `npm run verify` (`typecheck`, `build` y `playwright test`: 1/1 smoke test E2E en verde).
- **Tarea completada:** Añadir un segundo tipo de esbirro en Impuestos: **Cajero Impaciente** (empuja hacia atrás con onda de "Vuelva mañana")

## Iteración Actual
- **Mejora implementada:** Añadido efecto visual y de sonido para el ataque de congelamiento del Monstruo de Impuestos en TaxMonsterBoss.ts (partículas, emisores).
- **Mejora implementada:** Implementado efecto de hitstop y screen shake en impactos fuertes del jugador en Player.ts.
- **Mejora implementada:** Añadido efecto de sonido para el ataque de congelamiento del Monstruo de Impuestos en TaxMonsterBoss.ts (SoundFX).
- **Mejora implementada:** Envuelto `playFreezeAttack()` en try/catch para evitar fallos en Playwright headless.
- **Mejora implementada:** Añadido efecto visual y de sonido al jugador cuando es congelado por el Monstruo de Impuestos en Player.ts.
- **Mejora implementada:** Implementar animaciones de jugador (caminar, saltar, dash) en TextureFactory.ts.
- **Mejora implementada:** Añadido efecto de screen shake en el ataque de congelamiento del Monstruo de Impuestos (TaxMonsterBoss.ts) y sonido asociado en SoundFX.ts.
- **Mejora implementada:** Mejoradas animaciones de jugador (caminar, saltar, dash) en Player.ts para mayor fluidez visual.
- **Mejora implementada:** Implementado efecto de hitstop en ataques del Monstruo de Impuestos (TaxMonsterBoss.ts).
- **Mejora implementada:** Añadido efecto de sonido procedural para el hitstop del jugador en SoundFX.ts.
- **Bug resuelto:** Corregido freeze del juego al impactar disparos contra enemigos en Nivel 1 (Impuestos). El bug era causado por una implementación incorrecta de hitstop en LevelScene.ts que no se estaba ejecutando correctamente. Ahora el juego se mantiene estable tras impactos.
- **[BUG-HITSTOP-RESUELTO]**
- **Mejora implementada:** Añadido efecto visual (screen shake) al recibir daño del jugador para mejorar la sensación de impacto.
- **Mejora implementada:** Mejorada la animación de dash del jugador con efecto de partículas para mayor retroalimentación visual.

## Auditoría y Salto Integral Nivel 1 (Antigravity)
- **Arte y atmósfera (`src/assets/TextureFactory.ts`, `WorldTextures.ts`, `EnvironmentFactory.ts`):**
  - Creado fondo parallax burocrático de 3 capas (ventanales, tubos fluorescentes, archiveros, ventanillas, relojes, carteles satíricos como *"VENTANILLA 1: CERRADA"*, *"SISTEMA CAÍDO"*, *"VUELVA MAÑANA"* y marco de despacho del Boss).
  - Rediseñados sprites procedurales del jugador (`player`, `player_walk_1`, `player_walk_2`, `player_jump`, `player_dash`), Monstruo de Impuestos, tokens QR reales y proyectiles.
  - Corregidas texturas faltantes (`minion_cajero` y `enemy_push_wave`) que renderizaban cajas verdes rotas.
- **Mecánicas, jugabilidad y audio (`Player.ts`, `Minion.ts`, `TaxMonsterBoss.ts`, `LevelScene.ts`, `LevelBuilders.ts`, `SoundFX.ts`, `GameJuice.ts`):**
  - Implementadas plataformas temporales **"Plazo por Vencer"** (parpadean al pisarlas, desaparecen y reaparecen a los 2s).
  - Tokens QR ahora son data-driven en `levels.ts`, flotan sin conflicto de gravedad y otorgan `-0.5s` al cronómetro + reducción de cooldown de dash + texto flotante `"-0.5s ⚡ QR"`.
  - Corregido `SoundFX.ts` (antes silenciado siempre por `!window.__GAME_DEBUG__`) con síntesis Web Audio segura para Playwright.
  - Añadido *jump buffer*, ciclo de animación real de caminar/salto/dash, polvo al aterrizar, coraza de hielo real solo mientras estás congelado, onda expansiva móvil del Cajero Impaciente, Fase 2 (<50% HP) del Monstruo de Impuestos y medallas **Oro/Plata/Bronce** en `HudScene` y `MenuScene`.
  - Eliminado el bloqueo de controles de 150ms al impactar balas del jugador contra enemigos y refactorizados `LevelScene.ts` (294 líneas), `Player.ts` (288 líneas) y `TextureFactory.ts` (207 líneas) para cumplir 100% con el límite ≤300 líneas.
  - Limpiado `tests/smoke.spec.ts` para probar disparos reales (`KeyJ`) sin congelamiento.

## Fase 2 — Iteración 1: Sello-Tentáculo (Derechos Reales)
- **Tarea completada:** Mejorar el **Sello-Tentáculo** del Boss de Derechos Reales con telegrafiado claro en el suelo (zona roja pulsante 0.7s antes del impacto) y charco de tinta persistente por 3s.
- **Cambios clave:**
  - Añadido `RegistrySealConfig` data-driven (`telegraphMs: 700`, `inkPuddleDurationMs: 3000`, `inkPuddleWidth: 104`) en `src/types/game.ts` y `src/data/levels.ts`.
  - Creado `src/entities/bosses/SealSlamFX.ts` (164 líneas) para encapsular el telegrafiado en el suelo (zona roja pulsante, barra de llenado progresiva, columna guía vertical, etiqueta `⚠ SELLO`), impacto (`¡DENEGADO!`, partículas, *shockwave*, *screen shake*) y charcos de tinta persistentes de 3s con desvanecimiento limpio.
  - Refactorizado `src/entities/bosses/RegistrySealBoss.ts` (242 líneas) corrigiendo `depth` del boss/tentáculo, integrando `SealSlamFX`, limpieza en `SHUTDOWN` y VFX de daño/derrota.
  - Añadida textura procedural `boss_ink_puddle` en `src/assets/WorldTextures.ts` y SFX procedurales `playSealTelegraph()` / `playSealSlam()` en `src/audio/SoundFX.ts`.
  - Conectados charcos dinámicos al slow del jugador y telemetría debug (`bossState`, `bossTelegraphActive`, `bossInkPuddles`) en `src/scenes/LevelScene.ts` (298 líneas).
  - Añadido test E2E en `tests/smoke.spec.ts` verificando telegrafiado de 0.7s, aparición y persistencia/expiración de 3s del charco de tinta en Nivel 2.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 3/3 tests E2E Playwright sin errores JS).

## Fase 2 — Iteración 2: Requisito Faltante y Folio Verde (Derechos Reales)
- **Tarea completada:** Añadir ataque **Requisito Faltante** en Fase 2 (<50% HP): el Boss activa un escudo invulnerable hasta que el jugador destruye un "Folio Verde" en la arena.
- **Cambios clave:**
  - Extendido `RegistrySealConfig` (`folioMaxHp: 3`, `folioReshieldMs: 11000`, `folioSpawns`) y `GameDebugState` (`bossShielded`, `bossFolioActive`, `bossFolioHp`) en `src/types/game.ts` y `src/data/levels.ts`.
  - Creado `src/entities/bosses/GreenFolioShield.ts` (218 líneas) para el escudo invulnerable pulsante del Boss, el objetivo flotante **Folio Verde** con contador de HP, bloqueo con feedback (`¡ESCUDO! FALTA FOLIO VERDE`) y ruptura con partículas/*shockwave*.
  - Integrada Fase 2 (<50% HP) y re-invocación periódica del escudo en `src/entities/bosses/RegistrySealBoss.ts` (297 líneas), añadiendo textura `green_folio` en `src/assets/WorldTextures.ts` y SFX de escudo en `src/audio/SoundFX.ts`.
  - Extraído `src/scenes/LevelTelemetry.ts` (66 líneas) para mantener `src/scenes/LevelScene.ts` en 278 líneas y conectada la colisión `playerShots` <-> `folioGroup`.
  - Mejorada la respuesta de disparo en `src/entities/Player.ts` (293 líneas) incorporando `JustDown` junto a `isDown` para que pulsaciones breves nunca se pierdan entre frames.
  - Añadido test E2E completo en `tests/smoke.spec.ts` validando activación de Fase 2 (<50% HP), bloqueo invulnerable del escudo, destrucción del Folio Verde y daño posterior al Boss.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 4/4 tests E2E Playwright sin errores JS).

## Fase 2 — Iteración 3: Tramoyista con Escudo Frontal (Derechos Reales)
- **Tarea completada:** Añadir segundo esbirro en Derechos Reales: **Tramoyista con Escudo Frontal** (solo recibe daño por la espalda o tras atravesarlo con Dash).
- **Cambios clave:**
  - Añadido `MinionKind = 'tramoyista_escudo'` y telemetría debug (`frontShieldBlocks`, `tramoyistaCount`) en `src/types/game.ts`, más 2 spawns data-driven en `src/data/levels.ts` (Nivel 2).
  - Creada textura procedural `minion_tramoyista` con escudo metálico frontal en `src/assets/TextureFactory.ts` (239 líneas).
  - Implementada lógica de escudo frontal, retardo natural de giro (`650ms`) para ataques por la espalda y vulnerabilidad al atravesarlo con Dash (`exposeFromDash(2200)`, texto `¡ESCUDO ABIERTO!`, SFX `playShieldBlock`/`playShieldBreak`) en `src/entities/Minion.ts` (267 líneas).
  - Conectada la dirección del disparo (`shotVx`) y la exposición por Dash en `src/scenes/LevelScene.ts` (287 líneas) y `src/scenes/LevelTelemetry.ts` (79 líneas).
  - Añadido test E2E en `tests/smoke.spec.ts` verificando bloqueo frontal y eliminación tras atravesar con Dash.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 5/5 tests E2E Playwright sin errores JS).

## Fase 2 — Iteración 4: Prensas Rítmicas "Sello Denegado" (Derechos Reales)
- **Tarea:** Añadir prensas mecánicas rítmicas de "Sello Denegado" en el tramo speedrun del Nivel 2.
- **Rama / Commit:** `agent/opencode/fase2-prensas` @ commit atómico de esta iteración.
- **Cambios clave:**
  - Creado `src/entities/StampPress.ts` (206 líneas): `StampPressManager` con ciclo determinista guiado por `delta` (sin `time.delayedCall` ni tweens), fases `idle → telegraph → slam`, aviso pulsante en el suelo, cabezal que sube/baja, SFX + *screen shake* + partículas en cada impacto y daño/retroceso solo durante la ventana `slam`. Registra su propio `overlap` y limpia todo (incluido el listener de `SHUTDOWN`) en `destroy()`.
  - Añadido `StampPressDef` y `LevelDefinition.stampPresses` en `src/types/game.ts`, más telemetría **aditiva** en `GameDebugState`: `stampPressCount`, `stampPressTelegraph`, `stampPressSlam`, `stampPressHits` (no se renombró ningún campo existente).
  - Configuración 100% data-driven en `src/data/levels.ts`: 2 prensas (`x=660`, `offsetMs=1200` y `x=1475`, `offsetMs=600`; `periodMs=2400`, `telegraphMs=620`, `slamMs=220`, `damage=1`) desfasadas para alternarse sin solaparse y sin bloquear el tramo del speedrun.
  - Texturas procedurales nuevas en `src/assets/WorldTextures.ts`: `stamp_press_frame`, `stamp_press_plate` y `stamp_press_zone` (zona de peligro con franjas de advertencia).
  - SFX procedurales `playStampPressTelegraph()` / `playStampPressSlam()` en `src/audio/SoundFX.ts`.
  - Cableado mínimo en `src/scenes/LevelScene.ts` (293 líneas) y `src/scenes/LevelTelemetry.ts` (87 líneas), manteniendo el límite ≤300 líneas.
  - Nuevo spec `tests/stamp-press.spec.ts` con 2 casos: (1) cadencia rítmica real con telegrafiado y sin `console.error`/`pageerror`; (2) daño real al quedarse bajo la prensa (HP baja y `stampPressHits` sube). Ambos miden el tiempo con el reloj del juego (`elapsedMs`) para no ser frágiles bajo carga de CPU.
  - Endurecidos dos `waitForTimeout` de `tests/smoke.spec.ts` (Nivel 1) que dependían del reloj de pared: ahora esperan al avance real de `elapsedMs` y a una posición concreta del jugador (`waitForFunction`), eliminando flakiness sin suavizar ninguna aserción.
- **Verificación:** `npm run typecheck && npm run build && npx playwright test --workers=1` en verde (`tsc --noEmit`, `vite build`, 7/7 tests E2E Playwright sin `console.error` ni `pageerror`; incluye `reachBossTwoArena` de Nivel 2 estable).
- **Notas para el siguiente agente:**
  - El ciclo de las prensas es determinista respecto a `elapsedMs` del nivel; si se reajusta el trazado del tramo speedrun, revisar `offsetMs` para que la ruta en suelo del helper E2E (`reachBossTwoArena`) no reciba impactos aleatorios y el Nivel 2 llegue al boss con HP suficiente.
  - `StampPressManager` acepta nuevas prensas solo añadiendo entradas en `levels.ts` (acuérdate de alternar `offsetMs` en múltiplos de ~600 ms para mantener el ritmo legible).
  - Pendiente de auditoría visual: comprobar en pantalla completa el marco/columna en `x=1475` (roza el borde de la estantería de `y=320`).



## Fase 3 — Iteración 1 (Antigravity)
- **Tarea:** Implementar modo "Run Completo" (jugar Nivel 1 -> Nivel 2 seguidos con tiempo acumulado total)
- **Rama / Commit:** `agent/antigravity/run-completo` (`[AG]`)
- **Cambios clave:**
  - `src/utils/fullRun.ts` (79 líneas): helper data-driven para tiempos objetivo acumulados del Run Completo, persistencia de récord (`localStorage`), avance entre niveles y reinicio completo.
  - `src/scenes/LevelFlow.ts` (83 líneas): extracción de hotkeys (`R`, `ESC`, `N`, `ENTER`), resolución de victoria de boss (incluyendo auto-avance limpio en Run Completo) y barrido de proyectiles para mantener `src/scenes/LevelScene.ts` en 288 líneas.
  - `src/scenes/MenuScene.ts` (168 líneas): tarjeta destacada `MODO RUN COMPLETO` con récord, medalla y atajo `[F]`.
  - `src/scenes/HudScene.ts` (182 líneas) y `src/scenes/LevelTelemetry.ts` (103 líneas): indicador `RUN COMPLETO • TRÁMITE X/Y`, cronómetro acumulado total, medalla en vivo y overlays de trámite intermedio y cierre final.
  - `src/entities/bosses/TaxMonsterBoss.ts` (182 líneas) y `src/entities/bosses/RegistrySealBoss.ts` (299 líneas): corregido bug crítico (`TypeError` al acceder a `this.scene` después de `super.takeDamage()` / `this.destroy()` en el golpe final `bossHp: 1 -> 0`).
  - `playwright.config.ts`: soporte `PLAYWRIGHT_PORT` para ejecución paralela multi-worktree y `workers: 1` para estabilidad determinista.
  - `AGENTS.md`, `COLLABORATION.md`, `.opencode/commands/loop.md`: convención obligatoria de prefijos `[AG]` / `[OC]` en commits.
  - `tests/full-run.spec.ts`: prueba E2E completa (inicio con `[F]`, reinicio limpio `[R]`, derrota real del Boss 1, transición a Nivel 2 preservando el tiempo acumulado y reinicio al inicio del Run).
- **Verificación:** `PLAYWRIGHT_PORT=4174 npm run verify` en verde (`tsc --noEmit`, `vite build`, 6/6 tests E2E Playwright sin errores JS).
- **Notas para el siguiente agente:** Integrar `agent/opencode/fase2-prensas` + `agent/antigravity/run-completo` en `main` y refactorizar preventivamente `RegistrySealBoss.ts` (299) y `Player.ts` (293).

## Fase 1B — Iteración 1 (OpenCode / DeepSeek)
- **Tarea:** Añadir impulsores speedrun **"Trámite Express"** (`BoostPad`) en Nivel 1 que lancen al jugador hacia la ruta alta de tokens QR con VFX y SFX.
- **Rama / Commit:** `agent/opencode/nivel1-boost-pads` @ `24e7856` (`[OC/deepseek-v4.1-flash-free]`).
- **Cambios clave:**
  - Creado `src/entities/BoostPad.ts` (189 líneas): `BoostPadManager` con pads procedurales, pulso de resplandor determinista guiado por `delta` (sin tweens), impulso vertical diferido a `update()` para que el collider jugador-suelo no cancele la velocidad, cooldown por pad y guardas (`grounded`, `isDashing`, `isFrozen`, `hp > 0`). Registra su propio `overlap` y limpia sprite a sprite en `SHUTDOWN` (sin `staticGroup.clear(true, true)`).
  - Añadido `BoostPadDef` y `LevelDefinition.boostPads` en `src/types/game.ts`, más telemetría **aditiva** en `GameDebugState`: `boostPadCount`, `boostPadUses` (ningún campo existente renombrado).
  - Configuración 100% data-driven en `src/data/levels.ts`: 2 impulsores en Nivel 1 (`x=478` y `x=1586`, `floorY=492`, `launchVelocityY=-900`, `cooldownMs=700`) situados en columnas verticales libres: el primero encamina hacia el token QR de `x=890`, el segundo hacia las plataformas altas de `x=1480`/`x=1745`.
  - Texturas procedurales nuevas en `src/assets/WorldTextures.ts`: `boost_pad_base` (base metálica con chevrones) y `boost_pad_glow` (resplandor y flechas ascendentes). SFX procedural `playBoostPad()` en `src/audio/SoundFX.ts`.
  - VFX al pisar: burst de chispas, anillo de onda, texto flotante `¡TRÁMITE EXPRESS!` y *screen shake* sutil.
  - Cableado mínimo en `src/scenes/LevelScene.ts` (**299 líneas**, +5) y `src/scenes/LevelTelemetry.ts` (117 líneas).
  - Nuevo `tests/boost-pad.spec.ts` (124 líneas): impulso vertical real (el jugador sube ≥140px y alcanza `y≤320`, franja de la ruta alta), incremento de `boostPadUses`, rebote sobre el pad y reinicio limpio con `R` reutilizando los pads sin `console.error`/`pageerror`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 10/10 tests E2E Playwright sin errores JS). `wc -l` confirma que ningún archivo de `src/` supera 300 líneas.
- **Notas para el siguiente agente:**
  - El primer pad (`x=478`) se movió desde `x=170` porque su lanzamiento hacía aterrizar al jugador sobre la plataforma de tokens (`x=260..420`) y rompía la ruta del smoke test que dispara al Inspector desde el suelo (`tests/smoke.spec.ts:136`). Evitar colocar pads delante de esa plataforma.
  - `BoostPadManager` acepta nuevos pads solo añadiendo entradas en `levels.ts`; mantén columnas verticales libres sobre cada pad (sin plataformas a menos de ~40px del centro) y deja la zona de disparo estrecha (`≤30px`) para no activarse con roces accidentales.
  - Pendiente de auditoría visual (Antigravity): comprobar en pantalla el cartel de `x=478` sobre la zona `FILA LENTA` y el pequeño solape del pad de `x=1586` con las espinas `RECARGOS`.

## Fase 1B — Iteración 2 (OpenCode / DeepSeek)
- **Tarea:** Añadir segundo tramo de riesgo/recompensa en Nivel 1: **Ventanilla de Turno Extra** (botón/palanca o token dorado de `-1.5s` protegido en plataforma elevada) y recolocar espinas `MULTAS` sobre suelo firme.
- **Rama / Commit:** `agent/opencode/nivel1-mejora-2` @ commit atómico `[OC/deepseek-v4.1-flash-free] feat(nivel1): añadir Ventanilla de Turno Extra (-1.5s) y fijar espinas MULTAS en suelo firme`.
- **Cambios clave:**
  - `src/types/game.ts` (201 líneas): `TokenDef` gana `golden?: boolean` y `label?: string`; telemetría **aditiva** `goldenTokensCollected` en `GameDebugState` (ningún campo existente renombrado).
  - `src/assets/WorldTextures.ts` (262 líneas): texturas procedurales `token_qr_gold` (QR premium dorado) y `token_gold_glow` (halo pulsante).
  - `src/scenes/LevelBuilders.ts` (192 líneas): `buildToken()` construye tokens normales y dorados (textura, halo, tween y etiqueta persistente `TURNO EXTRA -1.5s`), y `collectToken()` centraliza la recogida devolviendo `{ bonusMs, dashCutMs, golden }` con VFX/SFX diferenciados (burst + shockwave + shake en el dorado). Las etiquetas de plataforma ahora se renderizan también para plataformas fijas.
  - `src/data/levels.ts` (191 líneas): nueva repisa elevada `VENTANILLA TURNO EXTRA` (`x=350, y=250, 160x22`, tint dorado) y token dorado `{ x: 300, y: 205, bonusMs: 1500, golden: true, label: 'TURNO EXTRA -1.5s' }`. Las espinas `MULTAS` pasan de flotar sobre el foso (`x=950`) a suelo firme en `x=1706`, junto al segundo `TRÁMITE EXPRESS` y bajo el `PLAZO POR VENCER` de `x=1745` (caer de la plataforma temporal ahora castiga).
  - `src/scenes/LevelScene.ts` (296 líneas, **sin crecer**): el bloque de recogida se reduce a 6 líneas delegando en `collectToken()`; se elimina el import de `SoundFX` (ya no se usa) y se añade el contador `goldenTokensCollected` (campo + reset en `init` + paso a telemetría).
  - `src/scenes/LevelTelemetry.ts` (120 líneas): expone `goldenTokensCollected` en `window.__GAME_DEBUG__`.
  - `tests/turno-extra.spec.ts` (nuevo, 2 casos): (1) ruta real **solo con input**: caminar hasta el primer pad (`x≈478`), esperar el impulso, derivar a la izquierda pasado el apex y aterrizar en la repisa; mide con un muestreador `requestAnimationFrame` que el salto de `elapsedMs` en el frame de la recogida está entre `-1650` y `-1250` (≈`-1500`) y que `tokensCollected`/`goldenTokensCollected` suben; (2) reinicio con `R` que reconstruye repisa/token (`goldenTokensCollected === 0`, `boostPadUses === 0`, `tokensCollected === 0`) y permite repetir la ruta, todo sin `console.error` ni `pageerror`.
- **Verificación:** `PLAYWRIGHT_PORT=4174 npm run verify` en verde (`tsc --noEmit`, `vite build`, **13/13** tests E2E Playwright sin errores JS). `wc -l` confirma que ningún archivo de `src/` supera 300 líneas (máximos: `RegistrySealBoss.ts` 299, `LevelScene.ts` 296, `Player.ts` 293).
- **Notas para el siguiente agente:**
  - La repisa dorada (`x=270..430`, `y=250`) queda **fuera del alcance del salto desde el suelo a propósito**: solo se llega dominando el `BoostPad` de `x=478` (impulso + deriva al apex hacia la izquierda) o con un salto desde la plataforma temporal `PLAZO POR VENCER` de `x=580` (`y=345`). Evitar colocar plataformas nuevas bajo su columna de ascenso (el pad lanza a ~352px de altura).
  - El test usa `page.waitForFunction(playerY <= 140)` antes de derivar a la izquierda; si en el futuro se baja `launchVelocityY` del pad, recalcular ese umbral y la ventana de aterrizaje.
  - `MULTAS` en `x=1706` queda junto a `RECARGOS` (`x=1640`): las rutas E2E existentes cruzan esa franja por el aire (salto desde `1540..1655` o impulso del pad de `1586`), pero si se reajusta el trazado conviene revisar que no se pise en suelo.
  - Pendiente de auditoría visual (Antigravity): captura de la repisa dorada + etiquetas `VENTANILLA TURNO EXTRA` / `TURNO EXTRA -1.5s` y comprobar que el halo no tapa el HUD en el tramo inicial.

## Fase 1B — Iteración 1 (Antigravity / Gemini-4-Neon)
- **Tarea:** Corregir solapamientos visuales del Menú/HUD, dar vida al fondo de oficina (relojes y luces) y añadir telegrafiado + aura de Fase 2 al **Monstruo de Impuestos**
- **Rama / Commit:** `agent/antigravity/nivel1-visual-boss` @ `29ca9a0` (`[AG/Gemini-4-Neon]`)
- **Cambios clave:**
  - `src/scenes/MenuScene.ts` (198 líneas): tarjetas ensanchadas (`720px`), `wordWrap: 530` y botones tipo pill (`JUGAR ▸`, `RUN [F] ▸`) para eliminar el solapamiento detectado en auditoría visual.
  - `src/assets/EnvironmentFactory.ts` (175 líneas): banner `DESPACHO FINAL` reubicado en `y=88` (libre del HUD), relojes de pared con manecillas animadas, conos de luz fluorescente pulsantes y marcadores speedrun `TRÁMITE 25% / 50% / 75%` con limpieza en `SHUTDOWN`.
  - `src/entities/bosses/TaxBossFX.ts` (116 líneas) y `src/entities/bosses/TaxMonsterBoss.ts` (216 líneas): telegrafiado previo de `citacion` (mira láser + retícula) y `congelamiento` (halo criogénico), además de aura de furia pulsante con chispas en Fase 2 (`<=50% HP`) y limpieza en `SHUTDOWN`.
  - `tests/nivel1-polish.spec.ts`: test E2E verificando Fase 2 del Monstruo de Impuestos, ciclo de telegrafiado y reinicio limpio con `R` sin errores JS.
- **Verificación:** `tsc --noEmit`, `vite build` y `tests/nivel1-polish.spec.ts` en verde (puerto `4174`).
- **Notas para el siguiente agente:** Integrar junto a `agent/opencode/nivel1-boost-pads`, extraer `LevelCollisions.ts` para bajar `LevelScene.ts` de 299 líneas y re-capturar pantallazos de verificación visual.

## Fase 1B — Iteración 2: Arte Pixel Art 16-bit con Nano Banana (Antigravity / Gemini-4-Neon)
- **Tarea:** Mejorar el arte de Nivel 1 con `image-generator` (Nano Banana) iterado con retroalimentación visual del usuario (estilo pixel art 16-bit nítido, Ciudadano Digital más gordito y fiel a su versión original, Monstruo de Impuestos retro).
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon]`)
- **Cambios clave:**
  - Generados y exportados con chroma-key + escalado `NEAREST` en `public/assets/sprites/`: `player.png`, `player_walk_1.png`, `player_walk_2.png`, `player_jump.png`, `player_dash.png` (`44×46` exactos en los 5 frames) y `boss_taxes.png` (`104×104`).
  - `src/scenes/BootScene.ts` (34 líneas): carga de sprites PNG con filtro `NEAREST` y fallback automático a `TextureFactory.ts`.
  - `src/entities/Player.ts` (293 líneas) y `src/entities/bosses/TaxMonsterBoss.ts` (216 líneas): `body.setOffset(...)` centrado dinámicamente para mantener hitboxes idénticos (`22×40` y `66×76`).
  - `src/data/levels.ts` (185 líneas): descripción compacta del Nivel 1 para eliminar el salto de línea en el menú.
  - `playwright.config.ts`, `tests/smoke.spec.ts`, `tests/full-run.spec.ts`: márgenes de espera de reloj de pared resistentes a modo `powersave` manteniendo intactas todas las aserciones de tiempo real del juego.
- **Verificación:** Auditoría visual con capturas Playwright antes/después + `npm run verify` (`tsc --noEmit`, `vite build`, 11/11 tests E2E Playwright sin errores JS).

## Fase 4 — Iteración 1: Nivel 3 Tránsito y Licencias (OpenCode / DeepSeek)
- **Tarea:** Implementar **Nivel 3: Tránsito y Licencias** con mecánica de semáforos (luz roja castiga movimiento) y Boss **Radar Blindado**.
- **Rama / Commit:** `agent/opencode/fase4-nivel3` @ commit atómico `[OC/deepseek-v4.1-flash-free] feat(nivel3): implementar Tránsito y Licencias con semáforos y Boss Radar Blindado`.
- **Cambios clave:**
  - `src/entities/TrafficLight.ts` (222 líneas): `TrafficLightManager` con ciclo determinista guiado por `delta` (`green → yellow → red`, sin timers/tweens), lámparas y franja de zona que cambian de color, avisos `¡PREPARA EL FRENO!` / `¡LUZ ROJA! DETENTE` y multa `¡LUZ ROJA! MULTA` con daño, retroceso, SFX, *screen shake* y cooldown por semáforo (`violationCooldownMs`) solo mientras el jugador se mueve, salta o dashea dentro de la zona. Limpieza sprite a sprite en `SHUTDOWN` (sin `staticGroup.clear`).
  - `src/entities/bosses/TrafficRadarBoss.ts` (270 líneas): hereda de `BaseBoss`; captura `const { scene, x, y } = this` **antes** de `super.takeDamage` para sobrevivir al golpe final; ataques de **fotomulta** (telegrafiado + flash que daña en cono frontal), **ráfaga de conos/infracciones** como proyectiles físicos y, en Fase 2 (<50% HP), **barrido de radar** con telegrafiado en el suelo.
  - `src/types/game.ts` (246 líneas): `'transito'` en `LevelId`, `'traffic_radar'` en `BossKind`, `TrafficLightState`, `TrafficLightDef`, `TrafficRadarConfig`, `LevelDefinition.trafficLights` y telemetría **aditiva** `trafficLightState` / `trafficLightViolations` (sin renombrar campos existentes).
  - `src/data/levels.ts` (297 líneas): `LEVELS.transito` data-driven con calzada, pasarelas, 4 tokens QR, 2 zonas lentas, 3 esbirros, 3 semáforos desfasados (`x=420/1260/1620`, ciclo 2400/800/1400 ms) y boss Radar Blindado (`maxHp: 24`, trigger `x=1960`, arena `1900..2780`); `'transito'` añadido a `LEVEL_ORDER` (el Run Completo pasa a 3 trámites).
  - `src/assets/TransitTextures.ts` (105 líneas, invocado desde `WorldTextures.ts` para respetar el límite de 300): poste, caja y lámparas de semáforo, cono de infracción y Radar Blindado procedurales. `src/assets/EnvironmentFactory.ts` (224 líneas) gana tema verde y carteles de tránsito.
  - `src/audio/SoundFX.ts` (194 líneas): `playTrafficLightWarn`, `playTrafficFine`, `playRadarFlash`, `playTrafficCone`, `playRadarSweep`.
  - `src/scenes/MenuScene.ts` (199 líneas): tarjetas compactadas (68 px, `y=128/204/280` + Run Completo en `y=354`) para que las 3 tarjetas de nivel y la de Run Completo quepan sin solapes en 960x540; nueva tecla `[3] Tránsito`.
  - `src/scenes/LevelScene.ts` (235 líneas) y `src/scenes/LevelTelemetry.ts` (128 líneas): cableado del manager y del boss, `bossState` compartido con el radar y telemetría de semáforos. `src/entities/Player.ts` (297 líneas): `takeDamage(..., ignoreDash)` opcional para que la multa también castigue el dash.
  - `tests/nivel3-transito.spec.ts` (nuevo, 2 casos): (1) acceso con `[3]`, ciclo real `green→yellow→red`, quedarse quieto en rojo **no** castiga y moverse en rojo sube `trafficLightViolations` y baja el HP; (2) llegada respetando verdes hasta el Boss Radar Blindado, patrón de ataque activo, daño real al boss y reinicio con `R` sin `console.error` ni `pageerror`.
- **Verificación:** `PLAYWRIGHT_PORT=4174 npm run verify` en verde (`tsc --noEmit`, `vite build`, **15/15** tests E2E Playwright sin errores JS). `wc -l` confirma que ningún archivo de `src/` supera 300 líneas (máximos: `RegistrySealBoss.ts` 299, `Player.ts` 297, `levels.ts` 297).
- **Notas para el siguiente agente:**
  - `trafficLightState` en `window.__GAME_DEBUG__` es el estado del semáforo **más cercano** al jugador (útil para E2E en cualquier punto del nivel); `trafficLightViolations` se reinicia a 0 con `R`.
  - Mantén las zonas de espera de los semáforos fuera de los fosos de obras: el segundo semáforo se movió de `x=1120` a `x=1260` porque su radio de espera caía sobre el foso `900..990` y el helper E2E se quedaba atascado en el fondo.
  - El ciclo es determinista respecto al `delta` acumulado del manager; si se reajustan `greenMs/yellowMs/redMs`, revisar el helper `waitForFreshGreen` del spec (espera un flanco no-verde → verde).
  - Pendiente de auditoría visual (Antigravity): el flash de fotomulta es un rectángulo blanco de 300x110 que puede resultar muy plano; valorar convertirlo en cono con degradado. Capturas de referencia: menú con 4 tarjetas limpias, semáforo verde y arena del Radar con barra de boss.
  - Siguiente tarea sugerida: Nivel 4: Aduana e Importaciones (cintas transportadoras + Boss Retenedor de Carga).

## Fase 4 — Iteración 2: Nivel 4 Aduana e Importaciones (OpenCode / DeepSeek)
- **Tarea:** Implementar **Nivel 4: Aduana e Importaciones** con cintas transportadoras y Boss **Retenedor de Carga**.
- **Rama / Commit:** `main` @ commit atómico `[OC/deepseek-v4.1-flash-free] feat(nivel4): implementar Aduana e Importaciones con cintas transportadoras y Boss Retenedor de Carga`.
- **Cambios clave:**
  - `src/entities/ConveyorBelt.ts` (121 líneas): `ConveyorBeltManager` con textura procedural `conveyor_belt` animada por `tilePosition` guiada por `delta`, arrastre horizontal del jugador solo si está de pie sobre la cinta (aplicado tras `player.updatePlayer`), cooldown de entrada por cinta y limpieza total en `SHUTDOWN`.
  - `src/entities/bosses/CustomsHolderBoss.ts` (247 líneas): hereda de `BaseBoss`; máquina de estados determinista `idle → slam_telegraph → slamming → burst`, telegrafiado de carga en el suelo (`customs_slam_zone`), impacto con daño/knockback, ráfagas de cajas físicas (`customs_crate`) y Fase 2 (<50% HP) con contenedores pesados (`customs_container`). Captura referencias antes de `super.takeDamage` y limpia extras en `SHUTDOWN`.
  - `src/types/game.ts` (275 líneas): `'aduana'` en `LevelId`, `'customs_holder'` en `BossKind`, `ConveyorBeltDef`, `CustomsHolderConfig`, `LevelDefinition.conveyors` y telemetría **aditiva** `conveyorBeltCount` / `conveyorBeltPushes` (sin renombrar campos existentes).
  - `src/data/levelDefs/aduana.ts` (87 líneas) y `src/data/levelDefs/transito.ts` (108 líneas): definiciones data-driven extraídas para mantener `src/data/levels.ts` (195 líneas) por debajo de 300; `'aduana'` añadido a `LEVEL_ORDER` (Run Completo pasa a 4 trámites).
  - `src/assets/CustomsTextures.ts` (114 líneas, invocado desde `WorldTextures.ts`): cinta transportadora, caja, contenedor, zona de impacto y sprite `boss_customs_holder`. `src/assets/EnvironmentFactory.ts` (243 líneas) gana tema y carteles de aduana.
  - `src/audio/SoundFX.ts` (209 líneas): `playCustomsTelegraph`, `playCustomsThrow`, `playCustomsSlam`.
  - `src/scenes/LevelScene.ts` (245 líneas), `src/scenes/LevelTelemetry.ts` (137 líneas) y `src/scenes/MenuScene.ts` (200 líneas): cableado del manager y del boss, `bossState` compartido, tarjetas compactadas para 4 niveles + Run Completo y tecla `[4]`.
  - `tests/nivel4-aduana.spec.ts` (nuevo, 2 casos): (1) acceso con `[4]`, arrastre real de la cinta con el jugador en reposo y reinicio limpio con `R`; (2) llegada al Boss Retenedor de Carga, patrón de ataque activo, daño real al boss y reinicio con `R` sin `console.error` ni `pageerror`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, **17/17** tests E2E Playwright sin errores JS). `wc -l` confirma que ningún archivo de `src/` supera 300 líneas (máximos: `RegistrySealBoss.ts` 299, `Player.ts` 297, `types/game.ts` 275).
- **Notas para el siguiente agente:**
  - Las cintas se aplican manualmente en `ConveyorBeltManager.update()` tras `Player.updatePlayer()`; si se mueve ese orden, el arrastre se pierde porque el jugador sobrescribe `velocity.x`.
  - `bossState` en `window.__GAME_DEBUG__` ya expone los estados del Retenedor (`slam_telegraph`, `slamming`, `burst`); en Fase 2 la ráfaga pasa a 5 proyectiles con un contenedor pesado final.
  - Pendiente de auditoría visual (Antigravity): revisar el menú con 4 tarjetas compactas + Run Completo, la animación de las cintas y el sprite del Retenedor en arena.

## Fase 1B — Iteración 3 (Hermes Agent / Nous-Welcome)
- **Tarea:** Mostrar feedback claro cuando el jugador entra en una zona lenta del Nivel 1.
- **Rama / Commit:** `main` @ `e170dc4` (`[HERMES/Nous-Welcome] feat(nivel1): avisar al jugador de zonas lentas`).
- **Cambios clave:**
  - `src/entities/Player.ts`: expone estado `isSlowed` sin cambiar la aplicación de la mecánica.
  - `src/scenes/LevelTelemetry.ts` y `src/types/game.ts`: añaden `playerSlowed` y `hudStatusNotice` de forma opcional, más el texto `statusNotice` en el snapshot compartido del HUD.
  - `src/scenes/HudScene.ts`: muestra `¡MARCHA LENTA! SALTA O USA DASH` mientras aplica el efecto; el aviso de congelamiento conserva prioridad.
  - `tests/slow-zone-feedback.spec.ts`: verifica E2E el estado al entrar y salir de la zona y falla ante errores de consola.
- **Verificación:** `PLAYWRIGHT_PORT=4174 npm run verify` en verde (`tsc --noEmit`, `vite build`, 18/18 tests E2E Playwright sin `console.error` ni `pageerror`). Vite conserva la advertencia existente de bundle principal >500 kB.
- **Notas para el siguiente agente:** Validar legibilidad del aviso en pantalla móvil; revisar la siguiente propuesta del HUD de tokens dorados.

## Coordinación Multi-Agente — Preparación para Hermes Agent (Antigravity / Gemini-4-Neon)
- **Tarea:** Preparar la documentación `.md` del repositorio para operar con **Hermes Agent** (`[HERMES]`) con prefijo obligatorio `[HERMES/<modelo>]` en commits, *worktree*/puerto dedicado y backlog listo.
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] docs(agents): preparar documentación y backlog para Hermes Agent`)
- **Cambios clave:**
  - `AGENTS.md`: reforzadas reglas de commit atómico único con prefijo obligatorio `[HERMES/<modelo>]`, puertos de *worktree* y referencia a `src/data/levelDefs/`.
  - `COLLABORATION.md`: unificadas todas las secciones para 3 agentes (`[AG]`, `[OC]`, `[HERMES]`), comando de *worktree* `../ciudadano-digital-hermes` (`PLAYWRIGHT_PORT=4175`), plantilla de handoff actualizada y nuevo bloque **Prompt para Hermes Agent (`[HERMES]`)** listo para copiar/pegar.
  - `AGENT_LOOP.md`: alineado el flujo 1 tarea = 1 commit con ejemplos de prefijo `[AG/<modelo>]`, `[OC/<modelo>]` y `[HERMES/<modelo>]`, formato `[PROPUESTA][<PREFIJO>/<modelo>]` y chequeo de 300 líneas.
  - `ARCHITECTURE.md`: actualizado el mapa completo de `src/` (niveles 1–4, helpers, audio, FX) y los 9 specs en `tests/` para acelerar la navegación de Hermes.
  - `TASKS.md`: añadidas 3 tareas pendientes `[ ] [HERMES]` disjuntas de `[OC]` (HUD del token dorado en Nivel 1, onboarding de salto/Dash en Nivel 1 y mejora visual del flash de fotomulta del Boss 3).
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 18/18 tests E2E).
- **Notas para el siguiente agente:** Hermes puede arrancar de inmediato usando el prompt de `COLLABORATION.md` tomando la primera tarea `[ ] [HERMES]` de `TASKS.md` y commiteando con `[HERMES/<modelo>] <tipo>(<scope>): <resumen>`.

## Fase 1B + Fase 4 — Iteración (Hermes Agent / Nous-Welcome)
- **Tarea:** Las tres tareas `[ ] [HERMES]` pendientes: contador dorado en HUD (Nivel 1), onboarding de salto/Dash (Nivel 1) y cono de fotomulta del Radar Blindado (Nivel 3).
- **Rama / Commit:** `main` (`[HERMES/Nous-Welcome] feat(hud,nivel1,nivel3): turno extra en HUD, onboarding y cono de fotomulta`).
- **Cambios clave:**
  - `src/entities/TutorialGuide.ts` (45 líneas): detecta `Space`/`K`/`Shift` y oculta la guía al usar ambos controles; limpia listeners en `SHUTDOWN`.
  - `src/scenes/HudScene.ts` (233 líneas): añade el contador `TURNO EXTRA X/Y -1.5s` en la segunda fila de la barra superior (sin solaparse con QR, nivel ni récord) y el panel `ONBOARDING` inferior izquierdo con checkmarks por control.
  - `src/scenes/LevelTelemetry.ts` (171 líneas): publica `goldenTokensTotal`, `hudGoldenText`, `tutorialJumpUsed/DashUsed/GuideVisible` y `bossFlashConeVisible/Alpha`; el objeto de debug se asigna antes del emit para que el texto del HUD sea consultable.
  - `src/scenes/LevelScene.ts` (255 líneas): crea/destruye `TutorialGuide` y calcula la visibilidad (solo Nivel 1, primera franja `x<950`, hasta usar ambos controles).
  - `src/entities/bosses/TrafficRadarBoss.ts` (300 líneas): reemplaza el rectángulo por `radar_flash_cone` + núcleo, con posición/volteo según la cara, alpha pulsante en telegrafiado y limpieza en `cleanupExtras`/`SHUTDOWN`.
  - `src/assets/TransitTextures.ts` (137 líneas): textura procedural `radar_flash_cone` (300×180) con 60 bandas de degradado, núcleo cálido y bordes.
  - `src/types/game.ts` (293 líneas): campos aditivos en `HudSnapshot` y `GameDebugState` (sin renombrar existentes).
  - `tests/nivel1-onboarding.spec.ts` (nuevo): guía visible, marca salto/Dash, ocultación al usar ambos y reinicio limpio con `R`.
  - `tests/turno-extra.spec.ts`: aserciones del texto HUD `TURNO EXTRA 0/1` / `1/1` y del total dorado tras recogida y `R`.
  - `tests/nivel3-transito.spec.ts`: espera el cono visible en `flash_telegraph`, alpha >0.5 en `flashing`, ocultación en `idle` y limpieza tras `R`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 20/20 tests E2E sin `console.error`/`pageerror`). `wc -l`: máximo 300 (`TrafficRadarBoss.ts` 300, `Player.ts` 299).
- **Notas para el siguiente agente:**
  - La guía también se oculta al superar `x=950` (primer tramo); si se reajusta el diseño del Nivel 1, ajustar ese umbral sin afectar la ocultación por controles.
  - El cono usa `origin (0, 0.5)` y se posiciona en `x - flashRange` cuando el jugador está a la izquierda; si se cambia `flashRange`, la textura 300×180 se escala, no se regenera.
  - `hudGoldenText` vive en el snapshot/debug; no escribir desde `HudScene` para evitar estados desincronizados al reiniciar.
  - Siguiente propuesta promovible: onboarding reutilizable por nivel con `TutorialGuide` y banner de ataque telegrafiado en el HUD.

## Auditoría e Integración — Iteración Hermes (Antigravity / Gemini-4-Neon)
- **Tarea:** Auditar e integrar el commit `a562c87` de Hermes (`[HERMES/Nous-Welcome]`), aprobar tareas `[REVIEW]` y dejar nuevas tareas `[ ] [HERMES]` listas para su siguiente iteración.
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] docs(audit): aprobar iteración de Hermes y preparar siguientes tareas`)
- **Cambios clave:**
  - Auditado `a562c87`: `TutorialGuide.ts` (46), `HudScene.ts` (233), `LevelTelemetry.ts` (171), `LevelScene.ts` (255), `TrafficRadarBoss.ts` (300), `TransitTextures.ts` (137), `types/game.ts` (293) — todos ≤300 líneas, telemetría estrictamente aditiva y limpieza en `SHUTDOWN`.
  - `TASKS.md`: marcadas como `[x]` las 3 tareas auditadas de Hermes y promovidas sus 2 propuestas (aviso HUD de fotomulta en Nivel 3 y `TutorialGuide` reutilizable por nivel) como nuevas tareas `[ ] [HERMES]`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 20/20 tests E2E Playwright).
- **Notas para el siguiente agente:** `TrafficRadarBoss.ts` está exactamente en 300 líneas; cualquier cambio futuro en ese archivo debe extraer lógica a un helper `*FX.ts`. Sincronizado `origin/main` y worktree de Hermes.

## Fase 6 — Integración de Spritesheet Animado del Ciudadano Digital (Antigravity / Gemini-4-Neon)
- **Tarea:** Extraer e integrar las animaciones pixel art transparentes del Ciudadano Digital (`IDLE`, `WALK`, `SHOOT`, `HURT`, `RUN`, `TURN`) con *fallback* automático.
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] feat(sprites): integrar spritesheet animado player_sheet.png del Ciudadano Digital`)
- **Cambios clave:**
  - `public/assets/sprites/player_sheet.png`: 39 frames de `56×52` (`2184×52`, RGBA transparente, pies alineados y bláster sin recortes) extraídos de `animaciones_ciudadano_digital.webp`.
  - `src/entities/PlayerAnims.ts` (115 líneas): registro idempotente de animaciones Phaser (`player_idle`, `player_walk` en zona lenta, `player_run`, `player_shoot`, `player_hurt`, `player_dash`, `player_jump`, `player_turn`), helper `createPlayerKeys` y *fallback* automático si falta el spritesheet.
  - `src/scenes/BootScene.ts` (53 líneas): precarga de `player_sheet` con filtro `NEAREST` y registro de animaciones.
  - `src/entities/Player.ts` (295 líneas): usa `player_sheet` manteniendo hitbox `22×40` centrado y reproduce animaciones de disparo (`240ms`), daño (`340ms`), carrera/caminata lenta, salto y dash.
  - `src/effects/GameJuice.ts` (130 líneas): `spawnDashAfterimage` preserva `source.frame?.name` para afterimages fieles al frame activo.
- **Verificación:** `npm run verify` en verde tras la integración con Hermes y OpenCode. `wc -l` ≤300 en todo `src/`.
- **Notas para el siguiente agente:** Los archivos originales sin procesar en `public/assets/sprites/incoming/` no se commitean; se pueden borrar cuando ya no se necesiten. Si se añaden frames dedicados de `JUMP`/`DASH`, solo hay que ampliar `PLAYER_ANIM_DEFS` en `src/entities/PlayerAnims.ts`.

## Fase 4 — Iteración (Hermes Agent / Nous-Welcome)
- **Tarea:** Exponer en el HUD un aviso discreto de ataque telegrafiado del Radar Blindado (Nivel 3) reutilizando `bossFlashConeVisible` y `statusNotice`, sin solapamientos y limpio tras R, con telemetría aditiva y test Playwright.
- **Rama / Commit:** `main` (`[HERMES/Nous-Welcome] feat(hud,nivel3): aviso de fotomulta telegrafiada en el HUD`).
- **Cambios clave:**
  - `src/types/game.ts` (299 líneas): campos aditivos `bossWarning` y `hudNoticeText` en `HudSnapshot`/`GameDebugState`; no se renombraron campos existentes (`hudStatusNotice` sigue siendo el aviso base de zona lenta/congelamiento).
  - `src/scenes/LevelTelemetry.ts` (182 líneas): calcula `radarWarning` desde `bossFlashConeVisible` y el estado del radar (`PREPARATE` en telegrafiado, `¡YA!` en flash) y `hudNoticeText = radarWarning || statusNotice`; el objeto debug se publica antes del emit para que el texto sea consultable.
  - `src/scenes/HudScene.ts` (234 líneas): pinta `s.hudNoticeText` en la línea de estado existente y cambia el color a rojo cuando hay aviso; no se añaden elementos ni solapes.
  - `tests/nivel3-transito.spec.ts`: nuevo caso que valida `PREPARATE` en `flash_telegraph`, `¡YA!` en `flashing`, limpieza en `idle` y tras `R`, con cero errores JS.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 21/21 tests E2E sin `console.error`/`pageerror`).
- **Notas para el siguiente agente:**
  - El aviso solo aparece cuando el cono del Radar está visible; en los otros bosses `bossWarning` es `''` y la línea de estado muestra el aviso base.
  - `hudStatusNotice` conserva su contrato anterior (zona lenta/congelamiento); el texto final pintado es `hudNoticeText`. No reutilizar `hudStatusNotice` para el aviso de boss para no romper `tests/slow-zone-feedback.spec.ts`.
  - Siguiente tarea `[HERMES]`: generalizar `TutorialGuide` por nivel (Nivel 2: tinta/prensas; Nivel 3: detenerse en luz roja) con limpieza en SHUTDOWN y E2E.

## Fase 4 — Iteración (Hermes Agent / Nous-Welcome)
- **Tarea:** Generalizar `TutorialGuide` para guías breves por nivel (Nivel 2: salto/dash frente a tinta y prensas; Nivel 3: detenerse en luz roja) con limpieza garantizada en `SHUTDOWN` y cobertura E2E sin `console.error`.
- **Rama / Commit:** `main` (`[HERMES/Nous-Welcome] feat(tutorial,nivel2,nivel3): guías breves por nivel`).
- **Cambios clave:**
  - `src/entities/TutorialGuide.ts` (88 líneas): configuración por pasos (`key` / `red_light`), `update()` por frame para la detención en rojo y `destroy()` que libera todos los listeners de teclado.
  - `src/data/tutorials.ts` (39 líneas): `TUTORIALS` para Impuestos, Derechos Reales (etiquetas TINTA/PRENAS) y Tránsito (paso `red_light`), con `clearX: 950`.
  - `src/entities/TrafficLight.ts` (244 líneas): añade `isStoppedInRedLight()` (parado, dentro de la zona, luz roja) para el paso del Nivel 3.
  - `src/scenes/LevelScene.ts` (267 líneas): construye la guía desde `TUTORIALS` (o `null` en niveles sin guía), la actualiza cada frame y emite los pasos en telemetría; los campos `tutorialJumpUsed/DashUsed/GuideVisible` existentes se derivan del guide sin renombrar.
  - `src/scenes/LevelTelemetry.ts` (186 líneas): incluye `tutorialSteps` en `HudSnapshot`/`GameDebugState`; no se alteraron campos previos.
  - `src/scenes/HudScene.ts` (251 líneas): tarjeta dinámica (hasta 3 filas) con checkmarks y tamaño adaptativo; sin elementos nuevos ni solapes.
  - `src/types/game.ts` (300 líneas): campo aditivo `tutorialSteps` en `HudSnapshot`/`GameDebugState`.
  - `tests/nivel2-onboarding.spec.ts` (nuevo): guía Nivel 2, marcas salto/dash, ocultación y reinicio limpio con R.
  - `tests/nivel3-transito.spec.ts`: nuevo caso que detiene al jugador en la zona roja del primer semáforo, completa el paso y reinicia con R.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 23/23 tests E2E sin `console.error`/`pageerror`). Máximo 300 líneas en `src/` (`types/game.ts` 300).
- **Notas para el siguiente agente:**
  - `TUTORIALS` es la única fuente de etiquetas/teclas/umbral; añadir un nivel es entry en ese mapa y en `LevelScene` (ya resuelve por id).
  - Los niveles sin entrada en `TUTORIALS` tienen `tutorialGuide = null` y la tarjeta HUD se oculta; no asumir guía en Nivel 4+.
  - El paso `red_light` depende de `TrafficLightManager.isStoppedInRedLight()`; si se cambia el ancho/zona de semáforo, ajustar la aserción E2E del primer cruce.

## Fase 4 — Iteración 3: Nivel 5 Tránsito Vertical — Minibús (OpenCode / DeepSeek)
- **Tarea:** Implementar **Nivel 5: Tránsito Vertical — Minibús del Ciudadano Digital** (avance vertical conduciendo el minibús por carriles, sorteando semáforos en rojo/amarillo, mala señalización / desvíos engañosos, policías corruptos con retenes/coimas, controles simples de 2–3 botones `IZQ`/`DER` + `TURBO/BOCINA`, accesible con `[5]` desde `MenuScene`, telemetría aditiva en `window.__GAME_DEBUG__` y cobertura E2E en `tests/nivel5-minibus.spec.ts`).
- **Rama / Commit:** `agent/opencode/fase4-nivel5` @ commit atómico `[OC/deepseek-v4.1-flash-free] feat(nivel5): implementar Nivel 5 Tránsito Vertical — Minibús del Ciudadano Digital`.
- **Cambios clave:**
  - `src/types/minibus.ts` (74 líneas): contratos del Nivel 5 (`MinibusLevelConfig`, definiciones de semáforos/conos/retenes/recibos) y campos de telemetría/HUD **aditivos** (`MinibusDebugFields`, `MinibusHudFields`).
  - `src/types/game.ts` (299 líneas): `'minibus'` en `LevelId`, `'minibus_road'` en `BossKind`, y `GameDebugState`/`HudSnapshot` extendidos con los campos opcionales del minibús sin tocar los existentes.
  - `src/data/levelDefs/minibus.ts` (80 líneas): `MINIBUS_CONFIG` data-driven (3 carriles `[235, 480, 725]`, 4 semáforos por carril, 3 desvíos con conos y carteles engañosos, 2 retenes con coima de `600ms`, 6 recibos de `-0.4s`, turbo `1.75x` con cooldown `2000ms`) y `MINIBUS_LEVEL` con tiempos objetivo de medalla; registrado en `src/data/levels.ts` (197 líneas) sin alterar `LEVEL_ORDER` del Run Completo.
  - `src/assets/MinibusTextures.ts` (140 líneas, invocado desde `WorldTextures.ts`, 269 líneas): texturas procedurales `minibus`, `minibus_token`, `minibus_cone`, `minibus_police` y luces de semáforo rojo/amarillo/verde.
  - `src/entities/MinibusRun.ts` (273 líneas): simulador determinista por `delta` (sin timers ni físicas): movimiento por carriles, avance automático, TURBO/BOCINA, coima en retén dentro de la zona de bocina (`+600ms` y paso seguro), multa/daño por luz roja o retén sin coima, `+350ms` por amarillo, golpe con conos, recogida de recibos (`-0.4s`), victoria en `finishY` y derrota a 0 HP.
  - `src/entities/MinibusStage.ts` (299 líneas): calzada vertical de 3 carriles, línea de meta a cuadros, señalética burocrática engañosa, semáforos por carril, conos, retenes con etiqueta `COIMA PAGADA`, recibos y VFX/SFX por evento.
  - `src/scenes/MinibusScene.ts` (133 líneas): escena autocontenida (`MinibusScene`) con cámara vertical fija al bus, hotkeys `←/A`, `→/D`, `Espacio/Shift/J`, `R` (reinicio), `ESC`/`N`/`ENTER`, guardado de récord con `saveBestTimeMs('minibus', ...)` y limpieza de listeners + `HudScene` en `SHUTDOWN`.
  - `src/scenes/MinibusTelemetry.ts` (98 líneas): publica snapshot del HUD y `window.__GAME_DEBUG__` con `scene: 'MinibusScene'`, `levelId: 'minibus'` y campos `minibusLane`, `minibusDistancePct`, `minibusTickets`, `minibusBribes`, `minibusSignalsPassed`, `minibusConesHit`, `minibusTokens`, `minibusTurboActive`, `minibusTurboReady`, `minibusSpeed` (todos opcionales y aditivos).
  - `src/scenes/MenuScene.ts` (206 líneas): 5 tarjetas compactas sin solapes + tarjeta Run Completo, tecla `[5]`, ruteo de `minibus` a `MinibusScene` y textos de controles actualizados.
  - `src/scenes/HudScene.ts` (279 líneas): modo `minibus` (barra `TURBO`, `CARRIL 2/3 • RUTA 6%`, `MULTAS • COIMAS`, overlay `¡LICENCIA APROBADA!`) manteniendo intacto el HUD de plataformas y guías de onboarding.
  - `src/audio/SoundFX.ts` (214 líneas), `src/main.ts` (28 líneas): `playBusHorn()` procedural y `MinibusScene` registrada antes de `HudScene` para que el HUD quede por encima del mundo vertical.
  - `tests/nivel5-minibus.spec.ts` (nuevo, 3 casos): acceso `[5]`/carriles/TURBO/reset, multa por luz roja/reset, y partida completa con coima y victoria sin errores JS.
- **Verificación:** Integrado en `main` junto a Hermes (`bc18d64`, `9843fa2`) y spritesheet del Ciudadano Digital (`9960214`) con `npm run verify` en verde (`tsc --noEmit`, `vite build`, **26/26** tests E2E Playwright sin `console.error` ni `pageerror`).
- **Notas para el siguiente agente:**
  - `TrafficRadarBoss.ts` (300), `src/types/game.ts` (299) y `MinibusStage.ts` (299) están cerca del límite de 300 líneas; extraer a helpers si se amplían.
  - Siguientes tareas `[OC]` recomendadas: adaptación móvil de `MenuScene`/`HudScene` (Fase 5) o mejora visual de trampas de Niveles 1–4 (Fase 6).

## Fase 6 — Pulido de Alineación y Ciclos del Spritesheet del Jugador (Antigravity / Gemini-4-Neon)
- **Tarea:** Corregir el salto en la animación `idle`, el deslizamiento lateral por bounding box y el desajuste de frames en `player_sheet.png`.
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] fix(sprites): alinear player_sheet por torso y depurar ciclos de animación`)
- **Cambios clave:**
  - `public/assets/sprites/player_sheet.png`: reconstruido anclando cada uno de los 39 frames por el centroide real de cabeza/torso (`PLAYER_ANCHOR_X = 26`) con escalado `BOX` y alfa binario nítido (cero deslizamiento horizontal).
  - `src/entities/PlayerAnims.ts` (119 líneas): eliminados los frames duplicados/atípicos al cierre de cada ciclo (`player_idle: [0,1,3,4]` a 5 FPS sin el salto del frame 2 ni el duplicado 5; `player_walk: 6..12` a 10 FPS; `player_run: 27..32` a 12 FPS; `player_shoot: 15..18` a 16 FPS) y separadas las poses de salto (`player_jump`), caída (`player_fall`) y `player_dash` sin reiniciar animaciones `repeat: 0`.
  - `src/entities/Player.ts` (298 líneas): hitbox `22×40` centrado en `PLAYER_ANCHOR_X` y envío de `velocityY` al controlador de animaciones.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 26/26 tests E2E).

## Coordinación Multi-Agente — Incorporación de Codex (Antigravity / Gemini-4-Neon)
- **Tarea:** Incorporar a **Codex** (`[CODEX]`) al protocolo multi-agente con tareas priorizadas a su nivel: primero revisión y mejora integral de Niveles 1 y 2, y después expansión de mecánicas y dificultad progresiva del Nivel 5 (Minibús).
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] docs(agents): incorporar Codex y asignar backlog de Niveles 1-2 y Nivel 5`)
- **Cambios clave:**
  - `AGENTS.md`, `AGENT_LOOP.md`, `COLLABORATION.md`: protocolo actualizado a 4 agentes (`[AG]`, `[OC]`, `[HERMES]`, `[CODEX]`), *worktree* dedicado `../ciudadano-digital-codex` (`PLAYWRIGHT_PORT=4176`), prefijo obligatorio `[CODEX/<modelo>]` y prompt listo para arrancar Codex.
  - `ARCHITECTURE.md`: sincronizado el árbol completo de `src/` y `tests/` (incluyendo `PlayerAnims.ts`, `TutorialGuide.ts`, `data/tutorials.ts` y specs de onboarding) + alerta explícita de archivos cercanos a 300 líneas (`TrafficRadarBoss.ts`, `RegistrySealBoss.ts`, `MinibusStage.ts`, `types/game.ts`, `Player.ts`).
  - `TASKS.md`: añadidas 5 tareas atómicas priorizadas `[ ] [CODEX]`:
    1. Revisión y pulido de **Nivel 1** (solapes de `BoostPad`/`RECARGOS` y etiquetas, contraste/partículas de trampas, limpieza de plataformas temporales y avisos HUD del Monstruo de Impuestos).
    2. Revisión y pulido de **Nivel 2** (solape de prensa `SELLO DENEGADO`, ruta alta speedrun con tokens QR + Folio Express Dorado `-1.5s`, refactor preventivo de `RegistrySealBoss.ts` y avisos HUD de Sello-Tentáculo / Folio Verde).
    3. **Nivel 5 — Arquitectura, Ritmo Progresivo y HUD Predictivo** (split de `MinibusStage.ts`, 3 sectores con escalado de velocidad/densidad, racha verde `minibusGreenStreak` y alerta predictiva en HUD).
    4. **Nivel 5 — Nuevas Mecánicas de Tráfico** (tráfico móvil rival con intermitente telegrafiado, baches/aceite rompibles con turbo y semáforos dinámicos opcionales por `delta`).
    5. **Nivel 5 — Clímax "Hora Pico" y Pulido Final** (Patrulla Corrupta / Retén Doble con sirena telegrafiada, recibos de riesgo/recompensa y *game feel* con 3 botones intactos).
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 26/26 tests E2E Playwright).
- **Notas para el siguiente agente:** Codex puede arrancar de inmediato con el prompt de `COLLABORATION.md` tomando la Prioridad 1 (`[ ] [CODEX]` en Fase 1B) y respetando el orden estricto 1 → 2 → 3 → 4 → 5.

## Fase 1B — Iteración 1 (Codex / GPT-6)
- **Tarea:** *(Prioridad 1 — Revisión y Mejora Nivel 1)* Auditar y pulir **Nivel 1 (Impuestos)**: corregir solapes geométricos/visuales, reforzar el contraste y feedback de trampas/plataformas temporales, conectar avisos HUD para Citación y Congelamiento y ampliar `tests/nivel1-polish.spec.ts` preservando las rutas E2E existentes.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel1): pulir peligros, etiquetas y avisos del jefe`)
- **Cambios clave:**
  - `src/data/levels.ts`, `src/entities/BoostPad.ts`, `src/scenes/LevelBuilders.ts`: separación del impulsor respecto a `RECARGOS`, etiquetas desplazadas con parámetros de datos y mayor contraste de rótulos.
  - `src/scenes/LevelHazardFX.ts`, `src/scenes/LevelScene.ts`: contornos pulsantes, destellos para `fine_spikes` y marco de alerta para plataformas temporales, con actualización determinista y destrucción en `SHUTDOWN`.
  - `src/entities/bosses/TaxBossFX.ts`, `TaxMonsterBoss.ts`, `src/scenes/LevelTelemetry.ts`: avisos `bossWarning`/`hudNoticeText` para Citación y Congelamiento usando campos HUD existentes.
  - `src/types/gameTelemetry.ts`: extracción de los contratos HUD/debug para mantener `game.ts` bajo el límite; telemetría y global existentes conservados.
  - `tests/nivel1-polish.spec.ts`: comprobación E2E de la separación geométrica y posiciones de etiquetas; la ruta de Fase 2 y reinicio continúa pasando.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde: `tsc`, build Vite y **27/27** pruebas Playwright sin errores JS. `wc -l $(find src -name '*.ts')`: todos los archivos ≤300 líneas.
- **Notas para el siguiente agente:** La siguiente tarea Codex en prioridad es la revisión de Nivel 2. `RegistrySealBoss.ts` (299) y `MinibusStage.ts` (299) siguen siendo candidatos a extracción antes de ampliaciones funcionales.

## Auditoría e Integración — Iteración 1 de Codex (Antigravity / Gemini-4-Neon)
- **Tarea:** Auditar, corregir fricciones menores e integrar en `main` el commit `7456e7b` de Codex (`[CODEX/gpt-6]`).
- **Rama / Commit:** `main` (`[AG/Gemini-4-Neon] fix(audit): aprobar integración de Codex Nivel 1 y evitar solape en Ventanilla Turno Extra`)
- **Cambios clave:**
  - Auditado `7456e7b`: `LevelHazardFX.ts` (71), `gameTelemetry.ts` (95), `game.ts` (212), `LevelScene.ts` (276), todos ≤300 líneas, limpieza en `SHUTDOWN` y telemetría aditiva preservada.
  - `src/scenes/LevelBuilders.ts`: restaurado el valor por defecto `p.labelOffsetY ?? 18` para plataformas fijas (`VENTANILLA TURNO EXTRA`) evitando solape con `TURNO EXTRA -1.5s`, manteniendo `labelOffsetY: -22` en las plataformas temporales `PLAZO POR VENCER`.
  - `TASKS.md`: marcada como `[x] [CODEX]` aprobada la Prioridad 1 (Nivel 1).
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc --noEmit`, `vite build`, 27/27 tests E2E Playwright).
- **Notas para el siguiente agente:** Codex ya puede continuar con la Prioridad 2 (`[ ] [CODEX]` en Fase 2 — Nivel 2 Derechos Reales) partiendo de `main` actualizado.

## Asignación de Tareas Nivel 5 a Codex (Antigravity / Gemini-4-Hydrogen)
- **Tarea:** Reorganizar y ampliar el backlog `[ ] [CODEX]` priorizando el **Nivel 5 (Minibús)** con sprites del Ciudadano Digital en su minibús, más trabas burocráticas y coimas visibles de agentes de tránsito, malas carreteras, cervezas Paceña/Huari con patinaje, tráfico móvil rival y propuestas de mejora de mecánicas.
- **Cambios clave:**
  - `TASKS.md`: Fase 4B actualizada con Prioridades 1–4 `[ ] [CODEX]` para Nivel 5 (sprites + refactor/sectores, trabas/burocracia/agentes/coimas, malas carreteras + cervezas Paceña/Huari con derrape determinista, tráfico móvil rival + balance + 2–3 propuestas); la revisión de Nivel 2 queda como Prioridad 5 tras completar Nivel 5.
  - `COLLABORATION.md`: actualizado el prompt y orden de ejecución de Codex para arrancar directamente por Prioridades 1–4 del Nivel 5.
  - `SPRITE_SPEC.md`: documentados los nuevos sprites/variantes del Nivel 5 (`minibus_player.png`, `cop_corrupt.png`, `minibus_pothole`, `minibus_beer_pacena`, `minibus_beer_huari`) con *fallback* procedural en `MinibusTextures.ts`.
- **Notas para Codex:** Respetar los 3 controles (`IZQ`, `DER`, `TURBO/BOCINA`), límite ≤300 líneas por archivo en `src/`, parámetros 100% data-driven en `src/data/levelDefs/minibus.ts`, telemetría aditiva en `src/types/minibus.ts`, limpieza total en `SHUTDOWN` y 1 tarea = 1 commit atómico (`PLAYWRIGHT_PORT=4176 npm run verify`).

## Fase 2 — Iteración 1 (Codex / GPT-6)
- **Tarea:** *(Prioridad 2 — Revisión y Mejora Nivel 2)* Auditar y pulir Nivel 2: separar la prensa de la estantería, definir una ruta elevada de tokens QR y Folio Express, reforzar tinta y púas, extraer la cadena del tentáculo y avisar los ataques/escudo desde el HUD con pruebas y reinicio limpio.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel2): añadir ruta Folio Express y avisos del sello`)
- **Cambios clave:**
  - `src/data/levels.ts`: prensa reubicada a `x=1530`, trampa separada de su área de impacto, 3 QR de `-0.5s` y Folio Express dorado de `-1.5s` en estanterías.
  - `src/types/game.ts`, `src/scenes/LevelTelemetry.ts`: nombre HUD opcional para tokens dorados, preservando el texto “TURNO EXTRA” del Nivel 1.
  - `src/entities/bosses/SealTentacleFX.ts`, `RegistrySealBoss.ts`: extracción de construcción, animación y destrucción de la cadena visual; boss queda en 261 líneas.
  - `src/scenes/LevelHazardFX.ts`: contorno púrpura de tinta, amarillo de zonas lentas y rojo de púas con pulso determinista.
  - `src/scenes/LevelTelemetry.ts`, `tests/smoke.spec.ts`: avisos HUD `¡SELLO INMINENTE!` y `DESTRUYE EL FOLIO VERDE`, validados junto con limpieza tras `R`.
  - `tests/nivel2-polish.spec.ts`: valida geometría elevada, recompensas y contador; la cobertura existente verifica la ruta baja y ambos ciclos del boss.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde: typecheck, build Vite y **28/28** pruebas E2E sin `console.error` ni `pageerror`. `wc -l $(find src -name '*.ts')`: todos ≤300 líneas.

## Fase 4B — Iteración 1 (Codex / GPT-6)
- **Tarea:** Prioridad 3 previa del Minibús, ritmo progresivo y HUD predictivo.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel5): añadir sectores, rachas verdes y avisos de carril`)
- **Cambios clave:** MinibusRoadBuilder y MinibusFX separados de MinibusStage. Avenida Fiscal, Zona de Obras y Hora Pico usan factores 1, 1.2 y 1.4. Medallas a 13.5/15.5/18 s. Cada tercer verde resta 500 ms y recupera 600 ms de recarga. HUD con sector y aviso de carril, telemetría aditiva y pruebas de ruta y racha.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 29/29 pruebas. Vite avisa del tamaño del paquete. Todos los archivos TypeScript de src cumplen el límite de 300 líneas.
- **Notas para el siguiente agente:** Auditar el bloque de tres commits. Sigue la prioridad 4. Mantener cada lista de obstáculos ordenada por Y descendente para el HUD.

## Fase 4B — Iteración 2 (Codex / GPT-6)
- **Tarea:** Prioridad 4, incorporar taxis, aceite y semáforos dinámicos.
- **Rama / Commit:** agent/codex/niveles-1-2 ([CODEX/gpt-6] feat(nivel5): incorporar taxis, aceite y semáforos dinámicos)
- **Cambios clave:** MinibusTraffic usa delta independiente del tiempo puntuado. Se añadieron intermitentes, colisiones, aceite rompible con turbo, luces con preaviso y telemetría. Playwright cubre esquiva, frenado, bocina y reinicio.
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify en verde, typecheck, build y 31/31 pruebas. Todos los archivos de src ≤300 líneas.
- **Notas para el siguiente agente:** Sigue el retén doble de Hora Pico. Extraer lógica antes de ampliar MinibusRun.

## Fase 4B — Iteración 3 (Codex / GPT-6)
- **Tarea:** Prioridad 5, completar Hora Pico con retén doble y recibos express.
- **Rama / Commit:** agent/codex/niveles-1-2 ([CODEX/gpt-6] feat(nivel5): completar Hora Pico con retén doble y recibos express)
- **Cambios clave:** Patrulla en carriles 1 y 2, carril 3 libre y bocina por 0.9 s. Dos recibos de 0.8 s. MinibusRoute centraliza avisos, MinibusRushFX dibuja estelas, escape y sirena con limpieza en SHUTDOWN. Pruebas de victoria, derrota, pago y reinicio.
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify en verde, typecheck, build y 33/33 pruebas. Todos los archivos de src ≤300 líneas.
- **Notas para el siguiente agente:** Prioridades 1–5 de Codex listas para auditoría de AG.

## Fase 4C — Iteración 5A (Codex / GPT-6)
- **Tarea:** Base pixel art de la avenida y baches. Fase 4C dividida en ocho pasos con dependencias y responsables.
- **Rama / Commit:** agent/codex/niveles-1-2 ([CODEX/gpt-6] feat(nivel5): integrar al Ciudadano en el minibús y dibujar baches pixel art)
- **Cambios clave:** MinibusPixelArt compone el primer cuadro de player_sheet.png con cuatro estados del bus. Taxi, baches, aceite y asfalto procedurales. Corregido relanzamiento del HUD tras R y solape inicial de taxi y semáforo. Captura en [avenida-5a.png](docs/nivel5/avenida-5a.png).
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify en verde, typecheck, build y 34/34 pruebas. Se verificó visualmente conductor y HUD tras R. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** Codex toma 5B (Paceña y Huari) en el siguiente loop. OC puede preparar 5C en su rama tras integrar 5A. Coordinar minibus.ts y MinibusStage.ts. Niveles 1–2 sin cambios.

## Fase 4C — Iteración 5B (Codex / GPT-6)
- **Tarea:** Paceña y Huari opcionales con patinaje y controles invertidos.
- **Rama / Commit:** agent/codex/niveles-1-2 ([CODEX/gpt-6] feat(nivel5): añadir Paceña y Huari con derrape temporal)
- **Cambios clave:** MinibusDrinks usa delta para el desplazamiento lateral y la inversión. Paceña descuenta 800 ms y dura 2400 ms. Huari descuenta 1100 ms y dura 3000 ms. La segunda renueva el efecto. HUD independiente del aviso de ruta y sprites procedurales. [Captura](docs/nivel5/pacena-5b.png).
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify en verde, typecheck, build y 36/36 pruebas. Incluye victoria sin botellas, recogida encadenada con flechas y A/D, turbo, expiración y R. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** 5C (OC) y 5D (Hermes) preceden a 5E (Codex). MinibusRun tiene 294 líneas. Extraer la coordinación del duelo en un módulo propio.

## Documentación — Autoría de Codex
- **Tarea:** Identificar en TASKS.md el agente y modelo que realizaron cada tarea.
- **Rama / Commit:** agent/codex/niveles-1-2 (`[CODEX/gpt-6] docs(agentes): registrar autoría y eximir cambios exclusivos de Markdown`)
- **Cambios clave:** Las prioridades 1–5 y los loops 5A–5B incluyen firma y commit de implementación. Sin cambios en las asignaciones pendientes.
- **Verificación:** Siete entradas contrastadas con git log y la bitácora. Revisión documental del diff. Se explicitó la excepción para cambios exclusivos de Markdown en AGENTS.md, AGENT_LOOP.md y COLLABORATION.md.
- **Notas para el siguiente agente:** Mantener la firma de implementación al cambiar el estado de revisión.

## Auditoría e Integración — Nivel 2 y Nivel 5 Base de Codex (Antigravity / Gemini-4-Hydrogen)
- **Tarea:** Auditar e integrar en `main` los commits `52be7c9` (Nivel 2) y `54db71e` (Nivel 5 sectores/refactor/racha verde/HUD predictivo) de Codex (`[CODEX/gpt-6]`).
- **Cambios clave:**
  - Verificados `SealTentacleFX.ts` (61), `RegistrySealBoss.ts` (261), `MinibusRoadBuilder.ts` (81), `MinibusFX.ts` (69), `MinibusStage.ts` (164), `MinibusRun.ts` (287): todos ≤300 líneas, telemetría aditiva preservada y limpieza correcta en `SHUTDOWN`.
  - `TASKS.md`: aprobada y marcada `[x]` la revisión de Nivel 2 y la base de Nivel 5 (refactor, 3 sectores, racha verde, HUD predictivo); quedan pendientes Prioridades 1–4 de Nivel 5 (sprites del Ciudadano Digital en minibús, trabas/agentes/coimas, malas carreteras + Paceña/Huari, tráfico móvil rival + balance).
  - `COLLABORATION.md`: actualizado el prompt de Codex para continuar directamente desde Prioridades 1–4 del Nivel 5.
- **Notas para Codex:** Actualizar la rama de trabajo desde `main` antes de iniciar Prioridad 1 (sprites); `MinibusRun.ts` está en 287 líneas, extraer lógica de nuevos peligros a helpers (ej. `MinibusHazards.ts`) para mantenerse ≤300 líneas.

## Fase 4B — Prioridad 1 actualizada (Codex / GPT-6)
- **Tarea:** Sprites del Ciudadano al volante y de los peligros.
- **Rama / Commit:** agent/codex/niveles-1-2 (`[CODEX/gpt-6] feat(nivel5): distinguir el derrape y animar los agentes de tránsito`)
- **Cambios clave:** Incorporada main (0fab298) con sus auditorías, ajuste de etiquetas de plataformas y nuevas prioridades, conservando las firmas y la fase 4C. Visor cian sobre el cuadro original, franja de trufi, textura de derrape, espuma en botellas, agente con billete animado y barrera visible hasta pagar. [Captura de Playwright](docs/nivel5/reten-sprites.png).
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify pasó typecheck, build y 36/36 pruebas. Comprobadas las texturas activas en marcha, turbo, derrape, daño y R. Todos los archivos TypeScript de src cumplen el límite de 300 líneas.
- **Notas para el siguiente agente:** Prioridad 2 de fase 4B. Reutilizar MinibusTraffic, los retenes dobles y los sprites existentes. Mejorar la legibilidad del precio y la animación de pago. 5E depende de 5C y 5D.

## Fase 4B — Prioridad 2 (Codex / GPT-6)
- **Tarea:** Trancas burocráticas y coimas visibles del Nivel 5.
- **Rama / Commit:** agent/codex/niveles-1-2 (`[CODEX/gpt-6] feat(nivel5): añadir trancas burocráticas y animar el pago de coimas`)
- **Cambios clave:** Cuatro trancas con demora única de 0.7–1 s y aviso de carril. Retenes con [oferta](docs/nivel5/oferta-coima.png), [pago](docs/nivel5/pago-coima.png) y boleta por desacato. MinibusRuntime separa los contratos y MinibusCheckpoints dibuja las vistas. Se conservan el semáforo dinámico y la patrulla doble.
- **Verificación:** PLAYWRIGHT_PORT=4176 npm run verify pasó typecheck, build y 40/40 pruebas. Incluye cobro único de las trancas, pago, desacato, R y victoria sin golpes. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** Prioridad 3. Reutilizar MinibusDrinks y MinibusTraffic para calamina, avisos y telemetría de patinaje.

## Fase 5 — Iteración 1: Controles Mobile-First (Antigravity / Gemini-4-Hydrogen)
- **Tarea:** Diseñar e implementar controles táctiles Mobile-First con máximo 2–3 botones en pantalla, Auto-Disparo Inteligente en plataformas, multi-touch, safe-area y cero regresión en teclado PC (sin tocar archivos de Nivel 5 en desarrollo por Codex).
- **Cambios clave:**
  - `index.html`, `src/main.ts` (31 líneas): viewport `viewport-fit=cover`, `touch-action: none`, `overscroll-behavior: none`, aviso sutil en orientación vertical (`#rotate-hint`) y `input.activePointers: 4` para multi-touch real en Phaser.
  - `src/utils/mobile.ts` (146 líneas) y `src/entities/PlayerInput.ts` (53 líneas): autodetección táctil (`AUTO/ON/OFF`, query `?mobile=1/0`), estado virtual compartido y fusión limpia con teclado PC en `Player.ts` (286 líneas).
  - `src/entities/MobileControls.ts` (230 líneas) y `src/entities/AutoAim.ts` (48 líneas): 3 controles en plataformas (`◀ MOVER ▶` unificado + `SALTAR` + `DASH` + Auto-Disparo Inteligente para esbirros, Folio Verde y bosses) y 3 botones en Nivel 5 (`◀ IZQ` + `DER ▶` + `⚡ TURBO`) más botones rápidos `↻` / `☰` en barra superior con limpieza en `SHUTDOWN`.
  - `src/scenes/HudOverlay.ts` (148 líneas), `src/scenes/HudScene.ts` (227 líneas) y `src/scenes/MenuScene.ts` (257 líneas): panel de victoria/derrota con botones táctiles (`↻ REPETIR`, `▸ SIGUIENTE`, `☰ MENÚ`) y selector `📱 MÓVIL: AUTO/ON/OFF` en el menú.
  - `src/scenes/LevelScene.ts` (280 líneas), `src/scenes/LevelFlow.ts` (85 líneas), `src/scenes/LevelTelemetry.ts` (198 líneas), `src/types/gameTelemetry.ts` (99 líneas): integración de `AutoAim`, corrección de ciclo de vida de `HudScene` al reiniciar con `R`/`↻` y telemetría aditiva (`mobileControlsVisible`, `mobileAutoShoot`, `touchLeft`, `touchRight`).
  - `tests/mobile-controls.spec.ts` (191 líneas): cobertura E2E móvil (`844×390`, `hasTouch: true`) en Nivel 1 (3 controles + Auto-Disparo + reinicio `↻` + retorno `☰`) y Nivel 5 (`◀ IZQ`, `DER ▶`, `⚡ TURBO`, `↻`) sin `console.error` ni `pageerror`.
- **Notas para el siguiente agente:** Al integrar la rama de Codex de Nivel 5, aplicar en `MinibusScene.ts` el mismo ajuste de ciclo de vida de `HudScene` que en `LevelScene.ts` (evitar `this.scene.stop('HudScene')` durante `restart()` para que el HUD táctil permanezca visible tras `R`/`↻` también en Nivel 5).

## Fase 5 — Integración del HUD del Minibús (Codex / GPT-6)
- **Tarea:** Conservar el HUD de Antigravity al reiniciar con R o ↻, detenerlo al salir y probar los toques tras volver al Nivel 5.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] fix(nivel5): conservar los controles táctiles al reiniciar el minibús`)
- **Cambios clave:** Integrado `8500bb6` de [AG/Gemini-4-Hydrogen]. En `MinibusScene.ts`, Codex conserva la escena de controles al reiniciar y la detiene al salir al menú. Se ampliaron las pruebas de `tests/mobile-controls.spec.ts` sin cambiar los atajos de teclado.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 42/42 pruebas. Se probaron reinicios con ↻ y R, cambio de un solo carril por toque, turbo y retorno al nivel en 844×390. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** Continuar la prioridad 3 de 4B comprobando también la inversión de los botones táctiles.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Móvil): Probar el botón de repetir del panel de derrota en un dispositivo táctil y comprobar que las acciones del viaje anterior no se repiten.

## Fase 4B — Prioridad 3 (Codex / GPT-6)
- **Tarea:** Malas carreteras y cervezas Paceña y Huari con patinaje en el Nivel 5.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel5): añadir calamina, asfalto roto y derrapes diferenciados por cerveza`)
- **Cambios clave:** `MinibusHazards` detecta baches, aceite, calamina y asfalto roto, incluso al entrar de lado. El turbo despeja la superficie antes o después del contacto. `MinibusDrinks` separa el sentido inicial de cada derrape y conserva el bonus y la inversión temporal. `MinibusStage` y `MinibusFX` dibujan huellas, espuma y sacudidas. El HUD muestra el peligro, la recuperación y la dirección de los controles. Se añadieron `minibusSkidding`, `minibusSkids` y `minibusHazardNotice`.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 48/48 pruebas. El primer recorrido de la suite se quedó antes del jefe del Nivel 2. Se repitió sin modificar la prueba. Se validaron la entrada lateral, la rotura con turbo, la duración independiente del derrape y el frenado, los botones táctiles invertidos y R. Capturas en `docs/nivel5/` y todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** Prioridad 4. El primer taxi puede completar su aviso fuera de la pantalla. Conviene activar los intermitentes según la distancia al jugador.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Calzada): Añadir un aviso breve de la próxima franja de asfalto a quien aún tiene el turbo en recarga para que pueda cambiar de carril a tiempo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Derrape): Probar una ruta completa con ambas botellas y controles invertidos, comparando el tiempo y el número de golpes con la ruta sin beber.

## Auditoría e Integración — Nivel 5 Completo + Móvil de Codex (Antigravity / Gemini-4-Hydrogen)
- **Tarea:** Auditar e integrar en `main` los 9 commits de `agent/codex/niveles-1-2` (`cb4e79c`..`7ba6590`: sprites del Ciudadano en minibús, trabas burocráticas, agentes de tránsito y coimas animadas, malas carreteras/calamina/asfalto roto, Paceña/Huari con derrape e inversión temporal, tráfico móvil, retén doble Hora Pico y persistencia de HUD móvil tras `R`/`↻` en Minibús).
- **Cambios clave:**
  - Auditados tamaños en `src/`: todos ≤300 líneas (`TrafficRadarBoss.ts` 300, `Player.ts` 286, `WorldTextures.ts` 284, `LevelScene.ts` 281, `MinibusRun.ts` 280).
  - Revisión visual de capturas en `docs/nivel5/` (`reten-sprites.png`, `oferta-coima.png`, `derrape-movil.png`): sprites pixel art nítidos del Ciudadano al volante, agente corrupto con billete, ofertas de coima y controles táctiles sin solapes críticos.
  - `TASKS.md`: aprobadas (`[x] [CODEX/gpt-6]`) las entregas de Fase 4B (Prioridades 1–3 y bases previas), Fase 4C (`5A`, `5B`) y Fase 5 (`a9a5ae1`); queda pendiente Prioridad 4 de 4B y las tareas `5C`–`5H`.

## Fase 4B — Prioridad 4 (Codex / GPT-6)
- **Tarea:** Tráfico móvil rival, balance y propuestas de mecánicas. Esta entrega cubre también 5C de la fase 4C.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel5): incorporar trufis rivales y equilibrar las rutas de medalla`)
- **Cambios clave:** Los taxis y los trufis 21 y 42 avisan por proximidad antes de cambiar de carril. MinibusTraffic comprueba el trayecto relativo entre cuadros y resuelve cada vehículo una vez. Se añadieron números de ruta, intermitentes, inclinación progresiva, polvo y líneas de velocidad. Oro, plata y bronce en 12,5 s, 14,5 s y 17 s.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 51/51 pruebas. Victoria de oro adelantando los cuatro rivales, ruta de plata sin turbo ni coimas con cuatro pasos de simulación, choque lateral único, derrota y reinicio. Captura en `docs/nivel5/trufi-21.png`. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** 5D de Hermes queda habilitada. Coordinar los pasos de cebra con los intermitentes. 5E de Codex depende de 5D.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Adelantamientos): Conceder 200 ms de recarga de turbo al adelantar dos trufis sin golpes y medir el efecto en la ruta de plata.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Balance): Comparar el porcentaje de choques con la línea 42 usando avisos de 540 y 650 ms en móvil durante Hora Pico.

## Verificación — Acceso al jefe del Nivel 2 (Codex / GPT-6)
- **Tarea:** Hacer reproducible el acceso al Sello-Tentáculo en las dos pruebas del jefe.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] test(nivel2): recorrer las estanterías para llegar al Sello-Tentáculo`)
- **Cambios clave:** El recorrido anterior caía en el hueco bajo la segunda estantería y agotaba los 34 s tras reinicios. El helper usa siete marcas de posición en la ruta alta, dispara a los enemigos y suelta las teclas al finalizar. No se modificaron el nivel ni las aserciones del combate.
- **Verificación:** Tres recorridos de diagnóstico llegaron con cuatro vidas. `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 55/55 pruebas con 5D en el árbol de trabajo.
- **Notas para el siguiente agente:** Cerrar 5D en su commit de Nivel 5.
- [PROPUESTA][CODEX/gpt-6] (Nivel 2 / QA): Al fallar un salto, incluir la coordenada del último estante alcanzado en el mensaje de error.

## Fase 4C — 5D (Codex / GPT-6)
- **Tarea:** Peatones en rojo. 5D y 5G reasignadas de Hermes a Codex por solicitud del usuario.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel5): añadir cruces peatonales en rojo y frenado de emergencia`)
- **Cambios clave:** Dos peatones pixel art avanzan sobre la cebra con la señal en rojo. La bocina los hace volver a la acera incluso durante la recarga. Invadir el paso detiene la marcha 500 ms y suma 600 ms de penalización una vez. MinibusCrossings y MinibusCrossingView separan estado y presentación.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 55/55 pruebas. Cruce libre, frenado, reinicio, derrape y rutas completas. Captura en `docs/nivel5/cebra.png`. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** 5E de Codex. Congelar los relojes de carretera y no registrar nuevos listeners para el duelo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Peatones): Comparar la anticipación del aviso de cebra en móvil con turbo y velocidad normal, y ajustar el margen si el aviso dura menos de medio segundo.

## Fase 4C — 5E (Codex / GPT-6)
- **Tarea:** Pelea de choferes en la parada de Hora Pico.
- **Rama / Commit:** `agent/codex/niveles-1-2` (`[CODEX/gpt-6] feat(nivel5): enfrentar al Ciudadano con el chofer de la línea 21`)
- **Cambios clave:** MinibusDuel pausa el viaje y el cronómetro. El jugador esquiva con IZQ y DER y contraataca con BOCINA. Dos aciertos abren el paso y dos errores terminan el viaje. MinibusDuelView anima al Ciudadano desde player_sheet.png frente al chofer 21 procedural. Se reutilizan las entradas de teclado y móvil. Trancas y recibos se resolvieron en MinibusRoadRows para conservar el límite de líneas.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` pasó typecheck, build y 57/57 pruebas. Victoria, derrota por dirección incorrecta y tiempo agotado, pausa de vehículos, reinicio y vuelta a carretera sin cambiar de carril ni gastar turbo durante el encuentro. Captura en `docs/nivel5/duelo.png`. Todos los TS de src ≤300 líneas.
- **Notas para el siguiente agente:** Probar el recorrido completo en táctil y repetir la comparación visual al recibir los barrios de 5F.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Duelo): Medir aciertos en la primera esquiva en pantallas de 640×360 y comparar con 844×390 antes de ajustar los 1550 ms disponibles.

## Auditoría e Integración — Nivel 5 Trufis, Peatones y Duelo de Choferes (Antigravity / Gemini-4-Hydrogen)
- **Tarea:** Fusionar y subir a `main` los 4 commits de `agent/codex/niveles-1-2` (`c1bf64c`, `35a2fd7`, `e3c467a`, `1f9055a`) sin ejecutar Playwright por instrucción del usuario.
- **Cambios clave:**
  - Auditados tamaños en `src/`: todos ≤300 líneas (`TrafficRadarBoss.ts` 300, `MinibusRun.ts` 288, `Player.ts` 286, `WorldTextures.ts` 284, `MinibusPixelArt.ts` 283, `LevelScene.ts` 281).
  - Verificados `npm run typecheck` y `npm run build` en verde tras el merge, además de revisión visual de `docs/nivel5/trufi-21.png`, `cebra.png` y `duelo.png`.
  - `TASKS.md`: aprobadas (`[x] [CODEX/gpt-6]`) Prioridad 4 de 4B (`c1bf64c`), estabilidad E2E Nivel 2 (`35a2fd7`), `5C`, `5D` (`e3c467a`) y `5E` (`1f9055a`). Quedan pendientes `5F` (`[OC]`), `5G` (`[CODEX]`) y `5H` (`[AG]`).

## Primera etapa — Arte y mecánicas comunes (Codex / GPT-6)
- **Tarea** · Base visual de los cinco escenarios y copia al carbón. Se prioriza esta entrega por indicación del usuario. El diseño profundo de los recorridos se aplaza para la segunda etapa.
- **Rama y commit** · `agent/codex/nivel5-5g` (`[CODEX/gpt-6] feat(juego): integrar arte andino y copia al carbón en puzles y jefes`).
- **Arte** · Nano Banana mediante Gemini Neon produjo portada, fondos, avenida y tres planchas fuente en `art/neon`. El empaquetador de Chromium prepara 12 poses para salto, caída, aterrizaje y dash y dos atlas con 16 poses cada uno. La guía reconoce acciones táctiles y se conservan los atajos del menú.
- **Mecánica** · `CarbonCopy.ts` conserva una copia durante 3,2 s. En Impuestos, los sellos I y II descuentan un segundo. En las cuatro arenas de plataformas, la copia permite devolver un ataque. El duelo del minibús sigue sus propias reglas.
- **Verificación** · `PLAYWRIGHT_PORT=4176 npm run verify` pasó TypeScript, Vite y 60/60 pruebas. La suite incluye carga de recursos, puzle, expiración táctil, contraataque al Sello y reinicio. Todos los TypeScript de src cumplen el máximo de 300 líneas.
- **Relevo** · Pendiente validar gestos y legibilidad en un teléfono físico. 5F, 5G y 5H siguen pendientes. La avenida establece el fondo común. El arte específico de cada barrio y el ajuste de tiempos quedan para sus tareas.

## Fondos Procedurales Ambientales — Estilo Braid + Super Meat Boy (Antigravity / Gemini-4-Neon)
- **Tarea:** Reemplazar los fondos con imágenes IA introducidos por Codex (`panoramas.jpg`, `portada.jpg`, `avenida.jpg`) por fondos procedurales generados por capas con efectos de ambiente vivos inspirados en **Braid** y **Super Meat Boy**.
- **Cambios clave:**
  - Creado `src/assets/BackgroundThemes.ts` (146 líneas): paletas pictóricas, siluetas institucionales y parámetros ambientales diferenciados para Impuestos (catedral fiscal en atardecer dorado + engranajes), Derechos Reales (archivo gótico índigo + péndulos), Tránsito (viaducto al ocaso + teleférico), Aduana (puerto tormentoso + grúas/engranajes) y Minibús.
  - Creado `src/assets/BackgroundAtmosphereFX.ts` (267 líneas): nubes pictóricas desplazables (`TileSprite`), rayos de luz volumétricos (*god rays*) pulsantes, engranajes giratorios, péndulos oscilantes, teleférico, deriva ambiental (motas de polvo, brasas, ráfagas de viento y papeles burocráticos) y atmósfera dinámica de arena de boss, con limpieza completa en `SHUTDOWN`.
  - Refactorizado `src/assets/EnvironmentFactory.ts` (199 líneas): horneado a textura (`generateTexture`) de cielos pictóricos, horizontes andinos/institucionales y arcos arquitectónicos en paralaje para 60 FPS fluidos en móvil y headless; añadido `buildMenuBackground()` para `MenuScene.ts`.
  - Actualizados `src/scenes/BootScene.ts`, `src/scenes/MenuScene.ts`, `src/entities/MinibusRoadBuilder.ts` (asfalto procedural + halos suaves de faroles + deriva ambiental) y `tests/carbon-copy.spec.ts` (confirma que ya no se cargan los JPG de fondo IA) + endurecido el paso de Dash del test de Tramoyista en `tests/smoke.spec.ts`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, 60/60 tests E2E Playwright sin `console.error` ni `pageerror`). Todos los archivos modificados en `src/` están muy por debajo del límite de 300 líneas.

## Fase 1B — Entrada del Funcionario Gárgola (Codex / GPT-6)

- **Tarea** · Animar con sprites la entrada del Funcionario Gárgola en la prisión, con cierre de reja, música, mirada, inhalación y rugido antes del ataque.
- **Rama y commit** · `main` (`[CODEX/gpt-6] feat(nivel1): animar la entrada y el rugido del Funcionario Gárgola`).
- **Cambios** · Se completó la base local del rugido, su síntesis y el respaldo procedural. Nueve poses de la gárgola y seis del Ciudadano para una presentación de 4,42 s. Arcade y el reloj de medalla se pausan durante la entrada. La reja se mantiene cerrada durante la pelea y el segundo rugido deja el control al jugador. [Vídeo, recursos e indicaciones de arte](docs/nivel1/README.md).
- **Verificación** · `PLAYWRIGHT_PORT=4176 npm run verify` pasó TypeScript, Vite y 61/61 pruebas. La suite comprueba la carga de los tres WebP, el orden de las poses, la pausa, la segunda fase, el reinicio con R y el avance de Run Completo. Ningún archivo de `src/` supera las 300 líneas. En Chromium a 640 × 360 se comprobó además que ESC corta el audio y que SALTAR responde al volver a entrar.
- **Relevo** · Pendiente escuchar la mezcla en los altavoces de un teléfono físico. En una próxima iteración se puede probar un salto opcional de la secuencia en reintentos.


## Fase 1B — Funcionario Gárgola en Escenario Tiled sin Cinemática (Antigravity / Gemini Carbon)
- **Tarea:** Integrar los sprites de `sprites_boss_nivel_1.webp` (bajada del estante, aterrizaje y rugido que mueve todo el escenario final), generar poses adicionales de combate, eliminar la cinemática y fondos IA anteriores y armar el escenario final con *assets tiled* como los niveles.
- **Cambios clave:**
  - `public/assets/sprites/gargola.webp` (`1440×1040`, 30 cuadros de `240×208` en grilla `6×5`) y `public/assets/sprites/boss_shelf.webp`: empaquetados y alineados por eje de torso y línea base de pies/pedestal los 24 cuadros originales junto con 6 poses nuevas generadas con Nano Banana (aleteo arriba/abajo `#24`–`#25`, preparación con carpeta roja `#26`, lanzamiento/citación `#27`, congelamiento de cuenta con cristal cian `#28` y daño con lentes torcidos `#29`).
  - Eliminados `src/entities/bosses/GargoyleArena.ts`, `src/entities/bosses/PrisonFX.ts`, `public/assets/sprites/prision.webp`, `public/assets/sprites/ciudadano-prision.webp` y los `.jpg` residuales de fondos IA.
  - Creados `src/assets/TaxArenaTiles.ts` (167 líneas), `src/entities/bosses/TaxArenaBuilder.ts` (128 líneas) y `src/entities/bosses/TaxArenaStage.ts` (230 líneas): corredor y Despacho Final construidos 100% con `TileSprite`s repetibles (`tile_tax_wall`, `tile_tax_wainscot`, `tile_tax_girder`, `tile_tax_pillar`, `tile_tax_shelf`, `tile_tax_cabinet`, `tile_iron_gate`), lámparas colgantes con física de péndulo, placas ministeriales y estante alto derecho desde donde salta el jefe, con temblor sísmico y carpetas volando durante el aterrizaje y el rugido.
  - Refactorizados `src/entities/bosses/BossRoarState.ts` (289 líneas), `src/entities/bosses/TaxMonsterBoss.ts` (266 líneas), `src/entities/bosses/TaxBossCombat.ts` (134 líneas) y `src/entities/bosses/TaxBossFX.ts` (152 líneas) manteniendo todo `src/` ≤ 300 líneas, sin pausar físicas/cronómetro ni ocultar el HUD o los controles táctiles.
  - Actualizado `tests/nivel1-polish.spec.ts` para verificar la ausencia de assets IA, la bajada del estante, aterrizaje, rugido con sacudida real del escenario (`bossArenaShake`), ajuste de lentes (`#21`), poses de combate (`#24`–`#29`), Fase 2, visibilidad de controles móviles y limpieza en `SHUTDOWN` al pulsar `R`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, suite E2E Playwright completa sin `console.error` ni `pageerror`).

## Fase 1B — Aliento del Funcionario y daños del despacho [CODEX/gpt-6]

- **Tarea** · Afinar los dos rugidos sobre la versión local de Gemini en `main`. Se incluyen la base del escenario y los sprites necesarios para el encuentro.
- **Cambios** · El frente de viento empuja al Ciudadano, con inclinación, estela y polvo. Los estantes pivotan, las lámparas y relojes oscilan, las carpetas rebotan y dos desprendimientos dejan grietas en la pared. [Vídeo sin audio](docs/nivel1/rugido-fiscal.webm).
- **Verificación** · TypeScript, build y las cinco pruebas de nivel 1 pasaron con `npm run verify -- src/entities/bosses/TaxBossWind.ts src/entities/bosses/TaxArenaStage.ts tests/nivel1-polish.spec.ts`. Se verificó el retroceso sin input, la fase 2 y el reinicio móvil. La ejecución general se interrumpió tras seis pruebas. Para el commit se verificó una copia aislada del índice con `PLAYWRIGHT_PORT=4176 npm run verify -- tests/nivel1-polish.spec.ts`. Pasaron TypeScript, la compilación y las tres pruebas seleccionadas en Playwright.
- **Revisión** · Probar el salto y el dash contra la ráfaga en móvil. El empuje y los escombros no descuentan vida.

## Fase 2B — Iteración 1 (Grok / grok-4.7)
- **Tarea:** *(Prioridad 1 — Sprites y Animaciones del Boss `RegistrySealBoss`)* Mejorar el spritesheet/texturas del **Sello de Derechos Reales** y añadir animaciones vivas: respiración/flotación en `idle`, retroceso y squash en golpe/impacto, aura de Fase 2 y transición suave.
- **Rama / Commit:** `main` (`[GROK/grok-4.7] feat(nivel2): animar el Sello con respiración, squash y aura de Fase 2`)
- **Cambios clave:**
  - `src/assets/RegistrySealTextures.ts` (58 líneas): fallback procedural 96×108 del sello (corona, ojo, paneles y lacre) y textura `seal_wax_drip`. El PNG `boss_registry.png` sigue siendo la textura principal si carga.
  - `src/entities/bosses/SealBossMotion.ts` (131 líneas): flotación y respiración suavizadas por `deltaMs`, squash/retroceso al recibir daño o al impactar el sello, y aura orbital de Fase 2. Limpieza en `destroy()`.
  - `src/entities/bosses/RegistrySealBoss.ts` (279 líneas): integra el movimiento sin cambiar los tiempos de ataque; telemetría aditiva `bossFloatPx`, `bossSquashMilli`, `bossSquashPeakMilli`, `bossHitPulses`, `bossPhaseTwo` y `bossPhaseAura`.
  - `tests/nivel2-polish.spec.ts`: flotación en idle, squash tras un golpe real, aura de Fase 2 y reinicio limpio con `R`.
- **Verificación:** `npm run verify` en verde (`tsc`, `vite build`, 5/5 tests de los últimos cambios: carbon-copy, nivel2-onboarding y nivel2-polish).
- **Notas para el siguiente agente:** Prioridad 2 es el tentáculo (tangente, telegrafiado de `sweep_floor`, retracción por `deltaMs` e hitboxes justas). El dash de llegada deja al jugador en el aire; los disparos al Sello solo conectan al volver al suelo (`playerY >= 450`).

## Fase 2B — Iteración 2 (Grok / grok-4.7)
- **Tarea:** *(Prioridad 2 — Tentáculo Dinámico y Física Justa)* Orientar y escalar el tentáculo, telegrafiar el barrido, retraer por `deltaMs` y recortar hitboxes.
- **Rama / Commit:** `main` (`[GROK/grok-4.7] feat(nivel2): telegrafiar el barrido y afinar el tentáculo del Sello`)
- **Cambios clave:**
  - `src/entities/bosses/SealTentacleFX.ts` (121 líneas): segmentos orientados a la tangente y escalados de la base a la punta; hitbox de cabeza 44×20; franja y etiqueta `⚠ BARRIDO`; retracción `retractToward` independiente de FPS.
  - `src/entities/bosses/SealAttackCycle.ts` (148 líneas): ciclo extraído de `RegistrySealBoss.ts`, con estado nuevo `telegraph_sweep` (`sweepTelegraphMs: 560` en `levels.ts`).
  - `src/entities/bosses/SealSlamFX.ts`: hitbox del charco 78×12 dentro del sprite 96×18.
  - `RegistrySealBoss.ts` (188 líneas) avisa `⚠ ¡BARRIDO EN EL SUELO!` en HUD. Test de telegrafiado y reinicio con `R` en `tests/nivel2-polish.spec.ts`.
- **Verificación:** `npm run verify` en verde (6/6 tests de los últimos cambios). Además pasaron los 3 smoke del Sello (copia, charco de 3 s y Folio Verde).
- **Notas para el siguiente agente:** Prioridad 3 es `SealSlamFX` (línea de caída, salpicadura, burbujas del charco y sacudida de Fase 2). No acortar `telegraphMs: 700`: el smoke mide el charco contra ese aviso.

## Fase 2B — Iteración 3 (Grok / grok-4.7)
- **Tarea:** *(Prioridad 3 — Efectos de Impacto y Charcos de Tinta)* Línea de caída, onda previa, destello, salpicaduras, burbujas del charco y sacudida de Fase 2, sin fugas al pulsar `R`.
- **Rama / Commit:** `main` (`[GROK/grok-4.7] feat(nivel2): dar impacto y burbujas al sello y a los charcos`)
- **Cambios clave:**
  - `src/entities/bosses/SealSlamFX.ts` (271 líneas): el aviso plano pasa a línea de caída con cabezal, onda previa que se cierra y destello al impacto. El choque suelta gotas; cada charco mantiene 3 burbujas hasta expirar. Fase 2 aumenta polvo y sacudida. `destroy()` borra gotas, burbujas y destello.
  - Telemetría aditiva `bossInkFx`. Test en `tests/nivel2-polish.spec.ts` espera salpicadura/burbujas y comprueba que `R` deja charcos y efectos en 0.
- **Verificación:** `npm run verify` en verde (7/7 tests de los últimos cambios).
- **Notas para el siguiente agente:** Prioridad 4 es el vínculo visual boss–Folio Verde, anillos orbitales del escudo, rebote al bloquear y cancelar el `delayedCall` del folio.

## Fase 2B — Iteración 4 (Grok / grok-4.7)
- **Tarea:** *(Prioridad 4 — Escudo y Folio Verde con Vínculo Visual)* Vínculo animado, anillos orbitales, rebote al bloquear, cancelación del timer del folio y `bossReshieldMs` en telemetría y HUD.
- **Rama / Commit:** `main` (`[GROK/grok-4.7] feat(nivel2): enlazar el Folio Verde con el escudo del Sello`)
- **Cambios clave:**
  - `src/entities/bosses/GreenFolioShield.ts` (291 líneas): línea y pulso entre el Sello y el Folio, anillo y hojas orbitales, rebote al bloquear un disparo, y `delayedCall` cancelado en ruptura, `destroy()` y `SHUTDOWN`.
  - `bossReshieldMs`, `bossFolioLink` y `bossShieldBounces` en telemetría. El HUD muestra `FOLIO EN Ns` cuando el escudo está caído y no hay otro aviso de boss.
  - Test E2E en `tests/nivel2-polish.spec.ts`: enlace visible, HP intacto al bloquear, rebote y limpieza con `R`.
- **Verificación:** `npm run verify` en verde (8/8 tests de los últimos cambios).
- **Notas para el siguiente agente:** Las cuatro prioridades de Fase 2B quedan en `[REVIEW]`. El smoke del Folio Verde sigue siendo la prueba de ruptura del escudo.

## Fase 2B — Hoja del Sello (Grok / grok-4.7)
- **Tarea:** Integrar `public/assets/sprites/incoming/boss_nivel_2.png`, revelar la apariencia real al perder vida y animar hojas y sellos con física de Phaser.
- **Rama / Commit:** `main` (`[GROK/grok-4.7] feat(nivel2): revelar al pulpo del Sello según la vida restante`)
- **Cambios clave:**
  - `src/assets/RegistrySealSheet.ts` empaqueta los 30 recortes irregulares en cuadros de 184×164. `BootScene` carga la hoja y conserva el sello anterior si falta.
  - `SealBossReveal.ts` cambia de pose según la vida: sello, grietas, caparazón roto y pulpo. `RegistrySealBoss` deja de aplicar los cuadros `boss_registry*` del atlas `jefes`, que devolvían el sprite al primer recorte.
  - `RegistryArenaFX.ts` mueve 14 hojas y sellos con gravedad, rebote y viento; el golpe y el cambio de fase los levantan y sueltan partículas.
  - Telemetría aditiva `bossRevealStage`, `bossRevealFrame`, `bossShownFrame` y `registryPropCount`. `tests/nivel2-polish.spec.ts` exige pose inicial, props y que en Fase 2 el cuadro visible coincida con la revelación.
- **Verificación:** `npm run verify` en verde (`tsc`, `vite build`, 8/8 tests de los últimos cambios).
- **Notas para el siguiente agente:** A mitad de vida el Sello todavía conserva parte del caparazón y no se desplaza. El siguiente paso es romper la armadura del todo y hacerlo pelear como pulpo.

## Fase 2B — Pulpo a mitad de vida (Grok / grok-4.7)
- **Tarea:** Cuando el Sello llegue a la mitad de vida, romper del todo la armadura y hacer que se mueva y ataque como pulpo.
- **Rama / Commit:** `main` (cambio local posterior a `809e793`, sin commit nuevo)
- **Cambios clave:**
  - `SealBossReveal.ts`: con vida ≤ 50% pasa al pulpo y muestra un instante el cuadro del caparazón roto.
  - `SealOctopusMove.ts`: en Fase 2 persigue al Ciudadano con velocidad de Arcade, respeta la arena y deja una distancia mínima. Los valores `octopusSpeed`, `octopusStandoff` y `octopusHopMs` están en `levels.ts`.
  - `SealBossMotion.ts` sigue la X del pulpo y añade un salto corto. Telemetría aditiva `bossX`. El test de Fase 2 exige etapa 3, cuadro de pulpo y desplazamiento.
- **Verificación:** `npm run verify` en verde (`tsc`, `vite build`, 8/8 tests de los últimos cambios).
- **Notas para el siguiente agente:** El sello que cae en el ataque telegrafiado sigue siendo el proyectil de la Fase 1. El cuerpo ya usa las poses de mazo del pulpo.

## Editor de escenarios — Iteración 1 (Codex/gpt-6)
- **Tarea:** Editor gráfico local de mapas para los niveles 1–4, con objetos arrastrables, patrullas, historial, borrador jugable y guardado de JSON versionable.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] feat(editor): editar y probar mapas de los niveles 1 a 4`)
- **Cambios clave:**
  - `editor/Stage.tsx` (160 líneas) y `editor/model.ts` (128 líneas) gestionan la edición en SVG y el historial. `editor/play.ts` (24 líneas) ejecuta el borrador en Phaser.
  - `editor/server.ts` (63 líneas) comprueba la revisión antes de guardar. El editor y el juego validan los cuatro JSON con el mismo esquema.
  - `tests/editor.spec.ts` (90 líneas) verifica edición, prueba del borrador, persistencia y conflictos con copias temporales.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde con TypeScript, Vite y 17/17 pruebas. La comparación profunda de LEVELS con 120ceb6 confirmó que se conservan los cinco niveles.
- **Notas para el siguiente agente:** Ejecutar `npm run editor` y consultar README.md. El minibús requiere un diseño por carriles. El esquema no comprueba si cada salto es alcanzable.

## Editor de escenarios — Plan de generación y ampliación (Codex/gpt-6)
- **Tarea:** Asignar a Antigravity / Gemini la generación y extensión de niveles.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] docs(editor): asignar a Gemini la generación y ampliación de niveles`)
- **Cambios clave:** TASKS.md recoge E1–E5 con criterios de aceptación para ampliar el mapa, generar recorridos completos o parciales y guardar niveles independientes.
- **Verificación:** Revisión del diff de Markdown.
- **Notas para el siguiente agente:** Empezar por E1. Revisar los límites fijos en editor/Stage.tsx, editor/model.ts y src/data/levelDefs/mapSchema.ts. Preservar las ediciones locales de mapas.

## Editor — Vista de juego (Codex/gpt-6)
- **Tarea:** Compartir la construcción del mundo Phaser entre edición y juego, alinear el lienzo y comprobar los cuatro escenarios.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] fix(editor): mostrar el mundo de Phaser en el lienzo de edición`)
- **Cambios clave:** `LevelScene.ts` (298 líneas) comparte la construcción del escenario. `editor/previewScene.ts` (47 líneas) reutiliza la carga de recursos y detiene la simulación. El SVG y el canvas comparten tamaño y desplazamiento.
- **Verificación:** `npm run verify` en verde, 2/2 pruebas del editor. Además, 6/6 pruebas de smoke y revisión de capturas de los cuatro niveles.
- **Notas para el siguiente agente:** El panorama reúne cámaras contiguas. El paralaje puede cambiar en las uniones. Probar reproduce el movimiento real.

## Editor — Coordinación (Codex/gpt-6)
- **Tarea:** Separar arte y parametrización y preparar el ciclo local de Grok.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] chore(editor): organizar el ciclo de Grok y el trabajo visual de Gemini`)
- **Cambios clave:** A1–A4 para Gemini, E1–E10 para Grok. El script local comprueba la rama, el árbol de trabajo y la entrega de un commit por vuelta. COLLABORATION.md explica inicio, consulta y parada.
- **Verificación:** `npm run verify` completado sin pruebas seleccionadas por el cambio de scripts y documentación. Bash validó la sintaxis y el script rechazó su ejecución en main.
- **Notas para el siguiente agente:** Revisar cada rama antes de incorporar entregas. Grok mantiene la cola con un inventario de opciones fijas.

## Editor — Comparación visual (Codex/gpt-6)
- **Tarea:** Ajustar la iluminación al ancho de cámara y comparar cielo y suelo con Probar en los cuatro niveles.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] fix(editor): alinear el cielo con la cámara del juego`)
- **Cambios clave:** `editor/previewScene.ts` (47 líneas) dimensiona la cámara antes de construir el mundo. `EnvironmentFactory.ts` (209 líneas) genera la textura del cielo por tamaño de cámara. `tests/editor.spec.ts` (213 líneas) mide diferencias de color en dos recortes de cada escenario.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde con TypeScript, compilación y 3/3 pruebas. En la comparación inicial la diferencia media por canal del cielo fue de 18,1 a 28,7 sobre 255. Tras el ajuste se midieron de 0,8 a 9,7 puntos.
- **Notas para el siguiente agente:** Se comprueba la primera pantalla de cada escenario. Las uniones entre cámaras y la continuidad del paralaje siguen en A1.

## Editor y Dirección Visual — Sprites finales individuales, A4 y A1 (Antigravity / Gemini-Helium-Medium)
- **Tarea:** Separar todos los sprites finales del videojuego (siempre un archivo PNG por sprite) en una carpeta dedicada y avanzar tareas asignadas `[AG]` (**A4 · Biblioteca visual** y **A1 · Fondos**).
- **Rama / Commit:** `agent/ag/arte-editor` (`[AG/Gemini-Helium-Medium] feat(sprites,editor,fondos): exportar 244 sprites individuales, corregir biblioteca visual y paralaje continuo`)
- **Cambios clave:**
  - `scripts/export-final-sprites.mjs` + `package.json` (`npm run sprites:export`): exportador reproducible con Playwright y Vite que genera `sprites_finales/` con **244 PNG individuales** (1 archivo por sprite, sin hojas empaquetadas ni UUID internos de texto), organizados en `ciudadano/` (56), `funcionarios/` (19), `jefe1_gargola/` (32), `jefe2_sello/` (31), `jefes_atlas/` (16), `minibus/` (33) y `procedurales/` (57), además de `manifest.json` y `README.md`. Al vivir en la raíz no engorda `dist/`.
  - `editor/spriteMeta.ts` (204 líneas): añadido `player_actions.png` (`672×52`) que faltaba respecto a `BootScene.ts` y corregidas dimensiones reales (`jefes.png` `416×432`, `boss_registry.png` `96×108`, `minion_inspector.png` `42×46`, `minion_cajero.png` `46×46`, `minion_tramoyista.png` `52×46`).
  - `editor/style.css` (115 líneas): `object-fit: contain` en miniaturas `.thumb img` y eliminado `min-width/min-height: 64px` en `.preview-box img` para evitar deformación/recorte en hojas anchas.
  - `src/assets/EnvironmentFactory.ts` (228 líneas): capas lejano/medio/cercano convertidas a `tileSprite` continuo (`addSeamlessParallax`) con limpieza en `SHUTDOWN` y cierre derecho del horizonte alineado al izquierdo (`y=318`) para soportar cualquier ancho de mundo sin cortes.
- **Verificación:** `npm run sprites:export` exportó **244 PNG individuales** sin errores. `npm run verify` en verde (`tsc --noEmit`, `vite build`, `2/2` tests E2E de `tests/editor.spec.ts` sin `console.error` ni `pageerror`).
- **Notas para el siguiente agente:** Continuar con **A2 · Ciudadano y funcionarios** y **A3 · Jefes y escenarios** en `agent/ag/arte-editor`. Al añadir o editar sprites/texturas procedurales, ejecutar `npm run build && npm run sprites:export` para mantener sincronizada `sprites_finales/`.

## Integración de arte del editor (Codex/gpt-6)
- **Tarea:** Integrar A1 y A4 de Gemini en `main` desde `d1c2ee4`.
- **Cambios clave:** Se conserva el cielo por cámara. Cada capa repetible usa el factor de desplazamiento de Phaser para respetar las cámaras del panorama.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde, 3/3 pruebas. Se comprobaron los nombres únicos, las cabeceras y las dimensiones de los 244 PNG del manifiesto.
- **Notas para el siguiente agente:** Se mantiene el worktree de Gemini para continuar el arte.

## Editor — E1 Ancho variable (Grok / grok-4.7)
- **Tarea:** **E1 · Ancho variable y arena final.** Admitir `worldWidth` en el JSON con 2800 px por defecto para mapas antiguos. Compartir límites entre esquema, arrastre, patrullas, lienzo, minimapa, vista previa y juego. Desplazar juntos la arena, el disparador, el jefe y los elementos ligados al combate. Probar un mapa antiguo y otro de 4200 px con reinicio y acceso al jefe.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): admitir ancho variable y desplazar la arena final`)
- **Cambios clave:**
  - `src/data/levelDefs/mapSchema.ts` acepta `worldWidth` (1920–8400 px, 2800 por defecto) y rechaza coordenadas fuera de ese ancho.
  - `src/data/levelDefs/mapWorld.ts` (50 líneas) aplica el ancho al nivel y desplaza arena, disparador, jefe y folios.
  - El editor expone el control en px, restaura el valor original, deshace/rehace y redimensiona lienzo, minimapa y vista previa.
  - El despacho de Impuestos mueve estantes, reloj, placas y aterrizaje con la arena. `tests/editor-world.spec.ts` cubre el mapa antiguo y uno de 4200 px con `R` y acceso al jefe.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 15/15 tests de los últimos cambios).
- **Notas para el siguiente agente:** E2 puede insertar el tramo nuevo antes de la arena ya desplazable. Los mapas antiguos siguen sin `worldWidth` en disco.

## Integración del ancho variable (Codex/gpt-6)
- **Tarea:** Integrar E1 de Grok desde `13e8abc` sobre la integración de Gemini `2212027` en `main`.
- **Cambios clave:** Se conserva el ajuste de cámara previo al dibujo y se calcula el ancho desde el borrador. La prueba de la Gárgola usa la posición de la repisa para saltar y disparar después del rugido.
- **Verificación:** La primera pasada falló en la segunda fase de Impuestos. Tras ajustar los controles del test, el caso pasó dos veces seguidas y `PLAYWRIGHT_PORT=4176 npm run verify` completó TypeScript, compilación y 16/16 pruebas.
- **Notas para el siguiente agente:** E2 continúa en el worktree de Grok. Cambiar el ancho en E1 desplaza el jefe y deja el tramo nuevo disponible para editar.

## Dirección Visual — Auditoría de anclajes A2 y contraste de escenarios A3 (Antigravity / Gemini-Helium-Medium)
- **Tarea:** Completar **A2 · Ciudadano y funcionarios** y **A3 · Jefes y escenarios** en `agent/ag/arte-editor`.
- **Rama / Commit:** `agent/ag/arte-editor` (`[AG/Gemini-Helium-Medium] feat(arte): auditar anclajes de atlas A2 y reforzar contraste de trampas/escenarios A3`)
- **Cambios clave:**
  - **Auditoría A2 por píxel:** `funcionarios.png` (16/16) y `player_sheet.png` (39/39) presentan `bottomGap=0`. `funcionarios.png` mantiene `cx` exacto por tipo (`inspector` 20.5, `cajero` 22.5, `archivador` 16.5, `tramoyista` 25.5). `player_actions.png` (12/12) se centra en `cx=25.0..25.5`, alineado a `PLAYER_ANCHOR_X=26`. `player_sheet.png` mantiene `idle/walk` en `cx=23.5..25.5` (y `run` `f25..f32` en `19.5..22.5` por inclinación hacia adelante; no se alteró el PNG original para no afectar al Nivel 5).
  - **Auditoría A3 por píxel:** `jefes.png` (16/16) tiene `bottomGap=0` y `cx` constante por jefe (`boss_taxes` 52.0, `boss_registry` 47.5, `boss_traffic_radar` 46.0, `boss_customs_holder` 52.0).
  - `src/assets/TrapTextures.ts` (164 líneas): mayor contraste en las franjas azules, borde oscuro en la base amarilla y contorno de riel en `stamp_press_frame`.
  - `src/assets/TransitTextures.ts` (159 líneas): borde ámbar reforzado y bisel en los tres zócalos de `traffic_light_housing` para distinguir luces apagadas sobre fondos oscuros.
  - `src/assets/CustomsTextures.ts` (117 líneas): chevrones cian más luminosos (`0x5eead4`) y borde ámbar reforzado en `conveyor_belt`.
  - Regenerada `sprites_finales/` (244 PNG individuales) con las texturas actualizadas.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, `11/11` tests E2E de `nivel1-onboarding`, `nivel1-polish`, `nivel3-transito` y `nivel4-aduana` sin `console.error` ni `pageerror`). `npm run sprites:export` regeneró los 244 PNG individuales.
- **Notas para el siguiente agente:** Las cuatro tareas visuales asignadas (`A1`–`A4`) están cerradas en `[x] [REVIEW]` en `agent/ag/arte-editor`. Listo para revisión e integración hacia `main`.

## Integración visual A2–A3 y continuidad del gestor (Codex/gpt-6)
- **Tarea:** Integrar `444304e` en `main` y asignar S1–S5 a Gemini para mejorar el reemplazo de sprites.
- **Cambios clave:** Se conservan ambas bitácoras, las texturas y los PNG de la prensa, el semáforo y la cinta. El nuevo bloque en TASKS.md cubre recurso activo, formatos, cuadros individuales, vista previa y recuperación.
- **Verificación:** `PLAYWRIGHT_PORT=4176 npm run verify` en verde con 11/11 pruebas. Se añadieron 5/5 pruebas ejecutadas de editor y prensa. Comprobados los nombres únicos, cabeceras y dimensiones de 244 PNG contra el manifiesto.
- **Notas para el siguiente agente:** S1–S5 se trabajan en `agent/ag/arte-editor`. Las diez tareas de Grok se mantienen en su sección.

## Editor — E2 Extender a mano (Grok / grok-4.7)
- **Tarea:** **E2 · Extender a mano.** Añadir «Extender nivel» con longitud en píxeles y vista previa de la inserción antes de la arena. Conservar el inicio y el recorrido previo, trasladar el tramo final con sus objetos y permitir editar el espacio añadido. Probar dos ampliaciones seguidas, deshacer cada una en un paso, guardar y reabrir.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): extender el nivel a mano antes de la arena`)
- **Cambios clave:**
  - `editor/extend.ts` (68 líneas) inserta una longitud validada antes de la arena, desplaza el tramo final con patrullas y restaura la extensión guardada.
  - El diálogo «Extender nivel» usa 400 px por defecto, rango en px, vista previa en el lienzo, cancelar, deshacer/rehacer y persistencia en JSON.
  - `tests/editor-extend.spec.ts` cubre dos ampliaciones de 400 px, un deshacer por paso, edición del hueco, guardado y reapertura.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 3/3 tests de los últimos cambios). Además, 5/5 pruebas de `editor.spec.ts`, `editor-world.spec.ts` y `editor-extend.spec.ts`.
- **Notas para el siguiente agente:** E3 puede generar el recorrido sobre este mismo corte previo a la arena. El hueco insertado queda vacío hasta que se edita.

## Editor — E3 Generar un recorrido (Grok / grok-4.7)
- **Tarea:** **E3 · Generar un recorrido.** Crear un borrador desde una plantilla de nivel con longitud, dificultad y semilla reproducible. Combinar tramos con plataformas, fichas, patrullas y peligros del escenario. Comprobar una ruta viable según las físicas de salto y dash y dejar libres la salida y el acceso al jefe. Probar varias semillas, igualdad con los mismos parámetros y un recorrido jugable en Phaser.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): generar un recorrido reproducible desde la plantilla`)
- **Cambios clave:**
  - `editor/generate.ts` (154 líneas) crea el borrador con longitud, dificultad y semilla; conserva inicio y arena de la plantilla y coloca plataformas, fichas, patrullas y peligros del escenario.
  - `editor/physics.ts` y `editor/routeCheck.ts` comprueban salto/dash y dejan libres la salida y el acceso al jefe.
  - El diálogo «Generar recorrido» valida rangos, restaura valores iniciales, deshace en un paso y no escribe disco hasta guardar.
  - `tests/editor-generate.spec.ts` cubre varias semillas, igualdad con los mismos parámetros, persistencia y un recorrido jugable en Phaser.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 4/4 tests de los últimos cambios). Además, 2/2 pruebas de `editor-generate.spec.ts`.
- **Notas para el siguiente agente:** E4 puede reutilizar este generador para rellenar solo el hueco de «Extender nivel».

## Editor — E4 Generar solo la extensión (Grok / grok-4.7)
- **Tarea:** **E4 · Generar solo la extensión.** Ofrecer «Generar tramo» en el diálogo de E2. Enlazar ambos extremos sin alterar el recorrido anterior. Permitir regenerar, probar, aceptar o cancelar. Comprobar que cancelar conserva el borrador, aceptar se deshace en un paso y el disco solo cambia al guardar.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): generar solo el tramo de la extensión`)
- **Cambios clave:**
  - `editor/generateStretch.ts` (152 líneas) inserta la longitud, rellena el hueco con plataformas, fichas, patrullas y peligros del escenario y enlaza el recorrido previo con la arena.
  - El diálogo «Extender nivel» ofrece «Generar tramo» con dificultad y semilla, vista previa, regenerar, probar, aceptar o cancelar.
  - `tests/editor-stretch.spec.ts` cubre varias semillas, conservación del recorrido previo, cancelar, regenerar, probar, un deshacer, guardado y acceso al jefe.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 4/4 tests de los últimos cambios). Además, 5/5 pruebas de `editor-stretch.spec.ts`, `editor-extend.spec.ts` y `editor-generate.spec.ts`.
- **Notas para el siguiente agente:** E5 puede guardar el mapa extendido o generado como un nivel nuevo sin tocar los cuatro originales.

## Editor — Auditoría E2–E4 (Grok / grok-4.7)
- **Tarea:** Cada cuarta vuelta audita las tres anteriores y corrige una regresión o amplía una prueba de cobertura.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] fix(editor): restaurar la extensión sin dejar el tramo generado`)
- **Cambios clave:**
  - La auditoría de E2–E4 encontró que «Restaurar extensión original» dejaba plataformas y fichas del tramo generado dentro de la arena, y que «Restaurar ancho original» recortaba el ancho sin recolocar los objetos desplazados.
  - `editor/extend.ts` (103 líneas) retira el hueco insertado antes de devolver el tramo final y distingue una extensión real de un cambio de `worldWidth`.
  - El inspector usa esa restauración cuando el tramo final se desplazó. `tests/editor-stretch.spec.ts` cubre los cuatro mapas, el botón de extensión y el de ancho.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests de los últimos cambios). Además, 8/8 pruebas de `editor-world.spec.ts`, `editor-extend.spec.ts`, `editor-generate.spec.ts` y `editor-stretch.spec.ts`.
- **Notas para el siguiente agente:** E5 puede guardar el mapa restaurado o extendido como un nivel nuevo. Queda pendiente el foco inicial de los diálogos.

## Editor — E5 Guardar como nivel nuevo (Grok / grok-4.7)
- **Tarea:** **E5 · Guardar como nivel nuevo.** Crear, nombrar, duplicar y reabrir mapas independientes de los cuatro originales. Validar identificadores y conflictos, conservar la plantilla de jefe y permitir jugar la copia desde el menú tras compilar. Verificar la persistencia y que los originales quedan intactos. Documentar el flujo en README.md.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): guardar copias independientes y jugarlas desde el menú`)
- **Cambios clave:**
  - `src/data/levelDefs/mapCatalog.ts` valida identificadores, títulos, plantillas y conflictos. Las copias viven en `maps/custom/` con catálogo `maps/catalog.json`.
  - El editor crea, nombra, duplica y reabre copias. Conserva la plantilla de jefe y no escribe los cuatro JSON originales.
  - El juego compilado carga `dist/level-maps/` y lista las copias en el menú. `tests/editor-library.spec.ts` cubre persistencia, conflictos, originales intactos y juego desde el menú.
  - El flujo queda documentado en `README.md`.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 4/4 tests de los últimos cambios). Además, 2/2 pruebas de `editor-library.spec.ts`.
- **Notas para el siguiente agente:** E6 puede exponer propiedades opcionales del inspector sobre originales y copias. Queda pendiente borrar una copia del catálogo.

## Integración de mapas E2–E5 (Codex/gpt-6)
- **Tarea:** Integrar las cinco entregas de Grok hasta `6872a0e` en `main`.
- **Cambios clave:** El tema de la plantilla respeta el tamaño de cámara. La carga de archivos de Vite se limita al arranque del navegador. Las copias y los borradores aplican una sola vez el desplazamiento de la arena. El encabezado queda dentro de la ventana al editar extensiones.
- **Verificación:** `npm run verify` en verde con 12/12 pruebas, incluidas las de generación, extensión, persistencia y acceso desde el menú. La prueba de extensión manual pasó también dos veces por separado.
- **Notas para el siguiente agente:** Los módulos de datos compartidos con Playwright deben poder importarse en Node sin transformaciones de Vite.

## Editor — S1 Identificar el recurso activo (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S1 · Identificar el recurso activo.** Mostrar qué archivo, atlas y cuadro usa cada personaje en el juego. Distinguir los PNG de respaldo y ofrecer un acceso directo a la hoja activa. Verificar Ciudadano, funcionario y jefe frente a las claves de Phaser, incluidas las excepciones de Gárgola y Sello.
- **Rama / Commit:** `agent/ag/arte-editor` (`[AG/Gemini-Helium-Medium] feat(editor): identificar recurso activo, respaldos y excepciones de sprites (S1)`)
- **Cambios clave:**
  - `editor/spriteMeta.ts`: añadido `SpriteRuntimeInfo` (`role`, `textureKey`, `activeFile`, `activeAtlas`, `activeFrames`, `note`) para cada entrada alineado con `BootScene.ts`, `PlayerAnims.ts`, `Minion.ts`, `BaseBoss.ts`, `TaxMonsterBoss.ts`, `RegistrySealBoss.ts` y `RegistrySealSheet.ts`. Añadida entrada de solo lectura `incoming/boss_nivel_2.png` (`boss_nivel_2_src → boss_nivel_2`, 30 cuadros `184×164`).
  - `editor/SpritesModal.tsx`: badges `ACTIVO` / `RESPALDO` / `ESCENARIO`, renombrado de la etiqueta interna de copia `.backups/` a `copia previa` para no confundirla con PNG de respaldo, panel `sprite-runtime-info` con archivo activo, clave Phaser, atlas y cuadros, acceso directo `Ir a la hoja activa: <archivo>`, encabezado `PNG DE RESPALDO (NO ACTIVO EN EL JUEGO)` en la comparativa y protección de solo lectura para `incoming/boss_nivel_2.png`.
  - `editor/style.css`: estilos compactos para badges de rol, bloque de información runtime y botón de atajo.
  - `tests/editor.spec.ts`: nuevo caso Playwright verificando Ciudadano (`player.png` → `player_sheet.png`, `player_dash.png` → `player_actions.png`), funcionario (`minion_inspector.png` → `funcionarios.png`), excepciones de Gárgola (`boss_taxes.png` → `gargola.webp`) y Sello (`boss_registry.png` → `incoming/boss_nivel_2.png` con imagen cargada y guardado deshabilitado) y atlas `jefes.png`, sin `console.error` ni `pageerror`.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, `4/4` tests en `tests/editor.spec.ts` usando copias temporales).
- **Notas para el siguiente agente:** Continuar con **S2 · Guardar en el formato correcto** en `agent/ag/arte-editor`. No se modificó arte original ni tareas de Grok.

## Integración de sprites S1 (Codex/gpt-6)
- **Tarea:** Recuperar e integrar la entrega de Gemini sobre los recursos activos del juego.
- **Rama / Commit:** `main`, integración de `5080c90` sobre `8fc0f32`.
- **Cambios clave:** Se conservan los atajos a las hojas activas y las marcas de respaldo del gestor junto con la biblioteca de mapas y los ajustes del lienzo.
- **Verificación:** `npm run verify` en verde en la rama de Gemini y tras la fusión, con 4/4 pruebas en cada ejecución.
- **Notas para el siguiente agente:** Continuar con S2, formato real y dimensiones antes de guardar.

## Coordinación del editor — Ciclos de trabajo (Codex/gpt-6)
- **Tarea:** Sincronizar los ciclos de Gemini y Grok con la fusión verificada y preservar el turno de auditoría de Grok después de integrar.
- **Rama / Commit:** `main` (`[CODEX/gpt-6] chore(editor): continuar las colas de sprites y mapas tras la integración`).
- **Cambios clave:** S6–S8 y E11–E13 amplían el backlog. El script de Gemini valida el alcance, verifica y confirma los cambios locales. Grok cuenta sus entregas de editor en el historial integrado.
- **Verificación:** `npm run verify` completado sin pruebas seleccionadas para scripts. Ambos scripts pasan `bash -n`. En un repositorio temporal con comandos simulados se comprobó que Gemini no genera commit si falla la verificación y que crea uno cuando pasa.
- **Notas para el siguiente agente:** Los servicios de usuario y los comandos de seguimiento se documentan en COLLABORATION.md. La próxima entrega de Gemini es S2 y la de Grok es E6.

## Editor — S2 Guardar en el formato correcto (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S2 · Guardar en el formato correcto.** El procesador actual siempre exporta PNG. Respetar PNG o WebP según el destino, conservar alfa y validar formato real y dimensiones en el servidor antes de escribir. Probar archivos incompatibles, hojas truncadas y restauración byte por byte sin tocar el original ante errores.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `editor/spriteImageInfo.ts` (nuevo): validación binaria de PNG (`IHDR`, `IDAT`, `IEND`, longitud exacta sin truncamiento ni basura) y WebP (`RIFF`/`WEBP`, `VP8X`/`VP8L`/`VP8 `, `ANMF`, longitud RIFF y chunks sin truncamiento), extracción de dimensiones reales y parser estricto `parseDataUrlImage`.
  - `editor/spriteProcessor.ts`: añadido `outputMime?: 'image/png' | 'image/webp'` en `ProcessOptions`, exportación respetando PNG o WebP (`toDataURL(mime, 1)`), verificación de que el navegador respetó el formato solicitado y retorno del `mime` real.
  - `editor/SpritesModal.tsx`: propaga `active.mime` al procesador, muestra el formato destino/exportado (`PNG` / `WEBP`) en la vista previa y en el mensaje de guardado, y reporta errores reales de codificación.
  - `editor/spriteServer.ts`: rechaza recursos de solo lectura (`403`), valida `Content-Type` / `dataUrl` frente a `entry.mime`, valida formato real, truncamiento y dimensiones exactas **antes** de crear `.backups/` o escribir en disco.
  - `tests/editor-sprites-format.spec.ts` (nuevo): prueba en copias temporales el guardado real PNG y WebP conservando alfa, restauración byte por byte, y rechazo HTTP `400` ante cruce PNG/WebP (honesto y falsificado en cabecera o `dataUrl`), dimensiones erróneas, hojas truncadas (`player_sheet.png`, `gargola.webp`) y basura sin modificar originales ni crear backups espurios.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, 6/6 tests E2E en `tests/editor-sprites-format.spec.ts` y `tests/editor.spec.ts`, cero `console.error`/`pageerror`).
- **Notas para el siguiente agente:** Continuar con **S3 · Sustituir un solo cuadro** en `agent/ag/arte-editor`. No se modificaron recursos originales, claves de Phaser, anclas ni mapas.

## Editor — S3 Sustituir un solo cuadro (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S3 · Sustituir un solo cuadro.** Elegir una pose por nombre o miniatura en hojas y atlas PNG, importar una imagen, ajustar su escala y posición con guía de pies y confirmar el cambio. Comparar los píxeles fuera de la celda y comprobar que los cuadros vecinos y los metadatos siguen intactos.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `editor/spriteFrames.ts`: catálogo de cuadros y etiquetas de pose para `player_sheet.png` (39 cuadros 56×52, ancla X 26), `player_actions.png` (12 cuadros 56×52, ancla X 26) y parser para atlas JSON (`funcionarios.json`, `jefes.json`).
  - `editor/spriteFramePatch.ts`: extracción de miniaturas, vista previa de celda y composición estricta con `clip()` al rectángulo `(x, y, w, h)` para garantizar cero cambios fuera de la celda; soporta escala, desplazamiento X/Y, alineación inferior, chroma-key y recorte automático.
  - `editor/spriteServer.ts`: añadido endpoint de solo lectura `GET /api/sprites/:file/frames` para servir los rectángulos de hojas y atlas sin tocar los archivos `.json`.
  - `editor/FrameEditor.tsx`: interfaz dedicada con filtro por pose o id, tira de miniaturas, comparativa original/propuesta con guía de pies y línea de ancla X, controles de escala/X/Y y botón de confirmación que reutiliza el `PUT /api/sprites/:file` validado en S2.
  - `editor/SpritesModal.tsx` y `editor/style.css`: selector `Hoja completa` / `Un solo cuadro` para hojas y atlas PNG editables y estilos compactos.
  - `tests/editor-sprites-frame.spec.ts`: prueba con copias temporales en `player_actions.png` (`Dash #8`) y `funcionarios.png` (`minion_inspector1`), verificando `insideDiff > 0`, `outsideDiff === 0`, `funcionarios.json` idéntico byte por byte, restauración exacta y cero `console.error`/`pageerror`.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, `5/5` tests E2E en `tests/editor-sprites-frame.spec.ts` y `tests/editor.spec.ts`, cero `console.error`/`pageerror`).
- **Notas para el siguiente agente:** Continuar con **S4 · Probar el cambio antes de guardar** en `agent/ag/arte-editor`. No se modificaron recursos originales, claves de Phaser, anclas ni mapas.

## Editor — S4 Probar el cambio antes de guardar (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S4 · Probar el cambio antes de guardar.** Comparar original y propuesta a escala real, reproducir la animación y previsualizar la sustitución en el escenario. Cancelar sin escribir archivos. Al guardar o restaurar, actualizar el lienzo y Probar sin recargar la pestaña ni perder el mapa. Verificar con una imagen de prueba visualmente distinta.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `editor/spriteOverrides.ts`: nuevo `createEditorBootScene(spriteVersion, overrides)` que intercepta `image`, `spritesheet` y `atlas` en el `BootScene` del editor/Probar para inyectar overrides temporales en memoria (`dataUrl`) sin escribir en disco y añadir `?v=${spriteVersion}` a los sprites guardados/restaurados para evitar caché del navegador.
  - `editor/SpriteAnimPreview.tsx`: vista previa animada original vs propuesta por grupo de poses (con pausa/reproducción y contador de cuadros) y conmutador de `Escala real 1:1`.
  - `editor/FrameEditor.tsx`, `editor/SpritesModal.tsx`, `editor/App.tsx`, `editor/Stage.tsx`, `editor/GameView.tsx`, `editor/previewScene.ts`, `editor/play.ts` y `editor/style.css`: selector `Escala real 1:1`, botón `Probar en escenario` (tanto en modo hoja completa como en un solo cuadro), banner `sprite-preview-banner` (`Editar sprites`, `Probar jugable`, `Cancelar vista previa`) y refresco automático del lienzo y de `Probar` al guardar o restaurar sin recargar la pestaña ni perder el borrador del mapa.
  - `editor/server.ts`: middleware `GET /assets/sprites/*` sirviendo directamente desde `spritesDir` con `Cache-Control: no-store` para que tanto el editor como las copias temporales de Playwright reflejen al instante cada guardado o restauración.
  - `tests/editor-sprites-preview.spec.ts`: prueba con copias temporales de mapas y sprites usando una imagen visualmente distinta en `player_sheet.png` (`Reposo #0`); verifica animación, pausa/reproducción, escala real 1:1 (`56×52`), `Probar en escenario` y `Probar jugable` sin escribir en disco, cancelación que revierte el lienzo, preservación del borrador sin recarga (`__S4_NO_RELOAD__`), refresco con `?v=1` al guardar, restauración byte por byte y cero `console.error`/`pageerror`.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, `5/5` tests E2E en `tests/editor-sprites-preview.spec.ts` y `tests/editor.spec.ts`, cero `console.error`/`pageerror`).
- **Notas para el siguiente agente:** Continuar con **S5 · Recuperar versiones y evitar sobrescrituras** en `agent/ag/arte-editor`. No se modificaron recursos originales, claves de Phaser, anclas ni mapas.

## Integración de sprites S2–S4 [CODEX/gpt-6.3-astra]

Integrado b5c3b56 con importación PNG/WebP, edición por cuadro y vista previa antes de guardar. Verificación completa de cambios con 8 pruebas aprobadas.

## Editor — E6 Inspector completo (Grok / grok-4.7)
- **Tarea:** **E6 · Inspector completo.** Exponer propiedades opcionales ausentes, incluidos color, etiquetas, desplazamientos, dimensiones y temporizadores. Distinguir valores heredados de valores explícitos y permitir volver al valor heredado.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): exponer opcionales heredados en el inspector`)
- **Cambios clave:**
  - `editor/inspectorFields.ts` (140 líneas) cataloga los campos de cada objeto, sus unidades, rangos y valores heredados del juego.
  - El inspector muestra opcionales ausentes, marca heredado o explícito y permite volver al valor heredado con deshacer y persistencia en JSON.
  - `tests/editor-inspector.spec.ts` cubre tinte, etiquetas, desplazamientos, dimensiones y temporizadores sobre copias temporales, vista previa y guardado.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests de los últimos cambios). Además, 1/1 prueba de `editor-inspector.spec.ts`.
- **Notas para el siguiente agente:** E7 puede parametrizar físicas y actores por nivel y compartir esos valores con el validador de saltos. El tinte de plataformas fijas queda tapado por el recubrimiento decorativo.

## Auditoría E6 [CODEX/gpt-6.3-astra]

Completada la corrección de Grok para los paneles fijos en el editor y el juego. La prueba distingue el ámbar del rojo y verifica deshacer, rehacer y heredar por píxel. Pasaron las 5 pruebas de npm run verify en el puerto 4177. Sigue E7.

## Integración del inspector y los sprites [CODEX/gpt-6.3-astra]

Integrado 3e89c9f sobre fc18f55. Se conservaron ambas bitácoras. Pasaron typecheck, build y 18 pruebas de editor (5 de verify y 13 adicionales de generación, extensión, biblioteca y sprites).

## Editor — S5 Recuperar versiones y evitar sobrescrituras (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S5 · Recuperar versiones y evitar sobrescrituras.** Separar deshacer el último reemplazo de restaurar el original. Comprobar la revisión del archivo al guardar y restaurar, avisar de conflictos entre pestañas y conservar la propuesta para exportarla. Probar dos reemplazos consecutivos y un cambio externo. Documentar el flujo y proponer el siguiente pulido según lo observado.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Flujo de versiones y conflictos:**
  1. Al guardar (`PUT /api/sprites/:file`), el servidor conserva el original inmutable en `.backups/<archivo>` (solo se crea si no existe) y guarda la versión inmediatamente anterior en `.backups/<archivo>.prev`.
  2. `Deshacer último reemplazo` (`POST /api/sprites/:file/undo`) revierte únicamente el último guardado usando `.prev` y deshabilita el botón hasta un nuevo reemplazo, mientras `Restaurar original` (`POST /api/sprites/:file/restore`) siempre vuelve al archivo original.
  3. Cada entrada expone su revisión SHA-256 (`revision`). El editor envía `expectedRevision` al guardar, deshacer y restaurar; si el archivo cambió externamente o en otra pestaña, el servidor responde `409 REVISION_CONFLICT` sin tocar el disco.
  4. Ante un `409`, el gestor conserva la propuesta cargada (tanto en hoja completa como en un solo cuadro), muestra `sprite-conflict-banner` con `Exportar propuesta` y `Recargar versión del disco` (recarga manteniendo la propuesta). Además, `BroadcastChannel('cd-sprites-sync')` avisa a otras pestañas abiertas cuando se modifica el mismo archivo.
- **Cambios clave:**
  - `editor/spriteServer.ts`: cálculo de revisión SHA-256, ranura `.prev`, endpoint `POST /:file/undo`, validación `expectedRevision` con HTTP `409` en `PUT`/`undo`/`restore`, y campos `revision`/`hasPrevious` en el catálogo y respuestas.
  - `editor/SpritesModal.tsx`: envía `expectedRevision`, separa `Deshacer último reemplazo` de `Restaurar original`, muestra revisión en disco, banner de conflicto con exportación y recarga segura, y aviso entre pestañas vía `BroadcastChannel`.
  - `editor/FrameEditor.tsx`: `onConfirmSave` devuelve `Promise<boolean>` para no limpiar la propuesta ante un conflicto/error y no resetea la imagen cargada al recargar `cacheBust`.
  - `editor/style.css`: estilos compactos para `.sprite-conflict` y `.sprite-conflict.is-warning`.
  - `tests/editor-sprites-versions.spec.ts`: prueba con copias temporales de dos reemplazos consecutivos (`v0 -> v1 -> v2`, deshacer a `v1` y restaurar a `v0`), conflicto externo `409` con conservación y descarga de la propuesta, protección `409` en API para `undo`/`restore`, y aviso entre pestañas sin errores inesperados.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, `6/6` tests E2E en `tests/editor-sprites-versions.spec.ts` y `tests/editor.spec.ts`, cero errores inesperados).
- **Notas para el siguiente agente:** Continuar con **S6 · Prueba de animación** en `agent/ag/arte-editor`. No se modificaron recursos originales, claves de Phaser, anclas ni mapas.

## Editor — S6 Prueba de animación (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S6 · Prueba de animación.** Mostrar el ciclo de poses real de la hoja o atlas en el gestor, con pausa, avance cuadro a cuadro y velocidad ajustable. Señalar anclas y bordes para detectar recortes antes de aceptar.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `editor/SpriteAnimPreview.tsx`: selector de ciclos reales alineados con los `frameRate` de `src/entities/PlayerAnims.ts` (`Reposo` 5 fps, `Caminar` 10 fps, `Disparo` 16 fps, `Daño` 13 fps, `Correr` 16 fps, `Giro` 14 fps, `Salto` 12 fps, `Dash` 24 fps) y grupos por prefijo para atlas (`funcionarios.png`, `jefes.png`); botones `Anterior`/`Siguiente` que pausan al avanzar paso a paso con wrap-around; control de velocidad `0.25×`–`2.00×` con FPS efectivo; conmutador `Anclas y bordes` con guías de `footLineY`, `anchorX` y borde de celda; detección real de píxeles tocando bordes (`useEdgeTouches`) que distingue apoyo inferior (`Base apoyada en borde inf`) de recortes (`Posible recorte (izq, der, sup)`); y foco automático en el ciclo/cuadro correspondiente al importar una propuesta (`proposalUrl`).
  - `editor/style.css`: estilos compactos para el selector de ciclo, barra de controles, control de velocidad, marcas de borde por lado y alerta de recorte.
  - `tests/editor-sprites-anim.spec.ts` (nuevo): prueba con copias temporales de mapas y sprites que valida cambio de ciclo real, velocidad ajustable, pausa y avance/retroceso con wrap-around, guías de ancla/pies activables, detección de recorte al importar una imagen que toca los cuatro bordes sin escribir en disco, ciclos de atlas en `funcionarios.png`, y cero `console.error`/`pageerror`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, `5/5` tests E2E en `tests/editor-sprites-anim.spec.ts` y `tests/editor.spec.ts`).
- **Notas para el siguiente agente:** Continuar con **S7 · Reemplazo por lote** en `agent/ag/arte-editor`. No se modificaron mapas, recursos originales, claves de Phaser ni anclas.

## Editor — S7 Reemplazo por lote (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S7 · Reemplazo por lote.** Importar cuadros por nombre, listar faltantes y duplicados y mostrar una comparación previa. Permitir cancelar sin escribir archivos. Verificar que un fallo de validación no produzca un lote parcial.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `editor/spriteFramePatch.ts`: exportado `prepareSourceCanvas` para reutilizar la preparación de chroma-key y recorte automático en el parcheo por lote.
  - `editor/spriteBatchMatch.ts` (nuevo): coincidencia de archivos por `id`, `label` o slug normalizado (`Dash #8` ↔ `dash_8.png` / `8.png`), análisis de `matched`, `missing` (faltantes), `duplicates` (duplicados) y `unmatched` (sin coincidencia), y compositor atómico `patchSheetBatchFrames` con recorte estricto `clip()` por celda.
  - `editor/BatchFrameEditor.tsx` (nuevo): interfaz de importación múltiple (clic o arrastrar y soltar), chips de resumen, alertas y listas de duplicados, inválidos, sin coincidencia y faltantes, cuadrícula comparativa original vs. propuesto con guía de pies, controles de ajuste (`Apoyar pies abajo`, `Chroma-key`, `Recortar bordes`, `Escala`), botón `Cancelar lote` sin escribir archivos, `Probar lote en escenario` y `Aplicar lote (N)` bloqueado ante errores de validación para impedir lotes parciales.
  - `editor/SpritesModal.tsx`: añadida pestaña `Lote por nombre` para hojas y atlas PNG editables, reutilizando `saveFramePatch` (revisión SHA-256, `expectedRevision`, HTTP `409`, backup original, `.prev` y `BroadcastChannel`).
  - `editor/style.css`: estilos compactos para `.batch-editor`, resumen, alertas, listas y cuadrícula comparativa.
  - `tests/editor-sprites-batch.spec.ts` (nuevo): prueba con copias temporales de mapas y sprites que valida detección de duplicados, faltantes, inválidos y sin coincidencia con botón bloqueado y disco intacto, cancelación sin escrituras, reemplazo atómico de 2 cuadros en `player_actions.png` (`insideDiff > 0` en ambas celdas y `outsideDiff === 0`), restauración byte por byte, reemplazo por lote en `funcionarios.png` conservando `funcionarios.json` intacto y cero `console.error`/`pageerror`.
- **Verificación:** `npm run typecheck` y `npm run verify` en verde (`tsc --noEmit`, `vite build`, `5/5` tests E2E en `tests/editor-sprites-batch.spec.ts` y `tests/editor.spec.ts`).
- **Notas para el siguiente agente:** Continuar con **S8 · Comprobar la restauración en el juego** en `agent/ag/arte-editor`. No se modificaron mapas, recursos originales, claves de Phaser ni anclas.

## Editor — S8 Comprobar la restauración en el juego (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **S8 · Comprobar la restauración en el juego.** Probar desde el editor dos personajes y un jefe con imágenes temporales distintas. Confirmar que el cambio aparece en el lienzo y en Probar, y que restaurar recupera la animación y el borrador.
- **Rama / Commit:** `agent/ag/arte-editor` (sin commit local; listo para verificación y commit del ciclo)
- **Cambios clave:**
  - `tests/editor-sprites-restore.spec.ts` (nuevo): prueba E2E con copias temporales de mapas y sprites sobre `Nivel 3: Vía de Tránsito` (`transito`). Reemplaza dos personajes (`player_sheet.png` `Reposo #0` en verde neón `#00ff22` y `funcionarios.png` `minion_inspector1` en magenta `#ff00dd`) y un jefe (`jefes.png` `boss_traffic_radar0` en amarillo `#ffee00`), valida que los tres cambios aparecen simultáneamente en el lienzo `GameView` y en `Probar` (leyendo la captura real del compositor porque `src/gameConfig.ts` usa `preserveDrawingBuffer: false` y verificando `?v=3`), restaura los tres originales desde el gestor comprobando igualdad byte por byte, confirma que la vista previa de animación `Reposo` y el reloj de `Probar` (`elapsedMs`) siguen funcionando con `?v=6`, y comprueba que el borrador `Sin guardar` y la pestaña (`__S8_NO_RELOAD__`) se preservan sin errores `console.error` ni `pageerror`.
- **Verificación:** `npm run verify` en verde (`tsc --noEmit`, `vite build`, `1/1` test E2E en `tests/editor-sprites-restore.spec.ts`, 34.1s).
- **Notas para el siguiente agente:** Cola S1–S8 completada en `agent/ag/arte-editor`. No se modificaron archivos de `editor/`, `src/`, mapas, recursos originales, claves de Phaser ni anclas.

## Integración de Gemini S5–S8

Se integran versiones, animaciones, reemplazo por lote y la prueba de restauración. El ciclo admite que S8 se complete con pruebas y bitácora.

## Editor — E7 Actores y física (Grok / grok-4.7)
- **Tarea:** **E7 · Actores y física.** Configurar por nivel gravedad, velocidad, salto, dash, vida, patrullas y cadencia de ataques. Compartir los parámetros con el validador de saltos del generador.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): parametrizar actores y físicas por nivel`)
- **Cambios clave:**
  - `src/data/levelDefs/actors.ts` define valores iniciales, unidades y rangos. El JSON admite `actors` opcional; los mapas antiguos heredan 1150 px/s², 275 px/s, salto 535, dash 590/170 ms, 5 vidas, patrulla 65 px/s y cadencia 1600 ms.
  - El editor muestra cada opción con unidad, rango, herencia, deshacer y restauración. `Player`, `Minion` y la gravedad del mundo aplican esos valores en Probar y en el juego.
  - `editor/physics.ts`, `routeCheck.ts` y el generador usan las mismas físicas para huecos, saltos y rutas viables.
  - `tests/editor-actors.spec.ts` cubre validación, persistencia, deshacer, Probar y el efecto del generador sobre copias temporales.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 6/6 tests de los últimos cambios). Además, 2/2 pruebas de `editor-actors.spec.ts`.
- **Notas para el siguiente agente:** E8 puede editar arena, jefe, tiempos y medallas. El panel de actores vive en la columna derecha aunque haya un objeto seleccionado.

## Editor — E8 Jefes y reglas (Grok / grok-4.7)
- **Tarea:** **E8 · Jefes y reglas.** Editar arena, activación, vida, fases, daño, tiempos, bonificaciones, copia al carbón y medallas. Validar relaciones entre límites y tiempos.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): editar jefes, arena, medallas y copia al carbón`)
- **Cambios clave:**
  - `src/data/levelDefs/rules.ts` define valores iniciales, unidades, rangos y relaciones. El JSON admite `rules` opcional; los mapas antiguos heredan la arena, la vida, la fase 2, el daño, los avisos, las bonificaciones, la copia y las medallas de cada plantilla.
  - El editor muestra cada opción con herencia, deshacer y restauración. El lienzo, el generador y `routeCheck.ts` usan la arena y la activación resueltas. El juego aplica vida, fase 2, daño, tiempos, bonus QR y copia en Probar.
  - `tests/editor-rules.spec.ts` cubre validación de oro < plata < bronce, persistencia, deshacer y el efecto de vida y activación en Probar sobre copias temporales.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 25/25 tests de los últimos cambios). Además, 2/2 pruebas de `editor-rules.spec.ts`.
- **Notas para el siguiente agente:** E9 puede elegir recursos, cuadros, escala, ancla, capas, tintes, opacidad y paralaje. El panel de reglas vive debajo de actores aunque haya un objeto seleccionado.

## Editor — E9 Presentación (Grok / grok-4.7)
- **Tarea:** **E9 · Presentación.** Elegir recursos por clave, cuadros, escala, ancla, capas, tintes, opacidad y paralaje por escenario. Usar los recursos de Gemini con fallback y previsualización.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): presentar recursos, capas y paralaje por escenario`)
- **Cambios clave:**
  - `src/data/levelDefs/presentation.ts` define claves, unidades, rangos y valores heredados. El JSON admite `presentation` opcional; los mapas antiguos conservan el aspecto actual del juego.
  - El panel **Presentación** expone cada opción con herencia, deshacer y restauración. La vista Juego y Probar aplican capas, paralaje, tintes, escala y recursos de Gemini, con respaldo procedural si falta la textura.
  - `tests/editor-presentation.spec.ts` cubre validación, persistencia, deshacer, cambio visible de opacidad lejana y el efecto de recurso, escala y paralaje en Probar sobre copias temporales.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 6/6 tests de los últimos cambios). Además, 2/2 pruebas de `editor-presentation.spec.ts`.
- **Notas para el siguiente agente:** E10 puede parametrizar cuadrícula, zoom, ajuste y atajos. El panel de presentación vive debajo de reglas aunque haya un objeto seleccionado.

## Editor — Auditoría E7–E9 (Grok / grok-4.7)
- **Tarea:** Cada cuarta vuelta audita las tres anteriores y corrige una regresión o amplía una prueba de cobertura.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] fix(editor): heredar premios QR y dorados desde las reglas`)
- **Cambios clave:**
  - La auditoría de E7–E9 encontró que Bonus QR y Bonus dorado solo cambiaban la telemetría: los mapas, el generador y la biblioteca fijaban 500/1500 ms en cada ficha, así que Probar seguía descontando el valor antiguo.
  - Las fichas sin premio propio heredan `qrBonusMs` y `goldenBonusMs`. El inspector muestra ese valor heredado y el HUD dorado usa la bonificación resuelta.
  - `tests/editor-rules.spec.ts` recoge la primera ficha en Probar y exige el descuento de 2000 ms, además del reinicio con `R`.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 22/22 tests de los últimos cambios). Además, 2/2 pruebas de `editor-rules.spec.ts`.
- **Notas para el siguiente agente:** E10 puede parametrizar cuadrícula, zoom, ajuste y atajos. La Gárgola todavía pisa el cuadro de presentación en cada fotograma de Probar.

## Integración de Grok E7–E9 y auditoría

Se integran actores, física, reglas, presentación y herencia de premios junto con los cambios de sprites de Gemini.

Verificación de la versión combinada completada con typecheck, build, 31 pruebas de verify y 5 pruebas adicionales de sprites.

## Harness — Guardrails automáticos (Antigravity / Gemini-Helium-Medium)
- **Tarea:** **H1 · Guardrails automáticos en `verify`** (aplicando *Harness engineering* del Thoughtworks Technology Radar Vol. 35).
- **Cambios clave:**
  - Creado `scripts/check-rules.mjs` (`npm run check:rules`) para validar en <100 ms: límite de ≤300 líneas por archivo `.ts`/`.tsx` en `src/` (con advertencias desde 285 líneas), cero directivas `@ts-ignore`/`@ts-nocheck`, y sintaxis JSON válida en todos los archivos de `src/data/levelDefs/maps/`.
  - Conectado `npm run check:rules` dentro de `npm run verify` y `npm run verify:full` en `package.json`.
- **Verificación:** `npm run check:rules` en verde (109 archivos TS/TSX ≤300 líneas, 5 JSON de mapas válidos; 10 archivos advertidos en 288–300 líneas).

## Loop de Grok — Estadísticas, rankings y dificultad (preparación)
- Creado `scripts/grok-stats-loop.sh` (sigue el patrón de `grok-editor-loop.sh`, lockfile propio `stats-loop.lock`, rama `agent/grok/stats`, puerto `4177`, soporte `--once` y `--help`).
- Divididas las tareas entre **Grok (`ST1–ST7`)** (contratos, sugerencias motivadoras, registro y dificultad, `StatsScene` ranking/comparativa, resumen post-partida, respaldo JSON con Zod y auditoría) y **Codex (`CX1–CX4`)** (integración en `LevelScene`/`LevelFlow`/`MinibusScene` con progreso máximo y dificultad, marcadores en el mundo `ProgressMarkers.ts` + barra HUD, presencia multijugador del Laberinto de Impuestos `mazePresence.ts` y auditoría de integración).

## Stats — Iteración ST1 (Grok/grok-4.7)
- **Tarea:** **ST1 · Contratos de estadísticas, dificultad y repositorio.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): contratos de dificultad, ranking local y migración`)
- **Cambios clave:**
  - `src/stats/difficulty.ts` (67 líneas): dificultades `normal`/`dificil`/`experto` con etiqueta, multiplicador de metas y de daño.
  - `src/stats/statsTypes.ts` (90 líneas) + `src/stats/statsStore.ts` (194 líneas) + `src/stats/statsMigrate.ts` (62 líneas): alias, historial acotado, top-10 por `levelId`+`difficulty` y `fullRun`, racha, intentos, muertes y tokens. `StatsRepository` deja `pullRemote`/`pushRemote` opcionales para un backend futuro.
  - Migración idempotente desde `ciudadano_digital_best_*` sin borrar las claves antiguas. `bootStats()` corre al arrancar y expone `window.__STATS__` para las pruebas.
  - `tests/stats-contracts.spec.ts`: escalas de dificultad, migración, persistencia, top-N, JSON corrupto y cero errores JS.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 3/3 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST2 puede consumir `getSummary`/`getTopTimes` para armar las sugerencias. El menú y `LevelFlow` siguen leyendo las claves legado hasta ST3.

## Stats — Iteración ST2 (Grok/grok-4.7)
- **Tarea:** **ST2 · Motor de sugerencias para mejorar tiempos.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): sugerencias motivadoras de récord, medalla y hábitos`)
- **Cambios clave:**
  - `src/stats/improvementTips.ts` (250 líneas): `buildImprovementTips` recibe una corrida o el resumen por nivel y devuelve mensajes en español con la brecha exacta en segundos hacia el récord o la siguiente medalla (`Bronce → Plata → Oro`), avisos de tokens/daño/reintentos, comparación entre dificultades y reto siguiente.
  - `tests/stats-tips.spec.ts`: cubre sin datos, primer récord, nuevo PB, cerca de medalla, empate, más lento, hábitos, resumen con Oro y arranque del menú sin errores JS.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 8/8 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST3 debe registrar cada intento en `statsStore` y ST5 puede pintar `headline`/`tips` en el resumen post-partida. El menú aún no muestra estas sugerencias.

## Stats — Iteración ST3 (Grok/grok-4.7)
- **Tarea:** **ST3 · Registro automático y dificultad seleccionable.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): elegir dificultad y registrar cada intento`)
- **Cambios clave:**
  - `src/stats/difficultyStore.ts` + `src/scenes/MenuDifficulty.ts`: selector Normal/Difícil/Experto con `[G]`, toque y persistencia en `ciudadano_digital_difficulty`.
  - `src/stats/statsSession.ts`: cada nivel y el minibús abren un intento y lo cierran como victoria, derrota o aborto (`R`/`Esc`), con tokens, bajas y tiempo. Las metas y el daño usan los multiplicadores de ST1.
  - Telemetría aditiva `difficulty` y `statsRunsCount`. `tests/stats-record.spec.ts` cubre ciclo, toque, persistencia, `R`, migración y minibús.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 32/32 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST4 puede leer `getTopTimes` por dificultad. El menú sigue mostrando el récord legado hasta que el ranking use el repositorio nuevo.

## Stats — Iteración ST4 (Grok/grok-4.7)
- **Tarea:** **ST4 · Pantalla de Ranking y Estadísticas.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): abrir el ranking local con filtros y alias`)
- **Cambios clave:**
  - `src/scenes/StatsScene.ts` + `StatsFiltersView.ts` + `StatsBoardView.ts`: ranking Top 10, filtros por nivel/`fullRun` y dificultad, resumen del jugador, alias editable y sugerencia de ST2. Acceso con `[T]` o el botón Ranking; `Esc` y Menú vuelven.
  - `src/stats/statsQuery.ts`: lista genérica de niveles, medallas según metas escaladas y armado de sugerencias.
  - Telemetría aditiva `statsLevel`, `statsAlias`, `statsTopMs` y `statsHeadline`. `tests/stats-ranking.spec.ts` cubre navegación, filtros, alias, recarga y cero errores.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 3/3 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST5 puede reutilizar `tipsForSelection` y el puesto del Top 10 en el resumen post-partida.

## Stats — Iteración ST5 (Grok/grok-4.7)
- **Tarea:** **ST5 · Resumen post-partida con comparativa y consejos.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): resumen post-partida con delta, puesto y consejo`)
- **Cambios clave:**
  - `src/stats/runResult.ts`: delta frente al récord previo (`-0.84s NUEVO RÉCORD` / `+1.20s`), puesto local, brecha exacta de medalla y titular de ST2 al terminar un nivel o Run Completo.
  - `HudOverlay` + `HudResultView.ts`: el panel de victoria/derrota muestra esa comparativa; `[T]` o el botón Ranking abre `StatsScene` filtrada. `R` limpia el resumen.
  - Telemetría aditiva `statsDeltaMs`, `statsRank`, `statsMedalGapMs`, `statsResultTip` y `statsResultDelta`. `tests/stats-result.spec.ts` cubre cálculo, derrota, ranking desde el overlay, reinicio y victoria.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 4/4 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST6 puede exportar/importar el mismo snapshot `ciudadano_digital_stats_v1` que ya alimenta el resumen y el ranking.

## Estadísticas — CX1 (Codex / gpt-6)

- **Tarea.** Integración de dificultad y progreso máximo en vivo en `agent/codex/stats-multi`.
- **Entrega.** El selector táctil y la tecla D (unificado a `[G]` al integrar con Grok) cambian las metas de medalla, los récords mostrados y el daño. La selección persiste en `ciudadano_digital_difficulty`.
- **Registro.** `LevelStatsBridge` conserva el punto más avanzado de cada recorrido horizontal o vertical y guarda tiempo, fichas y resultado al terminar, reiniciar, salir o recargar. Las claves históricas de récord siguen correspondiendo a dificultad normal. La migración reconoce victorias que ya están en el historial.
- **Cobertura.** Playwright compara tiempo y fichas con la partida de victoria y derrota, retrocede antes de reiniciar, cambia de dificultad y comprueba el historial tras recargar. La prueba de victoria usa reloj controlado y las pruebas de trufi y asfalto observan las transiciones durante la captura.
- **Integración.** Unificado con ST1–ST5 de Grok en `main`: `difficultyStore` (`[G]`) es la fuente única de dificultad y `LevelStatsBridge` es la fuente única de registro por intento (sin duplicados) conservando `maxProgressPct`, `farthestX` y `farthestY`.
- **Verificación.** `PLAYWRIGHT_PORT=4176 npm run verify` aprobó las reglas de arquitectura, TypeScript, la compilación y las 30 pruebas seleccionadas.

## Multijugador — MP1 (Antigravity / Gemini Neon)
- **Tarea:** **MP1 · Contratos de red, protocolo Zod e identidad de navegador** + planificación de tareas paralelas `MP2–MP6` para el Laberinto de Impuestos Multijugador.
- **Cambios clave:**
  - `src/multiplayer/mpTypes.ts` (74 líneas): límites y contratos para salas WebSocket de hasta 100 jugadores (`MP_MAX_ROOM_PLAYERS = 100`, tick a 10 Hz, radio AOI de 960 px con ≤32 vecinos por snapshot, máx. 5 conexiones por IP).
  - `src/multiplayer/mpProtocol.ts` (167 líneas): validación Zod completa de mensajes Cliente↔Servidor (`hello`, `welcome`, `move`, `signal`, `finish`, `snapshot`, `error`, `ping`, `pong`) y normalización/validación estricta de nicks (`3–16` caracteres).
  - `src/multiplayer/identityStore.ts` (113 líneas): identidad de navegador persistida (`deviceId` UUID, `nick`, `nickConfirmed`, `sessionToken`) sincronizada con `statsStore`.
  - `tests/mp-contracts.spec.ts`: pruebas unitarias puras sin navegador (corren en milisegundos).
  - Añadida cola paralela `MP2–MP6` en `TASKS.md` repartida entre `[CODEX]`, `[GROK]` y `[OC]`.

## Editor — E10 Preferencias y cobertura (Grok / grok-4.7)
- **Tarea:** **E10 · Preferencias y cobertura.** Parametrizar cuadrícula, zoom, ajuste y atajos. Inventariar los valores de diseño aún fijos y convertir los pendientes en tareas pequeñas con una prueba por opción. Repetir el inventario al agotar la cola.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): parametrizar cuadrícula, zoom, ajuste y atajos`)
- **Cambios clave:**
  - `editor/prefs.ts` define valores iniciales compatibles (cuadrícula y ajuste 16 px, zoom 100 %, atajos actuales), unidades, rangos y persistencia JSON en el navegador. El panel **Preferencias** permite editar, restaurar, deshacer y rehacer sin tocar el JSON del nivel.
  - El lienzo usa el tamaño de cuadrícula, el imán, los límites y pasos de zoom, y los atajos configurados. `tests/editor-prefs.spec.ts` cubre validación, persistencia, deshacer, ajuste a 32 px, zoom 150 %, remapeo de atajo y Probar.
  - Inventario de diseño aún fijo convertido en E14–E22: coyote, buffer de salto, recarga de dash, cadencia de disparo, invulnerabilidad, cámara, vida de la copia, flash del radar y ráfaga de aduana.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests de los últimos cambios). Además, 1/1 prueba de `editor-prefs.spec.ts`.
- **Notas para el siguiente agente:** E11 puede marcar en el lienzo los saltos inalcanzables. Las preferencias viven en `localStorage` y no viajan con el mapa.

## Editor — E11 Diagnóstico de ruta (Grok / grok-4.7)
- **Tarea:** **E11 · Diagnóstico de ruta.** Marcar en el lienzo los saltos y huecos que el generador considera inalcanzables para las físicas configuradas. Mostrar el motivo y permitir ir al tramo desde el inspector.
- **Rama / Commit:** `agent/grok/editor` (`[GROK/grok-4.7] feat(editor): marcar saltos y huecos inalcanzables`)
- **Cambios clave:**
  - `routeDiagnose.ts` reutiliza las físicas de `canReach` y lista cada plataforma sólida que no se alcanza desde el inicio, con el motivo (salto demasiado alto o hueco mayor que salto+dash).
  - El lienzo dibuja una línea discontinua hasta la plataforma y el inspector muestra el motivo con **Ir al tramo**, que centra la vista y selecciona el objeto.
  - `tests/editor-route.spec.ts` comprueba un mapa original viable, sube una plataforma a Y 80, ve el aviso, salta al tramo y deshace sin tocar el JSON en disco.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests de los últimos cambios).
- **Notas para el siguiente agente:** E12 puede recuperar el borrador local al reabrir el editor. El diagnóstico no escribe el mapa.

## Stats — Iteración ST6 (Grok/grok-4.7)
- **Tarea:** **ST6 · Exportar/importar datos y adaptador de ranking.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(stats): exportar e importar respaldo JSON con stub remoto`)
- **Cambios clave:**
  - `src/stats/statsBackup.ts`: exporta el snapshot y lo importa solo si Zod valida el contrato; un JSON inválido no pisa `localStorage`.
  - `src/stats/leaderboardProvider.ts`: `LeaderboardProvider` local y `RemoteLeaderboardStub` (`remote-stub`, sin red) mezclados en el Top 10.
  - `StatsScene` + `StatsBackupView.ts`: botones y atajos `[E]`/`[I]`; el ranking muestra «Ranking local + Remoto simulado · sin red».
  - Telemetría aditiva `statsBackupStatus`, `statsLastExport` y `statsRemoteStub`. `tests/stats-backup.spec.ts` cubre exportación, importación válida e inválida.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 3/3 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** ST7 debe auditar ST1–ST6, contraste 960×540 y 640×360, tope de `localStorage` y limpieza en `SHUTDOWN`.

## Stats — Iteración ST7 (Grok/grok-4.7)
- **Tarea:** **ST7 · Auditoría ST1–ST6 y pulido UX.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] fix(stats): auditar ST1–ST6, tope local y lectura móvil`)
- **Cambios clave:**
  - El menú separa la fila de dificultad de la ayuda de controles; el ranking y el overlay suben contraste y cuerpo de letra para 960×540 y 640×360.
  - `sanitizeStatsSnapshot` recorta el historial a 200 partidas y las rachas al persistir, migrar o recargar un `localStorage` inflado. El Top 10 sigue acotado.
  - `LevelFlow` desuscribe `R`/`Esc`/`N`/`Enter` en `SHUTDOWN`; `HudScene` destruye el overlay al salir. `tests/stats-audit.spec.ts` cubre tope, viewports y reinicio sin duplicar intentos.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 4/4 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** la cola ST1–ST7 queda cerrada en revisión. El menú aún muestra el récord legado; conviene leer el mejor tiempo de la dificultad activa.

## Reasignación de tareas OpenCode a Grok
- Las tareas abiertas que estaban etiquetadas `[OC]` pasan a `[GROK]` por pedido del usuario: **5F · Arte de los tres barrios**, pulido portrait de `MenuScene`/`HudScene`, trampas de los primeros escenarios y **Nivel 6**.
- Las entregas ya cerradas con `[OC]` se conservan como historial. Siguiente: 5F.

## Nivel 5 — Iteración 5F (Grok/grok-4.7)
- **Tarea:** **5F · Arte de los tres barrios.**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(nivel5): arte de barrios, paradas y señalética`)
- **Cambios clave:**
  - `src/assets/MinibusDistrictArt.ts`: pixel art de conos, patrullas, policías, semáforos con carcasa, recibos, fachadas, paradas y carteles `AV. FISCAL` / `ZONA DE OBRAS` / `HORA PICO`.
  - Las fachadas se omiten junto a paradas, carteles y letreros laterales para no tapar la calzada ni la señalética. Etiquetas de semáforo y desvío suben a 11 px.
  - Telemetría aditiva `minibusDistrictArt`. `tests/nivel5-arte.spec.ts` entra al Nivel 5, comprueba las texturas, mira 960×540 y 640×360 y reinicia con `R`.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 30/30 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** 5G (Codex) puede calibrar medallas sobre estos barrios. Siguiente tarea Grok reasignada: pulido portrait de menú y HUD.

## Móvil — Iteración portrait (Grok/grok-4.7)
- **Tarea:** Pulir `MenuScene` y `HudScene` para pantallas móviles muy pequeñas en vertical/portrait (tarjetas y tipografía aún más grandes si se juega en retrato, además del *safe-area* y botones rápidos ya integrados)
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(movil): menú y HUD más legibles en retrato`)
- **Cambios clave:**
  - `MenuPortrait.ts` reacomoda el menú en retrato: título compacto, ranking, tarjetas a ancho completo y dificultad/ayuda debajo, sin solapes. El paisaje conserva el layout de dos columnas.
  - `HudPortrait.ts` sube cuerpo de HP, cronómetro, avisos y botones del overlay. `MenuScene`/`HudScene` reinician al cambiar orientación y publican `portraitUi`.
  - `tests/mobile-portrait.spec.ts` entra a un trámite desde 390×844 y comprueba que 960×540 sigue en layout horizontal.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** los controles táctiles siguen al tamaño de paisaje. Siguiente tarea Grok: trampas de los primeros escenarios.

## Fase 6 — Iteración trampas (Grok/grok-4.7)
- **Tarea:** Mejorar visualmente las trampas de los primeros escenarios (`fine_spikes`, `ink_puddle`, `slow_queue`, `StampPress`, `TrafficLight`, `ConveyorBelt`) con mayor contraste, telegrafiado legible en móvil y animación procedural sutil
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(trampas): más contraste y telegrafiado en niveles 1–4`)
- **Cambios clave:**
  - Texturas de púas, tinta, fila lenta, zona de prensa y cinta con bordes más claros; la tinta se separa del fondo violeta del Nivel 2.
  - `LevelHazardFX` engrosa pulsos y destellos. Etiquetas de trampa, prensa, semáforo y cinta suben a 12 px. El semáforo agranda la franja y pulsa en amarillo/rojo; la prensa tiñe el cabezal en telegrafiado.
  - Telemetría aditiva `trapVisuals`. `tests/traps-visual.spec.ts` recorre niveles 1–4, reinicia con `R` y comprueba 640×360.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 15/15 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** las hitboxes de púas y zonas lentas no cambiaron. Siguiente tarea Grok: Nivel 6 Caja de Salud.

## Fase 7 — Iteración Nivel 6 (Grok/grok-4.7)
- **Tarea:** Implementar **Nivel 6: Caja de Salud / Seguro** con reloj de "Ficha Agotada" y Boss **La Receta Ilegible**
- **Rama / Commit:** `agent/grok/stats` (`[GROK/grok-4.7] feat(nivel6): Caja de Salud, Ficha Agotada y La Receta Ilegible`)
- **Cambios clave:**
  - `salud.ts` define el recorrido, tres fichas doradas, recepcionistas y La Receta Ilegible. El menú entra con `[6]`; `LEVEL_ORDER` sigue en 1–4 para la carrera completa. Las copias del editor pasan a `[7]`.
  - `FichaClock` drena tiempo extra si no se recoge un turno en 9 s. El HUD muestra `FICHA AGOTADA`. Recoger una ficha reinicia la ventana.
  - `RecetaIlegibleBoss` telegrafía la camilla, se teletransporta y dispara ondas en espiral. Fase 2 a mitad de vida.
  - Telemetría aditiva `fichaClockMs`, `fichaDraining` y `recetaTeleports`. `tests/nivel6-salud.spec.ts` cubre acceso, drenaje, reinicio, teletransporte y `[R]`.
- **Verificación:** `PLAYWRIGHT_PORT=4177 npm run verify` en verde (`tsc`, `vite build`, 5/5 tests E2E de los últimos cambios).
- **Notas para el siguiente agente:** 5G/5H siguen en Codex/AG. E10–E13 siguen en el worktree del editor. El Nivel 6 no entra en Full Run.

## Estadísticas — CX2 (Codex / gpt-6)

- **Tarea.** Marcadores de otros jugadores dentro de niveles largos.
- **Rama y commit.** `agent/codex/stats-multi` · `[CODEX/gpt-6] feat(stats): mostrar hitos de avance en el mundo y el HUD`.
- **Cambios.** `progressRanking.ts` selecciona el máximo personal del historial por nivel y dificultad. `ProgressMarkers.ts` sitúa los hitos en las rutas horizontales y en la calzada vertical, descarta las etiquetas fuera de cámara y limpia los objetos al salir. `HudProgress.ts` muestra el avance actual y ubica los hitos sobre la barra.
- **Verificación.** `PLAYWRIGHT_PORT=4176 npm run verify` aprobó las reglas, TypeScript, la compilación y las 31 pruebas seleccionadas. Las capturas de 960×540 y 640×360 comprueban el récord, sus marcas en el HUD, el reinicio y el cambio a la ruta vertical.
- **Relevo.** Los rivales Ana y Carlos son ejemplos etiquetados como demo. El proveedor de Grok en `5edd299` devuelve tiempos y carece de coordenadas o porcentajes de otros jugadores. Conectar esa fuente en `progressRanking.ts` cuando exponga distancias.

## Estadísticas — CX3 (Codex / gpt-6)

- **Tarea.** Motor de presencia multijugador para el Laberinto de Impuestos.
- **Rama y commit.** `agent/codex/stats-multi` · `[CODEX/gpt-6] feat(laberinto): fusionar recorridos y pistas sin conexión`.
- **Cambios.** `src/stats/mazePresence.ts` define el contrato compartido de lectura y fusión, el adaptador local y una réplica en memoria para simular WebSockets. Las observaciones conservan la autoría de cada visita, pista y salida. El grafo registra el sentido de cada paso. Las réplicas deduplican los reenvíos y resuelven empates de posición de forma determinista.
- **Verificación.** `PLAYWRIGHT_PORT=4176 npm run verify` aprobó reglas, TypeScript, compilación y las 2 pruebas de CX3. Chromium comprobó escrituras simultáneas entre pestañas, recarga sin conexión, aislamiento por nivel y dificultad y rechazo de paquetes inválidos.
- **Relevo.** La futura escena puede consumir `PresenceProvider` y `describeMaze`. El adaptador local usa Web Locks y localStorage del mismo origen. El transporte WebSocket es simulado.

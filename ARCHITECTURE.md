# Arquitectura Técnica — Ciudadano Digital

## Stack
- **Vite 6** + **TypeScript 5 (strict)** + **Phaser 3 (Arcade Physics)**
- **Texturas 100% procedurales con soporte opcional de PNG:** `TextureFactory.ts`, `WorldTextures.ts`, `TransitTextures.ts` y `CustomsTextures.ts` generan todos los gráficos; `BootScene.ts` carga sprites PNG opcionales desde `public/assets/sprites/` con *fallback* automático al procedural.
- **Audio procedural:** Web Audio API en `src/audio/SoundFX.ts` (sin archivos MP3 externos).
- **Verificación E2E:** Playwright con Chromium headless + telemetría en `window.__GAME_DEBUG__`.

## Editor local de escenarios

- `npm run editor` usa la configuración de Vite de `editor/vite.config.ts` en 127.0.0.1:5174. La aplicación React con Zustand dibuja el mapa en SVG y prueba el borrador en una instancia aislada de Phaser que comparte `src/gameConfig.ts` y las escenas reales.
- `src/data/levelDefs/maps/<id>.json` contiene el inicio, `worldWidth` opcional (2800 px por defecto), `actors` opcional (gravedad, velocidad, salto, dash, vida, patrulla y cadencia), `rules` opcional (arena, activación, vida, fase 2, daño, tiempos, bonificaciones, copia al carbón y medallas), `presentation` opcional (recursos, cuadros, escala, ancla, capas, tintes, opacidad y paralaje) y los objetos editables de los niveles horizontales. El esquema Zod de `mapSchema.ts` valida el formato y los límites al importar, guardar y cargar el juego. `actors.ts`, `rules.ts` y `presentation.ts` resuelven los valores heredados y las relaciones entre arena, fase y medallas. `mapWorld.ts` desplaza arena, disparador, jefe y folios con el ancho y aplica las reglas del JSON. El editor inserta extensiones antes de la arena y desplaza el tramo final con sus objetos. El generador y `routeCheck.ts` usan esas físicas y la arena resuelta. `routeDiagnose.ts` marca en el lienzo los saltos y huecos inalcanzables, con el motivo y un salto al tramo desde el inspector. El minibús tiene su propio formato.
- `editor/server.ts` admite solo los cuatro identificadores de mapa. Compara la revisión de disco antes de sustituir el archivo mediante renombrado local. El servidor de escritura solo se registra al ejecutar el editor. El juego de producción incluye los datos al compilar.
- `editor/previewScene.ts` reutiliza `BootScene` y `LevelScene.buildWorld`. La vista se pausa al renderizar y reconstruye el mundo tras cada edición confirmada. El lienzo y el SVG comparten posición y dimensiones. `editor/draft.ts` aplica los mismos datos al lienzo y a la prueba jugable.
- `tests/editor.spec.ts`, `tests/editor-world.spec.ts`, `tests/editor-extend.spec.ts`, `tests/editor-actors.spec.ts`, `tests/editor-rules.spec.ts`, `tests/editor-presentation.spec.ts`, `tests/editor-prefs.spec.ts` y `tests/editor-route.spec.ts` montan el servicio con copias temporales. Ver [instrucciones de uso y sincronización](README.md).

## Presentación y acción compartida

- En Impuestos, `TaxMonsterBoss` inicia la secuencia en vivo dentro de la arena al cruzar `triggerX` (sin cinemática ni pausa de físicas/cronómetro). `TaxArenaTiles` + `TaxArenaBuilder` + `TaxArenaStage` construyen el despacho final 100% con `TileSprite`s y elementos modulares (*estantes de archivos*, archiveros, pilares, zócalo, lámparas colgantes y reja de hierro) que tiemblan, oscilan y sueltan carpetas cuando el Funcionario Gárgola baja del estante superior, aterriza en el suelo y ruge (`BossRoarState`). [Recursos y vista previa](docs/nivel1/README.md).
- `BootScene` carga las hojas de acciones, funcionarios y jefes (`player_actions`, `funcionarios`, `jefes`). Consulte [SPRITE_SPEC.md](./SPRITE_SPEC.md) para el empaquetado y los índices de pose.
- `EnvironmentFactory` + `BackgroundThemes` + `BackgroundAtmosphereFX` generan fondos 100% procedurales por capas inspirados en **Braid** y **Super Meat Boy** (cielos pictóricos horneados a textura, siluetas andinas/institucionales en paralaje, rayos de luz volumétricos, nubes en movimiento, engranajes/péndulos/teleférico, partículas ambientales y atmósfera de arena de jefe). El menú y la calzada del minibús también usan fondos procedurales con ambiente vivo.
- `CarbonCopy` se crea antes de registrar los contactos del jugador. Recibe el estado del dash, conserva una sola copia de duración limitada y comprueba los sellos opcionales de `LevelDefinition.copyPuzzle`. Cada jefe de plataformas define su daño de devolución con `counterDamage`. El estado se reinicia por escena y se publica en `LevelTelemetry`.
- `tests/carbon-copy.spec.ts` comprueba los recursos, el puzle y la guía táctil. `tests/smoke.spec.ts` recorre el archivo hasta el Sello para probar la devolución del golpe.

## Estructura de Carpetas
```text
src/
├── main.ts                          # Punto de entrada y configuración Phaser (960x540, Arcade)
├── types/
│   ├── game.ts                      # Contratos compartidos de niveles, entidades y bosses
│   ├── gameTelemetry.ts             # Contratos HUD/debug y declaración global __GAME_DEBUG__
│   └── minibus.ts                   # Contratos y telemetría aditiva del Nivel 5 (MinibusLevelConfig)
├── assets/
│   ├── TextureFactory.ts            # Sprites procedurales (jugador, esbirros, bosses 1-2, proyectiles)
│   ├── GargoyleTextures.ts          # Respaldo procedural de 128 × 128 para el Funcionario Gárgola
│   ├── TrapTextures.ts              # Suelos, plataformas temporales, púas, tinta y prensas de alto contraste
│   ├── TaxArenaTiles.ts             # Tiles procedurales repetibles de muros, estantes, archiveros y reja (Nivel 1)
│   ├── WorldTextures.ts             # Tokens QR/dorado, boost pads, piezas de Boss 2 y orquestador
│   ├── TransitTextures.ts           # Texturas procedurales de Nivel 3 (semáforos, conos, Radar Blindado)
│   ├── CustomsTextures.ts           # Texturas procedurales de Nivel 4 (cintas, cajas, Retenedor de Carga)
│   ├── HealthTextures.ts            # Texturas procedurales de Nivel 6 (recepcionista, camilla, receta, onda)
│   ├── MinibusTextures.ts           # Texturas procedurales de Nivel 5 (minibús, luces, conos, retén, recibos)
│   ├── MinibusDistrictArt.ts        # Fachadas, paradas y señalética de los tres barrios del minibús
│   ├── MinibusPixelArt.ts           # Conductor, marcha, turbo, daño, derrape, taxi, baches y botellas
│   ├── BackgroundThemes.ts          # Paletas pictóricas y configuraciones temáticas por nivel (Braid/SMB)
│   ├── BackgroundAtmosphereFX.ts    # Nubes, rayos de luz, engranajes, péndulos, teleférico y deriva ambiental
│   └── EnvironmentFactory.ts        # Orquestador de fondos procedurales en paralaje y menú (texturas horneadas)
├── audio/
│   ├── GargoyleScore.ts             # Partitura, reja y percusión del encuentro
│   ├── BossRoarFX.ts                # Inhalación y rugido con eco en Web Audio
│   └── SoundFX.ts                   # Síntesis procedural Web Audio API segura para headless
├── effects/
│   └── GameJuice.ts                 # Partículas, shockwaves, textos flotantes, hitstop y screen shake
├── data/
│   ├── levels.ts                    # Definición declarativa de Niveles 1-2, registro LEVELS y LEVEL_ORDER
│   ├── tutorials.ts                 # Configuración de guías breves de onboarding por nivel (TUTORIALS)
│   └── levelDefs/
│       ├── maps/                    # Mapas JSON editables de los niveles 1–4
│       ├── mapSchema.ts             # Validación compartida entre el editor y el juego
│       ├── transito.ts              # Definición data-driven de Nivel 3 (Tránsito y Licencias)
│       ├── aduana.ts                # Definición data-driven de Nivel 4 (Aduana e Importaciones)
│       ├── minibus.ts               # Definición data-driven de Nivel 5 (Tránsito Vertical / Minibús)
│       └── salud.ts                 # Definición data-driven de Nivel 6 (Caja de Salud / Ficha Agotada)
├── entities/
│   ├── Player.ts                    # CiudadanoDigital: movimiento, coyote/jump buffer, dash, disparo, slow/hielo
│   ├── PlayerAnims.ts               # Registro idempotente de animaciones player_sheet.png con fallback procedural
│   ├── PlayerInput.ts               # Fusión de teclado PC + entrada táctil móvil sin regresiones
│   ├── MobileControls.ts            # Controles táctiles Mobile-First (≤3 controles) + botones rápidos ↻/☰
│   ├── AutoAim.ts                   # Auto-Disparo Inteligente para modo móvil (esbirros, Folio Verde, bosses)
│   ├── Minion.ts                    # Esbirros burocráticos (inspector, cajero, archivador, tramoyista escudo)
│   ├── MinionLooks.ts               # Textura y velocidad de persecución por tipo de esbirro
│   ├── FichaClock.ts                # Reloj de Ficha Agotada del Nivel 6; drena tiempo si no hay turno
│   ├── BoostPad.ts                  # Impulsores "Trámite Express" (Nivel 1)
│   ├── StampPress.ts                # Prensas rítmicas "Sello Denegado" (Nivel 2)
│   ├── TrafficLight.ts              # Semáforos deterministas verde/amarillo/rojo (Nivel 3)
│   ├── ConveyorBelt.ts              # Cintas transportadoras con arrastre horizontal (Nivel 4)
│   ├── TutorialGuide.ts             # Guías breves de onboarding (teclas / luz roja) con limpieza en SHUTDOWN
│   ├── MinibusRun.ts                # Lógica determinista del Nivel 5 (carriles, turbo/bocina, coimas, semáforos, sectores)
│   ├── MinibusStage.ts              # Capa visual del Nivel 5 (semáforos, desvíos, retenes, minibús)
│   ├── MinibusRuntime.ts            # Estados y eventos de la partida
│   ├── MinibusCheckpoints.ts        # Trancas, agentes, carteles y animación del pago
│   ├── MinibusRoadBuilder.ts        # Calzada vertical, meta y señalética lateral del Nivel 5
│   ├── MinibusFX.ts                 # Feedback visual y sonoro de eventos del Nivel 5
│   ├── MinibusRushFX.ts             # Estelas, escape y luces de patrulla
│   ├── MinibusTraffic.ts            # Taxis y trufis, intermitentes por proximidad, colisiones y fases de semáforo
│   ├── MinibusHazards.ts            # Baches, aceite, calamina y asfalto roto, frenado y rotura con turbo
│   ├── MinibusCrossings.ts          # Bocina, tiempo de frenado y penalización por invadir la cebra
│   ├── MinibusCrossingView.ts       # Peatones, franjas y señal peatonal roja
│   ├── MinibusDuel.ts               # Esquivas, contraataques y tiempos del duelo de choferes
│   ├── MinibusDuelView.ts           # Parada, rival y animación con la hoja del Ciudadano
│   ├── MinibusRoadRows.ts           # Resolución de trancas y recibos
│   ├── MinibusRoute.ts              # Avisos y carriles de retén
│   ├── MinibusDrinks.ts             # Recogida, patinaje y controles invertidos
│   └── bosses/
│       ├── BaseBoss.ts              # Clase base de jefes (HP, flash de daño, derrota)
│       ├── TaxMonsterBoss.ts        # Boss 1: Funcionario Gárgola (30 frames en gargola.webp)
│       ├── TaxBossCombat.ts         # Resolución de poses de vuelo/ataque/daño y proyectiles fiscales
│       ├── TaxBossFX.ts             # Avisos de láser y hielo, aura de fase 2
│       ├── TaxBossWind.ts           # Frente de viento, empuje y estela del Ciudadano
│       ├── TaxArenaDamage.ts        # Relojes, grietas y desprendimientos
│       ├── BossRoarState.ts         # Bajada del estante, aterrizaje, inhalación y superrugido por delta
│       ├── TaxArenaBuilder.ts       # Ensamblado tiled del corredor y Despacho Final con estante superior
│       ├── TaxArenaStage.ts         # Reja tiled, impacto en suelo y sacudida sísmica de todo el escenario final
│       ├── RegistrySealBoss.ts      # Boss 2: Sello que a mitad de vida rompe la armadura y pelea como pulpo
│       ├── SealTentacleFX.ts        # Cadena visual del tentáculo y limpieza de sus sprites
│       ├── TrafficRadarBoss.ts      # Boss 3: Radar Blindado (fotomulta, conos, barrido Fase 2)
│       ├── CustomsHolderBoss.ts     # Boss 4: Retenedor de Carga (slam, cajas, contenedores Fase 2)
│       └── RecetaIlegibleBoss.ts    # Boss 6: La Receta Ilegible (camillas, teletransporte, ondas en espiral)
├── scenes/
│   ├── BootScene.ts                 # Carga PNGs opcionales + texturas procedurales y arranca MenuScene
│   ├── MenuScene.ts                 # Selección de nivel ([1]-[6]), Run Completo ([F]), récords y medallas
│   ├── LevelBossFactory.ts          # Instancia el boss del nivel según `BossKind`
│   ├── MenuPortrait.ts              # Layout del menú en retrato: tarjetas anchas y tipografía mayor
│   ├── MenuDifficulty.ts            # Selector táctil y atajo [G] de dificultad en el menú
│   ├── StatsScene.ts                # Ranking local, filtros, alias y sugerencia ([T] desde el menú)
│   ├── StatsFiltersView.ts          # Chips de nivel y dificultad del ranking
│   ├── StatsBoardView.ts            # Top 10, resumen del jugador y titular motivador
│   ├── StatsBackupView.ts           # Botones de exportar/importar respaldo y aviso del stub remoto
│   ├── LevelScene.ts                # Orquestador de nivel, arena de boss, ciclo de actualización y SHUTDOWN
│   ├── LevelBuilders.ts             # Construcción de plataformas, trampas, zonas lentas y tokens QR/dorado
│   ├── LevelHazardFX.ts             # Contornos pulsantes/partículas de peligros y plataformas temporales; limpieza SHUTDOWN
│   ├── LevelCollisions.ts           # Registro de colisiones/overlaps jugador, disparos y proyectiles
│   ├── LevelFlow.ts                 # Hotkeys (R, ESC, N, ENTER), victoria de boss y avance de Run Completo
│   ├── LevelTelemetry.ts            # Publicación de window.__GAME_DEBUG__ y snapshot hacia HudScene
│   ├── MinibusScene.ts              # Escena del Nivel 5 (acceso con [5], cámara vertical, hotkeys, SHUTDOWN)
│   ├── MinibusTelemetry.ts          # Telemetría aditiva y snapshot del HUD para Nivel 5
│   ├── HudOverlay.ts                # Panel táctil de victoria/derrota (Repetir, Siguiente, Ranking, Menú)
│   ├── HudPortrait.ts               # Tipografía y overlay más grandes cuando el viewport está en retrato
│   ├── HudResultView.ts             # Comparativa post-partida: delta, puesto, medalla y sugerencia
│   ├── openRanking.ts               # Abre StatsScene desde el resumen de un nivel o Run Completo
│   └── HudScene.ts                  # HUD paralelo (HP, dash/turbo, avisos, cronómetro, boss, MobileControls, HudOverlay)
├── stats/
│   ├── difficulty.ts                # Dificultades normal/dificil/experto, metas y daño data-driven
│   ├── statsTypes.ts                # Contratos de runs, ranking, resumen y StatsRepository
│   ├── statsMigrate.ts              # Migración segura desde ciudadano_digital_best_*
│   ├── statsStore.ts                # Repositorio local-first en localStorage, listo para un backend futuro
│   ├── difficultyStore.ts           # Dificultad persistida (normal/dificil/experto)
│   ├── statsSession.ts              # Apertura y cierre de cada intento hacia statsStore
│   ├── improvementTips.ts           # Sugerencias motivadoras por corrida o resumen (brecha, medalla, hábitos)
│   ├── statsQuery.ts                # Niveles del ranking, medallas, metas escaladas y sugerencias
│   ├── runResult.ts                 # Delta vs récord, puesto local y consejo al terminar un intento
│   ├── statsBackup.ts               # Exportar/importar snapshot JSON validado con Zod
│   └── leaderboardProvider.ts       # Ranking local + stub remoto sin llamadas de red
├── multiplayer/
│   ├── mpTypes.ts                   # Contratos y límites de salas multijugador (100 jugadores, 10 Hz, AOI)
│   ├── mpProtocol.ts                # Esquemas Zod Cliente↔Servidor (hello/welcome/move/signal/finish/snapshot)
│   └── identityStore.ts             # Identidad de navegador (deviceId, nick confirmado y sessionToken)
└── utils/
    ├── fullRun.ts                   # Tiempos acumulados, progreso y récords del modo Run Completo
    ├── mobile.ts                    # Detección táctil, preferencia AUTO/ON/OFF, retrato y estado de entrada virtual
    └── storage.ts                   # Lectura/escritura segura de récords speedrun en localStorage
tests/
├── smoke.spec.ts                    # Flujo base Niveles 1-2, disparos, Boss 2 (Sello/Folio Verde/Tramoyista)
├── boost-pad.spec.ts                # Impulsores Trámite Express y reinicio limpio con R
├── turno-extra.spec.ts              # Token dorado -1.5s en Ventanilla de Turno Extra y contador HUD
├── nivel1-onboarding.spec.ts        # Guía de onboarding de salto y Dash en Nivel 1 + reinicio con R
├── nivel1-polish.spec.ts            # Separación visual de impulsor/trampa, Fase 2 y reinicio limpio
├── nivel2-onboarding.spec.ts        # Guía breve de tinta/prensas en Nivel 2 + reinicio con R
├── nivel2-polish.spec.ts            # Ruta elevada, Folio Express, HUD y solape prensa/estantería
├── slow-zone-feedback.spec.ts       # Aviso HUD al entrar/salir de zona lenta en Nivel 1
├── stamp-press.spec.ts              # Prensas rítmicas de Nivel 2
├── full-run.spec.ts                 # Modo Run Completo y reinicio limpio
├── nivel3-transito.spec.ts          # Semáforos, Boss Radar Blindado, cono/aviso HUD y onboarding luz roja
├── nivel4-aduana.spec.ts            # Cintas transportadoras y Boss Retenedor de Carga
├── nivel5-minibus.spec.ts           # Nivel 5: carriles, turbo/bocina, luz roja, coima y victoria completa
├── nivel5-superficies.spec.ts       # Entrada lateral, turbo y patinaje con distintos pasos de simulación
├── nivel5-trafico.spec.ts           # Colisiones laterales y ruta de plata sin turbo ni coimas
├── nivel5-arte.spec.ts              # 5F: fachadas, paradas, señalética de barrio y lectura móvil
├── nivel6-salud.spec.ts             # Nivel 6: acceso [6], Ficha Agotada, Receta Ilegible y reinicio
├── mobile-controls.spec.ts          # Controles Mobile-First (≤3 botones), Auto-Disparo y botones HUD táctiles
├── stats-contracts.spec.ts          # ST1: dificultades, repositorio local, top-N y migración de récords
├── stats-tips.spec.ts               # ST2: sugerencias de primer récord, PB, medalla, empate y hábitos
├── stats-record.spec.ts             # ST3: dificultad persistida, registro al reiniciar con R y migración
├── stats-ranking.spec.ts            # ST4: ranking, filtros, alias, persistencia y vuelta al menú
├── stats-result.spec.ts             # ST5: resumen post-partida, ranking desde el overlay y reinicio
├── stats-backup.spec.ts             # ST6: exportar/importar JSON y stub de ranking remoto
└── stats-audit.spec.ts              # ST7: tope de localStorage, viewports 960/640 y limpieza SHUTDOWN
```

> **Alerta de límite de 300 líneas (refactorizar antes de ampliar):** `TrafficRadarBoss.ts` (300), `MinibusRun.ts` (288), `WorldTextures.ts` (284), `Player.ts` (286). Extraer lógica a helpers dedicados (`*FX.ts`, `*RoadBuilder.ts`, `*Traffic.ts`, `types/*.ts`) al modificarlos.

## Contratos Clave para Escalar Niveles
1. **Para agregar un nuevo nivel:**
   - Añadir su `LevelId` en `src/types/game.ts`.
   - Definir plataformas, zonas lentas, trampas, esbirros y configuración de boss en `src/data/levelDefs/<nivel>.ts` y registrarlo en `src/data/levels.ts` (`LEVELS` y `LEVEL_ORDER`).
   - Si tiene un boss nuevo, crear una clase que herede de `BaseBoss` en `src/entities/bosses/` y registrarla en `LevelScene.ts` (manteniendo todos los archivos `src/` en ≤300 líneas).
2. **Estado de depuración (`window.__GAME_DEBUG__`):**
   - `LevelTelemetry.ts` actualiza `window.__GAME_DEBUG__` en cada frame/cambio importante (`scene`, `levelId`, `playerHp`, `playerX`, `playerY`, `bossActive`, `bossHp`, `elapsedMs`, `status`, más campos aditivos por mecánica).
   - El Nivel 5 usa `MinibusScene` + `MinibusTelemetry.ts` con `scene: 'MinibusScene'`, `levelId: 'minibus'` y campos opcionales `minibus*`; no forma parte de `LEVEL_ORDER` (Run Completo 1–4).
   - El Nivel 6 usa `LevelScene` con `levelId: 'salud'`, reloj `fichaClock` y campos opcionales `fichaClockMs`, `fichaDraining` y `recetaTeleports`; tampoco forma parte de `LEVEL_ORDER`. El menú lo abre con `[6]`.
   - Nunca eliminar ni renombrar campos existentes; los tests en Playwright **deben validar comportamiento real** leyendo este estado y verificando cero `console.error` / `pageerror`.
3. **Eventos entre `LevelScene` y `HudScene`:**
   - `LevelScene` (vía `LevelTelemetry.ts` y `LevelFlow.ts`) emite `hud:update` y `hud:result` sobre `this.game.events` para mantener desacoplada la lógica de juego de la interfaz. Todo listener debe desuscribirse en `SHUTDOWN`.

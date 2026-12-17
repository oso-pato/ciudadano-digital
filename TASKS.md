# Backlog de Tareas — Ciudadano Digital

## Fase 0: Esqueleto Base
- [x] Inicializar proyecto Vite + TypeScript + Phaser 3
- [x] Crear `GAME_DESIGN.md`, `ARCHITECTURE.md`, `AGENT_LOOP.md`
- [x] Implementar `TextureFactory`, `Player`, `Minion`, `TaxMonsterBoss`, `RegistrySealBoss`
- [x] Implementar `BootScene`, `MenuScene`, `LevelScene`, `HudScene`
- [x] Configurar pruebas E2E base con Playwright (`tests/smoke.spec.ts`)
- [x] Ejecutar `npm install`, instalar Chromium de Playwright y validar `npm run verify`

## Fase 1: Pulido del Núcleo Speedrun y Nivel 1 (Impuestos)
- [x] Añadir tokens coleccionables de "Firma Digital / QR" en el Nivel 1 que reduzcan el cooldown del dash o descuenten `-0.5s` al cronómetro speedrun
- [x] Mejorar el ataque **Deudas Infinitas** del Monstruo de Impuestos para que los proyectiles de factura reboten en el suelo con física realista y texto/icono visible
- [x] Mejorar el ataque **Congelamiento de Cuentas** para mostrar un indicador visual de hielo sobre el jugador y partículas al liberarse
- [x] Añadir un segundo tipo de esbirro en Impuestos: **Cajero Impaciente** (empuja hacia atrás con onda de "Vuelva mañana")
- [x] Implementar animaciones de jugador (caminar, saltar, dash) en TextureFactory.ts
- [x] Agregar plataformas temporales ("Plazo por Vencer") que parpadean antes de desaparecer y reaparecen a los 2s

## Fase 1B: Mejora Continua Nivel 1 (Ciclo de Retroalimentación)
- [x] Añadir impulsores speedrun **"Trámite Express"** (`BoostPad`) en Nivel 1 que lancen al jugador hacia la ruta alta de tokens QR con VFX y SFX
- [x] Corregir solapamientos visuales del Menú/HUD, dar vida al fondo de oficina (relojes y luces) y añadir telegrafiado + aura de Fase 2 al **Monstruo de Impuestos**
- [x] Añadir segundo tramo de riesgo/recompensa en Nivel 1: **Ventanilla de Turno Extra** (botón/palanca o token dorado de `-1.5s` protegido en plataforma elevada) y recolocar espinas `MULTAS` sobre suelo firme
- [x] [HERMES] Mostrar en el HUD cuándo una zona lenta afecta al jugador y sugerir saltar o usar Dash, con telemetría aditiva y test Playwright de entrada/salida de la zona
- [x] [HERMES] Mostrar en el HUD el contador/recompensa del token dorado ("Turno Extra -1.5s") del Nivel 1 sin solapar los demás indicadores, con telemetría aditiva en `window.__GAME_DEBUG__` y test Playwright (incluyendo reinicio limpio con `R`)
- [x] [HERMES] Añadir guía ligera de onboarding de salto y Dash en el primer tramo de Nivel 1 que desaparezca automáticamente tras usar ambos controles y se reinicie limpiamente con `R`, con telemetría aditiva y test Playwright

## Fase 2: Profundización del Nivel 2 (Derechos Reales)
- [x] Mejorar el **Sello-Tentáculo** del Boss de Derechos Reales con telegrafiado claro en el suelo (zona roja pulsante 0.7s antes del impacto) y charco de tinta persistente por 3s
- [x] Añadir ataque **Requisito Faltante** en Fase 2 (<50% HP): el Boss activa un escudo invulnerable hasta que el jugador destruye un "Folio Verde" en la arena
- [x] Añadir segundo esbirro en Derechos Reales: **Tramoyista con Escudo Frontal** (solo recibe daño por la espalda o tras atravesarlo con Dash)
- [x] Añadir prensas mecánicas rítmicas de "Sello Denegado" en el tramo speedrun del Nivel 2

## Fase 3: Sistema Speedrun Completo y Feedback
- [x] Implementar sistema de medallas (Oro / Plata / Bronce) según `targetTimes` de cada nivel y mostrarlas en `MenuScene` y pantalla de victoria
- [x] Implementar modo "Run Completo" (jugar Nivel 1 -> Nivel 2 seguidos con tiempo acumulado total)
- [x] Añadir efectos de sonido procedurales con Web Audio API (`src/audio/SoundFX.ts`: salto, dash, disparo, golpe, sello, congelamiento, victoria) sin archivos MP3 externos
- [x] Añadir *screen shake* sutil, *hitstop* corto en golpes críticos y partículas al derrotar esbirros y bosses

## Fase 4: Expansión de Nuevos Niveles (Casos de Uso)
- [x] Implementar **Nivel 3: Tránsito y Licencias** con mecánica de semáforos (luz roja castiga movimiento) y Boss **Radar Blindado**
- [x] Implementar **Nivel 4: Aduana e Importaciones** con cintas transportadoras y Boss **Retenedor de Carga**
- [x] [OC] Implementar **Nivel 5: Tránsito Vertical — Minibús del Ciudadano Digital** (avance vertical conduciendo el minibús por carriles, sorteando semáforos en rojo/amarillo, mala señalización / desvíos engañosos, policías corruptos con retenes/coimas, controles simples de 2–3 botones `IZQ`/`DER` + `TURBO/BOCINA`, accesible con `[5]` desde `MenuScene`, telemetría aditiva en `window.__GAME_DEBUG__` y cobertura E2E en `tests/nivel5-minibus.spec.ts`)
- [x] [HERMES] Mejorar el flash de fotomulta del Boss **Radar Blindado** (Nivel 3) sustituyendo el rectángulo plano por un cono visual con degradado/telegrafiado más legible y limpieza verificada en `SHUTDOWN`, ampliando la cobertura E2E en `tests/nivel3-transito.spec.ts`
- [x] [HERMES] Exponer en el HUD un aviso discreto de ataque telegrafiado del **Radar Blindado** (Nivel 3) reutilizando `bossFlashConeVisible` y `statusNotice` (sin solapamientos y limpio tras `R`), con telemetría aditiva y test Playwright
- [x] [HERMES] Generalizar `TutorialGuide` para soportar guías breves por nivel (ej. Nivel 2: salto/dash frente a tinta y prensas; Nivel 3: detenerse en luz roja) con limpieza garantizada en `SHUTDOWN` y cobertura E2E sin `console.error`

## Fase 5: Jugabilidad Mobile-First (Máximo 2–3 Botones Táctiles)
- [ ] [AG] Diseñar e implementar controles táctiles Mobile-First con **máximo 2–3 botones en pantalla** (modo móvil simplificado: en plataformas 2–3 botones con auto-disparo / asistencia táctil y en Nivel 5 vertical `IZQ` + `DER` + `TURBO`, layout responsivo para pantalla de celular, multi-touch y cero regresión en controles de teclado PC)
- [ ] [OC] Adaptar `MenuScene` y `HudScene` para pantallas móviles pequeñas (tarjetas táctiles grandes, tipografía legible, safe-area y botón rápido de reinicio/pausa sin solapamientos)

## Fase 6: Mejora Visual de Trampas y Pipeline de Sprites Externos (Nano Banana)
- [ ] [OC] Mejorar visualmente las trampas de los primeros escenarios (`fine_spikes`, `ink_puddle`, `slow_queue`, `StampPress`, `TrafficLight`, `ConveyorBelt`) con mayor contraste, telegrafiado legible en móvil y animación procedural sutil
- [ ] [AG] Implementar pipeline de spritesheets animados externos (`public/assets/sprites/`) con fallback automático a texturas procedurales según [SPRITE_SPEC.md](./SPRITE_SPEC.md) para integrar los sprites generados con Nano Banana

## Fase 7: Expansión Futura
- [ ] [OC] Implementar **Nivel 6: Caja de Salud / Seguro** con reloj de "Ficha Agotada" y Boss **La Receta Ilegible**

## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)
> Al cerrar cada iteración del loop (en especial al revisar Nivel 1 y Nivel 2), los agentes deben proponer aquí **1–2 mejoras concretas** que el Arquitecto (`[AG]`) o el usuario podrán promover a tareas oficiales `[ ] [OC]`, `[ ] [HERMES]` o `[ ] [AG]`.
> Formato: `- [PROPUESTA][<PREFIJO>/<modelo>] (<área>): <descripción breve y verificable>` (ej.: `[HERMES/Nous-Welcome]`, `[OC/deepseek-v4.1-flash-free]`, `[AG/Gemini-4-Neon]`).
- [PROPUESTA][AG/Gemini-4-Neon] (Mobile / Plataformas): Añadir modo opcional **Auto-Disparo Inteligente** en pantallas táctiles (dispara automáticamente al detectar enemigo/boss al frente) para reducir los botones en móvil a solo 2–3 (`IZQ/DER` o `SALTO` + `DASH`).
- [PROPUESTA][AG/Gemini-4-Neon] (Visual / Trampas Nivel 1-2): Agregar destello de peligro y partículas ambientales a `MULTAS`, `TINTA DENSA` y `SELLO DENEGADO` para distinguir al instante trampas letales vs. zonas lentas en pantallas de celular.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / Nivel 1): *(Promovida a Fase 1B `[HERMES]`)* Mostrar también la recompensa de tiempo del token dorado en el contador para que la ruta de riesgo/recompensa se entienda sin depender del texto flotante.
- [PROPUESTA][HERMES/Nous-Welcome] (Controles / Nivel 1): *(Promovida a Fase 1B `[HERMES]`)* Añadir una práctica opcional de salto y Dash en el primer tramo con guía que desaparezca tras usarlos, como onboarding para jugadores que entran directo al nivel.
- [PROPUESTA][HERMES/Nous-Welcome] (Onboarding reutilizable): *(Promovida a Fase 4 `[HERMES]`)* Extraer `TutorialGuide` a un componente genérico por nivel (salto, dash, ataque o interacción) para reutilizar la guía y su limpieza en Niveles 2-4 sin duplicar listeners de teclado.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / feedback de boss): *(Promovida a Fase 4 `[HERMES]`)* Exponer en el HUD un indicador discreto de ataque telegrafiado del Radar Blindado (cono activo) para que el jugador lea el peligro fuera de la zona de impacto, reutilizando `bossFlashConeVisible`.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / bosses): generalizar el aviso de ataque telegrafiado con el mismo patrón `bossWarning`/`hudNoticeText` para Sello-Tentáculo y Retenedor de Carga, incluyendo telegrafiado en suelo y limpieza tras R.
- [PROPUESTA][HERMES/Nous-Welcome] (Onboarding / Niveles 4-5): extender `TUTORIALS` con guías de aduana/cinta y del siguiente tramo, reutilizando pasos `key`/`red_light` y la limpieza en `SHUTDOWN`.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD): soportar más de tres pasos o mensajes contextuales en la misma tarjeta de onboarding para guías más largas sin añadir capas ni solapes.
- [PROPUESTA][OC/deepseek-v4.1-flash-free] (Nivel 5 / Feedback speedrun): Añadir bonus de tiempo y texto flotante por encadenar 3 semáforos verdes seguidos (racha `minibusGreenStreak` aditiva en `window.__GAME_DEBUG__` y HUD) para premiar la lectura rápida de carriles.
- [PROPUESTA][OC/deepseek-v4.1-flash-free] (Nivel 5 / Accesibilidad móvil): Mostrar en el HUD un aviso previo del próximo evento (`PRÓXIMO: SEMÁFORO / RETÉN / DESVÍO`) con el carril recomendado resaltado, legible en pantallas pequeñas y sin añadir botones extra.

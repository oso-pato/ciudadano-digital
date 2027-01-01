# Backlog de Tareas — Ciudadano Digital

> Al cerrar una tarea, Codex conserva la firma del modelo activo (por ejemplo, `[CODEX/gpt-6]`) junto al estado de revisión. La firma identifica al agente y modelo que implementaron la tarea y se mantiene tras la auditoría.

## Etapa actual · Base visual y mecánica compartida

- [x] [REVIEW] [CODEX/gpt-6] Editor gráfico local de mapas para los niveles 1–4, con objetos arrastrables, patrullas, historial, borrador jugable y guardado de JSON versionable.

- [x] [REVIEW] [CODEX/gpt-6] Integrar arte de Nano Banana mediante Gemini Neon en el menú y los cinco escenarios. Animar al Ciudadano, funcionarios y jefes. Incorporar la copia al carbón como regla de puzle y respuesta a los ataques de los jefes, con pruebas de reinicio y uso táctil. El laberinto completo queda para la segunda etapa.
- [x] [AG/Gemini-4-Neon] Reemplazar los fondos estáticos con imágenes IA (`panoramas.jpg`, `portada.jpg`, `avenida.jpg`) por fondos procedurales multicapa con efectos de ambiente inspirados en **Braid** y **Super Meat Boy** (`BackgroundThemes.ts`, `BackgroundAtmosphereFX.ts`, `EnvironmentFactory.ts`, `MenuScene.ts` y `MinibusRoadBuilder.ts`), horneados a textura para rendimiento estable y verificados con `npm run verify` (60/60 E2E).

## Editor · Mejora continua

- [x] [REVIEW] [CODEX/gpt-6] Ajustar la iluminación al ancho de cámara y comparar cielo y suelo con Probar en los cuatro niveles.

- [x] [REVIEW] [CODEX/gpt-6] Separar arte y parametrización y preparar el ciclo local de Grok.

- [x] [REVIEW] [CODEX/gpt-6] Compartir la construcción del mundo Phaser entre edición y juego, alinear el lienzo y comprobar los cuatro escenarios.

### Antigravity / Gemini · Dirección visual

Trabajar en `agent/ag/arte-editor`, puerto 4173. Conservar las claves de textura, anclas, hitboxes y contratos del editor. Entregar capturas comparables del editor y del juego a 960×540 y 640×360. Coordinar cualquier cambio de formato con Grok.

- [x] [REVIEW] [AG/Gemini-Helium-Medium] **A1 · Fondos.** Revisar los cuatro panoramas, continuidad de capas y paralaje en vistas anchas. Corregir repeticiones y cortes. Diferenciar instituciones y separar la silueta de cada peligro del fondo. *(Convertidas las capas lejano/medio/cercano de `EnvironmentFactory.ts` a `tileSprite` sin cortes para cualquier ancho de mundo y alineado el cierre derecho del horizonte andino.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **A2 · Ciudadano y funcionarios.** Pulir siluetas, transparencias y poses de reposo, carrera, salto y ataque. Verificar cada cuadro en el atlas y en Phaser sin saltos de ancla. *(Auditoría por píxel: `funcionarios.png` 16/16 con `bottomGap=0` y `cx` uniforme; `player_actions.png` 12/12 en `cx=25.0..25.5` alineado a `PLAYER_ANCHOR_X=26`; `player_sheet.png` 39/39 con `bottomGap=0`, `idle/walk` en `23.5..25.5` y `run` en `19.5..22.5` sin modificar la hoja original para preservar el Nivel 5.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **A3 · Jefes y escenarios.** Mejorar sprites, anticipación de ataques y contraste de estanterías, prensas, semáforos y cintas. Validar lectura de cada fase sin HUD. *(Auditoría por píxel de `jefes.png` 16/16 con `bottomGap=0` y `cx` exacto; refuerzo de contraste en `stamp_press_frame`, `traffic_light_housing` y `conveyor_belt` + re-exportación de `sprites_finales/`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **A4 · Biblioteca visual.** Revisar miniaturas e imágenes del gestor frente a las texturas que carga BootScene. Verificar importación, restauración y ausencia de recortes. Proponer la siguiente mejora a partir de capturas. *(Corregidas dimensiones reales en `editor/spriteMeta.ts`, añadido `player_actions.png`, `object-fit: contain` sin recorte en `editor/style.css` y exportador `npm run sprites:export` con 244 PNG individuales en `sprites_finales/`.)*

### Grok · Editor, generación y parámetros

Trabajar en `agent/grok/editor`, puerto 4177. Una tarea por vuelta, en orden. Cada opción debe tener valor inicial compatible, unidad, rango validado, control en el editor, restauración del valor original, deshacer y rehacer, persistencia en JSON y efecto comprobable en el juego y la vista previa cuando corresponda. Mantener los recursos gráficos de Gemini intactos. Usar mapas temporales en Playwright. Tras tres entregas dedicar una vuelta a auditar regresiones, rendimiento y accesibilidad.

- [x] [REVIEW] [GROK/grok-4.7] **E1 · Ancho variable y arena final.** Admitir `worldWidth` en el JSON con 2800 px por defecto para mapas antiguos. Compartir límites entre esquema, arrastre, patrullas, lienzo, minimapa, vista previa y juego. Desplazar juntos la arena, el disparador, el jefe y los elementos ligados al combate. Probar un mapa antiguo y otro de 4200 px con reinicio y acceso al jefe.
- [x] [REVIEW] [GROK/grok-4.7] **E2 · Extender a mano.** Añadir «Extender nivel» con longitud en píxeles y vista previa de la inserción antes de la arena. Conservar el inicio y el recorrido previo, trasladar el tramo final con sus objetos y permitir editar el espacio añadido. Probar dos ampliaciones seguidas, deshacer cada una en un paso, guardar y reabrir.
- [x] [REVIEW] [GROK/grok-4.7] **E3 · Generar un recorrido.** Crear un borrador desde una plantilla de nivel con longitud, dificultad y semilla reproducible. Combinar tramos con plataformas, fichas, patrullas y peligros del escenario. Comprobar una ruta viable según las físicas de salto y dash y dejar libres la salida y el acceso al jefe. Probar varias semillas, igualdad con los mismos parámetros y un recorrido jugable en Phaser.
- [x] [REVIEW] [GROK/grok-4.7] **E4 · Generar solo la extensión.** Ofrecer «Generar tramo» en el diálogo de E2. Enlazar ambos extremos sin alterar el recorrido anterior. Permitir regenerar, probar, aceptar o cancelar. Comprobar que cancelar conserva el borrador, aceptar se deshace en un paso y el disco solo cambia al guardar.
- [x] [REVIEW] [GROK/grok-4.7] **Auditoría E2–E4.** Restaurar la extensión y el ancho original retira el tramo insertado, recoloca la arena y deja un mapa válido. Cubierto en los cuatro escenarios y en el editor.
- [x] [REVIEW] [GROK/grok-4.7] **E5 · Guardar como nivel nuevo.** Crear, nombrar, duplicar y reabrir mapas independientes de los cuatro originales. Validar identificadores y conflictos, conservar la plantilla de jefe y permitir jugar la copia desde el menú tras compilar. Verificar la persistencia y que los originales quedan intactos. Documentar el flujo en README.md.

- [x] [REVIEW] [GROK/grok-4.7] **E6 · Inspector completo.** Exponer propiedades opcionales ausentes, incluidos color, etiquetas, desplazamientos, dimensiones y temporizadores. Distinguir valores heredados de valores explícitos y permitir volver al valor heredado.
- [x] [REVIEW] [CODEX/gpt-6.3-astra] **Auditoría E6.** Mostrar el tinte sobre los paneles fijos y verificar los colores de plataformas temporales al deshacer y rehacer.
- [x] [REVIEW] [GROK/grok-4.7] **E7 · Actores y física.** Configurar por nivel gravedad, velocidad, salto, dash, vida, patrullas y cadencia de ataques. Compartir los parámetros con el validador de saltos del generador.
- [x] [REVIEW] [GROK/grok-4.7] **E8 · Jefes y reglas.** Editar arena, activación, vida, fases, daño, tiempos, bonificaciones, copia al carbón y medallas. Validar relaciones entre límites y tiempos.
- [x] [REVIEW] [GROK/grok-4.7] **E9 · Presentación.** Elegir recursos por clave, cuadros, escala, ancla, capas, tintes, opacidad y paralaje por escenario. Usar los recursos de Gemini con fallback y previsualización.
- [x] [REVIEW] [GROK/grok-4.7] **Auditoría E7–E9.** Las fichas QR y doradas sin premio propio heredan las bonificaciones del nivel; el inspector y el HUD muestran el valor resuelto. Cubierto al recoger una ficha en Probar.
- [x] [REVIEW] [GROK/grok-4.7] **E10 · Preferencias y cobertura.** Parametrizar cuadrícula, zoom, ajuste y atajos. Inventariar los valores de diseño aún fijos y convertir los pendientes en tareas pequeñas con una prueba por opción. Repetir el inventario al agotar la cola.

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
- [x] [REVIEW] [CODEX/gpt-6] Afinar el rugido fiscal con empuje del Ciudadano, relojes y estantes oscilantes, carpetas con rebote y derrumbe parcial del despacho.
- [x] [AG/Gemini-Carbon] Integrar los 24 sprites del **Funcionario Gárgola** (`sprites_boss_nivel_1.webp`) + 6 poses adicionales de combate (vuelo con aleteo, carga con carpeta roja, lanzamiento/citación, congelamiento de cuenta y daño) en `gargola.webp` (`30` cuadros de `240×208`); eliminar la cinemática y fondos IA (`prision.webp`, `ciudadano-prision.webp`, `GargoyleArena.ts`) y construir el Despacho Final 100% con *assets tiled* (`TaxArenaTiles.ts`, `TaxArenaBuilder.ts`, `TaxArenaStage.ts`) donde el jefe baja del estante superior, aterriza agrietando el suelo y da un rugido que sacude físicamente todo el escenario final.
- [x] [REVIEW] [CODEX/gpt-6] Animar con sprites la entrada del Funcionario Gárgola en la prisión, con cierre de reja, música, mirada, inhalación y rugido antes del ataque. *(Reemplazada la cinemática/prisión IA por entrada en vivo desde el estante en escenario tiled).*
- [x] Añadir impulsores speedrun **"Trámite Express"** (`BoostPad`) en Nivel 1 que lancen al jugador hacia la ruta alta de tokens QR con VFX y SFX
- [x] Corregir solapamientos visuales del Menú/HUD, dar vida al fondo de oficina (relojes y luces) y añadir telegrafiado + aura de Fase 2 al **Monstruo de Impuestos**
- [x] Añadir segundo tramo de riesgo/recompensa en Nivel 1: **Ventanilla de Turno Extra** (botón/palanca o token dorado de `-1.5s` protegido en plataforma elevada) y recolocar espinas `MULTAS` sobre suelo firme
- [x] [HERMES] Mostrar en el HUD cuándo una zona lenta afecta al jugador y sugerir saltar o usar Dash, con telemetría aditiva y test Playwright de entrada/salida de la zona
- [x] [HERMES] Mostrar en el HUD el contador/recompensa del token dorado ("Turno Extra -1.5s") del Nivel 1 sin solapar los demás indicadores, con telemetría aditiva en `window.__GAME_DEBUG__` y test Playwright (incluyendo reinicio limpio con `R`)
- [x] [HERMES] Añadir guía ligera de onboarding de salto y Dash en el primer tramo de Nivel 1 que desaparezca automáticamente tras usar ambos controles y se reinicie limpiamente con `R`, con telemetría aditiva y test Playwright
- [x] [CODEX/gpt-6] `7456e7b` *(Prioridad 1 — Revisión y Mejora Nivel 1)* Auditar y pulir **Nivel 1 (Impuestos)**: corregir el solape geométrico/visual del `BoostPad` en `x=1586` con `RECARGOS` (`x=1640`) y el cruce de etiquetas `FILA LENTA`/`TRÁMITE EXPRESS` (`x=470..478`); reforzar contraste, destellos/partículas de peligro en trampas (`fine_spikes`, `slow_queue`) y plataformas temporales (`PLAZO POR VENCER` con limpieza garantizada en `SHUTDOWN` ante reinicio rápido con `R`); conectar avisos HUD discretos (`bossWarning`/`hudNoticeText`) para los telegrafiados de **Citación** y **Congelamiento** del Monstruo de Impuestos y ampliar `tests/nivel1-polish.spec.ts` preservando intactas todas las rutas E2E existentes (`smoke`, `boost-pad`, `turno-extra`)

## Fase 2: Profundización del Nivel 2 (Derechos Reales)
- [x] Mejorar el **Sello-Tentáculo** del Boss de Derechos Reales con telegrafiado claro en el suelo (zona roja pulsante 0.7s antes del impacto) y charco de tinta persistente por 3s
- [x] Añadir ataque **Requisito Faltante** en Fase 2 (<50% HP): el Boss activa un escudo invulnerable hasta que el jugador destruye un "Folio Verde" en la arena
- [x] Añadir segundo esbirro en Derechos Reales: **Tramoyista con Escudo Frontal** (solo recibe daño por la espalda o tras atravesarlo con Dash)
- [x] Añadir prensas mecánicas rítmicas de "Sello Denegado" en el tramo speedrun del Nivel 2
- [x] [CODEX/gpt-6] `52be7c9` *(Prioridad 2 — Revisión y Mejora Nivel 2)* Auditar y pulir **Nivel 2 (Derechos Reales)**: corregir el solape geométrico de la prensa `SELLO DENEGADO` con la estantería; añadir una ruta speedrun de riesgo/recompensa con tokens QR data-driven (`-0.5s`) y **Folio Express Dorado (`-1.5s`)** conectado al contador HUD; reforzar el contraste visual de `ink_puddle` y `fine_spikes`; refactorizar `RegistrySealBoss.ts` extrayendo la cadena visual del tentáculo y conectar avisos HUD para **Sello-Tentáculo** y **Folio Verde**, con cobertura E2E y reinicio limpio con `R` (preservando `reachBossTwoArena`).

### Fase 2B: Mejora de Sprites, Animaciones, Física y Efectos del Boss de Nivel 2 (`[GROK]`)
> Mantener cada archivo en `src/` **≤300 líneas** (`RegistrySealBoss.ts` ya tiene 263), cero `any`/`@ts-ignore`, telemetría estrictamente aditiva en `window.__GAME_DEBUG__`, limpieza total en `SHUTDOWN` y verificación con `npm run verify` (solo pruebas de los últimos cambios). Prefijo de commit sugerido: `[GROK/<modelo>] <tipo>(nivel2): <resumen>`.
- [x] [REVIEW] [GROK/grok-4.7] *(Prioridad 1 — Sprites y Animaciones del Boss `RegistrySealBoss`)* Mejorar el spritesheet/texturas del **Sello de Derechos Reales** (`public/assets/sprites/boss_registry.png` y/o fallback procedural en `src/assets/TextureFactory.ts`) y añadir animaciones vivas en `RegistrySealBoss.ts`: respiración/flotación en `idle`, retroceso y *squash & stretch* en golpe/impacto, pose/aura distintiva de **Fase 2** (<50% HP) y transición suave sin saltos; ampliar cobertura en `tests/nivel2-polish.spec.ts`.
- [x] [REVIEW] [GROK/grok-4.7] *(Prioridad 2 — Tentáculo Dinámico y Física Justa)* Mejorar `SealTentacleFX.ts` y la física de `RegistrySealBoss.ts`: orientar y escalar progresivamente los segmentos a lo largo de la tangente de la curva (efecto látigo/orgánico), añadir **telegrafiado claro antes de `sweep_floor`**, convertir la retracción (`retracting`) a interpolación independiente de FPS basada en `deltaMs` (en lugar de `Linear(..., 0.2)`), y ajustar *hitboxes* justas para cabeza y charcos (recortando bordes transparentes); validar reinicio con `R` en `tests/nivel2-polish.spec.ts`.
- [x] [REVIEW] [GROK/grok-4.7] *(Prioridad 3 — Efectos de Impacto y Charcos de Tinta)* Mejorar `SealSlamFX.ts` reemplazando el telegrafiado plano por señalización de mayor impacto (línea de caída animada, onda previa y destello de impacto), gotas/salpicaduras de tinta al chocar con el suelo, burbujas/ondas vivas en los charcos `boss_ink_puddle` durante su duración y polvo/sacudida escalada en Fase 2; verificar ausencia de fugas al reiniciar con `R`.
- [x] [REVIEW] [GROK/grok-4.7] *(Prioridad 4 — Escudo y Folio Verde con Vínculo Visual)* Mejorar `GreenFolioShield.ts` con un vínculo visual animado (línea/pulsos de energía) entre el boss y el **Folio Verde**, escudo con anillos/hojas orbitales en vez de un círculo simple, feedback de rebote al bloquear disparos y cancelación segura de timers (`delayedCall`) en `destroy()`/`SHUTDOWN`; exponer opcionalmente `bossReshieldMs` en telemetría y HUD sin romper campos existentes, con test E2E en `tests/nivel2-polish.spec.ts`.
- [x] [REVIEW] [GROK/grok-4.7] *(Hoja `boss_nivel_2.png`)* Integrar las 30 poses del Sello, revelar grietas y tentáculos al perder vida, y mover hojas y sellos de la arena con Arcade. El cuadro visible tiene que coincidir con la pose pedida: el atlas `jefes` no puede devolver el sprite al primer recorte.
- [x] [REVIEW] [GROK/grok-4.7] *(Fase pulpo)* A mitad de vida el caparazón se rompe del todo, el Sello queda como pulpo y se desplaza por la arena persiguiendo al Ciudadano, con saltos cortos y ataques de mazo.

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

## Fase 4B: Profundización, Sprites y Mecánicas del Nivel 5 (Minibús — Codex)
> Orden obligatorio para `[CODEX]`: ejecutar Prioridades 1–4 de esta fase (Nivel 5). Mantener estrictamente los **3 controles simples** (`IZQ`, `DER`, `TURBO/BOCINA`), arquitectura data-driven en `src/data/levelDefs/minibus.ts`, archivos ≤300 líneas (nota: `MinibusRun.ts` está en 274 líneas; extraer lógica a helpers como `MinibusHazards.ts` antes de ampliarlo), telemetría estrictamente aditiva en `src/types/minibus.ts` y limpieza total en `SHUTDOWN`.
- [x] [CODEX/gpt-6] `54db71e` *(Base Nivel 5 — Refactor, 3 Sectores, Racha Verde y HUD Predictivo)* Refactorizar `MinibusStage.ts` extrayendo `MinibusRoadBuilder.ts` y `MinibusFX.ts` (todos ≤300 líneas); expandir `src/data/levelDefs/minibus.ts` con **3 sectores progresivos** (`Avenida Fiscal` → `Zona de Obras` → `Hora Pico`), añadir **racha de semáforos verdes** (`minibusGreenStreak`: cada 3 verdes descuenta `-0.5s` y recarga turbo) y **alerta predictiva en HUD** (`PRÓXIMO: SEMÁFORO / RETÉN / OBRA`), con telemetría aditiva y tests en `tests/nivel5-minibus.spec.ts`
- [x] [CODEX/gpt-6] `12dff20` *(Prioridad 1 — Nivel 5 Sprites del Ciudadano Digital en Minibús)* **Fabricar sprites del Ciudadano Digital conduciendo su minibús** (conductor con casco/visor cyan visible tras parabrisas/cabina, franja de minibús/trufi y estados visuales para marcha, `turbo`, `skid`/derrape y `hurt`/frenazo) junto con sprites base para los nuevos peligros (agente de tránsito corrupto, barrera burocrática, bache/mala carretera y cervezas Paceña/Huari) en `src/assets/MinibusTextures.ts` (y `MinibusPixelArt.ts` desde `player_sheet.png` con *fallback* procedural); conectar cambios de textura/estado en `MinibusStage.ts` y verificar en `tests/nivel5-minibus.spec.ts` (sin errores JS y reinicio con `R`)
- [x] [CODEX/gpt-6] `f1d6cc7` *(Prioridad 2 — Nivel 5 Trabas Burocráticas, Agentes de Tránsito y Coimas Visibles)* Poner **más trabas burocráticas** y mostrar explícitamente la **burocracia y las coimas de los agentes de tránsito** en Nivel 5 (data-driven en `src/data/levelDefs/minibus.ts`): barreras/trancas de burocracia en calzada (`MinibusBarrierDef`: `"FALTA SOAT"`, `"VENTANILLA CERRADA"`, `"SISTEMA CAÍDO"`, `"INSPECCIÓN TÉCNICA"`), **semáforos dinámicos** deterministas por `delta`, **retenes de agentes de tránsito corruptos** con oferta/pago animado de coima vs. boleta por desacato, y **Retén Doble / Patrulla Corrupta** en Hora Pico, con telemetría aditiva y cobertura E2E en `tests/nivel5-minibus.spec.ts`
- [x] [CODEX/gpt-6] `7ba6590` *(Prioridad 3 — Nivel 5 Malas Carreteras y Cervezas Paceña / Huari con Patinaje)* Añadir **malas carreteras** data-driven (`MinibusPotholeDef`: baches, aceite, calamina y asfalto roto en `src/data/levelDefs/minibus.ts`) con sacudida, aviso HUD, ralentización (`minibusSlowed`) y rotura con `TURBO/BOCINA`; añadir **cervezas Paceña y Huari** (`MinibusBeerDef` con `brand: 'pacena' | 'huari'` y `skidDirection` determinista, sprites propios con espuma) que provocan **patinaje/derrape** (`minibusSkidding`, `minibusSkids`, marcas de llanta/espuma, inversión temporal de controles y aviso HUD), validando entrada lateral, turbo y reinicio con `R` en `tests/nivel5-minibus.spec.ts` y `tests/nivel5-superficies.spec.ts`
- [x] [CODEX/gpt-6] `c1bf64c` *(Prioridad 4 — Nivel 5 Tráfico Móvil Rival, Balance y Propuestas de Mecánicas)* Añadir **tráfico móvil rival** data-driven (`MinibusVehicleDef` + `MinibusTraffic.ts` + texturas en `MinibusTextures.ts`: taxis y trufis 21/42 con intermitentes por proximidad), pulir *game feel* (*speed lines*, polvo en baches, estela de derrape, inclinación al cambiar de carril y limpieza en `SHUTDOWN`), recalibrar `targetTimes` (`12.5/14.5/17 s`), cobertura en `tests/nivel5-minibus.spec.ts` / `tests/nivel5-trafico.spec.ts` y propuestas en `TASKS.md` y `PROGRESS.md`

### Entregas anteriores en revisión
- [x] [CODEX/gpt-6] `cb4e79c` *(Prioridad 4 previa — Nivel 5 Nuevas Mecánicas de Tráfico y Peligros)* Añadir en Nivel 5 **tráfico móvil rival** data-driven (`MinibusVehicleDef` + `MinibusTraffic.ts` + texturas en `MinibusTextures.ts`), **baches / charcos de aceite** (`MinibusPotholeDef`) rompibles con `TURBO/BOCINA`, y **semáforos dinámicos** por `delta`, con telemetría aditiva y E2E en `tests/nivel5-minibus.spec.ts`
- [x] [CODEX/gpt-6] `df270e6` *(Prioridad 5 previa — Nivel 5 Clímax "Hora Pico" y Pulido Final)* Implementar **Patrulla Corrupta / Retén Doble** en Hora Pico, recibos express y pulido VFX (`MinibusRushFX.ts`, `MinibusRoute.ts`) con validación de victoria, derrota y reinicio con `R` en `tests/nivel5-minibus.spec.ts`

- [x] [CODEX/gpt-6] `35a2fd7` **Estabilidad E2E del Nivel 2.** Hacer reproducible el acceso al Sello-Tentáculo con entradas de teclado sin modificar las pruebas del combate.

## Fase 4C: Nivel 5 — Ciudadano al volante y calles de La Paz
> Un paso por loop y un commit verificado por tarea. Conservar IZQ, DER y TURBO/BOCINA. Datos en `levelDefs/minibus.ts`, lógica por delta, sprites procedurales con contorno oscuro y paleta de los niveles 1–2 como referencia provisional. No modificar sus escenas ni la hoja original. Cada paso exige Playwright sin errores JS, reinicio con R y telemetría aditiva. Coordinar archivos compartidos en orden de integración.

- [x] [CODEX/gpt-6] `764b297` **5A · Base visual y baches.** Integrar al conductor de player_sheet.png, minibús pixel art con marcha, turbo y daño, taxi, asfalto y baches diferenciados del aceite. Comprobar carga, impacto y recuperación.
- [x] [CODEX/gpt-6] `f4c7fed` **5B · Paceña y Huari** (tras 5A). Dos botellas pixel art rotuladas como bonus opcionales de tiempo. Ambas causan patinaje lateral e inversión temporal IZQ/DER. Avisar antes, mostrar duración y controles efectivos en HUD, conservar bocina, restaurar al expirar o reiniciar. Probar recogida, renovación sin doble inversión y ruta sin beber.
- [x] [CODEX/gpt-6] `c1bf64c` **5C · Minibuses rivales** (cubierta por la prioridad 4 de 4B, prevista inicialmente para OC). Ampliar MinibusTraffic con minibuses de rutas y colores distintos, intermitentes y disputa de carril telegrafiada. Probar adelantamiento y choque único. Dejar siempre una salida.
- [x] [CODEX/gpt-6] `e3c467a` **5D · Peatones en rojo** (tras 5C). Pasos de cebra, peatones pixel art animados que cruzan con luz roja y reaccionan a bocina. Frenado de emergencia y penalización de tiempo si se invade el paso. Probar cruce seguro, aviso y reinicio.
- [x] [CODEX/gpt-6] `1f9055a` **5E · Pelea de choferes** (tras 5B–5D). Encuentro breve en parada con rival, Ciudadano animado desde la hoja existente, esquivas IZQ/DER y contraataque con BOCINA. Pausar tráfico durante el duelo. Probar victoria, derrota y retorno a carretera sin listeners duplicados.
- [ ] [OC] **5F · Arte de los tres barrios** (tras 5D). Completar pixel art de patrullas, policías, conos, semáforos, recibos, fachadas, paradas y señalización por sector. Evitar solapes y validar contraste móvil con capturas.
- [ ] [CODEX] **5G · Recorrido completo** (tras 5E y 5F). Calibrar dificultad y medallas. Probar rutas con y sin bonus, interacción de patinaje y baches, derrota y reinicio en cada encuentro, escritorio y móvil.
- [ ] [AG] **5H · Auditoría e integración** (tras 5G). Revisar identidad visual con los niveles 1–2 en progreso, tres controles, accesibilidad de avisos, rendimiento y verify antes de integrar.

## Fase 5: Jugabilidad Mobile-First (Máximo 2–3 Botones Táctiles)
- [x] [CODEX/gpt-6] `a9a5ae1` **Integración de controles táctiles en el Minibús.** Conservar el HUD de Antigravity al reiniciar con `R` o `↻`, detenerlo al salir y probar que cada toque cambia un solo carril tras reiniciar y volver a entrar en el Nivel 5.
- [x] [AG] Diseñar e implementar controles táctiles Mobile-First con **máximo 2–3 botones en pantalla** (modo móvil simplificado: en plataformas deslizador unificado `◀ MOVER ▶` + `SALTAR` + `DASH` con **Auto-Disparo Inteligente** en `AutoAim.ts`; en Nivel 5 vertical `◀ IZQ` + `DER ▶` + `⚡ TURBO`, `activePointers: 4` multi-touch, `safe-area`, botones rápidos `↻`/`☰`, overlay táctil `HudOverlay.ts`, toggle `📱 MÓVIL: AUTO/ON/OFF` en `MenuScene` y cero regresión en controles de teclado PC)
- [ ] [OC] Pulir `MenuScene` y `HudScene` para pantallas móviles muy pequeñas en vertical/portrait (tarjetas y tipografía aún más grandes si se juega en retrato, además del *safe-area* y botones rápidos ya integrados)

## Fase 6: Mejora Visual de Trampas y Pipeline de Sprites Externos (Nano Banana)
- [ ] [OC] Mejorar visualmente las trampas de los primeros escenarios (`fine_spikes`, `ink_puddle`, `slow_queue`, `StampPress`, `TrafficLight`, `ConveyorBelt`) con mayor contraste, telegrafiado legible en móvil y animación procedural sutil
- [ ] [AG] Implementar pipeline de spritesheets animados externos (`public/assets/sprites/`) con fallback automático a texturas procedurales según [SPRITE_SPEC.md](./SPRITE_SPEC.md) para integrar los sprites generados con Nano Banana

## Fase 7: Expansión Futura
- [ ] [OC] Implementar **Nivel 6: Caja de Salud / Seguro** con reloj de "Ficha Agotada" y Boss **La Receta Ilegible**

## 💡 Sugerencias de Mejora Continua (Propuestas por Agentes)

- [PROPUESTA][GROK/grok-4.7] (Editor) Evitar que la Gárgola reemplace el cuadro de presentación en cada fotograma de Probar.
- [PROPUESTA][GROK/grok-4.7] (Editor) Mostrar en Preferencias el atajo activo junto a cada botón de la barra del lienzo.
- [PROPUESTA][GROK/grok-4.7] (Editor / Ruta) Dibujar también el hueco horizontal entre suelos cuando el salto con dash no alcanza, aunque ambas plataformas sigan en el mapa.
- [PROPUESTA][GROK/grok-4.7] (Editor / Ruta) Atenuar las plataformas temporales en el diagnóstico para dejar claro que el generador no las usa como ruta.
- [PROPUESTA][GROK/grok-4.7] (Editor) Exportar e importar las preferencias del editor como JSON para copiarlas a otro navegador.
- [PROPUESTA][GROK/grok-4.7] (Editor) Previsualizar en el panel de presentación el cuadro elegido del Ciudadano, el funcionario y el jefe antes de Probar.
- [PROPUESTA][GROK/grok-4.7] (Editor) Avisar en el inspector cuando una clave de presentación usa el respaldo procedural porque falta el recurso de Gemini.
- [PROPUESTA][GROK/grok-4.7] (Editor) Dibujar en el lienzo la X de activación del jefe junto a la arena cuando deja de coincidir con el valor heredado.
- [PROPUESTA][GROK/grok-4.7] (Editor) Mostrar las medallas del inspector también en segundos para comparar oro, plata y bronce sin convertir milisegundos a mano.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras pulsar Heredar, anunciar en el inspector el valor predeterminado restaurado.
- [PROPUESTA][GROK/grok-4.7] (Editor) Mostrar en el inspector la altura de salto y el alcance con dash calculados con las físicas del nivel.
- [PROPUESTA][GROK/grok-4.7] (Editor) Avisar al generar un recorrido si las físicas actuales dejan alguna plataforma elevada fuera de alcance.
- [x] [RESUELTA E6] [GROK/grok-4.7] (Editor) Aplicar el tinte también al recubrimiento de las plataformas fijas para que el color se vea en Probar.
- [PROPUESTA][GROK/grok-4.7] (Editor) Al abrir «Extender nivel» o «Generar recorrido», enfocar el primer campo y mantener el tabulador dentro del diálogo.
- [PROPUESTA][GROK/grok-4.7] (Editor) Permitir borrar una copia desde el catálogo y comprobar que el menú compilado deja de listarla.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras crear una copia, enfocar el identificador y anunciar el conflicto si el nombre o el id ya existen.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras generar un recorrido más ancho que la plantilla, hacer que restaurar recupere el mapa guardado en lugar de solo recortar el ancho.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras aceptar un tramo generado, mostrar en el inspector la semilla y la dificultad usadas para poder regenerar el mismo hueco.
- [PROPUESTA][GROK/grok-4.7] (Editor) En la vista previa de «Generar tramo», marcar en el lienzo los huecos de salto antes de aceptar.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras generar un recorrido, mostrar en el inspector la semilla, la dificultad y la longitud usadas para poder repetir el mismo borrador.
- [PROPUESTA][GROK/grok-4.7] (Editor) En «Generar recorrido», previsualizar en el lienzo los huecos y el acceso al jefe antes de aceptar el borrador.
- [PROPUESTA][GROK/grok-4.7] (Editor) Tras «Extender nivel», ofrecer rellenar el hueco con un suelo a la altura del último tramo para que el acceso a la arena no dependa de colocar plataformas a mano.
- [PROPUESTA][GROK/grok-4.7] (Editor) Mostrar en el inspector la X de corte de la arena antes de abrir el diálogo de extensión.
- [PROPUESTA][GROK/grok-4.7] (Editor) Al ampliar el ancho, ofrecer extender el último suelo hasta la arena desplazada para que el hueco no dependa de colocar plataformas a mano.
- [PROPUESTA][GROK/grok-4.7] (Editor) Mostrar en el inspector el desplazamiento aplicado a disparador, arena y jefe cuando `worldWidth` deja de ser 2800 px.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2) En Fase 2, cambiar el sello que cae del tentáculo por un golpe de mazo del pulpo, manteniendo el mismo telegrafiado y el charco de tinta.
- [PROPUESTA][CODEX/gpt-6] (Impuestos) Añadir una prueba de esquiva que compare el desplazamiento al saltar y al quedarse quieto ante el mismo rugido.
- [PROPUESTA][CODEX/gpt-6] (Nivel 1) Tras la primera visita, permitir saltar la presentación con una pulsación nueva de SALTAR y comprobar que el jugador conserva el impulso de entrada.
> Al cerrar cada iteración del loop (en especial al revisar Nivel 1 y Nivel 2), los agentes deben proponer aquí **1–2 mejoras concretas** que el Arquitecto (`[AG]`) o el usuario podrán promover a tareas oficiales `[ ] [OC]`, `[ ] [HERMES]`, `[ ] [CODEX]` o `[ ] [AG]`.
> Formato: `- [PROPUESTA][<PREFIJO>/<modelo>] (<área>): <descripción breve y verificable>` (ej.: `[HERMES/Nous-Welcome]`, `[OC/deepseek-v4.1-flash-free]`, `[CODEX/gpt-5.4-codex]`, `[AG/Gemini-4-Neon]`).
- [PROPUESTA][AG/Gemini-4-Neon] (Mobile / Plataformas): *(Completada en Fase 5 `[AG]`)* Añadir modo opcional **Auto-Disparo Inteligente** en pantallas táctiles (dispara automáticamente al detectar enemigo/boss al frente) para reducir los botones en móvil a solo 2–3 (`IZQ/DER` o `SALTO` + `DASH`).
- [PROPUESTA][AG/Gemini-4-Neon] (Visual / Trampas Nivel 1-2): *(Promovida a Fase 1B / Fase 2 `[CODEX]`)* Agregar destello de peligro y partículas ambientales a `MULTAS`, `TINTA DENSA` y `SELLO DENEGADO` para distinguir al instante trampas letales vs. zonas lentas en pantallas de celular.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / Nivel 1): *(Promovida a Fase 1B `[HERMES]`)* Mostrar también la recompensa de tiempo del token dorado en el contador para que la ruta de riesgo/recompensa se entienda sin depender del texto flotante.
- [PROPUESTA][HERMES/Nous-Welcome] (Controles / Nivel 1): *(Promovida a Fase 1B `[HERMES]`)* Añadir una práctica opcional de salto y Dash en el primer tramo con guía que desaparezca tras usarlos, como onboarding para jugadores que entran directo al nivel.
- [PROPUESTA][HERMES/Nous-Welcome] (Onboarding reutilizable): *(Promovida a Fase 4 `[HERMES]`)* Extraer `TutorialGuide` a un componente genérico por nivel (salto, dash, ataque o interacción) para reutilizar la guía y su limpieza en Niveles 2-4 sin duplicar listeners de teclado.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / feedback de boss): *(Promovida a Fase 4 `[HERMES]`)* Exponer en el HUD un indicador discreto de ataque telegrafiado del Radar Blindado (cono activo) para que el jugador lea el peligro fuera de la zona de impacto, reutilizando `bossFlashConeVisible`.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD / bosses): *(Parcialmente promovida a Fase 2 `[CODEX]` para Sello-Tentáculo; pendiente Retenedor de Carga)* generalizar el aviso de ataque telegrafiado con el mismo patrón `bossWarning`/`hudNoticeText` para Sello-Tentáculo y Retenedor de Carga, incluyendo telegrafiado en suelo y limpieza tras R.
- [PROPUESTA][HERMES/Nous-Welcome] (Onboarding / Niveles 4-5): extender `TUTORIALS` con guías de aduana/cinta y del siguiente tramo, reutilizando pasos `key`/`red_light` y la limpieza en `SHUTDOWN`.
- [PROPUESTA][HERMES/Nous-Welcome] (HUD): soportar más de tres pasos o mensajes contextuales en la misma tarjeta de onboarding para guías más largas sin añadir capas ni solapes.
- [PROPUESTA][OC/deepseek-v4.1-flash-free] (Nivel 5 / Feedback speedrun): *(Promovida a Fase 4B `[CODEX]`)* Añadir bonus de tiempo y texto flotante por encadenar 3 semáforos verdes seguidos (racha `minibusGreenStreak` aditiva en `window.__GAME_DEBUG__` y HUD) para premiar la lectura rápida de carriles.
- [PROPUESTA][OC/deepseek-v4.1-flash-free] (Nivel 5 / Accesibilidad móvil): *(Promovida a Fase 4B `[CODEX]`)* Mostrar en el HUD un aviso previo del próximo evento (`PRÓXIMO: SEMÁFORO / RETÉN / DESVÍO`) con el carril recomendado resaltado, legible en pantallas pequeñas y sin añadir botones extra.
- [PROPUESTA][CODEX/gpt-6] (Nivel 1 / HUD Boss): Añadir una prueba E2E guiada por reloj que compruebe explícitamente los avisos de Citación y Congelamiento en el HUD y su desaparición tras reiniciar con `R`.
- [PROPUESTA][CODEX/gpt-6] (Nivel 1 / Trampas): Añadir una prueba visual con captura de referencia para validar contraste y legibilidad de peligros y etiquetas temporales en viewport móvil.
- [PROPUESTA][CODEX/gpt-6] (Nivel 2 / Ruta speedrun): Añadir una ruta Playwright guiada por física que recoja en partida un QR de estantería y el Folio Express y valide el tiempo HUD antes/después.
- [PROPUESTA][CODEX/gpt-6] (Nivel 2 / Boss): Exponer en HUD el tiempo restante de reaparición del Folio Verde para anticipar la siguiente ventana de invulnerabilidad.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Medallas): Simular rutas con y sin turbo para verificar que el oro siga siendo alcanzable al incorporar tráfico móvil.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5): Añadir una prueba de colisión lateral contra el taxi que valide un único impacto por vehículo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5): Validar en viewport móvil que el aviso de retén doble con precio se lee completo durante el turbo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Arte): Comparar la silueta del minibús y el contraste de los baches de docs/nivel5/avenida-5a.png con una captura a 640×360 en el siguiente pase visual.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Accesibilidad): Probar a 640×360 el aviso combinado de controles invertidos y siguiente botella para detectar solapes con el indicador de carril.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Retenes): Añadir una captura a 640×360 que compruebe que el globo de coima y el precio se leen sin tapar la libreta ni el carril de escape.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Resultados): Desglosar en meta los segundos perdidos por trancas y coimas, y comprobar el total contra el cronómetro de una ruta con ambos eventos.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Móvil): Probar el botón de repetir del panel de derrota en un dispositivo táctil y comprobar que las acciones del viaje anterior no se repiten.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Calzada): Añadir un aviso breve de la próxima franja de asfalto a quien aún tiene el turbo en recarga para que pueda cambiar de carril a tiempo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Derrape): Probar una ruta completa con ambas botellas y controles invertidos, comparando el tiempo y el número de golpes con la ruta sin beber.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Adelantamientos): Conceder 200 ms de recarga de turbo al adelantar dos trufis sin golpes y medir el efecto en la ruta de plata.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Balance): Comparar el porcentaje de choques con la línea 42 usando avisos de 540 y 650 ms en móvil durante Hora Pico.
- [PROPUESTA][CODEX/gpt-6] (Nivel 2 / QA): Al fallar un salto, incluir la coordenada del último estante alcanzado en el mensaje de error.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Peatones): Comparar la anticipación del aviso de cebra en móvil con turbo y velocidad normal, y ajustar el margen si el aviso dura menos de medio segundo.
- [PROPUESTA][CODEX/gpt-6] (Nivel 5 / Duelo): Medir aciertos en la primera esquiva en pantallas de 640×360 y comparar con 844×390 antes de ajustar los 1550 ms disponibles.
- [PROPUESTA][CODEX/gpt-6] (Combate) Probar la devolución de conos, cajas y facturas con recorridos de teclado y medir si el aviso permite anticipar cada ataque. Incluir un intento sin copia y otro con una copia expirada.
- [PROPUESTA][CODEX/gpt-6] (Arte) Preparar poses de guardia, esquiva, puñetazo y daño para el rival de la línea 21 con el mismo detalle de los funcionarios, sin cambiar los tiempos del duelo.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2 / Boss): Comparar a 640×360 que el aura orbital de Fase 2 no tape el aviso HUD del Folio Verde.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2 / Sprites): Si el PNG del sello pasa a una hoja de poses, enganchar esas poses a `SealBossMotion` sin cambiar la hitbox 60×76.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2 / Barrido): Medir a 640×360 si los 560 ms de `telegraph_sweep` bastan para saltar el tentáculo sin mirar el HUD.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2 / Charcos): Comprobar a 640×360 que las burbujas del charco no se confunden con el token QR de la estantería.
- [PROPUESTA][GROK/grok-4.7] (Nivel 2 / Folio): Tras romper el escudo, comprobar que el aviso `FOLIO EN Ns` del HUD no tapa la barra del Sello a 640×360.

- [PROPUESTA][CODEX/gpt-6] (Editor) Dibujar el alcance del salto y del dash al seleccionar una plataforma.
- [PROPUESTA][CODEX/gpt-6] (Editor) Añadir un modo de diseño vertical para los tres carriles del minibús.

- [PROPUESTA][CODEX/gpt-6] (Editor) Comparar la posición de los sprites y las plataformas a ambos lados de las uniones entre cámaras en los mapas ampliados.
- [PROPUESTA][CODEX/gpt-6] (Colaboración) Añadir un informe de las opciones pendientes por categoría al cierre de cada auditoría del editor.

## Gemini · Reemplazo de sprites desde el editor

Continuar en `agent/ag/arte-editor` con S1–S5 en orden. Una entrega por commit. Usar copias temporales de los recursos en las pruebas y comprobar los resultados en Phaser. Mantener las claves de textura, las colisiones, las anclas y el borrador del mapa. Reservar la generación y extensión de mapas a Grok.

- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S1 · Identificar el recurso activo.** Mostrar qué archivo, atlas y cuadro usa cada personaje en el juego. Distinguir los PNG de respaldo y ofrecer un acceso directo a la hoja activa. Verificar Ciudadano, funcionario y jefe frente a las claves de Phaser, incluidas las excepciones de Gárgola y Sello. *(Añadidos metadatos `runtime` en `editor/spriteMeta.ts` alineados con `BootScene.ts` y las entidades, badges `ACTIVO` / `RESPALDO` / `ESCENARIO`, panel `sprite-runtime-info`, atajo `Ir a la hoja activa` y entrada de solo lectura `incoming/boss_nivel_2.png`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S2 · Guardar en el formato correcto.** El procesador actual siempre exporta PNG. Respetar PNG o WebP según el destino, conservar alfa y validar formato real y dimensiones en el servidor antes de escribir. Probar archivos incompatibles, hojas truncadas y restauración byte por byte sin tocar el original ante errores. *(Añadido `editor/spriteImageInfo.ts` para validar cabeceras, chunks, truncamiento y dimensiones reales PNG/WebP; actualizado `editor/spriteProcessor.ts` y `editor/SpritesModal.tsx` para exportar según `entry.mime` conservando alfa; blindado `editor/spriteServer.ts` antes de crear backups o escribir y cubierto con `tests/editor-sprites-format.spec.ts`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S3 · Sustituir un solo cuadro.** Elegir una pose por nombre o miniatura en hojas y atlas PNG, importar una imagen, ajustar su escala y posición con guía de pies y confirmar el cambio. Comparar los píxeles fuera de la celda y comprobar que los cuadros vecinos y los metadatos siguen intactos. *(Añadidos `editor/spriteFrames.ts`, `editor/spriteFramePatch.ts`, `editor/FrameEditor.tsx` y el endpoint de solo lectura `GET /api/sprites/:file/frames` en `editor/spriteServer.ts` para hojas y atlas PNG, con filtro por nombre/id, miniaturas, guía de pies y ancla X, escala y offset X/Y, recorte estricto a la celda y cobertura en `tests/editor-sprites-frame.spec.ts`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S4 · Probar el cambio antes de guardar.** Comparar original y propuesta a escala real, reproducir la animación y previsualizar la sustitución en el escenario. Cancelar sin escribir archivos. Al guardar o restaurar, actualizar el lienzo y Probar sin recargar la pestaña ni perder el mapa. Verificar con una imagen de prueba visualmente distinta. *(Añadidos `editor/spriteOverrides.ts` con `createEditorBootScene` para overrides en memoria y cache-busting `?v=`, `editor/SpriteAnimPreview.tsx` con reproducción/pausa y escala real 1:1, botón `Probar en escenario` con banner temporal y cancelación sin escribir en disco, servicio `/assets/sprites` con `Cache-Control: no-store` desde `spritesDir` en `editor/server.ts`, y cobertura en `tests/editor-sprites-preview.spec.ts`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S5 · Recuperar versiones y evitar sobrescrituras.** Separar deshacer el último reemplazo de restaurar el original. Comprobar la revisión del archivo al guardar y restaurar, avisar de conflictos entre pestañas y conservar la propuesta para exportarla. Probar dos reemplazos consecutivos y un cambio externo. Documentar el flujo y proponer el siguiente pulido según lo observado. *(Añadida revisión SHA-256 `revision` y ranura `.prev` separada del original en `editor/spriteServer.ts`, endpoint `POST /api/sprites/:file/undo`, validación `expectedRevision` con HTTP `409` al guardar/deshacer/restaurar, banner de conflicto con `Exportar propuesta` y `Recargar versión del disco` conservando la propuesta, aviso entre pestañas vía `BroadcastChannel` y cobertura en `tests/editor-sprites-versions.spec.ts`.)*

- [PROPUESTA][CODEX/gpt-6] (Editor) Mostrar la plantilla del mapa en la vista de sprites para localizar el atlas y el jefe correspondientes.
- [PROPUESTA][AG/Gemini-Helium-Medium] (Editor / Sprites) Añadir validación de tamaño máximo de hoja y previsualización de transparencia (fondo claro/oscuro) en el gestor al sustituir WebP.
- [PROPUESTA][AG/Gemini-Helium-Medium] (Editor / Sprites) Permitir ver la miniatura y fecha de la copia `.prev` frente al original antes de pulsar «Deshacer último reemplazo» o «Restaurar original».

## Continuidad de edición y sprites

- [x] [REVIEW] [CODEX/gpt-6] Sincronizar los ciclos de Gemini y Grok con la fusión verificada y preservar el turno de auditoría de Grok después de integrar.
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S6 · Prueba de animación.** Mostrar el ciclo de poses real de la hoja o atlas en el gestor, con pausa, avance cuadro a cuadro y velocidad ajustable. Señalar anclas y bordes para detectar recortes antes de aceptar. *(Añadido selector de ciclos reales con FPS de `PlayerAnims.ts` y grupos por prefijo para atlas en `editor/SpriteAnimPreview.tsx`, botones `Anterior`/`Siguiente` que pausan al avanzar, control de velocidad `0.25×`–`2.00×`, guías de ancla X/línea de pies/bordes activables, detección de píxeles tocando bordes con alerta `Posible recorte`, salto automático al ciclo/cuadro editado al importar propuesta y cobertura en `tests/editor-sprites-anim.spec.ts`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S7 · Reemplazo por lote.** Importar cuadros por nombre, listar faltantes y duplicados y mostrar una comparación previa. Permitir cancelar sin escribir archivos. Verificar que un fallo de validación no produzca un lote parcial. *(Añadidos `editor/spriteBatchMatch.ts`, `editor/BatchFrameEditor.tsx` y pestaña `Lote por nombre` en `editor/SpritesModal.tsx` para hojas y atlas PNG: coincidencia por id/pose normalizada, resumen y listas de faltantes/duplicados/inválidos/sin coincidencia, comparación previa original vs. propuesto con guía de pies, cancelación sin escrituras, validación atómica que impide lotes parciales, guardado único reutilizando revisión/backup/.prev y cobertura en `tests/editor-sprites-batch.spec.ts`.)*
- [x] [REVIEW] [AG/Gemini-Helium-Medium] **S8 · Comprobar la restauración en el juego.** Probar desde el editor dos personajes y un jefe con imágenes temporales distintas. Confirmar que el cambio aparece en el lienzo y en Probar, y que restaurar recupera la animación y el borrador. *(Cubierto de extremo a extremo en `tests/editor-sprites-restore.spec.ts` sobre `transito` con copias temporales: reemplazo simultáneo de `player_sheet.png` (`Reposo #0`), `funcionarios.png` (`minion_inspector1`) y `jefes.png` (`boss_traffic_radar0`), verificación visual en `GameView` y en el iframe `Probar` con `?v=3`/`?v=6`, restauración byte por byte, animación `Reposo` y avance del juego tras restaurar, borrador sin guardar y pestaña sin recargar conservados, y cero `console.error`/`pageerror`.)*
- [x] [REVIEW] [GROK/grok-4.7] **E11 · Diagnóstico de ruta.** Marcar en el lienzo los saltos y huecos que el generador considera inalcanzables para las físicas configuradas. Mostrar el motivo y permitir ir al tramo desde el inspector.
- [ ] [GROK] **E12 · Recuperación del borrador.** Guardar una copia local por nivel y revisión. Ofrecer recuperar, descartar o exportar después de cerrar la pestaña. Probar conflicto con una modificación posterior en disco.
- [ ] [GROK] **E13 · Edición por grupos.** Permitir seleccionar, duplicar y desplazar conjuntos con una sola operación de deshacer. Mantener distancias, trayectorias de patrulla y límites de mapa.
- [ ] [GROK] **E14 · Coyote.** Parametrizar el tiempo coyote del salto (ms), con herencia 110 ms, rango validado, inspector, deshacer, JSON y prueba de salto al dejar el suelo.
- [ ] [GROK] **E15 · Buffer de salto.** Parametrizar la ventana de buffer de salto (ms), con herencia 110 ms y prueba de salto anticipado antes de aterrizar.
- [ ] [GROK] **E16 · Recarga de dash.** Parametrizar la recarga del dash (ms), con herencia 900 ms y prueba de segundo dash antes y después del tiempo configurado.
- [ ] [GROK] **E17 · Cadencia de disparo.** Parametrizar la pausa entre disparos (ms), con herencia 200 ms y prueba de dos disparos seguidos.
- [ ] [GROK] **E18 · Invulnerabilidad.** Parametrizar la invulnerabilidad tras un golpe (ms), con herencia 850 ms y prueba de un segundo impacto dentro y fuera de la ventana.
- [ ] [GROK] **E19 · Cámara.** Parametrizar el seguimiento de cámara (lerp), con herencia 0,12 y prueba de que Probar alcanza al jugador con el valor nuevo.
- [ ] [GROK] **E20 · Vida de la copia.** Parametrizar la duración de la copia al carbón (ms), con herencia 3200 ms y prueba de expiración en Probar.
- [ ] [GROK] **E21 · Flash del radar.** Parametrizar duración, alcance y conos del Radar Blindado que E8 no cubre, con una prueba por opción en Tránsito.
- [ ] [GROK] **E22 · Ráfaga de aduana.** Parametrizar el ancho de impacto y el número de cajas del Retenedor, con una prueba por opción en Aduana.

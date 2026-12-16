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
- [x] [REVIEW] Añadir impulsores speedrun **"Trámite Express"** (`BoostPad`) en Nivel 1 que lancen al jugador hacia la ruta alta de tokens QR con VFX y SFX
- [ ] [AG] Corregir solapamientos visuales del Menú/HUD, dar vida al fondo de oficina (relojes y luces) y añadir telegrafiado + aura de Fase 2 al **Monstruo de Impuestos**
- [ ] [OC] Añadir segundo tramo de riesgo/recompensa en Nivel 1: **Ventanilla de Turno Extra** (botón/palanca o token dorado de `-1.5s` protegido en plataforma elevada) y recolocar espinas `MULTAS` sobre suelo firme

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
- [ ] [OC] Implementar **Nivel 3: Tránsito y Licencias** con mecánica de semáforos (luz roja castiga movimiento) y Boss **Radar Blindado**
- [ ] [OC] Implementar **Nivel 4: Aduana e Importaciones** con cintas transportadoras y Boss **Retenedor de Carga**
- [ ] [AG] Implementar **Nivel 5: Caja de Salud / Seguro** con reloj de "Ficha Agotada" y Boss **La Receta Ilegible**

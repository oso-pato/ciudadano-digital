# Arquitectura Técnica — Ciudadano Digital

## Stack
- **Vite 6** + **TypeScript 5 (strict)** + **Phaser 3 (Arcade Physics)**
- **Texturas 100% procedurales** generadas al inicio en `TextureFactory.ts` (sin dependencias de sprites externos para evitar rutas rotas o assets faltantes durante el desarrollo autónomo).
- **Verificación E2E:** Playwright con Chromium headless + estado expuesto en `window.__GAME_DEBUG__`.

## Estructura de Carpetas
```text
src/
├── main.ts                       # Punto de entrada y configuración Phaser (960x540, Arcade)
├── types/
│   └── game.ts                   # Contratos compartidos (LevelDefinition, GameDebugState, etc.)
├── assets/
│   └── TextureFactory.ts         # Generación procedural de texturas (jugador, esbirros, bosses, tiles)
├── data/
│   └── levels.ts                 # Definición declarativa de niveles (Impuestos, Derechos Reales, ...)
├── entities/
│   ├── Player.ts                 # CiudadanoDigital: movimiento, coyote time, dash, disparo, congelamiento
│   ├── Minion.ts                 # Esbirros burocráticos (patrulla, aggro, proyectiles)
│   └── bosses/
│       ├── BaseBoss.ts           # Clase base de jefes (HP, flash de daño, derrota)
│       ├── TaxMonsterBoss.ts     # Boss 1: Monstruo de Impuestos (deudas, citación, congelamiento)
│       └── RegistrySealBoss.ts   # Boss 2: Guardián de Derechos Reales (sello-tentáculo articulado)
├── scenes/
│   ├── BootScene.ts              # Genera texturas y arranca MenuScene
│   ├── MenuScene.ts              # Selección de nivel, mejores tiempos y controles
│   ├── LevelScene.ts             # Motor data-driven de niveles, colisiones, arena de boss y speedrun
│   └── HudScene.ts               # HUD en paralelo (HP, dash, cronómetro, barra de boss, victoria/derrota)
└── utils/
    └── storage.ts                # Lectura/escritura segura de récords speedrun en localStorage
tests/
└── smoke.spec.ts                 # Pruebas automáticas Playwright (cero errores JS, movimiento, niveles)
```

## Contratos Clave para Escalar Niveles
1. **Para agregar un nuevo nivel:**
   - Añadir su `LevelId` en `src/types/game.ts`.
   - Definir plataformas, zonas lentas, trampas, esbirros y configuración de boss en `src/data/levels.ts`.
   - Si tiene un boss nuevo, crear una clase que herede de `BaseBoss` en `src/entities/bosses/` y registrarla en la fábrica de bosses de `LevelScene.ts`.
2. **Estado de depuración (`window.__GAME_DEBUG__`):**
   - Cada escena actualiza `window.__GAME_DEBUG__` en cada frame/cambio importante (`scene`, `levelId`, `playerHp`, `playerX`, `playerY`, `bossActive`, `bossHp`, `elapsedMs`, `status`).
   - Los tests en Playwright **deben validar comportamiento real** leyendo este estado y verificando que el canvas renderiza.
3. **Eventos entre `LevelScene` y `HudScene`:**
   - `LevelScene` emite `hud:update` y `hud:result` sobre `this.game.events` para mantener desacoplada la lógica de juego de la interfaz.

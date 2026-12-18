# Guía de Sprites Animados Externos (Nano Banana)

Especificación para integrar sprites animados generados con **Nano Banana** dentro de `public/assets/sprites/` con *fallback* automático a las texturas procedurales de `src/assets/TextureFactory.ts` y `src/assets/WorldTextures.ts`.

## Reglas Generales de Exportación
- **Formato:** PNG con fondo **100% transparente** (sin sombras difusas cortadas ni fondo ajedrezado).
- **Layout:** *Spritesheet* horizontal en una sola fila (`width = frameWidth * frameCount`, `height = frameHeight`), todos los frames alineados al mismo eje base (pies/ruedas apoyados en la parte inferior del frame).
- **Estilo:** Pixel art / arcade 16-bit limpio, contorno oscuro (`#0d1117`), paleta de alto contraste para verse nítido en pantallas de celular.
- **Orientación:**
  - Personajes y enemigos de niveles laterales (Niveles 1–4): mirando hacia la **derecha (`→`)** (Phaser voltea con `flipX` automáticamente).
  - Vehículos y obstáculos del Nivel 5 (Tránsito Vertical): vista cenital / ¾ mirando hacia **arriba (`↑`)**.

## Tabla de Sprites Recomendados

| Archivo en `public/assets/sprites/` | Uso | Tamaño por frame | Frames | Animación |
|---|---|---:|---:|---|
| `player_sheet.png` | Ciudadano Digital (1–4) y conductor (5) | `56x52` | Ver hoja vigente | Animaciones en `PlayerAnims.ts`. El parabrisas usa cabeza y hombros del cuadro 0. |
| `minibus_player.png` | Minibús Ciudadano Digital (Nivel 5, conductor con visor visible) | `58x86` o `48x72` | `4` | `0-1`: marcha, `2`: turbo/bocina, `3`: derrape/daño |
| `cop_corrupt.png` | Agente de Tránsito Corrupto / Retén (Nivel 5) | `48x48` | `4` | `0-1`: señal de alto/coima, `2-3`: alerta con silbato |
| `minibus_pothole` *(procedural o PNG)* | Mala carretera / Bache / Calamina (Nivel 5) | `64x48` | `1` | Asfalto roto / socavón de carril |
| `minibus_beer_pacena` / `minibus_beer_huari` *(procedural o PNG)* | Cervezas Paceña (rojo/oro) y Huari (verde/oro) con espuma | `36x40` | `1` | Obstáculo de patinaje en calzada |
| `trap_spikes.png` | Trampa de Multas / Pinchos | `64x32` | `2` | `0-1`: brillo metálico/advertencia |
| `trap_ink_puddle.png` | Charco de Tinta / Sello Rechazo | `96x24` | `3` | `0-2`: burbujeo lento |
| `trap_stamp_press.png` | Cabezal Prensa "Sello Denegado" | `96x48` | `3` | `0`: reposo, `1`: telegrafiado rojo, `2`: impacto |
| `trap_traffic_light.png` | Semáforo (Niveles 3 y 5) | `32x64` | `3` | `0`: verde, `1`: amarillo, `2`: rojo |
| `minion_inspector.png` | Inspector Maltratador | `48x48` | `4` | `0-2`: patrulla, `3`: ataque |
| `minion_tramoyista.png` | Tramoyista con Escudo | `48x48` | `4` | `0-1`: avance con escudo, `2-3`: vulnerable |
| `boss_tax_monster.png` | Monstruo de Impuestos (Boss 1) | `96x96` | `4` | `0-1`: idle, `2`: ataque, `3`: Fase 2 furia |
| `boss_registry_seal.png` | Sello-Tentáculo (Boss 2) | `96x96` | `4` | `0-1`: idle, `2`: golpe sello, `3`: escudo Fase 2 |

## Texturas activas del Nivel 5

La tabla anterior describe objetivos para PNG externos. Actualmente el nivel usa texturas procedurales de `MinibusTextures.ts` y `MinibusPixelArt.ts`. El conductor usa el cuadro 0 de la hoja cargada por BootScene y tiene un dibujo alternativo si falta.

| Texturas | Tamaño | Uso |
|---|---|---|
| `minibus`, `minibus_roll`, `minibus_turbo`, `minibus_hit`, `minibus_skid` | 64×96 | Dos cuadros de marcha y tres reacciones. El daño tiene prioridad sobre el derrape y el derrape sobre el turbo. |
| `cop_corrupt`, `cop_offer` | 64×64 | Agente en reposo y ofreciendo el billete |
| `minibus_barrier` | 112×46 | Barrera de retén simple |
| `pothole`, `oil` | 102×50 | Bache y aceite |
| `calamina`, `asphalt` | 128×64 | Baldosas repetidas hasta completar la longitud del tramo de calamina o asfalto roto |
| `PACEÑA`, `HUARI` | 40×66 | Botellas con espuma |
| `taxi` | 54×80 | Taxi amarillo con franja a cuadros |
| `trufi_21`, `trufi_42` | 64×96 | Minibuses rojo y verde con el número de línea en el techo |
| `trufi_indicator` | 40×28 | Doble flecha ámbar orientada al carril de destino |
| `walker_0_0` a `walker_1_1` | 36×48 | Dos peatones, cada uno con dos cuadros de marcha y giro hacia la acera |
| `pedestrian_red` | 30×50 | Semáforo peatonal en rojo |
| `driver_guard`, `driver_punch`, `driver_hurt` | 56×52 | Chofer de la línea 21 en guardia, ataque y reacción |
| `player_sheet` | 56×52 por cuadro | Ciudadano en la parada. Usa los cuadros 0–3, 20–23, 28 y 31 y recurre a `player` si falta la hoja |

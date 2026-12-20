# El despertar del Funcionario Gárgola

[Ver la entrada con sonido](./funcionario-gargola.webm) · Captura de una partida en Chromium a 960 × 540.

El encuentro se activa al cruzar la última fosa de **El Laberinto Fiscal** y alcanzar la coordenada horizontal 1960. La presentación dura 4,42 segundos. El cronómetro, las colisiones y los ataques quedan en pausa hasta que la cámara vuelve a mostrar las plataformas. La reja y la música permanecen durante la pelea. En la segunda fase el jefe vuelve a rugir sin interrumpir la partida.

## Recursos

| Recurso | Contenido |
| --- | --- |
| [Gárgola](../../public/assets/sprites/gargola.webp) | Nueve celdas de 384 × 384 en tres filas. En combate se usan las poses 0, 4, 6 y 8 a 128 × 128. |
| [Prisión](../../public/assets/sprites/prision.webp) | Fondo a 960 × 540. El arco queda libre para animar la reja en Phaser. |
| [Ciudadano](../../public/assets/sprites/ciudadano-prision.webp) | Seis celdas de 176 × 176 tomadas de la hoja local `animaciones_ciudadano_digital.webp`. Incluyen el gesto de protegerse con la carpeta. |

Los tiempos están en [levels.ts](../../src/data/levels.ts), dentro de `impuestos.boss.roar.intro`. [GargoyleArena](../../src/entities/bosses/GargoyleArena.ts) compone los planos y [PrisonFX](../../src/entities/bosses/PrisonFX.ts) dibuja reja, papeles y chispas. La partitura de [GargoyleScore](../../src/audio/GargoyleScore.ts) y el sonido de [BossRoarFX](../../src/audio/BossRoarFX.ts) usan Web Audio.

## Indicaciones de arte

Se usó la herramienta integrada de generación de imágenes de Codex para la plancha de la gárgola con canal alfa y para el fondo. Las celdas se alinearon por los pies y se empaquetaron como WebP. Estas fueron las indicaciones originales.

### Gárgola

```text
Use case: stylized-concept. Production 2D arcade game SPRITE SHEET on a truly transparent background, square image, precise invisible 3 by 3 grid, exactly NINE separate full-body animation cels of the SAME original monster. One centered per equal square cell, generous clear gutters, no overlap, complete silhouettes including wings and feet. No lines between cells, no ground, no shadow, no effects, no words, no labels.
Heroic detailed hand-pixeled 1990s arcade fighting game sprite art, expressive strong silhouettes, sharp dark outline, chunky clusters of color, cool icy rim lights, high contrast. The monster is a terrifying bureaucrat stone gargoyle with the massive arms and hunched muscular posture of a gorilla, two short curved ivory horns on its head, small bat wings growing out of its back, fierce lion-like fanged muzzle, blazing amber eyes under brows. Slate blue stone skin, torn midnight blue formal suit jacket with prominent white collar, vivid long red necktie, gold lapel badge, ripped pants, huge bare clawed feet. Compact chunky proportions, big head and hands. Consistent design in all frames. All nine poses are angled to the LEFT in a three-quarter side view for a side scrolling platform game. Feet planted in the same position at bottom of each cell. Same zoom and size.
Animation order left-to-right, top-to-bottom:
Row 1: (1) Dormant stone statue crouched deep, head hanging down, eyes shut, wings folded. (2) raises only head, glowing eyes open and stare LEFT. (3) knuckles planted like a gorilla and lifting shoulders, teeth bared, looking left.
Row 2: (4) straightens up inhaling with chest expanded, arms pulled back. (5) at full height, head tilted back, jaws opening, wings raised. (6) suddenly thrusts head forward to left as it begins to roar, jaws wide with fangs.
Row 3: (7) maximum mighty animal ROAR toward left, big open red mouth with fangs and tongue, arms extended, wings flared high. (8) sustained roar with head tilted lower left and fists hitting ground, weight forward. (9) settles down into hunched boxer fighting stance, fists clenched, mouth closed.
Transparent outside character in each frame. Do not crop.
```

### Prisión

```text
Use case: stylized-concept. Make a premium hand-pixelled 16-bit arcade 2D fighting game STAGE BACKGROUND. Landscape 16:9. A dark intimidating mountain prison inside an Andean Ministry of Taxes, at blue twilight, original fighting arena. Gorgeous richly detailed 1990s pixel art, chunky pixel clusters, hard pixel edges and atmospheric depth. Straight-on side-scrolling elevation. Strictly EMPTY of characters. Composition is very important: symmetrical dungeon framing a single dominant OPEN tall round stone arch exactly in the middle, spanning x=32% to x=68% of the image, top at 12% and base at y=71%. Through that wide OPEN portal see luminous ice blue mist and a distant steep Andean mountain city at night with tiny gold windows, high snowy jagged mountains, crescent moon, cloud ribbons. Leave this central stone arch COMPLETELY OPEN without bars or doors, an animated iron gate will later be placed here by the game. On the left and right sides are massive old carved stone columns, Andean stepped geometric borders, cell doors with dark iron bars and cold teal rim light, hanging heavy iron chains, two glowing orange cage lanterns up high on the columns and muted deep red torn banners with a small gold scales of justice symbol. Carefully designed value grouping, big readable shapes. Back wall meets floor at 71% of height. Broad flat unoccupied wet flagstone floor for fighters in the lower 29% with horizontal lines, broken warm torch reflections and moonlight pools, strong dark corners. Moody, dramatic, rich midnight blue and cool petrol tones, strongest light through central arch, subtle warm lights at sides. No characters, no text, no writing, no logos, no HUD, no foreground obstacles, no furniture, no steps, no borders, no black letterbox. Full bleed.
```

# El Funcionario Gárgola — Escenario Tiled y Entrada en Vivo (Nivel 1)

El encuentro contra el **Funcionario Gárgola** se activa en tiempo real al cruzar `triggerX = 1960` en **El Laberinto Fiscal**, sin cinemáticas con bandas negras, sin ocultar el HUD, sin pausar el cronómetro ni las físicas, y sin fondos estáticos generados con IA.

Todo el despacho final (`x = 1884 .. 2800`) se construye con *assets tiled* modulares (`TileSprite`s generados en [TaxArenaTiles.ts](../../src/assets/TaxArenaTiles.ts) y ensamblados en [TaxArenaBuilder.ts](../../src/entities/bosses/TaxArenaBuilder.ts)): muros de mampostería institucional, zócalo con moldura de bronce, pilares acanalados, archiveros metálicos, estantes repletos de carpetas tributarias, lámparas colgantes, placas ministeriales y una reja de seguridad de hierro.

[Ver el rugido en el juego (WebM sin audio)](./rugido-fiscal.webm)

El aliento tarda hasta 300 ms en cruzar la sala. Al alcanzar al Ciudadano lo inclina y lo empuja sin quitarle vida. Puedes correr contra la corriente, saltar por encima o atravesarla con el dash. El segundo rugido empuja con más fuerza. Cada rugido desprende una sección de yeso. Los escombros y las carpetas son decorativos.

## Secuencia en vivo y combate

1. **Estante superior (`perch`):** El jefe aguarda agazapado sobre el estante alto de la derecha (`x = 2666`), despliega las alas (`#01`) y salta hacia la arena (`#02`) mientras el tope de piedra (`boss_shelf.webp`) permanece sobre el estante.
2. **Descenso y aterrizaje (`descent` → `land`):** Planea y cae en picada (`#03`–`#05`), impacta contra el piso (`#06`–`#09`) dejando grietas (`fx_floor_crack`), polvo y sacudiendo verticalmente los estantes.
3. **Inhalación y superrugido (`inhale` → `roar`):** Inhala e infla el pecho soltando vapor (`#10`–`#12`) y lanza un rugido (`#13`–`#17`) que **sacude físicamente todo el escenario final** (muros, pilares, estantes, archiveros, placas, lámparas en péndulo y carpetas volando por toda la sala) acompañado de síntesis Web Audio ([BossRoarFX.ts](../../src/audio/BossRoarFX.ts)).
4. **Recuperación y combate (`recover` → combate):** Jadea (`#18`), acomoda sus lentes (`#21`) y entra en combate combinando vuelo con aleteo (`#24`–`#25`), preparación con carpeta roja (`#26`), lanzamiento de deudas/citación (`#27`), congelamiento de cuenta con cristal cian (`#28`) y retroceso por daño (`#29`). Al bajar al 50% de HP (Fase 2), aterriza de nuevo y repite un rugido furioso que vuelve a estremecer toda la sala.

## Recursos

| Recurso | Contenido |
| --- | --- |
| [gargola.webp](../../public/assets/sprites/gargola.webp) | Hoja `6 × 5` (30 celdas de `240 × 208`, RGBA transparente): 24 cuadros de bajada del estante, aterrizaje, rugido y recuperación + 6 cuadros adicionales de vuelo, ataques fiscales y daño. |
| [boss_shelf.webp](../../public/assets/sprites/boss_shelf.webp) | Cornisa superior del estante (`240 × 208`, RGBA) alineada al píxel con los cuadros `#00`–`#02` para que permanezca fija sobre el estante tiled cuando el jefe salta. |
| [TaxArenaTiles.ts](../../src/assets/TaxArenaTiles.ts) | Texturas procedurales repetibles (`tile_tax_wall`, `tile_tax_wainscot`, `tile_tax_girder`, `tile_tax_pillar`, `tile_tax_shelf`, `tile_tax_cabinet`, `tile_iron_gate`, `tax_hanging_lamp`, `fx_floor_crack`). |

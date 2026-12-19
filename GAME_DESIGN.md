# Ciudadano Digital vs. La Burocracia — Game Design Document (GDD)

## Dirección actual · Primera etapa

La primera etapa fija la identidad visual, el movimiento y las reglas que compartirán los capítulos. La segunda desarrollará los recorridos completos. La prioridad es una aventura de plataformas para jóvenes y adultos, con controles directos y espacio para descubrir soluciones. El cronómetro premia el dominio de una ruta y permite explorar sin límite de tiempo.

- **Mundo.** La Paz pintada a mano, luz cálida y profundidad atmosférica. El papel queda en movimiento entre los planos. Las plataformas tienen bordes claros y los elementos interactivos conservan siluetas y colores legibles.
- **Movimiento.** Respuesta inmediata al salto y al dash. La anticipación de una animación nunca retrasa el control. El ascenso, la suspensión, la caída, el aterrizaje y la embestida tienen poses propias.
- **Copia al carbón.** Un dash deja una única copia fija durante 3,2 segundos. Otro dash la reemplaza. El primer ejemplo opcional está al inicio de Impuestos. Haz dash desde el sello I, salta al terminar el impulso y avanza en el aire para caer en II. Si ambos sellos coinciden, se legaliza la copia y se descuenta un segundo una sola vez. El tiempo acumulado tiene un mínimo de cero.
- **Jefes.** La copia intercepta un ataque y se consume. Devuelve facturas, citaciones y congelamiento al Monstruo, conos al Radar y cajas al Retenedor. El golpe del Sello contra la copia daña al jefe o al Folio Verde si lo protege. El tentáculo sigue su trayectoria. El jugador debe esquivarlo. Los rayos, barridos del Radar y aplastamientos de Aduana siguen siendo peligros directos.
- **Segunda etapa.** El laberinto fiscal usará papeles, sellos y jerga contradictoria como pistas espaciales. Un ejemplo pendiente es una ventanilla que exige a la vez original y copia en dos salas. Dibujar primero ambas salas al alcance de la vista para enseñar la regla y después separar rutas. Conservar una solución rápida para quien ya la descubrió.

## 1. Concepto Central
Juego **2D Side-Scrolling Action-Platformer estilo Speedrun** donde el **Ciudadano Digital** atraviesa distintas instituciones del Estado superando obstáculos burocráticos, venciendo esbirros de funcionarios maltratadores y derrotando al Boss final de cada ministerio para conseguir sus documentos al día en el menor tiempo posible.

- **Referentes de ritmo:** Mega Man X / Celeste-lite (movilidad rápida, dash, reinicio instantáneo con `R`) + Boss Rush temático.
- **Tono:** Sátira burocrática ágil, visual limpio con contraste alto (cyber-cívico vs. gris oficina/tinta roja).

---

## 2. Controles y Mecánicas del Jugador
- **Moverse:** `A` / `D` o `Flechas Izquierda / Derecha`
- **Saltar:** `W` / `Flecha Arriba` / `Espacio` (con *coyote time* corto para sensación speedrun)
- **Dash (Trámite Express):** `Shift` o `K` — impulso rápido horizontal con breve invulnerabilidad parcial para cruzar zonas de peligro o esquivar ataques de boss.
- **Disparo (Firma Digital):** `J` o `F` — proyectil rápido que daña esbirros y bosses.
- **Reinicio rápido:** `R` — reinicia el nivel al instante (0 pantallas de carga) para optimizar tiempos de speedrun.

---

## 3. Estructura de Cada Nivel (Loop de Nivel)
Cada nivel sigue una progresión clara pensada para speedrun:
1. **Tramo de Pruebas (Speedrun + Obstáculos del escenario):** Plataformas, peligros ambientales propios de la institución y mini-peleas contra esbirros.
2. **Arena del Boss (Cierre de puerta):** Al llegar al final del pasillo burocrático, la cámara se bloquea y aparece el Jefe del nivel con su barra de vida y patrones únicos.
3. **Victoria / Sello Aprobado:** Al derrotar al boss se detiene el cronómetro, se guarda el mejor tiempo en `localStorage` y se evalúa medalla (Oro / Plata / Bronce).

---

## 4. Niveles Diseñados (Base + Expansión)

### Nivel 1: Ministerio de Impuestos — *"El Laberinto Fiscal"*
- **Dificultades del escenario:**
  - **Zonas de Fila Lenta:** Suelos amarillos/grises que reducen la velocidad de movimiento un 45% si no saltas o haces dash por encima.
  - **Multas en el Suelo:** Pinchos/trampas fiscales que dañan al contacto y empujan atrás.
  - **Plataformas de Plazo por Vencer:** Plataformas elevadas que exigen saltos precisos para acortar camino (rutas de speedrun).
- **Esbirros:**
  - **Inspector Maltratador:** Patrulla con carpeta roja, persigue al jugador y lanza sellos de `RECHAZADO`.
- **Boss Final — El Monstruo de Impuestos:**
  - *Mecánica principal: Lluvia y presión constante de proyectiles.*
  - **Ataque 1 — Deudas Infinitas:** Ráfaga de facturas que avanzan en arco/rebote por la arena.
  - **Ataque 2 — Citación Judicial:** Proyectil rápido dirigido directamente a la posición del jugador (telegrafiado antes de disparar).
  - **Ataque 3 — Congelamiento de Cuentas:** Rayo/proyectil azul que congela temporalmente el movimiento del jugador (~1.2s) si impacta, obligando a saltar o usar Dash.

### Nivel 2: Derechos Reales — *"La Torre del Folio"*
- **Dificultades del escenario:**
  - **Tramos verticales y plataformas de archivo:** Saltos entre estanterías de expedientes sobre zonas de tinta/rechazo.
  - **Zonas de Tinta Pegajosa / Sello Caído:** Áreas que frenan al jugador y castigan caídas.
- **Esbirros:**
  - **Archivador Hostil:** Lanza pilas de papeles a media distancia y protege pasillos estrechos.
- **Boss Final — El Guardián de Derechos Reales (Sello-Tentáculo):**
  - *Mecánica principal: Control de espacio con extremidad articulada (muy distinta al Boss 1).*
  - **Ataque 1 — Golpe de Sello-Tentáculo:** Extiende un tentáculo segmentado rematado en un sello gigante hacia la columna donde está el jugador, telegrafía en rojo y aplasta verticalmente dejando un charco temporal de tinta lenta.
  - **Ataque 2 — Barrido de Escritura:** El tentáculo barre horizontalmente a ras del suelo obligando al jugador a saltar en el momento justo.
  - **Ataque 3 — Requisito Faltante (Escudo / Fase 2 - Backlog):** Invoca un "Folio Verde" en la arena que debe ser destruido para romper su escudo temporal.

---

## 5. Casos de Uso Futuros (Para Expansión del Loop Autónomo)

| Nivel | Institución | Mecánica de Escenario | Esbirro Nuevo | Boss y Mecánica Única |
|---|---|---|---|---|
| **3** | **Tránsito y Licencias** | Semáforos dinámicos (Luz Roja = moverse genera daño/multa) | Agente de Boleta (lento pero con cono reflector) | **El Radar Blindado:** embiste de lado a lado y coloca cámaras láser |
| **4** | **Aduana e Importaciones** | Cintas transportadoras + cajas que caen del techo | Inspector de Escáner (revela o bloquea rutas) | **El Retenedor de Carga:** suelta jaulas que encierran si no rompes el candado |
| **5** | **Caja de Salud / Seguro** | Reloj de "Ficha Agotada" (la arena drena tiempo si no recoges turnos) | Recepcionista de Ficha Única | **La Receta Ilegible:** teletransporte entre camillas y ondas en espiral |
| **6** | **Archivo Central Supremo** | Mezcla de filas lentas, semáforos y prensas | Guardias Élite | **La Burocracia Suprema:** cambia de fase imitando a los bosses anteriores |

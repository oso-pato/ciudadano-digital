# Ciudadano Digital

El juego y el editor de escenarios viven en este repositorio. Los archivos de mapa están en [src/data/levelDefs/maps](src/data/levelDefs/maps). Se usan directamente en el juego y se incluyen al compilar. No hace falta una base de datos.

## Empezar

Usa Node.js 22 LTS o una versión compatible con importaciones JSON mediante `with` (probado también con 20.18). Desde la raíz del proyecto ejecuta una vez `npm ci` y vuelve a hacerlo cuando cambie el archivo de dependencias.

| Comando | Resultado |
| --- | --- |
| `npm run editor` | Abre el [editor local](http://127.0.0.1:5174/editor.html) |
| `npm run dev` | Inicia el juego en el [puerto 5173](http://127.0.0.1:5173/) por defecto |
| `npm run build` | Genera el juego en `dist/` sin la interfaz del editor ni el servicio de escritura |

El editor funciona por separado. Puedes abrir el juego al mismo tiempo desde otra terminal. En un servidor sin entorno gráfico, inicia el editor con `npx vite --config editor/vite.config.ts` y, desde tu PC, usa `ssh -L 5174:127.0.0.1:5174 usuario@servidor`. Abre la misma URL local del editor. Los mapas se guardan en el equipo que ejecuta Vite.

## Editar un mapa

1. Elige un nivel del 1 al 4. El editor abre La Torre del Folio al inicio. El nivel 5 usa un sistema de carriles propio.
2. Arrastra un objeto al lienzo o pulsa su ficha y luego el lugar donde quieres colocarlo. Mueve al jugador para cambiar el inicio.
3. Selecciona un objeto para editar sus propiedades, incluidas las opcionales ausentes (color, etiquetas, desplazamientos, dimensiones y temporizadores). Un valor heredado muestra el predeterminado del juego; **Heredar** lo restaura. Confirma los campos con Enter o al salir del campo. Arrastra la esquina de una plataforma o un peligro para ajustar su tamaño. Los dos puntos verdes de un funcionario delimitan su patrulla. En **Actores y física** configura por nivel la gravedad (px/s²), la velocidad, el salto y el dash (px/s), la duración del dash (ms), la vida, la patrulla (px/s) y la cadencia de ataque (ms). En **Jefes y reglas** edita la arena, la activación, la vida, la fase 2, el daño, los tiempos de aviso, las bonificaciones, la copia al carbón y las medallas. Las fichas QR y doradas sin premio propio heredan esas bonificaciones; el inspector muestra el valor heredado. En **Presentación** elige recursos por clave, cuadros, escala, ancla, capas, tintes, opacidad y paralaje. Los recursos de Gemini se usan si están cargados; si faltan, el juego recurre al respaldo procedural. En **Preferencias** ajusta la cuadrícula, el zoom, el imán y los atajos; esos valores viven en el navegador y no cambian el JSON del nivel. La vista Juego y Probar muestran el resultado. El esquema exige que la activación y el jefe queden dentro de la arena, que la fase 2 empiece por debajo de la vida máxima y que las medallas cumplan oro < plata < bronce. Los mapas antiguos heredan los valores actuales del juego.
4. Usa **Probar** para jugar el borrador con Phaser. La vista **Juego** muestra el mundo de Phaser detenido en su estado inicial, con el fondo por pantallas. Desactívala para trabajar con símbolos. La prueba usa las físicas, los efectos y el fondo del juego. Regresa con Esc.
5. Pulsa **Guardar** para escribir el JSON del nivel en disco. El borrador y el historial de deshacer viven en la pestaña hasta que cambias de mapa o la cierras. Si otro proceso modificó el archivo, exporta tu borrador con la flecha hacia abajo antes de recargar y comparar. La flecha hacia arriba importa un JSON como borrador.
6. Usa **Nuevo**, **Duplicar** o **Nombrar** para crear copias independientes. El identificador va en minúsculas, números o `_`. La copia conserva la plantilla de jefe del original. Tras `npm run build`, el menú del juego muestra esas copias y se pueden jugar sin alterar los cuatro mapas originales.

| Control | Acción |
| --- | --- |
| Alt + arrastrar, botón central o herramienta de mano | Desplazar la vista |
| Rueda, Mayús + rueda | Ampliar o desplazar horizontalmente |
| Clic en el minimapa | Ir a esa parte del nivel |
| Imán, M | Ajustar a la cuadrícula (16 px por defecto) |
| G | Mostrar u ocultar la cuadrícula |
| Flechas, Mayús + flechas | Mover 1 o 16 px |
| Ctrl/Cmd + D, Supr | Duplicar o eliminar |
| Ctrl/Cmd + Z, Ctrl/Cmd + Mayús + Z | Deshacer o rehacer |
| Ctrl/Cmd + S | Guardar |
| F5, Esc | Probar o salir de la prueba |
| +, −, 0 | Acercar, alejar o ver el mapa completo |

**Nuevo** pide identificador, nombre y plantilla de jefe, y copia el mapa original de esa plantilla a `src/data/levelDefs/maps/custom/<id>.json`. **Duplicar** copia el archivo abierto. **Nombrar** cambia solo el título visible. El catálogo vive en `src/data/levelDefs/maps/catalog.json`. Los identificadores de los niveles 1–4 y `minibus` están reservados. Un identificador repetido se rechaza. Se admiten hasta 4 copias. **Guardar** escribe solo el mapa abierto. `npm run build` incluye el catálogo y las copias en `dist/level-maps/`; el menú las lista después del minibús. Los JSON de `impuestos`, `derechos_reales`, `transito` y `aduana` no se modifican al crear una copia.

Los mapas miden 540 px de alto. El ancho vive en `worldWidth` (px): si falta, se usan 2800 px. El rango admitido es 1920–8400 px. Al cambiar el ancho, la arena, el disparador, el jefe y los elementos del combate se desplazan juntos para quedar al final. **Extender nivel** inserta una longitud en píxeles antes de la arena, conserva el inicio y el recorrido previo, desplaza el tramo final con sus objetos y deja editable el espacio añadido. La vista previa muestra la inserción antes de confirmar. **Generar recorrido** crea un borrador desde la plantilla del nivel con longitud en px, dificultad 1–3 y semilla reproducible. Combina plataformas, fichas, patrullas y peligros del escenario, comprueba una ruta viable con el salto, la velocidad, el dash y la gravedad del mapa y deja libres la salida y el acceso al jefe. **Generar tramo**, dentro de «Extender nivel», rellena solo el hueco insertado, enlaza el recorrido previo con la arena y permite regenerar, probar, aceptar o cancelar. Cancelar conserva el borrador; aceptar se deshace en un paso y el disco solo cambia al guardar. El área del jefe se dibuja con la arena resuelta del mapa. Los fondos siguen en TypeScript. La validación de datos no comprueba que todos los saltos sean posibles. Prueba el recorrido antes de compartirlo.

## Llevar los mapas a otro equipo

**Guardar** escribe localmente. Git solo transfiere los commits publicados. Revisa los cambios y, en el equipo donde editaste, ejecuta por ejemplo para el nivel 2 en main

```sh
git diff -- src/data/levelDefs/maps/derechos_reales.json
git add src/data/levelDefs/maps/derechos_reales.json
git commit -m "Ajustar recorrido de Derechos Reales"
git push origin main
```

En un equipo nuevo clona el repositorio una vez. En una copia existente guarda los cambios pendientes y ejecuta `git pull --ff-only` en la misma rama. Instala las dependencias con `npm ci`. Abre el editor o recompila con `npm run build` si vas a servir el juego estático. Los récords y preferencias de cada navegador se mantienen en ese navegador.

Para verificar cambios de código, instala Chromium con `npx playwright install chromium` y ejecuta `npm run verify`. Las pruebas del editor trabajan con copias temporales de los mapas.

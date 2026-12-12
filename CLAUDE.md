# Vigilia (título provisorio)

Juego 2D procedural, con vista desde arriba, para navegador (PWA) y después para Steam (escritorio).
Documento de diseño completo: `docs/diseno.md` (leelo cuando una tarea toque el diseño).

Hablame en español rioplatense.

## El juego en pocas líneas

Un vigilante anónimo elimina a políticos y empresarios corruptos, todos inventados, en una ciudad
rioplatense inventada de los años sesenta y setenta. En este mundo sólo existe lo que se mira.

- Regla central: lo que no se mira se bifurca, y mirarlo lo colapsa.
- La mirada es un cono de luz (linterna o faroles del auto). Lo que queda fuera del cono deriva.
- Si el objetivo sale del cono, se bifurca: la pantalla se parte en dos ramas (nunca más de dos).
  Un mismo input mueve al vigilante en las dos.
- Una muerte sólo cuenta si es verdad en todas las ramas.
- La culpa también se bifurca: en una rama el objetivo es culpable y en la otra no.
  Las fotos del día marcan cuál rama es la real.
- Si nadie ve al vigilante, él también deriva. Si lo ven, queda fijo pero expuesto.
- Cada caso tiene tres tiempos: un día de reconocimiento (rutina del objetivo, tres fotos, pruebas),
  dos o tres noches de ensayo (cada una con un género musical y una regla onírica) y el golpe,
  que va a tempo y se puede abandonar. A la mañana siguiente, el diario revela la verdad.
- Las ramas sólo existen de noche. De las noches el jugador se lleva al golpe dos cosas: qué cree
  del objetivo (según la rama que colapsó) y dónde y cuándo actuar. De día hay una sola verdad.
- Las pruebas se consiguen con minijuegos cortos (10 a 30 s), como las tareas de Among Us:
  cuarto oscuro, línea cruzada, caja fuerte, sobre al vapor, carta rota, libro contable, cerradura.
  Hacerlos bien da pruebas claras; hacerlos mal, pruebas ambiguas. Mientras jugás uno, no mirás
  al objetivo: de día le perdés el rastro (queda un tramo de rutina sin conocer); de noche, se bifurca.
- Barrios por música: Puerto (jazz), Sur (candombe), Arrabal (tango), Centro (psicodelia).

## Stack

- TypeScript + Vite
- Phaser para el render y el input
- rot.js para el campo de visión y la búsqueda de caminos
- Tone.js para el audio, todo sincronizado al Transport. La música se genera en el juego (ver "Música")
- Vitest para las pruebas de lógica y Playwright para las partidas en el navegador
- Deploy web en Cloudflare Pages. Más adelante, escritorio con Electron o Tauri + steamworks.js

## Estructura

```
src/
  core/      rng.ts (único RNG con semilla), tipos compartidos
  sim/       simulación pura y determinista: estado, tick, mirada, deriva, bifurcación
  gen/       generadores: ciudad, rutina, secretos/pruebas, reglas oníricas, puzzles
  rules/     una regla onírica por archivo (ver "Reglas oníricas")
  minigames/ un minijuego por carpeta: lógica pura + escena (ver "Minijuegos")
  render/    escenas de Phaser; sólo lee el estado de sim y nunca lo modifica directamente
  audio/     generador musical, instrumentos sampleados, mezcla y Transport de Tone.js
  platform/  guardado, input y pantalla (web hoy, Steam mañana)
  workers/   solver de bifurcaciones (búsqueda en anchura)
tests/
tools/       scripts headless (por ejemplo, correr N semillas)
```

## Reglas que no se rompen

1. Toda la aleatoriedad pasa por `core/rng.ts`. Prohibido usar `Math.random`. Toda partida es
   reproducible desde su semilla, y cada bug se reporta con su semilla.
2. `sim/` y `gen/` no importan Phaser, Tone.js ni el DOM, y tienen que poder correr en Node.
3. `render/` y `audio/` reflejan el estado; las decisiones de juego viven en `sim/`.
4. El guardado, el input y la resolución van siempre por `platform/`. Nada de `localStorage`
   ni de eventos táctiles directos fuera de ahí.
5. Toda deriva se anuncia visualmente (temblor o desenfoque) antes de ocurrir, y nunca sólo con color.
6. Un puzzle de bifurcación no llega al jugador si el solver no verificó que tiene solución.
   Guardar también la cantidad mínima de pasos como medida de dificultad.
7. Máximo dos ramas simultáneas.
8. Accesibilidad: modo de movimiento reducido, texto escalable, pistas sonoras para la deriva,
   jugable con un solo pulgar, teclado y joystick. Siempre se puede deshacer o rebobinar.
9. Violencia estilizada: el objetivo se apaga como una silueta, sin sangre.
10. Todos los personajes y lugares son inventados. Sin referencias a política real ni a personas
    reales. No usar el Ford Falcon.
11. La música es original o tiene licencia. Nunca grabaciones de terceros. Cada sample que se
    agregue lleva su licencia anotada en `docs/licencias.md`.
12. Toda pista sonora tiene su equivalente visual: el juego se puede jugar sin sonido.

## Reglas oníricas

Cada regla vive en `src/rules/<id>.ts` e implementa la interfaz `DreamRule`:
- `id`, `genre` (tango | jazz | candombe | psicodelia) y `epigraph` (la frase que la insinúa)
- `telegraph(state)`: cómo se anuncia antes de actuar
- `apply(state, rng, beat)`: qué deriva y cuándo; se dispara en el pulso del género
- Una prueba con semilla fija que verifique que la regla es determinista

## Música

No hay grabaciones: la música se genera en el juego, con semilla.
- Cada género es un archivo de datos en `src/audio/genres/`: tempo, compás, progresiones de acordes
  y patrones por instrumento (tango: marcato y 3-3-2; jazz: walking y swing; candombe: chico,
  repique y piano).
- Un generador arma las líneas de cada instrumento a partir de esos patrones y del RNG.
- Suenan con Tone.js y samples de licencia libre. Cada instrumento es una voz separada, para poder
  mezclar, panear por rama y desafinar una rama contra la otra.
- La simulación recibe los pulsos y acentos del Transport; la deriva y el golpe se enganchan ahí.

## Dirección de arte

El juego no puede parecer una web ni un prototipo genérico.
- Paleta cerrada: negro, naranja de sodio, verde de neón, crema de niebla y un rojo reservado al
  golpe. Los valores exactos viven en `src/render/palette.ts`; no se usan colores fuera de ahí.
- Dos tipografías de época con licencia libre (cartel y máquina de escribir). Ninguna de sistema.
- La interfaz está dentro del mundo: escritorio, fotos colgadas, dial de radio, libreta. Prohibido:
  tarjetas, botones redondeados, degradados, emojis, íconos de librería.
- Textura de imprenta y de cine: grano, trama de puntos, tinta corrida.
- Los textos del juego (epígrafes, titulares, cartas) los escribe el autor. No inventarlos: dejar
  un marcador `TEXTO_PENDIENTE` y avisar.
- Los sprites definitivos los dibuja el autor. Mientras tanto, usar siluetas simples y marcarlas
  como provisorias.

## Minijuegos

Cada minijuego vive en `src/minigames/<id>/` y separa la lógica de la escena:
- `logic.ts` implementa `Minigame`: `setup(rng, caseData)` genera su contenido desde la semilla
  (combinación, texto, cifras), `input(action)` y `result()`, que devuelve la prueba con su
  claridad (0 a 1). La lógica no importa Phaser y se prueba en Node.
- `scene.ts` es la escena de Phaser que se superpone al mapa. El mundo sigue corriendo mientras
  tanto: el cono no está sobre el objetivo.
- Variante onírica: el minijuego acepta la regla de la noche y deriva según ella.
- Dura de 10 a 30 segundos, se juega con un solo gesto (toque, arrastre o dial) y tiene modo asistido.
  Los que van con ritmo se sincronizan al Transport con tolerancia generosa.

## Orden de construcción

Cada capa se prueba sola antes de pasar a la siguiente.

Alcance de la primera versión: un solo caso completo, en un barrio (el Arrabal, con tango), con dos
reglas oníricas y dos minijuegos. Quedan para después: el auto con la radio, la deriva del propio
vigilante, los otros barrios y la campaña. No adelantar nada de eso.

1. Mirar y perseguir: mapa, cono, objetivo con una rutina simple, deriva de lo no iluminado  <- ACÁ ESTAMOS
2. El día: rutina generada, tres fotos, pruebas, y los dos primeros minijuegos
   (cuarto oscuro y línea cruzada)
3. Noches y música: una regla por noche y la mezcla reaccionando
4. Bifurcación: pantalla partida, input compartido, colapso, paneo
5. El golpe a tempo, el diario y un caso completo

## Comandos

- `npm run dev`: servidor de desarrollo en `http://localhost:5173`. `?semilla=abc` fija la semilla.
- `npm test`: typecheck (los dos proyectos), lint y pruebas unitarias. Es lo que se corre antes de dar algo por terminado.
- `npm run test:e2e`: partidas en el navegador con Playwright (levanta el servidor solo).
- `npm run typecheck`: `tsconfig.json` (todo) y `tsconfig.sim.json` (`core/`, `sim/`, `gen/` sin DOM ni Node).
- `npm run lint`: ESLint con las reglas de arquitectura (sin `Math.random`, fronteras entre capas, nada del navegador fuera de `platform/`).
- `npm run seeds -- --n 1000`: corre el generador sin pantalla y reporta puzzles imposibles,
  triviales o repetidos, con la semilla de cada falla.
- `npm run build`: build de producción en `dist/`.
- `npm run deploy`: build y publicación de `dist/` como sitio estático en Cloudflare Workers (`wrangler.jsonc`; requiere `wrangler login`).

## Forma de trabajo

- Cambios chicos y probados. Antes de dar algo por terminado, correr las pruebas.
- Si una decisión de diseño no está clara, preguntar antes de inventarla.

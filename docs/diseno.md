# Vigilia: documento de diseño

12 de diciembre de 2026

## Premisa y tono

Un vigilante anónimo mata a políticos y empresarios poderosos, codiciosos y corruptos en una ciudad nocturna de los años sesenta y setenta donde sólo existe lo que alguien mira. Lo que nadie percibe se bifurca en todas sus versiones posibles; mirarlo lo colapsa en una sola.

Nadie le hace encargos: él elige a sus objetivos. Todos son personajes inventados de una ciudad inventada, y antes de cada golpe hay que juntar pruebas de lo que esconden.

El tono es cine negro onírico: tensión de thriller y extrañeza de sueño. La violencia es estilizada, casi abstracta: la víctima se apaga como una silueta, sin sangre.

Referencias: Borges («El jardín de senderos que se bifurcan», «La muerte y la brújula», «Las ruinas circulares»), el idealismo de Berkeley, *Le Samouraï* de Melville (1967) y *Ascensor para el cadalso*, con la música que Miles Davis improvisó mirando las imágenes.

## La ciudad

La ciudad es inventada: tiene algo de Montevideo y de Buenos Aires y no es ninguna de las dos, como la ciudad sin nombre de «La muerte y la brújula». Es de época pero está fuera de la historia: no hay referencias a la política real de esos años.

Rasgos fijos: un río tan ancho que parece mar, niebla, la sirena del puerto, una rambla, trolebuses, cafés, cines de barrio, cabarets, milongas y bares de jazz para marineros. Una torre solitaria se ve desde todos lados y sirve para orientarse; en los sueños cambia de lugar.

Los barrios se organizan por música, y cada barrio es también una zona de reglas:

| Barrio | Música | Ambiente |
| --- | --- | --- |
| Puerto | Jazz | Bares de marineros, grúas, niebla |
| Sur | Candombe | Conventillos, tambores en la esquina |
| Arrabal | Tango | Milongas, adoquines, faroles |
| Centro | Psicodelia de fines de los sesenta | Cines, galerías, neón |

## Mecánicas centrales

Todo cuelga de una regla: **lo que no se mira se bifurca, y mirarlo lo colapsa**.

- **La mirada es luz.** Un cono, que puede ser la linterna o los faroles del auto. Lo que está adentro queda fijo.
- **La deriva se ve.** Lo que queda afuera tiembla, se desenfoca y pierde contorno antes de cambiar. No se indica sólo con color.
- **La víctima se bifurca.** Si la perdés de vista, pasa a estar en dos lugares posibles y la pantalla se parte. Nunca hay más de dos ramas.
- **Un mismo movimiento mueve a las dos versiones del vigilante.** En cada rama el mapa es distinto, así que hay que encontrar pasos que sirvan en las dos.
- **Una muerte sólo cuenta si es verdad en todas las ramas.** Esto vale en los ensayos de noche: antes de actuar hay que reunir las ramas mirando lo mismo en ambas.
- **Berkeley también vale para el vigilante.** Si nadie te ve, vos también derivás: se te cambia el arma, perdés una foto, tu reflejo deja de ser tuyo. Si te ven, quedás fijo pero expuesto. La tensión es elegir entre esconderte y existir.

## Modelo de creencias

Todo lo que saben los NPC sale de un único modelo de creencias, y casi todos los sistemas de profundidad del juego son consecuencias de él. Es la regla central aplicada a la memoria: lo que nadie observa deriva, y observarlo lo colapsa.

Una creencia registra quién la tiene, sobre qué sujeto y propiedad, qué valor le da, con qué confianza y cuándo lo observó por última vez. Cuando nadie observa el hecho, la confianza baja y el valor se deforma. Cuando alguien lo vuelve a mirar, se fija.

- **Los testigos** tienen creencias sobre tu rasgo distintivo. El retrato hablado es la convergencia de esas creencias.
- **Los rumores** son creencias que pasan de un NPC a otro y se deforman en el traspaso.
- **El reconocimiento** (qué tan bien saben tu cara) y **la fama** (qué piensan de vos) son creencias distintas y se mueven por separado.
- **El detective** es otro agente con el mismo modelo: arma creencias con lo que dejás y aprende tu firma.
- **La coartada** es que te hayan observado en otro lugar a la hora del golpe.
- **La culpa del objetivo** es una creencia tuya, que el diario de la mañana confirma o desmiente.

Reglas de implementación: vive en la simulación, corre en Node sin pantalla y se prueba con semillas. Ningún NPC actúa con información que no observó ni le llegó por otro NPC. Toda creencia tiene un origen rastreable, para poder mostrarlo en el diario.

Primera versión: una sola clase de creencia (el rasgo que un testigo vio en vos) y un solo nivel de reconocimiento.

## La culpa bifurcada

El objetivo puede ser culpable o inocente, y el juego no lo dice: hay que averiguarlo antes de actuar.

- **En la realidad hay una sola verdad**, que se genera al empezar el caso: culpable, inocente o culpable de algo distinto de lo que parece.
- **Las pruebas del día son ambiguas.** Un sobre que cambia de manos puede ser un soborno o un préstamo a un hermano.
- **En los sueños, las pruebas derivan como todo lo demás.** Cuando la pantalla se parte, en una rama el objetivo es culpable y en la otra no.
- **Las fotos del día son el ancla.** La rama verdadera es la que coincide con lo que fotografiaste. Si de día sólo buscaste pruebas de culpa, el sueño te va a dar la razón: la mirada también engaña al vigilante.
- **Equivocarse no se nota en el momento.** Si colapsás en la rama falsa, el golpe sale igual.
- **Abandonar el caso es una salida válida**, y a veces es la correcta.

## Minijuegos de pistas

Las pruebas se consiguen con minijuegos cortos, como las tareas de Among Us: de 10 a 30 segundos, con un solo gesto y ambientados en la época. Hacerlos bien da pruebas claras; hacerlos mal da pruebas ambiguas, que alimentan la culpa bifurcada.

El precio está en la mirada: mientras hacés un minijuego no estás mirando al objetivo. De día le perdés el rastro y te queda un tramo de su rutina sin conocer. De noche, se bifurca. Cada tarea es una apuesta entre conseguir una prueba y perderlo de vista.

| Minijuego | Qué se hace | Qué prueba da |
| --- | --- | --- |
| Cuarto oscuro | Revelar un negativo sacándolo del líquido a tiempo; si te pasás, se vela | Una de las tres fotos del día, más o menos nítida |
| Línea cruzada | Girar el dial de un teléfono pinchado hasta que la conversación se oiga clara | Con quién habla el objetivo y de qué |
| Caja fuerte | Girar la perilla escuchando los clics | Documentos guardados |
| Sobre al vapor | Abrir un sobre sin romperlo y cerrarlo sin que se note | Una carta o un cheque |
| Carta rota | Unir los pedazos de un papel sacado de la papelera | Un nombre, una cifra, una cita |
| Libro contable | Encontrar la cifra que no cierra | La prueba de un desvío de dinero |
| Cerradura | Mover las ganzúas al ritmo de la música del barrio | Entrar a una oficina o a una casa |

Reglas de diseño:

- **En los sueños, los minijuegos también derivan.** Los pedazos de la carta se reordenan si dejás de mirarlos y la cifra del libro cambia al releerla.
- **Todo se genera con la semilla:** la combinación, el texto de la carta, las cifras, la conversación.
- **No hacen falta reflejos de experto.** Los minijuegos con ritmo tienen tolerancia generosa, y hay un modo asistido que los simplifica sin saltearlos.
- **Empezar con pocos.** Cada minijuego es un proyecto chico en sí mismo. El primer caso completo lleva tres o cuatro; el resto llega después.

## Estructura de un caso

Cada caso es un objetivo, una rutina y un juego de reglas oníricas nuevos, y tiene tres tiempos, seguidos de una huida y un diario:

1. **El día de reconocimiento.** El juego genera la rutina de la víctima (sale a las 8:10, compra el diario, toma el 121, almuerza en el mismo bar). La seguís a pie o en auto, sacás tres fotos que después podés consultar y juntás pruebas de lo que esconde: un sobre que cambia de manos, una reunión que no figura en la agenda.
2. **Las noches de ensayo.** Son dos o tres sueños en la misma ciudad, deformada. Cada noche tiene un género musical y una regla. De las noches te llevás dos cosas al golpe: qué creés del objetivo (culpable o inocente, según la rama que colapsaste) y dónde y cuándo conviene actuar.
3. **El golpe.** Es un día real con una sola oportunidad, que también se puede dejar pasar si las pruebas no cierran. De día no hay ramas: hay una sola verdad, y actuás con lo que decidiste de noche. El lugar y el momento que aprendiste sirven, pero no del todo, porque los sueños deformaban. El disparo tiene que caer a tempo.

Después del golpe viene la huida, que se explica en Disimulo y reconocimiento. A la mañana siguiente llega el diario, y ahí se sabe qué pasó de verdad: si el muerto era culpable, si era inocente, o si el caso abandonado escondía algo. La campaña lleva la cuenta de esas mañanas, y esa cuenta decide el final.

Fallar sale barato: en un sueño nadie muere, te despertás tarde y empezás la noche de nuevo en segundos. Rebobinar es parte del juego.

En la campaña, las reglas oníricas empiezan a filtrarse al día en los últimos casos, y el objetivo parece conocer tu rutina. El final sale de la idea de que el que mirás también te mira.

## Disimulo y reconocimiento

De día también te miran. Cada NPC tiene un cono de mirada, el espejo del tuyo: lo que un NPC mira queda fijo para él, es decir, te vuelve real. De ahí sale el sigilo.

- **Testigos y retrato hablado.** Quien te ve se queda con una versión de tu rasgo distintivo (sombrero, paraguas, valija), y esa versión se deforma con el tiempo. La policía arma un retrato hablado con los testimonios y sólo se afila cuando varios coinciden. Dos testigos con el mismo sombrero te delatan; si cambiaste de sombrero entre uno y otro, no.
- **Disfrazarse.** Cambiar de rasgo lleva tiempo y un lugar (una tienda, un zaguán, un aliado). Que te vean cambiando es peor que no cambiar.
- **La huida.** Después del golpe hay una ventana hasta que alguien encuentra el cuerpo. Hay que salir de la zona sin que te vean y meterse donde un hombre solo no llama la atención: en la milonga sólo pasás inadvertido si te movés al compás, en el cine te perdés entre la gente a oscuras y en el puerto te cubre la niebla.
- **El contrapeso.** Si nadie te ve, vos también derivás. El reconocimiento sólo decae mientras nadie te mira, así que esconderte tiene precio: bajar el perfil o empezar a disolverte.
- **El diario muestra el retrato hablado** que armó la policía con lo que te vieron, para que el jugador vea qué tan bien se escondió.

El reconocimiento tiene cinco escalones, con nombres de diario. Los efectos son una propuesta a probar:

| Escalón | Qué pasa |
| --- | --- |
| Anónimo | La calle es normal |
| Se comenta | Los conos de los NPC se ensanchan un poco y empiezan los rumores sobre un hombre con tu rasgo |
| Hay un retrato | El diario publica el retrato hablado y los comercios dudan |
| Se lo busca | Hay patrullas, cierran barrios y los documentos se queman |
| Quemado | Salir a la calle es casi imposible y la partida tiene que cerrarse |

Al llegar a Quemado hay tres salidas. **Captura:** te detienen. **Huida:** dejás la ciudad y empieza una partida nueva, con algo heredado (por ejemplo, la ciudad guarda tu retrato como leyenda). **Disolución:** si nadie vuelve a mirarte, dejás de existir, que es el final berkeleyano. El suicidio no se ofrece como opción de menú. Si el autor quiere un final escrito con esa muerte, va fuera de pantalla, sin método y con aviso de contenido (decisión abierta).

Primera versión: un solo nivel de reconocimiento, NPC con cono que recuerdan un rasgo tuyo, retrato hablado en el diario y la huida de un caso.

## Ítems

Todo ítem toca una regla del juego. Un ítem que sólo suma un número no entra.

| Familia | Ejemplos | Qué hacen |
| --- | --- | --- |
| Mirada | Linterna, gemelos, espejo de mano, farol que se deja encendido | Ensanchan o angostan el cono. El farol deja fija una zona mientras alumbre y delata que alguien pasó |
| Deriva | Reloj de bolsillo, libreta, fotos reveladas, alfiler | Sirven de ancla. El alfiler fuerza el colapso de una rama, con usos limitados |
| Testimonio | Sombrero, impermeable reversible, anteojos, bufanda, paraguas, valija, uniforme de cartero u ordenanza | Cada uno es un rasgo que los testigos recuerdan. Algunos roles te hacen invisible en ciertos lugares |
| Música | Monedas de rocola, disco rayado, radio a transistor | Cambian el compás de un lugar o desvían la mirada de un NPC |
| Minijuegos | Ganzúa, estetoscopio, lupa, película, auricular | Mejoran la claridad de la prueba sin saltear el minijuego |
| Golpe | Herramientas silenciosas o ruidosas, siempre abstractas | Lo ruidoso se tapa con un acento de la música; lo silencioso exige acercarse y tardar |
| Documentos | Cédula falsa, credencial de prensa, invitación, llaves | Abren lugares, pero se queman si sube el reconocimiento |
| Información | Horarios, planos, agendas, contraseñas, chismes | Se compran, se roban o se cambian por pruebas |
| Pruebas | Fotos, cartas, recibos | Pesan sobre vos si te revisan, y se pueden filtrar al diario |

Reglas:

- **Lo visible pesa.** Lo que llevás es un rasgo: cargar mucho te hace más reconocible.
- **Un objeto visto es un objeto quemado.** Si un testigo lo registró, hay que cambiarlo.
- **De dónde salen:** los aliados (el sastre, el falsificador, el radioaficionado), los minijuegos, las pertenencias del objetivo y un mercado negro en cada barrio, con objetos que cambian según la música del barrio.
- **Dónde se guardan.** Tu cuarto es el escritorio, con un cajón y un pizarrón de pruebas con hilos. Lo que llevás encima está limitado por la valija.
- **Una tercera vía.** Filtrar las pruebas al diario deja caer a un objetivo sin matarlo, con otros costos y otros riesgos.

Primera versión: seis ítems (sombrero, impermeable reversible, linterna, moneda de rocola, película y auricular), escritos como datos puros: un rasgo, un peso y un efecto sobre una sola regla.

## Sistemas de profundidad

Son para después de la primera versión. Cada uno se apoya en el modelo de creencias y no pide un motor nuevo: lo que limita es el contenido que hay que escribir (rumores, titulares, NPC), no el código.

- **Rumores.** Una creencia pasa de un NPC a otro conversando y se deforma en el traspaso. Un chisme preciso en el puerto llega cambiado a la milonga. Comprarlo o sembrarlo es una herramienta.
- **Fama y reconocimiento por separado.** Un barrio que te cree justiciero te esconde aunque sepa quién sos; uno que te cree asesino te denuncia aunque no te distinga. Las dos medidas se mueven distinto y producen situaciones distintas.
- **El detective y tu firma.** Otro agente con las mismas reglas, que aprende de lo que dejás. Si siempre actuás a la misma hora, en el mismo barrio y con el mismo método, la firma se afila y empieza a esperarte. La variedad se vuelve una necesidad.
- **La coartada.** Si dos personas te vieron en otro lado a esa hora, ahí quedaste colapsado y no podías estar en el golpe. No se puede estar en dos lugares, así que exige preparar un golpe diferido, un doble o un truco con una radio. La disyuntiva es acción inmediata y huida, con ruido y riesgo, o preparación larga y coartada, con paciencia y menos margen de error.
- **Objetivos que reaccionan y red de favores.** Si caés a alguien de su red, el resto se vuelve paranoído, cambia de rutina y contrata guardias. La red es un grafo de favores que el juego genera: sacar un nodo deja un vacío y lo que lo ocupa puede ser peor. Los diarios cuentan esas consecuencias.
- **Código propio.** Antes de empezar elegís qué estándar de pruebas te exigís (sólo con documentos, con tres testigos, con una confesión). Romperlo tiene costo: el diario te llama distinto, los aliados dudan y derivás más.
- **Doble vida.** Una identidad civil con un trabajo, un cuarto y un vecino. Es tu cobertura y tu punto débil: si faltás, alguien lo nota, y si te siguen hasta ahí perdés el refugio.
- **Legado entre partidas.** Al empezar de nuevo, la ciudad recuerda al anterior como una leyenda que cambia cómo reaccionan algunos barrios.

## Música

La música no acompaña: es parte de las reglas. Además sirve de aviso, porque quien no entiende la regla mirando la puede sentir escuchando.

| Género | Cómo deriva el mundo |
| --- | --- |
| Tango | De golpe, en los acentos marcados del bandoneón; se puede anticipar |
| Jazz | Irregular e improvisada, como un solo que hay que leer |
| Candombe | Sobre el pulso de los tambores, insistente y circular |
| Psicodelia | Lenta y envolvente; las formas se estiran y se funden |

- **Las bifurcaciones se escuchan.** Cuando la pantalla se parte, cada rama suena en un canal y con un instrumento propio (bandoneón a la izquierda, piano a la derecha). Si las ramas divergen, las líneas se desafinan entre sí; cuando se reúnen, la armonía se resuelve.
- **El golpe va a tempo.** La rutina de la víctima pasa por un club de jazz, una milonga o un bar con rocola. El disparo cae en un compás justo, tapado por un platillo o por un acento del bandoneón.
- **La radio del auto.** Mover el dial entre dos emisoras es pasar de una rama a la otra; cada línea de tiempo transmite en su frecuencia.

Referencias de época: Piazzolla de los sesenta y setenta, jazz modal y hard bop, candombe beat, Almendra.

Cómo hacerlo: la música se genera dentro del juego, sin grabaciones. Cada género tiene sus patrones escritos como datos (el 3-3-2 y el marcato del tango, el walking y el swing del jazz, las tres voces del candombe: chico, repique y piano) y un generador con semilla arma las líneas de cada instrumento sobre una progresión de acordes. Suenan con Tone.js y con instrumentos sampleados de licencia libre, que hay que verificar uno por uno. Como cada instrumento es una voz separada, la mezcla, el paneo por rama y la desafinación entre ramas salen sin costo extra. La música grabada por músicos queda como mejora para más adelante.

## Luz, autos y estética

El juego es 2D con vista cenital: fondo casi negro, pocas fuentes de luz y mucho contraste. Es una paleta reconocible y barata de producir.

- **Luz:** faroles de sodio naranja, neones que parpadean (el parpadeo avisa que ese cartel está derivando), marquesinas de cine, adoquines mojados que lo reflejan todo, niebla del río que se come los bordes del cono.
- **Autos:** Peugeot 404, Fiat 600, Citroën, Renault Gordini, taxis Chevrolet viejos. Hay que evitar el Ford Falcon, que en el Río de la Plata carga con la represión.
- **Personas:** siluetas con un rasgo distintivo cada una (sombrero, paraguas, valija), para que sea fácil reconocerlas y notar cuando el sueño las cambia.
- **Violencia:** la víctima se apaga como una luz o se disuelve en niebla. No hay sangre.

Identidad propia, para que no parezca un juego genérico:

- **Paleta cerrada de cinco colores:** negro, naranja de sodio, verde de neón, crema de niebla y un rojo que sólo aparece en el golpe.
- **Dos tipografías de época** con licencia libre: una de cartel para títulos y una de máquina de escribir para pruebas y diarios. Ninguna tipografía de sistema.
- **Interfaz dentro del mundo:** el menú es el escritorio del vigilante. Las fotos se cuelgan de un hilo, las opciones son el dial de una radio y el guardado es una libreta. Nada de tarjetas, botones redondeados ni emojis.
- **Textura de imprenta y de cine:** grano, trama de puntos y tinta apenas corrida.
- **Siluetas dibujadas a mano** y escaneadas, en vez de figuras geométricas.
- **Textos escritos por el autor:** epígrafes, titulares y cartas.

## Qué se genera proceduralmente

Lo que cambia de un caso a otro son reglas y problemas, no paisajes. Así se evita que el jugador termine descubriendo el generador en vez del mundo.

| Qué se genera | Cómo |
| --- | --- |
| La rutina de la víctima | Lugares, horarios, transporte y hábitos, armados con piezas de la ciudad |
| El mapa del caso | Una combinación de barrios con su música y sus lugares fijos |
| La regla de cada noche | Un género musical más una ley onírica (lo que no mirás se vuelve su opuesto, las puertas llevan a donde estabas tres pasos antes, los textos se reescriben al releerlos) |
| Los puzzles de bifurcación | Se arma primero el estado final y se generan las dos ramas hacia atrás, verificando que exista una secuencia común. La solución está garantizada |
| La música | Las líneas de cada instrumento, el tempo, la mezcla y el canal |
| Los secretos del objetivo | Qué negocio sucio tiene, con quién, y dónde quedan las pruebas dentro de su rutina |
| Los NPC y sus relaciones | Rasgos, rutinas, quién conoce a quién y qué cree cada uno, armados con piezas de la ciudad |
| La red de favores (después) | Un grafo de quién le debe qué a quién alrededor del objetivo; su secreto se apoya en esa red |
| Rumores y titulares (después) | Frases con huecos que se completan con lo que pasó, lo que se creyó y la deformación del traspaso |

El generador también mide la dificultad: cuenta los pasos mínimos, cuántos objetos derivan y cuántas reglas se combinan, y sube esa curva despacio. Las primeras noches están hechas a mano; el generador entra recién cuando el jugador ya entiende el juego.

## Accesibilidad

El mundo puede ser todo lo raro que se quiera, pero la interfaz tiene que ser clarísima. Lo que aleja a la gente de un juego rebuscado no es que le falte inteligencia: es no entender qué pasa, no saber qué se espera de uno y que fallar cueste caro.

- **La deriva se anuncia** con temblor y desenfoque antes de que algo cambie, nunca sólo con color.
- **Una mecánica por noche.** Primero el cono, después la primera regla, y la bifurcación recién en la quinta o sexta noche. Sin tutoriales de texto.
- **Las fotos del día** reemplazan la memoria: el jugador no tiene que acordarse de nada, sólo elegir qué fotografía.
- **Cada noche abre con un epígrafe** que insinúa la regla. Quien quiere la deduce; quien no, lee la pista.
- **Hay dos maneras de resolver una bifurcación:** con elegancia, encontrando los pasos comunes, o a la fuerza, gastando lucidez para colapsar una rama. Las dos sirven para avanzar.
- **Se puede deshacer siempre**, y fallar te devuelve al principio de la noche en segundos.
- **Lo básico:** modo de movimiento reducido, texto de tamaño ajustable, pistas sonoras para la deriva y controles de un solo pulgar en el celular.
- **La prueba:** dárselo a alguien que no juega videojuegos, sin explicarle nada, y mirar en qué momentos frunce el ceño.
- **Los conos de los NPC se ven siempre**, y el estado de sospecha se muestra con un símbolo y un sonido, además del color.

Toda pista sonora tiene su equivalente visual: el juego se tiene que poder jugar sin sonido.

## Prototipo y orden de construcción

Se construye por capas, y cada capa se prueba sola. Si la primera no es divertida, las siguientes no la van a salvar.

1. **Mirar y perseguir.** Un mapa, el cono de luz y un objetivo que recorre una rutina simple. Lo que no está iluminado deriva. Hay que alcanzarlo sin perderlo de vista.
2. **Creencias y disimulo mínimo.** El modelo de creencias en Node, sin pantalla y con pruebas; un NPC con su cono que recuerda un rasgo tuyo; un solo nivel de reconocimiento; los primeros ítems de disfraz y la deriva del propio vigilante, limitada al rasgo visible.
3. **El día como referencia.** La rutina generada, las tres fotos y las pruebas para juntar, con los dos primeros minijuegos (cuarto oscuro y línea cruzada).
4. **Noches y música.** Una regla por noche, atada a un género, con la mezcla de pistas reaccionando.
5. **La bifurcación.** Pantalla partida, un mismo movimiento para las dos ramas, colapso y paneo de la música.
6. **El golpe, la huida y el diario.** El golpe a tempo, la huida con el retrato hablado y el primer caso completo, de principio a fin.

Alcance de la primera versión: un solo caso completo, en un barrio (el Arrabal, con tango), con dos reglas oníricas y dos minijuegos. Entran en versión mínima el disimulo (NPC con cono, un solo nivel de reconocimiento y la huida), seis ítems y la deriva del propio vigilante, limitada al rasgo visible. Quedan para después el auto con la radio, los otros barrios, la campaña y los sistemas de profundidad.

Herramientas: JavaScript con canvas 2D, Tone.js o la Web Audio API para el sonido, y deploy en Cloudflare Pages. Se juega en el navegador, en compu y en celular.

## Tecnología

Es un juego web en TypeScript, preparado desde el primer día para empaquetarse como juego de escritorio y venderse en Steam. Todo lo procedural sale de una semilla.

| Pieza | Herramienta | Para qué |
| --- | --- | --- |
| Lenguaje y build | TypeScript + Vite | Tipos y recarga instantánea |
| Motor 2D | Phaser (alternativa: PixiJS) | Escenas, cámaras, input; la pantalla partida son dos cámaras |
| Visión y rutinas | rot.js | Campo de visión del cono, caminos del objetivo, números con semilla |
| Música | Tone.js | Eventos exactos en el pulso: deriva a tempo y golpe en el compás |
| Puzzles de bifurcación | Web Worker + búsqueda en anchura | Garantizar que haya solución y contar los pasos |
| Pruebas | Vitest + Playwright | Lógica sin pantalla; partidas reales en el navegador |
| Web | Cloudflare Pages, como PWA | Demo jugable en el navegador e instalable en el celular |
| Steam | Electron o Tauri + steamworks.js | Ejecutable de escritorio, logros y guardado en la nube |

Reglas de arquitectura:

- **Semilla única.** Un solo generador de números con semilla; nada de Math.random suelto. La semilla va en cada reporte de error.
- **Simulación separada de la presentación.** La lógica del juego no conoce a Phaser ni al DOM, así que se puede correr sin pantalla miles de veces.
- **Nada atado al navegador.** El guardado, el input y la resolución pasan por capas propias, para que la versión de Steam (teclado, joystick, Steam Deck) no obligue a reescribir.
- **Música original o con licencia.** Las referencias de época inspiran, pero no se pueden usar grabaciones ajenas.
- **Conocimiento sólo por observación.** Ningún NPC usa información que no observó ni le llegó de otro NPC. Las creencias viven en la simulación y se prueban sin pantalla.

Desarrollo con Claude Code: un CLAUDE.md con el resumen del diseño y las reglas, un skill propio para «agregar una regla onírica», subagentes para probar el generador con miles de semillas y para revisar el código, hooks que corren las pruebas después de cada edición y un servidor MCP de Playwright para jugar y sacar capturas. Para la interfaz y la accesibilidad sirven los plugins de diseño de frontend, revisión de UI y auditoría de UX que ya están en la cuenta.

## Decisiones abiertas

- [ ] **El arco del vigilante.** ¿Es un justiciero o termina pareciéndose a lo que persigue? El final de «el que mirás también te mira» empuja hacia lo segundo.
- [ ] **El nombre de la ciudad.** Opciones para empezar: Puerto Bruma, Barranca, La Ensenada.
- [ ] **El título del juego.**
- [ ] **Los juegos de referencia** del autor, y qué le gusta de cada uno.
- [ ] **Cuántas noches de ensayo** tiene cada caso: dos o tres.
- [ ] **Qué gastan las pruebas de realidad:** tiempo o lucidez.
- [ ] **La plataforma principal:** el celular o la compu.
- [ ] **Quién es el vigilante y qué lo empuja:** una pérdida, una convicción o algo que él mismo ignora. Si tiene aliados y si alguno lo traiciona. Si el final cierra o queda abierto.
- [ ] **El final del ciclo:** si el suicidio entra como final escrito (fuera de pantalla, sin método y con aviso de contenido) o se deja fuera.
- [ ] **Cuántos escalones de reconocimiento** (se propusieron cinco) y qué efecto tiene cada uno.
- [ ] **Cuántos NPC con nombre en el primer caso:** diez o doce, bien armados.
- [ ] **La vía de denuncia:** filtrar pruebas al diario, en la primera versión o después.
- [ ] **Los textos de rumores y titulares,** que escribe el autor.

# Siete gemas (nombre provisional)

Juego web de cartas de tentar a la suerte contra un ser encapuchado. Hecho por Weveana con Three.js, HTML y CSS.

## Correrlo

Necesitas Node 20.19 o más nuevo.

    npm install
    npm run dev

`npm run build` deja la versión final en `dist/`. Para itch.io, comprime **el contenido** de `dist/` en un .zip.

## Publicarlo

Cada vez que `main` llega a GitHub, `.github/workflows/pages.yml` compila el juego y lo publica en https://pattodiablo.github.io/siete-gemas/. En la configuración del repositorio, **Pages > Source** debe estar en **GitHub Actions**.

## Reglas

- Pedir: cada número nuevo enciende una gema. Si se repite, pierdes la ronda y un alma.
- Atacar: el golpe es la suma de tus cartas × tus gemas. Al encenderse cada gema, su multiplicador (×1, ×2…) sale de ella y vuela al botón. El botón es un medidor: muestra las gemas y el daño, y se llena según la vida que le queda al ser. Lleno significa que el golpe lo derrota.
- Herida: un golpe que quita al menos dos tercios de la vida que le queda al ser lo deja herido y no se cura. Con uno más flojo recupera un 25 % de su vida máxima. La marca del botón está en ese punto, y la etiqueta de encima dice qué pasará: «se cura +30», «no se cura» o «¡lo derrotas!». Se cambia con `HERIDA` y `CURA` en `src/juego.js`.
- +3 suma al golpe antes de multiplicar.
- ×2 duplica el golpe completo. Varios se acumulan: dos hacen ×4.
- Eclipse: te obliga a atacar con el golpe que lleves. Si aún no llevas nada, la ronda termina sin golpe y sin perder un alma.
- Calavera: hay una sola en el mazo. Pierdes la ronda y un alma al instante, aunque sea la primera carta.
- Tributo: el ser gana un 15 % de su vida máxima, aunque la tenga llena. No ocupa lugar ni enciende gema, y la ronda sigue.
- Vórtice: saca tres cartas seguidas y no deja atacar hasta que termina. Las tres valen como siempre; si sale otro Vórtice, la cuenta vuelve a tres. Se corta si la ronda acaba antes: con la séptima gema o un Eclipse se ataca en ese momento, y con una carta repetida o la Calavera se pierde la ronda, salvo que uses un corazón; en ese caso siguen saliendo las que falten.
- Corazón: se guarda solo en uno de los dos lugares de la mesa y no se pierde entre rondas. Cuando sale una carta repetida o la Calavera, el juego pregunta si usarlo. Si el jugador no lo usa, pierde la ronda y lo conserva. Si no cabe otro, devuelve un alma; con las tres almas, no hace nada.
- Siete gemas: golpe doble.
- Chasquido final: cada 3 victorias el jugador puede destruir el planeta del fondo.

## Chasquido final

Las victorias se acumulan entre partidas (`sg-venc` en `localStorage`) y las grietas del planeta se encienden a medida que se acerca el momento.
Debajo de la barra de vida, tres círculos muestran cuántas llevas y el icono del planeta marca la meta (`fases()` en `src/juego.js`).
Al vencer al ser por tercera vez, el planeta viene al centro y un aro se cierra sobre él. Hay que chasquear cuando el aro toca el borde, con tres intentos.
Si lo destruye, el jugador recupera todas las almas, recibe un corazón y aparece un planeta de otro color con otro villano; se queda además con la tarjeta del que derrotó. Si no, vuelve a intentarlo tres victorias después.

Para verlo sin ganar, abre el juego con `?chasquido` al final de la dirección, por ejemplo http://localhost:5173/?chasquido. No da premio ni gasta victorias.
En `src/chasquido.js`, `TEXTOS`, `GESTO` y `REGLA` cambian las palabras, la pose de la mano y la dificultad sin tocar lo demás.

## Tarjetas de villanos

Al destruir un planeta, el jugador recibe la tarjeta de su villano: retrato, planeta en pedazos e historia. Son siete, una por gema, y salen siempre en el orden de `src/villanos.json`; después de la séptima vuelven a empezar y la tarjeta marca ×2.
El ser del juego es ese villano: lleva sus colores, su adorno y su planeta hasta que el jugador lo destruye. El primero, Morvo, es el ser de siempre.
La colección se abre con el botón de las cartas, debajo del sonido, y desde el resultado final. No se guarda aparte: sale de `sg-planetas`, así que no hay que cambiar el orden de los villanos ya publicados.

- Nombres, historias y colores: `src/villanos.json`. La ventana y sus textos: `src/tarjetas.js`.
- Dibujos: `python3 herramientas/villanos.py` (o con el nombre de uno: `... villanos.py bragor`) escribe `public/villanos/`. Para usar una ilustración propia en una tarjeta, guárdala como `herramientas/originales/tarjetas/bragor.png` y corre el script.

Para verlas sin ganar, sin que se guarde nada: `?tarjeta` entrega la primera (`?tarjeta=4`, la cuarta), `?coleccion` abre la colección completa y `?villano=4` pone al cuarto villano en la mesa.

## Perder la partida

Al quedarse sin almas, el guantelete se parte en sus piezas y cae; luego salen el resultado y "Otra vez". Un toque adelanta el resultado una vez que las piezas se sueltan.
Al empezar de nuevo, la mano vuelve entera desde abajo. En `src/derrota.js`, `RITMO` cambia los tiempos y `PLACAS`, en cuántos pedazos se parten la palma y el brazo.

Para verlo sin perder, abre el juego con `?derrota`, por ejemplo http://localhost:5173/?derrota.

## El mazo

71 cartas: 52 números (del 1 al 13, cuatro de cada uno), 4 de +3, 3 de ×2, 2 corazones, 3 Eclipse, 3 Tributo, 3 Vórtice y 1 Calavera.
Las cartas usadas no vuelven: se sigue sacando del mismo mazo hasta que entra uno nuevo completo. Eso nunca pasa a mitad de una ronda, sino en dos momentos, con un barajado corto (`mazoNuevo()`):

- Al vencer al ser, antes de que aparezca el siguiente.
- Al terminar una ronda, si las cartas que quedan no alcanzan para la ronda más larga posible (`alcanza()`).

Para verlo sin jugar, abre el juego con `?mazo`, por ejemplo http://localhost:5173/?mazo.

Para probar el Vórtice, abre el juego con `?vortice`: será la primera carta de la primera partida.

Si cambias `baraja()`, prueba antes las cantidades con `python3 herramientas/equilibrio.py`.

## Antes de cada partida

1. Solo la primera vez, `explica()` muestra con tres cartas que un número repetido pierde la ronda. Se puede saltar. Queda anotado en `localStorage` como `sg-visto`; bórralo para verla de nuevo.
2. `baraja3D()` baraja a la vista. Un toque lo acelera.
3. `parte()` deja que el jugador elija dónde partir el mazo. El corte es real: cambia el orden de `J.mazo`.

## Pantalla de carga

Está en `index.html` (estilos incluidos) para que aparezca antes que el resto del juego. El guantelete enciende una gema por cada séptimo de la carga; lo lleva `carga` en `src/juego.js`.
El arte sale de los originales con `python3 herramientas/cargador.py`, que escribe `public/carga/` y las gemas de `index.html`.

## Qué hay en cada carpeta

| Ruta | Contenido |
| --- | --- |
| `src/juego.js` | Todo el juego: mano, ser, cartas, voces y reglas |
| `src/chasquido.js` | El planeta del fondo y el chasquido final |
| `src/tarjetas.js`, `src/villanos.json` | Las tarjetas coleccionables y los siete villanos |
| `src/derrota.js` | El guantelete que se parte al perder la partida |
| `src/efectos.js` | Carga y reproduce los efectos de sonido |
| `src/estilo.css` | Botones, barra, globo de texto y pantalla final |
| `public/` | Capas pintadas, modelo de la mano, voces (`voz/`) y efectos (`fx/`) |
| `herramientas/` | Scripts de Python que generaron el arte y las voces, con las imágenes originales |

## Qué tocar en `src/juego.js`

- `FR`: las frases del ser. `VOZ`: qué sonido va con cada una.
- `baraja()`: cuántas cartas hay de cada tipo.
- `vidaMax`: la vida del ser. Aparece en `J`, `sube()` y `nueva()`.
- `ACC`: animaciones de la mano.

- `ENC` y `encuadra()`: qué parte de la escena se ve según la pantalla.
- `decorado()`: dónde van y cuánto miden el cielo, las islas, las rocas y la mesa. `flota()` los mece.

## Escenario

El cielo, el planeta, las dos islas, las seis rocas y la mesa son imágenes sueltas de `herramientas/originales/`.
`python3 herramientas/escenario.py` les limpia la transparencia, las recorta y las escribe en `public/`. El ser sale de `herramientas/capas.py`.

## Efectos de sonido

Se fabrican con `node herramientas/efectos.mjs` (necesita ffmpeg), que escribe `public/fx/`. Para rehacer solo algunos: `node herramientas/efectos.mjs gema pierde`.
Para oírlos uno por uno y compararlos con los anteriores, corre el juego y abre `/herramientas/sonidos.html`.

## Pantallas

El juego llena todo el espacio que le den y se reacomoda solo al girar el celular o cambiar la ventana.

- Vertical: la escena completa, con la mano al centro y un botón a cada lado.
- Horizontal (ancho mayor que 1,1 veces el alto): las siete cartas en una fila, la mano más pequeña al centro y un botón a cada lado.

Todo usa las coordenadas de la ilustración de 756 × 1344. Al girar cambia la ventana, y `recoloca()` mueve las cartas y el mazo.
Medidas de Poki (16:9) para probar: 640 × 360, 836 × 470 y 1031 × 580. [Requisitos](https://developers.poki.com/guide/requirements-quality).

Teclado: espacio pide, Enter ataca. Cuando pregunta por el corazón, espacio, Enter o la flecha derecha lo usan y la izquierda no. Al partir el mazo, las flechas mueven el corte y espacio lo confirma.

## Créditos

- Voces: "Goofy Sounds for Scary Monsters", de Christopher Hahn (CC0), procesadas.
- Efectos: hechos para este juego, sin grabaciones de terceros.
- Letras: Grenze Gotisch y Alegreya Sans (SIL Open Font License).

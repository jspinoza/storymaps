# STORYMAPS

Atlas narrativo interactivo: mapas isométricos tipo diorama para recorrer la geografía de series, películas y libros, con una línea de tiempo que muestra dónde estaba cada personaje y qué pasaba en cada lugar.

Piloto: **Star Wars, Episodio IV**.

## Cómo está organizado

```
index.html            Portada: lista de pruebas
datos/                Los datos de cada historia (no dependen del dibujo)
  sw-ep4.js           Lugares, personajes, eventos y presencias del Episodio IV
comun/tema.css        Colores y piezas de interfaz (del concepto aprobado)
pruebas/              Una carpeta por prueba; si una no gusta, se borra y nada más se rompe
  01-diorama-tatooine/
Recursos/             Imágenes de referencia
```

- **Los datos van separados del dibujo.** Cada prueba es una forma distinta de mirar los mismos datos.
- **Cada prueba es independiente**: su `index.html`, su `app.js`, su `style.css` y sus imágenes. Para sumar una, se crea la carpeta y se agrega a la lista `PRUEBAS` de `index.html`.
- Sin frameworks ni compilación: se abre con doble clic.

## Datos

`datos/sw-ep4.js` define `HISTORIA` (lugares, personajes, eventos, presencias) y `Historia` (consultas: dónde está alguien en un instante, distancia entre lugares, evento actual).

- `t` son horas desde el inicio de la película. La película no da horas: casi todo es **estimado** y cada evento lleva su `certeza` (`canon`, `estimado`, `inferido`).
- `km` son posiciones aproximadas en Tatooine, solo para calcular distancias. También estimadas.

## Prueba 01 · Diorama de Tatooine

Una imagen isométrica generada con ChatGPT (isla sola, sin interfaz) y una capa interactiva encima.

- Arrastrar para moverse; rueda, pellizco, doble clic o los botones `+` `−` para acercarse; `⤢` vuelve a ver todo.
- Clic en un lugar: se acerca y abre su ficha con los eventos que ocurren ahí.
- Línea de tiempo abajo: se arrastra, se salta a un hito o se reproduce (▶ o barra espaciadora).
- Panel «¿Dónde está cada uno?»: al elegir un personaje se dibuja su ruta y se muestran las distancias a los demás.
- El panel de personajes parte plegado (solo las fichas de colores, arriba a la derecha); `☰` abre el detalle.
- La ficha de cada lugar muestra imágenes (`imgs` del lugar, `img` de cada evento, en `datos/img/sw-ep4/`); clic para verlas en grande. Vienen de Wookieepedia y cada una se revisó contra su escena (un lugar o evento sin imagen correcta queda sin imagen); tienen derechos de terceros: sirven para el prototipo, no para publicar.
- La posición de cada lugar sobre la imagen está en `POS`, al inicio de `app.js` (es lo único atado al dibujo).

### Cómo se pidió la imagen

En el chat «Escribir environment» de ChatGPT, tomando como estilo el concepto aprobado: diorama isométrico, una sola isla flotando centrada y completa, fondo liso `#0b0f1a`, sin interfaz, etiquetas ni textos, con los lugares bien separados (puerto con cantina, granja de humedad, choza en un risco, cañón con el reptador, dunas con foso) y caminos entre ellos.

## Prueba 02 · Tatooine desde lejos

Copia de la 01 con otro mapa y ambiente. La 01 queda intacta para comparar.

- Mapa pedido a ChatGPT desde mucho más lejos: isla grande, lugares pequeños y separados, más fieles a la película (granja con patio hundido y vaporizadores, Mos Eisley como mancha urbana con hangares, casa de Ben en un risco, reptador en el cañón, cápsula en las dunas).
- `tatooine-lejos.png` es la imagen con el fondo recortado (transparente); `tatooine-lejos-original.png` es la que entregó ChatGPT. El recorte se hizo con ImageMagick (relleno desde las esquinas).
- Día y noche según la hora de la historia (`horaInicio` en los datos): dos soles que cruzan el cielo, luz dorada al atardecer, noche azulada.
- Sombras de nubes que pasan sobre la isla; la isla entra con una animación.
- De lejos las etiquetas muestran solo el ícono; el nombre aparece al acercarse o al pasar el cursor.
- **Detalle al acercarse**: `detalle/<lugar>.png` es la zona de cada lugar redibujada por ChatGPT en alta definición (mismo encuadre, 3× más píxeles). Se superpone sobre el mapa con bordes difuminados cuando el zoom pasa cierto nivel. Cómo se hizo: se recorta la zona (480×320 px del mapa, en `detalle/_recortes/`), se le pide a ChatGPT «redibújala en alta definición manteniendo exactamente la misma composición» y se registra la zona en `DETALLE` de `app.js`. Para sumar un lugar o cubrir más terreno se repite lo mismo.
- **Soles pintados**: `soles/sol1.png` y `sol2.png` salen de `soles/soles-original.png` (ChatGPT, mismo estilo del diorama, fondo negro) y se funden con el cielo (`mix-blend-mode: screen`); respiran, giran lento y el segundo va un poco atrás del primero.
- **Vida del mapa** (`vida()` y `viajar()` en `app.js`): estrellas que titilan, arena al viento, luces que se encienden de noche (`LUCES`), humo desde cierto momento de la historia (`HUMO`: granja incendiada, reptador arrasado) y fichas que viajan de un lugar a otro, bajan del cielo o despegan cuando el personaje cambia de lugar.
- **Desplazamientos**: cuando un grupo cambia de lugar, sus fichas cruzan juntas el mapa y la reproducción espera a que lleguen. No hay ilustraciones de personajes ni vehículos: ChatGPT y Gemini bloquean generarlas (contenido de terceros). Si se consiguen (isométricas, estilo del diorama, fondo liso), van en `figuras/<id>.png` y se registran en `FIGURAS` de `app.js`; `Historia.medio()` en los datos ya dice qué vehículo usa cada viaje (deslizador, reptador, cápsula, halcon).
- **Mientras tanto**: bajo el evento actual, qué personajes están a esa misma hora en otros lugares y lo último que hicieron ahí.
- **Preguntas al mapa** (`PREGUNTAS` en `app.js`): cada respuesta se calcula desde los datos (distancias, horas solo, primer encuentro, km recorridos) y lleva la cámara y el tiempo al punto.
- **Personajes diminutos** (`MINI` en `app.js`): figuritas de pocos píxeles paradas en el suelo de cada lugar, en el espacio del mapa (crecen con el zoom); caminan al cambiar de lugar y, si va Luke, viajan en un deslizador diminuto. Las etiquetas van sin emojis, solo el nombre.
- **Caminos**: `CAMINOS` y `CRUCES` en `app.js` son los senderos pintados en la imagen (tramos entre lugares y dos cruces, trazados a mano en píxeles). `ruta(a, b)` devuelve el camino entre dos lugares; lo usan los viajes y la línea de ruta del personaje. Los km siguen siendo en línea recta.
- **Fondo**: azul pizarra liso, apenas más claro detrás del bloque, sin horizonte ni montañas (la vista isométrica mira desde arriba: una línea de cielo contradice la perspectiva). Se oscurece de noche.
- **Relato**: cada evento de `datos/sw-ep4.js` lleva `relato` (una o dos frases) que se muestra bajo el título. Al reproducir, el tiempo se detiene en cada evento lo que toma leerlo. Las preguntas se abren con el botón `?` de la línea de tiempo.
- `index.html?t=33` abre la prueba en ese momento de la historia (horas desde el inicio).

## Prueba 03 · Tatooine con horizonte

Copia de la 02 con otra imagen. La 02 queda intacta para comparar.

- `tatooine-horizonte.jpg`: el mismo territorio redibujado por ChatGPT con la cámara más baja y oblicua del concepto. El fondo del bloque no está cortado: sigue hasta las montañas y el cielo; solo el frente y los costados son acantilado. La imagen es opaca y sus bordes se funden con el fondo de la página.
- `tierra.png` es la máscara del terreno (hecha con ImageMagick por color) para que la arena, las luces y las sombras de nubes no caigan sobre el cielo.
- `POS`, `CAMINOS`, `LUCES` y `HUMO` están reubicados sobre esta imagen. Los soles van en el cielo de la imagen (se mueven con el mapa) y se ocultan bajo la línea de las montañas.
- Sin recortes en alta definición todavía (`DETALLE.zonas` vacío): al acercarse se ve la imagen base.

## Prueba 04 · Tatooine, el planeta

**Territorio ampliado**: el mapa original (`planeta.jpg`) queda al centro de dos anillos pintados por ChatGPT a partir de él
(`alrededor.jpg`, el doble de ancho y alto; `alrededor2.jpg`, el cuádruple, corrido 128 px y compensado en `style.css`). Para ampliar
otra vez: poner la imagen actual al 50 % en el centro de un lienzo transparente y pedir que rellene el contorno sin mover el centro.
En el segundo anillo están pintados Mos Espa y su arena, el palacio de Jabba, el pozo de Carkoon, Bestine y Mos Pelgo.

**Relleno del contorno** (`relleno/NW|NE|SW|SE.jpg`, lista `RELLENO` en `app.js`): todo el territorio de fuera repintado al doble de
resolución en cuatro sectores que se traslapan y se funden entre sí. Partieron de `Recursos/teselas/relleno/mundo-media.png`, que es
el mapa completo armado con todo lo pintado hasta ese momento.

**Otras películas y series** (`datos/tatooine-lugares.js`): lugares que el Episodio IV no usa y qué pasó en cada lugar en otras obras.
Sus posiciones en este dibujo están en `OTROS` (`app.js`); la ficha de cada lugar muestra «En otras historias».

**Lugares de cerca** (`detalle/<lugar>.jpg`, lista `FUERA_HD` en `app.js`): Mos Espa, palacio de Jabba, Bestine, Carkoon, Mos Pelgo y
el campamento tusken tienen su zona repintada en alta definición, que aparece al acercarse. Anchorhead y la Estación Tosche están
pintados en el sector `anchorhead` del mapa central. El Cañón del Mendigo es solo un rótulo sobre los cañones. Originales y recortes
de partida en `Recursos/teselas/lugares/`.

**Globo 3D (`globo.js`, Three.js en `lib/`)**: al alejarse más allá del mapa entero (rueda, botón − o el botón del círculo) aparece
el planeta completo, que se gira arrastrando. La región del mapa va marcada con un aro a su tamaño real (~300 km en un planeta de
10.465 km). El día y la noche siguen la hora de la línea de tiempo. En órbita están el Tantive IV y el destructor (hasta que Leia
aparece en la Estrella de la Muerte) y la cápsula de escape baja a la región durante la primera hora. Acercarse, hacer doble clic o
presionar el rótulo de la región baja de vuelta al mapa. Imágenes en `globo/` (textura y naves hechas con ChatGPT; originales en `Recursos/`).

Copia de la 03 con otra mirada: la región vista desde muy arriba, como en Google Earth. La 03 queda intacta.

- `planeta.jpg`: hecha con ChatGPT a partir de `Recursos/tatooine-estrategia.png` (la misma gráfica, cámara mucho más alta). Los lugares quedan chicos y lejos entre sí, con cordilleras, salares, cañones y el mar de dunas. `POS`, `CAMINOS`, `LUCES` y `HUMO` están reubicados sobre esta imagen.
- `nubes.png` (fondo transparente): capa `.cielo-nubes` que se desplaza lento en bucle; una copia oscura y difusa, corrida, hace de sombra sobre el terreno.
- **Zoom con detalle** (`SECTORES` en `app.js`, imágenes en `detalle/`): el mapa se cortó en cuatro sectores traslapados y ChatGPT repintó cada recorte en alta definición sin mover nada (los originales están en `Recursos/teselas/`). Al acercarse aparecen encima de la imagen base, fundidos entre sí, y las nubes se retiran. Los recortes se hacen con ImageMagick (`magick -crop`); `sips` con desplazamiento 0 recorta al centro y no sirve.
- `limitar()`: la cámara no sale del mapa, así un lugar de la orilla no deja media pantalla vacía.
- Sin horizonte ni soles dibujados: el día y la noche se notan en la luz. El borde de la imagen se funde con el fondo oscuro.
- Ideas siguientes: globo 3D del planeta entero, recortes en detalle al acercarse a cada lugar (estilo `Recursos/tatooine-estrategia.png`) y otros lugares de Tatooine (Mos Espa, Anchorhead, palacio de Jabba, pozo de Carkoon, Cañón del Mendigo, Mos Pelgo).

## Pendiente / ideas

- Globo 3D simple del planeta para ir a zonas remotas y entrar a cada diorama.
- Lugares fuera de Tatooine (Estrella de la Muerte, Yavin 4) y vista de galaxia.
- Revisar tiempos y distancias con fuentes.

## Prueba 05 · La galaxia (entrada)

Portada «STORYMAPS · Atlas de la galaxia» → galaxia → Tatooine (prueba 04).

- Fondo: `galaxia.jpg`, pintada en ChatGPT siguiendo la forma del mapa oficial de StarWars.com/DK (`ref/mapa-oficial.jpg`). Encima, polvo de estrellas en dos capas con paralaje (three.js).
- Sistemas, regiones y rutas: `datos/galaxia.js`, con posiciones en píxeles del mapa oficial; `mundo()` en `app.js` las lleva a la pintura. Los nombres que chocan se ocultan (queda el punto) según `IMPORTANCIA`.
- Clic en un sistema: ficha. Tatooine tiene «Explorar sistema»: acerca la cámara, funde a negro y abre la prueba 04.
- `?directo` salta la portada. La línea de tiempo por ahora solo marca la era.
- El mapa oficial y los nombres son de Lucasfilm: uso personal / club, no publicar sin revisar.

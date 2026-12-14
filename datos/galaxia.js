/* Galaxia de Star Wars: sistemas, regiones y rutas para la capa de la galaxia.
   Posiciones: (x, y) en píxeles del mapa oficial de StarWars.com/DK (pruebas/05-entrada-galaxia/ref/mapa-oficial-2000.jpg,
   medido a 1932 px de ancho). Se leyeron a ojo sobre el mapa: precisas a ±10 px (~1/7 de casilla). */
const GALAXIA = {
  sistemas: [
    { id: "coruscant", nombre: "Coruscant", region: "Mundos del Núcleo", x: 930, y: 997 },
    { id: "corellia", nombre: "Corellia", region: "Mundos del Núcleo", x: 1040, y: 1125 },
    { id: "alderaan", nombre: "Alderaan", region: "Mundos del Núcleo", x: 1022, y: 1003 },
    { id: "chandrila", nombre: "Chandrila", region: "Mundos del Núcleo", x: 925, y: 968, lado: "izq" },
    { id: "kashyyyk", nombre: "Kashyyyk", region: "Borde Medio", x: 1258, y: 982 },
    { id: "naboo", nombre: "Naboo", region: "Borde Medio", x: 1335, y: 1497 },
    { id: "mustafar", nombre: "Mustafar", region: "Borde Exterior", x: 905, y: 1694 },
    { id: "geonosis", nombre: "Geonosis", region: "Borde Exterior", x: 1390, y: 1480, lado: "izq" },
    { id: "ryloth", nombre: "Ryloth", region: "Borde Exterior", x: 1408, y: 1532 },
    { id: "tatooine", nombre: "Tatooine", region: "Borde Exterior", x: 1386, y: 1465, abrir: "../04-tatooine-planeta/index.html",
      detalle: "Sector Arkanis · R-16 · Sistema Tatoo · 2 soles", img: "img/ficha-tatooine.jpg" },
    { id: "hoth", nombre: "Hoth", region: "Borde Exterior", x: 838, y: 1608 },
    { id: "bespin", nombre: "Bespin", region: "Borde Exterior", x: 835, y: 1597, lado: "izq" },
    { id: "dagobah", nombre: "Dagobah", region: "Borde Exterior", x: 1048, y: 1670 },
    { id: "endor", nombre: "Endor", region: "Borde Exterior", x: 670, y: 1488 },
    { id: "yavin", nombre: "Yavin", region: "Borde Exterior", x: 1257, y: 716 },
    { id: "jakku", nombre: "Jakku", region: "Borde Interior", x: 733, y: 1215 },
    { id: "lothal", nombre: "Lothal", region: "Borde Exterior", x: 1597, y: 802 },
    { id: "mandalore", nombre: "Mandalore", region: "Borde Exterior", x: 1170, y: 806 },
    { id: "kessel", nombre: "Kessel", region: "Borde Exterior", x: 1513, y: 996 },
    { id: "nalhutta", nombre: "Nal Hutta", region: "Espacio Hutt", x: 1440, y: 1143 },
    { id: "scarif", nombre: "Scarif", region: "Borde Exterior", x: 1425, y: 1383 },
    { id: "exegol", nombre: "Exegol", region: "Regiones Desconocidas", x: 522, y: 837 }
  ],
  regiones: [
    { nombre: "Núcleo Profundo", cerca: true, x: 928, y: 1097, t: 1 },
    { nombre: "Mundos del Núcleo", cerca: true, x: 860, y: 1205, t: .8 },
    { nombre: "Colonias", cerca: true, x: 815, y: 1268, t: .8 },
    { nombre: "Borde Interior", cerca: true, x: 772, y: 1330, t: .8 },
    { nombre: "Región de Expansión", cerca: true, x: 735, y: 1392, t: .8 },
    { nombre: "Borde Medio", x: 1180, y: 1230, t: .9 },
    { nombre: "Borde Exterior", x: 1130, y: 1580, t: 1 },
    { nombre: "Espacio Hutt", x: 1505, y: 1240, t: .9 },
    { nombre: "Sector Corporativo", x: 1480, y: 590, t: .7 },
    { nombre: "Regiones Desconocidas", x: 420, y: 1060, t: 1 }
  ],
  rutas: [
    { nombre: "Carrera de Corellia", p: [[930, 997], [1040, 1125], [1170, 1300], [1300, 1440], [1408, 1532], [1475, 1580]] },
    { nombre: "Ruta Comercial Perlemiana", p: [[930, 997], [1100, 930], [1340, 855], [1560, 690]] },
    { nombre: "Ruta Comercial Rimma", p: [[960, 1220], [1022, 1452], [950, 1640], [880, 1800]] },
    { nombre: "Ruta Hydiana", p: [[1440, 560], [1250, 640], [1120, 800], [1080, 1050], [1060, 1300], [1000, 1550], [880, 1800]] }
  ],
  /* Quién estuvo dónde y qué lugares tiene cada historia (solo sistemas de esta lista; en orden de aparición). */
  personajes: [
    { id: "luke", nombre: "Luke Skywalker", sistemas: ["tatooine", "yavin", "hoth", "dagobah", "bespin", "endor"] },
    { id: "leia", nombre: "Leia Organa", sistemas: ["alderaan", "tatooine", "yavin", "hoth", "bespin", "endor"] },
    { id: "han", nombre: "Han Solo", sistemas: ["corellia", "kessel", "tatooine", "yavin", "hoth", "bespin", "endor"] },
    { id: "anakin", nombre: "Anakin Skywalker", sistemas: ["tatooine", "naboo", "coruscant", "geonosis", "mustafar"] },
    { id: "obiwan", nombre: "Obi-Wan Kenobi", sistemas: ["coruscant", "naboo", "geonosis", "mustafar", "tatooine"] },
    { id: "rey", nombre: "Rey", sistemas: ["jakku", "exegol"] },
    { id: "din", nombre: "Din Djarin", sistemas: ["tatooine", "mandalore"] }
  ],
  historias: [
    { id: "ep1", nombre: "Episodio I · La amenaza fantasma", sistemas: ["naboo", "tatooine", "coruscant"] },
    { id: "ep2", nombre: "Episodio II · El ataque de los clones", sistemas: ["coruscant", "naboo", "tatooine", "geonosis"] },
    { id: "ep3", nombre: "Episodio III · La venganza de los Sith", sistemas: ["coruscant", "kashyyyk", "mustafar", "alderaan", "tatooine"] },
    { id: "rogue", nombre: "Rogue One", sistemas: ["yavin", "scarif"] },
    { id: "ep4", nombre: "Episodio IV · Una nueva esperanza", sistemas: ["tatooine", "alderaan", "yavin"] },
    { id: "ep5", nombre: "Episodio V · El Imperio contraataca", sistemas: ["hoth", "dagobah", "bespin"] },
    { id: "ep6", nombre: "Episodio VI · El retorno del Jedi", sistemas: ["tatooine", "dagobah", "endor"] },
    { id: "rebels", nombre: "Rebels", sistemas: ["lothal"] },
    { id: "mando", nombre: "The Mandalorian", sistemas: ["tatooine", "mandalore"] },
    { id: "ep7", nombre: "Episodio VII · El despertar de la Fuerza", sistemas: ["jakku"] },
    { id: "ep9", nombre: "Episodio IX · El ascenso de Skywalker", sistemas: ["exegol"] }
  ]
};

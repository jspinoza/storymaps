/* Tatooine más allá del Episodio IV: lugares de otras películas y series, y qué pasó en cada uno.
   Independiente de cómo se dibuje. Las pruebas lo suman a los lugares de la historia que estén mostrando.
   "nuevos": lugares que el Episodio IV no usa. "otras": qué ocurre en cada lugar (también en los del Episodio IV) en otras obras.
   Orden de las obras: el de la cronología interna de la saga. */
window.TATOOINE = {
  obras: {
    ep1: "Episodio I · La amenaza fantasma", ep2: "Episodio II · El ataque de los clones", ep3: "Episodio III · La venganza de los Sith",
    kenobi: "Obi-Wan Kenobi (serie)", ep4: "Episodio IV · Una nueva esperanza", ep6: "Episodio VI · El retorno del Jedi",
    mando: "The Mandalorian", boba: "El libro de Boba Fett", ep9: "Episodio IX · El ascenso de Skywalker"
  },
  nuevos: [
    { id: "anchorhead", imgs: ["anchorhead.jpg"], nombre: "Anchorhead", nota: "El pueblo más cercano a la granja de los Lars." },
    { id: "tosche", imgs: ["tosche.jpg"], nombre: "Estación Tosche", nota: "Estación de energía y taller en las afueras de Anchorhead." },
    { id: "mendigo", imgs: ["mendigo.jpg"], nombre: "Cañón del Mendigo", nota: "Desfiladero angosto de los Yermos de Jundland." },
    { id: "tusken", imgs: ["tusken.jpg"], nombre: "Campamento tusken", nota: "Campamento de moradores de las arenas en los yermos." },
    { id: "bestine", nombre: "Bestine", nota: "Ciudad al norte. No aparece en las películas: viene de libros y juegos." },
    { id: "jabba", imgs: ["jabba.jpg", "barcaza.jpg"], nombre: "Palacio de Jabba", nota: "Antiguo monasterio convertido en fortaleza del hutt, al borde del Mar de Dunas." },
    { id: "carkoon", imgs: ["carkoon.jpg", "barcaza.jpg"], nombre: "Pozo de Carkoon", nota: "El foso donde vive el sarlacc, en pleno Mar de Dunas." },
    { id: "mosespa", imgs: ["mosespa.jpg"], nombre: "Mos Espa", nota: "Puerto espacial, uno de los más grandes del planeta." },
    { id: "arena", imgs: ["arena.jpg"], nombre: "Gran Arena de Mos Espa", nota: "Estadio y circuito de las carreras de vainas." },
    { id: "mospelgo", nombre: "Mos Pelgo · Freetown", nota: "Pueblo minero aislado, rebautizado Freetown." }
  ],
  /* Personajes de otras obras (los del Episodio IV están en sw-ep4.js). Cada visita de "otras" lleva al final quiénes aparecen. */
  personajes: { anakin: "Anakin Skywalker", quigon: "Qui-Gon Jinn", boba: "Boba Fett", fennec: "Fennec Shand", shmi: "Shmi Skywalker",
    reva: "Reva (Tercera Hermana)", rey: "Rey", din: "El Mandaloriano (Din Djarin)", cobb: "Cobb Vanth" },
  otras: {
    mosespa: [
      ["ep1", "Anakin vive aquí como esclavo de Watto. Qui-Gon Jinn lo conoce al buscar repuestos para la nave de la reina.", ["anakin", "quigon"]],
      ["ep2", "Anakin vuelve a buscar a su madre y Watto le cuenta que la vendió a Cliegg Lars.", ["anakin"]],
      ["boba", "Boba Fett gobierna la ciudad como daimio y la defiende del sindicato Pyke.", ["boba"]]
    ],
    arena: [["ep1", "Anakin gana la carrera de vainas de Boonta Eve y con ella su libertad.", ["anakin"]]],
    jabba: [
      ["ep6", "Leia, disfrazada, descongela a Han Solo. Luke mata al rancor y Jabba los condena al sarlacc.", ["leia", "han", "luke", "chewie", "c3po", "r2d2"]],
      ["mando", "Boba Fett y Fennec Shand matan a Bib Fortuna y toman el trono.", ["boba", "fennec"]],
      ["boba", "Es la sede de Boba Fett mientras gobierna el territorio de Jabba.", ["boba"]]
    ],
    carkoon: [
      ["ep6", "Batalla sobre la barcaza de Jabba: Leia estrangula a Jabba y Boba Fett cae al sarlacc.", ["leia", "luke", "han", "boba", "chewie"]],
      ["boba", "Boba Fett escapa del sarlacc y los jawas le quitan la armadura.", ["boba"]]
    ],
    tusken: [["ep2", "Shmi Skywalker muere en brazos de Anakin, que mata a toda la tribu.", ["anakin", "shmi"]]],
    granja: [
      ["ep2", "Anakin conoce a Cliegg, Owen y Beru, y entierra aquí a su madre.", ["anakin"]],
      ["ep3", "Obi-Wan entrega a Luke recién nacido a Owen y Beru.", ["obiwan", "luke"]],
      ["kenobi", "Obi-Wan vigila de lejos a Luke niño. Reva ataca la granja y Owen y Beru la defienden.", ["obiwan", "luke", "reva"]],
      ["ep9", "Rey entierra los sables de Luke y Leia y adopta el apellido Skywalker.", ["rey"]]
    ],
    anchorhead: [
      ["kenobi", "Los inquisidores llegan al pueblo buscando jedi y Reva amenaza a Owen Lars.", ["reva"]],
      ["ep4", "Luke lo nombra: desde aquí se consigue transporte a Mos Eisley.", ["luke"]]
    ],
    tosche: [
      ["ep4", "Luke quería venir a buscar convertidores de energía. En una escena eliminada se despide aquí de Biggs.", ["luke"]],
      ["boba", "Una banda de motoristas molesta a Camie y Fixer hasta que Boba Fett interviene.", ["boba"]]
    ],
    mendigo: [
      ["ep1", "Parte del circuito de la carrera de Boonta Eve.", ["anakin"]],
      ["ep4", "Luke cuenta que aquí cazaba ratas womp con su T-16.", ["luke"]],
      ["boba", "Din Djarin prueba su caza N-1 volando por el cañón.", ["din"]]
    ],
    moseisley: [
      ["mando", "Din Djarin llega al hangar 3-5 de Peli Motto y acepta un trabajo en la cantina.", ["din"]],
      ["boba", "Peli Motto y Din Djarin arman el caza N-1 en el hangar.", ["din"]]
    ],
    mospelgo: [
      ["mando", "El comisario Cobb Vanth, con la armadura de Boba Fett, y Din Djarin matan al dragón krayt junto a los tusken.", ["din", "cobb"]],
      ["boba", "Cad Bane hiere a Cobb Vanth. El pueblo se une a Boba Fett contra los Pyke.", ["cobb", "boba"]]
    ]
  }
};

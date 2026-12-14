/* Datos de la historia: Star Wars, Episodio IV.
   Son independientes de cómo se dibujen: todas las pruebas leen este mismo archivo.

   t = horas desde el inicio de la película. La película no da horas exactas:
   casi todos los tiempos son ESTIMADOS (campo "certeza").
   certeza: "canon" (se ve o se dice en la película) · "estimado" · "inferido"
   km: posición aproximada dentro de Tatooine, solo para calcular distancias (estimada). */

window.HISTORIA = {
  id: "sw-ep4",
  titulo: "Star Wars · Episodio IV",
  duracionH: 77,
  horaInicio: 10,                     // hora del día (estimada) en que parte la historia; mueve el día y la noche
  carpetaImg: "datos/img/sw-ep4/",   // imágenes de Wookieepedia, revisadas una a una contra la escena

  lugares: [
    // En Tatooine (aparecen en el diorama)
    { id: "dunas", imgs: ["dunas.webp"],     nombre: "Mar de Dunas",          en: "tatooine", km: [-150, 60],  nota: "Aquí cae la cápsula de escape." },
    { id: "canon", imgs: ["jundland.webp", "ev-reptador.webp"],     nombre: "Yermos de Jundland",    en: "tatooine", km: [-60, 20],   nota: "Cañones donde rondan jawas y moradores de las arenas." },
    { id: "granja", imgs: ["granja.webp", "ev-granja.webp"],    nombre: "Granja de los Lars",    en: "tatooine", km: [0, 0],      nota: "Granja de humedad donde vive Luke." },
    { id: "choza",     nombre: "Choza de Ben Kenobi",   en: "tatooine", km: [-90, -30],  nota: "Refugio de Obi-Wan en los yermos." },
    { id: "moseisley", imgs: ["moseisley.webp", "ev-moseisley.webp", "hangar94.webp"], nombre: "Mos Eisley",            en: "tatooine", km: [110, -40],  nota: "Puerto espacial. Cantina y hangar 94." },
    // Fuera de Tatooine (por ahora solo se nombran)
    { id: "tantive",   nombre: "Tantive IV (órbita)",   en: "espacio" },
    { id: "estrella",  nombre: "Estrella de la Muerte", en: "espacio" },
    { id: "halcon",    nombre: "Halcón Milenario (en viaje)", en: "espacio" },
    { id: "yavin",     nombre: "Yavin 4",               en: "espacio" }
  ],

  personajes: [
    { id: "luke",   nombre: "Luke Skywalker", color: "#7fb4ff" },
    { id: "obiwan", nombre: "Obi-Wan Kenobi", color: "#c9a26b" },
    { id: "leia",   nombre: "Leia Organa",    color: "#f4f1e8" },
    { id: "han",    nombre: "Han Solo",       color: "#e0b050" },
    { id: "chewie", nombre: "Chewbacca",      color: "#a8713e" },
    { id: "c3po",   nombre: "C-3PO",          color: "#f2c94c" },
    { id: "r2d2",   nombre: "R2-D2",          color: "#8fd3ff" },
    { id: "vader",  nombre: "Darth Vader", corto: "Vader",    color: "#ff5a4d" }
  ],

  eventos: [
    { t: 0,  lugar: "tantive",   titulo: "El Imperio captura el Tantive IV",        quienes: ["leia", "vader", "c3po", "r2d2"], certeza: "canon",
      relato: "Un destructor imperial alcanza la nave de Leia sobre Tatooine. Antes de ser capturada, ella esconde los planos de la Estrella de la Muerte en R2-D2." },
    { t: 1,  lugar: "dunas",     titulo: "La cápsula de escape cae en el desierto", quienes: ["c3po", "r2d2"], certeza: "canon",
      relato: "R2-D2 y C-3PO escapan en una cápsula y caen en el Mar de Dunas. El Imperio no dispara: no detecta formas de vida a bordo." },
    { t: 2,  lugar: "dunas",     titulo: "Los droides discuten y se separan",       quienes: ["c3po", "r2d2"], certeza: "canon",
      relato: "No se ponen de acuerdo en el rumbo: C-3PO se va por las dunas y R2-D2 hacia los cañones rocosos." },
    { t: 9,  lugar: "canon",     titulo: "Los jawas capturan a R2-D2",              quienes: ["r2d2"], certeza: "estimado",
      relato: "Al anochecer, en un cañón, los jawas aturden a R2-D2 y lo suben a su reptador de las arenas." },
    { t: 12, lugar: "canon",     titulo: "C-3PO sube al reptador de las arenas", img: "ev-reptador.webp",    quienes: ["c3po"], certeza: "estimado",
      relato: "C-3PO también termina en la bodega del reptador, donde se reencuentra con R2-D2." },
    { t: 24, lugar: "granja",    titulo: "Owen Lars compra los droides", img: "ev-jawas.webp",            quienes: ["luke", "c3po", "r2d2"], certeza: "estimado",
      relato: "Los jawas ofrecen sus droides en la granja. Owen Lars compra a C-3PO y, cuando otro droide falla, también a R2-D2." },
    { t: 30, lugar: "estrella",  titulo: "Vader interroga a Leia",                  quienes: ["leia", "vader"], certeza: "estimado",
      relato: "En la Estrella de la Muerte, Vader interroga a Leia para saber dónde está la base rebelde. Ella no cede." },
    { t: 31, lugar: "granja",     titulo: "Luke ve el mensaje de Leia",              quienes: ["luke", "r2d2", "c3po"], certeza: "estimado",
      relato: "Limpiando a R2-D2, Luke activa un trozo del holograma: «Ayúdame, Obi-Wan Kenobi. Eres mi única esperanza»." },
    { t: 31.5, lugar: "granja",   titulo: "Cena con Owen y Beru",                    quienes: ["luke"], certeza: "estimado",
      relato: "En la cena, Luke pregunta por Obi-Wan y pide irse a la academia este año. Owen quiere que se quede una cosecha más." },
    { t: 32, lugar: "granja",     titulo: "Luke mira ponerse los dos soles",         quienes: ["luke"], certeza: "estimado",
      relato: "Luke sale de la granja y se queda mirando cómo se ponen los dos soles de Tatooine." },
    { t: 35, lugar: "canon",      titulo: "R2-D2 escapa a buscar a Obi-Wan",         quienes: ["r2d2"], certeza: "estimado",
      relato: "Esa noche R2-D2 se va solo a buscar a Obi-Wan. Luke decide no seguirlo en la oscuridad por los moradores de las arenas." },
    { t: 43, lugar: "granja",     titulo: "Luke y C-3PO salen a buscar a R2-D2",     quienes: ["luke", "c3po"], certeza: "estimado",
      relato: "Antes de que su tío lo note, Luke sale con C-3PO en el deslizador a buscar a R2-D2." },
    { t: 44, lugar: "canon",      titulo: "Emboscada de los moradores; aparece Ben", img: "jundland.webp", quienes: ["luke", "c3po", "r2d2", "obiwan"], certeza: "estimado",
      relato: "Encuentran a R2-D2, pero los moradores de las arenas atacan y dejan a Luke inconsciente. Un grito los ahuyenta: es Ben Kenobi." },
    { t: 46, lugar: "choza",      titulo: "Ben entrega el sable y muestra el mensaje", quienes: ["luke", "obiwan", "c3po", "r2d2"], certeza: "estimado",
      relato: "Ben le cuenta a Luke que su padre fue un caballero jedi y le entrega su sable de luz. R2-D2 muestra el mensaje completo de Leia." },
    { t: 48, lugar: "canon",      titulo: "Encuentran el reptador arrasado",         quienes: ["luke", "obiwan", "c3po", "r2d2"], certeza: "estimado",
      relato: "En el camino encuentran el reptador de los jawas destruido. Ben nota que fueron soldados imperiales: buscaban a los droides." },
    { t: 50, lugar: "granja",     titulo: "Luke encuentra la granja incendiada", img: "ev-granja-incendiada.webp",     quienes: ["luke"], certeza: "estimado",
      relato: "Luke corre a casa y llega tarde: la granja arde y sus tíos están muertos." },
    { t: 52, lugar: "canon",      titulo: "Luke decide ir con Ben a Alderaan",       quienes: ["luke", "obiwan", "c3po", "r2d2"], certeza: "estimado",
      relato: "Ya no le queda nada en Tatooine: Luke vuelve con Ben y decide acompañarlo a Alderaan y aprender los caminos de la Fuerza." },
    { t: 53, lugar: "moseisley",  titulo: "Control imperial en Mos Eisley",          quienes: ["luke", "obiwan", "c3po", "r2d2"], certeza: "estimado",
      relato: "Al entrar a Mos Eisley los detiene un control imperial. Ben usa la Fuerza: «Estos no son los droides que buscan»." },
    { t: 54, lugar: "moseisley",  titulo: "Cantina: contratan a Han y Chewbacca", img: "ev-cantina-han.webp",    quienes: ["luke", "obiwan", "han", "chewie", "c3po", "r2d2"], certeza: "estimado",
      relato: "En la cantina, Ben contrata a Han Solo y Chewbacca para que los lleven a Alderaan en el Halcón Milenario." },
    { t: 54.5, lugar: "moseisley", titulo: "Han se enfrenta a Greedo",               quienes: ["han"], certeza: "estimado",
      relato: "Antes de irse, Han es encarado por Greedo, un cazarrecompensas de Jabba. Han le dispara por debajo de la mesa." },
    { t: 55, lugar: "halcon",     titulo: "El Halcón despega del hangar 94", img: "hangar94.webp",         quienes: ["luke", "obiwan", "han", "chewie", "c3po", "r2d2"], certeza: "estimado",
      relato: "Los soldados imperiales los descubren en el hangar 94. El Halcón despega bajo fuego y salta al hiperespacio." },
    { t: 61, lugar: "estrella",   titulo: "La Estrella de la Muerte destruye Alderaan", quienes: ["leia", "vader"], certeza: "estimado",
      relato: "Para obligar a Leia a hablar, Tarkin ordena destruir Alderaan con la Estrella de la Muerte." },
    { t: 65, lugar: "estrella",   titulo: "El Halcón es capturado",                  quienes: ["luke", "obiwan", "han", "chewie", "c3po", "r2d2"], certeza: "estimado",
      relato: "El Halcón sale del hiperespacio entre los restos de Alderaan y un rayo tractor lo arrastra a la Estrella de la Muerte." },
    { t: 67, lugar: "estrella",   titulo: "Rescate de Leia; Obi-Wan cae ante Vader", quienes: ["luke", "leia", "han", "chewie", "obiwan", "vader"], certeza: "estimado",
      relato: "Luke, Han y Chewbacca rescatan a Leia. Obi-Wan desactiva el rayo tractor y se deja vencer por Vader para que los demás escapen." },
    { t: 68, lugar: "halcon",     titulo: "Huida hacia Yavin",                       quienes: ["luke", "leia", "han", "chewie", "c3po", "r2d2"], certeza: "estimado",
      relato: "El Halcón escapa, pero lleva un rastreador: el Imperio lo sigue hasta la base rebelde." },
    { t: 72, lugar: "yavin",      titulo: "Llegada a la base rebelde",               quienes: ["luke", "leia", "han", "chewie", "c3po", "r2d2"], certeza: "estimado",
      relato: "Llegan a la base rebelde en la luna Yavin 4. Los planos que lleva R2-D2 revelan el punto débil de la estación." },
    { t: 76, lugar: "yavin",      titulo: "Batalla de Yavin: cae la Estrella de la Muerte", quienes: ["luke", "han", "chewie", "r2d2", "leia", "c3po"], certeza: "estimado",
      relato: "Luke dispara guiado por la Fuerza y destruye la Estrella de la Muerte. Han vuelve a tiempo para sacar a Vader del camino." }
  ],

  /* Dónde está cada personaje ANTES de su primer evento, y cambios que no son un evento. */
  presencias: [
    { quien: "luke",   t: -1, lugar: "granja" },
    { quien: "obiwan", t: -1, lugar: "choza" },
    { quien: "han",    t: -1, lugar: "moseisley" },
    { quien: "chewie", t: -1, lugar: "moseisley" },
    { quien: "leia",   t: -1, lugar: "tantive" },
    { quien: "vader",  t: -1, lugar: "tantive" },
    { quien: "c3po",   t: -1, lugar: "tantive" },
    { quien: "r2d2",   t: -1, lugar: "tantive" },
    { quien: "leia",   t: 3,  lugar: "estrella" },
    { quien: "vader",  t: 3,  lugar: "estrella" },
    { quien: "c3po",   t: 35, lugar: "granja" },
    { quien: "obiwan", t: 67.5, lugar: null }   // muere
  ]
};

/* Utilidades de consulta (las usan todas las pruebas) */
window.Historia = {
  /* Lugar de un personaje en el instante t (null = ya no está) */
  dondeEsta(h, quien, t) {
    let mejor = { t: -Infinity, lugar: undefined };
    for (const p of h.presencias) if (p.quien === quien && p.t <= t && p.t >= mejor.t) mejor = p;
    for (const e of h.eventos) if (e.quienes.includes(quien) && e.t <= t && e.t >= mejor.t) mejor = e;
    return mejor.lugar;
  },
  lugar(h, id) { return h.lugares.find(l => l.id === id); },
  /* En qué se mueve un grupo que va de un lugar a otro (null = a pie). Reglas de esta historia. */
  medio(h, quienes, de, a) {
    if (h.id !== "sw-ep4") return null;
    if (de === "tantive" && a === "dunas") return "capsula";
    if (de === "moseisley" && a === "halcon") return "halcon";
    if (quienes.includes("luke")) return "deslizador";
    if (de === "canon" && a === "granja") return "reptador";   // los jawas llevan a los droides a la granja
    return null;
  },
  /* Distancia en km entre dos lugares de Tatooine (null si alguno está fuera) */
  distancia(h, a, b) {
    const A = this.lugar(h, a), B = this.lugar(h, b);
    if (!A || !B || !A.km || !B.km) return null;
    return Math.round(Math.hypot(A.km[0] - B.km[0], A.km[1] - B.km[1]));
  },
  eventoActual(h, t) {
    let ev = null;
    for (const e of h.eventos) if (e.t <= t) ev = e;
    return ev;
  }
};

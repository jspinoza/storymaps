/* Hoth: lugares del terreno 3D (posición en la pintura hoth/mundo.png, u y v de 0 a 1) y lo que pasó en cada uno.
   Mismo formato que TATOOINE: "nuevos" son los lugares y "otras" las visitas (obra, texto, quiénes). */
window.HOTH = {
  obras: { ep5: "Episodio V · El Imperio contraataca" },
  personajes: { luke: "Luke Skywalker", han: "Han Solo", leia: "Leia Organa", chewie: "Chewbacca", c3po: "C-3PO", r2d2: "R2-D2",
    obiwan: "Obi-Wan Kenobi", vader: "Darth Vader", wedge: "Wedge Antilles", veers: "General Veers", piett: "Almirante Piett" },
  nuevos: [
    { id: "base", u: .5, v: .46, imgs: ["echo-base.jpg"], nombre: "Base Eco", nota: "Base secreta de la Alianza Rebelde, excavada dentro de un glaciar." },
    { id: "escudo", u: .49, v: .17, nombre: "Generador de escudo", nota: "Cubre la base con un escudo que impide el bombardeo desde la órbita." },
    { id: "canon", u: .69, v: .22, nombre: "Cañón de iones", nota: "Torre de defensa planetaria que protege la huida de los transportes." },
    { id: "batalla", u: .62, v: .09, imgs: ["at-at-walker.jpg", "snowspeeder.jpg"], nombre: "Campo de batalla", nota: "Llanura del norte con trincheras, donde los caminantes imperiales avanzan hacia la base." },
    { id: "cueva", u: .145, v: .54, imgs: ["wampa.jpg"], nombre: "Cueva del wampa", nota: "Guarida de hielo en las montañas del oeste." },
    { id: "llanuras", u: .5, v: .8, imgs: ["tauntaun.jpg"], nombre: "Llanuras de hielo", nota: "Glaciares abiertos al sur de la base, barridos por la ventisca nocturna." },
    { id: "grietas", u: .89, v: .43, imgs: ["hoth.jpg"], nombre: "Campo de grietas", nota: "Grietas profundas y un lago congelado al este de la base." }
  ],
  otras: {
    base: [["ep5", "Los rebeldes se esconden aquí hasta que una sonda imperial los descubre. Evacuan en transportes y el Halcón Milenario escapa en el último momento.", ["leia", "han", "chewie", "c3po", "luke", "r2d2"]]],
    escudo: [["ep5", "El Imperio no puede bombardear la base por el escudo, así que ataca por tierra para destruir el generador.", ["vader", "veers"]]],
    canon: [["ep5", "Sus disparos inutilizan a los destructores estelares en órbita y abren paso a los transportes rebeldes.", ["leia"]]],
    batalla: [["ep5", "Los deslizadores de nieve enfrentan a los caminantes. Wedge derriba uno enredándole las patas con un cable y Luke destruye otro con una granada.", ["luke", "wedge", "veers"]]],
    cueva: [["ep5", "Un wampa ataca a Luke y lo arrastra a su cueva. Luke escapa recuperando su sable de luz con la Fuerza.", ["luke"]]],
    llanuras: [["ep5", "Perdido en la ventisca, Luke ve a Obi-Wan, que le dice que vaya a Dagobah. Han lo encuentra y lo salva del frío.", ["luke", "han", "obiwan"]]]
  },
  ruta: ["base", "cueva", "llanuras", "escudo", "canon", "batalla", "grietas"]
};

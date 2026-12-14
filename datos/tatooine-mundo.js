/* Plano del mundo de Tatooine (borrador para corregir). Todas las posiciones son ESTIMADAS: no existe un mapa oficial con distancias.
   Lo único que se respeta de las fuentes: Anchorhead queda al sur de Mos Eisley y los Yermos de Jundland están entre el Mar de Dunas y Anchorhead.
   km: [este, norte] desde la Granja de los Lars. El mundo dibujable mide 900 × 600 km (x de -450 a 450, y de -300 a 300).
   Niveles de zoom: 0 planeta · 1 región (teselas de 300 × 200 km: columnas A-C, filas 1-3) · 2 comarca (150 × 100 km) · 3 lugar. */
window.MUNDO = {
  extension: { x: [-450, 450], y: [-300, 300], tesela: [300, 200] },
  zonas: [
    { id: "jundland", nombre: "Yermos de Jundland", km: [-60, 25], radio: 60 },
    { id: "mardunas", nombre: "Mar de Dunas", km: [-240, -60], radio: 150 },
    { id: "mesra", nombre: "Meseta de Mesra", km: [60, 90], radio: 70 },
    { id: "dunasnorte", nombre: "Mar de Dunas del Norte", km: [-200, 230], radio: 110 }
  ],
  lugares: [
      {
          "id": "granja",
          "nombre": "Granja de los Lars",
          "km": [
              0,
              0
          ],
          "tesela": "B2",
          "fuente": "Ep. IV",
          "estado": "existe",
          "aGranja": 0
      },
      {
          "id": "anchorhead",
          "nombre": "Anchorhead",
          "km": [
              18,
              6
          ],
          "tesela": "B2",
          "fuente": "Ep. IV (mencionado)",
          "estado": "nuevo",
          "aGranja": 19
      },
      {
          "id": "tosche",
          "nombre": "Estación Tosche",
          "km": [
              21,
              3
          ],
          "tesela": "B2",
          "fuente": "Ep. IV (escena eliminada)",
          "estado": "nuevo",
          "aGranja": 21
      },
      {
          "id": "moseisley",
          "nombre": "Mos Eisley",
          "km": [
              55,
              103
          ],
          "tesela": "B1",
          "fuente": "Ep. IV",
          "estado": "existe",
          "aGranja": 117
      },
      {
          "id": "choza",
          "nombre": "Choza de Ben Kenobi",
          "km": [
              -88,
              35
          ],
          "tesela": "B2",
          "fuente": "Ep. IV",
          "estado": "existe",
          "aGranja": 95
      },
      {
          "id": "canon",
          "nombre": "Yermos de Jundland (reptador)",
          "km": [
              -45,
              12
          ],
          "tesela": "B2",
          "fuente": "Ep. IV",
          "estado": "existe",
          "aGranja": 47
      },
      {
          "id": "mendigo",
          "nombre": "Cañón del Mendigo",
          "km": [
              -30,
              48
          ],
          "tesela": "B2",
          "fuente": "Ep. I y IV (mencionado)",
          "estado": "nuevo",
          "aGranja": 57
      },
      {
          "id": "tusken",
          "nombre": "Campamento tusken",
          "km": [
              -120,
              80
          ],
          "tesela": "B2",
          "fuente": "Ep. II",
          "estado": "nuevo",
          "aGranja": 144
      },
      {
          "id": "dunas",
          "nombre": "Mar de Dunas (cápsula)",
          "km": [
              -150,
              -60
          ],
          "tesela": "B2",
          "fuente": "Ep. IV",
          "estado": "existe",
          "aGranja": 162
      },
      {
          "id": "carkoon",
          "nombre": "Pozo de Carkoon (Sarlacc)",
          "km": [
              -330,
              -120
          ],
          "tesela": "A3",
          "fuente": "Ep. VI",
          "estado": "nuevo",
          "aGranja": 351
      },
      {
          "id": "jabba",
          "nombre": "Palacio de Jabba",
          "km": [
              -260,
              170
          ],
          "tesela": "A1",
          "fuente": "Ep. VI",
          "estado": "nuevo",
          "aGranja": 311
      },
      {
          "id": "bestine",
          "nombre": "Bestine",
          "km": [
              -90,
              215
          ],
          "tesela": "B1",
          "fuente": "libros y juegos",
          "estado": "nuevo",
          "aGranja": 233
      },
      {
          "id": "mosespa",
          "nombre": "Mos Espa",
          "km": [
              420,
              255
          ],
          "tesela": "C1",
          "fuente": "Ep. I",
          "estado": "nuevo",
          "aGranja": 491
      },
      {
          "id": "arena",
          "nombre": "Arena de carreras de vainas",
          "km": [
              445,
              235
          ],
          "tesela": "C1",
          "fuente": "Ep. I",
          "estado": "nuevo",
          "aGranja": 503
      },
      {
          "id": "mospelgo",
          "nombre": "Mos Pelgo / Freetown",
          "km": [
              300,
              -250
          ],
          "tesela": "C3",
          "fuente": "The Mandalorian",
          "estado": "nuevo",
          "aGranja": 391
      }
  ]
};

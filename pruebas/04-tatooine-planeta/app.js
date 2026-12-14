/* Prueba 04 · Tatooine, el planeta: la región vista desde muy arriba, como en Google Earth (imagen hecha con ChatGPT).
   Los lugares quedan lejos unos de otros, con la escala real; nubes de polvo que pasan con su sombra. Datos: datos/sw-ep4.js. */
const H = window.HISTORIA, Q = window.Historia;
const ANCHO = 1536, ALTO = 1024;
const IMG = "../../" + H.carpetaImg;

/* Dónde cae cada lugar en ESTA imagen (píxeles de la imagen). Es lo único atado al dibujo. */
const POS = {
  moseisley: { x: 1232, y: 160 },
  choza:     { x: 236,  y: 120 },
  dunas:     { x: 640,  y: 860 },
  canon:     { x: 1150, y: 480 },
  granja:    { x: 192,  y: 478 }
};

/* Caminos pintados en ESTA imagen (píxeles): tramos entre lugares y cruces (c1, c2). Los viajes y la ruta los siguen. */
const CRUCES = { c1: { x: 330, y: 540 }, c2: { x: 760, y: 410 } };
const CAMINOS = {
  "choza-granja": [[262, 190], [300, 240], [330, 270], [300, 330], [240, 400], [215, 440]],
  "granja-c1": [[230, 505], [280, 520]],
  "c1-dunas": [[380, 590], [440, 640], [540, 720], [585, 790], [610, 830]],
  "c1-c2": [[420, 520], [520, 490], [640, 455], [700, 430]],
  "c2-moseisley": [[820, 370], [880, 300], [960, 230], [1060, 175], [1150, 160]],
  "c2-canon": [[850, 430], [960, 450], [1060, 470]]
};
/* Lugares de otras películas y series (datos/tatooine-lugares.js): se suman a los de la historia y quedan en el territorio ampliado.
   Las posiciones salen de dónde quedó pintado cada uno en alrededor2.jpg (o, sin pintura propia, de su vecindad). */
const OTROS = {
  jabba: { x: -1376, y: -800 }, bestine: { x: 776, y: -1000 }, mosespa: { x: 2800, y: -760 }, arena: { x: 3390, y: -790 },
  carkoon: { x: -1264, y: 1812 }, mospelgo: { x: 3020, y: 1880 },
  anchorhead: { x: 311, y: 530 }, tosche: { x: 414, y: 602 }, mendigo: { x: 1000, y: 650 }, tusken: { x: 1810, y: 200 }
};
const T2 = window.TATOOINE || { nuevos: [], otras: {}, obras: {} };
T2.nuevos.forEach(l => { if (OTROS[l.id] && !Q.lugar(H, l.id)) { H.lugares.push({ ...l, en: "tatooine" }); POS[l.id] = OTROS[l.id]; } });
const nodo = id => POS[id] || CRUCES[id];
/* Puntos del camino entre dos lugares del mapa (la red es un árbol: hay un solo camino). */
function ruta(a, b) {
  const buscar = (n, previo, hasta) => {
    if (n === hasta) return [n];
    for (const k in CAMINOS) { const [x, y] = k.split("-"), sig = x === n ? y : y === n ? x : null;
      if (sig && sig !== previo) { const r = buscar(sig, n, hasta); if (r) return [n, ...r]; } }
  };
  const nodos = buscar(a, null, b); if (!nodos) return [POS[a], POS[b]];
  const pts = [nodo(a)];
  for (let i = 1; i < nodos.length; i++) {
    const ida = CAMINOS[nodos[i - 1] + "-" + nodos[i]], tramo = ida || [...CAMINOS[nodos[i] + "-" + nodos[i - 1]]].reverse();
    pts.push(...tramo.map(([x, y]) => ({ x, y })), nodo(nodos[i]));
  }
  return pts;
}
/* Cuadros de animación que recorren una lista de puntos a velocidad pareja. dx, dy desplazan (en píxeles del mapa). */
function porElCamino(pts, dx = 0, dy = 0) {
  const largo = [0]; for (let i = 1; i < pts.length; i++) largo.push(largo[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = largo.at(-1) || 1;
  return { total, cuadros: pts.map((p, i) => ({ left: (p.x + dx) / ANCHO * 100 + "%", top: (p.y + dy) / ALTO * 100 + "%", offset: largo[i] / total })) };
}

/* Recortes redibujados en alta definición (detalle/<lugar>.png): zona del mapa que cubre cada uno, en píxeles. */
/* Sectores del mapa repintados en alta definición (detalle/<id>.jpg): [id, x, y, ancho, alto, [fundido izq, arriba, der, abajo en %]].
   Se traslapan y se funden en los bordes que comparten; el orden importa (el último queda encima). */
const SECTORES = [
  ["NW", 0, 0, 832, 555, [0, 0, 0, 0]],
  ["SW", 0, 469, 832, 555, [0, 13, 0, 0]],
  ["SE", 704, 469, 832, 555, [12, 7, 0, 0]],
  ["NE", 768, 0, 768, 512, [7, 0, 0, 7]],
  ["anchorhead", 0, 256, 768, 512, [0, 10, 10, 10]]
];

/* Lugares del territorio ampliado repintados de cerca (detalle/<id>.jpg): [id, x, y, ancho, alto] en píxeles del mapa.
   Van fuera del mapa central, sobre los anillos, y aparecen al acercarse igual que los sectores. */
const FUERA_HD = [
  ["mosespa", 2332, -1292, 1536, 1024], ["jabba", -2144, -1312, 1536, 1024], ["bestine", 8, -1408, 1536, 1024],
  ["carkoon", -2032, 1300, 1536, 1024], ["mospelgo", 2332, 1288, 1536, 1024], ["tusken", 768, -132, 1536, 1024]
];
const $ = id => document.getElementById(id);
const escena = $("escena"), mapa = $("mapa");
let vista = { x: 0, y: 0, z: 1 }, zMin = .3, zMax = 5, zLejos = 1;
let ahora = 0, seleccionado = "luke", lugarAbierto = null, reproduciendo = null;
const FIGURAS = new Set();       // ids de personajes y vehículos con ilustración en figuras/<id>.png (vacío: aún no hay)
/* Personajes diminutos sobre el mapa: [alto, ancho, color del cuerpo, color de la cabeza], en píxeles de la imagen. */
const MINI = { luke: [12, 5, "#efe6d0", "#d9b25a"], obiwan: [12, 5.4, "#7a5a3c", "#e8e2d4"], han: [12.6, 5, "#2a2a30", "#5a3a24"],
  chewie: [15, 6, "#8a5a30", "#9a683a"], c3po: [12, 4.8, "#e8b93a", "#f7d560"], r2d2: [7.5, 5.4, "#eef2f5", "#9fb4c8"] };
const enCamino = new Set();      // quienes van viajando: no se dibujan en el lugar hasta llegar
let oscuro = 0, previo = null;   // cuánta noche hay (0 a 1) y dónde estaba cada uno en el dibujo anterior

/* Vida del mapa (píxeles de la imagen). Luces que se encienden de noche y humo desde cierto momento de la historia. */
const LUCES = [[1195, 150], [1230, 168], [1270, 160], [1215, 180], [192, 472], [236, 110], [1150, 480, 48]];   // el tercer número: se apaga a esa hora
const HUMO = [{ x: 192, y: 470, desde: 50 }, { x: 1150, y: 472, desde: 48 }];   // granja incendiada · reptador arrasado

/* ---------- Cámara: arrastrar, rueda, pellizco ---------- */
/* La cámara no sale del mapa: si el mapa es más chico que la pantalla se centra; si es más grande, se detiene en sus bordes
   (así un lugar cercano a la orilla no deja media pantalla vacía). Abajo se descuenta la línea de tiempo. */
/* Territorio pintado alrededor del mapa (alrededor.jpg): cuánto se extiende hacia cada lado, en píxeles del mapa. */
const BORDE = { x: ANCHO * 1.5, y: ALTO * 1.5 };
/* Alto libre para el mapa: la pantalla menos la línea de tiempo (que en el teléfono es más alta). */
const altoLibre = () => { const t = ($("tiempo") && $("tiempo").offsetHeight) || 82;
  document.documentElement.style.setProperty("--alto-tiempo", t + "px");      // los paneles y botones del teléfono se apoyan encima
  return innerHeight - t - 28; };
function limitar() {
  const w = innerWidth, h = altoLibre(), z = vista.z;
  vista.x = (ANCHO + 2 * BORDE.x) * z <= w ? (w - ANCHO * z) / 2 : Math.min(BORDE.x * z, Math.max(w - (ANCHO + BORDE.x) * z, vista.x));
  vista.y = (ALTO + 2 * BORDE.y) * z <= h ? (h - ALTO * z) / 2 : Math.min(BORDE.y * z, Math.max(h - (ALTO + BORDE.y) * z, vista.y));
}
function aplicar(suave) {
  limitar();
  mapa.classList.toggle("suave", !!suave);
  mapa.style.transform = `translate(${vista.x}px, ${vista.y}px) scale(${vista.z})`;
  /* Los rótulos van en una capa aparte, sin escalar (solo se mueve y cambia de tamaño): así el texto se dibuja nítido a cualquier zoom. */
  const capa = $("puntos");
  capa.classList.toggle("suave", !!suave);
  capa.style.transform = `translate(${vista.x}px, ${vista.y}px)`;
  capa.style.width = ANCHO * vista.z + "px"; capa.style.height = ALTO * vista.z + "px";
  escena.classList.toggle("lejos", vista.z < zLejos);
  mapa.classList.toggle("cerca", vista.z > zLejos * 1.25);
}
function encuadrar(suave) {
  const w = innerWidth, h = altoLibre();
  const z = Math.min(w / ANCHO, h / ALTO) * (w < 640 || innerHeight < 480 ? .8 : .96);   // en el teléfono, más margen para que los rótulos de la orilla no se corten
  zMin = Math.min(w / (ANCHO + 2 * BORDE.x), h / (ALTO + 2 * BORDE.y)) * .92; zLejos = z * 1.35;
  vista = { z, x: (w - ANCHO * z) / 2, y: (h - ALTO * z) / 2 };
  aplicar(suave);
}
function zoomEn(px, py, factor, suave) {
  const z = Math.min(zMax, Math.max(zMin, vista.z * factor));
  const k = z / vista.z;
  vista = { z, x: px - (px - vista.x) * k, y: py - (py - vista.y) * k };
  aplicar(suave);
}
function irA(id) {
  const p = POS[id]; if (!p) return;
  const cabe = Math.min(innerWidth / ANCHO, innerHeight / ALTO);
  /* Los lugares del territorio ampliado están pintados con menos resolución: se encuadran desde más lejos para que no se vean borrosos. */
  const fuera = (p.x < 0 || p.y < 0 || p.x > ANCHO || p.y > ALTO) && !FUERA_HD.some(([, x, y, w, h]) => p.x > x && p.x < x + w && p.y > y && p.y < y + h);
  const z = fuera ? cabe * .95 : Math.min(zMax, Math.max(vista.z, 2 * cabe));
  vista = { z, x: innerWidth / 2 - p.x * z, y: altoLibre() * .55 - p.y * z };
  aplicar(true);
}

const dedos = new Map(); let pellizco = 0, movido = false;
escena.addEventListener("pointerdown", e => {
  if (e.target.closest(".etiqueta, .token")) return;
  dedos.set(e.pointerId, e); movido = false;
  escena.setPointerCapture(e.pointerId); escena.classList.add("arrastrando");
});
escena.addEventListener("pointermove", e => {
  const antes = dedos.get(e.pointerId); if (!antes) return;
  if (dedos.size === 1) {
    vista.x += e.clientX - antes.clientX; vista.y += e.clientY - antes.clientY; movido = true; aplicar();
  }
  dedos.set(e.pointerId, e);
  if (dedos.size === 2) {
    const [a, b] = [...dedos.values()];
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    /* Seguir juntando los dedos con el mapa ya entero a la vista lleva al planeta, igual que la rueda. */
    if (pellizco && d < pellizco && vista.z <= zMin * 1.001 && G()) { alejando += pellizco - d;
      if (alejando > 70) { alejando = 0; dedos.clear(); pellizco = 0; escena.classList.remove("arrastrando"); cerrarFicha(); G().entrar(); return; } }
    if (pellizco) zoomEn((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, d / pellizco);
    pellizco = d;
  }
});
const soltar = e => { dedos.delete(e.pointerId); pellizco = 0; if (!dedos.size) escena.classList.remove("arrastrando"); };
escena.addEventListener("pointerup", soltar); escena.addEventListener("pointercancel", soltar);
/* Seguir alejándose cuando el mapa ya está entero a la vista lleva al planeta (globo.js). */
let alejando = 0;
const G = () => window.GLOBO;
escena.addEventListener("wheel", e => { e.preventDefault();
  if (e.deltaY > 0 && vista.z <= zMin * 1.001 && G()) { alejando += e.deltaY; if (alejando > 140) { alejando = 0; cerrarFicha(); G().entrar(); } return; }
  alejando = 0; zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * .0016)); }, { passive: false });
window.alVolverDelGlobo = () => encuadrar();
escena.addEventListener("dblclick", e => zoomEn(e.clientX, e.clientY, 1.8, true));
const enOrbita = () => G() && G().activo;
$("mas").onclick = () => enOrbita() ? G().zoom(1 / 1.5) : zoomEn(innerWidth / 2, innerHeight / 2, 1.5, true);
$("menos").onclick = () => { if (enOrbita()) return G().zoom(1.5);
  if (vista.z <= zMin * 1.001 && G()) { cerrarFicha(); return G().entrar(); }
  zoomEn(innerWidth / 2, innerHeight / 2, 1 / 1.5, true); };
$("todo").onclick = () => { if (enOrbita()) return G().bajar(); cerrarFicha(); encuadrar(true); };
$("planeta").onclick = () => { if (!G()) return; if (enOrbita()) return G().bajar(); cerrarFicha(); G().entrar(); };
addEventListener("resize", () => encuadrar());

/* ---------- Dibujo ---------- */
const inicial = p => p.nombre.replace(/[^A-Z0-9]/g, "").slice(0, 2) || p.nombre[0];
const hora = t0 => { const t = t0 + (H.horaInicio || 0); const d = Math.floor(t / 24) + 1, h = Math.floor(t % 24), m = Math.round((t % 1) * 60); return [`Día ${d}`, `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`]; };
const token = (p, extra = "") => `<span class="token ${extra}" style="background:${p.color}" title="${p.nombre}">${inicial(p)}</span>`;

function crearPuntos() {
  /* Sectores en alta definición: cada uno es el mismo pedazo de planeta.jpg repintado más de cerca (ver SECTORES). */
  $("detalles").innerHTML = SECTORES.map(([id, x, y, w, h, [l, t, r, b]]) => {
    const funde = `linear-gradient(90deg, transparent, #000 ${l}% ${100 - r}%, transparent), linear-gradient(transparent, #000 ${t}% ${100 - b}%, transparent)`;
    return `<img src="detalle/${id}.jpg" alt="" onerror="this.remove()" style="left:${x / ANCHO * 100}%; top:${y / ALTO * 100}%; width:${w / ANCHO * 100}%; height:${h / ALTO * 100}%; -webkit-mask:${funde}; -webkit-mask-composite:source-in; mask:${funde}; mask-composite:intersect">`; }).join("");
  $("detallesFuera").innerHTML = FUERA_HD.map(([id, x, y, w, h]) =>
    `<img src="detalle/${id}.jpg" alt="" draggable="false" onerror="this.remove()" style="left:${x / ANCHO * 100}%; top:${y / ALTO * 100}%; width:${w / ANCHO * 100}%; height:${h / ALTO * 100}%">`).join("");
  $("puntos").innerHTML = Object.entries(POS).map(([id, p]) => `
    <div class="punto ${OTROS[id] ? "otra" : ""}" data-id="${id}" style="left:${p.x / ANCHO * 100}%; top:${p.y / ALTO * 100}%">
      <div class="fichas"></div>
      <button class="etiqueta"><span class="rotulo">${Q.lugar(H, id).nombre}</span></button>
    </div>`).join("");
  $("puntos").onclick = e => {
    const tk = e.target.closest(".token"); if (tk) { seleccionar(tk.dataset.q); return; }
    const pt = e.target.closest(".punto"); if (pt) abrirFicha(pt.dataset.id);
  };
  $("minis").innerHTML = H.personajes.filter(p => MINI[p.id]).map(p => { const [h, w, c, k] = MINI[p.id];
    return `<span class="mini fuera" data-q="${p.id}" style="--h:${h}px; --w:${w}px; --c:${c}; --k:${k}"><b></b><i></i></span>`; }).join("");
  $("hitos").innerHTML = H.eventos.map((e, i) =>
    `<button class="hito ${POS[e.lugar] ? "aqui" : ""}" data-i="${i}" style="left:${e.t / H.duracionH * 100}%" title="${e.titulo}"></button>`).join("");
  $("hitos").onclick = e => { const b = e.target.closest(".hito"); if (b) irAlMomento(H.eventos[b.dataset.i].t, true); };
  $("t").max = H.duracionH;
  $("subtitulo").textContent = H.titulo;
}

function pintar() {
  G() && G().poner(ahora);
  const donde = {}; H.personajes.forEach(p => donde[p.id] = Q.dondeEsta(H, p.id, ahora));
  if (previo) {                                                // los que cambian juntos de lugar viajan juntos
    const grupos = {};
    H.personajes.forEach(p => { const a = previo[p.id], b = donde[p.id]; if (a !== b) (grupos[a + ">" + b] ||= { a, b, quienes: [] }).quienes.push(p); });
    Object.values(grupos).forEach(g => viajar(g.quienes, g.a, g.b));
  }
  previo = donde;
  const fila = {};                                             // cada uno se para junto a los demás, a los pies del lugar
  document.querySelectorAll("#minis .mini[data-q]").forEach(m => {
    const l = donde[m.dataset.q], P = POS[l];
    m.classList.toggle("fuera", !P || m.dataset.oculto === "1");
    if (!P) { m.style.setProperty("--viaje", "0s"); return; }
    const i = fila[l] = (fila[l] ?? -1) + 1;
    m.style.left = (P.x - 14 + i * 9) / ANCHO * 100 + "%"; m.style.top = (P.y + 12 + (i % 2) * 5) / ALTO * 100 + "%";
  });

  // Fichas de personajes sobre cada lugar
  document.querySelectorAll(".punto").forEach(pt => {
    const aqui = H.personajes.filter(p => donde[p.id] === pt.dataset.id);
    const html = aqui.filter(p => !enCamino.has(p.id)).map(p => figura(p, p.id === seleccionado ? "sel" : "")).join("");
    const caja = pt.querySelector(".fichas"); if (caja.dataset.h !== html) { caja.innerHTML = html; caja.dataset.h = html; }
    pt.classList.toggle("activo", pt.dataset.id === lugarAbierto);
    pt.classList.toggle("ocupado", aqui.length > 0);
  });

  // Lista «¿Dónde está cada uno?»
  $("lista").innerHTML = H.personajes.map(p => {
    const l = donde[p.id], lugar = l && Q.lugar(H, l);
    const texto = l === null ? "Ya no está" : lugar ? lugar.nombre : "—";
    return `<li class="${POS[l] ? "" : "fuera"}"><button data-q="${p.id}" title="${p.nombre} · ${texto}" class="${p.id === seleccionado ? "sel" : ""}">
      ${token(p)}<b>${p.nombre}</b><small>${texto}${lugar && !POS[l] ? " · fuera del mapa" : ""}</small></button></li>`;
  }).join("");

  // Distancias desde el personaje seleccionado
  const sel = H.personajes.find(p => p.id === seleccionado);
  let txt = "";
  if (sel) {
    const cerca = H.personajes.filter(p => p.id !== sel.id).map(p => ({ p, d: Q.distancia(H, donde[sel.id], donde[p.id]) })).filter(o => o.d !== null);
    txt = cerca.length
      ? `Desde <b>${sel.nombre}</b>: ` + cerca.map(o => `${o.p.nombre.split(" ")[0]} ${o.d === 0 ? "<b>junto a él</b>" : `a <b>~${o.d} km</b>`}`).join(" · ") + ". <i>Distancias estimadas.</i>"
      : `<b>${sel.nombre}</b> no está en Tatooine en este momento.`;
  }
  $("distancias").innerHTML = txt;
  const ls = sel && donde[sel.id], lugarSel = ls && Q.lugar(H, ls);
  $("resumen").hidden = !sel;
  if (sel) $("resumen").innerHTML = `<b>${sel.nombre}</b> · ${ls === null ? "ya no está" : lugarSel.nombre}<br>${txt.replace(/^Desde <b>.*?<\/b>: /, "")}`;

  // Ruta recorrida por el seleccionado dentro del mapa
  let d = "";
  if (sel) {
    const pasos = [...H.presencias.filter(x => x.quien === sel.id), ...H.eventos.filter(e => e.quienes.includes(sel.id))]
      .filter(x => x.t <= ahora).sort((a, b) => a.t - b.t).map(x => x.lugar);
    let ultimo = null;
    for (const l of pasos) {
      if (!POS[l]) { ultimo = null; continue; }
      if (l === ultimo) continue;
      d += ultimo ? ruta(ultimo, l).slice(1).map(p => `L${p.x} ${p.y} `).join("") : `M${POS[l].x} ${POS[l].y} `;
      ultimo = l;
    }
  }
  $("rutas").innerHTML = d ? `<path d="${d}" stroke="${sel.color}"/>` : "";

  ambiente();

  // Línea de tiempo
  const ev = Q.eventoActual(H, ahora), [dia, hh] = hora(ahora);
  $("evento").innerHTML = ev ? `${ev.titulo}<small>${Q.lugar(H, ev.lugar).nombre} · ${ev.certeza}</small>` : "";
  $("relato").textContent = ev && ahora - ev.t < 1 ? ev.relato || "" : "";
  const otros = {};                                            // a la misma hora, en otros lugares
  H.personajes.forEach(p => { const l = donde[p.id]; if (l && (!ev || l !== ev.lugar)) (otros[l] ||= []).push(p); });
  $("mientras").innerHTML = Object.entries(otros).map(([l, ps]) => {
    const ult = H.eventos.filter(e => e.lugar === l && e.t <= ahora && ps.some(p => e.quienes.includes(p.id))).pop();
    return `<i>${ps.map(p => p.corto || p.nombre.split(" ")[0]).join(", ")}</i> en ${Q.lugar(H, l).nombre}${ult ? ` («${ult.titulo}», hace ${Math.round(ahora - ult.t)} h)` : ""}`;
  }).join(" · ").replace(/^/, m => Object.keys(otros).length ? "<b>Mientras tanto:</b> " : "");
  $("avance").style.width = ahora / H.duracionH * 100 + "%";
  document.querySelectorAll(".hito").forEach(b => b.classList.toggle("pasado", H.eventos[b.dataset.i].t <= ahora));
  $("reloj").innerHTML = `<b>${hh}</b><small>${dia} · estimado</small>`;
  $("t").value = ahora;
}

/* Día y noche según la hora de la historia: los soles cruzan el cielo y el mapa se oscurece. */
function ambiente() {
  const h = (ahora + (H.horaInicio || 0)) % 24;
  const arco = (h - 6) / 12;                                   // 0 = amanecer, 1 = atardecer
  const alto = Math.sin(arco * Math.PI);                       // altura de los soles: <0 bajo el horizonte
  const paso = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const dia = paso(-.3, .4, alto);                             // 0 noche cerrada, 1 pleno día
  const dorado = Math.max(0, 1 - Math.abs(alto - .12) / .4);   // luz dorada al salir y al ponerse
  const r = document.documentElement.style;
  r.setProperty("--luz", (.62 + .38 * dia).toFixed(3));
  r.setProperty("--sat", (.8 + .2 * dia + .25 * dorado).toFixed(3));
  r.setProperty("--noche", (.5 * (1 - dia)).toFixed(3));
  r.setProperty("--cielo-luz", (.4 + .6 * dia).toFixed(3));                        // el fondo se oscurece de noche
  oscuro = 1 - dia;
  r.setProperty("--estrellas", (.15 + .85 * oscuro).toFixed(2));
}

/* Miniatura del personaje sobre el mapa (o su ficha con iniciales si no tiene dibujo). */
function figura(p, extra = "") {
  if (!FIGURAS.has(p.id)) return token(p, extra).replace("<span", `<span data-q="${p.id}"`);
  return `<span class="token fig ${extra}" data-q="${p.id}" style="--c:${p.color}" title="${p.nombre}"><img src="figuras/${p.id}.png" alt="${p.nombre}" draggable="false"></span>`;
}

/* Un grupo cambia de lugar: cruza el mapa en su vehículo (deslizador, reptador…) o a pie.
   Si viene de fuera del mapa baja del cielo; si se va, despega. Mientras viaja, la reproducción espera. */
function viajar(quienes, a, b) {
  const A = POS[a], B = POS[b], capa = $("puntos");
  if ((!A && !B) || capa.querySelectorAll(".viaje").length > 6 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const medio = Q.medio(H, quienes.map(p => p.id), a, b);
  if (!medio && !(A && B)) return;                             // sin vehículo no se entra ni se sale del mapa
  const de = A || { x: B.x - 260, y: B.y - 560 }, hasta = B || { x: A.x + 260, y: A.y - 560 };
  const pc = o => ({ left: o.x / ANCHO * 100 + "%", top: o.y / ALTO * 100 + "%" });
  const el = document.createElement("div");
  el.className = "viaje " + (medio || "apie") + (hasta.x < de.x ? " izq" : "");
  el.innerHTML = (FIGURAS.has(medio) ? `<div class="quienes">${quienes.map(p => `<i style="background:${p.color}"></i>`).join("")}</div>` : "") +
    (FIGURAS.has(medio) ? `<img class="medio" src="figuras/${medio}.png" alt="">` : quienes.map(p => FIGURAS.has(p.id) ? `<img src="figuras/${p.id}.png" alt="">` : token(p)).join(""));
  capa.append(el);
  quienes.forEach(p => enCamino.add(p.id));
  const pts = A && B ? ruta(a, b) : [de, hasta];
  const { total, cuadros } = porElCamino(pts), ms = Math.min(5200, 900 + total * 3.2);
  const minis = quienes.map(p => document.querySelector(`#minis .mini[data-q="${p.id}"]`)).filter(Boolean);
  minis.forEach(m => m.style.setProperty("--viaje", "0s"));
  if (A && B && medio === "deslizador") {                      // van dentro del deslizador: una sola pieza que flota
    minis.forEach(m => m.dataset.oculto = "1");
    const n = document.createElement("span"); n.className = "mini nave" + (hasta.x < de.x ? " izq" : "");
    n.style.cssText = "--c:#c98f6a; --k:#efe6d0"; n.innerHTML = "<b></b><i></i>"; $("minis").append(n);
    n.animate(porElCamino(pts, 0, 6).cuadros, { duration: ms }).onfinish = () => { n.remove(); minis.forEach(x => x.dataset.oculto = ""); pintar(); };
  } else if (A && B) minis.forEach((m, i) => m.animate(porElCamino(pts, (i - (minis.length - 1) / 2) * 8, 4).cuadros, { duration: ms }));   // a pie, en fila
  cuadros[0].opacity = A ? 1 : 0; cuadros.at(-1).opacity = B ? 1 : 0;
  if (cuadros.length === 2) cuadros.splice(1, 0, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 });
  el.animate(cuadros, { duration: ms }).onfinish = () => { el.remove(); quienes.forEach(p => enCamino.delete(p.id)); pintar(); };
}

/* Arena al viento, luces nocturnas y humo, dibujados en un lienzo sobre la isla. */
function vida() {
  $("estrellas").innerHTML = Array.from({ length: 90 }, () =>
    `<b style="left:${Math.random() * 100}%; top:${Math.random() * 100}%; --s:${1 + Math.random() * 1.6}px; --d:${2 + Math.random() * 5}s; animation-delay:-${Math.random() * 6}s"></b>`).join("");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("fx").getContext("2d"), al = Math.random;
  const mancha = (rgb) => { const m = document.createElement("canvas"); m.width = m.height = 64; const g = m.getContext("2d"), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgba(${rgb},1)`); d.addColorStop(.4, `rgba(${rgb},.45)`); d.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return m; };
  const luz = mancha("255,196,110"), humo = mancha("38,30,30");
  const arena = Array.from({ length: 80 }, () => ({ x: al() * ANCHO, y: al() * ALTO, v: 50 + al() * 90, l: 14 + al() * 30, a: .1 + al() * .25 }));
  const nubes = [];
  let antes = performance.now();
  (function cuadro(t) {
    const dt = Math.min(.05, (t - antes) / 1000); antes = t;
    c.clearRect(0, 0, ANCHO, ALTO);
    // Arena: rayitas claras que cruzan con el viento
    c.lineWidth = 1.2; c.lineCap = "round";
    for (const g of arena) {
      g.x += g.v * dt; g.y += g.v * .22 * dt;
      if (g.x > ANCHO + 40) { g.x = -40; g.y = al() * ALTO; }
      c.strokeStyle = `rgba(255,236,196,${g.a * (1 - .6 * oscuro)})`;
      c.beginPath(); c.moveTo(g.x, g.y); c.lineTo(g.x - g.l, g.y - g.l * .22); c.stroke();
    }
    // Humo: sube, se abre y se desvanece
    for (const h of HUMO) if (ahora >= h.desde && al() < dt * 6) nubes.push({ x: h.x + (al() - .5) * 10, y: h.y, r: 8, vida: 0 });
    for (let i = nubes.length - 1; i >= 0; i--) {
      const n = nubes[i]; n.vida += dt / 4; n.y -= 22 * dt; n.x += (10 + 30 * n.vida) * dt; n.r += 12 * dt;
      if (n.vida >= 1) { nubes.splice(i, 1); continue; }
      c.globalAlpha = .34 * Math.sin(n.vida * Math.PI); c.drawImage(humo, n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    // Luces: se encienden al caer la noche y titilan
    if (oscuro > .05) {
      c.globalCompositeOperation = "lighter";
      LUCES.forEach(([x, y, hasta], i) => {
        if (hasta && ahora >= hasta) return;
        c.globalAlpha = Math.min(1, oscuro * 1.6) * (.75 + .25 * Math.sin(t / 260 + i * 2.1));
        c.drawImage(luz, x - 15, y - 15, 30, 30); c.drawImage(luz, x - 5, y - 5, 10, 10);
      });
      c.globalCompositeOperation = "source-over";
    }
    c.globalAlpha = 1;
    requestAnimationFrame(cuadro);
  })(antes);
}

/* ---------- Acciones ---------- */
function seleccionar(id) { seleccionado = id === seleccionado ? null : id; pintar(); }
$("lista").onclick = e => { const b = e.target.closest("button"); if (b) seleccionar(b.dataset.q); };

function irAlMomento(t, enfocar) {
  ahora = Math.max(0, Math.min(H.duracionH, t)); pintar();
  if (enfocar) { const ev = Q.eventoActual(H, ahora); if (ev && POS[ev.lugar]) irA(ev.lugar); }
}
$("t").oninput = e => irAlMomento(+e.target.value);

/* Ficha del lugar: descripción, galería, eventos de esta historia y QUIÉNES PASARON POR AQUÍ.
   Junta las visitas de la película (eventos con sus personajes) y las de otras obras (datos/tatooine-lugares.js),
   las ordena según la cronología de la saga y deja elegir un personaje para ver cuántas veces vino y cuándo. */
const ORDEN_OBRAS = Object.keys(T2.obras);
const nombreDe = q => (H.personajes.find(p => p.id === q) || {}).nombre || T2.personajes?.[q] || q;
function visitasDe(id) {
  const vs = [];
  H.eventos.filter(e => e.lugar === id).forEach(e => vs.push({ obra: "ep4", texto: e.titulo, quienes: e.quienes || [], t: e.t }));
  (T2.otras[id] || []).forEach(([obra, texto, quienes]) => { if (obra === "ep4" && vs.some(v => v.obra === "ep4" && v.t !== undefined)) return; vs.push({ obra, texto, quienes: quienes || [] }); });
  vs.sort((a, b) => ORDEN_OBRAS.indexOf(a.obra) - ORDEN_OBRAS.indexOf(b.obra) || (a.t || 0) - (b.t || 0));
  return vs;
}
let fichaQuien = null;
function abrirFicha(id, quien = null) {
  lugarAbierto = id; fichaQuien = quien; if (!quien) irA(id);
  const l = Q.lugar(H, id) || { nombre: id }, vs = visitasDe(id);
  const cuenta = {}; vs.forEach(v => v.quienes.forEach(q => cuenta[q] = (cuenta[q] || 0) + 1));
  const gente = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
  const mostradas = quien ? vs.filter(v => v.quienes.includes(quien)) : vs;
  const veces = n => n === 1 ? "1 vez" : n + " veces";
  $("ficha").innerHTML = `<button class="cerrar" title="Cerrar">×</button><h2>${l.nombre}</h2><p>${l.nota || ""}</p>
    ${l.imgs ? `<div class="galeria">${l.imgs.map(f => `<img src="${IMG + f}" alt="${l.nombre}" data-pie="${l.nombre}">`).join("")}</div>` : ""}
    ${gente.length ? `<h3>Quiénes pasaron por aquí</h3>
      <div class="quienes-aqui">${gente.map(([q, n]) => `<button data-quien="${q}" class="${q === quien ? "sel" : ""}"><b>${nombreDe(q)}</b><small>${veces(n)}</small></button>`).join("")}</div>` : ""}
    <h3>${quien ? `${nombreDe(quien)} vino ${veces(mostradas.length)}` : "Lo que pasó aquí"}</h3>
    <ol class="visitas">${mostradas.map(v => `<li>${v.t !== undefined ? `<button data-t="${v.t}">` : "<div>"}
        <span class="obra">${T2.obras[v.obra] || v.obra}${v.t !== undefined ? " · " + hora(v.t).join(" ") : ""}</span>
        <span class="que">${v.texto}</span>
        ${v.quienes.length ? `<span class="con">${v.quienes.map(nombreDe).join(" · ")}</span>` : ""}
      ${v.t !== undefined ? "</button>" : "</div>"}</li>`).join("") || "<li>Sin registros todavía.</li>"}</ol>
    ${quien ? `<button class="ver-todo" data-quien="">Ver todas las visitas</button>` : ""}`;
  $("ficha").hidden = false; pintar();
}
function cerrarFicha() { lugarAbierto = null; $("ficha").hidden = true; pintar(); }
$("ficha").onclick = e => {
  if (e.target.closest(".cerrar")) return cerrarFicha();
  if (e.target.tagName === "IMG") return verImagen(e.target);
  const q = e.target.closest("[data-quien]"); if (q) return abrirFicha(lugarAbierto, q.dataset.quien && q.dataset.quien !== fichaQuien ? q.dataset.quien : null);
  const b = e.target.closest("[data-t]"); if (b) irAlMomento(+b.dataset.t);
};

function verImagen(img) {
  $("visor").querySelector("img").src = img.src;
  $("visor").querySelector("p").textContent = img.dataset.pie || "";
  $("visor").hidden = false;
}
$("visor").onclick = () => $("visor").hidden = true;
$("plegar").onclick = () => {
  const abierto = $("quienes").classList.toggle("abierto");
  $("plegar").setAttribute("aria-expanded", abierto);
};

/* ---------- Preguntas al mapa: cada respuesta se calcula desde los datos y lleva al momento y lugar ---------- */
const pasos = f => { for (let t = 0; t <= H.duracionH; t += .25) f(t); };
const dur = h => { const d = Math.floor(h / 24), r = Math.round(h % 24); return (d ? `${d} día${d > 1 ? "s" : ""} y ` : "") + `${r} h`; };
const primerEncuentro = (a, b) => { let r; pasos(t => { const l = Q.dondeEsta(H, a, t); if (!r && l && l === Q.dondeEsta(H, b, t)) r = { t, l }; }); return r; };
const horasSolo = q => { let h = 0; pasos(t => { const l = Q.dondeEsta(H, q, t); if (POS[l] && !H.personajes.some(p => p.id !== q && Q.dondeEsta(H, p.id, t) === l)) h += .25; }); return h; };
const kmRecorridos = q => { let km = 0, ant; pasos(t => { const l = Q.dondeEsta(H, q, t); if (l !== ant) { km += Q.distancia(H, ant, l) || 0; ant = l; } }); return km; };
const primerEvento = lugar => H.eventos.find(e => e.lugar === lugar);
const PREGUNTAS = [
  { q: "¿Qué tan cerca vivía Obi-Wan de Luke?", quien: "obiwan", t: 0, lugar: "choza",
    r: () => `A unos <b>${Q.distancia(H, "choza", "granja")} km</b> de la granja de los Lars.` },
  { q: "¿Cuánto tiempo estuvo R2-D2 solo en el desierto?", quien: "r2d2", t: 36, lugar: "canon",
    r: () => `<b>${dur(horasSolo("r2d2"))}</b> sin ningún otro protagonista cerca, sumando sus dos tramos por los Yermos.` },
  { q: "¿Cuánto pasa entre la caída de la cápsula y el despegue del Halcón?", quien: "r2d2", t: () => primerEvento("halcon").t - .25, lugar: "moseisley",
    r: () => `<b>${dur(primerEvento("halcon").t - primerEvento("dunas").t)}</b>: todo lo de Tatooine ocurre en ese lapso.` },
  { q: "¿Cuántos kilómetros recorre Luke en Tatooine?", quien: "luke", t: () => primerEvento("halcon").t - .25,
    r: () => `Cerca de <b>${kmRecorridos("luke")} km</b>, en línea recta entre lugares.` },
  { q: "¿Cuándo se encuentran por primera vez Luke y Han?", quien: "luke", t: () => primerEncuentro("luke", "han").t, lugar: "moseisley",
    r: () => { const e = primerEncuentro("luke", "han"); return `El <b>${hora(e.t).join(", ")}</b> en ${Q.lugar(H, e.l).nombre}, ${dur(e.t - primerEvento("dunas").t)} después de que cae la cápsula.`; } }
];
$("listaPreguntas").innerHTML = PREGUNTAS.map((p, i) => `<li><button data-i="${i}">${p.q}</button></li>`).join("");
const verPreguntas = si => { $("preguntas").hidden = !si; $("abrirPreguntas").setAttribute("aria-expanded", si); };
$("abrirPreguntas").onclick = () => verPreguntas($("preguntas").hidden);
$("cerrarPreguntas").onclick = () => verPreguntas(false);
$("listaPreguntas").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  const p = PREGUNTAS[b.dataset.i];
  document.querySelectorAll("#listaPreguntas button").forEach(x => x.classList.toggle("sel", x === b));
  seleccionado = p.quien; irAlMomento(typeof p.t === "function" ? p.t() : p.t);
  if (p.lugar) irA(p.lugar); else encuadrar(true);
  $("respuesta").innerHTML = p.r() + "<small>Calculado con los datos del mapa · tiempos y distancias estimados.</small>"; $("respuesta").hidden = false;
};

/* Reproducir: el tiempo corre, se detiene en cada evento lo que toma leer su relato y espera los viajes. */
let pausaHasta = 0;
$("play").onclick = () => {
  if (reproduciendo) { clearInterval(reproduciendo); reproduciendo = null; }
  else {
    if (ahora >= H.duracionH) ahora = 0;
    pausaHasta = 0;
    reproduciendo = setInterval(() => {
      if (document.querySelector(".viaje") || performance.now() < pausaHasta) return;
      const sig = H.eventos.find(e => e.t > ahora + 1e-6);
      let t = ahora + .1;
      if (sig && t >= sig.t) { t = sig.t; pausaHasta = performance.now() + 1600 + (sig.relato || "").length * 38; }
      irAlMomento(t);
      if (ahora >= H.duracionH) $("play").click();
    }, 40);
  }
  $("play").classList.toggle("activo", !!reproduciendo);
  $("play").title = reproduciendo ? "Pausar" : "Reproducir la historia";
};
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("visor").hidden) $("visor").hidden = true; else cerrarFicha(); }
  if (e.key === " " && e.target === document.body) { e.preventDefault(); $("play").click(); }
});

ahora = Math.max(0, Math.min(H.duracionH, +new URLSearchParams(location.search).get("t") || 0));   // ?t=33 abre en ese momento
crearPuntos(); vida(); encuadrar(); pintar();
// ?orbita=1 (viene del sistema): abre mostrando el planeta desde el espacio, para bajar luego al mapa
if (new URLSearchParams(location.search).has("orbita") && window.GLOBO) {
  GLOBO.entrar();
  setTimeout(() => document.documentElement.classList.remove("entrada-orbita"), 120);  // reactiva transiciones para después
}


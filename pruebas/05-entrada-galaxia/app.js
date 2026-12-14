/* Prueba 05 · La galaxia: portada → galaxia (todas las marcas del mapa oficial) → sistema → planeta (prueba 04).
   Las 5.444 marcas salen de datos/planetas.js, en coordenadas de la cuadrícula oficial (C=0..U=18, filas 1..21).
   Esos puntos forman la silueta de la galaxia; la pintura (galaxia.jpg) va de fondo. Todo se dibuja en three.js. */
const $ = id => document.getElementById(id);
const lienzo = $("lienzo");
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const escena = new THREE.Scene();
const camara = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

/* Cuadrícula → mundo. Centro de la galaxia ~ (10, 11); 50 unidades por casilla. */
const S = 50, CX = 10, CY = 11, LADO = 20 * S;
const aw = (gx, gy) => [(gx - CX) * S, (CY - gy) * S];

/* ---------- Fondo pintado ---------- */
const tex = new THREE.TextureLoader().load("galaxia.jpg", () => pedirCuadro());
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
const galaxia = new THREE.Mesh(new THREE.PlaneGeometry(1180, 1180),
  new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .9 }));
galaxia.position.set(-70, 28, -.5); escena.add(galaxia);

const azar = (a, b) => a + Math.random() * (b - a);

/* ---------- Estrellas lejanas (aire alrededor) ---------- */
{
  const n = 4000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.set([azar(-5000, 5000), azar(-5000, 5000), -1], i * 3);
    const b = azar(.2, .7); col.set([b, b * .97, b * .9], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  escena.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, sizeAttenuation: false, vertexColors: true,
    transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })));
}

/* ---------- Todas las marcas ---------- */
const COLOR_REG = { DC: [1, .95, .8], CO: [1, .9, .7], CL: [1, .82, .7], IR: [.95, .8, .9], ER: [.9, .78, .95],
  MR: [.7, .8, 1], OR: [.6, .78, 1], WS: [.55, .7, .95], UR: [.5, .6, .8], HU: [1, .6, .6], CS: [.8, .85, 1] };
const marcas = PLANETAS.map(([n, gx, gy, r, suns, sector, coord, img]) => {
  const [x, y] = aw(gx, gy); return { n, x, y, r, suns, sector, coord, img, id: n.toLowerCase().replace(/[^a-z0-9]/g, "") };
});
const idx = {}; marcas.forEach(m => { if (!(m.id in idx)) idx[m.id] = m; });

let puntos;
{
  const n = marcas.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  marcas.forEach((m, i) => { pos.set([m.x, m.y, .2], i * 3);
    const c = COLOR_REG[m.r] || [.8, .85, 1], b = azar(.6, 1); col.set([c[0] * b, c[1] * b, c[2] * b], i * 3); });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  puntos = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true,
    transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending }));
  escena.add(puntos);
}

/* ---------- Regiones (rótulo en el centroide de sus marcas) ---------- */
const NOMBRE_REG = { DC: "Núcleo Profundo", CO: "Mundos del Núcleo", CL: "Colonias", IR: "Borde Interior",
  ER: "Región de Expansión", MR: "Borde Medio", OR: "Borde Exterior", HU: "Espacio Hutt",
  UR: "Regiones Desconocidas", WS: "Espacio Salvaje", CS: "Sector Corporativo" };
const capaRotulos = $("rotulos");
const regiones = Object.keys(NOMBRE_REG).map(cod => {
  const ms = marcas.filter(m => m.r === cod); if (!ms.length) return null;
  const x = ms.reduce((s, m) => s + m.x, 0) / ms.length, y = ms.reduce((s, m) => s + m.y, 0) / ms.length;
  const el = document.createElement("div"); el.className = "region"; el.textContent = NOMBRE_REG[cod];
  capaRotulos.append(el); return { cod, x, y, el, cerca: ["DC", "CO", "CL", "IR", "ER"].includes(cod) };
}).filter(Boolean);

/* ---------- Sistemas importantes (nombre siempre visible) ---------- */
const IMPORTANTES = ["Tatooine", "Coruscant", "Alderaan", "Corellia", "Chandrila", "Kashyyyk", "Naboo", "Mustafar",
  "Geonosis", "Ryloth", "Hoth", "Dagobah", "Bespin", "Endor", "Yavin", "Jakku", "Lothal", "Mandalore", "Kessel",
  "Nal Hutta", "Scarif", "Dathomir", "Mon Cala", "Kuat", "Kamino", "Malastare", "Sullust", "Dantooine", "Christophsis"];
const ABRE = { tatooine: "sistema.html" };
const importantes = IMPORTANTES.map(n => idx[n.toLowerCase().replace(/[^a-z0-9]/g, "")]).filter(Boolean);
importantes.forEach(m => {
  const el = document.createElement("div"); el.className = "sis"; el.innerHTML = `<i></i><span>${m.n}</span>`;
  el.onclick = e => { e.stopPropagation(); elegir(m); };
  m.el = el; m.imp = true; capaRotulos.append(el);
});

const POOL = 90, pool = [];
for (let i = 0; i < POOL; i++) { const el = document.createElement("div"); el.className = "sis menor"; el.hidden = true;
  el.innerHTML = `<i></i><span></span>`; capaRotulos.append(el); pool.push(el); }

/* ---------- Rutas comerciales ---------- */
const RUTAS = [
  ["Perlemiana", ["coruscant", "brentaal", "rhinnal", "yavin"]],
  ["Carrera de Corellia", ["coruscant", "corellia", "rodia", "ryloth", "tatooine"]],
  ["Espina Corelliana", ["corellia", "christophsis", "malastare", "sullust"]],
  ["Rimma", ["sullust", "eriadu", "sluisvan"]],
  ["Hydiana", ["corellia", "denon", "ryloth"]]
];
const matRuta = new THREE.LineBasicMaterial({ color: 0xf5b54a, transparent: true, opacity: .22, blending: THREE.AdditiveBlending });
const capaRutas = new THREE.Group(); escena.add(capaRutas);
RUTAS.forEach(([, ids]) => {
  const pts = ids.map(id => idx[id]).filter(Boolean).map(m => new THREE.Vector3(m.x, m.y, .4));
  if (pts.length < 2) return;
  const c = new THREE.CatmullRomCurve3(pts);
  capaRutas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(100)), matRuta));
});

/* ---------- Cámara ---------- */
const vista = { x: 0, y: 0, z: 1 };
let W = 0, H = 0, zAjuste = 1;
function medir() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
  const alto = H - (W < 760 ? 180 : 220), ancho = W - (W < 760 ? 30 : 120);
  zAjuste = Math.min(alto, ancho) / LADO;
  pedirCuadro();
}
const zMin = () => zAjuste * .8, zMax = () => zAjuste * 14;
function limitar() {
  vista.z = Math.min(zMax(), Math.max(zMin(), vista.z));
  const m = LADO * .6;
  vista.x = Math.max(-m, Math.min(m, vista.x)); vista.y = Math.max(-m, Math.min(m, vista.y));
}
const aPantalla = (x, y) => [(x - vista.x) * vista.z + W / 2, (vista.y - y) * vista.z + H / 2];
const aMundo = (px, py) => [vista.x + (px - W / 2) / vista.z, vista.y - (py - H / 2) / vista.z];

let pendiente = false;
function pedirCuadro() { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } }
let animar = false;
function cuadro(t) {
  pendiente = false;
  if (vuelo) avanzarVuelo(t);
  camara.left = -W / 2 / vista.z; camara.right = W / 2 / vista.z; camara.top = H / 2 / vista.z; camara.bottom = -H / 2 / vista.z;
  camara.position.set(vista.x, vista.y, 5); camara.updateProjectionMatrix();
  puntos.material.size = 1.5 + Math.min(3, (vista.z / zAjuste - 1) * .8);
  renderer.render(escena, camara);
  colocarRotulos();
  if (animar) pedirCuadro();
}
const arrancarAnim = () => { if (!animar) { animar = true; pedirCuadro(); } };
const pararAnim = () => { animar = false; };

const zr0 = () => vista.z / zAjuste;
function colocarRotulos() {
  const zr = zr0();
  regiones.forEach(r => { const [px, py] = aPantalla(r.x, r.y); r.el.style.left = px + "px"; r.el.style.top = py + "px";
    const v = r.cerca ? Math.min(1, Math.max(0, (zr - 2) * .6)) : Math.max(0, Math.min(.85, 1.3 - zr * .18));
    r.el.style.opacity = capas.regiones ? v : 0; });
  const cajas = [];
  const choca = c => cajas.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]);
  importantes.forEach(m => { const [px, py] = aPantalla(m.x, m.y); m.el.style.left = px + "px"; m.el.style.top = py + "px";
    const an = m.el._w || (m.el._w = m.el.querySelector("span").offsetWidth + 22);
    const caja = [px - 6, py - 9, px - 6 + an, py + 9];
    const ver = capas.nombres && !choca(caja) && (!foco || foco.has(m.id) || m === elegido);
    m.el.classList.toggle("oculto", !ver); if (ver) cajas.push(caja); });
  let usados = 0;
  if (capas.nombres && zr > 3.2) {
    const cand = [];
    for (const m of marcas) {
      if (m.imp) continue;
      const px = (m.x - vista.x) * vista.z + W / 2, py = (vista.y - m.y) * vista.z + H / 2;
      if (px < 60 || px > W - 60 || py < 70 || py > H - 110) continue;
      cand.push([m, px, py]); if (cand.length > 500) break;
    }
    cand.sort((a, b) => (b[0].img - a[0].img) || (b[0].suns - a[0].suns));
    for (const [m, px, py] of cand) {
      if (usados >= POOL) break;
      const caja = [px - 5, py - 8, px + 55, py + 8];
      if (choca(caja)) continue;
      const el = pool[usados++]; el.hidden = false; el.style.left = px + "px"; el.style.top = py + "px";
      el.querySelector("span").textContent = m.n; el._m = m; cajas.push(caja);
    }
  }
  for (let i = usados; i < POOL; i++) pool[i].hidden = true;
}

/* ---------- Vuelos ---------- */
let vuelo = null;
function volar(x, y, z, ms = 900, fin) { vuelo = { de: { ...vista }, a: { x, y, z }, t0: performance.now(), ms, fin }; arrancarAnim(); }
function avanzarVuelo(t) {
  const k = Math.min(1, (t - vuelo.t0) / vuelo.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const { de, a } = vuelo;
  vista.x = de.x + (a.x - de.x) * e; vista.y = de.y + (a.y - de.y) * e;
  vista.z = Math.exp(Math.log(de.z) + (Math.log(a.z) - Math.log(de.z)) * e);
  if (k >= 1) { const f = vuelo.fin; vuelo = null; pararAnim(); pedirCuadro(); f && f(); }
}

/* ---------- Ficha ---------- */
let elegido = null;
function elegir(m, acercar = true) {
  if (typeof m === "string") m = idx[m]; if (!m) return;
  importantes.forEach(o => o.el && o.el.classList.toggle("activo", o === m));
  elegido = m;
  $("fichaNombre").textContent = m.n;
  $("fichaRegion").textContent = NOMBRE_REG[m.r] || "";
  const partes = [m.sector, m.coord && "Casilla " + m.coord, m.suns ? (m.suns === 1 ? "1 sol" : m.suns + " soles") : ""].filter(Boolean);
  $("fichaDetalle").textContent = partes.join(" · ");
  const abre = ABRE[m.id];
  $("fichaImg").hidden = true;
  $("explorar").hidden = false;
  $("explorar").textContent = abre ? "Entrar al sistema" : "Aún no disponible";
  $("explorar").disabled = !abre;
  $("ficha").hidden = false;
  if (acercar) volar(m.x, m.y, Math.max(vista.z, zAjuste * 4));
  pedirCuadro();
}
function cerrarFicha() { $("ficha").hidden = true; elegido = null; importantes.forEach(o => o.el && o.el.classList.remove("activo")); pedirCuadro(); }
$("cerrarFicha").onclick = cerrarFicha;
$("explorar").onclick = () => {
  const abre = elegido && ABRE[elegido.id]; if (!abre) return;
  document.body.classList.add("ui-oculta"); $("ficha").hidden = true;
  volar(elegido.x, elegido.y, zAjuste * 8, 520);          // breve acercamiento antes del salto
  setTimeout(saltoLuz, 440);
  setTimeout(() => location.href = abre, 440 + 1100);     // navega en el pico del fundido a blanco
};

/* ---------- Salto a la velocidad de la luz: túnel azul de hiperespacio (lanzamiento) ---------- */
function saltoLuz() {
  const c = document.createElement("canvas"); c.id = "salto"; c.style.background = "#02040c"; document.body.appendChild(c);
  const g = c.getContext("2d"); let w, h, cxp, cyp;
  const re = () => { w = c.width = innerWidth; h = c.height = innerHeight; cxp = w / 2; cyp = h / 2; }; re();
  const diag = Math.hypot(w, h);
  const est = Array.from({ length: 1100 }, () => nace(true));
  function nace(ini) { return { a: Math.random() * Math.PI * 2, r: ini ? Math.random() * diag * .5 : Math.random() * 20, z: Math.random() }; }
  const blobs = Array.from({ length: 9 }, () => ({ a: Math.random() * Math.PI * 2, rad: .1 + Math.random() * .42, w: .28 + Math.random() * .5, giro: (Math.random() - .5) * .5 }));
  const dur = 1150, t0 = performance.now();
  tunel(g, () => performance.now(), t0, dur, w, h, cxp, cyp, diag, est, nace, blobs, k => .78 * k, null);
}
/* motor compartido del túnel azul. fade: función k->intensidad del túnel (0..1). revelar: callback opcional por frame */
function tunel(g, now, t0, dur, w, h, cxp, cyp, diag, est, nace, blobs, inten, alSalir) {
  (function paso() {
    const k = Math.min(1, (now() - t0) / dur);
    const I = inten(k);                                   // intensidad del resplandor del túnel
    const vel = (k < .5 ? .5 + 1.3 * (k / .5) : 1.8) * 56;
    // fondo azul profundo con estela
    g.globalCompositeOperation = "source-over";
    g.fillStyle = `rgba(6,16,46,${.30 + .08 * I})`; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    // resplandor azul radial del túnel (lo que llena la pantalla de luz)
    const gr = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, diag * .62);
    gr.addColorStop(0, `rgba(175,210,255,${.62 * I})`);
    gr.addColorStop(.22, `rgba(100,160,255,${.5 * I})`);
    gr.addColorStop(.55, `rgba(30,80,205,${.3 * I})`);
    gr.addColorStop(1, "rgba(8,26,86,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // manchas de luz que se arremolinan (textura del túnel)
    for (const b of blobs) {
      b.a += b.giro * .035;
      const bx = cxp + Math.cos(b.a) * diag * b.rad, by = cyp + Math.sin(b.a) * diag * b.rad, br = diag * b.w * (.45 + .55 * I);
      const bg = g.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, `rgba(180,214,255,${.2 * I})`); bg.addColorStop(1, "rgba(60,120,235,0)");
      g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill();
    }
    // estelas de estrellas
    g.lineCap = "round";
    for (const e of est) {
      const r0 = e.r; e.r += vel * (0.5 + e.z * 1.4); const rb = Math.max(r0, e.r - (e.r - r0) * 1.9);
      const ca = Math.cos(e.a), sa = Math.sin(e.a);
      const grd = g.createLinearGradient(cxp + ca * rb, cyp + sa * rb, cxp + ca * e.r, cyp + sa * e.r);
      grd.addColorStop(0, "rgba(150,195,255,0)"); grd.addColorStop(1, `rgba(${225 + 30 * e.z | 0},${238 + 17 * e.z | 0},255,${.75 + .25 * e.z})`);
      g.strokeStyle = grd; g.lineWidth = (.8 + 2.4 * e.z) * (1 + .7 * I);
      g.beginPath(); g.moveTo(cxp + ca * rb, cyp + sa * rb); g.lineTo(cxp + ca * e.r, cyp + sa * e.r); g.stroke();
      if (e.r > diag * .82) Object.assign(e, nace(false));
    }
    if (alSalir) alSalir(k);
    if (k < 1) requestAnimationFrame(paso);
  })();
}

/* ---------- Hover ---------- */
const tip = document.createElement("div"); tip.id = "tip"; tip.hidden = true; capaRotulos.append(tip);
function marcaCerca(px, py, rmax = 9) {
  let mejor = null, d2 = rmax * rmax;
  for (const m of marcas) {
    const x = (m.x - vista.x) * vista.z + W / 2, y = (vista.y - m.y) * vista.z + H / 2;
    const dx = x - px, dy = y - py, d = dx * dx + dy * dy;
    if (d < d2) { d2 = d; mejor = m; }
  }
  return mejor;
}

/* ---------- Buscar ---------- */
$("listaSistemas").innerHTML = importantes.map(m => `<option value="${m.n}">`).join("");
function buscar() {
  const q = $("q").value.trim().toLowerCase().replace(/[^a-z0-9]/g, ""); if (!q) return;
  const m = idx[q] || marcas.find(m => m.id.startsWith(q)); if (m) { elegir(m); $("q").blur(); }
}
$("q").addEventListener("change", buscar);
$("q").addEventListener("keydown", e => { if (e.key === "Enter") buscar(); });

/* ---------- Línea de tiempo ---------- */
const ERAS = ["Alta República", "Caída de la República", "Imperio", "Nueva República", "Primera Orden"];
$("eras").innerHTML = ERAS.map((e, i) => `<li${i === 2 ? ' class="activo"' : ""}>${e}</li>`).join("");
$("eras").onclick = e => { const li = e.target.closest("li"); if (!li) return;
  [...$("eras").children].forEach(o => o.classList.toggle("activo", o === li)); };

/* ---------- Barra lateral ---------- */
const capas = { rutas: true, regiones: true, nombres: true };
let foco = null, filtro = null;
function aplicarCapas() { capaRutas.visible = capas.rutas; pedirCuadro(); }
function enfocar(ids, item) {
  filtro = item || null; foco = ids ? new Set(ids) : null;
  importantes.forEach(m => m.el.classList.toggle("apagado", !!foco && !foco.has(m.id)));
  dibujarCamino(item && item.camino ? ids : null);
  if (ids && ids.length) {
    const ms = ids.map(id => idx[id]).filter(Boolean);
    const xs = ms.map(m => m.x), ys = ms.map(m => m.y);
    const an = Math.max(150, Math.max(...xs) - Math.min(...xs)), al = Math.max(150, Math.max(...ys) - Math.min(...ys));
    const z = Math.min(zMax(), Math.min((W - 760) / an, (H - 320) / al), zAjuste * 5);
    volar((Math.max(...xs) + Math.min(...xs)) / 2 - 90 / z, (Math.max(...ys) + Math.min(...ys)) / 2, Math.max(zAjuste, z));
  } else pedirCuadro();
  pintarPanel();
}
let capaCamino = null;
function dibujarCamino(ids) {
  if (capaCamino) { escena.remove(capaCamino); capaCamino = null; }
  if (!ids) return;
  const pts = ids.map(id => idx[id]).filter(Boolean).map(m => new THREE.Vector3(m.x, m.y, 1));
  if (pts.length < 2) return;
  capaCamino = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: 0xffd27a, dashSize: 10, gapSize: 7, transparent: true, opacity: .9 }));
  capaCamino.computeLineDistances(); escena.add(capaCamino);
}
const SECCIONES = {
  sistemas: { t: "Sistemas", html: () => {
    const por = {}; importantes.forEach(m => (por[NOMBRE_REG[m.r] || "Otros"] ||= []).push(m));
    return `<p class="nota">${marcas.length.toLocaleString("es")} sistemas en el mapa. Los principales:</p>` +
      Object.entries(por).map(([r, l]) => `<h4>${r}</h4><ul class="lista">${l.sort((a, b) => a.n.localeCompare(b.n))
        .map(m => `<li data-id="${m.id}"${elegido === m ? ' class="activo"' : ""}><i></i>${m.n}</li>`).join("")}</ul>`).join(""); } },
  capas: { t: "Capas", html: () => [["rutas", "Rutas comerciales"], ["regiones", "Regiones"], ["nombres", "Nombres"]]
    .map(([k, t]) => `<label class="interruptor"><span>${t}</span><input type="checkbox" data-capa="${k}"${capas[k] ? " checked" : ""}><b></b></label>`).join("") },
  personajes: { t: "Personajes", html: () => lista(GALAXIA.personajes, "per", "Elige a alguien para ver dónde estuvo.") },
  historias: { t: "Historias", html: () => lista(GALAXIA.historias, "his", "Elige una película o serie para ver sus lugares.") },
  ajustes: { t: "Ajustes", html: () => `<p class="nota">Las ${marcas.length.toLocaleString("es")} marcas vienen del mapa canónico de la galaxia (basado en el mapa oficial de StarWars.com / DK). Cada una en su casilla real.</p>` }
};
function lista(items, tipo, ayuda) {
  return `<p class="nota">${ayuda}</p><ul class="lista">${items.map(i => `<li data-${tipo}="${i.id}"${filtro === i ? ' class="activo"' : ""}><i></i>${i.nombre}<small>${i.sistemas.length}</small></li>`).join("")}</ul>${filtro && items.includes(filtro) ? '<button class="quitar" id="quitarFiltro">Ver todo</button>' : ""}`;
}
let seccion = null;
function abrirSeccion(id) { seccion = seccion === id ? null : id;
  document.querySelectorAll("#barra button").forEach(b => b.classList.toggle("activo", b.dataset.sec === seccion));
  $("panel").hidden = !seccion; pintarPanel(); }
function pintarPanel() { if (!seccion) return; $("panelTitulo").textContent = SECCIONES[seccion].t; $("panelCuerpo").innerHTML = SECCIONES[seccion].html(); }
document.querySelectorAll("#barra button").forEach(b => b.onclick = () => abrirSeccion(b.dataset.sec));
$("cerrarPanel").onclick = () => abrirSeccion(seccion);
$("panelCuerpo").addEventListener("click", e => {
  if (e.target.id === "quitarFiltro") return enfocar(null);
  const li = e.target.closest("li"); if (!li) return;
  if (li.dataset.id) { elegir(idx[li.dataset.id]); pintarPanel(); }
  if (li.dataset.per) { const p = GALAXIA.personajes.find(x => x.id === li.dataset.per); filtro === p ? enfocar(null) : enfocar(p.sistemas, { ...p, camino: true }); }
  if (li.dataset.his) { const h = GALAXIA.historias.find(x => x.id === li.dataset.his); filtro === h ? enfocar(null) : enfocar(h.sistemas, h); }
});
$("panelCuerpo").addEventListener("change", e => { const k = e.target.dataset.capa; if (k) { capas[k] = e.target.checked; aplicarCapas(); } });

/* ---------- Zoom y arrastre ---------- */
function zoomEn(px, py, f) { const [wx, wy] = aMundo(px, py); vista.z *= f; limitar();
  const [nx, ny] = aMundo(px, py); vista.x += wx - nx; vista.y += wy - ny; limitar(); pedirCuadro(); }
$("mas").onclick = () => volar(vista.x, vista.y, Math.min(zMax(), vista.z * 1.6), 400);
$("menos").onclick = () => volar(vista.x, vista.y, Math.max(zMin(), vista.z / 1.6), 400);
$("todo").onclick = () => { cerrarFicha(); enfocar(null); volar(0, 0, zAjuste, 800); };
lienzo.addEventListener("wheel", e => { e.preventDefault(); vuelo = null; zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });

const dedos = new Map(); let pellizco = 0, movido = 0;
lienzo.addEventListener("pointerdown", e => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
  vuelo = null; movido = 0; lienzo.classList.add("arrastrando"); });
lienzo.addEventListener("pointermove", e => {
  if (!dedos.has(e.pointerId)) {
    const m = marcaCerca(e.clientX, e.clientY);
    if (m && !m.imp) { tip.hidden = false; tip.textContent = m.n; tip.style.left = e.clientX + "px"; tip.style.top = (e.clientY - 16) + "px"; lienzo.style.cursor = "pointer"; }
    else { tip.hidden = true; if (!dedos.size) lienzo.style.cursor = ""; }
    return;
  }
  const [ax, ay] = dedos.get(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (pellizco) zoomEn((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / pellizco); pellizco = d; return; }
  movido += Math.abs(e.clientX - ax) + Math.abs(e.clientY - ay);
  vista.x -= (e.clientX - ax) / vista.z; vista.y += (e.clientY - ay) / vista.z; limitar(); pedirCuadro();
});
const soltar = e => { dedos.delete(e.pointerId); pellizco = 0; if (!dedos.size) lienzo.classList.remove("arrastrando"); };
lienzo.addEventListener("pointerup", e => {
  soltar(e);
  if (movido < 5) { const m = marcaCerca(e.clientX, e.clientY); if (m) elegir(m); else if (!$("ficha").hidden) cerrarFicha(); }
});
lienzo.addEventListener("pointercancel", soltar);
lienzo.addEventListener("dblclick", e => volar(...aMundo(e.clientX, e.clientY), Math.min(zMax(), vista.z * 2), 450));

/* ---------- Arranque ---------- */
addEventListener("resize", medir);
medir(); aplicarCapas();
vista.z = zAjuste * .5;
document.body.classList.add("ui-oculta");
$("entrar").onclick = () => { $("portada").classList.add("fuera"); document.body.classList.remove("ui-oculta"); volar(0, 0, zAjuste, 2200); };
if (new URLSearchParams(location.search).has("directo")) { $("portada").hidden = true; document.body.classList.remove("ui-oculta"); vista.z = zAjuste; }
pedirCuadro();

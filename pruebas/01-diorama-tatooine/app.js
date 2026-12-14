/* Prueba 01 · Diorama de Tatooine.
   Una imagen (hecha con ChatGPT) + capa interactiva encima. Los datos vienen de datos/sw-ep4.js. */
const H = window.HISTORIA, Q = window.Historia;
const ANCHO = 1536, ALTO = 1024;
const IMG = "../../" + H.carpetaImg;

/* Dónde cae cada lugar en ESTA imagen (píxeles de la imagen). Es lo único atado al dibujo. */
const POS = {
  moseisley: { x: 400,  y: 520, icono: "🍸" },
  choza:     { x: 300,  y: 150, icono: "🏠" },
  dunas:     { x: 770,  y: 190, icono: "🏜️" },
  canon:     { x: 1160, y: 330, icono: "⛰️" },
  granja:    { x: 1010, y: 600, icono: "💧" }
};

const $ = id => document.getElementById(id);
const escena = $("escena"), mapa = $("mapa");
let vista = { x: 0, y: 0, z: 1 }, zMin = .3, zMax = 5;
let ahora = 0, seleccionado = "luke", lugarAbierto = null, reproduciendo = null;

/* ---------- Cámara: arrastrar, rueda, pellizco ---------- */
function aplicar(suave) {
  mapa.classList.toggle("suave", !!suave);
  mapa.style.transform = `translate(${vista.x}px, ${vista.y}px) scale(${vista.z})`;
  mapa.style.setProperty("--inv", 1 / vista.z);   // las etiquetas no crecen con el zoom
}
function encuadrar(suave) {
  const w = innerWidth, h = innerHeight - 90;
  const z = Math.min(w / ANCHO, h / ALTO) * .98;
  zMin = z * .7;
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
  const z = Math.min(zMax, Math.max(vista.z, 2 * Math.min(innerWidth / ANCHO, innerHeight / ALTO)));
  vista = { z, x: innerWidth / 2 - p.x * z, y: innerHeight * .52 - p.y * z };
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
    if (pellizco) zoomEn((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, d / pellizco);
    pellizco = d;
  }
});
const soltar = e => { dedos.delete(e.pointerId); pellizco = 0; if (!dedos.size) escena.classList.remove("arrastrando"); };
escena.addEventListener("pointerup", soltar); escena.addEventListener("pointercancel", soltar);
escena.addEventListener("wheel", e => { e.preventDefault(); zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * .0016)); }, { passive: false });
escena.addEventListener("dblclick", e => zoomEn(e.clientX, e.clientY, 1.8, true));
$("mas").onclick = () => zoomEn(innerWidth / 2, innerHeight / 2, 1.5, true);
$("menos").onclick = () => zoomEn(innerWidth / 2, innerHeight / 2, 1 / 1.5, true);
$("todo").onclick = () => { cerrarFicha(); encuadrar(true); };
addEventListener("resize", () => encuadrar());

/* ---------- Dibujo ---------- */
const inicial = p => p.nombre.replace(/[^A-Z0-9]/g, "").slice(0, 2) || p.nombre[0];
const hora = t0 => { const t = t0 + (H.horaInicio || 0); const d = Math.floor(t / 24) + 1, h = Math.floor(t % 24), m = Math.round((t % 1) * 60); return [`Día ${d}`, `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`]; };
const token = (p, extra = "") => `<span class="token ${extra}" style="background:${p.color}" title="${p.nombre}">${inicial(p)}</span>`;

function crearPuntos() {
  $("puntos").innerHTML = Object.entries(POS).map(([id, p]) => `
    <div class="punto" data-id="${id}" style="left:${p.x / ANCHO * 100}%; top:${p.y / ALTO * 100}%">
      <div class="fichas"></div>
      <button class="etiqueta"><span class="icono">${p.icono}</span><span class="rotulo">${Q.lugar(H, id).nombre}</span></button>
    </div>`).join("");
  $("puntos").onclick = e => {
    const tk = e.target.closest(".token"); if (tk) { seleccionar(tk.dataset.q); return; }
    const pt = e.target.closest(".punto"); if (pt) abrirFicha(pt.dataset.id);
  };
  $("hitos").innerHTML = H.eventos.map((e, i) =>
    `<button class="hito ${POS[e.lugar] ? "aqui" : ""}" data-i="${i}" style="left:${e.t / H.duracionH * 100}%" title="${e.titulo}"></button>`).join("");
  $("hitos").onclick = e => { const b = e.target.closest(".hito"); if (b) irAlMomento(H.eventos[b.dataset.i].t, true); };
  $("t").max = H.duracionH;
  $("subtitulo").textContent = H.titulo;
}

function pintar() {
  const donde = {}; H.personajes.forEach(p => donde[p.id] = Q.dondeEsta(H, p.id, ahora));

  // Fichas de personajes sobre cada lugar
  document.querySelectorAll(".punto").forEach(pt => {
    const aqui = H.personajes.filter(p => donde[p.id] === pt.dataset.id);
    const html = aqui.map(p => token(p, p.id === seleccionado ? "sel" : "").replace("<span", `<span data-q="${p.id}"`)).join("");
    const caja = pt.querySelector(".fichas"); if (caja.dataset.h !== html) { caja.innerHTML = html; caja.dataset.h = html; }
    pt.classList.toggle("activo", pt.dataset.id === lugarAbierto);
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
    let pluma = false, ultimo = null;
    for (const l of pasos) {
      if (!POS[l]) { pluma = false; ultimo = null; continue; }
      if (l === ultimo) continue;
      d += `${pluma ? "L" : "M"}${POS[l].x} ${POS[l].y} `; pluma = true; ultimo = l;
    }
  }
  $("rutas").innerHTML = d ? `<path d="${d}" stroke="${sel.color}"/>` : "";

  // Línea de tiempo
  const ev = Q.eventoActual(H, ahora), [dia, hh] = hora(ahora);
  $("evento").innerHTML = ev ? `${ev.titulo}<small>${Q.lugar(H, ev.lugar).nombre} · ${ev.certeza}</small>` : "";
  $("avance").style.width = ahora / H.duracionH * 100 + "%";
  document.querySelectorAll(".hito").forEach(b => b.classList.toggle("pasado", H.eventos[b.dataset.i].t <= ahora));
  $("reloj").innerHTML = `<b>${hh}</b><small>${dia} · estimado</small>`;
  $("t").value = ahora;
}

/* ---------- Acciones ---------- */
function seleccionar(id) { seleccionado = id === seleccionado ? null : id; pintar(); }
$("lista").onclick = e => { const b = e.target.closest("button"); if (b) seleccionar(b.dataset.q); };

function irAlMomento(t, enfocar) {
  ahora = Math.max(0, Math.min(H.duracionH, t)); pintar();
  if (enfocar) { const ev = Q.eventoActual(H, ahora); if (ev && POS[ev.lugar]) irA(ev.lugar); }
}
$("t").oninput = e => irAlMomento(+e.target.value);

function abrirFicha(id) {
  lugarAbierto = id; irA(id);
  const l = Q.lugar(H, id), evs = H.eventos.filter(e => e.lugar === id);
  $("ficha").innerHTML = `<button class="cerrar" title="Cerrar">×</button><h2>${l.nombre}</h2><p>${l.nota || ""}</p>
    ${l.imgs ? `<div class="galeria">${l.imgs.map(f => `<img src="${IMG + f}" alt="${l.nombre}" data-pie="${l.nombre}">`).join("")}</div>` : ""}
    <ol>${evs.map(e => `<li><button data-t="${e.t}"><span>${hora(e.t).join(" ")}</span>${e.titulo}</button>${e.img ? `<img src="${IMG + e.img}" alt="" data-pie="${e.titulo}">` : ""}</li>`).join("") || "<li>Sin eventos en esta historia.</li>"}</ol>`;
  $("ficha").hidden = false; pintar();
}
function cerrarFicha() { lugarAbierto = null; $("ficha").hidden = true; pintar(); }
$("ficha").onclick = e => {
  if (e.target.closest(".cerrar")) return cerrarFicha();
  if (e.target.tagName === "IMG") return verImagen(e.target);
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

$("play").onclick = () => {
  if (reproduciendo) { clearInterval(reproduciendo); reproduciendo = null; }
  else {
    if (ahora >= H.duracionH) ahora = 0;
    reproduciendo = setInterval(() => { irAlMomento(ahora + .25); if (ahora >= H.duracionH) $("play").click(); }, 60);
  }
  $("play").textContent = reproduciendo ? "❚❚" : "▶"; $("play").classList.toggle("activo", !!reproduciendo);
};
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("visor").hidden) $("visor").hidden = true; else cerrarFicha(); }
  if (e.key === " " && e.target === document.body) { e.preventDefault(); $("play").click(); }
});

crearPuntos(); encuadrar(); pintar();

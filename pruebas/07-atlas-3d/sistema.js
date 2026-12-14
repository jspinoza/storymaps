/* Sistema Tatoo: la ilustración pintada (img/sistema-fondo.png) como escena real, con vida cinematográfica encima:
   parallax suave, destellos de lente sobre los soles, chispas/estrellas que titilan, viñeta y sonido ambiente.
   Tocar Tatooine acerca la escena hacia el planeta y baja a la prueba 04. */
const $ = id => document.getElementById(id);
const fondo = $("fondo"), esc = $("escenario");

/* ---------- Parallax e inactividad (la vista respira) ---------- */
let mx = 0, my = 0, tx = 0, ty = 0;
addEventListener("pointermove", e => { mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5); });
let t0 = performance.now();
const ESPERA = 1050, ACERCA = 1700, inicio = performance.now();  // tras el túnel: el sistema aparece lejos y la cámara se acerca
function bucle(t) {
  const dt = (t - t0) / 1000; t0 = t; const s = t / 1000;
  // deriva lenta + parallax del mouse
  const driftX = Math.sin(s * .08) * 1.2, driftY = Math.cos(s * .06) * .9;
  tx += ((-mx * 2.2 + driftX) - tx) * .04;
  ty += ((-my * 1.6 + driftY) - ty) * .04;
  const kL = Math.min(1, Math.max(0, (t - inicio - ESPERA) / ACERCA));
  const esc0 = .96 + (1.08 - .96) * (1 - Math.pow(1 - kL, 3));   // acercamiento sin mostrar bordes (parte del mín. que aún llena)
  if (!yendo) fondo.style.transform = `scale(${esc0}) translate(${tx}%, ${ty}%)`;
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

/* ---------- Chispas / estrellas que titilan ---------- */
const cv = $("chispas"), cx = cv.getContext("2d");
let W, H, estrellas = [];
function medir() { W = cv.width = innerWidth; H = cv.height = innerHeight;
  estrellas = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H * .9, r: Math.random() * 1.2 + .3, f: Math.random() * 6, v: .6 + Math.random() }));
}
addEventListener("resize", medir); medir();
function titilar(t) {
  cx.clearRect(0, 0, W, H);
  for (const e of estrellas) { const a = .3 + .7 * Math.pow(Math.max(0, Math.sin(t / 1000 * e.v + e.f)), 6);
    cx.globalAlpha = a; cx.fillStyle = "#fff6e4"; cx.beginPath(); cx.arc(e.x, e.y, e.r, 0, 7); cx.fill(); }
  cx.globalAlpha = 1; requestAnimationFrame(titilar);
}
requestAnimationFrame(titilar);

/* ---------- Línea de tiempo ---------- */
const ERAS = ["Alta República", "Caída de la República", "Imperio", "Nueva República", "Primera Orden"];
$("eras").innerHTML = ERAS.map((e, i) => `<li${i === 2 ? ' class="activo"' : ""}>${e}</li>`).join("");
$("eras").onclick = e => { const li = e.target.closest("li"); if (!li) return; [...$("eras").children].forEach(o => o.classList.toggle("activo", o === li)); };

/* ---------- Bajar al planeta (tocar Tatooine) ---------- */
let yendo = false;
function bajar() {
  if (yendo) return; yendo = true;
  document.body.classList.add("ui-oculta");
  // la escena empuja hacia el planeta
  fondo.style.transformOrigin = "61% 54%";
  fondo.style.transition = "transform 1.7s cubic-bezier(.5,0,.75,0)";
  fondo.style.transform = "scale(3)";
  setTimeout(() => $("velo").classList.add("negro"), 900);
  setTimeout(() => location.href = "../04-tatooine-planeta/index.html", 1700);
}
$("tatooine").onclick = bajar;

/* ---------- Sonido ambiente cósmico ---------- */
let audio = null, sonando = false;
function iniciarAudio() {
  if (audio) return;
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const maestro = ac.createGain(); maestro.gain.value = 0; maestro.connect(ac.destination);
  [55, 55.3, 82.5].forEach((f, i) => { const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f;
    const g = ac.createGain(); g.gain.value = i === 2 ? .06 : .12;
    const lfo = ac.createOscillator(); lfo.frequency.value = .05 + i * .03; const lg = ac.createGain(); lg.gain.value = .04;
    lfo.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(maestro); o.start(); lfo.start(); });
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .5;
  const ruido = ac.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
  const fil = ac.createBiquadFilter(); fil.type = "lowpass"; fil.frequency.value = 320;
  const rg = ac.createGain(); rg.gain.value = .05; ruido.connect(fil); fil.connect(rg); rg.connect(maestro); ruido.start();
  maestro.gain.linearRampToValueAtTime(.5, ac.currentTime + 3);
  audio = { ac, maestro }; sonando = true; $("son").classList.add("activo");
}
addEventListener("pointerdown", iniciarAudio, { once: true });
$("son").onclick = e => { e.stopPropagation(); if (!audio) return iniciarAudio();
  sonando = !sonando; audio.maestro.gain.linearRampToValueAtTime(sonando ? .5 : 0, audio.ac.currentTime + .4); $("son").classList.toggle("activo", sonando); };

/* ---------- Llegada: salida del túnel azul de hiperespacio (empalma con la galaxia) ---------- */
(function salto() {
  const c = $("salto"), g = c.getContext("2d");
  let w, h, cxp, cyp; const re = () => { w = c.width = innerWidth; h = c.height = innerHeight; cxp = w / 2; cyp = h / 2; };
  re(); addEventListener("resize", re);
  const diag = Math.hypot(w, h);
  const est = Array.from({ length: 1100 }, () => nace(true));
  function nace(ini) { const a = Math.random() * Math.PI * 2; return { a, r: ini ? Math.random() * diag * .5 : Math.random() * 20, z: Math.random() }; }
  const blobs = Array.from({ length: 9 }, () => ({ a: Math.random() * Math.PI * 2, rad: .1 + Math.random() * .42, w: .28 + Math.random() * .5, giro: (Math.random() - .5) * .5 }));
  const dur = 1150, t0 = performance.now();
  function paso(t) {
    const k = Math.min(1, (t - t0) / dur);
    const I = Math.pow(1 - k, .8) * .8;                   // el túnel azul colapsa suave (sin fogonazo)
    const vel = (1 - Math.pow(k, .9)) * 96 + 2;           // llega rapidísimo y desacelera
    g.globalCompositeOperation = "source-over";
    g.fillStyle = `rgba(6,16,46,${.30 + .08 * I})`; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    const gr = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, diag * .62);
    gr.addColorStop(0, `rgba(170,205,255,${.6 * I})`);
    gr.addColorStop(.22, `rgba(100,160,255,${.5 * I})`);
    gr.addColorStop(.55, `rgba(30,80,205,${.3 * I})`);
    gr.addColorStop(1, "rgba(8,26,86,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (const b of blobs) {
      b.a += b.giro * .035;
      const bx = cxp + Math.cos(b.a) * diag * b.rad, by = cyp + Math.sin(b.a) * diag * b.rad, br = diag * b.w * (.45 + .55 * I);
      const bg = g.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, `rgba(180,214,255,${.2 * I})`); bg.addColorStop(1, "rgba(60,120,235,0)");
      g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill();
    }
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
    // revela la escena (lejos) hacia el final del túnel; luego la cámara se acerca
    if (k > .62) c.style.opacity = Math.max(0, 1 - (k - .62) / .38);
    if (k >= 1) { c.remove(); return; }
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();

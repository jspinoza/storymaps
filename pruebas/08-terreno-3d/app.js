/* Prueba 08 · terreno 3D de Tatooine. Una malla de 512×341 vértices se levanta con un mapa de alturas y lleva la imagen encima.
   Tres variantes para comparar:
   auto: la pintura del mapa (mundo.jpg) con alturas calculadas por código desde su brillo (suavizado).
   gpt:  la pintura con un mapa de alturas generado por ChatGPT (gpt-alturas.png, si existe).
   sat:  una vista satelital nueva de la región (sat.jpg) con su propio mapa de alturas (sat-alturas.png). */
const T = THREE, lienzo = document.getElementById("c");
const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true }); render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.outputEncoding = T.sRGBEncoding;

const escena = new T.Scene();
const PL = new URLSearchParams(location.search).get("p") || "tatooine", HO = PL === "hoth";   // qué planeta muestra el terreno
if (HO) document.body.classList.add("hoth");
const BRUMA = new T.Color(HO ? 0xc9d6e4 : 0xd9b78c); render.setClearColor(BRUMA);
escena.fog = new T.FogExp2(BRUMA, .032);
/* Cielo: bruma cálida en el horizonte que sube a azul oscuro y al negro del espacio */
const cielo = new T.Mesh(new T.SphereGeometry(600, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; void main(){ float h = vP.y;
    vec3 c = mix(HORIZONTE, vec3(.33,.36,.48), smoothstep(-.02, .18, h));
    c = mix(c, vec3(.02,.03,.07), smoothstep(.15, .6, h));
    gl_FragColor = vec4(c, 1.); }`.replace("HORIZONTE", HO ? "vec3(.78,.84,.92)" : "vec3(.85,.72,.55)") }));
escena.add(cielo);
/* Los dos soles de Tatooine */
const solTex = new T.TextureLoader().load("sol.png"); solTex.encoding = T.sRGBEncoding;
[[0xfff0d0, -60, 28, -90, 10], [0xffb070, -48, 24, -98, 7]].forEach(([c, x, y, z, s]) => {
  const sp = new T.Sprite(new T.SpriteMaterial({ map: solTex, color: c, fog: false, depthWrite: false, blending: T.AdditiveBlending }));
  sp.position.set(x, y, z); sp.scale.setScalar(s); escena.add(sp); });
const cam = new T.PerspectiveCamera(42, 1, .01, 2000);
const AN = 12, AL = 8, RPLAN = 140;                 // RPLAN: radio del planeta en estas unidades (curvatura)                                       // tamaño del terreno (proporción 3:2)
const geo = new T.PlaneGeometry(AN, AL, 511, 340); geo.rotateX(-Math.PI / 2);
const base = geo.attributes.position.array.slice();
const mat = new T.MeshStandardMaterial({ map: new T.TextureLoader().load("../04-tatooine-planeta/mundo.jpg", t => t.encoding = T.sRGBEncoding), roughness: .95, metalness: 0, transparent: true, side: T.DoubleSide });
const MEZCLA = HO ? "0.0" : "0.85";
const detalleTex = new T.TextureLoader().load("kit/detalle-arena.jpg"); detalleTex.wrapS = detalleTex.wrapT = T.MirroredRepeatWrapping; detalleTex.anisotropy = 8;
const detalleU = { cerca: { value: 0 } };
mat.onBeforeCompile = sh => {
  sh.uniforms.detalle = { value: detalleTex }; sh.uniforms.cerca = detalleU.cerca;
  sh.fragmentShader = "uniform sampler2D detalle; uniform float cerca;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
    float dl = dot(texture2D(detalle, vUv * 60.).rgb, vec3(.3, .55, .15)) / .5;
    float dl2 = dot(texture2D(detalle, vUv * 230. + .37).rgb, vec3(.3, .55, .15)) / .5;
    `);                       // los bordes del mapa se funden con la superficie del planeta
  sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
    vec2 q = vUv; float b = smoothstep(0., .12, q.x) * smoothstep(1., .88, q.x) * smoothstep(0., .12, q.y) * smoothstep(1., .88, q.y);
    gl_FragColor.a *= b;
    float lu = dot(gl_FragColor.rgb, vec3(.3, .55, .15));             // gradación de color: menos saturado y hacia el tono arena del planeta
    vec3 c = mix(vec3(lu), gl_FragColor.rgb, .6) * vec3(1.06, .97, .9);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, c, MEZCLA);`).replace(/MEZCLA/g, MEZCLA); };
/* Superficie del planeta alrededor: disco curvo grande con la textura realista del globo */
const suelo = (() => {                                // superficie del planeta alrededor, ahora con relieve propio
  const g = new T.PlaneGeometry(260, 260, 420, 420); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv.array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i] * 10;
  const PIEL = HO ? "../07-atlas-3d/hoth-real.png" : "tatooine-real.png";
  const t = new T.TextureLoader().load(PIEL); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 8;
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, color: HO ? 0xffffff : 0xf0a060, roughness: 1, metalness: 0, side: T.DoubleSide })); m.renderOrder = -1;
  new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = PIEL; }).then(img => {           // relieve a partir del brillo de la misma textura (suavizado), con la curvatura del planeta
    const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
    const cx = c.getContext("2d"); cx.filter = "blur(2px)"; cx.drawImage(img, 0, 0, W, H);
    const d = cx.getImageData(0, 0, W, H).data, p = g.attributes.position.array;
    for (let i = 0, n = p.length / 3; i < n; i++) {
      const x = p[i * 3], z = p[i * 3 + 2], esp = a => Math.abs(((a / 2) % 1) * 2 - 1), u = Math.min(.999, esp(uv[i * 2])), v = Math.min(.999, esp(uv[i * 2 + 1]));   // espejado: sin costuras
      const k = (Math.min(H - 1, ((1 - v) * H) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4,   // dentro de la imagen (antes se salía y daba huecos negros)
         h = (d[k] * .3 + d[k + 1] * .55 + d[k + 2] * .15) / 255;
      const e = Math.max(Math.abs(x) / 6.6, Math.abs(z) / 4.4), lejos = Math.min(1, Math.max(0, (e - .95) / 1.4)); const sm = lejos * lejos * (3 - 2 * lejos);   // bajo el mapa, hundido; sube suave hacia afuera
      const f = sm;
      p[i * 3 + 1] = -.32 * (1 - f) + (-.06 + (h - .5) * .9) * f - (x * x + z * z) / (2 * RPLAN);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  });
  return m; })();
const terreno = new T.Mesh(geo, mat);  escena.add(suelo, terreno);
const sol = new T.DirectionalLight(0xfff0d8, 1.45); sol.position.set(-6, 5, -3); escena.add(sol, sol.target);

const DIR_SOL = sol.position.clone().normalize();
function seguirSombra() {                                 // la caja de sombras sigue a la cámara y se ajusta a lo que se ve (más nítida de cerca)
  const r = Math.max(.6, Math.min(7, d * .9)), c = sol.shadow.camera;
  sol.target.position.copy(foco); sol.position.copy(foco).addScaledVector(DIR_SOL, 20);
  c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 45; c.updateProjectionMatrix();
}
const sol2 = new T.DirectionalLight(0xffa060, .35); sol2.position.set(-4, 3, -6); escena.add(sol2);
escena.add(new T.HemisphereLight(0xcfe0ff, 0x7a4a2a, .55));

const carga = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
function alturasDe(img, suavizar) {          // devuelve Float32Array 512×341 con 0..1
  const W = 512, H = 341, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); if (suavizar) g.filter = `blur(${suavizar}px)`; g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
  let mn = 1, mx = 0;
  for (let i = 0; i < W * H; i++) { const v = (d[i * 4] * .3 + d[i * 4 + 1] * .55 + d[i * 4 + 2] * .15) / 255; a[i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - mn) / (mx - mn || 1);
  return a;
}
let alturas = null;
function aplicarAlturas() {
  const p = geo.attributes.position.array, k = document.getElementById("alto").value / 100 * 1.2;
  for (let i = 0, n = p.length / 3; i < n; i++) { const x = base[i * 3], z = base[i * 3 + 2];
    const bx = Math.min(1, (AN / 2 - Math.abs(x)) / 1.2), bz = Math.min(1, (AL / 2 - Math.abs(z)) / 1.0), bb = Math.max(0, Math.min(bx, bz));   // bordes planos
    p[i * 3 + 1] = (alturas ? (alturas[i] - .42) * k * bb - .12 * (1 - bb) : 0) - (x * x + z * z) / (2 * RPLAN); }
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
}
/* Lugares pintados con ChatGPT: cada recorte (512 px de mundo.jpg) se pega encima con el borde difuminado. */
const PARCHES = [{ src: "lugares/anchorhead2-gpt.png", x: 1092, y: 698, t: 512 },
  { src: "lugares/dunas-gpt.png", x: 1152, y: 1050, t: 512 }, { src: "lugares/tusken-gpt.png", x: 1737, y: 548, t: 512 },
  { src: "lugares/reptador-gpt.png", x: 1500, y: 688, t: 512 }];
const PARCHES_HOTH = [{ src: "hoth/cueva-gpt.png", x: 31, y: 361, t: 384 }];   // la criatura escondida en la cueva
let mapaComp = null;
function mapaCompuesto(base = "../04-tatooine-planeta/mundo.jpg", lista = PARCHES, W = 3072, Hh = 2048) {
  if (mapaComp) return mapaComp;
  const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d");
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; mapaComp = t;
  carga(base).then(async img => {
    g.drawImage(img, 0, 0, W, Hh); t.needsUpdate = true;
    for (const p of lista) { const im = await carga(p.src), o = document.createElement("canvas"); o.width = o.height = p.t; const q = o.getContext("2d");
      q.drawImage(im, 0, 0, p.t, p.t); q.globalCompositeOperation = "destination-in";
      const gr = q.createRadialGradient(p.t / 2, p.t / 2, p.t * .28, p.t / 2, p.t / 2, p.t * .49); gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)");
      q.fillStyle = gr; q.fillRect(0, 0, p.t, p.t); g.drawImage(o, p.x, p.y); t.needsUpdate = true; }
  });
  return t;
}
const tex = src => { const t = new T.TextureLoader().load(src); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
async function variante(v) {
  document.querySelectorAll("#ui button").forEach(b => b.classList.toggle("activo", b.dataset.v === v));
  try {
    if (v === "auto") { mat.map = tex("../04-tatooine-planeta/mundo.jpg"); alturas = alturasDe(await carga("../04-tatooine-planeta/mundo.jpg"), 3); }
    if (v === "gpt" && HO) { mat.map = mapaCompuesto("hoth/mundo.png", PARCHES_HOTH, 1536, 1024); alturas = alturasDe(await carga("hoth/alturas.png"), 2.5);
      /* El mapa de alturas trae un hoyo hondo en la cueva: estira la pintura y la boca se ve enorme. Se rellena al nivel de su borde. */
      const cu = .13, cv = .53, r = .07, W = 512, Hh = 341; let suma = 0, n = 0;
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x / W - cu) * 1.5, y / Hh - cv); if (d > r && d < r * 1.25) { suma += alturas[y * W + x]; n++; } }
      const borde = suma / n;
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x / W - cu) * 1.5, y / Hh - cv); if (d < r) { const i = y * W + x, f = Math.min(1, (r - d) / (r * .4)); alturas[i] = Math.max(alturas[i], alturas[i] + (borde - alturas[i]) * f); } } }
    else if (v === "gpt") { mat.map = mapaCompuesto(); alturas = alturasDe(await carga("gpt-alturas.png"), 1.5); }
    if (v === "sat") { mat.map = tex("sat.png"); alturas = alturasDe(await carga("sat-alturas.png"), 1.5); }
  } catch (e) { alturas = null; document.getElementById("nota").textContent = "Esta variante todavía no tiene sus imágenes."; }
  mat.needsUpdate = true; aplicarAlturas();   // sin casas: solo la proyección del mapa (el kit queda en kit.js para más adelante)
}
/* Piloto del kit: Anchorhead generado por código sobre el terreno, y la fosa de Carkoon hundida en el relieve */
let pueblos = null;
const altXZ = (x, z) => { const u = x / AN + .5, v = z / AL + .5; return alturaEn(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v))); };
function poblar() {
  if (pueblos) escena.remove(pueblos);
  const c = (id) => { const [px, py] = POS[id]; return new T.Vector3(((px + 2176) / 6144 - .5) * AN, 0, ((py + 1408) / 4096 - .5) * AL); };
  const f = c("carkoon"); KIT.fosa(geo, f.x, f.z, .16, .12);
  pueblos = new T.Group();
  pueblos.add(KIT.pueblo({ centro: c("anchorhead"), radio: .34, casas: 14, torres: 6, alturaEn: altXZ, semilla: 7, escala: .055 }));
  pueblos.add(KIT.pueblo({ centro: c("granja"), radio: .11, casas: 2, torres: 4, alturaEn: altXZ, semilla: 3, escala: .055 }));
  escena.add(pueblos);
}
document.querySelectorAll("#ui button").forEach(b => b.onclick = () => variante(b.dataset.v));
document.getElementById("alto").oninput = aplicarAlturas;

/* cámara orbital */
let d = 12, giro = .2, incl = 1.0; const foco = new T.Vector3();
let arr = null, mover = false;
lienzo.addEventListener("pointerdown", e => { arr = [e.clientX, e.clientY]; mover = e.shiftKey; lienzo.setPointerCapture(e.pointerId); });
lienzo.addEventListener("pointermove", e => { if (!arr) return; const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; arr = [e.clientX, e.clientY];
  if (mover) { foco.x -= (Math.cos(giro) * dx + Math.sin(giro) * dy) * d * .0015; foco.z -= (-Math.sin(giro) * dx + Math.cos(giro) * dy) * d * .0015; }
  else { giro -= dx * .005; incl = Math.min(1.45, Math.max(.15, incl - dy * .004)); } });
lienzo.addEventListener("pointerup", () => arr = null);
lienzo.addEventListener("wheel", e => { e.preventDefault(); d = Math.min(D_MAX, Math.max(1.2, d * Math.exp(e.deltaY * .0012))); }, { passive: false });
const D_MAX = 13;                                       // solo se navega dentro del mapa 3D real: foco acotado y distancia máxima
function acotar() { foco.x = Math.max(-AN * .5, Math.min(AN * .5, foco.x)); foco.z = Math.max(-AL * .5, Math.min(AL * .5, foco.z)); incl = Math.min(1.25, incl); }
/* Llegada desde el atlas: la cámara empieza en picada, muy alta y con el norte arriba (como termina la bajada sobre el planeta),
   y se acerca e inclina hasta la vista del terreno. */
const EMBED = /embed=1/.test(location.search); let listoAtlas = false; addEventListener("message", e => { if (e.data === "empieza") listoAtlas = true; });
let llegada = /desde=atlas/.test(location.search) ? { t0: 0, ms: 3600 } : null;
function cuadro() {
  if (llegada) { if (!llegada.t0 && alturas && (!EMBED || listoAtlas)) llegada.t0 = performance.now();
    const k = Math.min(1, (llegada.t0 ? performance.now() - llegada.t0 : 0) / llegada.ms), e = 1 - Math.pow(1 - k, 3);
    d = Math.exp(Math.log(10) + (Math.log(7.5) - Math.log(10)) * e); const q = Math.max(0, (k - .3) / .7); incl = .02 + .93 * q * q * (3 - 2 * q);
    giro = .2 * e; if (k >= 1) llegada = null; }
  if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / (vuelo.ms || 1100)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    foco.lerpVectors(vuelo.de, vuelo.a, e); d = vuelo.d0 + (vuelo.d1 - vuelo.d0) * e;
    if (vuelo.i1 !== undefined) { incl = vuelo.i0 + (vuelo.i1 - vuelo.i0) * e; giro = vuelo.g0 + (vuelo.g1 - vuelo.g0) * e; }
    if (k >= 1) vuelo = null; }
  acotar(); seguirSombra();
  detalleU.cerca.value = Math.max(0, Math.min(1, (3.2 - d) / 2.4));
  const W = innerWidth, H = innerHeight; render.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  cam.position.set(foco.x + Math.sin(incl) * Math.sin(giro) * d, foco.y + Math.cos(incl) * d, foco.z + Math.sin(incl) * Math.cos(giro) * d);
  cam.lookAt(foco); render.render(escena, cam); ponerLetreros(); requestAnimationFrame(cuadro);
}
/* Letreros de los lugares, clavados en el terreno. Las posiciones son las del mapa de la escena de Tatooine
   (píxeles de planeta.jpg, 1536×1024); la pintura del terreno (mundo.jpg) abarca 4 veces ese mapa, con él al centro. */
const POS = { moseisley: [1232, 160], choza: [236, 120], dunas: [640, 1204], canon: [1336, 480], granja: [192, 478],
  anchorhead: [520, 500], tosche: [688, 608], mendigo: [1000, 650], tusken: [1810, 200], jabba: [-1376, -800], bestine: [776, -1000],
  mosespa: [2800, -760], arena: [3390, -790], carkoon: [-1264, 1812], mospelgo: [3020, 1880] };
if (HO) { for (const k in POS) delete POS[k]; window.HOTH.nuevos.forEach(l => POS[l.id] = [l.u * 6144 - 2176, l.v * 4096 - 1408]); }
const NOMBRES = {};
(HO ? [] : window.HISTORIA?.lugares || []).forEach(l => NOMBRES[l.id] = l.nombre);
((HO ? window.HOTH : window.TATOOINE)?.nuevos || []).forEach(l => NOMBRES[l.id] = NOMBRES[l.id] || l.nombre);
const PRINCIPALES = HO ? ["base", "batalla", "cueva"] : ["moseisley", "choza", "dunas", "canon", "granja"];
const lugares = Object.entries(POS).sort((a, b) => PRINCIPALES.includes(b[0]) - PRINCIPALES.includes(a[0])).map(([id, [x, y]]) => {
  const u = (x + 2176) / 6144, v = (y + 1408) / 4096;
  const el = document.createElement("div"); el.className = "lugar" + (PRINCIPALES.includes(id) ? "" : " otra");
  el.innerHTML = `<b>${NOMBRES[id] || id}</b><i></i><s></s>`; document.getElementById("rotulos").append(el);
  el.onclick = () => { abrirFicha(id); volarA(u, v); };
  return { id, u, v, el, p: new T.Vector3() };
});
function alturaEn(u, v) {                                 // altura del terreno en (u, v) usando el mismo cálculo de la malla
  const i = Math.min(340, Math.round(v * 340)) * 512 + Math.min(511, Math.round(u * 511));
  return geo.attributes.position.array[i * 3 + 1];
}
function ponerLetreros() {
  const W = innerWidth, H = innerHeight, cajas = [];
  lugares.forEach(l => {
    l.p.set((l.u - .5) * AN, alturaEn(l.u, l.v) + .02, (l.v - .5) * AL);
    const v = l.p.clone().project(cam), dentro = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, an = l.el._w || (l.el._w = l.el.offsetWidth || 120);
    const caja = [x - an / 2, y - 62, x + an / 2, y - 30];   // no se pisan: gana el más importante (van primero)
    const choca = cajas.some(c => caja[0] < c[2] && caja[2] > c[0] && caja[1] < c[3] && caja[3] > c[1]);
    l.el.style.display = dentro && !choca ? "flex" : "none"; if (dentro && !choca) cajas.push(caja);
    l.el.style.left = x + "px"; l.el.style.top = y + "px";
    l.el.style.opacity = Math.max(.35, Math.min(1, 1.6 - cam.position.distanceTo(l.p) / 16));
  });
}
/* Ficha del lugar: descripción, galería y QUIÉNES PASARON POR AQUÍ (Episodio IV + otras obras), filtrable por personaje */
const H = HO ? { lugares: [], eventos: [], personajes: [], horaInicio: 0 } : window.HISTORIA, T2 = HO ? window.HOTH : window.TATOOINE, IMG = HO ? "../../datos/img/hoth/" : "../../datos/img/sw-ep4/";
const ORDEN = Object.keys(T2.obras);
const nombreDe = q => (H.personajes.find(p => p.id === q) || {}).nombre || T2.personajes?.[q] || q;
const hora = t => { const h = H.horaInicio + t, dia = 1 + Math.floor(h / 24), hh = Math.floor(h % 24), mm = Math.round((h % 1) * 60);
  return `Día ${dia} · ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
function visitasDe(id) {
  const vs = H.eventos.filter(e => e.lugar === id).map(e => ({ obra: "ep4", texto: e.titulo, quienes: e.quienes || [], t: e.t }));
  const hayEp4 = vs.length > 0;
  (T2.otras[id] || []).forEach(([obra, texto, quienes]) => { if (!(obra === "ep4" && hayEp4)) vs.push({ obra, texto, quienes: quienes || [] }); });
  return vs.sort((a, b) => ORDEN.indexOf(a.obra) - ORDEN.indexOf(b.obra) || (a.t || 0) - (b.t || 0));
}
let lugarAbierto = null, fichaQuien = null;
function abrirFicha(id, quien = null) {
  lugarAbierto = id; fichaQuien = quien;
  const l = (H.lugares.find(x => x.id === id)) || (T2.nuevos.find(x => x.id === id)) || { nombre: id }, vs = visitasDe(id);
  const cuenta = {}; vs.forEach(v => v.quienes.forEach(q => cuenta[q] = (cuenta[q] || 0) + 1));
  const gente = Object.entries(cuenta).sort((a, b) => b[1] - a[1]), mostradas = quien ? vs.filter(v => v.quienes.includes(quien)) : vs;
  const veces = n => n === 1 ? "1 vez" : n + " veces";
  const f = document.getElementById("ficha");
  f.innerHTML = `<button class="cerrar" title="Cerrar">×</button><h2>${l.nombre}</h2><p>${l.nota || ""}</p>
    ${l.imgs ? `<div class="galeria">${l.imgs.map(x => `<img src="${IMG + x}" alt="${l.nombre}" data-pie="${l.nombre}">`).join("")}</div>` : ""}
    ${gente.length ? `<h3>Quiénes pasaron por aquí</h3><div class="quienes-aqui">${gente.map(([q, n]) =>
      `<button data-quien="${q}" class="${q === quien ? "sel" : ""}"><b>${nombreDe(q)}</b><small>${veces(n)}</small></button>`).join("")}</div>` : ""}
    <h3>${quien ? `${nombreDe(quien)} vino ${veces(mostradas.length)}` : "Lo que pasó aquí"}</h3>
    <ol class="visitas">${mostradas.map(v => `<li><span class="obra">${T2.obras[v.obra] || v.obra}${v.t !== undefined ? " · " + hora(v.t) : ""}</span>
      <span>${v.texto}</span>${v.quienes.length ? `<span class="con">${v.quienes.map(nombreDe).join(" · ")}</span>` : ""}</li>`).join("") || "<li>Sin registros todavía.</li>"}</ol>
    ${quien ? `<button class="ver-todo" data-quien="">Ver todas las visitas</button>` : ""}`;
  f.hidden = false;
}
document.getElementById("ficha").onclick = e => {
  if (e.target.closest(".cerrar")) { document.getElementById("ficha").hidden = true; return; }
  if (e.target.tagName === "IMG") { const v = document.getElementById("visor"); v.querySelector("img").src = e.target.src; v.querySelector("p").textContent = e.target.dataset.pie; v.hidden = false; return; }
  const q = e.target.closest("[data-quien]"); if (q) abrirFicha(lugarAbierto, q.dataset.quien && q.dataset.quien !== fichaQuien ? q.dataset.quien : null);
};
document.getElementById("visor").onclick = () => document.getElementById("visor").hidden = true;
let vuelo = null;
function volarVista(a, d1, i1, g1, ms = 1800) { llegada = null; let g = g1; while (g - giro > Math.PI) g -= 2 * Math.PI; while (giro - g > Math.PI) g += 2 * Math.PI;
  vuelo = { t0: performance.now(), ms, de: foco.clone(), a, d0: d, d1, i0: incl, i1, g0: giro, g1: g }; }
const centroDe = id => { const [px, py] = POS[id], u = (px + 2176) / 6144, v = (py + 1408) / 4096; return new T.Vector3((u - .5) * AN, alturaEn(u, v), (v - .5) * AL); };
function verTodo() { pararRecorrido(); document.getElementById("ficha").hidden = true; volarVista(new T.Vector3(0, 0, .3), 13, .55, 0, 1600); }
/* Recorrido guiado: la cámara viaja de un lugar a otro siguiendo el camino del mapa, con un texto que lo describe. */
const RUTA = HO ? window.HOTH.ruta : ["granja", "anchorhead", "tosche", "mendigo", "canon", "tusken", "choza", "moseisley", "dunas", "jabba", "carkoon", "bestine", "mosespa", "arena", "mospelgo"];
let paso = -1, auto = null;
function irPaso(n) {
  paso = (n + RUTA.length) % RUTA.length; const id = RUTA[paso];
  const l = H.lugares.find(x => x.id === id) || T2.nuevos.find(x => x.id === id) || { nombre: id }, vs = visitasDe(id);
  document.getElementById("ficha").hidden = true;
  volarVista(centroDe(id), 3.6, .85, giro + .35 * (paso % 2 ? 1 : -1), 2400);
  const r = document.getElementById("recorrido");
  r.querySelector(".num").textContent = `${paso + 1} / ${RUTA.length}`;
  r.querySelector("h2").textContent = l.nombre;
  r.querySelector(".desc").textContent = l.nota || "";
  r.querySelector(".hecho").innerHTML = vs.length ? `<b>${T2.obras[vs[0].obra] || vs[0].obra}</b> · ${vs[0].texto}` : "";
  r.hidden = false;
}
function reloj() { clearTimeout(auto); if (document.getElementById("recorrido").dataset.auto === "1") auto = setTimeout(() => irPaso(paso + 1), 9000); }
function empezarRecorrido() { const r = document.getElementById("recorrido"); r.dataset.auto = "1"; r.querySelector(".pausa").textContent = "Pausa"; irPaso(0); reloj(); }
function pararRecorrido() { clearTimeout(auto); paso = -1; document.getElementById("recorrido").hidden = true; }
document.getElementById("recorrido").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const r = document.getElementById("recorrido");
  if (b.classList.contains("sig")) irPaso(paso + 1);
  if (b.classList.contains("ant")) irPaso(paso - 1);
  if (b.classList.contains("pausa")) { r.dataset.auto = r.dataset.auto === "1" ? "0" : "1"; b.textContent = r.dataset.auto === "1" ? "Pausa" : "Seguir"; }
  if (b.classList.contains("ficha")) { r.dataset.auto = "0"; r.querySelector(".pausa").textContent = "Seguir"; abrirFicha(RUTA[paso]); }
  if (b.classList.contains("salir")) { pararRecorrido(); return; }
  reloj();
};
document.getElementById("btnTodo").onclick = verTodo;
document.getElementById("btnRecorrido").onclick = empezarRecorrido;
addEventListener("keydown", e => { if (paso < 0) return; if (e.key === "ArrowRight") { irPaso(paso + 1); reloj(); } if (e.key === "ArrowLeft") { irPaso(paso - 1); reloj(); } if (e.key === "Escape") pararRecorrido(); });
function volarA(u, v) { vuelo = { t0: performance.now(), de: foco.clone(), a: new T.Vector3((u - .5) * AN, alturaEn(u, v), (v - .5) * AL), d0: d, d1: Math.min(d, 4) }; }   // el lugar queda justo al centro
const irA = new URLSearchParams(location.search).get("foco");          // ?foco=anchorhead acerca la cámara a ese lugar
if (irA && POS[irA]) { const [px, py] = POS[irA]; foco.set(((px + 2176) / 6144 - .5) * AN, 0, ((py + 1408) / 4096 - .5) * AL); d = +(new URLSearchParams(location.search).get("d") || 1.6); incl = .9; }
variante(new URLSearchParams(location.search).get("v") || "gpt"); cuadro();
/* Hoth: criatura de las nieves que sale de la cueva, camina un trecho y vuelve a entrar (hoja de 4 cuadros de ChatGPT). */
if (false) {   // quitada: el recorte sobre la pintura no queda bien (ver LEEME)
  const yt = new T.TextureLoader().load("hoth/yeti.png"); yt.encoding = T.sRGBEncoding; yt.repeat.set(.25, 1);   // PNG con transparencia
  const yeti = new T.Sprite(new T.SpriteMaterial({ map: yt, transparent: true, fog: true, depthWrite: false })); yeti.renderOrder = 10;   // se dibuja después del terreno (si no, su recuadro tapa la pintura)
  yeti.center.set(.5, .05); yeti.scale.set(.17, .17 * 724 / 543, 1); escena.add(yeti);
  /* Quieto y escondido: solo asoma la cabeza y los hombros desde la sombra, en el borde de la boca de la cueva. */
  yt.repeat.set(.11, 1); yt.offset.set(.14, 0);                          // mitad delantera de un cuadro: asoma desde detrás de la pared
  yeti.scale.set(.15 * .44, .15 * 724 / 543, 1); yeti.center.set(0, .04);
  const u = .131, v = .61; yeti.position.set((u - .5) * AN, alturaEn(u, v), (v - .5) * AL);
  yeti.material.color.setRGB(.62, .68, .78); yeti.material.opacity = 1;
}

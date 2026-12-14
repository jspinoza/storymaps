/* Prueba 07 · Atlas 3D: la interfaz de la prueba 05 (portada, barra, buscador, ficha, línea de tiempo, salto) con la galaxia en 3D
   al estilo "100,000 Stars". Las 5.444 marcas de datos/planetas.js van en su casilla real del mapa oficial, con algo de altura;
   la pintura (galaxia.jpg) es el disco de polvo, y miles de estrellas le dan volumen. Arrastrar gira; Mayús o botón derecho desplaza.
   La "vista" {x, y, z} se conserva: x,y = punto del plano que se mira, z = escala (como en 05); la cámara se aleja F/z. */
const $ = id => document.getElementById(id);
const lienzo = $("lienzo");
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
const escena = new THREE.Scene();
const FOV = 45;
const camara = new THREE.PerspectiveCamera(FOV, 1, .1, 1e5);
const cargar = new THREE.TextureLoader();

/* Cuadrícula → mundo (igual que 05). Centro de la galaxia ~ (10, 11); 50 unidades por casilla. En 3D: X = x, Z = -y, Y = altura. */
const S = 50, CX = 10, CY = 11, LADO = 20 * S;
const aw = (gx, gy) => [(gx - CX) * S, (CY - gy) * S];
const PINT = { x: -70, y: 28, lado: 1180 };      // dónde va la pintura (mismo calce que 05)
const azar = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
let tiempo = 0, tAnt = 0, warpVis = 0, viajeSis = null, galaxiaVis = 0, mapaVis = 0, mapaListo = false, velCampo = 1, viaje = null;

/* ---------- Disco de polvo: la pintura, con bordes que se funden (sin recuadro) ---------- */
const tex = cargar.load("galaxia.jpg"); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
const polvoMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { map: { value: tex }, op: { value: .95 } },
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float op; varying vec2 vU;
    void main(){ vec3 c = texture2D(map, vU).rgb; vec2 q = vU - .5; float r = length(q) * 2.;
      float a = atan(q.y, q.x); float borde = .99 + .04 * sin(a * 5. + 1.3) + .03 * sin(a * 11. + 4.);
      float m = smoothstep(borde, borde - .45, r) * smoothstep(.01, .1, dot(c, vec3(.3, .5, .2)));
      gl_FragColor = vec4(c * m * op, 1.); }` });
const polvo = new THREE.Mesh(new THREE.PlaneGeometry(PINT.lado, PINT.lado), polvoMat);
polvo.rotation.x = -Math.PI / 2; polvo.position.set(PINT.x, -1, -PINT.y); escena.add(polvo);

/* Resplandor suave del núcleo */
const brillo = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,240,215,1)"); r.addColorStop(.25, "rgba(255,200,140,.45)"); r.addColorStop(.6, "rgba(255,160,90,.1)"); r.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const nucleo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .3 }));
nucleo.scale.setScalar(300); nucleo.position.set(PINT.x, 0, -PINT.y); escena.add(nucleo);

/* ---------- Estrellas (shader con tamaño por distancia y titileo) ---------- */
const matEstrellas = (minPx, alfaMin) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { escala: { value: 1 }, tiempo: { value: 0 }, op: { value: 1 } },
  vertexShader: `attribute float tam; attribute vec3 col; varying vec3 vC; varying float vA; uniform float escala; uniform float tiempo;
    void main(){ vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p;
      float s = tam * escala * 300. / -p.z;
      vA = clamp(s/1.2, ${alfaMin.toFixed(2)}, 1.) * (.8 + .2 * sin(tiempo * (1.5 + fract(position.x * 7.13) * 3.) + position.z));
      gl_PointSize = clamp(s, ${minPx.toFixed(1)}, 30.); vC = col; }`,
  fragmentShader: `varying vec3 vC; varying float vA; uniform float op;
    void main(){ vec2 q = gl_PointCoord - .5; float r = length(q)*2.; if(r>1.) discard;
      float nucleo = exp(-r*r*14.), halo = exp(-r*3.5)*.5, rayo = (exp(-abs(q.x)*60.) + exp(-abs(q.y)*60.)) * (1.-r) * .45;
      gl_FragColor = vec4(vC * (nucleo*1.4 + halo + rayo) * vA * op, 1.); }` });
const estrellasMat = matEstrellas(1.6, .55), marcasMat = matEstrellas(2.6, 1);
function nube(pos, col, tam, mat) { const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("col", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("tam", new THREE.Float32BufferAttribute(tam, 1));
  const p = new THREE.Points(g, mat); p.frustumCulled = false; escena.add(p); return p; }
{
  const N = 256, bin = atob(window.DENSIDAD), px = new Uint8Array(bin.length);
  for (let q = 0; q < bin.length; q++) px[q] = bin.charCodeAt(q);
  const pos = [], col = [], tam = []; let i = 0, n = 0;
  while (i < 55000 && n < 3e6) { n++;
    const u = Math.random(), v = Math.random(), k = ((v * N | 0) * N + (u * N | 0)) * 3;
    const br = (px[k] + px[k + 1] + px[k + 2]) / 765;
    if (Math.random() > Math.pow(br, 1.6) * 1.4) continue;
    const lx = (u - .5) * PINT.lado, lz = (v - .5) * PINT.lado, r = Math.hypot(lx, lz);
    const grosor = (8 + 75 * Math.exp(-r / 95)) * (Math.random() < .18 ? 3 : 1);
    pos.push(PINT.x + lx + azar(-4, 4), gauss() * grosor, -PINT.y + lz + azar(-4, 4));
    const t = Math.random(), b = t < .6 ? [.75, .85, 1] : t < .85 ? [1, .92, .78] : [1, .7, .45], m = .55;
    col.push(b[0] * m + px[k] / 255 * (1 - m), b[1] * m + px[k + 1] / 255 * (1 - m), b[2] * m + px[k + 2] / 255 * (1 - m));
    tam.push(Math.random() < .015 ? 1.6 : .25 + Math.random() * .5); i++;
  }
  for (let q = 0; q < 4000; q++) {           // halo: estrellas sueltas en todas direcciones
    const th = Math.random() * 7, ph = Math.acos(2 * Math.random() - 1), rr = 900 * Math.pow(Math.random(), 1.4);
    pos.push(PINT.x + rr * Math.sin(ph) * Math.cos(th), rr * Math.cos(ph), -PINT.y + rr * Math.sin(ph) * Math.sin(th));
    const c = Math.random() < .6 ? [.8, .88, 1] : [1, .9, .75]; col.push(...c); tam.push(.3 + Math.random() * .7);
  }
  nube(pos, col, tam, estrellasMat);
}

/* ---------- Portada: solo estrellas como puntos que avanzan hacia el espectador ---------- */
const CAMPO = 2500, campoPos = new Float32Array(CAMPO * 3), campoTam = new Float32Array(CAMPO);
for (let i = 0; i < CAMPO; i++) { campoPos.set([azar(-1, 1), azar(-1, 1), azar(-1, -.02)], i * 3); campoTam[i] = azar(.6, 1.6); }
const campoGeo = new THREE.BufferGeometry();
campoGeo.setAttribute("position", new THREE.BufferAttribute(campoPos, 3));
campoGeo.setAttribute("tam", new THREE.BufferAttribute(campoTam, 1));
const campoMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  uniforms: { op: { value: 1 }, asp: { value: 1 } },
  vertexShader: `attribute float tam; uniform float asp; varying float vB;
    void main(){ float z = -position.z; vec2 p = position.xy / z * .35; p.x /= asp;
      gl_Position = vec4(p, 0., 1.); vB = smoothstep(1., .25, z); gl_PointSize = tam * (1.4 + 4. * (1. - z)); }`,
  fragmentShader: `uniform float op; varying float vB; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
    gl_FragColor = vec4(vec3(.95, .97, 1.) * exp(-r * r * 3.) * (.35 + vB) * op, 1.); }` });
const campo = new THREE.Points(campoGeo, campoMat); campo.frustumCulled = false; campo.renderOrder = 10; escena.add(campo);
function moverCampo(dt) {
  for (let i = 0; i < CAMPO; i++) { let z = campoPos[i * 3 + 2] + dt * .07 * velCampo;
    if (z > -.02) { z = -1; campoPos[i * 3] = azar(-1, 1); campoPos[i * 3 + 1] = azar(-1, 1); } campoPos[i * 3 + 2] = z; }
  campoGeo.attributes.position.needsUpdate = true;
}

/* ---------- Todas las marcas ---------- */
const COLOR_REG = { DC: [1, .95, .8], CO: [1, .9, .7], CL: [1, .82, .7], IR: [.95, .8, .9], ER: [.9, .78, .95],
  MR: [.7, .8, 1], OR: [.6, .78, 1], WS: [.55, .7, .95], UR: [.5, .6, .8], HU: [1, .6, .6], CS: [.8, .85, 1] };
const marcas = PLANETAS.map(([n, gx, gy, r, suns, sector, coord, img]) => {
  const [x, y] = aw(gx, gy); const rr = Math.hypot(x - PINT.x, y - PINT.y);
  return { n, x, y, h: gauss() * (4 + 40 * Math.exp(-rr / 110)), r, suns, sector, coord, img, id: n.toLowerCase().replace(/[^a-z0-9]/g, "") };
});
const idx = {}; marcas.forEach(m => { if (!(m.id in idx)) idx[m.id] = m; });
if (idx.tatooine) idx.tatooine.h = 0;
const p3 = (m, out = new THREE.Vector3()) => out.set(m.x, m.h || 0, -m.y);
let puntos;
{
  const pos = [], col = [], tam = [];
  marcas.forEach(m => { pos.push(m.x, m.h, -m.y); const c = COLOR_REG[m.r] || [.8, .85, 1], b = azar(.75, 1);
    col.push(c[0] * b, c[1] * b, c[2] * b); tam.push(m.img ? 1.3 : .9); });
  puntos = nube(pos, col, tam, marcasMat);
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
const ABRE = { tatooine: "3d", hoth: "3d" };   // sistemas con interior 3D
/* Cómo es cada sistema por dentro: textura del planeta, soles, color de la atmósfera y si se puede bajar a la superficie */
const INTERIOR = {
  tatooine: { piel: "tatooine-real.png", soles: 2, atm: [1, .74, .45], polvo: true, bajar: true },
  hoth: { piel: "hoth-real.png", soles: 1, atm: [.62, .8, 1], polvo: false, bajar: true }
};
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
const matRuta = new THREE.LineBasicMaterial({ color: 0xf5b54a, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false });
const capaRutas = new THREE.Group(); escena.add(capaRutas);
RUTAS.forEach(([, ids]) => {
  const pts = ids.map(id => idx[id]).filter(Boolean).map(m => p3(m));
  if (pts.length < 2) return;
  const c = new THREE.CatmullRomCurve3(pts);
  capaRutas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(100)), matRuta));
});

/* ---------- Cámara 3D ---------- */
const vista = { x: 0, y: 0, z: 1 };
let W = 0, H = 0, zAjuste = 1, giro = 0, incl = .72, enPortada = false, inclAnim = null;      // incl: ángulo desde la vertical (0 = desde arriba)
const F = () => H / (2 * Math.tan(FOV * Math.PI / 360));
function medir() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camara.aspect = W / H; camara.updateProjectionMatrix();
  const alto = H - (W < 760 ? 180 : 220), ancho = W - (W < 760 ? 30 : 120);
  zAjuste = Math.min(alto, ancho) / LADO;
}
const zMin = () => zAjuste * .45, zMax = () => zAjuste * 70;
function limitar() {
  vista.z = Math.min(zMax(), Math.max(zMin(), vista.z));
  const m = LADO * .6;
  vista.x = Math.max(-m, Math.min(m, vista.x)); vista.y = Math.max(-m, Math.min(m, vista.y));
}
function ponerCamara() {
  const d = F() / vista.z;
  camara.position.set(vista.x + Math.sin(incl) * Math.sin(giro) * d, Math.cos(incl) * d, -vista.y + Math.sin(incl) * Math.cos(giro) * d);
  camara.lookAt(vista.x, 0, -vista.y);
  camara.near = d * .01; camara.far = d * 20 + 4000; camara.updateProjectionMatrix(); camara.updateMatrixWorld();
}
const _v = new THREE.Vector3();
function aPantalla(x, y, h = 0) {          // [px, py, visible]
  _v.set(x, h, -y).project(camara);
  return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, _v.z < 1];
}
const _ray = new THREE.Raycaster(), _plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3();
function aMundo(px, py) {
  _ray.setFromCamera({ x: px / W * 2 - 1, y: 1 - py / H * 2 }, camara);
  return _ray.ray.intersectPlane(_plano, _hit) ? [_hit.x, -_hit.z] : [vista.x, vista.y];
}

const pedirCuadro = () => {}, arrancarAnim = () => {}, pararAnim = () => {};
function cuadro(t) {
  tiempo = t / 1000; const dt = Math.min(.05, (t - tAnt) / 1000 || 0); tAnt = t;
  if (viaje) {                                          // viaje: las estrellas aceleran y luego frenan al llegar
    const k = (t - viaje.t0) / 1000;
    velCampo = k < 2.4 ? 1 + 16 * Math.pow(k / 2.4, 2) : Math.max(1, 17 - (k - 2.4) * 9);
    if (k > 2 && !viaje.llego) { viaje.llego = true; enPortada = false; viaje.fin(); }
    if (k > 6) viaje = null;
  }
  galaxiaVis += ((enPortada ? 0 : 1) - galaxiaVis) * Math.min(1, dt * 1.1);
  if (viajeSis) {                                       // navegar en profundidad hacia un sistema: estrellas que pasan, aceleran y frenan
    const k = (t - viajeSis.t0) / 1000;
    warpVis = k < .6 ? k / .6 : k < 2.6 ? 1 : Math.max(0, 1 - (k - 2.6) / 1.4);
    velCampo = k < 1.8 ? 1 + 22 * Math.pow(k / 1.8, 2) : Math.max(1, 23 - (k - 1.8) * 14);
    if (k > 2.2 && !viajeSis.llego) { viajeSis.llego = true; viajeSis.fin(); }
    if (k > 4.2) { viajeSis = null; warpVis = 0; }
  }
  campoMat.uniforms.op.value = Math.max(1 - galaxiaVis, warpVis); campo.visible = galaxiaVis < .99 || warpVis > 0;
  if (campo.visible) { moverCampo(dt); campoMat.uniforms.asp.value = W / H; }
  mapaVis += ((mapaListo ? 1 : 0) - mapaVis) * Math.min(1, dt * 2);
  estrellasMat.uniforms.op.value = galaxiaVis; marcasMat.uniforms.op.value = mapaVis; matRuta.opacity = .3 * mapaVis;
  if (vuelo) avanzarVuelo(t);
  if (enPortada) giro += .0002;
  else if (!dedos.size && !vuelo && !inclAnim) giro += .00012;
  if (inclAnim) { const k = Math.min(1, (t - inclAnim.t0) / inclAnim.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    incl = inclAnim.de + (inclAnim.a - inclAnim.de) * e; if (inclAnim.g1 !== undefined) giro = inclAnim.g0 + (inclAnim.g1 - inclAnim.g0) * e; if (k >= 1) inclAnim = null; }
  if (SIS.activo) { estrellasMat.uniforms.tiempo.value = tiempo; marcasMat.uniforms.op.value = 0; matRuta.opacity = 0;
    polvoMat.uniforms.op.value = .5; nucleo.material.opacity = .15; cuadroSistema(t); 
requestAnimationFrame(cuadro); return; }
  ponerCamara();
  const zr = vista.z / zAjuste;
  estrellasMat.uniforms.tiempo.value = marcasMat.uniforms.tiempo.value = tiempo;
  estrellasMat.uniforms.escala.value = marcasMat.uniforms.escala.value = renderer.getPixelRatio();
  polvoMat.uniforms.op.value = galaxiaVis * .95 * Math.min(1, Math.max(.25, 1.25 - zr / 30));
  nucleo.material.opacity = galaxiaVis * .3 * Math.min(1, Math.max(0, 1.4 - zr / 4));
  animarViaje();
  renderer.render(escena, camara);
  colocarRotulos();
  requestAnimationFrame(cuadro);
}

const zr0 = () => vista.z / zAjuste;
function colocarRotulos() {
  const zr = zr0();
  regiones.forEach(r => { const [px, py, ok] = aPantalla(r.x, r.y); r.el.style.left = px + "px"; r.el.style.top = py + "px";
    const v = r.cerca ? Math.min(1, Math.max(0, (zr - 2) * .6)) : Math.max(0, Math.min(.85, 1.3 - zr * .18));
    r.el.style.opacity = capas.regiones && ok ? v : 0; });
  const cajas = [];
  const choca = c => cajas.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]);
  importantes.forEach(m => { const [px, py, ok] = aPantalla(m.x, m.y, m.h); m.el.style.left = px + "px"; m.el.style.top = py + "px";
    const an = m.el._w || (m.el._w = m.el.querySelector("span").offsetWidth + 22);
    const caja = [px - 6, py - 9, px - 6 + an, py + 9];
    const ver = ok && capas.nombres && !choca(caja) && (!foco || foco.has(m.id) || m === elegido);
    m.el.classList.toggle("oculto", !ver); m.el.style.visibility = ok ? "" : "hidden"; if (ver) cajas.push(caja); });
  let usados = 0;
  if (capas.nombres && zr > 3.2) {
    const cand = [];
    for (const m of marcas) {
      if (m.imp) continue;
      const [px, py, ok] = aPantalla(m.x, m.y, m.h);
      if (!ok || px < 60 || px > W - 60 || py < 70 || py > H - 110) continue;
      cand.push([m, px, py]); if (cand.length > 600) break;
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
  const m = elegido;                                       // viaje en profundidad: la cámara se lanza hacia el sistema entre estrellas
  inclAnim = { t0: performance.now(), ms: 2200, de: incl, a: 1.32 };
  volar(m.x, m.y, zMax(), 2200);
  viajeSis = { t0: performance.now(), fin: () => entrarSistema(m) };
};

/* ---------- Interior del sistema en 3D (misma técnica): soles, órbita y planeta con textura ----------
   Escena aparte con unidades propias (sin problemas de precisión). De fondo se sigue viendo la galaxia real:
   la cámara de la galaxia se pone en la posición del sistema con la misma orientación que la del sistema. */
const SIS = { activo: false, m: null, escena: new THREE.Scene(), cam: new THREE.PerspectiveCamera(45, 1, .001, 5000),
  d: 40, giro: .4, incl: 1.12, foco: new THREE.Vector3(), anim: null, nivel: "sistema" };
const ORB = 7, RPL = .32, ANG_PL = 2.2;
const planetaPos = new THREE.Vector3(Math.cos(ANG_PL) * ORB, 0, Math.sin(ANG_PL) * ORB);
{
  const E = SIS.escena;
  const solTex = cargar.load("sol.png"); solTex.encoding = THREE.sRGBEncoding;
  const sol = (col, x, z, tam) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: solTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(x, 0, z); sp.scale.setScalar(tam); E.add(sp);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, color: col, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 }));
    h.position.copy(sp.position); h.scale.setScalar(tam * 4); E.add(h); sp.userData.halo = h; return sp; };
  SIS.soles = [sol(0xfff0d0, -.45, .15, 1.3), sol(0xffb070, .55, -.2, .95)];      // Tatooine: dos soles
  E.add(new THREE.PointLight(0xfff1dc, 1.25, 0, 0), new THREE.AmbientLight(0x3a4870, .18));
  const s2 = new THREE.PointLight(0xff9a58, .35, 0, 0); s2.position.set(.55, 0, -.2); E.add(s2); SIS.luz2 = s2;
  const pts = Array.from({ length: 256 }, (_, i) => { const a = i / 256 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * ORB, 0, Math.sin(a) * ORB); });
  SIS.orbita = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x9fbcff, transparent: true, opacity: .35, depthWrite: false }));
  SIS.orbita.visible = false;
  { const op = [], oc = []; for (let i = 0; i < 2600; i++) { const a = Math.random() * Math.PI * 2, r = ORB + (Math.random() + Math.random() - 1) * .35;
      op.push(Math.cos(a) * r, (Math.random() - .5) * .12, Math.sin(a) * r); const b = .4 + Math.random() * .6; oc.push(.85 * b, .88 * b, 1 * b); }
    const og = new THREE.BufferGeometry(); og.setAttribute("position", new THREE.Float32BufferAttribute(op, 3)); og.setAttribute("color", new THREE.Float32BufferAttribute(oc, 3));
    SIS.anillo = new THREE.Points(og, new THREE.PointsMaterial({ map: brillo, vertexColors: true, size: .07, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }));
    E.add(SIS.anillo); }
  const piel = cargar.load("tatooine-real.png");   // anterior (pintada): tatooine.jpg piel.encoding = THREE.sRGBEncoding; piel.anisotropy = 8;
  /* Planeta con luz de cine: terminador suave con banda cálida, lado de noche azulado que deja ver el relieve,
     dispersión atmosférica en el borde iluminado, capa de polvo/nubes que gira aparte y halo exterior. */
  const solDir = new THREE.Vector3().sub(planetaPos).normalize();
  SIS.planeta = new THREE.Mesh(new THREE.SphereGeometry(RPL, 160, 120), new THREE.ShaderMaterial({
    uniforms: { map: { value: piel }, luz: { value: solDir }, borde: { value: new THREE.Vector3(1, .72, .45) } },
    vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position,1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 luz; uniform vec3 borde; varying vec2 vU; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 c = texture2D(map, vU).rgb; c = pow(c, vec3(2.2));
        float nl = dot(normalize(vN), luz);
        float dia = smoothstep(-.18, .55, nl);
        float banda = exp(-pow((nl - .02) / .12, 2.)) * .55;          // borde del día, cálido
        vec3 luzSol = vec3(1., .93, .82) * 1.25;
        vec3 col = c * (luzSol * dia + vec3(.10, .13, .22) * (1. - dia)) + c * vec3(1., .45, .2) * banda;
        float fr = pow(1. - max(dot(normalize(vN), vV), 0.), 2.6);
        col += borde * fr * .9 * smoothstep(-.3, .6, nl) + vec3(.25, .35, .7) * fr * .25 * (1. - dia);
        col = col / (1. + col * .35);                                   // tono suave tipo película
        gl_FragColor = vec4(pow(col, vec3(1. / 2.2)), 1.); }` }));
  SIS.planeta.position.copy(planetaPos); E.add(SIS.planeta);
  const nubesTex = cargar.load("nubes.png"); nubesTex.encoding = THREE.sRGBEncoding;
  SIS.nubes = new THREE.Mesh(new THREE.SphereGeometry(RPL * 1.012, 128, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: nubesTex }, luz: { value: solDir } },
    vertexShader: `varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 luz; varying vec2 vU; varying vec3 vN;
      void main(){ vec4 t = texture2D(map, vU); float dia = smoothstep(-.15, .5, dot(normalize(vN), luz));
        gl_FragColor = vec4(vec3(1., .9, .78) * (.15 + .85 * dia), t.a * .3); }` }));
  SIS.nubes.position.copy(planetaPos); E.add(SIS.nubes);
  /* Parche del mapa de Tatooine (la misma pintura de la escena del planeta) pegado a la superficie del globo.
     Se hace visible al bajar: la cámara se posa encima y el parche llena la pantalla antes de pasar a la escena. */
  const mapaTex = cargar.load("../04-tatooine-planeta/mundo.jpg"); mapaTex.encoding = THREE.sRGBEncoding; mapaTex.anisotropy = 8;
  const PW = .9, PH = .6, PHI = 1.9;                       // ancho y alto del parche (radianes) y longitud donde va
  SIS.parche = new THREE.Mesh(new THREE.SphereGeometry(RPL * 1.0015, 96, 64, PHI - PW / 2, PW, Math.PI / 2 - PH / 2, PH), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: mapaTex }, op: { value: 0 }, luz: { value: solDir } },
    vertexShader: `varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float op; uniform vec3 luz; varying vec2 vU; varying vec3 vN;
      void main(){ vec2 q = vU;   // la geometría del parche ya trae uv 0..1 en todo su ancho y alto
        vec3 c = texture2D(map, vec2(q.x, q.y)).rgb;
        float borde = smoothstep(0., .18, q.x) * smoothstep(1., .82, q.x) * smoothstep(0., .18, q.y) * smoothstep(1., .82, q.y);
        float dia = mix(.8, 1.08, smoothstep(-.2, .5, dot(normalize(vN), luz)));
        gl_FragColor = vec4(c * dia, borde * op); }` }));
  SIS.parche.position.copy(planetaPos); E.add(SIS.parche); SIS.pieles = { "tatooine-real.png": piel };
  SIS.parcheCentro = { phi: PHI };
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RPL * 1.025, 96, 64), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, uniforms: { luz: { value: solDir }, col: { value: new THREE.Vector3(1, .74, .45) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vN = normalize(normalMatrix*normal); vW = normalize(mat3(modelMatrix) * normal);
      vec4 p = modelViewMatrix*vec4(position,1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 luz; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){
      float f = pow(1. - abs(dot(vN, vV)), 4.); float lado = smoothstep(-.35, .5, dot(vW, luz));
      gl_FragColor = vec4(col * f * 1.6 * lado, f * lado); }` }));
  atm.position.copy(planetaPos); E.add(atm); SIS.atm = atm;
}
/* Efectos del sistema (como en la galaxia): estrellas cercanas que titilan, corona animada de los soles,
   destellos de lente sobre los soles, polvo que flota cerca de la cámara y viñeta. */
{
  const E = SIS.escena, pos = [], col = [], tam = [];
  for (let i = 0; i < 60000; i++) { const th = Math.random() * 7, ph = Math.acos(2 * Math.random() - 1), r = 300 + Math.random() * 900;
    pos.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
    const t = Math.random(), c = t < .6 ? [.8, .88, 1] : t < .85 ? [1, .93, .8] : [1, .7, .5]; const b = i < 3000 ? .9 : .45 + Math.random() * .4; col.push(c[0] * b, c[1] * b, c[2] * b);
    tam.push(i < 3000 ? (Math.random() < .04 ? 3 : 1 + Math.random() * 1.4) : .9 + Math.random() * .9); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("col", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("tam", new THREE.Float32BufferAttribute(tam, 1));
  SIS.cielo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo: { value: 0 } },
    vertexShader: `attribute float tam; attribute vec3 col; varying vec3 vC; varying float vA; uniform float tiempo;
      void main(){ vC = col; vA = .55 + .45 * sin(tiempo * (1. + fract(position.x * 3.7) * 3.) + position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = tam; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; if (r > 1.) discard;
      float k = exp(-r * r * 6.) + (exp(-abs(q.x) * 40.) + exp(-abs(q.y) * 40.)) * (1. - r) * .35; gl_FragColor = vec4(vC * k * vA, 1.); }` }));
  E.add(SIS.cielo);
  /* corona: rayos finos que giran y laten alrededor de cada sol */
  SIS.coronas = SIS.soles.map((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tiempo: { value: 0 }, semilla: { value: i * 3.1 }, col: { value: new THREE.Color(i ? 0xffb070 : 0xfff0d0) } },
      vertexShader: `varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; uniform float tiempo, semilla; uniform vec3 col;
        void main(){ float r = length(vU) * 2., a = atan(vU.y, vU.x);
          float rayos = pow(abs(sin(a * 7. + tiempo * .2 + semilla)), 30.) * .28 + pow(abs(sin(a * 17. - tiempo * .3 + semilla * 2.)), 60.) * .18;
          float late = .85 + .15 * sin(tiempo * 1.7 + semilla);
          float k = (rayos * smoothstep(.85, .15, r) + exp(-r * 6.) * .45) * late * smoothstep(.12, .2, r);
          gl_FragColor = vec4(col * k, 1.); }` }));
    m.position.copy(s.position); m.scale.setScalar(s.scale.x * 4.5); m.visible = false; return m; });   // rayos quitados
  /* polvo: partículas finas cerca de la cámara (se mueven con parallax al girar) */
  const dp = []; for (let i = 0; i < 900; i++) dp.push((Math.random() - .5) * 60, (Math.random() - .5) * 20, (Math.random() - .5) * 60);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3));
  SIS.polvo = new THREE.Points(dg, new THREE.PointsMaterial({ map: brillo, color: 0xffd9a0, size: .12, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
  E.add(SIS.polvo);
}
/* Nebulosas de fondo: trozos de la misma pintura de la galaxia, con borde difuso y tintes, rodeando el sistema a lo lejos */
{
  const nebTex = cargar.load("galaxia.jpg"); nebTex.encoding = THREE.sRGBEncoding;
  const tintes = [[.65, .8, 1.25], [1.25, .7, .95], [1.15, .9, .65], [.85, .65, 1.3]];
  SIS.nebulosas = [];
  for (let q = 0; q < 14; q++) {
    const R = 500 + Math.random() * 350, th = Math.random() * 7, ph = Math.acos(2 * Math.random() - 1) * .8 + .3;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: nebTex }, off: { value: new THREE.Vector2(.1 + Math.random() * .6, .1 + Math.random() * .6) },
        tint: { value: new THREE.Vector3(...tintes[q % 4]) }, fuerza: { value: .28 } },
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec2 off; uniform vec3 tint; uniform float fuerza; varying vec2 vU;
        void main(){ vec3 c = texture2D(map, off + vU * .28).rgb; float r = length(vU - .5) * 2.;
          float m = smoothstep(1., .1, r) * smoothstep(.03, .3, dot(c, vec3(.33)));
          gl_FragColor = vec4(c * tint * m * fuerza, 1.); }` }));
    m.position.set(R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph) - 120, R * Math.sin(ph) * Math.sin(th));
    m.scale.setScalar(380 + Math.random() * 420); m.userData.giro = Math.random() * 7;
    SIS.escena.add(m); SIS.nebulosas.push(m);
  }
}
const flares = SIS.soles.map(() => ({ style: {} }));   // destellos de lente quitados

const NIV = { sistema: { foco: new THREE.Vector3(), d: 22 }, planeta: { foco: planetaPos, d: RPL * 4.8 } };
function irNivel(n, ms = 2200) {
  SIS.nivel = n; const N = NIV[n];
  SIS.anim = { t0: performance.now(), ms, f0: SIS.foco.clone(), f1: N.foco.clone(), d0: SIS.d, d1: N.d };
  pintarSisUI();
}
function prepararInterior(m) {
  const C = INTERIOR[m.id] || INTERIOR.tatooine, U = SIS.planeta.material.uniforms;
  if (!SIS.pieles[C.piel]) { const t = cargar.load(C.piel); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; SIS.pieles[C.piel] = t; }
  U.map.value = SIS.pieles[C.piel]; U.borde.value.set(...C.atm.map(v => v * .97));
  SIS.atm.material.uniforms.col.value.set(...C.atm);
  SIS.soles[1].visible = C.soles > 1; if (SIS.soles[1].userData.halo) SIS.soles[1].userData.halo.visible = C.soles > 1;
  SIS.nubes.visible = C.polvo; SIS.luz2.visible = C.soles > 1; SIS.interior = C;
  document.querySelector("#sisPlaneta span").textContent = m.n;
}
function entrarSistema(m) {
  prepararInterior(m);
  SIS.activo = true; SIS.m = m; SIS.d = 90; SIS.foco.set(0, 0, 0); SIS.giro = giro + .4; SIS.incl = 1.15;
  document.body.classList.add("en-sistema"); document.body.classList.remove("ui-oculta");
  $("sisNombre").textContent = m.n;
  const c = document.getElementById("salto"); if (c) { c.style.transition = "opacity 1.2s"; c.style.opacity = 0; setTimeout(() => c.remove(), 1300); }
  irNivel("sistema", 3200);
}
function salirSistema() {
  flares.forEach(f => f.style.opacity = 0);
  SIS.activo = false; document.body.classList.remove("en-sistema"); $("sisPlaneta").hidden = true;
  volar(SIS.m.x, SIS.m.y, zAjuste * 6, 10); setTimeout(() => volar(SIS.m.x, SIS.m.y, zAjuste * 2.5, 1600), 30);
}
function pintarSisUI() {
  document.querySelectorAll("#sisNiveles button").forEach(b => b.classList.toggle("activo", b.dataset.niv === SIS.nivel));
  $("sisBajar").hidden = SIS.nivel !== "planeta" || !(SIS.interior && SIS.interior.bajar);
}
function cuadroSistema(t) {
  if (SIS.bajada) SIS.bajada(Math.min(1, (t - SIS.bajadaT.t0) / SIS.bajadaT.ms));
  if (SIS.anim) { const k = Math.min(1, (t - SIS.anim.t0) / SIS.anim.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    SIS.foco.lerpVectors(SIS.anim.f0, SIS.anim.f1, e); SIS.d = Math.exp(Math.log(SIS.anim.d0) + (Math.log(SIS.anim.d1) - Math.log(SIS.anim.d0)) * e);
    if (k >= 1) SIS.anim = null; }
  if (!dedos.size && !SIS.anim) SIS.giro += .0004;
  if (!SIS.bajando) { SIS.planeta.rotation.y += .0007; SIS.nubes.rotation.y += .00095; }
  SIS.parche.rotation.y = SIS.planeta.rotation.y;
  const c = SIS.cam; c.aspect = W / H;
  c.position.set(SIS.foco.x + Math.sin(SIS.incl) * Math.sin(SIS.giro) * SIS.d, SIS.foco.y + Math.cos(SIS.incl) * SIS.d, SIS.foco.z + Math.sin(SIS.incl) * Math.cos(SIS.giro) * SIS.d);
  c.lookAt(SIS.foco); c.near = Math.max(.0005, SIS.d * .01); c.updateProjectionMatrix();
  if (window.TIERRA) TIERRA.camara(c, t);
  SIS.anillo.material.opacity = .6 * Math.min(1, Math.max(0, (SIS.d - 2) / 6)); SIS.polvo.material.opacity = .35 * Math.min(1, Math.max(0, (SIS.d - 2) / 6));
  SIS.cielo.material.uniforms.tiempo.value = tiempo; SIS.cielo.position.copy(c.position);
  SIS.coronas.forEach(m => { m.quaternion.copy(c.quaternion); m.material.uniforms.tiempo.value = tiempo; });
  SIS.polvo.rotation.y += .0002;
  SIS.nebulosas.forEach(n => { n.position.add(c.position).sub(SIS.ultCam || c.position); n.quaternion.copy(c.quaternion); n.rotateZ(n.userData.giro); });
  SIS.ultCam = c.position.clone();
  SIS.soles.forEach((s, i) => { const v = s.position.clone().project(c), f = flares[i];
    const dentro = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
    const tapado = dentro && _rc.setFromCamera({ x: v.x, y: v.y }, c) === undefined && _rc.intersectObject(SIS.planeta).length && _rc.intersectObject(SIS.planeta)[0].distance < c.position.distanceTo(s.position);
    f.style.left = ((v.x + 1) / 2 * W) + "px"; f.style.top = ((1 - v.y) / 2 * H) + "px";
    f.style.opacity = dentro && !tapado ? (.45 + .25 * Math.sin(tiempo * 1.3 + i * 2)) * Math.min(1, SIS.d / 4) : 0; });
  // galaxia de fondo: desde el sistema, con la misma orientación
  camara.position.copy(p3(SIS.m)); camara.quaternion.copy(c.quaternion); camara.near = .5; camara.far = 6000; camara.updateProjectionMatrix();
  renderer.autoClear = true; renderer.render(escena, camara);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(SIS.escena, c); renderer.autoClear = true;
  // rótulo del planeta
  const r = $("sisPlaneta"), v = planetaPos.clone(); v.y -= RPL * 1.3; v.project(c);
  r.hidden = SIS.nivel === "planeta" || v.z > 1;
  r.style.left = ((v.x + 1) / 2 * W) + "px"; r.style.top = ((1 - v.y) / 2 * H) + "px";
}
const _rc = new THREE.Raycaster();
function clicSistema(px, py) {
  _rc.setFromCamera({ x: px / W * 2 - 1, y: 1 - py / H * 2 }, SIS.cam);
  if (_rc.intersectObject(SIS.planeta).length) irNivel("planeta");
}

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
    const [x, y, ok] = aPantalla(m.x, m.y, m.h); if (!ok) continue;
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
  const pts = ids.map(id => idx[id]).filter(Boolean).map(m => p3(m));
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
  ruta: { t: "Ruta hiperespacial", html: () => htmlRuta() },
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

/* ---------- Ruta hiperespacial: de dónde a dónde, distancia y tiempo estimado ----------
   Distancias reales del mapa oficial (1 casilla = 5.000 años luz; en el mundo, 50 unidades = 1 casilla → 100 a.l. por unidad).
   Tiempos estimados (pseudo-reales): una nave de hiperimpulsor clase 1 avanza ~1.250 a.l./h por una ruta comercial y ~300 a.l./h
   fuera de ellas; la clase divide la velocidad (clase 0,5 = el doble de rápida). Camino más rápido con Dijkstra sobre
   origen + destino + nodos de las rutas comerciales: tramos de ruta (rápidos) y saltos directos entre cualquier par (lentos). */
const AL_POR_U = 100, V_RUTA = 1250, V_LIBRE = 300;
const NAVES = [   // [nombre, clase de hiperimpulsor, detalle, miniatura]
  ["Halcón Milenario", .5, "Clase 0,5 · carguero ligero modificado", "naves/halcon.jpg"],
  ["Ala-X T-65", 1, "Clase 1 · caza estelar", "naves/ala-x.jpg"],
  ["Ala-Y BTL", 1, "Clase 1 · bombardero", "naves/ala-y.jpg"],
  ["Esclavo I", 3, "Clase 3 · nave de patrulla", "naves/esclavo-1.jpg"],
  ["Destructor Estelar", 2, "Clase 2 · nave capital", "naves/destructor.jpg"],
  ["Transporte GR-75", 4, "Clase 4 · transporte mediano", "naves/gr-75.jpg"]];
const ruta = { desde: "", hasta: "", nave: 0, res: null };
const nodosRuta = [...new Set(RUTAS.flatMap(([, ids]) => ids))].map(id => idx[id]).filter(Boolean);
const tramosRuta = new Map();          // "a|b" -> nombre de la ruta
RUTAS.forEach(([nom, ids]) => ids.forEach((id, i) => { if (i && idx[id] && idx[ids[i - 1]]) {
  tramosRuta.set(ids[i - 1] + "|" + id, nom); tramosRuta.set(id + "|" + ids[i - 1], nom); } }));
const distU = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function calcularRuta(A, B, clase) {
  const nodos = [A, B, ...nodosRuta.filter(m => m !== A && m !== B)], n = nodos.length;
  const costo = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), via = new Array(n).fill(null), hecho = new Array(n).fill(false);
  costo[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!hecho[i] && (u < 0 || costo[i] < costo[u])) u = i;
    if (u < 0 || costo[u] === Infinity || u === 1) break; hecho[u] = true;
    for (let v = 0; v < n; v++) { if (hecho[v] || v === u) continue;
      const al = distU(nodos[u], nodos[v]) * AL_POR_U, nom = tramosRuta.get(nodos[u].id + "|" + nodos[v].id);
      const h = al / (nom ? V_RUTA : V_LIBRE) * clase;
      if (costo[u] + h < costo[v]) { costo[v] = costo[u] + h; prev[v] = u; via[v] = nom || null; } }
  }
  const camino = []; for (let i = 1; i >= 0; i = prev[i]) { camino.unshift({ m: nodos[i], via: via[i] }); if (i === 0) break; }
  let al = 0; for (let i = 1; i < camino.length; i++) al += distU(camino[i - 1].m, camino[i].m) * AL_POR_U;
  return { camino, horas: costo[1], al, directo: distU(A, B) * AL_POR_U };
}
const fmtAL = al => Math.round(al).toLocaleString("es") + " años luz";
function fmtTiempo(h) { if (h < 1) return Math.max(1, Math.round(h * 60)) + " min";
  const d = Math.floor(h / 24), hh = Math.round(h - d * 24); return (d ? d + (d === 1 ? " día " : " días ") : "") + (hh ? hh + " h" : "").trim(); }
const buscarMarca = q => { const k = (q || "").toLowerCase().replace(/[^a-z0-9]/g, ""); return k ? (idx[k] || marcas.find(m => m.id.startsWith(k))) : null; };
function htmlNave(i) { const [t, , sub, img] = NAVES[i];
  return `<span class="mini"><img src="${img}" alt="" onerror="this.remove()"></span><span class="txt"><b>${t}</b><small>${sub}</small></span>`; }
function htmlRuta() {
  const r = ruta.res;
  return `<p class="nota">Elige dos sistemas y la nave. Las distancias salen del mapa oficial (1 casilla = 5.000 años luz).</p>
    <div class="rutf"><label>Desde<span class="auto"><input id="rDesde" value="${ruta.desde}" placeholder="Escribe 3 letras…" autocomplete="off"><ul class="sug" hidden></ul></span></label>
    <button class="invertir" id="rInvertir" title="Invertir">⇅</button>
    <label>Hasta<span class="auto"><input id="rHasta" value="${ruta.hasta}" placeholder="Escribe 3 letras…" autocomplete="off"><ul class="sug" hidden></ul></span></label>
    <div class="campo"><span class="rot-campo">Nave</span>
      <button class="nave-sel" id="rNave" type="button">${htmlNave(ruta.nave)}<i class="flecha">Cambiar</i></button></div>
    <button class="dorado" id="rTrazar">Trazar ruta</button>${r ? '<button class="quitar" id="rQuitar">Borrar ruta</button>' : ""}</div>
    ${r ? `<div class="rres"><div class="rgrande"><b>${fmtTiempo(r.horas)}</b><span>${fmtAL(r.al)}</span></div>
      <p class="nota">En línea recta: ${fmtAL(r.directo)}${r.camino.some(c => c.via) ? " · usa rutas comerciales" : ""}</p>
      <ol class="escalas">${r.camino.map((c, i) => `<li data-id="${c.m.id}">${c.m.n}${i && c.via ? `<small>por ${c.via}</small>` : i ? "<small>salto directo</small>" : ""}</li>`).join("")}</ol></div>`
    : ruta.error ? `<p class="nota error">${ruta.error}</p>` : ""}`;
}
/* Autocompletar propio: aparece desde la tercera letra, con pocas sugerencias (primero las que empiezan así). */
const nombresUnicos = [...new Map(marcas.map(m => [m.id, m])).values()];
function sugerir(inp) {
  const ul = inp.parentNode.querySelector(".sug"), q = inp.value.trim().toLowerCase();
  if (q.length < 3) { ul.hidden = true; return; }
  const emp = [], con = [];
  for (const m of nombresUnicos) { const n = m.n.toLowerCase(); if (n.startsWith(q)) emp.push(m); else if (n.includes(q)) con.push(m); if (emp.length >= 7) break; }
  const lista = emp.concat(con).slice(0, 7);
  ul.innerHTML = lista.length ? lista.map((m, i) => `<li data-n="${m.n}"${i ? "" : ' class="activo"'}><b>${m.n}</b><small>${NOMBRE_REG[m.r] || ""}</small></li>`).join("")
    : `<li class="vacio">Sin resultados</li>`;
  ul.hidden = false;
}
$("panelCuerpo").addEventListener("input", e => { if (e.target.closest(".auto")) sugerir(e.target); });
$("panelCuerpo").addEventListener("focusout", e => { const a = e.target.closest(".auto"); if (a) setTimeout(() => a.querySelector(".sug").hidden = true, 150); });
$("panelCuerpo").addEventListener("mousedown", e => { const li = e.target.closest(".sug li[data-n]"); if (!li) return;
  e.preventDefault(); const inp = li.closest(".auto").querySelector("input"); inp.value = li.dataset.n; li.closest(".sug").hidden = true;
  if (inp.id === "rDesde") $("rHasta").focus(); });
let capaViaje = null;
function dibujarViaje(res) {
  if (capaViaje) { escena.remove(capaViaje); capaViaje = null; }
  if (!res) return;
  capaViaje = new THREE.Group();
  const pts = []; res.camino.forEach((c, i) => { if (!i) { pts.push(p3(c.m)); return; }
    const a = p3(res.camino[i - 1].m), b = p3(c.m), alto = a.distanceTo(b) * .12;
    const curva = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, alto, 0)), b);
    pts.push(...curva.getPoints(40).slice(1)); });
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const linea = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: 0xffe3a0, dashSize: 6, gapSize: 3, transparent: true, opacity: 1, depthTest: false }));
  linea.computeLineDistances(); linea.renderOrder = 20; capaViaje.add(linea);
  const brilloL = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf5b54a, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthTest: false }));
  brilloL.renderOrder = 19; capaViaje.add(brilloL);
  /* luz que recorre la ruta, como en un navegador */
  const nave = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, color: 0xffe2a0, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
  nave.renderOrder = 21; capaViaje.add(nave); capaViaje.userData = { pts, nave };
  escena.add(capaViaje);
}
function animarViaje() {
  if (!capaViaje) return; const { pts, nave } = capaViaje.userData;
  const k = (tiempo * .18) % 1, f = k * (pts.length - 1), i = Math.floor(f);
  nave.position.copy(pts[i]).lerp(pts[Math.min(pts.length - 1, i + 1)], f - i);
  nave.scale.setScalar(F() / vista.z * .035);
}
function trazarRuta() {
  ruta.desde = $("rDesde").value; ruta.hasta = $("rHasta").value;
  const A = buscarMarca(ruta.desde), B = buscarMarca(ruta.hasta); ruta.error = null;
  if (!A || !B) { ruta.res = null; ruta.error = !A ? "No encuentro el sistema de origen." : "No encuentro el sistema de destino."; pintarPanel(); return; }
  if (A === B) { ruta.res = null; ruta.error = "El origen y el destino son el mismo sistema."; pintarPanel(); return; }
  ruta.desde = A.n; ruta.hasta = B.n;
  ruta.res = calcularRuta(A, B, NAVES[ruta.nave][1]);
  dibujarViaje(ruta.res);
  enfocar(ruta.res.camino.map(c => c.m.id));
  const ms = ruta.res.camino.map(c => c.m), xs = ms.map(m => m.x), ys = ms.map(m => m.y);   // encuadre: todo el viaje a la vista, corrido a la derecha del panel
  const an = Math.max(120, Math.max(...xs) - Math.min(...xs)), al = Math.max(120, Math.max(...ys) - Math.min(...ys));
  const z = Math.max(zAjuste, Math.min(zMax(), (W - 560) / an, (H - 330) / al) * .8);
  volar((Math.max(...xs) + Math.min(...xs)) / 2 - 170 / z, (Math.max(...ys) + Math.min(...ys)) / 2 - 20 / z, z, 1100);
}
$("panelCuerpo").addEventListener("click", e => {
  if (e.target.id === "rTrazar") trazarRuta();
  if (e.target.closest("#rNave")) abrirHangar();
  if (e.target.id === "rQuitar") { ruta.res = null; dibujarViaje(null); enfocar(null); }
  if (e.target.id === "rInvertir") { const a = $("rDesde").value; $("rDesde").value = $("rHasta").value; $("rHasta").value = a; }
});
$("panelCuerpo").addEventListener("keydown", e => {
  if (e.target.id !== "rDesde" && e.target.id !== "rHasta") return;
  const ul = e.target.parentNode.querySelector(".sug"), items = [...ul.querySelectorAll("li[data-n]")], i = items.findIndex(li => li.classList.contains("activo"));
  if (!ul.hidden && items.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault();
    const j = (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach((li, k) => li.classList.toggle("activo", k === j)); return; }
  if (e.key === "Enter") { e.preventDefault();
    if (!ul.hidden && items[i]) { e.target.value = items[i].dataset.n; ul.hidden = true; if (e.target.id === "rDesde") { $("rHasta").focus(); return; } }
    trazarRuta(); }
  if (e.key === "Escape") ul.hidden = true;
});

/* Hangar: diálogo grande para elegir la nave, con su ilustración */
const hangar = document.createElement("div"); hangar.id = "hangar"; hangar.hidden = true;
hangar.innerHTML = `<div class="hangar-caja panel"><div class="cabeza"><h3>Elige tu nave</h3><button class="cerrar" data-cerrar>×</button></div>
  <p class="nota">La clase del hiperimpulsor define la velocidad: clase 0,5 es el doble de rápida que clase 1.</p>
  <div class="hangar-grilla">${NAVES.map(([t, c, sub, img], i) => `<button class="carta" data-elige="${i}">
    <span class="foto"><img src="${img}" alt="" onerror="this.remove()"></span><b>${t}</b><small>${sub}</small></button>`).join("")}</div></div>`;
document.body.append(hangar);
function abrirHangar() { hangar.querySelectorAll(".carta").forEach((c, i) => c.classList.toggle("activo", i === ruta.nave)); hangar.hidden = false; }
hangar.addEventListener("click", e => {
  if (e.target === hangar || e.target.closest("[data-cerrar]")) { hangar.hidden = true; return; }
  const c = e.target.closest("[data-elige]"); if (!c) return;
  ruta.nave = +c.dataset.elige; hangar.hidden = true;
  if ($("rDesde")) { ruta.desde = $("rDesde").value; ruta.hasta = $("rHasta").value; }
  if (ruta.res) trazarRuta(); else pintarPanel();
});
addEventListener("keydown", e => { if (e.key === "Escape") hangar.hidden = true; });

/* ---------- Zoom, giro y desplazamiento ---------- */
function zoomEn(px, py, f) { const [wx, wy] = aMundo(px, py); vista.z *= f; limitar(); ponerCamara();
  const [nx, ny] = aMundo(px, py); vista.x += wx - nx; vista.y += wy - ny; limitar(); }
$("mas").onclick = () => volar(vista.x, vista.y, Math.min(zMax(), vista.z * 1.6), 400);
$("menos").onclick = () => volar(vista.x, vista.y, Math.max(zMin(), vista.z / 1.6), 400);
$("todo").onclick = () => { cerrarFicha(); enfocar(null); volar(0, 0, zAjuste, 800); incl = .72; };
lienzo.addEventListener("wheel", e => { e.preventDefault(); vuelo = null;
  if (window.TIERRA && TIERRA.activa()) { TIERRA.rueda(e.deltaY); return; }
  if (SIS.activo) { SIS.anim = null; SIS.d = Math.min(120, Math.max(RPL * 1.25, SIS.d * Math.exp(e.deltaY * .0015))); return; } zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
lienzo.addEventListener("contextmenu", e => e.preventDefault());

const dedos = new Map(); let pellizco = 0, movido = 0, mover = false;
lienzo.addEventListener("pointerdown", e => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
  vuelo = null; movido = 0; mover = e.shiftKey || e.button === 2; lienzo.classList.add("arrastrando"); });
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
  if (window.TIERRA && TIERRA.activa()) { TIERRA.arrastrar(e.clientX - ax, e.clientY - ay, mover); return; }
  if (SIS.activo) { SIS.giro -= (e.clientX - ax) * .005; SIS.incl = Math.min(2.9, Math.max(.1, SIS.incl - (e.clientY - ay) * .004)); return; }
  if (mover) { const [x0, y0] = aMundo(ax, ay), [x1, y1] = aMundo(e.clientX, e.clientY); vista.x -= x1 - x0; vista.y -= y1 - y0; limitar(); }
  else { giro -= (e.clientX - ax) * .005; incl = Math.min(1.45, Math.max(.02, incl - (e.clientY - ay) * .004)); }
});
const soltar = e => { dedos.delete(e.pointerId); pellizco = 0; if (!dedos.size) lienzo.classList.remove("arrastrando"); };
lienzo.addEventListener("pointerup", e => {
  soltar(e);
  if (window.TIERRA && TIERRA.activa()) return;
  if (movido < 5 && SIS.activo) { clicSistema(e.clientX, e.clientY); return; }
  if (movido < 5) { const m = marcaCerca(e.clientX, e.clientY); if (m) elegir(m); else if (!$("ficha").hidden) cerrarFicha(); }
});
lienzo.addEventListener("pointercancel", soltar);
lienzo.addEventListener("dblclick", e => volar(...aMundo(e.clientX, e.clientY), Math.min(zMax(), vista.z * 2), 450));

/* Controles del interior del sistema */
$("sisVolver").onclick = salirSistema;
document.querySelectorAll("#sisNiveles button").forEach(b => b.onclick = () => irNivel(b.dataset.niv));
$("sisPlaneta").onclick = () => irNivel("planeta");
/* Bajar a la superficie: la cámara se zambulle en el planeta, atraviesa la atmósfera (bruma cálida que crece)
   y la escena del mapa de Tatooine aparece desde esa misma bruma. */
$("sisBajar").onclick = bajarSuperficie;
function bajarSuperficie() {
  document.body.classList.add("ui-oculta"); $("sisUI").style.opacity = 0; SIS.bajando = true;
  const rot = SIS.planeta.rotation.y, phi = SIS.parcheCentro.phi + rot;
  const n = new THREE.Vector3(-Math.cos(phi), 0, Math.sin(phi));          // normal en el centro del parche
  const centro = planetaPos.clone().addScaledVector(n, RPL);
  const g1 = Math.atan2(n.x, n.z); let g0 = SIS.giro; while (g0 - g1 > Math.PI) g0 -= 2 * Math.PI; while (g1 - g0 > Math.PI) g0 += 2 * Math.PI;
  const t0 = performance.now(), ms = 4200, f0 = SIS.foco.clone(), d0 = SIS.d, i0 = SIS.incl, h = .118;
  SIS.anim = null;
  SIS.bajada = k => {                                     // de la órbita al mapa: gira, se inclina y desciende
    const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, e2 = Math.min(1, k * 1.25);
    SIS.foco.lerpVectors(f0, centro, Math.min(1, e * 1.15));
    SIS.d = Math.exp(Math.log(d0) + (Math.log(h) - Math.log(d0)) * e);
    SIS.giro = g0 + (g1 - g0) * (e2 < .5 ? 2 * e2 * e2 : 1 - Math.pow(-2 * e2 + 2, 2) / 2);
    const inclMedio = .85;                                  // a media bajada se ve el horizonte del planeta en picada
    SIS.incl = k < .55 ? i0 + (inclMedio - i0) * (k / .55) : inclMedio + (Math.PI / 2 - inclMedio) * ((k - .55) / .45);
  };
  SIS.bajadaT = { t0, ms };
  /* El terreno 3D (libre, con su propio cielo) se precarga oculto y aparece fundiéndose sobre el final de la bajada: sin negro ni cambio de página. */
  let fr = $("terrenoFrame");
  if (!fr) { fr = document.createElement("iframe"); fr.id = "terrenoFrame"; document.body.append(fr); }
  fr.className = ""; fr.src = "../08-terreno-3d/index.html?desde=atlas&embed=1&r=5&p=" + (SIS.m ? SIS.m.id : "tatooine");
  setTimeout(() => { fr.classList.add("ver"); fr.contentWindow.postMessage("empieza", "*"); }, ms - 900);
  setTimeout(() => { SIS.bajada = null; }, ms + 200);
}
addEventListener("message", e => {                        // el terreno pide volver: se funde y la cámara sube al planeta
  if (e.data !== "volverPlaneta") return;
  const fr = $("terrenoFrame"); fr.classList.remove("ver");
  SIS.bajando = false; SIS.bajada = null; SIS.incl = 1.12; irNivel("planeta", 2600);
  document.body.classList.remove("ui-oculta"); $("sisUI").style.opacity = "";
  setTimeout(() => { fr.src = "about:blank"; }, 900);
});

/* ---------- Arranque ---------- */
addEventListener("resize", medir);
medir(); aplicarCapas();
/* Portada: la galaxia 3D girando de canto detrás del logo; al entrar, la cámara sube y se acerca. */
vista.z = zAjuste * .6; incl = 1.0; enPortada = true;
document.body.classList.add("ui-oculta");
/* Entrar: el logo se aleja hacia el fondo (como la apertura de las películas), las estrellas aceleran y se llega a la galaxia
   desde muy lejos, con la cámara bajando a la vista del mapa. */
$("entrar").onclick = () => {
  $("portada").classList.add("viaje");
  viaje = { t0: performance.now(), fin: () => {
    vista.z = zAjuste * .07; incl = 1.25; giro = -1.1;
    inclAnim = { t0: performance.now(), ms: 4200, de: incl, a: .72, g0: giro, g1: 0 };
    volar(0, 0, zAjuste, 4200, () => { mapaListo = true; document.body.classList.remove("ui-oculta"); });
    setTimeout(() => $("portada").classList.add("fuera"), 600);
  } };
};
const PL = new URLSearchParams(location.search).get("planeta");
if (PL && ABRE[PL] && idx[PL]) {
  $("portada").hidden = true; vista.z = zAjuste; incl = .72; enPortada = false; mapaListo = true; galaxiaVis = 1;
  entrarSistema(idx[PL]); SIS.d = RPL * 1.6; irNivel("planeta", 2600);
} else if (new URLSearchParams(location.search).has("directo")) { $("portada").hidden = true; document.body.classList.remove("ui-oculta"); vista.z = zAjuste; incl = .72; enPortada = false; mapaListo = true; }
/* ‹ de la marca: sube un nivel (sistema → galaxia) y, desde la galaxia, vuelve a la portada; nunca al listado de pruebas. */
$("volverAtras").onclick = e => {
  e.preventDefault();
  if (document.body.classList.contains("en-sistema")) { $("sisVolver").click(); return; }
  location.href = location.pathname;
};
requestAnimationFrame(cuadro);

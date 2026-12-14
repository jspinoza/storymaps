/* Terreno 3D de Tatooine montado SOBRE el planeta del atlas (lo que era la prueba 08).
   La bajada es un solo movimiento de cámara: de la órbita a la vista inclinada del terreno, sin cambiar de página.
   Luego la cámara orbita el terreno en su propio marco (arriba = la normal del planeta) y los letreros abren la ficha del lugar. */
window.TIERRA = (() => {
  const T = THREE, AN = 12, AL = 8, ANG = .3;                 // el mapa abarca 0,3 rad del planeta
  const S = RPL * ANG / AN, RLOC = RPL / S;                    // escala local→mundo y radio del planeta en unidades locales
  const PHI = 1.9, carga = new T.TextureLoader();
  const n0 = new T.Vector3(-Math.cos(PHI), 0, Math.sin(PHI));  // normal del centro del mapa (planeta sin girar)
  const Z = new T.Vector3(0, -1, 0), X = new T.Vector3().crossVectors(n0, Z).normalize();
  const grupo = new T.Group();
  grupo.matrixAutoUpdate = false;
  grupo.matrix.makeBasis(X, n0, Z).setPosition(n0.clone().multiplyScalar(RPL)).multiply(new T.Matrix4().makeScale(S, S, S));
  SIS.planeta.add(grupo);
  const luz = SIS.planeta.material.uniforms.luz.value;

  const geo = new T.PlaneGeometry(AN, AL, 511, 340); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const mapa = carga.load("../04-tatooine-planeta/mundo.jpg"); mapa.encoding = T.sRGBEncoding; mapa.anisotropy = 8;
  const detalle = carga.load("../08-terreno-3d/kit/detalle-arena.jpg"); detalle.wrapS = detalle.wrapT = T.MirroredRepeatWrapping;
  const mat = new T.MeshStandardMaterial({ map: mapa, roughness: .95, metalness: 0, transparent: true, emissive: 0x2a1a10 });
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
      vec2 q = vUv; float b = smoothstep(0., .12, q.x) * smoothstep(1., .88, q.x) * smoothstep(0., .12, q.y) * smoothstep(1., .88, q.y);
      gl_FragColor.a *= b;
      float lu = dot(gl_FragColor.rgb, vec3(.3, .55, .15));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, min(vec3(lu) * vec3(1.27, .94, .69) * 1.08, vec3(1.)), 1.);   // mismo tono que la textura del planeta`); };
  const terreno = new T.Mesh(geo, mat); terreno.renderOrder = 2; terreno.visible = false; grupo.add(terreno);
  let alt = null;
  function alturaEn(u, v) { const i = Math.min(340, Math.round(v * 340)) * 512 + Math.min(511, Math.round(u * 511)); return geo.attributes.position.array[i * 3 + 1]; }
  new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = "../08-terreno-3d/gpt-alturas.png"; }).then(img => {
    const W = 512, H = 341, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"); g.filter = "blur(1.5px)"; g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; alt = new Float32Array(W * H); let mn = 1, mx = 0;
    for (let i = 0; i < W * H; i++) { const v = (d[i * 4] * .3 + d[i * 4 + 1] * .55 + d[i * 4 + 2] * .15) / 255; alt[i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    const p = geo.attributes.position.array, k = .48;
    for (let i = 0, n = p.length / 3; i < n; i++) { const x = base[i * 3], z = base[i * 3 + 2], a = (alt[i] - mn) / (mx - mn || 1);
      const bx = Math.min(1, (AN / 2 - Math.abs(x)) / 1.2), bz = Math.min(1, (AL / 2 - Math.abs(z)) / 1.0), bb = Math.max(0, Math.min(bx, bz));
      p[i * 3 + 1] = .015 + bb * (.2 + (a - .42) * k) - (x * x + z * z) / (2 * RLOC); }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  });

  /* ---- cámara ---- */
  const vista = { foco: new T.Vector3(0, .1, 0), d: 8, giro: 0, incl: .95 };
  let estado = "fuera", ini = null, anim = null, tGiro = 0;
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, cl = k => Math.max(0, Math.min(1, k));
  const aMundo = v => v.clone().applyMatrix4(grupo.matrixWorld);
  function poseFinal() {
    grupo.updateMatrixWorld(true);
    const f = aMundo(vista.foco), o = new T.Vector3(Math.sin(vista.incl) * Math.sin(vista.giro), Math.cos(vista.incl), Math.sin(vista.incl) * Math.cos(vista.giro)).multiplyScalar(vista.d);
    const p = aMundo(vista.foco.clone().add(o));
    const up = n0.clone().applyQuaternion(SIS.planeta.quaternion);
    return { f, p, up };
  }
  const sl = (a, b, t) => { const q = new T.Quaternion().setFromUnitVectors(a, b), r = new T.Quaternion().slerp(q, t); return a.clone().applyQuaternion(r); };
  function pose(k) {                                            // k=0: órbita al empezar · k=1: vista del terreno
    const F = poseFinal(), dF = F.p.distanceTo(F.f), uF = F.p.clone().sub(F.f).normalize();
    const e = ease(k), foco = ini.f.clone().lerp(F.f, ease(cl(k * 1.2)));
    const d = Math.exp(Math.log(ini.d) + (Math.log(dF) - Math.log(ini.d)) * e);
    let u = sl(ini.u, F.up, ease(cl(k / .62)));
    u = sl(u, uF, ease(cl((k - .5) / .5)));
    const up = new T.Vector3(0, 1, 0).lerp(F.up, ease(cl((k - .5) / .5)) * .6).normalize();
    return { p: foco.clone().addScaledVector(u, d), f: foco, up, d };
  }
  function camara(c, t) {
    if (estado === "fuera") return;
    if (anim) { anim.k = cl((t - anim.t0) / anim.ms); if (anim.rot) SIS.planeta.rotation.y = anim.rot[0] + (anim.rot[1] - anim.rot[0]) * ease(cl(anim.k / .7)); }
    const k = anim ? (anim.dir > 0 ? anim.k : 1 - anim.k) : 1;
    const P = pose(k);
    c.position.copy(P.p); c.up.copy(P.up); c.lookAt(P.f); c.up.set(0, 1, 0);
    c.near = Math.max(.00002, P.d * .01); c.updateProjectionMatrix();
    SIS.d = Math.max(P.d, .0001);
    mat.opacity = cl((k - .3) / .3); terreno.visible = mat.opacity > 0;   // desde la órbita no se ve: aparece al bajar, cuando llena la pantalla
    SIS.nubes.material.opacity = 1; SIS.nubes.visible = k < .45; SIS.atm.visible = k < .6;
    if (anim && anim.k >= 1) { const fin = anim.fin; anim = null; fin && fin(); }
    if (estado === "dentro") { c.updateMatrixWorld(); letreros(c); }
  }
  function bajar() {
    if (estado !== "fuera") return;
    const c = SIS.cam; ini = { f: SIS.foco.clone(), d: SIS.d, u: c.position.clone().sub(SIS.foco).normalize(), giro: SIS.giro, incl: SIS.incl, foco: SIS.foco.clone() };
    vista.foco.set(0, .1, 0); vista.d = 8; vista.giro = 0; vista.incl = .95;
    // gira el planeta para que el mapa quede con luz de tarde (sombras largas)
    const ts = Math.atan2(luz.z, luz.x); let r1 = Math.PI - ts - .75 - PHI, r0 = SIS.planeta.rotation.y;
    while (r1 - r0 > Math.PI) r1 -= 2 * Math.PI; while (r0 - r1 > Math.PI) r1 += 2 * Math.PI;
    SIS.bajando = true; SIS.anim = null; estado = "bajando";
    document.body.classList.add("ui-oculta"); $("sisUI").style.opacity = 0; $("sisUI").style.pointerEvents = "none";
    anim = { t0: performance.now(), ms: 5200, dir: 1, rot: [r0, r1], fin: () => { estado = "dentro"; document.body.classList.add("en-tierra"); } };
  }
  function subir() {
    if (estado !== "dentro") return;
    estado = "subiendo"; document.body.classList.remove("en-tierra"); $("fichaLugar").hidden = true; ocultarLetreros();
    anim = { t0: performance.now(), ms: 3800, dir: -1, fin: () => {
      estado = "fuera"; terreno.visible = false; SIS.bajando = false; SIS.foco.copy(ini.foco); SIS.d = ini.d; SIS.giro = ini.giro; SIS.incl = ini.incl; SIS.nubes.visible = true; SIS.atm.visible = true;
      document.body.classList.remove("ui-oculta"); $("sisUI").style.opacity = ""; $("sisUI").style.pointerEvents = ""; } };
  }
  /* ---- controles dentro del terreno ---- */
  function arrastrar(dx, dy, mover) {
    if (estado !== "dentro") return;
    if (mover) { const g = vista.giro, f = vista.d * .0015; vista.foco.x -= (Math.cos(g) * dx + Math.sin(g) * dy) * f; vista.foco.z -= (-Math.sin(g) * dx + Math.cos(g) * dy) * f; acotar(); }
    else { vista.giro -= dx * .005; vista.incl = Math.min(1.25, Math.max(.15, vista.incl - dy * .004)); }
  }
  function rueda(dy) { if (estado === "dentro") vista.d = Math.min(13, Math.max(1.2, vista.d * Math.exp(dy * .0012))); }
  function acotar() { vista.foco.x = Math.max(-AN * .42, Math.min(AN * .42, vista.foco.x)); vista.foco.z = Math.max(-AL * .42, Math.min(AL * .42, vista.foco.z)); }
  let vuelo = null;
  function volarA(u, v) { const de = vista.foco.clone(), a = new T.Vector3((u - .5) * AN - 1.2, .1, (v - .5) * AL), d0 = vista.d, d1 = Math.min(vista.d, 4), t0 = performance.now();
    vuelo = () => { const k = cl((performance.now() - t0) / 1100), e = ease(k); vista.foco.lerpVectors(de, a, e); vista.d = d0 + (d1 - d0) * e; if (k >= 1) vuelo = null; }; }

  /* ---- letreros ---- */
  const POS = { moseisley: [1232, 160], choza: [236, 120], dunas: [640, 860], canon: [1150, 480], granja: [192, 478],
  anchorhead: [311, 530], tosche: [414, 602], mendigo: [1000, 650], tusken: [1810, 200], jabba: [-1376, -800], bestine: [776, -1000],
  mosespa: [2800, -760], arena: [3390, -790], carkoon: [-1264, 1812], mospelgo: [3020, 1880] };

  const NOMBRES = {};
  (window.HISTORIA?.lugares || []).forEach(l => NOMBRES[l.id] = l.nombre);
  (window.TATOOINE?.nuevos || []).forEach(l => NOMBRES[l.id] = NOMBRES[l.id] || l.nombre);
  const PRINCIPALES = ["moseisley", "choza", "dunas", "canon", "granja"], cont = $("rotulosTierra");
  const lugares = Object.entries(POS).sort((a, b) => PRINCIPALES.includes(b[0]) - PRINCIPALES.includes(a[0])).map(([id, [x, y]]) => {
    const u = (x + 2176) / 6144, v = (y + 1408) / 4096, el = document.createElement("div");
    el.className = "lugar" + (PRINCIPALES.includes(id) ? "" : " otra"); el.innerHTML = `<b>${NOMBRES[id] || id}</b><i></i><s></s>`; cont.append(el);
    el.onclick = () => { abrirFicha(id); volarA(u, v); };
    return { id, u, v, el, p: new T.Vector3() };
  });
  function ocultarLetreros() { lugares.forEach(l => l.el.style.display = "none"); }
  function letreros(c) {
    if (vuelo) vuelo();
    const W = innerWidth, H = innerHeight, cajas = [];
    lugares.forEach(l => {
      l.p.set((l.u - .5) * AN, alturaEn(l.u, l.v) + .02, (l.v - .5) * AL);
      const w = aMundo(l.p), dist = c.position.distanceTo(w) / S, v = w.project(c), dentro = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, an = l.el._w || (l.el._w = l.el.offsetWidth || 120);
      const caja = [x - an / 2, y - 62, x + an / 2, y - 30];
      const choca = cajas.some(q => caja[0] < q[2] && caja[2] > q[0] && caja[1] < q[3] && caja[3] > q[1]);
      l.el.style.display = dentro && !choca ? "flex" : "none"; if (dentro && !choca) cajas.push(caja);
      l.el.style.left = x + "px"; l.el.style.top = y + "px"; l.el.style.opacity = Math.max(.35, Math.min(1, 1.6 - dist / 16));
    });
  }
  /* ---- ficha del lugar ---- */
  const H = window.HISTORIA, T2 = window.TATOOINE, IMG = "../../datos/img/sw-ep4/";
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
  const f = document.getElementById("fichaLugar");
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
document.getElementById("fichaLugar").onclick = e => {
  if (e.target.closest(".cerrar")) { document.getElementById("fichaLugar").hidden = true; return; }
  if (e.target.tagName === "IMG") { const v = document.getElementById("visorLugar"); v.querySelector("img").src = e.target.src; v.querySelector("p").textContent = e.target.dataset.pie; v.hidden = false; return; }
  const q = e.target.closest("[data-quien]"); if (q) abrirFicha(lugarAbierto, q.dataset.quien && q.dataset.quien !== fichaQuien ? q.dataset.quien : null);
};
document.getElementById("visorLugar").onclick = () => document.getElementById("visorLugar").hidden = true;

  $("volverTierra").onclick = subir;
  return { bajar, subir, camara, arrastrar, rueda, activa: () => estado !== "fuera", dentro: () => estado === "dentro" };
})();

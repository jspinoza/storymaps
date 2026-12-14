/* STORYMAPS · prueba 06: galaxia 3D al estilo "100,000 Stars", pero entrando más: galaxia → región → sistema → planeta.
   - Las estrellas se reparten siguiendo el brillo de galaxia.jpg (así calzan con la ilustración de polvo de fondo).
   - Zoom continuo con la rueda: el foco viaja solo del centro de la galaxia al sistema elegido y del sistema a su planeta.
   - "Origen flotante": el cosmos se mueve para que el foco quede en (0,0,0) y no tiemble al llegar al planeta.
   Unidades: radio de la galaxia ≈ 1000. */
(() => {
  const T = THREE;
  const lienzo = document.getElementById("lienzo"), capa = document.getElementById("rotulos");
  const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, logarithmicDepthBuffer: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.outputEncoding = T.sRGBEncoding;
  const escena = new T.Scene();
  const cam = new T.PerspectiveCamera(50, 1, 1e-6, 1e5);
  const cargar = new T.TextureLoader();

  const cosmos = new T.Group(); escena.add(cosmos);      // estrellas y polvo (coordenadas grandes)
  const sisGrupo = new T.Group(); escena.add(sisGrupo);  // sistema elegido (coordenadas pequeñas, posicionado en JS)

  /* ---------- Escalas ---------- */
  const RP = 0.0012, ORBITA = 0.06;                 // radio del planeta y de su órbita
  const D = { galaxia: 2300, region: 70, sistema: 0.22, planeta: RP * 3.4 };
  const NIVELES = ["galaxia", "region", "sistema", "planeta"];

  /* ---------- Polvo: la ilustración de la galaxia como disco ---------- */
  /* El disco de polvo se funde en los bordes: máscara radial irregular + transparencia según el brillo (sin recuadro). */
  const polvoTex = cargar.load("galaxia.jpg"); polvoTex.encoding = T.sRGBEncoding;
  const polvoMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    uniforms: { map: { value: polvoTex }, op: { value: .55 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float op; varying vec2 vU;
      void main(){ vec3 c = texture2D(map, vU).rgb; vec2 q = vU - .5; float r = length(q) * 2.;
        float a = atan(q.y, q.x); float borde = .97 + .04 * sin(a * 5. + 1.3) + .05 * sin(a * 11. + 4.);
        float m = smoothstep(borde, borde - .5, r);
        float lum = dot(c, vec3(.3, .5, .2)); m *= smoothstep(.015, .12, lum);
        gl_FragColor = vec4(c * m * op, 1.); }` });
  Object.defineProperty(polvoMat, "opacity", { set(v) { polvoMat.uniforms.op.value = v; }, get() { return polvoMat.uniforms.op.value; } });
  const polvo = new T.Mesh(new T.PlaneGeometry(2000, 2000), polvoMat);
  polvo.rotation.x = -Math.PI / 2; cosmos.add(polvo);
  const brillo = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(255,240,215,1)"); r.addColorStop(.25, "rgba(255,200,140,.45)"); r.addColorStop(.6, "rgba(255,160,90,.1)"); r.addColorStop(1, "rgba(255,140,60,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); })();
  const nucleoMat = new T.SpriteMaterial({ map: brillo, blending: T.AdditiveBlending, depthWrite: false, color: 0xffffff, opacity: .35 });
  const nucleo = new T.Sprite(nucleoMat); nucleo.scale.setScalar(520); cosmos.add(nucleo);

  /* ---------- Estrellas ---------- */
  const estrellaMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { escala: { value: 1 }, tiempo: { value: 0 } },
    vertexShader: `attribute float tam; attribute vec3 col; varying vec3 vC; varying float vA; uniform float escala; uniform float tiempo;
      void main(){ vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p;
        float s = tam * escala * 300. / -p.z; vA = clamp(s/1.2, .75, 1.) * (.78 + .22 * sin(tiempo * (1.5 + fract(position.x * 7.13) * 3.) + position.z)); gl_PointSize = clamp(s, 2., 34.); vC = col; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ vec2 q = gl_PointCoord - .5; float r = length(q)*2.; if(r>1.) discard;
        float nucleo = exp(-r*r*14.), halo = exp(-r*3.5)*.55;
        float rayo = (exp(-abs(q.x)*60.) + exp(-abs(q.y)*60.)) * (1.-r) * .5;
        gl_FragColor = vec4(vC * (nucleo*1.4 + halo + rayo) * vA, 1.); }`
  });

  const sistemas = [], nebulosas = [], regiones = [];   // {nombre, pos, heroe, planeta}

  function iniciarEstrellas() {
    const N = 256, bin = atob(window.DENSIDAD), px = new Uint8Array(bin.length);
    for (let q = 0; q < bin.length; q++) px[q] = bin.charCodeAt(q);
    const pos = [], col = [], tam = [];
    const total = 60000; let i = 0, intentos = 0;
    while (i < total && intentos < 4e6) {
      intentos++;
      const u = Math.random(), v = Math.random();
      const k = ((v * N | 0) * N + (u * N | 0)) * 3;
      const br = (px[k] + px[k + 1] + px[k + 2]) / 765;
      if (Math.random() > Math.pow(br, 1.6) * 1.4) continue;
      const x = (u - .5) * 2000, z = (v - .5) * 2000, r = Math.hypot(x, z);
      const grosor = 14 + 130 * Math.exp(-r / 160);
      pos.push(x + (Math.random() - .5) * 8, gauss() * grosor * (Math.random() < .18 ? 3.2 : 1), z + (Math.random() - .5) * 8);
      // color: el del polvo, empujado hacia blanco/azul o ámbar
      const t = Math.random();
      const base = t < .6 ? [.75, .85, 1] : t < .85 ? [1, .92, .78] : [1, .7, .45];
      const m = .55;
      col.push(base[0] * m + px[k] / 255 * (1 - m), base[1] * m + px[k + 1] / 255 * (1 - m), base[2] * m + px[k + 2] / 255 * (1 - m));
      tam.push(Math.random() < .015 ? 2.4 : .35 + Math.random() * .7);
      i++;
    }
    /* Marcas del mapa de ejemplo (datos/planetas.js, cuadrícula oficial) llevadas al disco 3D, en el mismo calce que la pintura. */
    /* Colores de región como en el mapa oficial de la data (ref/mapa-oficial.jpg). */
    const COLOR_REG = { DC: [1, 1, 1], CO: [1, .82, .25], CL: [1, .6, .3], IR: [.95, .55, .75], ER: [.35, .85, .85],
      MR: [.95, .5, .7], OR: [.55, .7, 1], WS: [.75, .8, 1], UR: [.85, .88, 1], HU: [1, .3, .35], CS: [1, .35, .4] };
    const K = 2000 / 1180, mp = [], mc = [], mt = [];
    PLANETAS.forEach(([n, gx, gy, reg, soles, sector]) => {
      const x = (gx - 10) * 50, y = (11 - gy) * 50;
      const X = (x + 70) * K, Z = -(y - 28) * K, r = Math.hypot(X, Z);
      const tat = n === "Tatooine";
      const Y = tat ? 0 : gauss() * (8 + 60 * Math.exp(-r / 160));
      const p3 = new T.Vector3(X, Y, Z);
      sistemas.push({ nombre: n, pos: p3, heroe: tat, planeta: tat, sector, reg });
      const c = COLOR_REG[reg] || [.8, .85, 1];
      mp.push(X, Y, Z); mc.push(c[0], c[1], c[2]); mt.push(tat ? 2.8 : 1.1);
    });
    const IMP = ["Coruscant", "Alderaan", "Corellia", "Chandrila", "Kashyyyk", "Naboo", "Mustafar", "Geonosis", "Ryloth", "Hoth",
      "Dagobah", "Bespin", "Endor", "Yavin", "Jakku", "Lothal", "Mandalore", "Kessel", "Nal Hutta", "Scarif", "Dathomir", "Mon Cala",
      "Kuat", "Kamino", "Malastare", "Sullust", "Dantooine", "Christophsis"];
    sistemas.forEach(s => { if (IMP.includes(s.nombre)) s.imp = true; });
    /* Regiones: rótulo en el centroide de sus marcas (vista de galaxia). */
    const NOMBRE_REG = { DC: "Núcleo Profundo", CO: "Mundos del Núcleo", CL: "Colonias", IR: "Borde Interior",
      ER: "Región de Expansión", MR: "Borde Medio", OR: "Borde Exterior", HU: "Espacio Hutt",
      UR: "Regiones Desconocidas", WS: "Espacio Salvaje", CS: "Sector Corporativo" };
    Object.keys(NOMBRE_REG).forEach(cod => {
      const ms = sistemas.filter(s => s.reg === cod); if (!ms.length) return;
      const c = new T.Vector3(); ms.forEach(m => c.add(m.pos)); c.divideScalar(ms.length); c.y = 0;
      regiones.push({ nombre: NOMBRE_REG[cod], pos: c });
    });
    sistemas.sort((a, b) => (b.heroe - a.heroe) || ((b.imp || 0) - (a.imp || 0)));   // Tatooine y principales primero
    const heroe = sistemas[0].pos;
    const mg = new T.BufferGeometry();
    mg.setAttribute("position", new T.Float32BufferAttribute(mp, 3));
    mg.setAttribute("col", new T.Float32BufferAttribute(mc, 3));
    mg.setAttribute("tam", new T.Float32BufferAttribute(mt, 1));
    const marcaMat = estrellaMat.clone(); marcaMat.uniforms = estrellaMat.uniforms;
    marcaMat.vertexShader = estrellaMat.vertexShader.replace("clamp(s, 2., 34.)", "clamp(s, 4.5, 34.)").replace("clamp(s/1.2, .75, 1.)", "1.");
    cosmos.add(new T.Points(mg, marcaMat));
    /* Volumen: halo esférico alrededor de la galaxia y un cúmulo de estrellas que rodea a Tatooine en todas direcciones. */
    const esfera = (cx, cy, cz, R, n, pot) => { for (let q = 0; q < n; q++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rr = R * Math.pow(Math.random(), pot);
      pos.push(cx + rr * Math.sin(ph) * Math.cos(th), cy + rr * Math.cos(ph), cz + rr * Math.sin(ph) * Math.sin(th));
      const t = Math.random(), c = t < .55 ? [.8, .88, 1] : t < .85 ? [1, .93, .8] : [1, .68, .45];
      col.push(c[0], c[1], c[2]); tam.push(Math.random() < .03 ? 2 : .3 + Math.random() * .9); } };
    esfera(0, 0, 0, 1300, 5000, 1.6);
    esfera(heroe.x, heroe.y, heroe.z, 140, 1800, .8);
    esfera(heroe.x, heroe.y, heroe.z, 18, 120, 1);
    /* Nebulosas: trozos de la misma ilustración de la galaxia, con borde difuso, flotando en 3D alrededor de Tatooine. */
    const nebTex = cargar.load("galaxia.jpg"); nebTex.encoding = T.sRGBEncoding;
    const nebMat = (ox, oy, tint) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { map: { value: nebTex }, off: { value: new T.Vector2(ox, oy) }, tint: { value: tint }, fuerza: { value: 0 } },
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec2 off; uniform vec3 tint; uniform float fuerza; varying vec2 vU;
        void main(){ vec3 c = texture2D(map, off + vU * .16).rgb; float r = length(vU - .5) * 2.;
          float m = smoothstep(1., .15, r) * smoothstep(.04, .35, dot(c, vec3(.33)));
          gl_FragColor = vec4(c * tint * m * fuerza, 1.); }` });
    nebulosas.length = 0;
    const tintes = [new T.Vector3(.6, .8, 1.3), new T.Vector3(1.3, .7, .9), new T.Vector3(1.2, .9, .6), new T.Vector3(.8, .6, 1.3)];
    for (let q = 0; q < 10; q++) {
      const R = 25 + Math.random() * 110, th = Math.random() * 7, ph = Math.acos(2 * Math.random() - 1);
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), nebMat(.1 + Math.random() * .74, .1 + Math.random() * .74, tintes[q % 4]));
      m.position.set(heroe.x + R * Math.sin(ph) * Math.cos(th), heroe.y + R * Math.cos(ph) * .5, heroe.z + R * Math.sin(ph) * Math.sin(th));
      m.scale.setScalar(40 + Math.random() * 90); m.userData.giro = Math.random() * 7;
      cosmos.add(m); nebulosas.push(m);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("col", new T.Float32BufferAttribute(col, 3));
    geo.setAttribute("tam", new T.Float32BufferAttribute(tam, 1));
    cosmos.add(new T.Points(geo, estrellaMat));
    armarRotulos();
    elegido = sistemas[0];
    armarSistema();
  }
  function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; }

  const cieloGeo = new T.BufferGeometry(), cp = [], cc = [], ct = [];
  for (let q = 0; q < 2500; q++) { const th = Math.random() * 7, ph = Math.acos(2 * Math.random() - 1);
    cp.push(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    const t = Math.random(); const c = t < .6 ? [.8, .88, 1] : t < .85 ? [1, .93, .8] : [1, .7, .5]; cc.push(...c); ct.push(.4 + Math.random() * 1.2); }
  cieloGeo.setAttribute("position", new T.Float32BufferAttribute(cp, 3));
  cieloGeo.setAttribute("col", new T.Float32BufferAttribute(cc, 3));
  cieloGeo.setAttribute("tam", new T.Float32BufferAttribute(ct, 1));
  const cielo = new T.Points(cieloGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { op: { value: 0 } },
    vertexShader: `attribute float tam; attribute vec3 col; varying vec3 vC; void main(){ vC = col;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_PointSize = tam * 2.; }`,
    fragmentShader: `uniform float op; varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
      gl_FragColor = vec4(vC * exp(-r * r * 5.) * op, 1.); }` }));
  cielo.frustumCulled = false; escena.add(cielo);

  /* ---------- Sistema elegido: sol, órbita y planeta ---------- */
  let elegido = null;
  const solMat = new T.SpriteMaterial({ map: cargar.load("sol.png"), blending: T.AdditiveBlending, depthWrite: false, color: 0xffe2b0 });
  const sol = new T.Sprite(solMat); sol.scale.setScalar(.03); sisGrupo.add(sol);
  const luz = new T.PointLight(0xfff0d8, 1.6, 0, 0); sisGrupo.add(luz);
  sisGrupo.add(new T.AmbientLight(0x3a4870, .22));
  const orbita = new T.LineLoop(new T.BufferGeometry().setFromPoints(
    Array.from({ length: 256 }, (_, i) => { const a = i / 256 * Math.PI * 2; return new T.Vector3(Math.cos(a) * ORBITA, 0, Math.sin(a) * ORBITA); })),
    new T.LineBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: .35 }));
  sisGrupo.add(orbita);
  const piel = cargar.load("tatooine.jpg"); piel.encoding = T.sRGBEncoding;
  const planeta = new T.Mesh(new T.SphereGeometry(RP, 128, 96), new T.MeshStandardMaterial({ map: piel, roughness: 1, metalness: 0, emissive: 0x070403 }));
  const ANG = 2.3, planetaLocal = new T.Vector3(Math.cos(ANG) * ORBITA, 0, Math.sin(ANG) * ORBITA);
  planeta.position.copy(planetaLocal); sisGrupo.add(planeta);
  const atm = new T.Mesh(new T.SphereGeometry(RP * 1.035, 96, 64), new T.ShaderMaterial({
    transparent: true, blending: T.AdditiveBlending, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal);
      vec4 p = modelViewMatrix*vec4(position,1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(vN, vV)), 3.);
      gl_FragColor = vec4(vec3(1.,.78,.5) * f * 1.3, f); }` }));
  atm.position.copy(planetaLocal); sisGrupo.add(atm);
  function armarSistema() { const p = !!elegido.planeta; planeta.visible = atm.visible = orbita.visible = p; }

  /* ---------- Cámara: distancia (log) + giro alrededor del foco ---------- */
  let d = D.galaxia, giro = .6, incl = 1.05;      // incl: ángulo desde el polo
  let anim = null;
  const foco = new T.Vector3(), centro = new T.Vector3();
  const lerpLog = (a, b, x) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * x);
  const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a)))); return t * t * (3 - 2 * t); };
  function focoCamino(dist, out) {                // dónde mira la cámara según la distancia
    if (!elegido) return out.set(0, 0, 0);
    const sis = elegido.pos;
    const a = paso(900, 90, dist);                // centro → sistema
    out.copy(centro).lerp(sis, a);
    if (elegido.planeta) {
      const b = paso(.12, .012, dist);            // sistema → planeta
      out.addScaledVector(planetaLocal, b);
    }
    return out;
  }
  const minD = () => (elegido && elegido.planeta ? RP * 1.25 : .02);

  function volar(nuevo, dDestino, dur = 3200) {
    const desde = foco.clone(), d0 = d;
    if (nuevo && nuevo !== elegido) { elegido = nuevo; armarSistema(); }
    anim = { t0: performance.now(), dur, desde, d0, d1: dDestino };
  }

  /* ---------- Entrada ---------- */
  lienzo.addEventListener("wheel", e => { e.preventDefault(); anim = null;
    d = Math.min(3000, Math.max(minD(), d * Math.exp(e.deltaY * .0014))); }, { passive: false });
  let arr = null;
  lienzo.addEventListener("pointerdown", e => { arr = { x: e.clientX, y: e.clientY }; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener("pointermove", e => { if (!arr) return;
    giro -= (e.clientX - arr.x) * .005; incl = Math.min(2.9, Math.max(.15, incl - (e.clientY - arr.y) * .005));
    arr = { x: e.clientX, y: e.clientY }; });
  lienzo.addEventListener("pointerup", () => arr = null);
  let pellizco = 0;
  lienzo.addEventListener("touchmove", e => { if (e.touches.length !== 2) return;
    const s = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pellizco) d = Math.min(3000, Math.max(minD(), d * pellizco / s)); pellizco = s; }, { passive: true });
  lienzo.addEventListener("touchend", () => pellizco = 0);
  document.getElementById("inicio").onclick = () => volar(null, D.galaxia);
  document.querySelectorAll(".escala button").forEach(b => b.onclick = () => {
    const n = b.dataset.nivel; let dd = D[n];
    if (n === "planeta" && !elegido.planeta) dd = D.sistema;
    volar(null, dd);
  });

  /* ---------- Rótulos ---------- */
  const rotulos = [];
  function armarRotulos() {
    regiones.forEach(g => { const el = document.createElement("div"); el.className = "region"; el.textContent = g.nombre;
      capa.appendChild(el); rotulos.push({ region: g, el }); });
    sistemas.forEach(s => rotulos.push({ s, el: null }));
    const p = document.createElement("div"); p.className = "rot heroe abajo"; p.textContent = "Tatooine ↓ bajar a la superficie";
    p.onclick = () => location.href = "../04-tatooine-planeta/index.html";
    capa.appendChild(p); rotulos.push({ planeta: true, el: p });
  }
  function elDe(r) {
    if (r.el) return r.el;
    const el = document.createElement("div"); el.className = "rot" + (r.s.heroe ? " heroe" : r.s.imp ? " imp" : ""); el.textContent = r.s.nombre;
    el.title = r.s.sector || ""; el.onclick = () => volar(r.s, r.s.planeta ? D.sistema : D.sistema * 2);
    capa.appendChild(el); return r.el = el;
  }
  const v = new T.Vector3(), w = new T.Vector3();
  function ponerRotulos() {
    const W = innerWidth, H = innerHeight, ocupados = []; let mostrados = 0;
    rotulos.forEach(r => { if (r.s) r.dist = v.copy(r.s.pos).sub(foco).distanceTo(cam.position); });
    const pri = r => !r.s ? 0 : r.s.heroe ? 0 : r.s.imp && d > 150 ? 1 : 2;
    rotulos.sort((a, b) => (pri(a) - pri(b)) || ((a.dist || 0) - (b.dist || 0)));
    rotulos.forEach(r => {
      let ver;
      if (r.region) {
        v.copy(r.region.pos).sub(foco); ver = d > 500;
        r.el.style.opacity = paso(500, 1400, d) * .8;
      } else if (r.planeta) {
        ver = elegido && elegido.planeta && d < .3;
        v.copy(planetaLocal).add(sisGrupo.position);
        v.y -= RP * 1.25;
      } else {
        v.copy(r.s.pos).sub(foco);
        const dist = v.distanceTo(w.copy(cam.position));
        ver = r.s.heroe ? (d > .3) : d > 150 ? true : (dist < 220 && dist > .03 && d > .03);
        if (r.s === elegido && d < .3 && !r.s.heroe) ver = false;
      }
      v.project(cam);
      if (!ver || v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 || (r.s && !r.s.heroe && !r.s.imp && mostrados >= (d > 150 ? 70 : 40))) { if (r.el) r.el.style.display = "none"; return; }
      elDe(r);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      if (r.s && !r.s.heroe) {
        if (ocupados.some(o => Math.abs(o[0] - x) < (d > 150 ? 80 : 110) && Math.abs(o[1] - y) < (d > 150 ? 16 : 20))) { r.el.style.display = "none"; return; }
        ocupados.push([x, y]); mostrados++;
      }
      r.el.style.display = "block";
      if (!r.region) r.el.style.opacity = r.s && r.s.imp && d > 150 ? .9 : r.s && !r.s.heroe ? Math.min(.95, Math.max(.25, 1.2 - r.dist / 200)) : 1;
      r.el.style.left = x + "px"; r.el.style.top = y + "px";
    });
  }

  /* ---------- Escala (barra derecha) ---------- */
  const marca = document.getElementById("marca"), donde = document.getElementById("donde");
  const botones = [...document.querySelectorAll(".escala button")];
  function ponerEscala() {
    const t = Math.min(1, Math.max(0, (Math.log(D.galaxia) - Math.log(d)) / (Math.log(D.galaxia) - Math.log(D.planeta))));
    marca.style.top = (t * 100) + "%";
    const n = d > 400 ? 0 : d > 1.5 ? 1 : d > .02 ? 2 : 3;
    botones.forEach((b, i) => b.classList.toggle("activo", i === n));
    const nom = elegido ? elegido.nombre : "";
    donde.textContent = ["Galaxia", "Región · " + nom, "Sistema " + nom, "Planeta " + nom][n];
  }

  iniciarEstrellas();

  /* ---------- Bucle ---------- */
  function tamaño() { const W = innerWidth, H = innerHeight; render.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  addEventListener("resize", tamaño); tamaño();
  const tmp = new T.Vector3();
  render.setAnimationLoop(now => {
    if (anim) {
      let x = Math.min(1, (now - anim.t0) / anim.dur); const e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      d = lerpLog(anim.d0, anim.d1, e);
      focoCamino(d, tmp); foco.copy(anim.desde).lerp(tmp, Math.min(1, e * 1.6));
      if (x >= 1) anim = null;
    } else focoCamino(d, foco);
    if (!arr && !anim) giro += .00015 * (d > 400 ? 1 : .4);

    cosmos.position.copy(foco).negate();
    if (elegido) sisGrupo.position.copy(elegido.pos).sub(foco);
    sisGrupo.visible = !!elegido && d < 120;
    sol.scale.setScalar(Math.max(.009, d * .03));
    planeta.rotation.y += .0006;
    cielo.position.copy(cam.position); cielo.scale.setScalar(d * 50);
    cielo.material.uniforms.op.value = .8 * (1 - paso(.5, 8, d));
    estrellaMat.uniforms.tiempo.value = now / 1000;
    nucleoMat.opacity = .35 * paso(150, 900, d);
    orbita.material.opacity = .35 * paso(.004, .03, d);
    polvoMat.opacity = .75 * paso(60, 500, d);
    const fN = .22 * (1 - paso(300, 900, d)) * paso(.3, 6, d);
    nebulosas.forEach(n => { n.quaternion.copy(cam.quaternion); n.rotateZ(n.userData.giro); n.material.uniforms.fuerza.value = fN; });
    estrellaMat.uniforms.escala.value = render.getPixelRatio();

    cam.position.set(Math.sin(incl) * Math.sin(giro), Math.cos(incl), Math.sin(incl) * Math.cos(giro)).multiplyScalar(d);
    cam.lookAt(0, 0, 0);
    cam.near = Math.max(1e-6, d * 1e-3); cam.far = 1e5; cam.updateProjectionMatrix();
    render.render(escena, cam);
    ponerRotulos(); ponerEscala();
  });
})();

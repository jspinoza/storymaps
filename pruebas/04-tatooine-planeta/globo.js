/* Globo 3D de Tatooine (Three.js). Es el nivel más lejano del mapa: al alejarse del mapa de la región aparece el planeta
   entero, con la región marcada a su tamaño real, el Tantive IV y el destructor en órbita y la cápsula de escape cayendo.
   El día y la noche del planeta siguen la hora de la línea de tiempo. Acercarse (rueda, doble clic o el rótulo) baja al mapa.
   Lo llama app.js: GLOBO.entrar(), GLOBO.poner(t), GLOBO.zoom(factor), GLOBO.bajar(). */
window.GLOBO = (() => {
  const lienzo = document.getElementById("globo"), capa = document.getElementById("globoRotulos");
  if (!window.THREE || !lienzo) return null;
  const T = THREE, H = window.HISTORIA;
  const RAD = Math.PI / 180;
  /* Dónde queda en el planeta la región del mapa (estimado) y cuánto mide: ~660 km de ancho (con el territorio ampliado) en un planeta de 10.465 km de diámetro. */
  const REGION = { lat: 14, lon: 96, radio: 330 / 5232 };
  const CERCA = 1.5, SUELO = 1.16;
  let LEJOS = 4.7;                 // distancia de la vista general; en pantallas angostas se aleja para que el planeta quepa

  const dir = (lat, lon) => new T.Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD));
  const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.outputEncoding = T.sRGBEncoding;
  render.setClearColor(0x04060c, 1);
  const mundo = new T.Scene();
  const cam = new T.PerspectiveCamera(34, 1, .01, 400);
  const cargar = new T.TextureLoader();
  const textura = (src, listo, falla) => { const t = cargar.load(src, listo, undefined, falla); t.encoding = T.sRGBEncoding; return t; };

  /* ---------- Planeta ---------- */
  const piel = textura("globo/tatooine.jpg"); piel.anisotropy = render.capabilities.getMaxAnisotropy();
  const planeta = new T.Mesh(new T.SphereGeometry(1, 160, 110),
    new T.MeshStandardMaterial({ map: piel, bumpMap: piel, bumpScale: .006, roughness: 1, metalness: 0 }));
  mundo.add(planeta);

  /* Luz de los dos soles (uno blanco y otro más rojizo, casi juntos) y un resto de luz en el lado de noche. */
  const sol1 = new T.DirectionalLight(0xfff1dc, 1.2), sol2 = new T.DirectionalLight(0xff9a58, .38);
  mundo.add(sol1, sol2, new T.AmbientLight(0x4a5a86, .16));
  const haciaElSol = new T.Vector3(1, 0, 0);

  /* Atmósfera: un halo de polvo por fuera del borde y una bruma fina sobre la superficie, solo del lado iluminado. */
  const vert = `varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() { vN = normalize(normalMatrix * normal); vW = normalize((modelMatrix * vec4(normal, 0.)).xyz);
      vec4 p = modelViewMatrix * vec4(position, 1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`;
  const aire = (frag, lado, escala) => {
    const m = new T.Mesh(new T.SphereGeometry(escala, 96, 64), new T.ShaderMaterial({
      uniforms: { sol: { value: haciaElSol } }, vertexShader: vert, fragmentShader: frag,
      side: lado, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    mundo.add(m); return m;
  };
  /* Halo fino: más fuerte pegado al borde del planeta y se apaga hacia afuera. */
  aire(`uniform vec3 sol; varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() { float borde = pow(clamp(-vN.z / .27, 0., 1.), 2.4);
      float luz = smoothstep(-.2, .45, dot(vW, sol));
      gl_FragColor = vec4(vec3(1., .8, .62), borde * luz * .55); }`, T.BackSide, 1.04);
  aire(`uniform vec3 sol; varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() { float f = pow(1. - clamp(dot(vN, vV), 0., 1.), 2.6);
      float luz = smoothstep(-.15, .45, dot(vW, sol));
      gl_FragColor = vec4(vec3(1., .74, .5), f * luz * .6); }`, T.FrontSide, 1.004);

  /* Estrellas y soles (las mismas imágenes de luz de los soles del mapa, sumadas sobre el negro). */
  /* Estrellas: puntos redondos y suaves en tres tamaños, con tinte frío o cálido, y más densas en una franja (la galaxia). */
  const brillo = document.createElement("canvas"); brillo.width = brillo.height = 32;
  { const c = brillo.getContext("2d"), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fff"); g.addColorStop(.3, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
  const mapaBrillo = new T.CanvasTexture(brillo);
  const franja = new T.Vector3(.35, .9, .25).normalize();
  const estrellas = (cuantas, tam, opacidad, enFranja) => {
    const pos = [], col = [], c = new T.Color();
    for (let i = 0; i < cuantas; i++) {
      const v = new T.Vector3().randomDirection();
      if (Math.random() < enFranja) v.addScaledVector(franja, -v.dot(franja) * (.75 + Math.random() * .25)).normalize();
      v.multiplyScalar(180); pos.push(v.x, v.y, v.z);
      const r = Math.random(), luz = .45 + Math.random() * .55;
      c.setRGB(r < .2 ? 1 : .86, r < .2 ? .86 : .9, r < .2 ? .72 : 1).multiplyScalar(luz); col.push(c.r, c.g, c.b);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    mundo.add(new T.Points(g, new T.PointsMaterial({ map: mapaBrillo, size: tam, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: opacidad, depthWrite: false, blending: T.AdditiveBlending })));
  };
  estrellas(5200, 2.2, .8, .55); estrellas(900, 3.4, 1, .3); estrellas(70, 6.5, 1, .1);
  const luzDe = (src, tam) => { const s = new T.Sprite(new T.SpriteMaterial({ map: textura(src), blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(tam); mundo.add(s); return s; };
  const disco1 = luzDe("soles/sol1-luz.png", 14), disco2 = luzDe("soles/sol2-luz.png", 9);

  /* ---------- La región del mapa, a su tamaño real sobre el planeta ---------- */
  const centro = dir(REGION.lat, REGION.lon);
  const aro = new T.Mesh(new T.RingGeometry(REGION.radio, REGION.radio + .0035, 64), new T.MeshBasicMaterial({ color: 0xf5b54a, transparent: true, side: T.DoubleSide, depthWrite: false }));
  aro.position.copy(centro).multiplyScalar(1.004); aro.lookAt(centro.clone().multiplyScalar(2)); mundo.add(aro);
  const pulso = aro.clone(); pulso.material = aro.material.clone(); mundo.add(pulso);

  /* ---------- Naves en órbita y cápsula de escape ---------- */
  const enOrbita = (lat, lon, alto) => dir(REGION.lat + lat, REGION.lon + lon).multiplyScalar(alto);
  const naves = [
    { id: "tantive", nombre: "Tantive IV", src: "globo/tantive.png", ancho: .1, p: enOrbita(9, -19, 1.3) }
  ];
  naves.forEach(n => {
    const mat = new T.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 });
    n.sprite = new T.Sprite(mat); n.sprite.position.copy(n.p); n.sprite.visible = false; mundo.add(n.sprite);
    mat.map = textura(n.src, t => { n.sprite.scale.set(n.ancho, n.ancho * t.image.height / t.image.width, 1); n.lista = true; mat.needsUpdate = true; }, () => { n.lista = false; });
  });
  /* La cápsula: un punto de luz que baja de la nave a la región dejando su estela (curva de la caída). */
  const caida = new T.QuadraticBezierCurve3(naves[0].p.clone(), enOrbita(5, -8, 1.2), centro.clone().multiplyScalar(1.006));
  const punto = document.createElement("canvas"); punto.width = punto.height = 64;
  { const c = punto.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff"); g.addColorStop(.25, "rgba(255,220,160,.9)"); g.addColorStop(1, "rgba(255,150,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const capsula = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(punto), blending: T.AdditiveBlending, depthWrite: false }));
  capsula.scale.setScalar(.045); mundo.add(capsula);
  const TRAMOS = 60, estela = new T.Line(new T.BufferGeometry().setFromPoints(caida.getPoints(TRAMOS)),
    new T.LineBasicMaterial({ color: 0xffc98a, transparent: true, opacity: .8 }));
  mundo.add(estela);

  /* ---------- Rótulos (HTML, nítidos) que siguen a cada cosa del espacio ---------- */
  const rotulo = (texto, donde, alHacerClic, sube = "-170%") => {
    const b = document.createElement("button"); b.className = "etiqueta en-orbita"; b.innerHTML = `<span class="rotulo">${texto}</span>`;
    if (alHacerClic) b.onclick = alHacerClic; else b.tabIndex = -1;
    capa.append(b); return { el: b, donde, sube };
  };
  const rotulos = [
    rotulo("Mos Eisley · Mos Espa · Palacio de Jabba", () => centro, () => bajar(), "70%"),
    rotulo("Tantive IV", () => naves[0].sprite.visible && naves[0].sprite.position),
    rotulo("Cápsula de escape", () => capsula.visible && capsula.position)
  ];
  rotulos[0].el.title = "Bajar al mapa de la región";

  /* ---------- Cámara: gira alrededor del planeta ---------- */
  const mira = { lat: REGION.lat + 6, lon: REGION.lon - 16, d: LEJOS };
  let activo = false, vuelo = null, t = 0, cuadro = 0;
  const tapado = p => {           // ¿el planeta tapa este punto visto desde la cámara?
    const o = cam.position, r = p.clone().sub(o), largo = r.length(); r.normalize();
    const b = o.dot(r), c = o.lengthSq() - .985, disc = b * b - c;
    if (disc < 0) return false; const cerca = -b - Math.sqrt(disc); return cerca > 0 && cerca < largo - .02;
  };
  function medir() { const w = innerWidth, h = innerHeight; render.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    LEJOS = Math.max(4.7, 1.32 / Math.sin(Math.atan(Math.tan(17 * RAD) * cam.aspect))); }
  function dibujar(ms) {
    if (!activo) return;
    cuadro = requestAnimationFrame(dibujar);
    if (vuelo) {
      const k = Math.min(1, (ms - (vuelo.t0 ||= ms)) / vuelo.dura), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      for (const c of ["lat", "lon", "d"]) mira[c] = vuelo.de[c] + (vuelo.a[c] - vuelo.de[c]) * e;
      if (k === 1) { const fin = vuelo.fin; vuelo = null; fin && fin(); }
    }
    cam.position.copy(dir(mira.lat, mira.lon).multiplyScalar(mira.d));
    /* De lejos el planeta queda un poco arriba para dejar sitio a la línea de tiempo. */
    cam.lookAt(0, 0, 0); cam.setViewOffset(innerWidth, innerHeight, 0, Math.round(innerHeight * .06 * Math.min(1, (mira.d - 1) / 2)), innerWidth, innerHeight);
    const lat = ms / 1000;
    pulso.scale.setScalar(1 + (lat % 2.4) / 2.4 * 1.6); pulso.material.opacity = .7 * (1 - (lat % 2.4) / 2.4);
    naves.forEach((n, i) => { n.sprite.position.copy(n.p).addScaledVector(centro, Math.sin(lat * .5 + i * 2) * .004); });
    /* Los soles se ven en el lado desde donde llega la luz. Si su lugar real queda fuera del cuadro (casi siempre: están
       a espaldas de quien mira el lado de día), se dibujan en el borde, en esa misma dirección. */
    const s = haciaElSol.clone().multiplyScalar(150).project(cam), atras = s.z > 1;
    let sx = atras ? -s.x : s.x, sy = atras ? -s.y : s.y;
    if (atras || Math.abs(sx) > .8 || Math.abs(sy) > .62) {
      const l = Math.hypot(sx, sy); if (l < .05) { sx = .7; sy = .7; } else { sx /= l; sy /= l; }
      const k = Math.min(.8 / Math.max(1e-4, Math.abs(sx)), .62 / Math.max(1e-4, Math.abs(sy))); sx *= k; sy *= k;
    }
    const lejos = (x, y) => new T.Vector3(x, y, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(150).add(cam.position);
    disco1.position.copy(lejos(sx, sy)); disco2.position.copy(lejos(sx + .1, sy - .13));
    render.render(mundo, cam);
    const w = innerWidth, h = innerHeight;
    for (const r of rotulos) {
      const p = r.donde(); let ver = !!p && !tapado(p);
      if (ver) { const s = p.clone().project(cam); ver = s.z < 1; r.el.style.transform = `translate(${(s.x + 1) / 2 * w}px, ${(1 - s.y) / 2 * h}px) translate(-50%, ${r.sube})`; }
      r.el.classList.toggle("fuera", !ver);
    }
  }

  /* La hora de la historia mueve los soles (día y noche sobre la región) y decide qué hay en órbita. */
  function poner(hora) {
    t = hora;
    const delDia = ((H.horaInicio || 0) + t) % 24;
    haciaElSol.copy(dir(9, REGION.lon + (12 - delDia) * 15));
    sol1.position.copy(haciaElSol); sol2.position.copy(dir(13, REGION.lon + (12 - delDia) * 15 - 7));
    /* El Tantive IV y el destructor siguen sobre Tatooine hasta que Leia aparece en la Estrella de la Muerte. */
    const seVan = (H.eventos.find(e => e.lugar === "estrella") || { t: 30 }).t;
    naves.forEach(n => { n.sprite.visible = !!n.lista && t < seVan; n.sprite.material.opacity = Math.min(1, Math.max(0, seVan - t)); });
    /* La cápsula cae entre el primer evento y el segundo (cuando toca el Mar de Dunas). */
    const cae = (H.eventos.find(e => e.lugar === "dunas") || { t: 1 }).t, f = Math.min(1, t / cae);
    capsula.visible = estela.visible = t > 0 && t <= cae + .5;
    capsula.position.copy(caida.getPoint(f)); estela.geometry.setDrawRange(0, Math.max(2, Math.round(f * TRAMOS) + 1));
  }

  function volar(a, dura, fin) { vuelo = { de: { ...mira }, a: { ...mira, ...a }, dura, fin }; }
  function entrar() {
    if (activo) return;
    activo = true; document.body.classList.add("orbita"); medir(); poner(t);
    Object.assign(mira, { lat: REGION.lat, lon: REGION.lon, d: SUELO });
    volar({ lat: REGION.lat + 6, lon: REGION.lon - 16, d: LEJOS }, 1500);
    cuadro = requestAnimationFrame(dibujar);
  }
  function bajar() {
    dedos.clear(); pellizco = 0;
    if (!activo || (vuelo && vuelo.baja)) return;
    const giro = ((REGION.lon - mira.lon + 540) % 360) - 180;
    volar({ lat: REGION.lat, lon: mira.lon + giro, d: SUELO }, 1300, () => {
      document.body.classList.remove("orbita"); window.alVolverDelGlobo && window.alVolverDelGlobo();
      setTimeout(() => { activo = false; cancelAnimationFrame(cuadro); }, 700);      // sigue dibujando mientras se funde con el mapa
    });
    vuelo.baja = true;
  }
  function zoom(factor) {
    if (!activo || vuelo) return;
    const d = mira.d * factor;
    if (d < CERCA) return bajar();
    mira.d = Math.min(LEJOS * 1.7, d);
  }

  /* Un dedo (o el mouse) gira el planeta; dos dedos acercan o alejan. */
  const dedos = new Map(); let pellizco = 0;
  lienzo.addEventListener("pointerdown", e => { if (vuelo) return; dedos.set(e.pointerId, e); lienzo.setPointerCapture(e.pointerId); lienzo.classList.add("arrastrando"); });
  lienzo.addEventListener("pointermove", e => {
    const antes = dedos.get(e.pointerId); if (!antes || vuelo) return;
    if (dedos.size === 1) {
      const k = .22 * mira.d / LEJOS * Math.min(1, 900 / innerWidth + .35);
      mira.lon -= (e.clientX - antes.clientX) * k; mira.lat = Math.max(-84, Math.min(84, mira.lat + (e.clientY - antes.clientY) * k));
    }
    dedos.set(e.pointerId, e);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pellizco && d) zoom(pellizco / d);
      pellizco = d;
    }
  });
  const soltar = e => { dedos.delete(e.pointerId); pellizco = 0; if (!dedos.size) lienzo.classList.remove("arrastrando"); };
  lienzo.addEventListener("pointerup", soltar); lienzo.addEventListener("pointercancel", soltar);
  lienzo.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0016)); }, { passive: false });
  lienzo.addEventListener("dblclick", () => bajar());
  addEventListener("resize", () => activo && medir());

  return { entrar, bajar, zoom, poner, get activo() { return activo; } };
})();

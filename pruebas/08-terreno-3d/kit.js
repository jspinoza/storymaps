/* Kit de asentamientos del desierto (reutilizable en cualquier terreno): piezas 3D armadas por código y un generador de pueblos.
   KIT.casa(semilla), KIT.torre(semilla): devuelven un THREE.Group a escala 1 (casa ≈ 1 de diámetro).
   KIT.pueblo({ centro, radio, casas, torres, alturaEn, semilla, escala }): reparte piezas sobre el terreno, en anillos
   alrededor de una plaza, giradas hacia el centro, evitando pendientes fuertes.
   KIT.fosa(geo, u, v, radio, hondo, ancho, alto): hunde el terreno en forma de embudo. */
window.KIT = (() => {
  const T = THREE;
  const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* materiales: adobe encalado, adobe tostado, metal gastado, lona, madera */
  /* texturas recortadas de la lámina de concepto aprobada (kit/concepto-piezas.png) */
  const tx = (src, rep) => { const t = new T.TextureLoader().load(src); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
    t.repeat.set(rep, rep); t.anisotropy = 8; return t; };
  const M = {
    adobe: new T.MeshStandardMaterial({ map: tx("kit/adobe.png", 2), color: 0xe8d6bc, roughness: 1 }),
    adobeOsc: new T.MeshStandardMaterial({ map: tx("kit/adobe.png", 3), color: 0xc4a07a, roughness: 1 }),
    metal: new T.MeshStandardMaterial({ map: tx("kit/metal.png", 1), color: 0xd8cfc2, roughness: .6, metalness: .35 }),
    oxido: new T.MeshStandardMaterial({ color: 0x8a5a36, roughness: .8, metalness: .3 }),
    lona: new T.MeshStandardMaterial({ color: 0xc89b62, roughness: 1, side: T.DoubleSide }),
    madera: new T.MeshStandardMaterial({ map: tx("kit/madera.png", 1), roughness: .9 }),
    sombra: new T.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 })
  };
  /* pequeñas irregularidades para que el adobe no se vea perfecto */
  const irregular = (g, k, r) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) {
      const n = Math.sin(p[i] * 13.1 + p[i + 1] * 7.7) * Math.cos(p[i + 2] * 11.3 + p[i + 1] * 5.1);
      p[i] *= 1 + n * k; p[i + 2] *= 1 + n * k; p[i + 1] += n * k * .5 * r(); } g.computeVertexNormals(); return g; };
  const contacto = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, "rgba(40,22,10,.7)"); r.addColorStop(.6, "rgba(40,22,10,.25)"); r.addColorStop(1, "rgba(40,22,10,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const sombraContacto = (tam) => { const m = new T.Mesh(new T.PlaneGeometry(tam, tam), new T.MeshBasicMaterial({ map: contacto, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 1; return m; };
  function casa(semilla = 1) {
    const r = azar(semilla * 9973 + 7), g = new T.Group();
    const R = .38 + r() * .12, hMuro = .22 + r() * .08;
    const cuerpo = new T.Mesh(irregular(new T.CylinderGeometry(R, R * 1.06, hMuro, 28, 2), .03, r), M.adobe); cuerpo.position.y = hMuro / 2; g.add(cuerpo);
    const domo = new T.Mesh(irregular(new T.SphereGeometry(R, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), .025, r), M.adobe);
    domo.position.y = hMuro; domo.scale.y = .78 + r() * .2; g.add(domo);
    /* entrada en arco que sobresale, con puerta de madera */
    const arco = new T.Mesh(new T.CylinderGeometry(.13, .13, .16, 18, 1, false, 0, Math.PI), M.adobe);
    arco.rotation.set(Math.PI / 2, 0, Math.PI / 2); arco.position.set(0, hMuro * .62, R + .02);
    const marco = new T.Mesh(new T.BoxGeometry(.26, hMuro * .62, .16), M.adobe); marco.position.set(0, hMuro * .31, R + .02);
    const puerta = new T.Mesh(new T.BoxGeometry(.15, hMuro * .58, .02), M.madera); puerta.position.set(0, hMuro * .29, R + .1);
    g.add(arco, marco, puerta);
    /* ventanitas */
    for (let i = 0; i < 2 + (r() * 2 | 0); i++) { const a = .7 + i * .55 + r() * .2;
      const v = new T.Mesh(new T.BoxGeometry(.05, .04, .02), M.sombra); v.position.set(Math.sin(a) * R * 1.01, hMuro * .7, Math.cos(a) * R * 1.01); v.lookAt(0, hMuro * .7, 0); g.add(v); }
    /* patio hundido con muro bajo (no todas) */
    if (r() > .35) { const pa = new T.Mesh(new T.TorusGeometry(R * .9, .05, 6, 24, Math.PI * (.9 + r() * .5)), M.adobeOsc);
      pa.rotation.x = Math.PI / 2; pa.rotation.z = -Math.PI * .2 + r(); pa.position.set(R * .9, .05, 0); pa.scale.set(1, 1, 1.6); g.add(pa); }
    /* tanques y antenas */
    for (let i = 0; i < 1 + (r() * 3 | 0); i++) { const a = -1.2 - r() * 2, t = .06 + r() * .04;
      const tq = new T.Mesh(new T.CylinderGeometry(t, t, t * 2.4, 12), M.metal); tq.position.set(Math.sin(a) * (R + .06), t * 1.2, Math.cos(a) * (R + .06)); g.add(tq);
      const tapa = new T.Mesh(new T.SphereGeometry(t, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.metal); tapa.position.copy(tq.position); tapa.position.y += t * 1.2; g.add(tapa); }
    if (r() > .4) for (let i = 0; i < 2; i++) { const an = new T.Mesh(new T.CylinderGeometry(.008, .012, .35 + r() * .2, 6), M.oxido);
      an.position.set(-R * .3 + i * .07, hMuro + R * .65, -R * .2); g.add(an); }
    /* toldo de lona sobre el patio */
    if (r() > .5) { const to = new T.Mesh(new T.PlaneGeometry(.4, .3), M.lona); to.rotation.set(-Math.PI / 2 + .25, 0, 0); to.position.set(R * .95, hMuro * .9, R * .3); g.add(to);
      [[R * .78, R * .2], [R * 1.12, R * .2], [R * .78, R * .5], [R * 1.12, R * .5]].forEach(([x, z]) => {
        const po = new T.Mesh(new T.CylinderGeometry(.008, .008, hMuro * .9, 5), M.oxido); po.position.set(x, hMuro * .45, z); g.add(po); }); }
    g.add(sombraContacto(R * 3.2));
    g.traverse(o => { if (o.isMesh && o.material !== undefined && !o.material.map?.isCanvasTexture) o.castShadow = o.receiveShadow = true; });
    return g;
  }
  function torre(semilla = 1) {
    const r = azar(semilla * 7919 + 3), g = new T.Group(), H = 1.2 + r() * .5;
    const base = new T.Mesh(new T.CylinderGeometry(.09, .11, .22, 14), M.metal); base.position.y = .11; g.add(base);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), tq = new T.Mesh(new T.CylinderGeometry(.045, .045, .14, 10), M.metal);
      tq.position.set(Math.sin(a) * .13, .07, Math.cos(a) * .13); g.add(tq); }
    const poste = new T.Mesh(new T.CylinderGeometry(.022, .03, H, 10), M.metal); poste.position.y = .22 + H / 2; g.add(poste);
    for (let n = 0; n < 2; n++) for (let s = -1; s <= 1; s += 2) {                     // aletas captadoras
      const al = new T.Mesh(new T.BoxGeometry(.22, .08, .01), M.metal); al.position.set(s * .13, .22 + H * (.55 + n * .13), 0); al.rotation.z = s * .05; g.add(al); }
    const cab = new T.Mesh(new T.CylinderGeometry(.035, .035, .08, 10), M.oxido); cab.position.y = .22 + H; g.add(cab);
    const pu = new T.Mesh(new T.CylinderGeometry(.004, .004, .2, 4), M.oxido); pu.position.y = .22 + H + .14; g.add(pu);
    g.add(sombraContacto(.5));
    g.traverse(o => { if (o.isMesh && !o.material.map?.isCanvasTexture) o.castShadow = true; });
    g.rotation.y = r() * Math.PI;
    return g;
  }
  function pueblo({ centro, radio, casas = 12, torres = 5, alturaEn, semilla = 1, escala = .03, pendienteMax = .9 }) {
    const r = azar(semilla), g = new T.Group(), puestos = [];
    const libre = (x, z, sep) => puestos.every(p => Math.hypot(p[0] - x, p[1] - z) > sep);
    const plano = (x, z) => { const e = escala * .8, h0 = alturaEn(x, z);
      return Math.max(Math.abs(alturaEn(x + e, z) - h0), Math.abs(alturaEn(x, z + e) - h0)) / e < pendienteMax; };
    let n = 0, intentos = 0;
    while (n < casas && intentos++ < casas * 40) {               // casas en anillos alrededor de la plaza
      const anillo = 1 + (n / 6 | 0), a = r() * Math.PI * 2, d = radio * (.25 + .22 * anillo + r() * .12);
      const x = centro.x + Math.cos(a) * d, z = centro.z + Math.sin(a) * d;
      if (!libre(x, z, escala * 1.25) || !plano(x, z)) continue;
      const c = casa(semilla * 31 + n); const k = escala * (.8 + r() * .5);
      c.scale.setScalar(k); c.position.set(x, alturaEn(x, z) - k * .03, z);
      c.rotation.y = Math.atan2(centro.x - x, centro.z - z) + (r() - .5) * .5;   // la puerta mira hacia la plaza
      g.add(c); puestos.push([x, z]); n++;
    }
    for (let i = 0, t = 0; t < torres && i < torres * 40; i++) {   // torres de humedad en las afueras
      const a = r() * Math.PI * 2, d = radio * (.9 + r() * .7), x = centro.x + Math.cos(a) * d, z = centro.z + Math.sin(a) * d;
      if (!libre(x, z, escala * .9)) continue;
      const to = torre(semilla * 17 + t); const k = escala * (.9 + r() * .3);
      to.scale.setScalar(k); to.position.set(x, alturaEn(x, z), z); g.add(to); puestos.push([x, z]); t++;
    }
    return g;
  }
  function fosa(geo, cx, cz, radio, hondo) {                     // embudo: bordes que se derrumban hacia un centro profundo
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const d = Math.hypot(p[i] - cx, p[i + 2] - cz) / radio;
      if (d < 1.35) { const embudo = d < 1 ? -hondo * Math.pow(1 - d, 1.6) : 0, labio = Math.exp(-Math.pow((d - 1.05) / .18, 2)) * hondo * .12;
        p[i + 1] += embudo + labio; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  }
  return { casa, torre, pueblo, fosa, materiales: M };
})();

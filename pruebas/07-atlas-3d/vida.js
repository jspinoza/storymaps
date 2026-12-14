/* Vida sobre la ilustración original del sistema (img/sistema-fondo.png).
   El canvas vive DENTRO de #fondo: hereda recorte, zoom y parallax del arte.
   - Soles: corona ajustada que respira.
   - Planeta: RAYOS QUE RECORREN LAS GRIETAS. Al cargar se leen los píxeles de la pintura y se
     marcan las grietas (líneas más oscuras que su entorno dentro del disco). Cada rayo es un
     "caminante" que avanza por esas grietas eligiendo vecinos irregularmente, deja una estela
     amarilla que se apaga, a veces se ramifica, y aparecen en racimos.
   Depuración: sistema.html?grietas muestra la máscara de grietas detectada. */
(function vida() {
  const fondo = document.getElementById("fondo");
  const c = document.getElementById("vida"); if (!c || !fondo) return;
  const g = c.getContext("2d");
  const IW = 1672, IH = 941;
  const DEBUG = location.search.includes("grietas");

  let W, H, dw, dh, ox, oy, k;
  function medir() {
    W = c.width = fondo.clientWidth; H = c.height = fondo.clientHeight;
    k = Math.max(W / IW, H / IH); dw = IW * k; dh = IH * k; ox = (W - dw) / 2; oy = (H - dh) / 2;
  }
  medir(); addEventListener("resize", medir);
  const SX = x => ox + x * k, SY = y => oy + y * k;   // px de la pintura -> pantalla

  /* ---------- Soles ---------- */
  const soles = [{ x: 289, y: 225, R: 114, calor: 1, umbral: 200 }, { x: 515, y: 235, R: 58, calor: .8, umbral: 120 }];
  function corona(s, t) {
    const cx = SX(s.x), cy = SY(s.y), R = s.R * k;
    const resp = 1 + .04 * Math.sin(t * .0012 + s.x);
    g.globalCompositeOperation = "lighter";
    const bl = g.createRadialGradient(cx, cy, R * .8, cx, cy, R * 1.45 * resp);
    bl.addColorStop(0, `rgba(255,205,110,${.16 * s.calor})`);
    bl.addColorStop(.5, `rgba(255,135,40,${.08 * s.calor})`);
    bl.addColorStop(1, "rgba(255,90,20,0)");
    g.fillStyle = bl; g.beginPath(); g.arc(cx, cy, R * 1.45 * resp, 0, 7); g.fill();
  }

  /* ---------- Látigos solares: destellos finos que salen del borde y ondean ---------- */
  const latigos = soles.map(() => []);
  function nuevoLatigo(s) {
    const lazo = Math.random() < .35;
    return { a: Math.random() * Math.PI * 2, largo: (lazo ? .07 : .08) + Math.random() * (lazo ? .09 : .18),
      ancho: lazo ? .08 + Math.random() * .14 : 0, lazo, curva: (Math.random() - .5) * 1.4,
      f: Math.random() * 6.3, v: 1.5 + Math.random() * 2.5, t: 0, dur: 1.6 + Math.random() * 2.2 };
  }
  function latigosSol(s, i, t, dt) {
    const L = latigos[i], cx = SX(s.x), cy = SY(s.y), R = s.R * k, cuantos = i === 0 ? 12 : 7;
    while (L.length < cuantos) { const n = nuevoLatigo(s); n.t = -Math.random() * 1.5; L.push(n); }
    g.lineCap = "round"; g.lineJoin = "round";
    for (let j = L.length - 1; j >= 0; j--) {
      const w = L[j]; w.t += dt; if (w.t >= w.dur) { L.splice(j, 1); continue; } if (w.t < 0) continue;
      const u = w.t / w.dur, crece = Math.min(1, u / .3), vida = u < .7 ? 1 : 1 - (u - .7) / .3;
      const onda = Math.sin(t / 1000 * w.v + w.f);
      // puntos: base en el borde, punta afuera (o vuelve al borde si es lazo)
      const a0 = w.a, a1 = w.lazo ? w.a + w.ancho : w.a + w.curva * .15 * onda;
      const r0 = R * .93, rMax = R * (1 + w.largo * crece);
      const pts = [];
      for (let q = 0; q <= 18; q++) {
        const v = q / 18;
        let ang, rr;
        if (w.lazo) { ang = a0 + (a1 - a0) * v; rr = r0 + (rMax - r0) * Math.sin(v * Math.PI) * (1 + .12 * onda); }
        else { ang = a0 + (w.curva * .35 * onda) * v * v; rr = r0 + (rMax - r0) * v; }
        ang += Math.sin(v * 5 + t / 1000 * w.v * 1.7 + w.f) * .025 * v;   // latigazo
        pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
      }
      const trazo = (ancho, col) => { g.strokeStyle = col; g.lineWidth = ancho;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let q = 1; q < pts.length; q++) g.lineTo(pts[q][0], pts[q][1]); g.stroke(); };
      const al = vida * s.calor;
      // resplandor debajo
      g.globalCompositeOperation = "lighter";
      trazo(Math.max(2.5, 3.5 * k), `rgba(255,120,30,${.22 * al})`);
      // látigo fino encima, más tenue hacia la punta
      const grd = g.createLinearGradient(pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1]);
      grd.addColorStop(0, `rgba(255,225,150,${.95 * al})`);
      grd.addColorStop(w.lazo ? .5 : 1, `rgba(255,170,70,${(w.lazo ? .7 : .05) * al})`);
      if (w.lazo) grd.addColorStop(1, `rgba(255,225,150,${.9 * al})`);
      trazo(Math.max(.6, .8 * k), grd);
    }
    g.globalCompositeOperation = "source-over";
  }

  /* ---------- Grietas del planeta ---------- */
  const PL = { x: 1000, y: 495, r: 262 };          // disco del planeta en la pintura
  let TONO = [212, 160, 60], HALO = [184, 134, 40], SRC = null;
  let grieta = null, lista = [], mascara = null, semillasMano = [];
  const art = new Image(); art.src = "img/sistema-fondo.png";
  art.onload = () => {
    const o = document.createElement("canvas"); o.width = IW; o.height = IH;
    const og = o.getContext("2d", { willReadFrequently: true }); og.drawImage(art, 0, 0);
    const d = og.getImageData(0, 0, IW, IH).data; SRC = d; prepararNave(); prepararCiclones();
    const L = new Float32Array(IW * IH);
    for (let i = 0, p = 0; i < L.length; i++, p += 4) L[i] = .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2];
    // soles: centro y radio reales = mancha de píxeles muy brillantes alrededor de la estimación
    for (const so of soles) {
      let sx = 0, sy = 0, n = 0; const ven = so.R * 1.4;
      for (let y = Math.max(0, so.y - ven | 0); y < Math.min(IH, so.y + ven); y++)
        for (let x = Math.max(0, so.x - ven | 0); x < Math.min(IW, so.x + ven); x++)
          if (L[y * IW + x] > so.umbral) { sx += x; sy += y; n++; }
      if (n > 50) { so.x = sx / n; so.y = sy / n; so.R = Math.sqrt(n / Math.PI); }
    }
    console.log("soles", soles.map(o => [o.x | 0, o.y | 0, o.R | 0]));
    // tono del rayo = color de las crestas doradas más brillantes del propio planeta
    { const muestras = [];
      for (let y = PL.y - PL.r; y < PL.y + PL.r; y += 2) for (let x = PL.x - PL.r; x < PL.x + PL.r; x += 2) {
        const dx = x - PL.x, dy = y - PL.y; if (dx * dx + dy * dy > (PL.r * .92) ** 2) continue;
        if (x > 1045 && x < 1235 && y > 335 && y < 415) continue;
        const q = (y * IW + x) * 4, R = d[q], G = d[q + 1], B = d[q + 2];
        const sat = (R - B) / (R + 1); if (R > 140 && R > G && G > B && sat > .35) muestras.push([sat * R, R, G, B]);
      }
      muestras.sort((a, b) => b[0] - a[0]);
      const top = muestras.slice(0, Math.max(20, muestras.length * .05 | 0));
      const m = [0, 0, 0]; for (const t of top) { m[0] += t[1]; m[1] += t[2]; m[2] += t[3]; }
      if (top.length >= 5) { TONO = m.map(v => Math.round(v / top.length)); HALO = TONO.map(v => Math.round(v * .75)); }
    }
    // media local con imagen integral (radio 7)
    const S = new Float64Array((IW + 1) * (IH + 1));
    for (let y = 0; y < IH; y++) { let fila = 0;
      for (let x = 0; x < IW; x++) { fila += L[y * IW + x]; S[(y + 1) * (IW + 1) + x + 1] = S[y * (IW + 1) + x + 1] + fila; } }
    const r = 7;
    grieta = new Uint8Array(IW * IH);
    const x0 = PL.x - PL.r, x1 = PL.x + PL.r, y0 = PL.y - PL.r, y1 = PL.y + PL.r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - PL.x, dy = y - PL.y; if (dx * dx + dy * dy > (PL.r * .95) ** 2) continue;
      if (x > 1045 && x < 1235 && y > 335 && y < 415) continue;   // la nave no es grieta
      const ax = Math.max(0, x - r), bx = Math.min(IW - 1, x + r), ay = Math.max(0, y - r), by = Math.min(IH - 1, y + r);
      const n = (bx - ax + 1) * (by - ay + 1);
      const m = (S[(by + 1) * (IW + 1) + bx + 1] - S[ay * (IW + 1) + bx + 1] - S[(by + 1) * (IW + 1) + ax] + S[ay * (IW + 1) + ax]) / n;
      const l = L[y * IW + x];
      // escala amplia (radio 20) para grietas anchas
      const R2 = 20, ax2 = Math.max(0, x - R2), bx2 = Math.min(IW - 1, x + R2), ay2 = Math.max(0, y - R2), by2 = Math.min(IH - 1, y + R2);
      const m2 = (S[(by2 + 1) * (IW + 1) + bx2 + 1] - S[ay2 * (IW + 1) + bx2 + 1] - S[(by2 + 1) * (IW + 1) + ax2] + S[ay2 * (IW + 1) + ax2]) / ((bx2 - ax2 + 1) * (by2 - ay2 + 1));
      if (m2 > 14 && l < m2 * .6) { grieta[y * IW + x] = 1; lista.push(y * IW + x); continue; }
      if (m > 40 && l < m * .74) { grieta[y * IW + x] = 1; lista.push(y * IW + x); }
      else if (m > 35 && l < m * .9) grieta[y * IW + x] = 2;
      else if (m > 10 && m <= 40 && l < m * .66) { grieta[y * IW + x] = 1; lista.push(y * IW + x); }   // lado oscuro
      else if (m > 10 && m <= 40 && l < m * .82) grieta[y * IW + x] = 2;
    }
    console.log('tono rayo', TONO, HALO);
    if (DEBUG) {
      mascara = document.createElement("canvas"); mascara.width = IW; mascara.height = IH;
      const mg = mascara.getContext("2d"), id = mg.createImageData(IW, IH);
      for (const i of lista) { id.data[i * 4] = 255; id.data[i * 4 + 1] = 230; id.data[i * 4 + 2] = 60; id.data[i * 4 + 3] = 255; }
      mg.putImageData(id, 0, 0);
    }
  };
  const esG = (x, y) => x >= 0 && y >= 0 && x < IW && y < IH && grieta[(y | 0) * IW + (x | 0)] > 0;

  /* ---------- Rayos caminantes ---------- */
  let rayos = [], proximo = performance.now() + 600;
  function nuevo(x, y, vida, hijo) {
    const a = Math.random() * Math.PI * 2;
    rayos.push({ pts: [[x, y]], dx: Math.cos(a), dy: Math.sin(a), pasos: vida, vivo: true, fade: 1, hijo, visto: new Set([((y >> 2) << 10) | (x >> 2)]) });
  }
  function racimo() {
    if (!lista.length) return;
    const fuente = semillasMano.length && Math.random() < .35 ? semillasMano : lista;
    const sem = fuente[Math.random() * fuente.length | 0], sx = sem % IW, sy = (sem / IW) | 0;
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) {
      // arranca en una grieta cercana a la semilla
      for (let intento = 0; intento < 40; intento++) {
        const x = sx + (Math.random() - .5) * 45 | 0, y = sy + (Math.random() - .5) * 30 | 0;
        if (esG(x, y)) { nuevo(x, y, 25 + Math.random() * 30 | 0, false); break; }
      }
    }
  }
  function avanzar(rz) {
    const [x, y] = rz.pts[rz.pts.length - 1];
    const base = Math.atan2(rz.dy, rz.dx);
    const probar = (dmin, dmax, cono) => {
      let mejor = null, ms = -9;
      for (let i = 0; i < 18; i++) {
        const ang = base + (Math.random() * 2 - 1) * cono, dist = dmin + Math.random() * (dmax - dmin);
        const nx = Math.round(x + Math.cos(ang) * dist), ny = Math.round(y + Math.sin(ang) * dist);
        if (!esG(nx, ny) || rz.visto.has(((ny >> 2) << 10) | (nx >> 2))) continue;
        const sc = Math.cos(ang - base) + Math.random() * .7 + (grieta[ny * IW + nx] === 1 ? .35 : 0);
        if (sc > ms) { ms = sc; mejor = [nx, ny, ang]; }
      }
      return mejor;
    };
    const m = probar(3, 7, 1.2) || probar(8, 16, .9);   // sigue la grieta o salta a la siguiente
    if (!m) { rz.vivo = false; return; }
    rz.pts.push([m[0], m[1]]); rz.visto.add(((m[1] >> 2) << 10) | (m[0] >> 2));
    const na = base * .55 + m[2] * .45; rz.dx = Math.cos(na); rz.dy = Math.sin(na);
    if (--rz.pasos <= 0) rz.vivo = false;
    if (!rz.hijo && Math.random() < .06 && rayos.length < 14) nuevo(m[0], m[1], 8 + Math.random() * 14 | 0, true);
  }
  function dibujarRayo(rz) {
    const p = rz.pts; if (p.length < 2) return;
    const parpadeo = .65 + .35 * Math.random(), n = p.length;
    g.lineJoin = "round"; g.lineCap = "round"; g.globalCompositeOperation = "source-over";
    // por tramos: la cola se apaga, la cabeza brilla. Halo sumado (brilla), núcleo dorado encima.
    const tramo = (i, w, col) => { g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(SX(p[i - 1][0]), SY(p[i - 1][1])); g.lineTo(SX(p[i][0]), SY(p[i][1])); g.stroke(); };
    const al = i => rz.fade * parpadeo * Math.pow(i / n, .9);
    g.globalCompositeOperation = "lighter";
    for (let i = 1; i < n; i++) { const a = al(i); if (a > .03) tramo(i, Math.max(2.5, 3.2 * k), `rgba(${TONO},${.4 * a})`); }
    g.globalCompositeOperation = "source-over";
    for (let i = 1; i < n; i++) { const a = al(i); if (a > .03) tramo(i, Math.max(.9, 1.1 * k), `rgba(255,214,128,${a})`); }
    if (rz.vivo) {                                  // cabeza
      const [hx, hy] = p[n - 1], X = SX(hx), Y = SY(hy), R = 5 * k;
      const hg = g.createRadialGradient(X, Y, 0, X, Y, R);
      hg.addColorStop(0, `rgba(255,222,150,${.95 * parpadeo})`); hg.addColorStop(1, `rgba(${HALO},0)`);
      g.fillStyle = hg; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    }
  }

  /* ---------- Nave: flota suave, motor que pulsa, baliza que parpadea ---------- */
  const NV = { x: 1050, y: 338, w: 160, h: 76, motor: [1070, 398], baliza: [1192, 351] };
  let naveSpr = null;
  function prepararNave() {
    const cv = document.createElement("canvas"); cv.width = NV.w; cv.height = NV.h;
    const cg = cv.getContext("2d"), id = cg.createImageData(NV.w, NV.h), F = 10;
    for (let y = 0; y < NV.h; y++) for (let x = 0; x < NV.w; x++) {
      const q = ((NV.y + y) * IW + NV.x + x) * 4, o = (y * NV.w + x) * 4;
      const e = Math.min(x, y, NV.w - 1 - x, NV.h - 1 - y) / F;          // borde difuminado
      id.data[o] = SRC[q]; id.data[o + 1] = SRC[q + 1]; id.data[o + 2] = SRC[q + 2]; id.data[o + 3] = 255 * Math.max(0, Math.min(1, e));
    }
    cg.putImageData(id, 0, 0); naveSpr = cv;
  }
  function nave(t) {
    if (!naveSpr) return;
    const s = t / 1000, ox_ = Math.sin(s * .55) * 2.2 + Math.sin(s * 1.3) * .6, oy_ = Math.cos(s * .42) * 1.6;
    g.globalCompositeOperation = "source-over";
    g.drawImage(naveSpr, SX(NV.x + ox_), SY(NV.y + oy_), NV.w * k, NV.h * k);
    // motor
    g.globalCompositeOperation = "lighter";
    const mx = SX(NV.motor[0] + ox_), my = SY(NV.motor[1] + oy_), pr = (9 + 3 * Math.sin(s * 9) + Math.random() * 1.5) * k;
    const mg = g.createRadialGradient(mx, my, 0, mx, my, pr * 2.2);
    mg.addColorStop(0, "rgba(255,225,160,.55)"); mg.addColorStop(.4, "rgba(255,150,50,.25)"); mg.addColorStop(1, "rgba(255,110,30,0)");
    g.fillStyle = mg; g.beginPath(); g.arc(mx, my, pr * 2.2, 0, 7); g.fill();
    // baliza roja
    const on = (s % 1.6) < .12 || ((s % 1.6) > .3 && (s % 1.6) < .4);
    if (on) { const bx = SX(NV.baliza[0] + ox_), by = SY(NV.baliza[1] + oy_), br = 6 * k;
      const bg2 = g.createRadialGradient(bx, by, 0, bx, by, br); bg2.addColorStop(0, "rgba(255,90,70,.9)"); bg2.addColorStop(1, "rgba(255,40,30,0)");
      g.fillStyle = bg2; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-over";
  }

  /* ---------- Ciclones: el ojo gira (torsión de la pintura, más rápido al centro, quieto en el borde).
     Dos fases que se cruzan (técnica flow-map) para que gire sin acumular deformación. ---------- */
  const CICLONES = [
    { x: 952, y: 487, R: 125, giro: -.13, T: 10 },     // el huracán grande
    { x: 944, y: 272, R: 50, giro: -.22, T: 8 },     // nubes altas iluminadas
    { x: 826, y: 645, R: 50, giro: -.22, T: 8 },     // abajo a la izquierda, iluminado
    { x: 786, y: 515, R: 40, giro: -.24, T: 8 }      // borde izquierdo iluminado
  ];
  function prepararCiclones() {
    for (const cy of CICLONES) { const n = cy.R * 2; cy.cv = document.createElement("canvas"); cy.cv.width = cy.cv.height = n;
      cy.cg = cy.cv.getContext("2d"); cy.id = cy.cg.createImageData(n, n); }
  }
  let cuadro = 0;
  function ciclones(t) {
    if (!SRC) return;
    const s = t / 1000; cuadro++;
    for (const cy of CICLONES) {
      if (cuadro % 2 === 0) {                                   // recalcula cada 3 cuadros (giro lento)
        const n = cy.R * 2, out = cy.id.data, R = cy.R;
        const f1 = (s / cy.T) % 1, f2 = (f1 + .5) % 1, w1 = 1 - Math.abs(f1 * 2 - 1);  // pesos triangulares
        const a1 = cy.giro * f1 * cy.T, a2 = cy.giro * f2 * cy.T;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const dx = x - R, dy = y - R, r = Math.sqrt(dx * dx + dy * dy), o = (y * n + x) * 4;
          if (r >= R) { out[o + 3] = 0; continue; }
          const fall = Math.pow(1 - r / R, 1.4);
          const b1 = a1 * fall, b2 = a2 * fall;
          const c1 = Math.cos(b1), s1 = Math.sin(b1), c2 = Math.cos(b2), s2 = Math.sin(b2);
          const q1 = (((cy.y + dx * s1 + dy * c1) | 0) * IW + ((cy.x + dx * c1 - dy * s1) | 0)) * 4;
          const q2 = (((cy.y + dx * s2 + dy * c2) | 0) * IW + ((cy.x + dx * c2 - dy * s2) | 0)) * 4;
          const w2 = 1 - w1;
          const rr = SRC[q1] * w1 + SRC[q2] * w2, gg = SRC[q1 + 1] * w1 + SRC[q2 + 1] * w2, bb = SRC[q1 + 2] * w1 + SRC[q2 + 2] * w2;
          out[o] = rr; out[o + 1] = gg; out[o + 2] = bb; out[o + 3] = 255 * Math.min(1, (R - r) / 6);
        }
        cy.cg.putImageData(cy.id, 0, 0);
      }
      g.globalCompositeOperation = "source-over";
      g.drawImage(cy.cv, SX(cy.x - cy.R), SY(cy.y - cy.R), cy.R * 2 * k, cy.R * 2 * k);
    }
  }

  let last = performance.now();
  function paso(t) {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    g.clearRect(0, 0, W, H);
    ciclones(t);
    nave(t);
    for (const s of soles) corona(s, t);
    soles.forEach((s, i) => latigosSol(s, i, t, dt));
    if (grieta) {
      if (now > proximo) { racimo(); proximo = now + 1200 + Math.random() * 1300; }
      for (const rz of rayos) {
        for (let s = 0; s < 2 && rz.vivo; s++) avanzar(rz);
        if (!rz.vivo) rz.fade -= dt * 1.8;
        dibujarRayo(rz);
      }
      rayos = rayos.filter(rz => rz.fade > 0);
    }
    g.globalCompositeOperation = "source-over";
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();

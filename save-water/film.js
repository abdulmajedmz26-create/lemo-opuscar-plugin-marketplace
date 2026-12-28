// One painted sheet, 3840 x 2160 world units; the last shot shows all of it at zoom 0.5.
window.DUR = 30;
const GY = 1050, TAPX = 2150, LIP = 612, PIPE = 2330, PALMX = 1130, WATER0 = 1545, WATER1 = 1640, WBOT = 1845;
const CLOSE = 19.6;                                   // the handle is shut
const g = document.getElementById('c').getContext('2d');
const BLUE = '#3f7f9f', BLUE_D = '#2a5f80', BLUE_L = '#79aabd';

// ---- cues -------------------------------------------------------------------
const VO = [['v1', .9, 3.25], ['v2', 4.9, 5.8], ['v3', 12.3, 3.55], ['v4', 18.0, 1.2], ['v5', 22.2, 3.6]];
const SUBS = [
  [.8, 4.7, ['قطرةٌ واحدة، لا يكاد يراها أحد.']],
  [4.8, 11.5, ['لكنّ صنبورًا يقطر كل ثانية،', 'يُهدر في السنة أكثر من 11 ألف لتر.']],
  [12.2, 16.6, ['وتحت أقدامنا، مخزونٌ يتجدد ببطء.']],
  [17.9, 20.2, ['أغلِقِ الصنبور.']],
  [22.1, 26.6, ['فالقطرةُ التي تحفظها اليوم، حياةٌ لغدٍ.']]];
const DROPS = []; for (let t = 1; t <= 18; t++) DROPS.push(t);     // the moment each drop lets go
const FALL = .42;
window.EV = [...DROPS.map(t => ({ t: t + FALL, type: 'drip' })), { t: 5.4, type: 'pencil' }, { t: 7.3, type: 'pencil' }, { t: 13.2, type: 'pencil' },
  { t: 18.7, type: 'squeak' }, { t: 21.8, type: 'bloom' }, { t: 25.2, type: 'title' }, ...VO.map(v => ({ t: v[1], type: 'vo', id: v[0] }))];

// ---- camera: centre and zoom ------------------------------------------------
const cz = monotone([[0, 2.05], [4.4, 2.45], [6.4, 1.2], [11.6, 1.14], [13.6, 1], [16.8, 1.03], [18.2, 1.9], [21.4, 2.25], [25.4, .5], [30, .5]]);
const cx = monotone([[0, 2095], [4.4, 2095], [6.4, 1880], [11.6, 1860], [13.6, 1850], [16.8, 1850], [18.2, 2095], [21.4, 2095], [25.4, 1920], [30, 1920]]);
const cy = monotone([[0, 560], [4.4, 580], [6.4, 780], [11.6, 800], [13.9, 1500], [16.6, 1515], [18.2, 560], [21.4, 585], [25.4, 1000], [30, 1000]]);

// ---- painting helpers -------------------------------------------------------
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function wash(c, pts, col, a, j = 9) {                // three jittered passes: pooled edges
  for (let k = 0; k < 3; k++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const X = x + rnd(-j, j), Y = y + rnd(-j, j); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.closePath(); c.fillStyle = rgba(col, a / 3); c.fill();
  }
}
const edge = (x0, x1, y, amp, f, step = 40) => { const o = []; for (let x = x0; x <= x1; x += step) o.push([x, y + (fbm(x * f + y) - .5) * amp]); return o; };
function band(c, x0, x1, y0, y1, col, a, amp = 40) {  // a soil layer with ragged ends
  const top = edge(x0, x1, y0, amp, .004), bot = edge(x0, x1, y1, amp, .004).reverse();
  top[0][0] += rnd(0, 60); bot[0][0] -= rnd(0, 60); wash(c, [...top, ...bot], col, a, 14);
  for (let i = 0; i < (y1 - y0) * (x1 - x0) / 21000; i++) {
    const x = rnd() < .16 ? x0 - rnd(20, 150) : rnd(x0 - 50, x1 - 350), y = rnd(y0 + 12, y1 - 8), L = rnd(200, 620);
    drawS(c, mk(qcurve(x, y, Math.min(x + L, x1 + rnd(-40, 150)), y + rnd(-10, 10), rnd(-12, 12), 14), rnd(16, 44), col, { a: rnd(.16, .36), rib: .45, nb: 6 }));
  }
}
function layer(fn, seed, scale = 1, w = 3840, h = 2160, ox = 0, oy = 0) {
  const s = cv(w * scale, h * scale), c = s.getContext('2d'); c.scale(scale, scale); c.translate(-ox, -oy); withSeed(seed, () => fn(c));
  return { s, w, h, ox, oy };
}
const put = (L, a = 1) => { if (a <= 0) return; g.globalAlpha = a; g.drawImage(L.s, L.ox, L.oy, L.w, L.h); g.globalAlpha = 1; };

// ---- the sheet --------------------------------------------------------------
function paintSky(c, sun, hill, a) {
  for (let i = 0; i < 26; i++) { const x = rnd(420, 2700), y = rnd(330, 900); drawS(c, mk(qcurve(x, y, x + rnd(400, 900), y + rnd(-20, 20), rnd(-30, 30), 14), rnd(50, 120), sun, { a: a * rnd(.35, .8), rib: .5, nb: 5 })); }
  for (const [y, amp, al] of [[880, 220, .3], [960, 150, .42]]) { const p = edge(330, 3500, y, amp, .0021); wash(c, [...p, [3520, GY + 12], [320, GY + 12]], hill, al, 8); }
}
function paintSoil(c) {
  band(c, 300, 3530, GY + 4, 1190, '#c79f63', .62, 24);
  band(c, 280, 3550, 1190, 1345, '#b07849', .6);
  band(c, 310, 3520, 1345, 1490, '#8f7f6d', .52);
  band(c, 290, 3540, 1490, WBOT, '#d3bd94', .5);
  for (let i = 0; i < 150; i++) {                     // stones in the rock layer
    const x = rnd(350, 3480), y = rnd(1370, 1475), r = rnd(9, 30), p = []; for (let k = 0; k < 9; k++) p.push([x + Math.cos(k / 9 * 6.28) * r * rnd(.9, 1.5), y + Math.sin(k / 9 * 6.28) * r * rnd(.55, .8)]);
    wash(c, p, pick(['#6f6256', '#a08d78', '#7d7468']), .55, 2);
  }
  for (let i = 0; i < 1300; i++) {                    // sand and gravel
    const y = rnd() < .45 ? rnd(GY + 14, 1330) : rnd(1500, WBOT - 8); c.fillStyle = rgba(pick(['#6b4a30', '#8c6a44', '#5d4c3c']), rnd(.2, .5));
    c.beginPath(); c.ellipse(rnd(320, 3510), y, rnd(1.5, 6), rnd(1.2, 4), 0, 0, 7); c.fill();
  }
  drawS(c, mk(edge(300, 3530, GY, 16, .006), 7, '#6b4a30', { prof: 'even', nb: 0, a: .75 }));
  for (let i = 0; i < 15; i++) {                      // palm roots
    const x = PALMX + rnd(-34, 34), a = Math.PI / 2 + rnd(-1.05, 1.05), L = rnd(130, 330);
    drawS(c, mk(polar(x, GY + 2, a, L, rnd(-50, 50), 14), rnd(5, 12), '#5b3d28', { prof: 'tip', nb: 0, a: .7 }));
  }
}
function paintWater(c) {
  wash(c, [[300, 1500], [3530, 1500], [3510, WBOT - 14], [320, WBOT - 14]], BLUE, .66, 12);
  for (let i = 0; i < 95; i++) { const x = rnd(270, 3050), y = rnd(1510, WBOT - 26); drawS(c, mk(qcurve(x, y, x + rnd(200, 480), y + rnd(-6, 6), rnd(-10, 10), 12), rnd(12, 38), pick([BLUE, BLUE_D, BLUE_L]), { a: rnd(.2, .45), rib: .5, nb: 5 })); }
}
function palm(cols, droop) {
  const S = [], T = qctrl(0, 0, 34, -330, -14, -610, 22);
  const tr = mk(T, 62, '#8a6242', { prof: 'even', nb: 8, a: .95 }); S.push(tr, edgeOf(tr, 1, 7, '#4b3324', .8), edgeOf(tr, -1, 3, '#4b3324', .6));
  for (let i = 1; i < 21; i++) { const [x, y] = T[i]; S.push(mk(qcurve(x - 31, y - 9, x + 31, y - 4, 9, 6), 5, '#55392a', { prof: 'leaf', nb: 0, a: .7 })); }
  const [tx, ty] = T[22], N = 17;
  for (let k = 0; k < N; k++) {
    const u = ((k * 7) % N) / (N - 1), an = lerp(-3.28, .14, u) + rnd(-.05, .05), L = rnd(300, 380);
    const ex = tx + Math.cos(an) * L, ey = ty + Math.sin(an) * L * .72 + L * droop * (.45 + Math.abs(Math.cos(an)) * .75);
    const P = qctrl(tx, ty, tx + Math.cos(an) * L * .55, ty + Math.sin(an) * L * .8 - 46, ex, ey, 24);
    S.push(mk(P, 7, cols[0], { prof: 'tip', nb: 0, a: .9 }));
    for (let i = 3; i < 24; i++) {
      const s = i / 24, d = Math.atan2(P[i + 1 > 24 ? 24 : i + 1][1] - P[i - 1][1], P[i + 1 > 24 ? 24 : i + 1][0] - P[i - 1][0]), l = 82 * Math.sin(Math.PI * (s * .8 + .16));
      for (const side of [-1, 1]) S.push(mk(polar(P[i][0], P[i][1], d + side * rnd(.6, .85), l, side * 7, 5), rnd(7, 11), pick(cols), { prof: 'leaf', nb: 0, a: rnd(.62, .9), rough: .3 }));
    }
  }
  for (let i = 0; i < 26; i++) S.push(mk(polar(tx + rnd(-46, 46), ty + rnd(8, 60), Math.PI / 2, rnd(12, 20), 0, 4), rnd(9, 13), pick(['#a5522d', '#c1702f', '#8d4426']), { prof: 'leaf', nb: 0, a: .85 }));
  return S;
}
function meadow() {                                   // what comes back once the drip stops, nearest the palm first
  const S = [];
  for (let i = 0; i < 150; i++) {
    const x = 380 + rnd(0, 3080), h = rnd(38, 105); if (Math.abs(x - PALMX) < 50) continue;
    const s = []; for (let k = 0; k < 7; k++) s.push(mk(polar(x + rnd(-14, 14), GY + 4, -Math.PI / 2 + rnd(-.6, .6), h * rnd(.6, 1), rnd(-12, 12), 7), rnd(5, 9), pick(['#6d8f4e', '#4e7440', '#8ea860', '#3e6240']), { prof: 'tip', nb: 0, a: .85 }));
    if (i % 4 === 0) s.push(...withFlower(x, h));
    S.push({ x, s });
  }
  return S.sort((a, b) => Math.abs(a.x - PALMX) - Math.abs(b.x - PALMX));
}
function withFlower(x, h) { const o = [], c = pick(['#d9772e', '#c75b4a', '#d8a13a']); for (let k = 0; k < 5; k++) o.push(mk(polar(x, GY - h, k * 1.257, 15, 0, 4), 10, c, { prof: 'leaf', nb: 0, a: .85 })); return o; }

function paintTap(c) {
  const steel = '#8b8276', dark = '#3f3730', brass = '#bd8a35', bd = '#6f4a1c', bl = '#e3c078';
  const tube = (P, w, col, d, l) => { const s = mk(P, w, col, { prof: 'even', nb: 9, a: .9, rib: .6, rough: .05 }); s.ws = s.ws.map(() => w * rnd(.95, 1.05));
    drawS(c, { ...s, col: PAPER, a: 1, rib: 1, br: null }); drawS(c, s);
    for (let k = 0; k < 3 + P.length / 6; k++) { const i = Math.floor(rnd(0, P.length - 2)), n = Math.min(P.length, i + 3 + Math.floor(rnd(0, 9))), o = w * rnd(-.3, .42); if (n - i > 2) drawS(c, mk(s.pts.slice(i, n).map((p, q) => [p[0] + s.nx[i + q] * o, p[1] + s.ny[i + q] * o]), w * rnd(.2, .42), rnd() < .6 ? d : col, { a: rnd(.18, .42), rib: .7, nb: 3 })); }
    drawS(c, mk(s.pts.map((p, i) => [p[0] + s.nx[i] * w * .32, p[1] + s.ny[i] * w * .32]), w * .32, d, { prof: 'even', nb: 3, a: .42 }));
    drawS(c, edgeOf(s, 1, w * .07, d, .6)); drawS(c, edgeOf(s, -1, w * .035, d, .38)); const hl = s.pts.map((p, i) => [p[0] - s.nx[i] * w * .2, p[1] - s.ny[i] * w * .2]); drawS(c, mk(hl, w * .13, l, { prof: 'even', nb: 0, a: .7 })); };
  tube(qcurve(PIPE, WBOT - 60, PIPE, 512, 0, 60), 42, steel, dark, '#c9c0b2');
  for (const y of [1048, 760]) tube(qcurve(PIPE - 31, y, PIPE + 31, y, 0, 5), 24, '#766c60', dark, '#b7ad9e');
  tube([...qctrl(PIPE, 530, PIPE, 486, PIPE - 44, 486, 8), ...qcurve(PIPE - 50, 486, 2222, 486, 0, 6)], 44, brass, bd, bl);
  tube(qctrl(2240, 486, 2150, 480, TAPX, 578, 16), 50, brass, bd, bl);
  tube(qcurve(TAPX - 32, 585, TAPX + 32, 585, 0, 5), 26, brass, bd, bl);
  tube(qcurve(2246, 470, 2246, 408, 0, 6), 46, brass, bd, bl);
  tube(qcurve(2214, 452, 2278, 452, 0, 5), 20, '#a87628', bd, bl);
  tube(qcurve(2246, 410, 2246, 372, 0, 5), 17, steel, dark, '#d8d0c2');
  drawS(c, mk(qcurve(TAPX - 24, 600, TAPX + 24, 600, 3, 6), 7, dark, { prof: 'even', nb: 0, a: .85 }));
}
function handle(t) {                                  // the T-bar turns a quarter: it narrows toward us, then opens the other way
  const k = eio(seg(t, 18.6, CLOSE)), w = Math.cos(k * Math.PI * .5 * .82) * 84;
  withSeed(77, () => {
    const s = mk(qcurve(2246 - w, 366, 2246 + w, 366, 0, 12), 26, '#b4452f', { prof: 'even', nb: 6, a: 1, rib: .95, rough: .08 }); drawS(g, s); drawS(g, edgeOf(s, 1, 3.4, '#5e2015', .8));
    for (const q of [-1, 1]) wash(g, Array.from({ length: 12 }, (_, i) => [2246 + q * w + Math.cos(i / 12 * 6.28) * 18, 366 + Math.sin(i / 12 * 6.28) * 18]), '#b4452f', 1.5, 1.2);
    wash(g, Array.from({ length: 12 }, (_, i) => [2246 + Math.cos(i / 12 * 6.28) * 14, 366 + Math.sin(i / 12 * 6.28) * 14]), '#7a2a1c', 1.6, 1);
  });
}
function drop(x, y, r, st = 1) {                      // teardrop: st stretches the neck
  if (r < 1) return;
  const P = (k = 1) => { g.beginPath(); g.moveTo(x, y - r * (1.1 + st)); g.bezierCurveTo(x + r * .25 * k, y - r * .9, x + r * k, y - r * .5, x + r * k, y + r * .1); g.arc(x, y + r * .1, r * k, 0, Math.PI); g.bezierCurveTo(x - r * k, y - r * .5, x - r * .25 * k, y - r * .9, x, y - r * (1.1 + st)); g.closePath(); };
  P(); g.fillStyle = rgba(BLUE_L, .8); g.fill(); P(.93); g.fillStyle = rgba(BLUE, .55); g.fill();
  g.lineWidth = r * .13; g.strokeStyle = rgba(BLUE_D, .75); P(); g.stroke();
  g.beginPath(); g.ellipse(x + r * .28, y + r * .35, r * .5, r * .42, -.5, 0, 7); g.fillStyle = rgba(BLUE_D, .3); g.fill();
  g.beginPath(); g.ellipse(x - r * .38, y - r * .12, r * .16, r * .32, .35, 0, 7); g.fillStyle = rgba(PAPER, .92); g.fill();
}
function drips(t) {
  for (const T of DROPS) {
    if (t >= T - .88 && t < T) { const p = seg(t, T - .88, T), r = 17 * eo(p); drop(TAPX, LIP + r * lerp(.7, 1.5, ei(p)), r, .1 + .5 * ei(p)); }
    const f = (t - T) / FALL; if (f >= 0 && f < 1) drop(TAPX, LIP + 26 + (GY - LIP - 34) * f * f, 16, .7);
    const q = (t - T - FALL) / .5;
    if (q >= 0 && q < 1) {
      g.lineWidth = 4 * (1 - q); g.strokeStyle = rgba(BLUE_D, .7 * (1 - q)); g.beginPath(); g.ellipse(TAPX, GY + 2, 20 + 95 * eo(q), 5 + 15 * eo(q), 0, 0, 7); g.stroke();
      for (const k of [-1, -.4, .5, 1]) drop(TAPX + k * 62 * q, GY - 8 - 120 * (q - q * q) * (1.2 - Math.abs(k) * .4), 5 * (1 - q * .6), .2);
    }
  }
  if (t > 18.12) { const p = eo(seg(t, 18.12, 19.3)), r = 17 * p, w = Math.sin(t * 9) * Math.exp(-(t - CLOSE) * 1.6) * (t > CLOSE ? 1.6 : 0); drop(TAPX + w, LIP + r * 1.05, r, .2); }   // the one that stays
}
function puddle(t) {
  const k = eo(seg(t, 1.4, 12)); if (k <= 0) return; const w = 70 + 260 * k, a = 1 - .35 * seg(t, 22, 27);
  withSeed(11, () => { for (const [s, col, al] of [[1.12, '#6b4a30', .4], [1, BLUE, .8], [.72, BLUE_L, .5]]) wash(g, Array.from({ length: 22 }, (_, i) => [TAPX + Math.cos(i / 22 * 6.283) * w * s, GY + 8 + Math.sin(i / 22 * 6.283) * (11 + 12 * k) * s]), col, al * a, 3); });
}
const level = t => { let s = 0; for (const T of DROPS) s += eo((t - T - .2) / .7); return lerp(WATER0, WATER1, s / DROPS.length); };
function water(t) {
  const y = level(t), top = edge(280, 3560, y, 12, .01, 30).map(([x, v]) => [x, v + Math.sin(x * .012 + t * 1.6) * 3]);
  g.save(); g.beginPath(); top.forEach(([x, v], i) => i ? g.lineTo(x, v) : g.moveTo(x, v)); g.lineTo(3600, WBOT + 30); g.lineTo(240, WBOT + 30); g.closePath(); g.clip(); put(A.water); g.restore();
  g.lineWidth = 6; g.strokeStyle = rgba(BLUE_D, .6); g.beginPath(); top.forEach(([x, v], i) => (x < 310 || x > 3520) ? 0 : (i < 2 ? g.moveTo(x, v) : g.lineTo(x, v))); g.stroke();
  if (t > 6) { g.setLineDash([26, 20]); g.lineWidth = 4; g.strokeStyle = rgba('#f7f0e2', .85); g.beginPath(); g.moveTo(330, WATER0); g.lineTo(3500, WATER0); g.stroke(); g.setLineDash([]); }  // where it used to be
}

// ---- lettering --------------------------------------------------------------
function text(s, x, y, size, o = {}) {                // o.p: written from right to left
  const p = o.p ?? 1, a = o.a ?? 1; if (p <= 0 || a <= 0) return;
  g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${o.w || 400} ${size}px ${o.f || 'Amiri'}`;
  const w = g.measureText(s).width;
  if (p < 1) { g.beginPath(); const R = x + w / 2 + size * .5; g.rect(R - (w + size) * p, y - size * 1.6, (w + size) * p, size * 2.6); g.clip(); }
  g.globalAlpha = a; g.lineJoin = 'round'; g.lineWidth = size * .3; g.strokeStyle = rgba(PAPER, .62); g.strokeText(s, x, y);
  g.fillStyle = rgba(o.c || INK, o.op ?? .9); g.fillText(s, x, y); g.restore(); return w;
}
function leader(P, p) { if (p <= 0) return; withSeed(5, () => drawS(g, mk(P, 3.4, INK2, { prof: 'even', nb: 0, a: .75 }), p)); }
function notes(t) {
  const o1 = 1 - ss(seg(t, 11.8, 12.6));
  text('قطرة كل ثانية', 1810, 560, 60, { f: 'Ruqaa', p: eio(seg(t, 5.4, 6.5)), a: o1 }); if (o1 > 0) { g.globalAlpha = o1; leader(qcurve(1965, 590, 2108, 655, -18, 14), eio(seg(t, 6.3, 6.9))); g.globalAlpha = 1; }
  text('أكثر من 11 ألف لتر', 1815, 745, 74, { f: 'Ruqaa', w: 700, c: BLUE_D, p: eio(seg(t, 7.3, 8.3)), a: o1, op: 1 });
  text('في السنة', 1815, 845, 60, { f: 'Ruqaa', p: eio(seg(t, 8.1, 8.7)), a: o1 });
  const o2 = 1 - ss(seg(t, 16.8, 17.4));
  text('مياه جوفية', 1650, 1755, 84, { f: 'Ruqaa', w: 700, c: '#1d4660', p: eio(seg(t, 13.2, 14.1)), a: o2, op: 1 });
}
function subs(t) {
  for (const [a, b, L] of SUBS) { if (t < a || t > b) continue; const al = Math.min(ss(seg(t, a, a + .25)), 1 - ss(seg(t, b - .25, b))); L.forEach((s, i) => text(s, a < 4 ? 730 : 960, 1012 - (L.length - 1 - i) * 72, 50, { a: al, op: .92 })); }
}

// ---- frame ------------------------------------------------------------------
let A = {}, R = 0;
const REV = t => eio(seg(t, 21.8, 25.6));
function plant(L, sp, x, y, p, sway, t) {
  if (p <= 0) return; const k = sway * (Math.sin(1.15 * t) + .4 * Math.sin(2.7 * t));
  g.save(); g.translate(x, y); g.transform(1, 0, -k, 1, 0, 0); if (p >= 1) g.drawImage(sp.cv, sp.x0, sp.y0); else drawList(g, L, p); g.restore();
}
window.render = t => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(A.paper, 0, 0, 1920, 1080);
  const z = cz(t), wg = REV(t);
  g.setTransform(z, 0, 0, z, 960 - cx(t) * z, 540 - cy(t) * z);
  put(A.skyDry, 1 - .75 * wg);
  if (wg > 0) {                                       // wet-in-wet: the green bleeds outward from the palm with a soft edge
    const m = A.mix, c = m.getContext('2d'), r = wg * 3300; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 1920, 1080);
    c.setTransform(...['a', 'b', 'c', 'd', 'e', 'f'].map(k => g.getTransform()[k])); c.drawImage(A.skyWet.s, 0, 0);
    const G = c.createRadialGradient(PALMX, 800, 0, PALMX, 800, r); G.addColorStop(0, '#000'); G.addColorStop(.72, '#000'); G.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = G; c.fillRect(-2000, -2000, 8000, 8000);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, 0, 0); g.restore();
  }
  put(A.soil); water(t); 
  const dryA = 1 - ss(seg(t, 22.6, 24.6)); g.globalAlpha = dryA; if (dryA > 0) plant(A.pd, A.pds, PALMX, GY + 6, 1, .005, t); g.globalAlpha = 1;
  plant(A.pw, A.pws, PALMX, GY + 6, seg(t, 21.8, 24.6), .006, t);
  A.mead.forEach((m, i) => { const p = clamp((wg * 1.25 * A.mead.length - i) / 14); if (p > 0) drawList(g, m.s, p); });
  puddle(t); put(A.tap); handle(t); drips(t); notes(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  text('احفظ القطرة', 1050, 140, 108, { w: 700, c: '#24506b', p: eio(seg(t, 25.2, 26.5)), op: 1 });
  subs(t);
};
window.TEXTS = t => { const o = [], add = (id, text, a, b) => { if (t >= a && t < b) o.push({ id, text, x0: 300, y0: 100, x1: 1600, y1: 900 }); };
  add('n1', 'قطرة كل ثانية', 6.5, 11.8); add('n2', 'أكثر من 11 ألف لتر في السنة', 8.7, 11.8); add('n3', 'مياه جوفية', 14.1, 16.8); add('ti', 'احفظ القطرة', 26.5, 30); return o; };

(async () => {
  await Promise.all(['400 50px Amiri', '700 50px Amiri', '400 50px Ruqaa', '700 50px Ruqaa'].map(f => document.fonts.load(f, 'قطرة 11')));
  A.paper = new Image(); A.paper.src = 'paper.jpg'; await A.paper.decode();
  A.skyDry = layer(c => paintSky(c, '#ecd3a0', '#d8b98a', .3), 21); A.skyWet = layer(c => paintSky(c, '#a9c9d2', '#93ab7c', .42), 22);
  A.mix = cv(1920, 1080); A.soil = layer(paintSoil, 23); A.water = layer(paintWater, 24);
  A.tap = layer(paintTap, 25, 2, 400, 1620, 2040, 260);
  A.pd = withSeed(31, () => palm(['#b39a5c', '#c2a869', '#98794a', '#a88b52'], .62)); A.pds = sprite(A.pd);
  A.pw = withSeed(31, () => palm(['#4e7440', '#6d8f4e', '#38603d', '#83a257'], .4)); A.pws = sprite(A.pw);
  A.mead = withSeed(33, meadow);
  window.READY = true;
})();

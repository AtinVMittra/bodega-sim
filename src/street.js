import * as THREE from 'three';
import { Kit, rng, xf, boxGeo, planeGeo, merge, lathe, tube, smooth, lerp, clamp, Batch } from './util.js';
import { mat, glow, canvasTex, pbr, fbm } from './materials.js';
import { print, lit, paper } from './signs.js';
import { fit, font } from './products.js';

const T = Math.PI / 2, R = rng(2024);

/* ---------- windows, seen from outside ---------- */
let rooms;
function roomMats(w) {
  return (rooms ??= [...Array(7)].map((_, i) => {
    const r = rng(i * 31 + 5), t = canvasTex(128, 224, (c, W, H) => {
      const warm = [[255, 205, 130], [255, 225, 170], [200, 220, 255], [255, 180, 95]][i % 4], on = i < 4, k = on ? 1 : 0.12;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${warm.map((v) => v * k * 0.95)})`); g.addColorStop(1, `rgb(${warm.map((v) => v * k * 0.45)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = `rgba(30,20,12,${on ? 0.75 : 0.5})`; c.fillRect(W * r.range(0.1, 0.5), H * 0.68, W * 0.4, H * 0.32); c.fillRect(W * r.range(0, 0.6), H * 0.3, W * 0.2, H * 0.16);
      if (i % 3 === 0) { c.fillStyle = `rgba(${on ? '235,215,180' : '60,58,54'},.95)`; c.fillRect(0, 0, W, H * r.range(0.25, 0.55)); }
      if (i % 3 === 1) for (const s of [0, 1]) for (let q = 0; q < 6; q++) { c.fillStyle = `rgba(${on ? [210, 170, 130].map((v) => v * (0.7 + (q % 2) * 0.3)) : [40, 40, 44].map((v) => v * (0.8 + (q % 2) * 0.4))},.95)`; c.fillRect(s ? W - (q + 1) * 6 : q * 6, 0, 6, H); }
      if (i % 3 === 2) for (let q = 0; q < 24; q++) { c.fillStyle = on ? 'rgba(240,225,195,.85)' : 'rgba(70,70,72,.8)'; c.fillRect(0, q * 9, W, 6); }
    });
    const m = mat('out', { map: t, color: 0x777777, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }); m.userData.noShadow = true;
    w.night.push((n) => (m.emissiveIntensity = i < 4 ? n * 0.85 : 0.02)); return m;
  }));
}

/* ---------- a building: extruded facade with real window reveals ---------- */
function building(w, k, { W, D, floors, wall, trim = 'limestone', shop = null, cols, back = false, escape = false, ground = 3.7, seed = 1, collide = true, cornice = true, shell = true }) {
  const M = w.M, r = rng(seed), FH = 3.15, H = ground + floors * FH + 0.9, ms = roomMats(w), trimM = M[trim]; cols ??= Math.max(2, Math.round(W / 2.1));
  if (collide) k.collide(W, D, 0, -D / 2);
  const s = new THREE.Shape([[-W / 2, ground - 0.3], [W / 2, ground - 0.3], [W / 2, H], [-W / 2, H]].map((p) => new THREE.Vector2(...p))), ww = 0.95, wh = 1.75;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + (c + 0.5) * W / cols, y = ground + 0.65 + f * FH;
    s.holes.push(new THREE.Path([[x - ww / 2, y], [x - ww / 2, y + wh], [x + ww / 2, y + wh], [x + ww / 2, y]].map((p) => new THREE.Vector2(...p))));
    const q = k.at(x, y, -0.16);
    q.plane(ms[r() < 0.45 ? Math.floor(r() * 4) : 4 + Math.floor(r() * 3)], ww, wh, 0, wh / 2, -0.12).plane(M.outGlass, ww, wh, 0, wh / 2, 0.01);
    q.box(M.oWhite, ww, 0.05, 0.06, 0, 0.025, 0).box(M.oWhite, ww, 0.05, 0.06, 0, wh - 0.025, 0).box(M.oWhite, ww, 0.045, 0.05, 0, wh / 2, 0).box(M.oWhite, 0.05, wh, 0.06, -ww / 2 + 0.025, wh / 2, 0).box(M.oWhite, 0.05, wh, 0.06, ww / 2 - 0.025, wh / 2, 0);
    q.box(trimM, ww + 0.24, 0.1, 0.3, 0, -0.05, 0.12).box(trimM, ww + 0.3, 0.24, 0.24, 0, wh + 0.12, 0.09);
    if (r() < 0.24) { q.box(M.oWhite, 0.62, 0.4, 0.5, 0, 0.23, 0.2); for (let i = 0; i < 7; i++) q.box(M.iron, 0.54, 0.012, 0.004, 0, 0.09 + i * 0.045, 0.452); }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }); k.add(g, M[wall], 0, 0, -0.24);
  if (shell) k.box(M[wall], 0.2, H, D - 0.24, -W / 2 + 0.1, H / 2, -D / 2 - 0.12).box(M[wall], 0.2, H, D - 0.24, W / 2 - 0.1, H / 2, -D / 2 - 0.12).box(M[wall], W, H, 0.2, 0, H / 2, -D + 0.1).box(M.iron, W - 0.3, 0.1, D - 0.3, 0, H - 0.8, -D / 2);
  if (cornice) { k.box(M.cornice, W + 0.1, 0.5, 0.25, 0, H - 0.1, 0.1).box(M.cornice, W + 0.3, 0.12, 0.6, 0, H + 0.2, 0.22); for (let i = 0; i < W / 0.55; i++) k.box(M.cornice, 0.13, 0.32, 0.34, -W / 2 + 0.28 + i * 0.55, H - 0.02, 0.2); }
  else k.box(trimM, W + 0.1, 0.16, 0.36, 0, H + 0.04, -0.1);
  if (escape) fireEscape(w, k.at(escape === true ? 0 : escape, ground, 0), floors, FH);
  if (shop) shopUnit(w, k, W, ground, shop, wall);
  return H;
}
function fireEscape(w, k, floors, FH) {
  const I = w.M.iron, W = 3.3, D = 0.95;
  for (let f = 0; f < floors; f++) {
    const q = k.at(0, 0.45 + f * FH, 0);
    q.box(I, W, 0.05, 0.03, 0, 0, D).box(I, W, 0.05, 0.03, 0, 0, 0.05); for (let i = 0; i < 13; i++) q.box(I, W, 0.012, 0.03, 0, 0.01, 0.07 + i * 0.07);
    for (const s of [-1, 1]) { q.box(I, 0.03, 0.05, D, s * W / 2, 0, D / 2).box(I, 0.03, 0.03, D, s * W / 2, 0.95, D / 2).box(I, 0.03, 0.03, 1.25, s * W / 2 * 0.9, -0.4, D / 2, -0.72); for (let i = 0; i < 6; i++) q.box(I, 0.014, 0.95, 0.014, s * W / 2, 0.48, 0.1 + i * 0.165); }
    q.box(I, W, 0.03, 0.03, 0, 0.95, D).box(I, W, 0.02, 0.02, 0, 0.5, D); for (let i = 0; i <= 22; i++) q.box(I, 0.014, 0.95, 0.014, -W / 2 + i * W / 22, 0.48, D);
    if (f < floors - 1) { const dir = f % 2 ? -1 : 1, L = Math.hypot(1.9, FH), a = Math.atan2(1.9, FH); for (const z of [0.3, 0.72]) q.box(I, 0.05, L, 0.02, 0, FH / 2, z, 0, 0, -dir * a); for (let i = 1; i < 13; i++) q.box(I, 0.14, 0.012, 0.42, dir * (-0.95 + i * 1.9 / 13), i * FH / 13, 0.51); }
  }
  k.box(I, 0.03, 2.2, 0.03, 1, -0.7, D - 0.1).box(I, 0.03, 2.2, 0.03, 1.4, -0.7, D - 0.1); for (let i = 0; i < 8; i++) k.box(I, 0.4, 0.02, 0.02, 1.2, -1.7 + i * 0.28, D - 0.1);
}
const graffiti = (seed) => print('tag' + seed, 1024, 640, (c, W, H) => {
  c.fillStyle = '#8b8f92'; c.fillRect(0, 0, W, H); const r = rng(seed); for (let y = 0; y < H; y += 20) { const g = c.createLinearGradient(0, y, 0, y + 20); g.addColorStop(0, '#fff3'); g.addColorStop(0.5, '#0000'); g.addColorStop(1, '#0006'); c.fillStyle = g; c.fillRect(0, y, W, 20); }
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(90,50,20,${r() * 0.18})`; c.fillRect(r() * W, r() * H, 4 + r() * 20, r() * 200); }
  const words = ['STOOPZ', 'REMO', 'K9', 'BQE', 'NOVA', 'JUNE', 'ZEKE', 'OZONE']; c.save(); c.translate(W * 0.5, H * 0.55); c.rotate(-0.06); const hue = r() * 360; c.shadowColor = '#000'; c.shadowBlur = 6; fit(c, r.pick(words), 0, 0, W * 0.82, 330, 'b', `hsl(${hue},75%,52%)`, '#0b0b0b', 0.06); c.shadowBlur = 0; c.restore();
  for (let i = 0; i < 4; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r.range(-0.4, 0.3)); fit(c, r.pick(words).toLowerCase(), 0, 0, 260, 90, 'm', r.pick(['#111', '#fff', '#c2101a', '#2348c0'])); c.restore(); }
}, { zone: 'out', roughness: 0.5, metalness: 0.25 });
function shopUnit(w, k, W, G, s, wall) {
  const M = w.M, P = 0.35;
  k.box(M[wall], P, G, 0.3, -W / 2 + P / 2, G / 2, -0.15).box(M[wall], P, G, 0.3, W / 2 - P / 2, G / 2, -0.15);
  if (s.stoop) { // residential entrance
    k.box(M[wall], W, G, 0.24, 0, G / 2, -0.12); const q = k.at(s.stoop, 0, 0);
    for (let i = 0; i < 6; i++) q.box(M.brownstone, 1.7, 0.18 * (6 - i), 0.3, 0, 0.09 * (6 - i), 0.18 + i * 0.3); q.collide(1.7, 1.9, 0, 0.95);
    for (const x of [-0.82, 0.82]) { q.box(M.iron, 0.04, 0.04, 2.15, x, 1.45, 1, 0.54); for (let i = 0; i < 7; i++) q.box(M.iron, 0.02, 0.9, 0.02, x, 1.45 - i * 0.18 + 0.15, 0.2 + i * 0.3); }
    q.box(M.limestone, 1.6, 0.25, 0.2, 0, 3.4, 0.08).box(M.limestone, 0.2, 2.3, 0.2, -0.7, 2.2, 0.08).box(M.limestone, 0.2, 2.3, 0.2, 0.7, 2.2, 0.08).box(M.oGreen, 1.2, 2.2, 0.08, 0, 2.16, 0.02).plane(roomMats(w)[1], 0.7, 1.1, 0, 2.5, 0.065).plane(M.outGlass, 0.7, 1.1, 0, 2.5, 0.07);
    for (const x of [-1, 1]) if (Math.abs(s.stoop + x * 2.1) < W / 2 - 0.7) { q.plane(roomMats(w)[3], 1, 1.5, x * 2.1, 2.1, 0.01).plane(M.outGlass, 1, 1.5, x * 2.1, 2.1, 0.016).box(M.limestone, 1.3, 0.1, 0.2, x * 2.1, 1.3, 0.08).box(M.limestone, 1.3, 0.2, 0.15, x * 2.1, 2.95, 0.06); for (let i = 0; i < 7; i++) q.box(M.iron, 0.018, 1.5, 0.018, x * 2.1 - 0.45 + i * 0.15, 2.1, 0.1); }
    return;
  }
  const L = W - P * 2;
  k.box(M.iron, L, 0.5, 0.2, 0, G - 0.25, -0.1);
  const sg = lit('shop' + s.name, s.name, s.bg, s.fg, { w: 1024, h: 150, k: 1, f: s.f || 'k', zone: 'out' }); if (!sg.userData.nite) { sg.userData.nite = 1; w.night.push((n) => (sg.emissiveIntensity = s.gate ? n * 0.06 : n * 0.95)); }
  k.box(M.iron, L, 0.78, 0.22, 0, G - 0.52, 0.1).plane(sg, L - 0.06, 0.72, 0, G - 0.52, 0.212);
  if (s.gate) { k.plane(graffiti(s.gate), L, G - 0.9, 0, (G - 0.9) / 2, -0.06); return; }
  const im = print('int' + s.name, 1024, 512, (c, a, b) => { // a shop interior in soft focus: painted small, then scaled up
    const q = document.createElement('canvas'); q.width = 320; q.height = 160; const x = q.getContext('2d'), r = rng(s.name.length * 7), hi = s.in?.[0] || '#fff0cf', lo = s.in?.[1] || '#8a6a44';
    const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, hi); g.addColorStop(0.6, lo); g.addColorStop(1, '#2a221c'); x.fillStyle = g; x.fillRect(0, 0, 320, 160);
    x.fillStyle = '#00000038'; x.beginPath(); x.moveTo(0, 160); x.lineTo(70, 112); x.lineTo(250, 112); x.lineTo(320, 160); x.fill(); x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) x.fillRect(60 + i * 56 - (j ? 0 : (1.5 - i) * -14), 8 + j * 12, 32 - j * 8, 4 - j);
    for (const [u, w2, y, h2] of [[6, 62, 40, 108], [84, 70, 52, 66], [166, 70, 52, 66], [254, 60, 40, 108]]) { x.fillStyle = '#3a3028'; x.fillRect(u, y, w2, h2); const n = 5, sh = h2 / n; for (let j = 0; j < n; j++) { x.fillStyle = '#d8ccb4'; x.fillRect(u, y + (j + 1) * sh - 2, w2, 1.5); for (let k2 = u + 2; k2 < u + w2 - 3;) { const ww = 2 + r() * 4, hh = sh * r.range(0.4, 0.78); x.fillStyle = `hsl(${r.pick([8, 28, 45, 130, 205, 220, 350])},${r.range(18, 52)}%,${r.range(32, 68)}%)`; x.fillRect(k2, y + (j + 1) * sh - 2 - hh, ww, hh); k2 += ww + 0.6; } } }
    if (s.kind === 'wash') { x.fillStyle = '#c9d6dd'; x.fillRect(0, 34, 320, 92); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const u = 2 + i * 36, y = 38 + j * 44; x.fillStyle = '#eef2f4'; x.fillRect(u, y, 33, 41); x.fillStyle = '#8b98a0'; x.fillRect(u + 3, y + 3, 27, 5); x.beginPath(); x.arc(u + 16.5, y + 24, 13, 0, 7); x.fill(); x.fillStyle = '#1c2a34'; x.beginPath(); x.arc(u + 16.5, y + 24, 10, 0, 7); x.fill(); x.fillStyle = `hsla(${r() * 360},35%,55%,.7)`; x.beginPath(); x.arc(u + 16.5, y + 27, 7, 0, 3.3); x.fill(); } }
    if (s.kind === 'food') { x.fillStyle = lo; x.fillRect(0, 30, 320, 90); for (let i = 0; i < 4; i++) { x.fillStyle = '#20140f'; x.fillRect(20 + i * 72, 34, 64, 32); x.fillStyle = '#ffd98a'; for (let j = 0; j < 5; j++) x.fillRect(25 + i * 72, 39 + j * 5, 28 + r() * 22, 1.6); } x.fillStyle = '#5a1512'; x.fillRect(0, 98, 320, 40); x.fillStyle = '#ffe2a8'; x.fillRect(10, 86, 200, 13); for (let i = 0; i < 12; i++) { x.fillStyle = r.pick(['#d8902a', '#c2401a', '#e8c05a']); x.beginPath(); x.ellipse(20 + i * 16, 94, 7, 3, 0, 0, 7); x.fill(); } }
    c.imageSmoothingQuality = 'high'; c.drawImage(q, 0, 0, a, b); c.fillStyle = '#0002'; c.fillRect(0, 0, a, 8);
  }, { zone: 'out', k: 0.9 });
  if (!im.userData.nite) { im.userData.nite = 1; w.night.push((n) => (im.emissiveIntensity = 0.25 + n * 0.75)); }
  k.plane(im, L, G - 1.4, 0, 0.5 + (G - 1.4) / 2, -0.5).plane(M.outGlass, L, G - 1.4, 0, 0.5 + (G - 1.4) / 2, -0.06).box(M.brickPaint, L, 0.5, 0.2, 0, 0.25, -0.1);
  for (let i = 0; i <= 3; i++) k.box(M.iron, 0.06, G - 1.4, 0.1, -L / 2 + 0.03 + i * (L - 0.06) / 3, 0.5 + (G - 1.4) / 2, -0.06);
  k.box(M.iron, 1, 2.2, 0.06, L / 2 - 0.62, 1.1, -0.03).plane(im, 0.8, 1.9, L / 2 - 0.62, 1.12, 0.004).plane(M.outGlass, 0.8, 1.9, L / 2 - 0.62, 1.12, 0.008);
}

/* ---------- cars, lofted from section curves ---------- */
function loft(L, n, m, sec) {
  const P = [], U = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, { hw, y0, y1, e = 4, taper = 0 } = sec(t), c = (y0 + y1) / 2, h = (y1 - y0) / 2; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), X = Math.sign(ca) * Math.abs(ca) ** (2 / e) * hw, Y = Math.sign(sa) * Math.abs(sa) ** (2 / e); P.push(X * (1 - taper * (Y + 1) / 2), c + Y * h, (t - 0.5) * L); U.push(t, j / m); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const curve = (pts) => (t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i], s = (t - a) / (b - a); return lerp(va, vb, s * s * (3 - 2 * s) * 0.6 + s * 0.4); } return pts.at(-1)[1]; };
let CG;
export function car(w, { color, taxi, suv }) {
  const M = w.M, b = new Batch(), k = new Kit({ batch: b, M, scene: null }, new THREE.Matrix4()), h = suv ? 0.2 : 0, key = suv ? 's' : 'c'; CG ??= {};
  const G = (CG[key] ??= (() => {
    const top = curve([[0, 0.62], [0.03, 0.78 + h * 0.6], [0.1, 0.92 + h * 0.7], [0.3, 0.98 + h], [0.72, 0.96 + h], [0.93, 0.84 + h], [0.98, 0.7 + h * 0.5], [1, 0.55]]), hw = curve([[0, 0.66], [0.04, 0.83], [0.15, 0.905], [0.5, 0.925], [0.85, 0.9], [0.96, 0.8], [1, 0.62]]), bot = curve([[0, 0.42], [0.05, 0.28], [0.15, 0.22], [0.85, 0.22], [0.95, 0.27], [1, 0.4]]);
    const A = suv ? [0.02, 0.7] : [0.1, 0.72], rt = 1.46 + h * 1.5, roof = curve([[0, 1 + h], [suv ? 0.1 : 0.24, rt - 0.05], [0.4, rt], [0.62, rt - 0.03], [1, 0.97 + h]]);
    const place = (g) => g.translate(0, 0, ((A[0] + A[1]) / 2 - 0.5) * 4.65), len = (A[1] - A[0]) * 4.65;
    return { body: loft(4.65, 48, 40, (t) => ({ hw: hw(t), y0: bot(t), y1: top(t), e: 4.6 })), glass: place(loft(len, 32, 32, (t) => ({ hw: 0.81 * smooth(-0.35, 0.12, t) * smooth(1.35, 0.85, t), y0: 0.8, y1: Math.max(roof(t), 0.96), e: 6, taper: 0.17 }))), roof: place(loft(len * 0.56, 20, 32, (t) => ({ hw: 0.665 * (0.86 + 0.14 * Math.sin(t * Math.PI)), y0: rt - 0.12, y1: rt + 0.012 - (t - 0.42) ** 2 * 0.16, e: 5 }))).translate(0, 0, suv ? -0.16 : -0.05), rt, len };
  })());
  const paint = w.cached('paint' + color, () => mat('out', { color, metalness: taxi ? 0 : 0.45, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.04 }));
  k.add(G.body, paint).add(G.glass, M.darkGlass).add(G.roof, paint);
  for (const s of [-1, 1]) { // pillars, wheels, mirrors, handles, sill
    k.box(M.rubber, 0.03, G.rt - 1.06 - h, 0.06, s * 0.728, (G.rt + 0.94 + h) / 2, -0.12, 0, 0, s * 0.27);
    for (const z of [-1.42, 1.4]) { k.cyl(M.rubber, 0.385, 0.2, s * 0.835, 0.335, z, 0, 0, T, 0.385, 32).add(new THREE.TorusGeometry(0.235, 0.09, 12, 32), M.rubber, s * 0.86, 0.325, z, 0, T).cyl(M.oSteel, 0.2, 0.05, s * 0.9, 0.325, z, 0, 0, T, 0.2, 28); for (let i = 0; i < 5; i++) k.box(M.iron, 0.012, 0.13, 0.05, s * 0.928, 0.325 + Math.cos(i * 1.2566) * 0.11, z + Math.sin(i * 1.2566) * 0.11, i * 1.2566); }
    k.add(new THREE.SphereGeometry(0.1, 14, 10), paint, s * 0.96, 1.03 + h, 0.72, 0, 0, 0, [1, 0.7, 0.6]);
    for (const z of [-0.75, 0.25]) k.box(M.oSteel, 0.02, 0.025, 0.15, s * 0.925, 0.82 + h * 0.6, z);
    for (const z of [-0.95, 0.0, 0.95]) k.box(M.rubber, 0.006, 0.55, 0.008, s * 0.918, 0.6, z);
    const e = new THREE.SphereGeometry(1, 20, 14);
    k.add(e, M.oSteel, s * 0.6, 0.665 + h * 0.6, 2.175, 0, s * 0.42, 0, [0.2, 0.082, 0.1]).add(e, w.headM, s * 0.59, 0.665 + h * 0.6, 2.2, 0, s * 0.42, 0, [0.13, 0.05, 0.085]).add(e, w.tailM, s * 0.67, 0.72 + h * 0.6, -2.15, 0, -s * 0.5, 0, [0.17, 0.075, 0.09]);
  }
  k.box(M.iron, 0.9, 0.17, 0.06, 0, 0.6, 2.285).box(M.rubber, 1.3, 0.12, 0.08, 0, 0.4, 2.26).box(M.rubber, 1.3, 0.14, 0.08, 0, 0.42, -2.27);
  for (const s of [1, -1]) k.plane(print('plate', 200, 100, (c, W, H) => { c.fillStyle = '#f2efe2'; c.fillRect(0, 0, W, H); fit(c, 'NEW YORK', W / 2, 18, 150, 20, 'k', '#1a3a80'); fit(c, 'BDG 1124', W / 2, 60, 180, 52, 'a', '#1a3a80'); }, { zone: 'out' }), 0.32, 0.16, 0, s > 0 ? 0.42 : 0.62, s * 2.332, 0, s > 0 ? 0 : Math.PI);
  if (taxi) { k.box(M.iron, 0.6, 0.03, 0.2, 0, G.rt + 0.02, -0.1); const m = lit('taxi', 'TAXI', ['#fff6d8', '#ffe9a8'], '#111', { w: 256, h: 80, k: 1.4, f: 'k', zone: 'out' }); k.box(M.oWhite, 0.55, 0.15, 0.12, 0, G.rt + 0.1, -0.1).plane(m, 0.53, 0.14, 0, G.rt + 0.1, -0.038).plane(m, 0.53, 0.14, 0, G.rt + 0.1, -0.162, 0, Math.PI); const d = print('nyc', 256, 128, (c, W, H) => { c.fillStyle = '#f0a90a'; c.fillRect(0, 0, W, H); fit(c, 'BK TAXI', W / 2, H / 2, W * 0.9, 90, 'k', '#111'); }, { zone: 'out' }); for (const s of [-1, 1]) k.plane(d, 0.6, 0.26, s * 0.932, 0.62, -0.42, 0, s * T); }
  const g = new THREE.Group(); b.build(g);
  const sh = new THREE.Mesh(planeGeo(2.5, 5.3), (w.blob ??= new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.8, depthWrite: false, map: canvasTex(64, 128, (c, W, H) => { c.filter = 'blur(7px)'; c.fillStyle = '#fff'; c.fillRect(12, 14, W - 24, H - 28); }) }))); sh.material.alphaMap = sh.material.map; sh.rotation.x = -T; sh.position.y = 0.012; g.add(sh); return g;
}

/* ---------- street furniture ---------- */
function tree(w, k, seed, H = 7.5) {
  const M = w.M, r = rng(seed), tips = []; k.collide(0.35, 0.35);
  const grow = (p, d, L, rad, lv) => {
    const e = p.clone().addScaledVector(d, L), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), g = new THREE.CylinderGeometry(rad * 0.7, rad, L, lv ? 6 : 12); g.applyMatrix4(new THREE.Matrix4().compose(p.clone().lerp(e, 0.5), q, new THREE.Vector3(1, 1, 1))); k.add(g, M.bark);
    if (lv >= 4) { tips.push(e); return; } if (lv >= 2) tips.push(e);
    const n = lv === 0 ? 4 : 3; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 1.5, s = r.range(0.45, 0.85), v = new THREE.Vector3(Math.cos(a) * s, 1, Math.sin(a) * s).normalize().lerp(d, 0.35).normalize(); grow(e, v, L * r.range(0.6, 0.78), rad * 0.62, lv + 1); }
  };
  grow(new THREE.Vector3(), new THREE.Vector3(0.03, 1, 0).normalize(), H * 0.34, 0.13, 0);
  const lg = w.cached('leafcard', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.05, 0.05, 0.012, 0.035, 0.12, 0, 0, 0.17, -0.02, -0.035, 0.12, 0, -0.05, 0.05, 0.012], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.setIndex([0, 1, 5, 1, 2, 5, 5, 2, 4, 2, 3, 4]); g.computeVertexNormals(); return g; });
  const n = 34, im = new THREE.InstancedMesh(lg, w.cached('leafmat', () => mat('out', { color: 0xffffff, roughness: 0.55, side: 2 })), tips.length * n), c = new THREE.Color(); let i = 0;
  for (const t of tips) for (let j = 0; j < n; j++, i++) { im.setMatrixAt(i, k.m.clone().multiply(xf(t.x + (r() + r() - 1) * 0.6, t.y + (r() + r() - 1) * 0.5, t.z + (r() + r() - 1) * 0.6, r() * 6, r() * 6, r() * 6, r.range(0.8, 1.35)))); im.setColorAt(i, c.setHSL(r.range(0.19, 0.29), r.range(0.45, 0.7), r.range(0.1, 0.2))); }
  im.castShadow = true; im.receiveShadow = true; w.scene.add(im);
  k.box(M.soil, 1.2, 0.02, 1.2, 0, 0.012, 0); for (const [a, b, x, z] of [[1.3, 0.05, 0, 0.62], [1.3, 0.05, 0, -0.62], [0.05, 1.3, 0.62, 0], [0.05, 1.3, -0.62, 0]]) k.box(M.iron, a, 0.02, b, x, 0.35, z); for (let j = 0; j < 9; j++) for (const s of [-1, 1]) k.cyl(M.iron, 0.01, 0.36, -0.62 + j * 0.155, 0.18, s * 0.62, 0, 0, 0, 0.01, 5).cyl(M.iron, 0.01, 0.36, s * 0.62, 0.18, -0.62 + j * 0.155, 0, 0, 0, 0.01, 5);
}
function lamp(w, k) { const M = w.M; k.collide(0.25, 0.25); k.cyl(M.galv, 0.17, 0.9, 0, 0.45, 0, 0, 0, 0, 0.13, 10).cyl(M.galv, 0.1, 7.6, 0, 4.4, 0, 0, 0, 0, 0.06, 10).add(tube([[0, 7.9, 0], [0, 8.5, 0.5], [0, 8.75, 1.4], [0, 8.75, 2.3]], 0.04, 20), M.galv).box(M.galv, 0.26, 0.1, 0.7, 0, 8.72, 2.5).box(w.lampM, 0.2, 0.02, 0.5, 0, 8.66, 2.5); }
function trash(w, k, n, seed) { const r = rng(seed), M = w.M; for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(0.3, 5), p = g.attributes.position, s = r() * 90; for (let j = 0; j < p.count; j++) { const v = new THREE.Vector3().fromBufferAttribute(p, j).normalize(); const f = 1 + 0.09 * Math.sin(v.x * 7 + s) * Math.sin(v.z * 6 + s) + 0.05 * Math.abs(Math.sin(v.x * 13 + v.y * 9 + s)) + 0.03 * Math.abs(Math.sin(v.z * 21 - v.y * 11 + s)); v.multiplyScalar(0.3 * f); if (v.y > 0.16) { const t = smooth(0.16, 0.34, v.y); v.x *= 1 - t * 0.75; v.z *= 1 - t * 0.75; v.y += t * 0.08; } v.y = Math.max(v.y, -0.23); p.setXYZ(j, v.x, v.y, v.z); } g.deleteAttribute('normal'); const h = g.toNonIndexed(); g.computeVertexNormals(); k.add(smoothN(g), M.trash, r.range(-0.2, 0.2) + (i % 3) * 0.5 - 0.5, 0.23 + (i > 4 ? 0.38 : 0), r.range(-0.15, 0.15) + (i > 2 ? -0.42 : 0.05), 0, r() * 6, 0, r.range(0.9, 1.2)); } k.collide(1.6, 1); }
function smoothN(g) { const p = g.attributes.position, m = new Map(), n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const q = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; const v = m.get(q) || new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(q, v); g.userData[i] = q; } for (let i = 0; i < p.count; i++) { const v = m.get(g.userData[i]).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); } g.userData = {}; return g; }
function hydrant(w, k) { const M = w.M; k.collide(0.35, 0.35); k.add(lathe([[0.15, 0], [0.15, 0.05], [0.1, 0.06], [0.1, 0.42], [0.14, 0.44], [0.14, 0.48], [0.11, 0.5], [0.105, 0.58], [0.07, 0.65], [0.03, 0.68], [0.03, 0.72], [0.0001, 0.72]], 24), M.iron).cyl(M.oSteel, 0.045, 0.34, 0, 0.36, 0, 0, 0, T).cyl(M.oSteel, 0.06, 0.1, 0, 0.34, 0.12, T); }
function bike(w, k) { const M = w.M; for (const x of [-0.5, 0.5]) { k.add(new THREE.TorusGeometry(0.32, 0.018, 8, 40), M.rubber, x, 0.34, 0); for (let i = 0; i < 9; i++) k.box(M.oSteel, 0.003, 0.62, 0.003, x, 0.34, 0, 0, 0, i * 0.349); } const f = (a, b, m = M.oRed, r = 0.014) => k.add(tube([a, b], r, 1, 8), m); f([-0.5, 0.34, 0], [-0.1, 0.32, 0]); f([-0.5, 0.34, 0], [-0.2, 0.78, 0]); f([-0.1, 0.32, 0], [-0.24, 0.88, 0]); f([-0.1, 0.32, 0], [0.38, 0.72, 0]); f([-0.2, 0.78, 0], [0.36, 0.82, 0]); f([0.5, 0.34, 0], [0.34, 0.95, 0]); f([0.33, 0.97, -0.24], [0.33, 0.97, 0.24], M.rubber); k.box(M.rubber, 0.24, 0.05, 0.13, -0.26, 0.92, 0).cyl(M.oSteel, 0.09, 0.01, -0.1, 0.32, 0.03, T); k.add(tube([[-0.9, 0, 0.1], [-0.9, 0.8, 0.1], [-0.6, 0.95, 0.1], [0.6, 0.95, 0.1], [0.9, 0.8, 0.1], [0.9, 0, 0.1]], 0.025, 40), M.galv); k.collide(1.8, 0.4); }
function signal(w, k) {
  const M = w.M; k.collide(0.3, 0.3); k.cyl(M.oGreen, 0.09, 4.6, 0, 2.3, 0, 0, 0, 0, 0.07).cyl(M.oGreen, 0.14, 0.5, 0, 0.25, 0);
  k.add(tube([[0, 4.5, 0], [0, 4.8, 1], [0, 4.9, 3.4]], 0.05, 16), M.oGreen);
  const cols = [0xff2a12, 0xffa010, 0x1fe07a]; const head = (q, on) => { q.box(M.oYellow, 0.34, 0.98, 0.24); cols.forEach((c, i) => { q.cyl(i === on ? w.cached('sig' + i, () => glow(c, 4)) : w.cached('sigoff' + i, () => mat('out', { color: new THREE.Color(c).multiplyScalar(0.12), roughness: 0.2 })), 0.11, 0.02, 0, 0.31 - i * 0.31, 0.125, T).add(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 20, 1, true, Math.PI * 0.6, Math.PI * 1.3).rotateX(T), M.iron, 0, 0.31 - i * 0.31, 0.2); }); };
  head(k.at(0, 4.35, 3.4, 0, T, 0), 2); head(k.at(0, 4.35, 3.4, 0, -T, 0), 2); head(k.at(0.05, 3.5, 0.25, 0, 0, 0), 0);
  const walk = print('walk', 128, 128, (c) => { c.fillStyle = '#050505'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ff7a1a'; c.beginPath(); c.roundRect(38, 52, 52, 56, 14); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(38 + i * 13, 16 + Math.abs(i - 1.5) * 6, 11, 60, 5); c.fill(); } c.beginPath(); c.roundRect(20, 50, 14, 38, 6); c.fill(); }, { zone: 'out', k: 2.4 });
  k.box(M.iron, 0.4, 0.4, 0.2, 0.28, 2.7, 0).plane(walk, 0.34, 0.34, 0.28, 2.7, 0.102).plane(walk, 0.34, 0.34, 0.28, 2.7, -0.102, 0, Math.PI);
  const st = (t) => print('st' + t, 512, 128, (c, W, H) => { c.fillStyle = '#0b5a34'; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, W - 12, H - 12); fit(c, t, W / 2, H * 0.55, W * 0.86, 84, 'a', '#fff'); }, { zone: 'out', side: 2, k: 0.12 });
  k.plane(st('STOOP AV'), 0.95, 0.24, 0.5, 3.35, 0).plane(st('LUCKY ST'), 0.95, 0.24, 0, 3.62, 0.5, 0, -T).plane(print('oneway', 384, 128, (c, W, H) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(14, 64); c.lineTo(80, 18); c.lineTo(80, 42); c.lineTo(370, 42); c.lineTo(370, 86); c.lineTo(80, 86); c.lineTo(80, 110); c.fill(); fit(c, 'ONE WAY', 226, 66, 230, 38, 'k', '#0a0a0a'); }, { zone: 'out', side: 2 }), 0.8, 0.27, 0, 3.05, 0.42, 0, -T);
}

export function buildStreet(w) {
  const M = w.M, k = new Kit(w, new THREE.Matrix4());
  w.lampM = glow(0xffe2b8, 1); w.night.push((n) => w.lampM.color.set(0xffe0b0).multiplyScalar(0.3 + n * 9));
  w.headM = glow(0xfff3da, 1); w.night.push((n) => w.headM.color.set(0xfff0d8).multiplyScalar(0.7 + n * 0.8)); w.tailM = glow(0xff1408, 1); w.night.push((n) => w.tailM.color.set(0xd01008).multiplyScalar(0.35 + n * 0.6));
  // ground: road bed, four sidewalk blocks, curbs
  k.add(planeGeo(190, 150, true), M.asphalt, 5, -0.15, 5, -T);
  for (const [x0, x1, z0, z1] of [[-80, 7.9, -70, 4.6], [16, 100, -70, 4.6], [-80, 7.9, 14.6, 80], [16, 100, 14.6, 80]]) {
    const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; k.add(planeGeo(W, D, true), M.concrete, cx, 0, cz, -T);
    const zz = z0 < 0 ? z1 : z0, xx = x0 < 0 ? x1 : x0; k.box(M.curb, W, 0.2, 0.16, cx, -0.095, zz + (z0 < 0 ? -0.08 : 0.08)).box(M.curb, 0.16, 0.2, D, xx + (x0 < 0 ? -0.08 : 0.08), -0.095, cz);
  }
  const flat = (m, a, b, x, z) => k.plane(m, a, b, x, -0.147, z, -T);
  for (let i = 0; i < 9; i++) { flat(M.paint, 2.6, 0.55, 6.2, 5.3 + i * 1.08); flat(M.paint, 2.6, 0.55, 18, 5.3 + i * 1.08); } for (let i = 0; i < 7; i++) { flat(M.paint, 0.55, 2.6, 8.7 + i * 1.1, 2.6); flat(M.paint, 0.55, 2.6, 8.7 + i * 1.1, 16.4); }
  flat(M.paint, 0.35, 4.4, 4.2, 7.2 + 1.2); flat(M.paint, 0.35, 4.4, 20, 12); for (const s of [-1, 1]) for (const [a, b] of [[-80, 4], [20.2, 100]]) flat(M.paintY, b - a, 0.11, (a + b) / 2, 9.6 + s * 0.12);
  for (const [x, z] of [[1.5, 8.6], [11.8, -6], [-14, 11.4]]) { const q = k.at(x, -0.146, z); q.cyl(M.iron, 0.38, 0.012, 0, 0.003, 0, 0, 0, 0, 0.38, 36); for (let i = 0; i < 6; i++) q.add(new THREE.TorusGeometry(0.06 + i * 0.055, 0.007, 4, 32), M.oSteel, 0, 0.01, 0, T); }
  // our building: three storeys of apartments over the store, with a second facade on the side street
  const B = { floors: 3, wall: 'brickRed', ground: 3.45 }; building(w, k.at(0, 0, 0.25), { ...B, W: 8.5, D: 12.5, cols: 4, escape: 0, seed: 11, collide: false, shell: false });
  building(w, k.at(4.25, 0, -5.95, 0, T, 0), { ...B, W: 12.4, D: 0.5, cols: 6, seed: 12, collide: false, shell: false });
  { const H = 3.45 + 3 * 3.15 + 0.9; k.box(M.brickRed, 0.15, H, 12.4, -4.175, H / 2, -6).box(M.brickRed, 8.5, H, 0.15, 0, H / 2, -12.2).box(M.iron, 8.2, 0.1, 12.2, 0, H - 0.8, -6); }
  k.box(M.brickRed, 0.15, 3.45, 9, 4.175, 1.725, -7.75).box(M.brickRed, 0.15, 3.45, 0.4, 4.175, 1.725, 0.05).box(M.brickRed, 0.4, 3.45, 0.13, -4.2, 1.725, 0.18).box(M.brickRed, 8.5, 0.9, 0.12, 0, 3, 0.19).box(M.brickRed, 0.12, 0.9, 3.3, 4.2, 3, -1.75);
  k.plane(print('mural', 1600, 640, (c, W, H) => { // side-wall mural
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2a6b'); g.addColorStop(0.5, '#d8456b'); g.addColorStop(1, '#f6a83a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(W * 0.76, H * 0.52, 130, 0, 7); c.fill(); c.strokeStyle = '#2a1038'; c.fillStyle = '#2a1038';
    c.lineWidth = 12; c.fillRect(0, H * 0.72, W, 16); for (const x of [0.3, 0.72]) { c.fillRect(W * x - 30, H * 0.22, 60, H * 0.62); c.clearRect; } c.lineWidth = 6; for (let i = 0; i <= 24; i++) { for (const x of [0.3, 0.72]) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(W * x, H * 0.24); c.lineTo(W * x + s * i * 18, H * 0.72); c.lineWidth = 2; c.stroke(); } } fit(c, 'BROOKLYN', W / 2, H * 0.5, W * 0.9, 330, 'b', '#fff7e0', '#1a0a2c', 0.05); fit(c, 'love, the corner store', W * 0.7, H * 0.86, 600, 64, 'm', '#fff7e0'); }, { zone: 'out', roughness: 0.85, normalMap: M.sets.brickRed.normalMap }), 6, 2.4, 4.256, 1.75, -8.9, 0, T);
  // the rest of the block and across the street
  const walls = ['brickTan', 'brickRed', 'brownstone', 'limestone', 'brickRed', 'brickTan'], shops = [{ name: 'SUDS LAUNDROMAT', bg: ['#1b63c4', '#0d3f8c'], fg: '#fff', in: ['#eaf6ff', '#a8c4d4'], kind: 'wash' }, { name: 'NOVA NAILS & SPA', bg: ['#f06aa8', '#b82a72'], fg: '#fff', gate: 3, f: 'p' }, { stoop: 0.9 }, { name: 'SAL’S PIZZERIA', bg: ['#c2181c', '#7d0c10'], fg: '#fff3cf', f: 'p', kind: 'food' }, { name: '99¢ DREAMS', bg: ['#ffe02a', '#f2b80c'], fg: '#c2101a', in: ['#fffbe8', '#b0a070'] }, { stoop: -0.8 }, { name: 'KINGS CUTS BARBER', bg: ['#14161a', '#050607'], fg: '#ffd24a', gate: 5 }, { name: 'GOLDEN WOK', bg: ['#b01015', '#6d060a'], fg: '#ffd84a', kind: 'food', in: ['#fff0c8', '#a8552a'] }, { stoop: 0.5 }, { name: 'MARISOL FLORIST', bg: ['#0d5a34', '#053a20'], fg: '#fff', gate: 21, f: 'p' }, { name: 'BIKE & KEY', bg: ['#e8e4d6', '#c8c2ae'], fg: '#111', in: ['#f2e8d4', '#7a6a54'] }, { stoop: 0.2 }, { name: 'STOOP AV PHARMACY', bg: ['#f4f8f4', '#cfe0d4'], fg: '#0a7a3c', in: ['#f4fff8', '#9ab8a8'] }, { name: 'WINE & SPIRITS', bg: ['#5b0d2a', '#33051a'], fg: '#f7dfa8', in: ['#ffdca0', '#6a3a1c'] }, { stoop: -0.4 }, { name: 'PHONES REPAIRED', bg: ['#0f8f9c', '#0a5c66'], fg: '#fff', gate: 13 }, { name: 'LA ESQUINA BAKERY', bg: ['#e9c27a', '#c98f42'], fg: '#5a2408', f: 'p', kind: 'food', in: ['#ffeccc', '#b87a3c'] }]; let n = 0;
  const row = (place, a, b, first = 0) => { let p = a; while (p < b - 4) { const W = Math.min(b - p, 5.6 + R() * 3.2), i = n++; building(w, place(p + W / 2), { W, D: 11, floors: 2 + Math.floor(R() * 3), wall: walls[(i * 5 + 1) % 6], shop: shops[i % shops.length], trim: i % 3 ? 'limestone' : 'brownstone', escape: i % 3 === 1 ? 0.01 : false, cornice: i % 4 !== 3, seed: 40 + i }); p += W; } };
  row((x) => k.at(-4.3 - x, 0, 0.25), 0, 46); row((x) => k.at(x, 0, 18.6, 0, Math.PI, 0), -44, 4.25, 3); row((x) => k.at(x, 0, 18.6, 0, Math.PI, 0), 19.6, 60, 6); row((x) => k.at(x, 0, 0.6, 0, 0, 0), 19.6, 60, 8);
  row((z) => k.at(4.25, 0, -12.4 - z, 0, T, 0), 0, 38, 2); row((z) => k.at(19.6, 0, -11 - z, 0, -T, 0), 0, 38, 5); row((z) => k.at(4.25, 0, 30 + z, 0, T, 0), 0, 26, 5); row((z) => k.at(19.6, 0, 30 + z, 0, -T, 0), 0, 26, 2);
  // blind side walls get painted and tagged
  k.box(M.brickTan, 0.1, 3.6, 10.4, 19.56, 1.8, -5).plane(graffiti(77), 5, 2.4, 19.5, 1.5, -5, 0, -T).plane(graffiti(41), 4, 2.2, 4.3, 1.5, 24, 0, T).plane(graffiti(55), 4, 2.2, 19.54, 1.5, 24.5, 0, -T);
  // skyline closing the avenue
  const sky = canvasTex(2048, 512, (c, W, H) => { c.clearRect(0, 0, W, H); const r = rng(12); for (let l = 0; l < 2; l++) for (let x = 0; x < W;) { const a = 24 + r() * 60, e = 1 - Math.abs(x / W - 0.5) * 1.3, h = H * (0.15 + r() * 0.45 * e + (l ? 0 : 0.2 * e)); c.fillStyle = l ? '#9aa2b2' : '#c4cbd8'; c.fillRect(x, H - h, a, h); if (r() < 0.25) c.fillRect(x + a / 2 - 2, H - h - 40, 4, 40); x += a * 0.9; } });
  const lights = canvasTex(2048, 512, (c, W, H) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const r = rng(13); for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.7 ? '#ffd79a' : '#cfe0ff'; c.globalAlpha = r(); c.fillRect(Math.floor(r() * 512) * 4, Math.floor(r() * 100) * 5, 2, 3); } });
  w.skyM = new THREE.MeshBasicMaterial({ map: sky, transparent: true, fog: false, depthWrite: false, alphaTest: 0.5 }); w.skyM.onBeforeCompile = (s) => { s.uniforms.uL = { value: lights }; s.uniforms.uN = w.nightU; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uL; uniform float uN;').replace('#include <map_fragment>', '#include <map_fragment>\nvec3 wl=texture2D(uL,vMapUv).rgb*uN*1.6;').replace('#include <opaque_fragment>', 'outgoingLight+=wl;\n#include <opaque_fragment>'); };
  for (const [x, z, ry] of [[-230, 9, T], [230, 9, -T], [12, 230, Math.PI], [12, -230, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 62), w.skyM); m.position.set(x, 24, z); m.rotation.y = ry; m.renderOrder = -5; w.scene.add(m); }
  // furniture
  const LP = [[-7.5, 4.1, 0], [-27, 4.1, 0], [22, 4.1, 0], [-17, 15.1, Math.PI], [2, 15.1, Math.PI], [27, 15.1, Math.PI], [7.4, -6.6, T]]; LP.forEach(([x, z, r]) => lamp(w, k.at(x, 0, z, 0, r, 0))); w.lamps = LP.map(([x, z, r]) => new THREE.Vector3(x + Math.sin(r) * 2.5, 8.6, z + Math.cos(r) * 2.5));
  signal(w, k.at(7.2, 0, 4, 0, 0, 0)); signal(w, k.at(16.8, 0, 15.2, 0, Math.PI, 0));
  tree(w, k.at(-4.6, 0, 3.8), 3); tree(w, k.at(-15, 0, 3.8), 5, 8); tree(w, k.at(7.2, 0, -12.5), 8, 6.8); tree(w, k.at(-9, 0, 15.6), 9, 8); tree(w, k.at(23.5, 0, 15.6), 14, 7);
  hydrant(w, k.at(3.4, 0, 4)); hydrant(w, k.at(-20, 0, 15.3)); trash(w, k.at(-7.2, 0, 3.2), 7, 4); trash(w, k.at(7, 0, -15), 6, 9); trash(w, k.at(-13, 0, 15.6), 7, 6); bike(w, k.at(-1.2, 0, 4));
  const bin = k.at(5.9, 0, 3.9); bin.collide(0.6, 0.6); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; bin.box(M.oGreen, 0.02, 0.85, 0.006, Math.sin(a) * 0.27, 0.45, Math.cos(a) * 0.27, 0.05, a); } for (const y of [0.05, 0.45, 0.86]) bin.add(new THREE.TorusGeometry(0.28, 0.014, 6, 32), M.oGreen, 0, y, 0, T); bin.cyl(M.trash, 0.25, 0.6, 0, 0.35, 0);
  const mb = k.at(-9.6, 0, 4.05, 0, Math.PI, 0); mb.collide(0.5, 0.5); mb.box(M.oBlue, 0.5, 0.95, 0.5, 0, 0.62, 0).cyl(M.oBlue, 0.25, 0.5, 0, 1.09, 0, 0, 0, T, 0.25, 28); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) mb.box(M.iron, 0.05, 0.16, 0.05, x, 0.08, z);
  // subway entrance across the street
  const sb = k.at(-3.4, 0, 16); sb.collide(4.6, 1.5); sb.box(M.rubber, 4.2, 0.02, 1.2, 0, 0.01, 0); for (const z of [-0.65, 0.65]) { sb.box(M.oGreen, 4.4, 0.06, 0.05, 0, 1.1, z).box(M.oGreen, 4.4, 0.05, 0.05, 0, 0.15, z); for (let i = 0; i <= 30; i++) sb.box(M.oGreen, 0.022, 1, 0.022, -2.2 + i * 4.4 / 30, 0.6, z); } const gl = glow(0x2cff7a, 1); w.night.push((n) => gl.color.set(0x38f088).multiplyScalar(0.35 + n * 1.5));
  for (const z of [-0.65, 0.65]) sb.cyl(M.oGreen, 0.06, 2.4, 2.2, 1.2, z).add(new THREE.SphereGeometry(0.2, 24, 16), gl, 2.2, 2.6, z); sb.box(M.iron, 0.06, 0.5, 1.3, 2.2, 1.95, 0).plane(print('subway', 640, 230, (c, W, H) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, 14, W, 5); c.textAlign = 'left'; c.font = font('k', 58); c.fillText('Stoop Av', 24, 96); c.fillStyle = '#6cbe45'; c.beginPath(); c.arc(66, 172, 40, 0, 7); c.fill(); fit(c, 'B', 66, 175, 60, 54, 'k', '#fff'); c.fillStyle = '#0a9a50'; c.beginPath(); c.arc(160, 172, 40, 0, 7); c.fill(); fit(c, '9', 160, 175, 60, 54, 'k', '#fff'); }, { zone: 'out', k: 0.35 }), 1.26, 0.45, 2.235, 1.95, 0, 0, T);
  // overhead lines
  for (const z of [4.1, 15.1]) for (let i = 0; i < 2; i++) k.add(tube([[-46, 9.2 + i * 0.4, z], [-27, 8.2 + i * 0.4, z], [-17, 8.7 + i * 0.4, z], [-7.5, 8.4 + i * 0.4, z], [7.2, 7.8 + i * 0.4, z], [22, 8.3 + i * 0.4, z], [46, 9 + i * 0.4, z]], 0.012, 60, 4), M.rubber);
  // litter
  const r = rng(88); for (let i = 0; i < 34; i++) { const x = r.range(-14, 7), z = r.range(1.6, 4.4); k.box(r.pick([M.oWhite, M.oCard, M.oRed, M.oBlue]), r.range(0.03, 0.09), 0.003, r.range(0.02, 0.07), x, 0.004, z, 0, r() * 6, 0); }
  // parked cars and traffic
  const park = (o, x, z, ry) => { const c = car(w, o); c.position.set(x, -0.15, z); c.rotation.y = ry; w.scene.add(c); const L = Math.abs(Math.sin(ry)) > 0.5; w.colliders.push({ x0: x - (L ? 2.35 : 0.95), x1: x + (L ? 2.35 : 0.95), z0: z - (L ? 0.95 : 2.35), z1: z + (L ? 0.95 : 2.35) }); };
  park({ color: 0x20262e, suv: true }, -11.5, 5.75, -T); park({ color: 0x8c1016 }, -17.4, 5.75, -T); park({ color: 0xb6babd }, -23.5, 5.7, -T); park({ color: 0x14305a }, -8, 13.45, T); park({ color: 0xe3e1da, suv: true }, -14, 13.5, T); park({ color: 0xf0a90a, taxi: true }, -1.6, 13.4, T); park({ color: 0x3c4a3c }, 26, 5.75, -T); park({ color: 0x5a5f66, suv: true }, 32.5, 13.45, T); park({ color: 0x101113 }, 9, -7.5, 0); park({ color: 0x77202a, suv: true }, 9, -14, 0); park({ color: 0xc9c2b0 }, 14.9, -5, 0);
  w.movers = [[{ color: 0xf0a90a, taxi: true }, 60, 8.15, -1, 8], [{ color: 0x2a3038, suv: true }, -70, 11.1, 1, 9.5], [{ color: 0xd8d6cf }, 110, 8.15, -1, 8]].map(([o, x, z, d, v]) => { const c = car(w, o); c.position.set(x, -0.15, z); c.rotation.y = d > 0 ? T : -T; w.scene.add(c); return { node: c, d, v, s: v }; });
}

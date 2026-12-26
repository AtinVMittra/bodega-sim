import * as THREE from 'three';
import { rng, lathe, tube, merge, planeGeo, boxGeo, xf, clamp, smooth } from './util.js';
import { mat, glow, glass, canvasTex, extend } from './materials.js';
import { face_shelf, fit, DIM, font } from './products.js';
import { paper, print, neonText, MENU, priceStrip, lit } from './signs.js';

/* Every fixture is fn(kit, options). They know nothing about where they stand. */
let seq = 1; const next = () => rng(seq++ * 101);
const range = (a, b) => [...Array(b - a + 1)].map((_, i) => a + i);

/* ---------- reach-in beverage coolers ---------- */
export function cooler(k, { doors = 3, plan, title = 'COLD DRINKS' }) {
  const M = k.world.M, W = 0.76, L = doors * W, H = 2.12, D = 0.76, r = next(), z0 = -D / 2, zf = D / 2 - 0.05;
  k.collide(L, D + 0.04);
  k.box(M.white, L, 0.02, D, 0, 0.18, 0).box(M.white, L, H - 0.2, 0.03, 0, H / 2, z0 + 0.015).box(M.white, L, 0.05, D - 0.1, 0, H - 0.27, -0.05);
  k.box(M.black, L, 0.18, D - 0.06, 0, 0.09, -0.03); // kick plate and louvres
  for (let i = 0; i < 5; i++) k.box(M.alu, L - 0.1, 0.006, 0.01, 0, 0.04 + i * 0.026, zf - 0.02);
  for (const s of [-1, 1]) k.box(M.black, 0.035, H, D, s * (L / 2 + 0.0175), H / 2, 0);
  k.box(M.black, L + 0.07, 0.29, D, 0, H - 0.1, 0);
  k.plane(lit('cool' + title, title, ['#0c3f86', '#071f4a'], '#eaf6ff', { w: 256 * doors }), L - 0.04, 0.22, 0, H - 0.1, D / 2 + 0.002);
  const inside = mat0(k);
  k.plane(inside, L, H - 0.5, 0, 1.07, z0 + 0.032);
  for (let i = 0; i <= doors; i++) {
    const x = -L / 2 + i * W;
    k.box(M.black, 0.05, H - 0.42, 0.05, x, 1.04, zf - 0.02);
    for (const s of [-1, 1]) if ((i || s > 0) && (i < doors || s < 0)) k.box(M.led, 0.012, H - 0.52, 0.012, x + s * 0.033, 1.04, zf - 0.045);
  }
  for (let d = 0; d < doors; d++) {
    const x = -L / 2 + (d + 0.5) * W, P = plan[d % plan.length]; let y = 0.2;
    P.forEach((row, j) => {
      const [kind, ids] = row, h = DIM[kind][1];
      if (j) { // wire shelf
        for (let i = 0; i < 4; i++) k.box(M.wire, W - 0.06, 0.006, 0.006, x, y - 0.006, z0 + 0.06 + i * 0.17);
        for (let i = 0; i < 17; i++) k.box(M.wire, 0.003, 0.003, D - 0.2, x - W / 2 + 0.05 + i * 0.041, y - 0.002, -0.05);
      }
      k.plane(priceStrip(seq + d * 7 + j), W - 0.07, 0.03, x, y - 0.014, zf - 0.062);
      face_shelf(k, r, { x0: x - W / 2 + 0.035, x1: x + W / 2 - 0.035, y, z: zf - 0.075, depth: D - 0.2, kind, ids, lit: 'led', run: kind === 'juice' ? 2 : 3, max: 3, gap: 0.05 });
      y += h + 0.055;
    });
    // the door itself is a live object so it can swing open
    const door = new THREE.Group(), fr = doorFrame(M, W - 0.012, H - 0.42);
    const g1 = new THREE.Mesh(planeGeo(W - 0.1, H - 0.52), M.inGlass); g1.position.set((W - 0.012) / 2, 0, 0.012); g1.renderOrder = 6;
    fr.castShadow = true; door.add(fr, g1);
    k.object(door, x - W / 2 + 0.006, 1.04, zf + 0.025);
    k.world.interact.push({ p: k.point(x, 1.1, zf + 0.1), label: 'cooler door', open: 0, target: 0, node: door, base: door.quaternion.clone(), axis: -1.75, use(w) { this.target = this.target ? 0 : 1; w.audio.door(this.target); } });
  }
}
let _fr; function doorFrame(M, w, h) {
  _fr ??= new THREE.Mesh(merge([[0.05, h, 0.03, 0.025, 0], [0.05, h, 0.03, w - 0.025, 0], [w, 0.05, 0.03, w / 2, h / 2 - 0.025], [w, 0.05, 0.03, w / 2, -h / 2 + 0.025]].map(([a, b, c, x, y]) => boxGeo(a, b, c).translate(x, y, 0))
    .concat([boxGeo(0.022, 0.5, 0.022).translate(w - 0.03, 0, 0.05), boxGeo(0.022, 0.022, 0.05).translate(w - 0.03, 0.22, 0.03), boxGeo(0.022, 0.022, 0.05).translate(w - 0.03, -0.22, 0.03)])), M.alu);
  return _fr.clone();
}
let _in; const mat0 = () => (_in ??= mat('in', { color: 0xe8ecee, roughness: 0.5, emissive: 0xdfe9f2, emissiveIntensity: 0.3 }));

/* ---------- double-sided gondola shelving ---------- */
export function gondola(k, { length = 5, sides, color = 'cream' }) {
  const M = k.world.M, H = 1.52, C = M[color];
  k.collide(length + 0.04, 0.86);
  k.box(M.black, length, 0.1, 0.78, 0, 0.05, 0).box(C, length, H - 0.1, 0.03, 0, H / 2 + 0.05, 0).box(C, length, 0.04, 0.1, 0, H + 0.01, 0);
  const n = Math.round(length / 1.2);
  for (let i = 0; i <= n; i++) k.box(C, 0.035, H, 0.06, -length / 2 + i * length / n, H / 2, 0);
  for (let s = 0; s < 2; s++) {
    const q = k.at(0, 0, 0, 0, s * Math.PI), r = next(); let y = 0.13;
    sides[s].forEach((row, j) => {
      const dep = j ? 0.33 : 0.4;
      q.box(C, length, 0.022, dep, 0, y - 0.011, 0.015 + dep / 2).box(C, length, 0.036, 0.008, 0, y - 0.018, dep + 0.018);
      const secs = row.length, sw = length / secs; let top = 0;
      row.forEach(([kind, ids], i) => {
        const x0 = -length / 2 + i * sw + 0.02;
        q.plane(priceStrip(seq * 3 + j * 5 + i), sw - 0.04, 0.032, x0 + sw / 2 - 0.02, y - 0.018, dep + 0.0225);
        face_shelf(q, r, { x0, x1: x0 + sw - 0.04, y, z: dep + 0.005, depth: dep - 0.03, kind, ids, max: 2, gap: 0.07, tilt: kind === 'bag' ? -0.08 : 0 });
        top = Math.max(top, DIM[kind][1]);
      });
      y += top + 0.055;
    });
  }
}

/* ---------- wall shelving behind the counter ---------- */
export function wallShelf(k, { length, rows, y0 = 1, depth = 0.26, color = 'white' }) {
  const M = k.world.M, r = next(); let y = y0;
  const tops = rows.map((row) => Math.max(...row.map(([a]) => DIM[a][1])) + 0.045), H = tops.reduce((a, b) => a + b, 0);
  k.box(M[color], length, H + 0.03, 0.015, 0, y0 + H / 2, 0.0075);
  for (const s of [-1, 1]) k.box(M[color], 0.02, H + 0.03, depth, s * length / 2, y0 + H / 2, depth / 2);
  rows.forEach((row, j) => {
    k.box(M[color], length, 0.018, depth, 0, y - 0.009, depth / 2);
    const sw = length / row.length;
    row.forEach(([kind, ids], i) => face_shelf(k, r, { x0: -length / 2 + i * sw + 0.02, x1: -length / 2 + (i + 1) * sw - 0.02, y, z: depth - 0.02, depth: depth - 0.04, kind, ids, max: 2, gap: 0.04, run: 4 }));
    k.plane(priceStrip(77 + j), length - 0.04, 0.026, 0, y - 0.012, depth + 0.001);
    y += tops[j];
  });
  k.box(M[color], length + 0.02, 0.02, depth, 0, y, depth / 2);
}

/* ---------- counter: register end ---------- */
export function counter(k, { length = 2.6 }) {
  const M = k.world.M, D = 0.7, H = 0.98, r = next();
  k.collide(length, D);
  k.box(M.wood, length, H - 0.04, D - 0.12, 0, H / 2 - 0.02, -0.02).box(M.black, length, 0.1, D - 0.2, 0, 0.05, 0.01);
  k.box(M.laminate, length, 0.04, D, 0, H, 0).box(M.alu, length, 0.042, 0.008, 0, H, D / 2 + 0.003);
  // stepped candy rack on the customer side
  for (let j = 0; j < 4; j++) {
    const y = 0.2 + j * 0.19, z = D / 2 - 0.05 + (3 - j) * 0.045;
    k.box(M.black, length - 0.1, 0.012, 0.17, 0, y - 0.02, z - 0.04, 0.35).box(M.alu, length - 0.1, 0.035, 0.005, 0, y - 0.034, z + 0.045);
    const n = Math.floor((length - 0.14) / 0.052);
    for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) if (r() > 0.05) k.stock('bar', Math.floor(i / 4) + j * 3, 'no', -length / 2 + 0.1 + i * 0.052, y + q * 0.004, z - 0.02 - q * 0.03, -0.55, r.range(-0.05, 0.05), 0);
  }
  k.collide(length, 0.2, 0, D / 2 + 0.06);
  // register
  const g = k.at(-0.35, H + 0.02, -0.06, 0, Math.PI);
  g.box(M.black, 0.42, 0.11, 0.42, 0, 0.055, 0).box(M.alu, 0.38, 0.004, 0.005, 0, 0.075, 0.212).box(M.black, 0.05, 0.2, 0.05, 0, 0.2, -0.08);
  g.box(M.black, 0.36, 0.25, 0.03, 0, 0.36, -0.03, -0.25);
  g.plane(print('pos', 512, 352, (c, w, h) => { c.fillStyle = '#10151c'; c.fillRect(0, 0, w, h); const cs = ['#2f7dd1', '#2a9d5c', '#d17a2f', '#b03a48', '#7a4fc0', '#4a5768']; for (let i = 0; i < 20; i++) { c.fillStyle = cs[(i * 7) % 6]; c.fillRect(12 + (i % 5) * 62, 14 + Math.floor(i / 5) * 82, 56, 74); } c.fillStyle = '#f2f4f6'; c.fillRect(330, 14, 170, 324); c.fillStyle = '#111'; c.font = font('k', 15); ['BEC ROLL   5.50', 'COFFEE REG 1.75', 'LOOSIE GUM 0.25', '', 'TOTAL      7.50'].forEach((t, i) => c.fillText(t, 338, 44 + i * 30)); }, { k: 0.9 }), 0.33, 0.225, 0, 0.363, -0.013, -0.25);
  k.box(M.black, 0.1, 0.05, 0.17, 0.12, H + 0.05, 0.12, 0.35).box(M.led, 0.06, 0.002, 0.04, 0.12, H + 0.087, 0.09, 0.35);
  // penny tray, tip jar, lighters, lollipop bucket
  k.cyl(M.steel, 0.07, 0.015, 0.36, H + 0.03, 0.16);
  const jar = k.at(0.62, H + 0.02, 0.1); jar.add(lathe([[0.055, 0], [0.06, 0.02], [0.06, 0.13], [0.045, 0.155]], 24), M.pvc); jar.cyl(M.green, 0.05, 0.05, 0, 0.03, 0); jar.plane(paper(['TIPS', '!GRACIAS'], { w: 256, h: 160 }), 0.08, 0.05, 0, 0.09, 0.062);
  for (let i = 0; i < 24; i++) { const c = ['red', 'blue', 'green', 'orange', 'white', 'black'][i % 6]; k.box(M[c], 0.013, 0.075, 0.022, 0.84 + (i % 6) * 0.018, H + 0.08 + (3 - (i / 6 | 0)) * 0.012, 0.02 + (i / 6 | 0) * 0.032); }
  k.box(M.black, 0.13, 0.05, 0.15, 0.885, H + 0.045, 0.07);
  const col = [0xd8232a, 0xf2a40c, 0x3aa84a, 0x8a2bb8, 0xf06aa8].map((c) => k.world.cached('lol' + c, () => mat('in', { color: c, roughness: 0.18 })));
  k.cyl(M.red, 0.075, 0.12, -0.95, H + 0.08, 0.12, 0, 0, 0, 0.09);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.08; k.add(new THREE.SphereGeometry(0.014, 10, 8), col[i % 5], -0.95 + Math.cos(a) * q, H + 0.19 + r() * 0.05, 0.12 + Math.sin(a) * q); k.cyl(M.white, 0.0018, 0.09, -0.95 + Math.cos(a) * q * 0.8, H + 0.15, 0.12 + Math.sin(a) * q * 0.8); }
  // plexiglass guard with a pass-through, covered in stickers and signs
  const px = 0.06;
  for (const x of [-length / 2 + 0.02, -0.62, 0.62, length / 2 - 0.02]) k.box(M.alu, 0.03, 1.0, 0.03, x, H + 0.52, px);
  k.box(M.alu, length, 0.03, 0.03, 0, H + 1.02, px);
  for (const [x, w] of [[-length / 4 - 0.31 + 0.01, length / 2 - 0.66], [length / 4 + 0.31 - 0.01, length / 2 - 0.66]]) k.plane(M.inGlass, w, 0.98, x, H + 0.52, px + 0.004).plane(M.inGlass, w, 0.98, x, H + 0.52, px - 0.004, 0, Math.PI).plane(M.pvc, w, 0.98, x, H + 0.52, px);
  k.plane(M.inGlass, 1.2, 0.5, 0, H + 0.76, px + 0.004);
  k.plane(paper(['NO CREDIT', '!NO REFUNDS', 'DON’T ASK']), 0.24, 0.16, -0.95, H + 0.82, px + 0.01, 0, 0, 0.03);
  k.plane(paper(['!$10 MINIMUM', 'ON CARDS'], { bg: '#fff36b' }), 0.24, 0.15, 0.95, H + 0.84, px + 0.01, 0, 0, -0.04);
  k.plane(paper(['EBT / SNAP', '!ACCEPTED HERE'], { bg: '#dff0ff', hi: '#0f4fa8', f: 'k' }), 0.26, 0.15, 0.96, H + 0.64, px + 0.01);
  k.plane(paper(['WE CARD', '!UNDER 21', 'NO TOBACCO'], { bg: '#ffffff', f: 'k' }), 0.18, 0.13, -0.98, H + 0.6, px + 0.01);
}

/* ---------- lottery scratch-off tower ---------- */
export function lottery(k) {
  const M = k.world.M; k.box(M.black, 0.5, 0.72, 0.1, 0, 0.36, 0).box(M.black, 0.54, 0.13, 0.12, 0, 0.78, 0);
  k.plane(lit('lotto', 'LOTTO', ['#ffd52e', '#f29c0c'], '#c0141c', { w: 384, h: 96, k: 1.8, f: 'b' }), 0.52, 0.11, 0, 0.78, 0.062);
  k.plane(print('scratch', 512, 720, (c, w, h) => { c.fillStyle = '#15161a'; c.fillRect(0, 0, w, h); const r = rng(3), n = ['WIN 4 LIFE', 'SUBWAY $$$', 'CASH AVE', 'LUCKY 7s', '$1,000,000', 'TRIPLE BKLYN', 'HOT SLICE', 'GOLD TOKEN', 'JACKPOT JAM', 'RENT MONEY', 'BODEGA CAT', 'BIG APPLE']; for (let i = 0; i < 20; i++) { const x = 8 + (i % 4) * 126, y = 8 + (i / 4 | 0) * 142, hu = r() * 360; const g = c.createLinearGradient(x, y, x + 118, y + 132); g.addColorStop(0, `hsl(${hu},90%,55%)`); g.addColorStop(1, `hsl(${hu + 50},90%,35%)`); c.fillStyle = g; c.fillRect(x, y, 118, 132); fit(c, n[i % 12], x + 59, y + 34, 106, 30, 'b', '#fff', '#000'); c.fillStyle = '#b9bdc2'; for (let q = 0; q < 6; q++) c.fillRect(x + 12 + (q % 3) * 33, y + 62 + (q / 3 | 0) * 28, 28, 22); fit(c, '$' + r.pick([1, 2, 5, 10, 20]), x + 100, y + 118, 30, 22, 'k', '#ff0'); } }, { roughness: 0.2, k: 0.12 }), 0.47, 0.68, 0, 0.36, 0.052);
}

/* ---------- refrigerated deli case ---------- */
export function deli(k, { length = 2 }) {
  const M = k.world.M, D = 0.8, H = 1.24, r = next(); k.collide(length, D);
  k.box(M.steel, length, 0.62, D - 0.06, 0, 0.36, -0.03).box(M.black, length, 0.08, D - 0.14, 0, 0.04, -0.03);
  k.plane(print('delifront', 1024, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8d1115'); g.addColorStop(1, '#5e090c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#f0c040'; c.lineWidth = 8; c.strokeRect(16, 16, w - 32, h - 32); fit(c, 'Fresh Cold Cuts', w / 2, h * 0.43, w * 0.8, 110, 'p', '#fff1cf'); fit(c, 'HEROS · ROLLS · WRAPS · PLATTERS', w / 2, h * 0.76, w * 0.75, 38, 'k', '#f0c040'); }), length - 0.1, 0.46, 0, 0.36, D / 2 - 0.055);
  k.box(M.steel, length, 0.03, D - 0.06, 0, 0.68, -0.03);
  k.box(M.steel, length, 0.03, 0.42, 0, H, -0.17);
  for (const s of [-1, 1]) k.box(M.steel, 0.03, 0.56, 0.4, s * (length / 2 - 0.015), 0.96, -0.18);
  const tilt = 0.45; k.plane(M.inGlass, length, 0.62, 0, 0.965, 0.2, -tilt).plane(M.pvc, length, 0.62, 0, 0.965, 0.198, -tilt).box(M.alu, length, 0.02, 0.02, 0, 1.235, 0.045);
  k.box(M.led, length - 0.1, 0.014, 0.03, 0, H - 0.025, 0);
  const meat = (c, c2, seed) => k.world.cached('meat' + seed, () => { const t = canvasTex(256, 256, (x) => { x.fillStyle = c; x.fillRect(0, 0, 256, 256); const q = rng(seed); for (let i = 0; i < 260; i++) { x.fillStyle = c2; x.globalAlpha = q() * 0.55; x.beginPath(); x.ellipse(q() * 256, q() * 256, q() * 9, q() * 4, q() * 3, 0, 7); x.fill(); } }); return mat('in', { map: t, roughness: 0.3, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32 }); });
  const items = [['#c98a80', '#f0d5c8', 'HAM', 6.99], ['#8d3b35', '#f2dcd0', 'SALAMI', 8.99], ['#e6cdb0', '#fff', 'TURKEY', 9.99], ['#e8b53a', '#f6d676', 'AMERICAN', 6.49], ['#f1e6c4', '#fff8e0', 'PROVOLONE', 7.99], ['#6d2a22', '#b0655a', 'ROAST BEEF', 11.99], ['#d9a08c', '#fbe9dd', 'BOLOGNA', 5.49], ['#efe2bd', '#d8c58c', 'SWISS', 8.49]];
  const n = Math.floor(length / 0.26);
  for (let j = 0; j < 2; j++) {
    const y = 0.7 + j * 0.24, z = 0.14 - j * 0.2; if (j) k.box(M.steel, length - 0.08, 0.012, 0.3, 0, y - 0.01, z - 0.03);
    for (let i = 0; i < n; i++) {
      const [c, c2, name, p] = items[(i + j * 3) % 8], m = meat(c, c2, (i + j * 3) % 8 + 1), x = -length / 2 + (i + 0.5) * length / n, sq = name === 'AMERICAN' || name === 'SWISS';
      k.box(M.steel, 0.22, 0.012, 0.24, x, y + 0.002, z - 0.03);
      if (sq) k.box(m, 0.11, 0.1, 0.19, x, y + 0.06, z - 0.04, 0, r.range(-0.1, 0.1)); else k.add(new THREE.CapsuleGeometry(0.052, 0.12, 6, 20), m, x, y + 0.062, z - 0.05, Math.PI / 2, 0, 0).cyl(m, 0.0515, 0.002, x, y + 0.062, z + 0.045, Math.PI / 2);
      for (let q = 0; q < 7; q++) sq ? k.box(m, 0.1, 0.003, 0.1, x + r.range(-0.02, 0.02), y + 0.012 + q * 0.004, z + 0.04, 0, r.range(-0.3, 0.3)) : k.cyl(m, 0.05, 0.003, x + r.range(-0.025, 0.025), y + 0.012 + q * 0.004, z + 0.035 + r.range(-0.01, 0.01), r.range(-0.05, 0.05), 0, r.range(-0.05, 0.05));
      k.plane(paper([name, '!' + p + ' LB'], { w: 192, h: 110 }), 0.085, 0.05, x, y + 0.045, z + 0.1, -0.25);
    }
  }
  // on top: scale, rolls, sandwich wrap
  const s = k.at(-length / 2 + 0.35, H + 0.015, -0.17); s.box(M.white, 0.3, 0.1, 0.3, 0, 0.05, 0).box(M.steel, 0.3, 0.012, 0.26, 0, 0.116, 0).box(M.white, 0.26, 0.12, 0.05, 0, 0.32, -0.12).box(M.steel, 0.03, 0.2, 0.03, 0, 0.2, -0.12).plane(lit('scale', '0.00 LB', ['#0a1a10', '#0a1a10'], '#5dff8a', { w: 256, h: 96, k: 1.6, f: 'k' }), 0.2, 0.07, 0, 0.32, -0.092);
  face_shelf(k, r, { x0: 0, x1: length / 2 - 0.05, y: H + 0.015, z: 0, depth: 0.34, kind: 'bread', ids: [0, 2], max: 2, gap: 0 });
}

/* ---------- flat-top, hood and prep along the wall behind the deli ---------- */
export function grill(k, { length = 2.4, hood = true }) {
  const M = k.world.M, D = 0.62; k.collide(length, D);
  k.box(M.steel, length, 0.86, D, 0, 0.45, 0).box(M.steel, length, 0.03, D + 0.02, 0, 0.9, 0);
  for (let i = 0; i < 3; i++) k.box(M.black, length / 3 - 0.03, 0.012, 0.005, (i - 1) * length / 3, 0.72, D / 2 + 0.002).box(M.alu, 0.18, 0.02, 0.03, (i - 1) * length / 3, 0.6, D / 2 + 0.015);
  const gx = -length / 4; k.box(M.steel, 1.05, 0.16, D - 0.06, gx, 0.99, 0).box(M.black, 0.98, 0.014, D - 0.14, gx, 1.075, 0);
  for (let i = 0; i < 4; i++) k.cyl(M.red, 0.022, 0.03, gx - 0.36 + i * 0.24, 0.98, D / 2 - 0.015, Math.PI / 2);
  const egg = k.world.cached('egg', () => mat('in', { color: 0xf6f2e4, roughness: 0.35 })), yolk = k.world.cached('yolk', () => mat('in', { color: 0xf0a010, roughness: 0.2 })), bacon = k.world.cached('bacon', () => mat('in', { color: 0x7a2a18, roughness: 0.35 })), bun = k.world.cached('bun', () => mat('in', { color: 0xc08a45, roughness: 0.6 }));
  for (let i = 0; i < 2; i++) k.cyl(egg, 0.055, 0.006, gx - 0.3 + i * 0.14, 1.086, 0.05 - i * 0.07).add(new THREE.SphereGeometry(0.019, 14, 8), yolk, gx - 0.3 + i * 0.14, 1.09, 0.05 - i * 0.07, 0, 0, 0, [1, 0.6, 1]);
  for (let i = 0; i < 4; i++) k.box(bacon, 0.17, 0.005, 0.024, gx + 0.08, 1.086, -0.1 + i * 0.045, 0, 0.1 * (i % 2)); 
  for (let i = 0; i < 2; i++) k.add(new THREE.SphereGeometry(0.052, 18, 10), bun, gx + 0.32, 1.086, -0.06 + i * 0.13, 0, 0, 0, [1, 0.55, 1]);
  k.box(M.steel, 0.09, 0.003, 0.12, gx + 0.3, 1.09, 0.2, 0, 0.5).box(M.black, 0.025, 0.018, 0.13, gx + 0.36, 1.1, 0.31, 0, 0.5);
  // hood, filters, and warm lamp
  if (hood) {
  k.box(M.steel, 1.25, 0.34, 0.7, gx, 2.12, 0.04).box(M.steel, 0.4, 0.75, 0.35, gx, 2.62, -0.1);
  for (let i = 0; i < 3; i++) k.box(M.black, 0.34, 0.01, 0.4, gx - 0.38 + i * 0.38, 1.948, 0.04);
  k.box(M.tube, 0.7, 0.012, 0.05, gx, 1.945, 0.3);
  }
  // prep side: slicer, sauces, toaster
  const s = k.at(length / 4 + 0.05, 0.915, 0); s.box(M.steel, 0.42, 0.09, 0.34, 0, 0.045, 0).cyl(M.steel, 0.15, 0.012, 0, 0.22, 0.02, 0, 0, Math.PI / 2, 0.15, 40).box(M.steel, 0.12, 0.2, 0.24, -0.1, 0.18, -0.02).box(M.steel, 0.02, 0.24, 0.26, 0.09, 0.2, 0, 0, 0, -0.25).cyl(M.black, 0.018, 0.09, 0.17, 0.3, 0.06);
  for (const [i, c] of ['red', 'orange', 'white', 'black', 'green'].entries()) k.add(lathe([[0.024, 0], [0.026, 0.01], [0.026, 0.13], [0.012, 0.155], [0.004, 0.19], [0.0001, 0.19]], 16), M[c], length / 2 - 0.3 + i * 0.056, 0.915, -0.18);
}

/* ---------- self-serve coffee ---------- */
export function coffee(k, { menu = true } = {}) {
  const M = k.world.M, L = 1.7; k.collide(L, 0.62);
  k.box(M.wood, L, 0.86, 0.58, 0, 0.43, 0).box(M.laminate, L, 0.04, 0.62, 0, 0.89, 0).box(M.black, 0.02, 0.8, 0.005, 0, 0.44, 0.293);
  for (let i = 0; i < 3; i++) {
    const u = k.at(-0.62 + i * 0.27, 0.91, -0.08);
    u.cyl(M.black, 0.09, 0.04, 0, 0.02, 0).add(lathe([[0.085, 0.04], [0.092, 0.06], [0.092, 0.33], [0.08, 0.37], [0.04, 0.39]], 28), M.steel).cyl(M.black, 0.045, 0.03, 0, 0.4, 0).box(M.black, 0.03, 0.04, 0.05, 0, 0.09, 0.105).box(M.red, 0.018, 0.045, 0.012, 0, 0.13, 0.12, 0.3);
    u.plane(paper([['REGULAR', 'DARK', 'DECAF'][i]], { w: 200, h: 70 }), 0.1, 0.035, 0, 0.23, 0.095);
  }
  k.box(M.black, 0.84, 0.015, 0.16, -0.35, 0.918, 0.12);
  // the blue-and-white paper cup everyone knows the shape of
  const cup = k.world.cached('cup', () => mat('in', { map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#123f8c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f1e6'; c.fillRect(0, h * 0.2, w, h * 0.6); c.strokeStyle = '#c08a3a'; c.lineWidth = 7; for (const y of [0.13, 0.87]) { c.beginPath(); for (let i = 0; i < 24; i++) { const x = i * w / 24; c.moveTo(x, h * y + 9); c.lineTo(x, h * y - 9); c.lineTo(x + 14, h * y - 9); c.lineTo(x + 14, h * y + 4); c.lineTo(x + 7, h * y + 4); } c.stroke(); } for (const x of [0.25, 0.75]) { fit(c, 'GOOD MORNING', w * x, h * 0.42, w * 0.4, 36, 'k', '#123f8c'); fit(c, 'BROOKLYN', w * x, h * 0.6, w * 0.34, 44, 'a', '#b8812f'); } }), roughness: 0.6 }));
  const cg = lathe([[0.028, 0], [0.04, 0.095]], 24), lid = M.white;
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) k.add(cg, cup, 0.3 + s * 0.1, 1.005 + i * 0.014, -0.14, Math.PI, 0, 0);
  k.add(cg, cup, 0.12, 0.93, 0.12).cyl(lid, 0.042, 0.012, 0.12, 1.03, 0.12);
  for (let i = 0; i < 14; i++) k.cyl(lid, 0.042, 0.004, 0.62, 0.915 + i * 0.007, -0.12);
  for (let i = 0; i < 4; i++) { k.box(M.black, 0.09, 0.09, 0.12, 0.36 + i * 0.1, 0.955, 0.13); for (let q = 0; q < 6; q++) k.box([M.white, M.white, M.cream, M.orange][i], 0.06, 0.004, 0.05, 0.36 + i * 0.1, 0.985 + q * 0.005, 0.13, 0.3, q * 0.4); }
  if (menu) k.plane(MENU('coffee', 'HOT COFFEE', [['Small 8 oz', '1.25'], ['Regular 12 oz', '1.75'], ['Large 16 oz', '2.25'], ['Hot Chocolate', '2.00'], ['Tea, any kind', '1.50']]), 0.9, 0.62, 0, 1.85, -0.27);
  k.plane(paper(['COFFEE REGULAR', '= MILK + 2 SUGARS']), 0.3, 0.17, 0.62, 1.42, -0.27, 0, 0, 0.04);
}

/* ---------- ATM ---------- */
export function atm(k) {
  const M = k.world.M; k.collide(0.46, 0.5);
  k.box(M.blue, 0.42, 0.95, 0.44, 0, 0.475, 0).box(M.black, 0.42, 0.34, 0.4, 0, 1.1, -0.02).box(M.blue, 0.44, 0.24, 0.32, 0, 1.42, -0.06);
  k.plane(lit('atm', 'ATM', ['#0b3f9c', '#062560'], '#fff', { w: 256, h: 128, k: 2, f: 'k' }), 0.4, 0.2, 0, 1.42, 0.102);
  k.plane(print('atmscreen', 256, 192, (c, w, h) => { c.fillStyle = '#0d47b0'; c.fillRect(0, 0, w, h); fit(c, 'WELCOME', w / 2, 50, 200, 40, 'k', '#fff'); fit(c, 'FEE $2.50', w / 2, 104, 170, 28, 'k', '#ffe04a'); fit(c, 'INSERT CARD', w / 2, 152, 200, 26, 'k', '#bfe0ff'); }, { k: 1.4 }), 0.24, 0.17, -0.02, 1.15, 0.183);
  k.box(M.alu, 0.32, 0.02, 0.2, 0, 0.95, 0.27, 0.25);
  for (let i = 0; i < 12; i++) k.box(M.steel, 0.026, 0.012, 0.022, -0.06 + (i % 3) * 0.034, 0.967 - (i / 3 | 0) * 0.007, 0.225 + (i / 3 | 0) * 0.028, 0.25);
  k.box(M.black, 0.1, 0.012, 0.01, 0.13, 1.06, 0.182).box(M.black, 0.24, 0.05, 0.01, 0, 0.8, 0.222);
}

/* ---------- ice cream chest ---------- */
export function freezer(k) {
  const M = k.world.M, L = 1.35, D = 0.66, H = 0.86, r = next(); k.collide(L, D);
  k.box(M.white, L, 0.62, D, 0, 0.37, 0).box(M.black, L - 0.06, 0.07, D - 0.06, 0, 0.035, 0);
  for (const s of [-1, 1]) k.box(M.white, L, 0.2, 0.05, 0, H - 0.1, s * (D / 2 - 0.025)).box(M.white, 0.05, 0.2, D, s * (L / 2 - 0.025), H - 0.1, 0);
  k.box(M.alu, L, 0.02, 0.03, 0, H, D / 2 - 0.015).box(M.alu, L, 0.02, 0.03, 0, H, -D / 2 + 0.015).box(M.alu, 0.03, 0.022, D, 0, H, 0);
  for (const s of [-1, 1]) k.plane(M.inGlass, L / 2 - 0.03, D - 0.05, s * L / 4, H + 0.004, 0, -Math.PI / 2);
  k.plane(print('ice', 1024, 440, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#29b2e8'); g.addColorStop(1, '#0a5cb4'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 40; i++) c.lineTo(w * i / 40, h * 0.78 + Math.sin(i * 0.9) * 26); c.lineTo(w, h); c.fill(); fit(c, 'Ice Cream', w * 0.42, h * 0.38, w * 0.7, 170, 'p', '#fff', '#0a4a94', 0.06); const q = [['#ff7ab0', 0.82], ['#ffd24a', 0.9]]; q.forEach(([a, x]) => { c.fillStyle = a; c.beginPath(); c.roundRect(w * x - 34, h * 0.14, 68, 190, 34); c.fill(); c.fillStyle = '#d9b27a'; c.fillRect(w * x - 9, h * 0.14 + 190, 18, 60); }); }), L - 0.02, 0.6, 0, 0.37, D / 2 + 0.002);
  for (let i = 0; i < 40; i++) k.stock('bar', i, 'led', -L / 2 + 0.12 + (i % 10) * 0.123, 0.72 + r() * 0.03, -0.2 + (i / 10 | 0) * 0.13, -1.45, r.range(-0.4, 0.4), 0);
}

/* ---------- small things that make it a bodega ---------- */
export function chipRack(k) {
  const M = k.world.M, r = next(); k.collide(0.8, 0.42);
  for (const s of [-1, 1]) k.box(M.black, 0.02, 1.75, 0.02, s * 0.38, 0.875, -0.16).box(M.black, 0.02, 0.02, 0.4, s * 0.38, 0.01, 0);
  k.plane(lit('snacks', 'STOOP CHIPS', ['#c2101a', '#8d0a12'], '#ffd52e', { w: 512, h: 128, k: 0.25, f: 'b' }), 0.78, 0.2, 0, 1.76, -0.13);
  for (let j = 0; j < 5; j++) { const y = 0.12 + j * 0.32; k.box(M.black, 0.76, 0.008, 0.3, 0, y, 0, 0.12).box(M.black, 0.76, 0.05, 0.006, 0, y + 0.01, 0.15); face_shelf(k, r, { x0: -0.37, x1: 0.37, y: y + 0.005, z: 0.13, depth: 0.28, kind: 'bag', ids: [j * 2, j * 2 + 1], run: 2, tilt: -0.15, gap: 0.03 }); }
}
export function stack(k, { kind = 'carton', ids = [0], nx = 2, ny = 3, nz = 1 }) {
  const [w, h, d] = DIM[kind], r = next(); k.collide(nx * w + 0.04, nz * d + 0.04);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) k.stock(kind, ids[(x + y) % ids.length], 'no', (x - (nx - 1) / 2) * (w + 0.006) + r.range(-0.006, 0.006), y * h, (z - (nz - 1) / 2) * (d + 0.006), 0, r.range(-0.025, 0.025), 0);
}
export function baskets(k) { const M = k.world.M; for (let i = 0; i < 7; i++) { const y = 0.02 + i * 0.045; k.add(merge([boxGeo(0.42, 0.2, 0.008).translate(0, 0.1, 0.14), boxGeo(0.42, 0.2, 0.008).translate(0, 0.1, -0.14), boxGeo(0.008, 0.2, 0.28).translate(0.21, 0.1, 0), boxGeo(0.008, 0.2, 0.28).translate(-0.21, 0.1, 0), boxGeo(0.42, 0.008, 0.28)]), M.red, 0, y, 0, 0, 0.02 * (i % 3)); } k.box(M.black, 0.4, 0.015, 0.015, 0, 0.5, 0.08); k.collide(0.44, 0.3); }
export function milkCrate(k, color = 'blue', zone = 'in') {
  const M = k.world.M, C = zone === 'in' ? M[color] : M[{ blue: 'oBlue', red: 'oRed', green: 'oGreen' }[color]], s = 0.31;
  for (const [x, z, w, d] of [[0, s / 2, s, 0.012], [0, -s / 2, s, 0.012], [s / 2, 0, 0.012, s], [-s / 2, 0, 0.012, s]]) { for (const y of [0.02, 0.14, 0.26]) k.box(C, w, 0.035, d, x, y, z); for (let i = 0; i < 6; i++) k.box(C, w > d ? 0.016 : d, 0.27, w > d ? d : 0.016, w > d ? -s / 2 + 0.01 + i * (s - 0.02) / 5 : x, 0.14, w > d ? z : -s / 2 + 0.01 + i * (s - 0.02) / 5); }
  k.box(C, s, 0.012, s, 0, 0.01, 0);
}
export function mirror(k) { const M = k.world.M; const g = new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, 0.78); g.rotateX(Math.PI / 2); g.translate(0, 0, -0.3); k.add(g, k.world.cached('mirror', () => mat('in', { color: 0xf0f2f4, metalness: 1, roughness: 0.03 }))); k.add(new THREE.TorusGeometry(0.297, 0.012, 8, 40), M.black); }
export function cctv(k) { const M = k.world.M; k.cyl(M.white, 0.07, 0.03, 0, -0.015, 0).add(new THREE.SphereGeometry(0.055, 20, 12, 0, 7, Math.PI / 2, Math.PI / 2), k.world.cached('dome', () => mat('in', { color: 0x050506, roughness: 0.04 })), 0, -0.03, 0); }

/* ---------- produce and flowers for the sidewalk stand ---------- */
const PRODUCE = {
  orange: [0xe8780c, 0.04, 0.5], lemon: [0xf0cc1c, 0.03, 0.42], lime: [0x4f8f1c, 0.028, 0.4], apple: [0x9c1016, 0.038, 0.22], green: [0x86a82a, 0.038, 0.24], avocado: [0x2a3a16, 0.038, 0.6], mango: [0xd98a22, 0.045, 0.38], tomato: [0xc41c10, 0.036, 0.2], onion: [0xb0713a, 0.04, 0.35], potato: [0x8a6a42, 0.042, 0.9],
};
export function produce(k, { items, zone = 'out' }) {
  const M = k.world.M, r = next(), L = items.length / 2 * 0.52; k.collide(L, 1.05);
  for (let j = 0; j < 2; j++) for (let i = 0; i < items.length / 2; i++) {
    const it = items[j * items.length / 2 + i], q = k.at(-L / 2 + (i + 0.5) * 0.52, 0.62 + j * 0.24, 0.24 - j * 0.46, 0.32, 0, 0);
    q.box(M.oWood, 0.5, 0.012, 0.44, 0, 0, 0); for (const [x, z, w, d] of [[0, 0.22, 0.5, 0.014], [0, -0.22, 0.5, 0.014], [0.25, 0, 0.014, 0.45], [-0.25, 0, 0.014, 0.45]]) q.box(M.oWood, w, 0.11, d, x, 0.05, z);
    if (it === 'banana' || it === 'plantain') {
      const m = k.world.cached(it, () => mat('out', { color: it === 'banana' ? 0xe8bd22 : 0x53752a, roughness: 0.42 })), g = k.world.cached('bgeo', () => { const t = tube([[-0.09, 0, 0], [-0.05, 0.022, 0], [0, 0.032, 0], [0.05, 0.022, 0], [0.09, -0.004, 0]], 0.017, 16, 7); const p = t.attributes.position; for (let a = 0; a < p.count; a++) { const u = Math.abs(p.getX(a)) / 0.095; const s = 1 - 0.65 * u ** 5; p.setZ(a, p.getZ(a) * s); } t.computeVertexNormals(); return t; });
      for (let n = 0; n < 44; n++) q.add(g, m, r.range(-0.13, 0.13), 0.03 + (n / 44) * 0.09, r.range(-0.16, 0.16), r.range(-0.3, 0.3), r.range(-0.4, 0.4) + (n % 3 === 0 ? 1.5 : 0), 0);
    } else {
      const [c, rad, ro] = PRODUCE[it], n = Math.floor(0.46 / (rad * 2.02)), n2 = Math.floor(0.4 / (rad * 1.95)), ms = [];
      for (let l = 0; l < 3; l++) for (let a = 0; a < n - l; a++) for (let b = 0; b < n2 - l; b++) if (l < 2 || r() > 0.3) ms.push(q.m.clone().multiply(xf((a - (n - l - 1) / 2) * rad * 2.02 + r.range(-0.003, 0.003), rad + 0.008 + l * rad * 1.45, (b - (n2 - l - 1) / 2) * rad * 1.98, r() * 6, r() * 6, r() * 6, [1, it === 'lemon' || it === 'mango' || it === 'avocado' || it === 'potato' ? 1.22 : 0.94, 1])));
      const im = new THREE.InstancedMesh(k.world.cached('sph' + rad, () => new THREE.SphereGeometry(rad, 18, 12)), k.world.cached('pr' + it, () => { const t = k.world.M.sets.stone; return mat('out', { color: c, roughness: ro, normalMap: t.normalMap, normal: 0.12 }); }), ms.length), col = new THREE.Color();
      ms.forEach((m, a) => { im.setMatrixAt(a, m); im.setColorAt(a, col.setHSL(0.08 * r(), 0.15, r.range(0.75, 1))); }); im.castShadow = im.receiveShadow = true; k.world.scene.add(im);
    }
    q.plane(paper([it === 'green' ? 'APPLES' : it.toUpperCase() + (it.endsWith('o') && it !== 'avocado' ? 'ES' : 'S'), '!' + r.pick(['2 / $1', '3 / $2', '99¢ LB', '$1.49 LB', '4 / $1'])], { bg: '#fff9d8', w: 256, h: 170 }, 'out'), 0.17, 0.11, 0.08, 0.16, -0.2, -0.2);
  }
  for (const s of [-1, 0, 1]) k.box(M.oWood, 0.05, 0.6, 0.05, s * (L / 2 - 0.05), 0.3, 0.38).box(M.oWood, 0.05, 0.84, 0.05, s * (L / 2 - 0.05), 0.42, -0.38);
  k.plane(k.world.cached('skirt', () => mat('out', { ...k.world.M.sets.fabric, color: 0x1d5a34, side: 2 }, { grime: 0.3, foot: 0.4 })), L, 0.5, 0, 0.3, 0.41);
}
export function flowers(k, { n = 6 }) {
  const M = k.world.M, r = next(), cols = [0xc4122a, 0xf2c21c, 0xf4f0e8, 0xe86a9a, 0xe8701c, 0x8a3ab8]; k.collide(n * 0.27, 0.6);
  const petal = k.world.cached('petal', () => { const gs = []; for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(0.02 - l * 0.004, 7, 5); g.scale(1, 0.28, 0.8); g.applyMatrix4(xf(0.017 - l * 0.004, 0, 0, 0, 0, 0.35 + l * 0.45)); g.applyMatrix4(xf(0, l * 0.006, 0, 0, i * 1.047 + l * 0.5, 0)); gs.push(g); } return merge(gs); });
  const leaf = k.world.cached('leafm', () => mat('out', { color: 0x2c5a20, roughness: 0.6, side: 2 })), leafG = k.world.cached('leafg', () => { const g = new THREE.CircleGeometry(0.035, 7); g.scale(0.45, 1.5, 1); return g; });
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.26, z = 0.14 - j * 0.28, y = j * 0.2; if (j) k.box(M.oWood, 0.27, 0.2, 0.27, x, 0.1, z);
    k.add(lathe([[0.085, 0], [0.11, 0.24], [0.115, 0.245], [0.108, 0.235]], 20), M.oBlue, x, y, z);
    const c = cols[(i * 2 + j) % 6], m = k.world.cached('fl' + c, () => mat('out', { color: c, roughness: 0.65 }));
    for (let q = 0; q < 13; q++) { const a = q * 2.4, R = Math.sqrt(q / 13) * 0.13, h = y + 0.42 + (0.13 - R) * 0.5 + r() * 0.03; k.add(petal, m, x + Math.cos(a) * R, h, z + Math.sin(a) * R, Math.sin(a) * R * 5, 0, -Math.cos(a) * R * 5, 1.25); k.cyl(leaf, 0.0025, 0.3, x + Math.cos(a) * R * 0.7, h - 0.15, z + Math.sin(a) * R * 0.7, 0, 0, 0, 0.0025, 5); k.add(leafG, leaf, x + Math.cos(a) * R * 1.1, h - 0.09, z + Math.sin(a) * R * 1.1, r.range(-0.6, 0.6), r() * 6, r.range(-0.5, 0.5)); }
    if (j === 0 && i % 2) k.plane(paper(['ROSES', '!$10'], { w: 200, h: 140 }, 'out'), 0.1, 0.07, x, y + 0.14, z + 0.112);
  }
}

/* ---------- the cat: a signed-distance sculpt, meshed once, with shell fur ---------- */
export function cat(k) {
  const smin = (a, b, q) => { const h = clamp(0.5 + 0.5 * (b - a) / q); return b + (a - b) * h - q * h * (1 - h); };
  const ell = (x, y, z, a, b, c, X, Y, Z) => { const p = (x - a) / X, q = (y - b) / Y, s = (z - c) / Z, k0 = Math.hypot(p, q, s), k1 = Math.hypot(p / X, q / Y, s / Z); return k0 * (k0 - 1) / (k1 || 1e-6); };
  const cap = (x, y, z, a, b, r0) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], h = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - r0; };
  const f = (x, y, z) => {
    let d = ell(x, y, z, 0, 0.095, -0.03, 0.098, 0.098, 0.17); const s = Math.abs(x);
    d = smin(d, ell(s, y, z, 0.06, 0.07, -0.1, 0.06, 0.078, 0.085), 0.04); d = smin(d, ell(x, y, z, 0, 0.105, 0.1, 0.074, 0.088, 0.075), 0.05);
    d = smin(d, ell(x, y, z, 0, 0.192, 0.165, 0.058, 0.05, 0.053), 0.03); d = smin(d, ell(s, y, z, 0.021, 0.178, 0.198, 0.027, 0.022, 0.026), 0.018); d = smin(d, ell(x, y, z, 0, 0.187, 0.216, 0.011, 0.009, 0.01), 0.008);
    d = smin(d, ell(s + (y - 0.24) * 0.25, y, z, 0.035, 0.24, 0.153, 0.021, 0.036, 0.011), 0.012);
    d = smin(d, cap(s, y, z, [0.036, 0.022, 0.1], [0.034, 0.018, 0.19], 0.02), 0.025);
    const T = [[0.03, 0.04, -0.17], [0.1, 0.026, -0.15], [0.125, 0.023, -0.05], [0.115, 0.022, 0.05]]; for (let i = 0; i < 3; i++) d = smin(d, cap(x, y, z, T[i], T[i + 1], 0.019 - i * 0.002), 0.02);
    return Math.max(d, 0.001 - y);
  };
  // surface nets
  const st = 0.0065, o = [-0.14, -0.012, -0.24], N = [46, 46, 76], id = (a, b, c) => a + N[0] * (b + N[1] * c), V = new Float32Array(N[0] * N[1] * N[2]);
  for (let c = 0; c < N[2]; c++) for (let b = 0; b < N[1]; b++) for (let a = 0; a < N[0]; a++) V[id(a, b, c)] = f(o[0] + a * st, o[1] + b * st, o[2] + c * st);
  const vi = new Int32Array(V.length).fill(-1), P = [], I = [];
  for (let c = 0; c < N[2] - 1; c++) for (let b = 0; b < N[1] - 1; b++) for (let a = 0; a < N[0] - 1; a++) {
    let n = 0, X = 0, Y = 0, Z = 0;
    for (let e = 0; e < 8; e++) for (const ax of [1, 2, 4]) if (!(e & ax)) { const e2 = e | ax, v0 = V[id(a + (e & 1), b + (e >> 1 & 1), c + (e >> 2))], v1 = V[id(a + (e2 & 1), b + (e2 >> 1 & 1), c + (e2 >> 2))]; if ((v0 < 0) !== (v1 < 0)) { const t = v0 / (v0 - v1); X += (e & 1) + (ax === 1 ? t : 0); Y += (e >> 1 & 1) + (ax === 2 ? t : 0); Z += (e >> 2) + (ax === 4 ? t : 0); n++; } }
    if (n) { vi[id(a, b, c)] = P.length / 3; P.push(o[0] + (a + X / n) * st, o[1] + (b + Y / n) * st, o[2] + (c + Z / n) * st); }
  }
  for (let c = 1; c < N[2] - 1; c++) for (let b = 1; b < N[1] - 1; b++) for (let a = 1; a < N[0] - 1; a++) {
    const v = V[id(a, b, c)] < 0; const quad = (p, q, r, s, flip) => { const [A, B, C, D] = [vi[p], vi[q], vi[r], vi[s]]; flip ? I.push(A, B, C, A, C, D) : I.push(A, C, B, A, D, C); };
    if (v !== V[id(a + 1, b, c)] < 0) quad(id(a, b - 1, c - 1), id(a, b, c - 1), id(a, b, c), id(a, b - 1, c), v);
    if (v !== V[id(a, b + 1, c)] < 0) quad(id(a - 1, b, c - 1), id(a - 1, b, c), id(a, b, c), id(a, b, c - 1), v);
    if (v !== V[id(a, b, c + 1)] < 0) quad(id(a - 1, b - 1, c), id(a, b - 1, c), id(a, b, c), id(a - 1, b, c), v);
  }
  const g = new THREE.BufferGeometry(), C = [], Nn = []; g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const n3 = (x, y, z) => Math.sin(x * 61 + Math.sin(z * 37) * 2) * Math.sin(y * 53 + x * 23) * 0.5;
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]], e = 0.002, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; Nn.push(gx / l, gy / l, gz / l);
    const head = z > 0.12 && y > 0.14, str = head ? Math.sin(x * 210) * smooth(0.2, 0.235, y) : Math.sin(z * 135 + n3(x, y, z) * 2.4 + y * 14), t = smooth(0.05, 0.75, str) * smooth(0.04, 0.09, y);
    let c = [0.62 - t * 0.33, 0.30 - t * 0.19, 0.105 - t * 0.075];
    const wh = Math.max(smooth(0.185, 0.17, y) * smooth(0.17, 0.2, z) * (head ? 1 : 0), smooth(0.13, 0.165, z) * smooth(0.05, 0.03, y), smooth(0.13, 0.17, z) * smooth(0.155, 0.12, y)); c = c.map((q, j) => q + ([0.82, 0.78, 0.70][j] - q) * wh); C.push(...c);
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const cat = new THREE.Group(), m = mat('in', { vertexColors: true, roughness: 0.85 }), SH = 16, prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { prev(s); // instanced shells pushed out along the normal; each keeps fewer hairs
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vL;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vL=float(gl_InstanceID)/${SH - 1}.; transformed+=normal*vL*mix(.0035,.0085,smoothstep(.2,.12,position.y))+vec3(0.,-.0035*vL*vL,-.004*vL*vL);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vL;\nfloat h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 q_=vO*vec3(900.,900.,620.); if(vL>0.&&h3(floor(q_))<vL*.95+.02) discard; diffuseColor.rgb*=mix(.42,1.12,vL)*(.85+.3*h3(floor(q_)+3.));'); };
  m.customProgramCacheKey = () => 'cat';
  const im = new THREE.InstancedMesh(g, m, SH); for (let i = 0; i < SH; i++) im.setMatrixAt(i, new THREE.Matrix4()); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; cat.add(im);
  const dark = mat('in', { color: 0x1a0c08, roughness: 0.4 }), pink = mat('in', { color: 0xb8605a, roughness: 0.4 }), wh = mat('in', { color: 0xeeeeee, roughness: 0.4 });
  const add = (geo, mm, ...t) => { const q = new THREE.Mesh(geo, mm); q.applyMatrix4(xf(...t)); cat.add(q); };
  for (const s of [-1, 1]) { add(tube([[-0.0135, 0.003, -0.004], [-0.007, -0.003, 0.002], [0.002, -0.004, 0.004], [0.0125, 0.003, 0.001]], 0.0017, 14, 6), dark, s * 0.026, 0.203, 0.2175, 0, s * 0.42, 0); for (let i = 0; i < 4; i++) add(tube([[0, 0, 0], [s * 0.035, 0.004 - i * 0.004, 0.004], [s * 0.072, 0.003 - i * 0.009, -0.008]], 0.00035, 8, 3), wh, s * 0.022, 0.181 - i * 0.003, 0.226); }
  add(new THREE.SphereGeometry(0.0065, 12, 8), pink, 0, 0.1885, 0.2275, 0, 0, 0, [1.15, 0.75, 0.7]);
  k.object(cat); k.world.cat = cat;
  k.world.interact.push({ p: k.point(0, 0.15, 0.05), label: 'cat', use(w) { w.audio.purr(); w.petT = 3; w.toast('Purrs. The bodega cat approves.'); } });
}

import * as THREE from 'three';
import { Kit, xf, planeGeo, boxGeo, merge, rng, tube } from './util.js';
import { mat, glow } from './materials.js';
import { LAYOUT } from './layout.js';
import { paper, neonText, neon, MENU, print, lit } from './signs.js';
import { fit } from './products.js';
import { produce, flowers, milkCrate } from './fixtures.js';

export const ROOM = { x0: -4, x1: 4, z0: -12, z1: 0, h: 3 };

export function buildStore(w) {
  const M = w.M, k = new Kit(w, new THREE.Matrix4()), T = Math.PI / 2;
  // floor and ceiling
  k.add(planeGeo(8, 12, true), M.floor, 0, 0.01, -6, -T).add(planeGeo(8, 12.2, true), M.ceil, 0, 3, -6, T);
  k.box(M.black, 8.5, 0.02, 12.6, 0, 3.08, -6);
  // interior wall skins: left, back, right (window), front (door and window)
  k.box(M.wall, 0.1, 3, 12, -4.05, 1.5, -6).box(M.wall, 8.2, 3, 0.1, 0, 1.5, -12.05);
  k.box(M.wall, 0.1, 3, 8.8, 4.05, 1.5, -7.6).box(M.wall, 0.1, 0.62, 2.9, 4.05, 0.31, -1.75).box(M.wall, 0.1, 0.45, 2.9, 4.05, 2.775, -1.75).box(M.wall, 0.1, 3, 0.3, 4.05, 1.5, -0.15);
  k.box(M.wall, 3.9, 0.5, 0.1, -2.05, 0.25, 0.05).box(M.wall, 2.9, 0.5, 0.1, 2.55, 0.25, 0.05).box(M.wall, 8, 0.45, 0.1, 0, 2.775, 0.05);
  k.box(M.subway, 0.012, 2.2, 3.15, -3.994, 1.7, -5.17);
  for (const [a, b, c, d] of [[-4, -12, 0.02, 12], [4, -12, 0.02, 3]]) k.box(M.black, 0.02, 0.1, d, a - Math.sign(a) * 0.01, 0.05, b + d / 2);
  k.box(M.black, 8, 0.1, 0.02, 0, 0.05, -11.99);
  // lay-in fluorescent troffers on the ceiling grid; one tube has given up
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const x = -2.44 + i * 2.44 + 0.305, z = -1.83 - j * 2.74, q = k.at(x, 2.992, z);
    q.box(M.white, 0.61, 0.012, 1.22, 0, 0.004, 0);
    q.plane(i === 1 && j === 3 ? w.cached('dim', () => glow(0xfff0d8, 0.9)) : M.tube, 0.53, 1.14, 0, -0.004, 0, T);
    for (let n = 0; n < 9; n++) q.box(M.white, 0.53, 0.012, 0.004, 0, -0.008, -0.5 + n * 0.125);
  }
  for (const [x, z] of [[-1.2, -3.4], [1.3, -9.6]]) { const q = k.at(x, 2.995, z); q.box(M.white, 0.6, 0.01, 0.6); for (let i = 1; i < 6; i++) q.box(M.black, 0.6 - i * 0.09, 0.012, 0.012, 0, 0, i * 0.045).box(M.black, 0.6 - i * 0.09, 0.012, 0.012, 0, 0, -i * 0.045); }
  const stain = w.cached('stain', () => mat('in', { color: 0x7a5a2a, transparent: true, opacity: 0.35, alphaMap: spot(), roughness: 1, depthWrite: false })); stain.userData.noShadow = true;
  k.plane(stain, 0.9, 0.7, 2.6, 2.996, -6.2, T).plane(stain, 0.5, 0.6, -1.9, 2.996, -9.5, T);
  // conduit runs, exit sign, extinguisher
  k.cyl(M.alu, 0.012, 11.8, -3.96, 2.9, -6, T).cyl(M.white, 0.02, 7.8, 0, 2.93, -11.95, 0, 0, T);
  k.plane(lit('exit', 'EXIT', ['#1a0505', '#1a0505'], '#ff2a1a', { w: 256, h: 128, k: 3, f: 'k' }), 0.34, 0.17, 0.6, 2.72, -0.01, 0, Math.PI).box(M.white, 0.37, 0.2, 0.05, 0.6, 2.72, 0.02);
  k.cyl(M.red, 0.065, 0.42, -3.88, 0.95, -10.1).cyl(M.black, 0.03, 0.06, -3.88, 1.2, -10.1);
  // storage door at the back
  k.box(M.alu, 0.98, 2.12, 0.05, -2.95, 1.06, -11.98).box(M.cream, 0.88, 2.05, 0.06, -2.95, 1.025, -11.97).box(M.steel, 0.86, 0.25, 0.004, -2.95, 0.17, -11.938).cyl(M.alu, 0.028, 0.06, -2.6, 1, -11.92, T);
  k.plane(paper(['EMPLOYEES', 'ONLY', '!NO BATHROOM']), 0.36, 0.24, -2.95, 1.55, -11.936, 0, 0, 0.02);
  // menu boards over the deli
  const menu = [['sand', 'HOT SANDWICHES', [['Bacon Egg & Cheese', '5.50'], ['Sausage Egg & Cheese', '5.50'], ['Chopped Cheese', '8.00'], ['Philly Steak Hero', '10.50'], ['Chicken Cutlet Hero', '9.50'], ['Western Omelette', '7.00']]], ['cold', 'COLD CUTS', [['Turkey & Swiss', '8.50'], ['Ham & American', '7.50'], ['Italian Combo', '10.00'], ['Tuna Salad', '7.50'], ['BLT on a Roll', '6.50'], ['Veggie Wrap', '8.00']]], ['side', 'SIDES & EXTRAS', [['Home Fries', '3.50'], ['French Fries', '4.00'], ['Mozzarella Sticks', '5.00'], ['Onion Rings', '4.50'], ['Avocado', '+2.00'], ['Extra Cheese', '+1.00']]]];
  menu.forEach((m, i) => { const z = -4.18 - i * 0.98, q = k.at(-2.75, 2.62, z, 0, T, 0); q.box(M.black, 0.96, 0.68, 0.05).plane(MENU(...m), 0.92, 0.64, 0, 0, 0.027); for (const s of [-0.4, 0.4]) q.cyl(M.alu, 0.004, 0.1, s, 0.36, 0); });
  k.plane(paper(['SALT PEPPER', '!KETCHUP ?', 'SAY IT FIRST'], { bg: '#fff36b' }), 0.3, 0.22, -3.985, 1.75, -6.35, 0, T);
  for (const [t, x, y, z, ry, s, o] of [[['PLEASE CLOSE', '!THE DOOR'], 3.225, 1.62, -7.86, -T, 0.24], [['LOOSE EGGS', '!50¢ EACH'], -1.9, 1.75, -11.99, 0, 0.32], [['!SMILE', 'YOU’RE ON', 'CAMERA'], -3.99, 1.9, -10.3, T, 0.34], [['HUNGRY?', '!CHOPPED CHEESE', '$8'], -3.99, 2.35, -9.15, T, 0.42]]) k.plane(paper(t, o), s, s * 0.66, x, y, z, 0, ry, 0.02);
  // no-man's-land behind the counter
  w.colliders.push({ x0: -4, x1: -1.95, z0: -1.32, z1: -1.25 }, { x0: -4, x1: -1.95, z0: -6.65, z1: -6.6 });
  k.box(M.wood, 1.35, 0.95, 0.03, -3.3, 0.48, -1.28);
  // walls as colliders
  w.colliders.push({ x0: -4.3, x1: -4, z0: -12.3, z1: 0.25 }, { x0: 4, x1: 4.3, z0: -12.3, z1: 0.25 }, { x0: -4.3, x1: 4.3, z0: -12.3, z1: -12 }, { x0: -4.3, x1: 0.1, z0: 0, z1: 0.25 }, { x0: 1.1, x1: 4.3, z0: 0, z1: 0.25 });

  for (const i of LAYOUT) i.f(k.at(i.x, i.y || 0, i.z, 0, i.r || 0, 0), i.o);
  shopfront(w, k);
}

const spot = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, '#555'); g.addColorStop(0.75, '#777'); g.addColorStop(0.9, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 52 + Math.sin(a * 3) * 7 + Math.sin(a * 7) * 3; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); return new THREE.CanvasTexture(c); };

const NAME = 'LUCKY STAR';
function awning(w, k, L, main) {
  const M = w.M, D = 1.15, y0 = 3.42, y1 = 2.72, S = Math.hypot(D, y0 - y1), a = Math.atan2(y0 - y1, D);
  const top = print('awn' + L, 2048, Math.round(2048 * S / L), (c, W, H) => {
    c.fillStyle = '#d99a06'; c.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(60,35,0,${r() * 0.07})`; const x = r() * W; c.fillRect(x, 0, r() * 10, H * (0.4 + r() * 0.6)); }
    if (main) { fit(c, NAME, W * 0.29, H * 0.5, W * 0.4, H * 0.82, 'k', '#a80f16', '#fff3cf', 0.035); fit(c, 'DELI & GROCERY', W * 0.72, H * 0.38, W * 0.38, H * 0.5, 'k', '#0d3d22'); fit(c, 'OPEN 24 HOURS  ·  BROOKLYN, N.Y.', W * 0.72, H * 0.76, W * 0.38, H * 0.2, 'k', '#a80f16'); } else fit(c, 'DELI & GROCERY', W / 2, H * 0.5, W * 0.8, H * 0.6, 'k', '#a80f16', '#fff3cf', 0.035);
  }, { zone: 'out', roughness: 0.6, side: 2 });
  const val = print('val' + L, 2048, Math.round(2048 * 0.3 / L), (c, W, H) => { c.fillStyle = '#a80f16'; c.fillRect(0, 0, W, H); fit(c, main ? 'COLD BEER  ★  HOT COFFEE  ★  BACON EGG & CHEESE  ★  LOTTO  ★  ATM  ★  EBT  ★  FLOWERS  ★  ICE' : 'SANDWICHES  ★  COLD SODA  ★  CIGARS', W / 2, H * 0.53, W * 0.96, H * 0.55, 'k', '#fff3cf'); }, { zone: 'out', roughness: 0.6, side: 2 });
  for (const m of [top, val]) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.userData.noShadow = false; w.night.push((n) => (m.emissiveIntensity = n * 0.33)); }
  k.plane(top, L, S, 0, (y0 + y1) / 2, D / 2, -(T0 - a)).plane(val, L, 0.3, 0, y1 - 0.15, D);
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, y1 - 0.3, 0, 0, y1 - 0.3, D, 0, y1, D, 0, y0, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); k.add(g, w.cached('awnside', () => mat('out', { ...M.sets.fabric, color: 0xa80f16, side: 2 })), s * L / 2, 0, 0); }
  for (let i = 0; i <= 4; i++) { const x = -L / 2 + 0.03 + i * (L - 0.06) / 4; k.box(M.iron, 0.025, 0.025, D, x, y1 - 0.28, D / 2).box(M.iron, 0.02, 0.02, S, x, (y0 + y1) / 2 - 0.03, D / 2, a); }
}
const T0 = Math.PI / 2;

function shopfront(w, k) {
  const M = w.M, T = T0;
  // window walls: painted bulkhead, aluminium frames, glass
  const bay = (q, L, y0 = 0.5, y1 = 2.55, n = 3) => {
    q.box(M.alu, L, 0.05, 0.12, 0, y0 + 0.025, 0).box(M.alu, L, 0.05, 0.12, 0, y1 - 0.025, 0);
    for (let i = 0; i <= n; i++) q.box(M.alu, 0.05, y1 - y0, 0.12, -L / 2 + 0.025 + i * (L - 0.05) / n, (y0 + y1) / 2, 0);
    q.plane(M.outGlass, L, y1 - y0, 0, (y0 + y1) / 2, 0.012).plane(M.inGlass, L, y1 - y0, 0, (y0 + y1) / 2, -0.012, 0, Math.PI);
  };
  const f1 = k.at(-1.95, 0, 0.13), f2 = k.at(2.55, 0, 0.13), s1 = k.at(4.13, 0, -1.75, 0, T, 0);
  bay(f1, 4.1); bay(f2, 2.9, 0.5, 2.55, 2); bay(s1, 2.9, 0.62, 2.55, 2);
  k.box(M.brickPaint, 4.35, 0.5, 0.16, -2.07, 0.25, 0.17).box(M.brickPaint, 3.15, 0.5, 0.16, 2.67, 0.25, 0.17).box(M.limestone, 4.4, 0.05, 0.2, -2.07, 0.5, 0.18).box(M.limestone, 3.2, 0.05, 0.2, 2.7, 0.5, 0.18);
  k.box(M.brickPaint, 0.16, 0.62, 3.1, 4.17, 0.31, -1.75);
  // door
  k.box(M.alu, 0.06, 2.32, 0.14, 0.1, 1.16, 0.13).box(M.alu, 0.06, 2.32, 0.14, 1.1, 1.16, 0.13).box(M.alu, 1.06, 0.06, 0.14, 0.6, 2.32, 0.13).plane(M.outGlass, 1, 0.2, 0.6, 2.45, 0.14).box(M.alu, 1.06, 0.05, 0.14, 0.6, 2.55, 0.13).box(M.steel, 1, 0.012, 0.3, 0.6, 0.012, 0.12);
  const door = new THREE.Group(), W = 0.93, H = 2.24;
  const fr = new THREE.Mesh(merge([[0.09, H, 0.045, 0.045, 0], [0.09, H, 0.045, W - 0.045, 0], [W, 0.1, 0.045, W / 2, H / 2 - 0.05], [W, 0.26, 0.045, W / 2, -H / 2 + 0.13]].map(([a, b, c, x, y]) => boxGeo(a, b, c).translate(x, y, 0))), M.alu); fr.castShadow = fr.receiveShadow = true;
  const bar = new THREE.Mesh(tube([[W - 0.06, -0.3, 0.02], [W - 0.06, -0.28, 0.07], [W - 0.06, 0.28, 0.07], [W - 0.06, 0.3, 0.02]], 0.012, 20), M.steel);
  const p1 = new THREE.Mesh(planeGeo(W - 0.18, H - 0.36), M.outGlass), p2 = new THREE.Mesh(planeGeo(W - 0.18, H - 0.36), M.inGlass); p1.position.set(W / 2, 0.08, 0.008); p2.position.set(W / 2, 0.08, -0.008); p2.rotation.y = Math.PI; p1.renderOrder = p2.renderOrder = 6;
  const st = (m, a, b, x, y) => { const q = new THREE.Mesh(planeGeo(a, b), m); q.position.set(x, y, 0.012); door.add(q); };
  st(paper(['PULL'], { bg: '#111', ink: '#fff', w: 200, h: 80, f: 'k' }, 'out'), 0.14, 0.05, W - 0.2, -0.1); st(paper(['OPEN', '!24 HOURS', '7 DAYS'], { f: 'k' }, 'out'), 0.26, 0.2, W / 2, 0.55); st(paper(['WE ACCEPT', '!EBT · SNAP', 'CREDIT · DEBIT'], { bg: '#dff0ff', hi: '#0f4fa8', f: 'k' }, 'out'), 0.24, 0.16, W / 2, 0.28); st(paper(['NO', 'SMOKING'], { bg: '#c0141c', ink: '#fff', w: 200, h: 160, f: 'k' }, 'out'), 0.11, 0.09, 0.2, -0.55);
  door.add(fr, bar, p1, p2); k.object(door, 0.135, 1.14, 0.13); w.door = { node: door, open: 0, p: new THREE.Vector3(0.6, 0, 0.13) };
  // neon and window clutter, readable from the street
  const hang = (m, a, b, x, y, z = 0.03, ry = 0) => k.plane(m, a, b, x, y, z, 0, ry);
  hang(neon('open', 640, 320, (c, W2, H2, pen) => { pen('#1f7bff', (q) => { q.beginPath(); q.ellipse(W2 / 2, H2 / 2, W2 * 0.42, H2 * 0.36, 0, 0, 7); q.stroke(); }); c.font = '130px "Archivo Black"'; pen('#ff2418', (q) => q.strokeText('OPEN', W2 / 2, H2 / 2 + 6)); }), 0.95, 0.475, -1.0, 1.95);
  hang(neonText('COLD BEER', '#ffb21a', 'p'), 1.15, 0.46, -2.35, 2.05); hang(neonText('ATM', '#21ff6a'), 0.6, 0.24, 1.55, 2.1); hang(neonText('LOTTO', '#ff2fa8'), 0.8, 0.32, 3.1, 2.1); hang(neonText('COFFEE', '#ff5a1a', 'p'), 1.0, 0.4, 4.03, 2.0, -1.0, T); hang(neonText('DELI', '#21c8ff'), 0.8, 0.32, 4.03, 2.0, -2.45, T);
  // programmable LED rope around the glass
  for (const [x0, x1] of [[-3.95, 0.05], [1.15, 3.95]]) { const L = x1 - x0, x = (x0 + x1) / 2, m = w.cached('rope', () => glow(0xff2a10, 3)); k.box(m, L, 0.014, 0.014, x, 2.47, 0.03).box(m, L, 0.014, 0.014, x, 0.6, 0.03).box(m, 0.014, 1.87, 0.014, x0 + 0.04, 1.53, 0.03).box(m, 0.014, 1.87, 0.014, x1 - 0.04, 1.53, 0.03); }
  const poster = (key, a, b, t, u, f) => print('po' + key, 256, 360, (c, W2, H2) => { const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W2, H2); t.forEach((s, i) => fit(c, s, W2 / 2, H2 * (0.2 + i * 0.18), W2 * 0.86, 64, f || 'b', i % 2 ? '#ffe04a' : '#fff', '#0008')); fit(c, u, W2 / 2, H2 * 0.9, W2 * 0.8, 40, 'k', '#fff'); }, { zone: 'out', roughness: 0.3, side: 2 });
  [['a', '#c2101a', '#5a060a', ['BRIDGE', 'LAGER', '6 PACK'], '$11.99'], ['b', '#0b56c4', '#04204f', ['QUARTER', 'WATER', 'STILL 25¢'], 'NO CAP'], ['c', '#0e7a3c', '#04331a', ['PLÁTANO', 'PAPI', 'CHIPS'], '2 / $5'], ['d', '#2a0b52', '#0f0322', ['NIGHT', 'SHIFT', 'ENERGY'], '2 / $6'], ['e', '#f07c0a', '#a33300', ['BACON', 'EGG &', 'CHEESE'], '$5.50']].forEach((p, i) => { const x = [-3.6, -3.05, -0.35, 1.5, 3.65][i]; hang(poster(...p), 0.4, 0.56, x, [1.1, 1.05, 1.02, 1.1, 1.15][i], 0.05); });
  awning(w, k.at(0, 0, 0.27), 8.6, true); awning(w, k.at(4.27, 0, -1.75, 0, T, 0), 3.6, false);
  // roll-down gate housing above
  k.box(M.galv, 8.4, 0.3, 0.18, 0, 2.72, 0.3).box(M.galv, 0.06, 2.6, 0.1, -4.2, 1.3, 0.28).box(M.galv, 0.06, 2.6, 0.1, 4.2, 1.3, 0.28);
  // sidewalk stand, flowers, ice chest, crates
  produce(k.at(-2.35, 0, 0.92), { items: ['orange', 'apple', 'lemon', 'lime', 'banana', 'avocado', 'mango', 'green', 'tomato', 'onion', 'potato', 'plantain'] });
  flowers(k.at(2.3, 0, 0.62), { n: 6 });
  const ice = k.at(4.72, 0, -4.6, 0, T, 0); ice.collide(1.6, 0.8); ice.box(M.oWhite, 1.6, 1.75, 0.75, 0, 0.95, 0).box(M.iron, 1.5, 0.08, 0.7, 0, 0.04, 0); for (const s of [-0.4, 0.4]) ice.box(M.oWhite, 0.76, 1.25, 0.03, s, 0.85, 0.385).box(M.oSteel, 0.02, 0.3, 0.03, s - Math.sign(s) * 0.33, 0.95, 0.41); ice.plane(print('icebox', 768, 180, (c, W2, H2) => { c.fillStyle = '#0a4fb0'; c.fillRect(0, 0, W2, H2); fit(c, 'ICE', W2 / 2, H2 * 0.55, W2 * 0.9, 170, 'k', '#fff', '#8fd0ff', 0.05); }, { zone: 'out' }), 1.5, 0.3, 0, 1.64, 0.377);
  for (const [x, z, y, c, r] of [[3.75, 0.55, 0, 'blue', 0.1], [3.76, 0.56, 0.285, 'red', -0.1], [5, -5.75, 0, 'green', 0.4], [5.35, -5.8, 0, 'blue', 0.1]]) milkCrate(k.at(x, y, z, 0, r, 0), c, 'out');
}

import * as THREE from 'three';
import { mat } from '../../src/materials.js';

const cache = {}, m = (c, r = 0.75, p = {}) => (cache[c + '|' + r + JSON.stringify(p)] ??= mat('in', { color: c, roughness: r, ...p }));
const SK = [0x6b4028, 0xe0ac86, 0xb87a50, 0x4a2c1c, 0xf0c6a4, 0x9a6240];
/* Everyone who can walk in. h height, w build. */
export const LOOKS = {
  worker: { s: 2, top: 0xe8671a, vest: 0xd8e832, legs: 0x3b4a63, shoe: 0x7a5228, hat: 'hard', hc: 0xf2c614, hair: 0x15100c, h: 1.02, w: 1.12 },
  office: { s: 4, top: 0x39465c, shirt: 0xf2f2ee, legs: 0x2a2f3a, shoe: 0x1b1410, hair: 0x5b3a1e, cut: 'short', bag: 0x4a2f1c, h: 1.02 },
  student: { s: 3, top: 0x7a3fb0, legs: 0x4b688f, shoe: 0xf0f0f0, hair: 0x100c0a, cut: 'afro', pack: 0xd8b41c, h: 0.96, w: 0.92 },
  abuela: { s: 5, top: 0xc23b5e, legs: 0x5a2f48, skirt: true, shoe: 0x33241c, hair: 0xc9c5c0, cut: 'bun', bag: 0x2f6b4a, h: 0.88, w: 1.1 },
  nurse: { s: 0, top: 0x1f9a94, legs: 0x1f9a94, shoe: 0xf2f2f2, hair: 0x120d0a, cut: 'bun', h: 0.97 },
  skater: { s: 1, top: 0x20242a, legs: 0xb59a6a, shoe: 0xc4302b, hat: 'beanie', hc: 0xd4442c, hair: 0xa8743a, cut: 'long', h: 0.99, w: 0.92 },
  parent: { s: 4, top: 0xe6b93c, legs: 0x3a5a86, shoe: 0xf0ece4, hair: 0x7a2f16, cut: 'long', bag: 0xb8473a, h: 0.95 },
  tourist: { s: 1, top: 0x2f86c8, legs: 0xcbb994, shorts: true, shoe: 0xffffff, hat: 'cap', hc: 0xc4202a, hair: 0x8a6a3c, cut: 'short', pack: 0x3d4a3a, h: 1.0, w: 1.12 },
  runner: { s: 0, top: 0xf04f6a, legs: 0x16181d, shoe: 0x7de0ff, hair: 0x17100c, cut: 'pony', bare: true, h: 0.98, w: 0.9 },
  local: { s: 2, top: 0xeeeeea, legs: 0x20252c, shoe: 0xf5f5f5, hat: 'cap', hc: 0x16305e, hair: 0x15100c, cut: 'short', h: 1.03, w: 1.06, bare: true },
  keeper: { s: 2, top: 0x2f5d43, apron: 0x7a1518, legs: 0x23272e, shoe: 0x141414, hair: 0x1a120e, cut: 'short', beard: true, h: 1.0, w: 1.1, bare: true },
  cook: { s: 5, top: 0xf2f0ea, apron: 0xf8f8f4, legs: 0x23272e, shoe: 0x141414, hat: 'cap', hc: 0x8e1218, hair: 0x120d0a, cut: 'short', h: 0.99, w: 1.08, bare: true },
};
/** phase: null standing, else 0..1 through the walk cycle. arms: 'work' reaches forward. */
export function person(name, phase = null, arms) {
  const o = LOOKS[name], g = new THREE.Group(), W = o.w ?? 1, skin = m(SK[o.s], 0.6), top = m(o.top), legs = m(o.legs), shoe = m(o.shoe, 0.5), hair = m(o.hair, 0.85);
  const add = (p, geo, mt, x = 0, y = 0, z = 0, s) => { const k = new THREE.Mesh(geo, mt); k.position.set(x, y, z); if (s) k.scale.set(...s); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
  const cap = (p, r, l, mt, r2 = r) => { const G = new THREE.Group(); p.add(G); const c = new THREE.CylinderGeometry(r, r2, l, 14); add(G, c, mt, 0, -l / 2, 0); add(G, new THREE.SphereGeometry(r, 14, 10), mt); add(G, new THREE.SphereGeometry(r2, 14, 10), mt, 0, -l, 0); return G; };
  const a = phase === null ? 0 : phase * Math.PI * 2, walk = phase === null ? 0 : 1, bob = walk * Math.abs(Math.cos(a)) * 0.025;
  const body = new THREE.Group(); body.position.y = 0.86 + bob - walk * 0.02; g.add(body);
  for (const s of [-1, 1]) {
    const q = Math.sin(a) * s * walk, hip = cap(body, 0.082 * W, 0.4, legs, 0.062 * W); hip.position.set(s * 0.085 * W, 0, 0); hip.rotation.x = -q * 0.5;
    const lift = walk * Math.max(0, Math.cos(a) * s) * 0.85, knee = cap(hip, 0.06 * W, 0.38, o.shorts ? skin : legs, 0.047 * W); knee.position.y = -0.4; knee.rotation.x = lift + walk * 0.06;
    const f = add(knee, new THREE.SphereGeometry(0.06, 14, 10), shoe, 0, -0.405, 0.045, [0.85, 0.72, 1.85]); f.rotation.x = -lift * 0.3;
  }
  if (o.skirt) add(body, new THREE.CylinderGeometry(0.13 * W, 0.215 * W, 0.5, 20), legs, 0, -0.18, 0);
  // torso
  const pts = [[0.001, -0.06], [0.13, -0.05], [0.15, 0.04], [0.14, 0.18], [0.165, 0.36], [0.16, 0.46], [0.1, 0.53], [0.055, 0.56], [0.001, 0.57]].map(([r, y]) => new THREE.Vector2(r * W, y));
  add(body, new THREE.LatheGeometry(pts, 24), top, 0, 0, 0, [1.08, 1, 0.74]);
  if (o.vest) { add(body, new THREE.LatheGeometry(pts.slice(1, 7).map((p) => new THREE.Vector2(p.x + 0.012, p.y)), 24), m(o.vest, 0.6), 0, 0, 0, [1.08, 1, 0.76]); for (const y of [0.12, 0.28]) add(body, new THREE.CylinderGeometry(0.172 * W, 0.168 * W, 0.035, 24), m(0xe8e8e8, 0.3), 0, y, 0, [1.08, 1, 0.78]); }
  if (o.shirt) add(body, new THREE.SphereGeometry(0.06, 12, 10), m(o.shirt), 0, 0.42, 0.085 * W, [0.7, 1.9, 0.5]), add(body, new THREE.BoxGeometry(0.03, 0.2, 0.01), m(0x9c1f2a), 0, 0.39, 0.122 * W);
  if (o.apron) { add(body, new THREE.CylinderGeometry(0.17 * W, 0.2 * W, 0.62, 20, 1, true, -1.1, 2.2), m(o.apron, 0.8, { side: 2 }), 0, 0.03, 0, [1.05, 1, 0.86]); }
  // arms
  for (const s of [-1, 1]) {
    const sh = cap(body, 0.056 * W, 0.26, top, 0.048 * W); sh.position.set(s * 0.19 * W, 0.45, 0); sh.rotation.z = s * 0.12; sh.rotation.x = arms === 'work' ? -0.6 : Math.sin(a) * s * walk * 0.55;
    const el = cap(sh, 0.044 * W, 0.24, o.bare ? skin : top, 0.034 * W); el.position.y = -0.26; el.rotation.x = arms === 'work' ? -0.95 : -0.2 - walk * 0.35; add(el, new THREE.SphereGeometry(0.043, 12, 10), skin, 0, -0.27, 0, [0.8, 1.2, 1]);
    if (o.bag && s > 0) { add(el, new THREE.BoxGeometry(0.1, 0.22, 0.28), m(o.bag, 0.6), 0, -0.45, 0); }
  }
  if (o.pack) add(body, new THREE.SphereGeometry(0.15, 18, 14), m(o.pack, 0.7), 0, 0.27, -0.17 * W, [1, 1.35, 0.66]);
  // head
  const H = new THREE.Group(); H.position.set(0, 0.7, 0.012); body.add(H); add(body, new THREE.CylinderGeometry(0.045, 0.052, 0.12, 14), skin, 0, 0.57, 0);
  add(H, new THREE.SphereGeometry(0.1, 24, 18), skin, 0, 0, 0, [0.92, 1.18, 1]); add(H, new THREE.SphereGeometry(0.018, 10, 8), skin, 0, -0.012, 0.1);
  for (const s of [-1, 1]) { add(H, new THREE.SphereGeometry(0.02, 10, 8), skin, s * 0.092, -0.005, 0); add(H, new THREE.SphereGeometry(0.0115, 8, 8), m(0x0c0a0a, 0.2), s * 0.034, 0.018, 0.088); add(H, new THREE.BoxGeometry(0.03, 0.006, 0.01), hair, s * 0.034, 0.044, 0.09); }
  add(H, new THREE.BoxGeometry(0.036, 0.007, 0.01), m(0x7a3030), 0, -0.052, 0.088);
  if (o.beard) add(H, new THREE.SphereGeometry(0.088, 18, 12, 0, 6.3, 1.75, 1.4), hair, 0, -0.012, 0.012, [0.98, 1.22, 1.06]);
  const dome = (r, th, z = -0.012) => { const d = add(H, new THREE.SphereGeometry(r, 24, 16, 0, 6.3, 0, th), hair, 0, 0.012, z, [0.96, 1.12, 1]); d.rotation.x = -0.32; };
  if (o.cut === 'afro') add(H, new THREE.IcosahedronGeometry(0.155, 3), hair, 0, 0.06, -0.035); else dome(0.108, 1.62);
  if (o.cut === 'long') add(H, new THREE.SphereGeometry(0.105, 18, 14), hair, 0, -0.07, -0.045, [1.05, 1.5, 0.7]);
  if (o.cut === 'bun') add(H, new THREE.SphereGeometry(0.052, 14, 12), hair, 0, 0.07, -0.115);
  if (o.cut === 'pony') { const p = add(H, new THREE.SphereGeometry(0.04, 12, 10), hair, 0, -0.03, -0.14, [0.9, 2.6, 0.9]); p.rotation.x = 0.35; }
  if (o.hat === 'hard') { const h = m(o.hc, 0.3); add(H, new THREE.SphereGeometry(0.125, 24, 14, 0, 6.3, 0, 1.5), h, 0, 0.04, 0); add(H, new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24), h, 0, 0.047, 0.012); }
  if (o.hat === 'cap') { const h = m(o.hc, 0.7); add(H, new THREE.SphereGeometry(0.116, 24, 14, 0, 6.3, 0, 1.5), h, 0, 0.032, -0.004, [0.96, 1, 1.02]); add(H, new THREE.CylinderGeometry(0.085, 0.085, 0.012, 20), h, 0, 0.044, 0.1, [0.95, 1, 1]); }
  if (o.hat === 'beanie') { const h = m(o.hc, 0.95); add(H, new THREE.SphereGeometry(0.12, 24, 14, 0, 6.3, 0, 1.55), h, 0, 0.03, -0.008, [0.96, 1.12, 1]); add(H, new THREE.TorusGeometry(0.108, 0.018, 8, 24).rotateX(Math.PI / 2), h, 0, 0.042, -0.004); }
  g.scale.setScalar(o.h ?? 1); return g;
}

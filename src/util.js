import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const xf = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));

/** Box whose UVs are in metres, so tiling textures keep a real-world scale. */
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = dims[i >> 2]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
  return g;
}
export function planeGeo(w, h, metres = false) {
  const g = new THREE.PlaneGeometry(w, h);
  if (metres) { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); }
  return g;
}
export function lathe(pts, seg = 24, y0 = null, y1 = null, start = -Math.PI / 2) {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, start);
  y0 ??= pts[0][1]; y1 ??= pts.at(-1)[1];
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) - y0) / (y1 - y0 || 1));
  return g;
}
export const tube = (pts, r, seg = 24, rad = 8, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, rad, closed);
export const merge = (geos, groups = false) => mergeGeometries(geos.map((g) => g.index ? g : indexed(g)), groups);
function indexed(g) { g = g.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }

/** Collects static geometry and merges it per material: thousands of parts, few draw calls. */
export class Batch {
  constructor() { this.map = new Map(); }
  add(geo, mat, matrix) {
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k].clone());
    g.setIndex(geo.index ? geo.index.clone() : [...Array(geo.attributes.position.count).keys()]);
    g.applyMatrix4(matrix);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
  }
  build(parent) {
    for (const [mat, geos] of this.map) {
      const m = new THREE.Mesh(mergeGeometries(geos), mat);
      const u = mat.userData;
      m.castShadow = !u.noShadow && !mat.transparent;
      m.receiveShadow = true;
      m.renderOrder = u.order || 0;
      parent.add(m);
      geos.forEach((g) => g.dispose());
    }
    this.map.clear();
  }
}

/**
 * A Kit builds one fixture in its own local space (front faces +z, floor at y = 0).
 * Placing a fixture is just handing it a different matrix, which is what a
 * future store editor will do.
 */
export class Kit {
  constructor(world, matrix) { this.world = world; this.m = matrix; }
  at(...a) { return new Kit(this.world, this.m.clone().multiply(xf(...a))); }
  add(geo, mat, ...t) { this.world.batch.add(geo, mat, this.m.clone().multiply(xf(...t))); return this; }
  box(mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(boxGeo(w, h, d), mat, x, y, z, rx, ry, rz); }
  cyl(mat, r, h, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, r2 = r, seg = 20) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y, z, rx, ry, rz); }
  plane(mat, w, h, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(planeGeo(w, h), mat, x, y, z, rx, ry, rz); }
  stock(kind, id, lit, ...t) { this.world.stock.add(kind, id, lit, this.m.clone().multiply(xf(...t))); return this; }
  object(o, ...t) { o.applyMatrix4(this.m.clone().multiply(xf(...t))); this.world.scene.add(o); return o; }
  collide(w, d, x = 0, z = 0, h = 2) {
    const b = new THREE.Box3(new THREE.Vector3(x - w / 2, 0, z - d / 2), new THREE.Vector3(x + w / 2, h, z + d / 2)).applyMatrix4(this.m);
    this.world.colliders.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z });
    return this;
  }
  point(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
}

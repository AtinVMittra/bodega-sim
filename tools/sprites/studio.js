/* Photographs every fixture, customer and room from the game's fixed camera. Dev tool: run `npm run sprites`. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '@fontsource/anton'; import '@fontsource/bangers'; import '@fontsource/pacifico'; import '@fontsource/archivo-black'; import '@fontsource/permanent-marker';
import * as F from '../../src/fixtures.js';
import { Batch, Kit, xf, boxGeo } from '../../src/util.js';
import { buildMaterials, zones, wetness, mat, glow } from '../../src/materials.js';
import { Stock } from '../../src/products.js';
import { print, lit, paper, MENU } from '../../src/signs.js';
import { person, LOOKS } from './people.js';

const HW = 80, PPM = HW * Math.SQRT2; // a one metre tile is 160 x 80 pixels
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const SODA = [[['pet', [0, 1]], ['pet', [2, 0]], ['pet', [3, 4]], ['can', [0, 7]], ['can', [1, 2]], ['can', [3, 4]]], [['juice', [0, 1]], ['pet', [5, 6]], ['water', [0, 1]], ['tall', [0, 5]], ['tall', [6, 4]], ['can', [5, 6]]]];
const BEER = [[['beer', [0, 1]], ['beer', [2]], ['beer', [3, 4]], ['tall', [2, 3]], ['tall', [3, 2]], ['can', [4]]], [['beer', [2, 4]], ['beer', [0]], ['beer', [1, 3]], ['tall', [3]], ['tall', [2]], ['can', [4]]]];
const PACKS = [[['pack', [0, 1, 2]]], [['pack', [3, 4, 0]]], [['pack', [1, 2, 4]]], [['pack', [0, 3]]], [['pack', [2, 1]]], [['pack', [4, 0, 3]]]];
const T = Math.PI / 2;
/* name: [tiles wide, tiles deep, build(kit)] ; the kit origin is the middle of the footprint */
export const ITEMS = {
  counter: [2, 2, (k) => { F.counter(k.at(0, 0, 0.62, 0, 0, 0, [0.74, 1, 1]), { length: 2.6 }); F.wallShelf(k.at(0, 0, -0.98), { length: 1.8, y0: 1.0, depth: 0.2, rows: PACKS }); k.box(k.world.M.red, 1.84, 1.98, 0.03, 0, 0.99, -0.985); k.plane(print('thanks', 768, 800, (c, w, h) => { c.fillStyle = '#8e1218'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f6b81a'; c.lineWidth = 14; c.strokeRect(34, 34, w - 68, h - 68); c.textAlign = 'center'; c.fillStyle = '#f6b81a'; c.font = '170px Pacifico'; c.fillText('Thank', w / 2, 270); c.fillText('you', w / 2, 440); c.fillStyle = '#fff1cf'; c.font = '74px Anton'; c.fillText('COME AGAIN SOON', w / 2, 600); c.font = '44px "Archivo Black"'; c.fillText('OPEN 24 HOURS', w / 2, 690); }), 1.8, 1.94, 0, 0.99, -1.002, 0, Math.PI); F.wallShelf(k.at(0, 0, -0.98), { length: 1.8, y0: 0.1, depth: 0.28, rows: [[['tp', [0, 1]]], [['tin', ALL]]] }); k.object(person('keeper', null, 'work'), 0.15, 0, -0.15); }],
  shelf: [2, 1, (k) => F.gondola(k, { length: 1.9, sides: [[[['tin', ALL], ['tin', [2, 0, 1]]], [['noodle', [0, 1, 2]], ['tin', [3, 4, 5]]], [['box', [0, 1]], ['box', [2, 3]]], [['bread', [0, 1]], ['bread', [2, 1]]]], [[['box', [5, 6]], ['box', [4, 7]]], [['box', [7, 6]], ['box', [3, 0]]], [['tin', [0, 1, 2]], ['tin', [3, 4]]], [['noodle', [1, 2]], ['tin', [6, 7]]]]] })],
  home: [2, 1, (k) => F.gondola(k, { length: 1.9, color: 'white', sides: [[[['tp', [0, 1]], ['roll', [0, 1]]], [['det', [0, 1]], ['det', [2, 3]]], [['det', [1, 3]], ['det', [2, 0]]], [['roll', [1]], ['roll', [0]]]], [[['roll', [0]], ['tp', [0, 1]]], [['det', [1, 0]], ['det', [2]]], [['det', [3, 1]], ['det', [0]]], [['roll', [0, 1]], ['roll', [1]]]]] })],
  chips: [1, 1, (k) => F.chipRack(k.at(0, 0, 0, 0, 0, 0, [1.12, 1, 1.2]))],
  cooler: [2, 1, (k) => F.cooler(k.at(0, 0, -0.06, 0, 0, 0, [1.24, 1, 1.1]), { doors: 2, plan: SODA, title: 'COLD SODA' })],
  beer: [2, 1, (k) => F.cooler(k.at(0, 0, -0.06, 0, 0, 0, [1.24, 1, 1.1]), { doors: 2, plan: BEER, title: 'COLD BEER' })],
  coffee: [2, 1, (k) => { F.coffee(k.at(0, 0, -0.12, 0, 0, 0, [1.08, 1, 1.05]), { menu: false }); const M = k.world.M; k.box(M.black, 1.5, 0.5, 0.03, 0, 1.78, -0.4).plane(lit('gcoffee', 'HOT COFFEE', ['#7a3a14', '#4a1f0a'], '#ffe7b8', { w: 512, h: 160, k: 0.9, f: 'b' }), 1.44, 0.44, 0, 1.78, -0.383); for (const s of [-1, 1]) k.box(M.black, 0.03, 1.1, 0.03, s * 0.7, 1.3, -0.42); }],
  deli: [3, 2, (k) => { F.deli(k.at(0, 0, 0.55, 0, 0, 0, [1.38, 1, 1]), { length: 2.1 }); F.grill(k.at(0.1, 0, -0.66, 0, 0, 0, [1.12, 1, 1]), { length: 2.4, hood: false }); k.object(person('cook', null, 'work'), -0.35, 0, -0.05); const M = k.world.M; k.box(M.black, 2.5, 0.62, 0.04, 0, 2.3, -0.93); k.plane(MENU('ghot', 'HOT SANDWICHES', [['Bacon Egg & Cheese', '5.50'], ['Chopped Cheese', '8.00'], ['Philly Steak Hero', '9.50'], ['Chicken Cutlet', '9.00']]), 1.2, 0.58, -0.62, 2.3, -0.905); k.plane(MENU('gcold', 'COLD SUBS', [['Turkey & Swiss', '8.50'], ['Ham & American', '7.50'], ['Tuna Salad', '7.50'], ['Italian Combo', '9.50']]), 1.2, 0.58, 0.62, 2.3, -0.905); for (const s of [-1, 1]) k.box(M.steel, 0.04, 2.0, 0.04, s * 1.2, 1.0, -0.96); }],
  icecream: [2, 1, (k) => F.freezer(k.at(0, 0, 0, 0, 0, 0, [1.35, 1, 1.2]))],
  fruit: [2, 1, (k) => F.produce(k.at(0, 0, 0, 0, 0, 0, [0.92, 1, 0.92]), { items: ['orange', 'apple', 'lemon', 'banana', 'avocado', 'mango', 'tomato', 'plantain'] })],
  flowers: [1, 1, (k) => F.flowers(k, { n: 3 })],
  atm: [1, 1, (k) => F.atm(k.at(0, 0, 0, 0, 0, 0, 1.15))],
  lotto: [1, 1, (k) => { const M = k.world.M; k.box(M.wood, 0.7, 0.86, 0.5, 0, 0.43, 0).box(M.laminate, 0.74, 0.04, 0.54, 0, 0.88, 0); F.lottery(k.at(0, 0.9, -0.1, -0.08, 0, 0, 1.15)); }],
  stack: [1, 1, (k) => F.stack(k, { ids: [1, 1, 0], nx: 2, ny: 4, nz: 2 })],
  cat: [1, 1, (k) => { F.stack(k, { ids: [3, 0], nx: 2, ny: 2, nz: 2 }); F.cat(k.at(0, 0.53, 0, 0, 0.5, 0, 1.25)); }],
  arcade: [1, 1, (k) => {
    const M = k.world.M, side = new THREE.Shape([[-0.36, 0], [0.36, 0], [0.36, 0.86], [0.42, 0.92], [0.16, 1.06], [0.02, 1.5], [0.24, 1.62], [0.24, 1.86], [-0.36, 1.86]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(side, { depth: 0.05, bevelEnabled: false }); g.rotateY(-Math.PI / 2); for (const s of [-1, 1]) k.add(g, M.blue, s * 0.33 + 0.025, 0, 0);
    k.box(M.black, 0.62, 0.86, 0.68, 0, 0.43, 0).box(M.black, 0.62, 1.0, 0.3, 0, 1.36, -0.2).box(M.black, 0.62, 0.04, 0.32, 0, 0.96, 0.24, 0.45);
    k.plane(print('arcade', 384, 384, (c, w, h) => { c.fillStyle = '#070b1e'; c.fillRect(0, 0, w, h); const cs = ['#ff3b6b', '#36e0c0', '#ffd23b', '#7a6bff']; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { c.fillStyle = cs[j]; const x = 40 + i * 44, y = 60 + j * 42; c.fillRect(x, y, 28, 18); c.fillRect(x + 4, y + 18, 6, 8); c.fillRect(x + 18, y + 18, 6, 8); } c.fillStyle = '#fff'; c.fillRect(170, 330, 44, 14); c.fillRect(186, 316, 12, 14); c.fillRect(190, 240, 4, 40); c.font = '26px "Archivo Black"'; c.fillText('HI 24650', 126, 38); }, { k: 1.6 }), 0.56, 0.5, 0, 1.28, 0.1, -0.31);
    k.plane(lit('arcm', 'PIGEON PANIC', ['#ff3b6b', '#b0103c'], '#fff', { w: 512, h: 180, k: 1.4, f: 'b' }), 0.6, 0.22, 0, 1.74, 0.245);
    k.cyl(M.red, 0.028, 0.03, 0.1, 1.0, 0.24).cyl(M.white, 0.028, 0.03, 0.19, 1.0, 0.24).cyl(M.steel, 0.008, 0.1, -0.14, 1.04, 0.24).add(new THREE.SphereGeometry(0.03, 14, 10), M.red, -0.14, 1.1, 0.24);
    k.plane(print('arcf', 256, 320, (c, w, h) => { c.fillStyle = '#12224a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23b'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * 0.314, r = i % 2 ? 60 : 116; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); c.fillStyle = '#c0143c'; c.font = '54px Bangers'; c.textAlign = 'center'; c.fillText('25¢', w / 2, h / 2 + 18); }), 0.56, 0.7, 0, 0.45, 0.343); }],
  plant: [1, 1, (k) => {
    const M = k.world.M, leaf = k.world.cached('mon', () => mat('in', { color: 0x2f6b2c, roughness: 0.45, side: 2 })), g = k.world.cached('mong', () => { const s = new THREE.PlaneGeometry(0.2, 0.62, 4, 8), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.62 + 0.5; p.setX(i, p.getX(i) * Math.max(0.02, Math.sin(v * Math.PI)) ** 0.7 * 1.4); p.setZ(i, -v * v * 0.28 - Math.abs(p.getX(i)) * -0.5); p.setY(i, v * 0.62); } s.computeVertexNormals(); return s; });
    k.cyl(M.red, 0.19, 0.4, 0, 0.2, 0, 0, 0, 0, 0.25).cyl(M.black, 0.22, 0.02, 0, 0.39, 0); for (let i = 0; i < 22; i++) k.add(g, leaf, 0, 0.42 + (i % 4) * 0.07, 0, 0.3 + (i % 3) * 0.32, i * 2.4, 0, 1 + (i % 5) * 0.12); }],
};
const ROOMS = [[8, 6], [10, 7], [12, 9]], DOOR = [3, 5], WALL = 2.5;

let R, wld, env, acc, one, quad, qcam, keyL, catcher, SIZE;
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
async function init(size) {
  SIZE = size; R = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true }); R.setSize(size, size); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0, 0);
  await Promise.all(['Anton', 'Bangers', 'Pacifico', 'Archivo Black', 'Permanent Marker'].map((f) => document.fonts.load(`40px "${f}"`)));
  wetness.value = 0; for (const z of [zones.in, zones.out]) { z.min.value.set(-99, -99, -99); z.max.value.set(99, 99, 99); }
  const cache = {}; wld = { cached: (k, f) => (cache[k] ??= f()), M: buildMaterials(), nightU: { value: 0.5 } };
  env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture;
  const o = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; one = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType }); acc = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: false });
  qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  quad.add_ = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(min(c.rgb,vec3(6.)),min(c.a,1.))*k; }', uniforms: { t: { value: null }, k: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false });
  quad.out = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 u; uniform sampler2D t; vec3 f(vec3 c){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(b*c,0.,1.); }
    void main(){ vec4 c=texture2D(t,u); vec3 q=c.a>0.?c.rgb/c.a:vec3(0.); q=pow(f(q*1.75),vec3(1./2.2)); q=mix(vec3(dot(q,vec3(.3,.6,.1))),q,1.08); gl_FragColor=vec4(q,c.a); }`, uniforms: { t: { value: acc.texture } }, blending: THREE.NoBlending, depthTest: false });
}
const scene0 = (build, turn = 0) => {
  const s = new THREE.Scene(), g = new THREE.Group(); Object.assign(wld, { scene: g, batch: new Batch(), stock: new Stock(), colliders: [], interact: [], night: [] });
  build(new Kit(wld, xf())); wld.batch.build(g); wld.stock.build(g); g.rotation.y = turn * T; s.add(g); return s;
};
/** Averages many exposures, each lit from a different direction: soft shadows and contact shading for free. */
function shoot(s, { cx = 0, cz = 0, cy = 0.9, ground = true, N = 40, reach = 4, map = 1024, strength = 0.62 }) {
  for (const z of [zones.in, zones.out]) for (const m of z.mats) { if (m.envMap !== env) { m.envMap = env; m.envMapIntensity = m.blending === THREE.AdditiveBlending ? 0.35 : 0.55; if (m.blending === THREE.AdditiveBlending) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.envMapIntensity = 0.2; } m.needsUpdate = true; } }
  if (ground) { const c = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-T), new THREE.ShadowMaterial({ opacity: strength, color: 0x0a0503 })); c.receiveShadow = true; c.position.y = 0.002; s.add(c); }
  const L = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.setScalar(map); Object.assign(L.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: reach * 6 }); L.shadow.bias = -0.0012; L.shadow.normalBias = 0.012; L.target.position.set(cx, 0.5, cz); s.add(L, L.target);
  const h = SIZE / 2 / PPM, cam = new THREE.OrthographicCamera(-h, h, h, -h, 0.1, 100), at = new THREE.Vector3(cx, cy, cz), dir = new THREE.Vector3(1, Math.sqrt(2 / 3) * 1, 1).normalize(); dir.set(Math.cos(Math.PI / 6) / Math.SQRT2, 0.5, Math.cos(Math.PI / 6) / Math.SQRT2);
  R.setRenderTarget(acc); R.clear(); const warm = new THREE.Color(0xffe9cc), cool = new THREE.Color(0xe6eeff);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, v = (i * 0.61803) % 1, key = i % 5 < 2, a = v * Math.PI * 2;
    if (key) { const r = 0.42 * Math.sqrt(u); L.position.set(-0.25 + Math.cos(a) * r, 1, 0.75 + Math.sin(a) * r); L.color.copy(warm); L.intensity = 4.3; } else { const r = Math.sqrt(u) * 0.97, y = Math.sqrt(1 - r * r); L.position.set(Math.cos(a) * r, y + 0.08, Math.sin(a) * r); L.color.copy(cool); L.intensity = 2.1; }
    L.position.normalize().multiplyScalar(reach * 3).add(L.target.position);
    const jx = ((i * 0.7549) % 1) - 0.5, jy = ((i * 0.5698) % 1) - 0.5; cam.position.copy(at).addScaledVector(dir, 40); cam.lookAt(at); cam.setViewOffset(SIZE, SIZE, jx, jy, SIZE, SIZE);
    R.autoClear = true; R.setRenderTarget(one); R.render(s, cam); R.autoClear = false; quad.material = quad.add_; quad.add_.uniforms.t.value = one.texture; quad.add_.uniforms.k.value = 1 / N; R.setRenderTarget(acc); R.render(quad, qcam);
  }
  const rt = shoot.rt ??= new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false }); quad.material = quad.out; R.setRenderTarget(rt); R.clear(); R.render(quad, qcam);
  const px = new Uint8Array(SIZE * SIZE * 4); R.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px);
  // trim, and report where the tile origin landed inside the trimmed picture
  let x0 = SIZE, x1 = 0, y0 = SIZE, y1 = 0; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (px[(y * SIZE + x) * 4 + 3] > 5) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, hh = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = hh; const im = new ImageData(w, hh); for (let y = 0; y < hh; y++) im.data.set(px.subarray(((y1 - y) * SIZE + x0) * 4, ((y1 - y) * SIZE + x0 + w) * 4), y * w * 4); c.getContext('2d').putImageData(im, 0, 0);
  const o = at.clone().multiplyScalar(-1), oy = SIZE / 2 + (o.y * Math.cos(Math.PI / 6) - (o.x + o.z) * 0.5 / Math.SQRT2) * PPM, ox = SIZE / 2 + ((o.x - o.z) / Math.SQRT2) * PPM;
  s.traverse((q) => { if (q.isMesh && !q.isInstancedMesh) q.geometry.dispose(); }); L.shadow.dispose?.(); L.shadow.map?.dispose();
  return { url: c.toDataURL('image/png'), ox: ox - x0, oy: y1 - oy + 1, w, h: hh };
}
function room([W, D], part) {
  return scene0((k) => {
    const M = k.world.M, H = WALL, t = 0.16;
    if (part === 'front') { // low cutaway walls, drawn over people inside
      const q = (x0, x1) => { k.box(M.brickRed, x1 - x0, 0.3, t, (x0 + x1) / 2, 0.15, D + t / 2).box(M.oWhite, x1 - x0 + 0.02, 0.04, t + 0.04, (x0 + x1) / 2, 0.32, D + t / 2); };
      q(0, DOOR[0]); q(DOOR[1], W + t); k.box(M.brickRed, t, 0.3, D, W + t / 2, 0.15, D / 2).box(M.oWhite, t + 0.04, 0.04, D, W + t / 2, 0.32, D / 2);
      for (const x of DOOR) k.box(M.oRed, 0.12, 0.62, t + 0.04, x + (x === DOOR[0] ? -0.06 : 0.06), 0.31, D + t / 2);
      return;
    }
    const sx = 2.2, sz = 3.2, X = W + sx, Z = D + sz;
    k.box(M.concrete, X + t, 0.3, Z + t, (X - t) / 2, -0.152, (Z - t) / 2).box(M.curb, X + t + 0.3, 0.26, 0.3, (X - t) / 2 + 0.15, -0.19, Z + 0.15).box(M.curb, 0.3, 0.26, Z + t, X + 0.15, -0.19, (Z - t) / 2);
    const f = new THREE.PlaneGeometry(W, D), uv = f.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * W * 1.22, uv.getY(i) * D * 1.22); k.add(f, M.floor, W / 2, 0.004, D / 2, -T);
    k.box(M.black, 1.7, 0.012, 0.8, (DOOR[0] + DOOR[1]) / 2, 0.01, D - 0.45);
    // back walls: tile below, paint above
    k.box(M.wall, W + t, H, t, W / 2 - t / 2, H / 2, -t / 2).box(M.wall, t, H, D + t, -t / 2, H / 2, D / 2);
    k.box(M.brickRed, W + t + 0.02, H - 0.02, 0.02, W / 2 - t / 2, H / 2, -t - 0.01).box(M.limestone, W + t * 2, 0.07, t + 0.08, W / 2 - t / 2, H + 0.03, -t / 2).box(M.limestone, t + 0.08, 0.07, D + t, -t / 2, H + 0.031, D / 2);
    k.box(M.subway, W, 1.25, 0.02, W / 2, 0.625, 0.01).box(M.subway, 0.02, 1.25, D, 0.01, 0.625, D / 2).box(M.red, W, 0.07, 0.035, W / 2, 1.28, 0.017).box(M.red, 0.035, 0.07, D, 0.017, 1.28, D / 2).box(M.black, W, 0.1, 0.035, W / 2, 0.05, 0.017).box(M.black, 0.035, 0.1, D, 0.017, 0.05, D / 2);
    k.box(M.brickRed, t, H, 0.02, -t / 2, H / 2, D + 0.01);
    // street bits
    for (const x of [X - 0.5]) { k.cyl(M.iron, 0.1, 0.55, x, 0.28, Z - 0.5, 0, 0, 0, 0.09).add(new THREE.SphereGeometry(0.1, 18, 12), M.iron, x, 0.56, Z - 0.5).cyl(M.galv, 0.045, 0.34, x, 0.38, Z - 0.5, 0, 0, T); }
  });
}
/** jobs(): every picture's name; take(name): makes it. */
window.jobs = () => [...Object.keys(ITEMS).flatMap((n) => [0, 1, 2, 3].map((r) => `item/${n}/${r}`)), ...Object.keys(LOOKS).filter((n) => n !== 'keeper' && n !== 'cook').flatMap((n) => [0, 1, 2, 3].flatMap((r) => ['s', 0, 1, 2, 3, 4, 5].map((f) => `who/${n}/${r}/${f}`)))];
window.start = init; window.meta = { items: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, [v[0], v[1]]])), rooms: ROOMS, door: DOOR, hw: HW, wall: WALL };
window.take = (job) => { const [t, n, r, f] = job.split('/'); if (t === 'item') return shoot(scene0(ITEMS[n][2], +r), {}); if (t === 'who') return shoot(scene0((k) => k.object(person(n, f === 's' ? null : +f / 6)), +r), { N: 24, reach: 1.6, map: 512, strength: 0.5 }); const S = ROOMS[+n]; return shoot(room(S, r), { cx: S[0] / 2 + 1, cz: S[1] / 2 + 1, cy: 0.6, ground: false, N: 48, reach: 11, map: 2048 }); };
window.ready = true;

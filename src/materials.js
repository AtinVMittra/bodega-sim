import * as THREE from 'three';
import { rng, clamp, smooth, lerp } from './util.js';

/* ---------- tileable noise ---------- */
function valueNoise(period, seed) {
  const r = rng(seed), t = new Float32Array(period * period).map(() => r());
  return (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y); let fx = x - X, fy = y - Y;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = ((X % period) + period) % period, b = (a + 1) % period, c = (((Y % period) + period) % period) * period, d = (c + period) % (period * period);
    return (t[c + a] * (1 - fx) + t[c + b] * fx) * (1 - fy) + (t[d + a] * (1 - fx) + t[d + b] * fx) * fy;
  };
}
/** Tileable fBm on [0,1)², base = cells across the tile. */
export function fbm(base, oct, seed) {
  const ls = []; for (let i = 0; i < oct; i++) ls.push(valueNoise(base << i, seed + i * 17));
  return (u, v) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * ls[i](u * (base << i), v * (base << i)); n += a; a *= 0.5; } return s / n; };
}

/* Phones: half-size textures, and source images are dropped once they are on the graphics card. */
export const budget = { small: false };
const texOpts = (t, srgb) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
};

/** Builds albedo, normal and roughness maps from one per-pixel function: fn(u, v, out[r,g,b,height,rough]). */
export function pbr(size, bump, fn) {
  if (budget.small) { size /= 2; bump /= 2; }
  const n = size * size, col = new Uint8Array(n * 4), nor = new Uint8Array(n * 4), rou = new Uint8Array(n * 4), H = new Float32Array(n), o = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    fn(x / size, y / size, o);
    const j = i * 4;
    col[j] = clamp(o[0]) * 255; col[j + 1] = clamp(o[1]) * 255; col[j + 2] = clamp(o[2]) * 255; col[j + 3] = 255;
    rou[j] = 255; rou[j + 1] = clamp(o[4]) * 255; rou[j + 2] = 0; rou[j + 3] = 255;
    H[i] = o[3];
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = H[y * size + ((x + size - 1) % size)], r = H[y * size + ((x + 1) % size)], d = H[((y + size - 1) % size) * size + x], u = H[((y + 1) % size) * size + x];
    const nx = (l - r) * bump, ny = (d - u) * bump, k = 127.5 / Math.hypot(nx, ny, 1), j = (y * size + x) * 4;
    nor[j] = nx * k + 127.5; nor[j + 1] = ny * k + 127.5; nor[j + 2] = k + 127.5; nor[j + 3] = 255;
  }
  const t = (a, s) => texOpts(new THREE.DataTexture(a, size, size), s);
  return { map: t(col, true), normalMap: t(nor), roughnessMap: t(rou) };
}
export function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); const q = budget.small ? 0.5 : 1; c.width = w * q; c.height = h * q;
  const x = c.getContext('2d'); if (!x) throw new Error('out of memory for signs'); x.scale(q, q); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (q < 1) t.onUpdate = () => { c.width = c.height = 1; }; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const scaled = (set, metres) => { for (const k in set) { set[k].repeat.set(1 / metres, 1 / metres); } return set; };

/* ---------- shader extension shared by every surface ---------- */
export const zones = {
  in: { mats: [], min: { value: new THREE.Vector3() }, max: { value: new THREE.Vector3() }, pos: { value: new THREE.Vector3() } },
  out: { mats: [], min: { value: new THREE.Vector3() }, max: { value: new THREE.Vector3() }, pos: { value: new THREE.Vector3() } },
};
export const wetness = { value: 1 };
const NOISE = /* glsl */`
varying vec3 vWP;
uniform vec3 uBoxMin, uBoxMax, uBoxPos; uniform float uWet, uAmb; uniform vec3 uSurf;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08; }
float gGrime, gPud;
`;
export const ambient = { value: 1 }; // stand-in for bounced light until the probe grid is baked
/* All surfaces share one shader and differ only by uniforms: compiling a variant per material can freeze a page for minutes. */
export function extend(mat, zone, { grime = 0, wet = 0, foot = 0 } = {}) {
  const Z = zones[zone], own = { value: new THREE.Vector3(grime, foot, wet) }; Z.mats.push(mat); mat.userData.zone = zone;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBoxMin: Z.min, uBoxMax: Z.max, uBoxPos: Z.pos, uWet: wetness, uAmb: ambient, uSurf: own });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;
        #endif
        vWP=(modelMatrix*wp_).xyz; }`);
    let env = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec', `
      { vec3 a_=(uBoxMax-vWP)/reflectVec, b_=(uBoxMin-vWP)/reflectVec; vec3 m_=max(a_,b_);
        float d_=min(min(m_.x,m_.y),m_.z);
        if(d_>0.) reflectVec=normalize(mix(vWP+reflectVec*d_-uBoxPos, reflectVec, roughness*roughness)); }
      vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec`);
    // Indoors, diffuse bounce light comes from the probe grid once it is ready.
    if (zone === 'in') env = env.replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * uAmb;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <envmap_physical_pars_fragment>', env)
      .replace('#include <map_fragment>', `#include <map_fragment>
      gGrime=.45; gPud=0.;
      { vec3 c_=cross(dFdx(vWP),dFdy(vWP)); if(uSurf.x>0.){
        vec2 g_=abs(c_.y)>.6*length(c_)?vWP.xz:vec2(vWP.x+vWP.z,vWP.y);
        gGrime=fb(g_*.9)*.65+fb(g_*vec2(3.1,1.3)+11.)*.35;
        float k_=1.-uSurf.x*smoothstep(.35,.8,gGrime);
        k_*=1.-uSurf.y*(1.-smoothstep(0.,.55+gGrime*.6,vWP.y));
        diffuseColor.rgb*=k_*vec3(1.,mix(.96,1.,k_),mix(.88,1.,k_)); } }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor*(.82+gGrime*.4),.03,1.);
      float wet_=uWet*uSurf.z; if(wet_>0.){ gPud=smoothstep(.50,.60,fb(vWP.xz*vec2(.33,.5)+2.3))*wet_; float damp_=wet_*.65;
        diffuseColor.rgb*=mix(1.,.45,max(gPud,damp_)); roughnessFactor=mix(mix(roughnessFactor,.36,damp_),.03,gPud); }`)
      .replace('#include <normal_fragment_maps>', 'vec3 flat_=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flat_,gPud*.985));');
  };
  mat.customProgramCacheKey = () => zone;
  return mat;
}
/** Every material belongs to a zone ("in" the store or "out" on the street) that decides its reflections. */
export function mat(zone, params = {}, ext = {}) {
  const phys = params.clearcoat !== undefined || params.sheen !== undefined;
  const { normal, ...p } = params;
  const m = new THREE[phys ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ roughness: 0.6, ...p });
  if (normal !== undefined) m.normalScale.setScalar(normal);
  return extend(m, zone, ext);
}
export const glow = (color, k = 1, params = {}) => {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), ...params });
  m.userData.noShadow = true; return m;
};
/** Adds only reflections over what is behind it, which is how clean glass reads. */
export function glass(zone, strength = 1) {
  const m = extend(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.03, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: strength, fog: false }), zone);
  m.userData.noShadow = true; m.userData.order = 5; return m;
}

/* ---------- surfaces ---------- */
export function buildMaterials() {
  const f4 = fbm(4, 5, 1), f8 = fbm(8, 5, 5), f32 = fbm(32, 3, 9), f64 = fbm(64, 2, 21), r = rng(7);
  const speck = new Float32Array(4096).map(() => r());
  const hash = (a, b) => speck[((a * 73 + b * 179) % 4096 + 4096) % 4096];

  // 12" vinyl composition tile, worn at the seams
  const floor = scaled(pbr(1024, 5, (u, v, o) => {
    const X = u * 8, Y = v * 8, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, e = Math.min(fx, fy, 1 - fx, 1 - fy);
    const dark = (i + j) & 1, t = hash(i, j) * 0.08 - 0.04, sp = f64(u, v), streak = f32(u * 0.25 + hash(i, j + 9), v) - 0.5;
    const seam = 1 - smooth(0.004, 0.018, e), wear = smooth(0.42, 0.7, f8(u, v)), scuff = smooth(0.66, 0.74, f32(u, v * 0.25)) * 0.12;
    let c = dark ? [0.47, 0.16, 0.12] : [0.80, 0.765, 0.68];
    const k = (1 + t + (sp - 0.5) * 0.3 + streak * 0.16) * (1 - wear * 0.13 - scuff) * (1 - seam * 0.62);
    o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k;
    o[3] = -seam * 0.5 + f4(u, v) * 0.35 + hash(i, j) * 0.05; o[4] = 0.2 + wear * 0.26 + scuff * 1.5 + seam * 0.4 + sp * 0.06;
  }), 2.44);
  // drop ceiling, 2x4 ft lay-in panels
  const ceil = scaled(pbr(1024, 3, (u, v, o) => {
    const X = u * 2, fx = X - Math.floor(X), fy = v, ex = Math.min(fx, 1 - fx) * 0.61, ey = Math.min(fy, 1 - fy) * 1.22, e = Math.min(ex, ey);
    const bar = e < 0.012 ? 1 : 0, pit = smooth(0.68, 0.76, f64(u * 2, v * 2)), age = smooth(0.5, 0.85, f4(u, v));
    const k = bar ? 0.86 : 0.80 * (1 - pit * 0.45) * (1 - age * 0.1) * (0.75 + 0.25 * smooth(0.012, 0.022, e));
    o[0] = k; o[1] = k * 0.98; o[2] = k * (0.93 - age * 0.05); o[3] = bar ? 1.4 : -pit * 0.6; o[4] = bar ? 0.4 : 0.95;
  }), 1.22);
  const plaster = scaled(pbr(512, 1.5, (u, v, o) => {
    const n = f32(u, v), b = f4(u, v), k = 0.74 + (b - 0.5) * 0.09;
    o[0] = k; o[1] = k * 0.965; o[2] = k * 0.87; o[3] = n; o[4] = 0.55 + n * 0.2;
  }), 1.5);
  const subway = scaled(pbr(512, 4, (u, v, o) => {
    const Y = v * 8, j = Math.floor(Y), X = u * 4 + (j & 1) * 0.5, i = Math.floor(X) % 4, fx = X - Math.floor(X), fy = Y - j;
    const e = Math.min(Math.min(fx, 1 - fx) * 2, Math.min(fy, 1 - fy)), g = 1 - smooth(0.02, 0.06, e), k = 0.86 + hash(i, j) * 0.07;
    const m = f8(u, v) * 0.2;
    o[0] = lerp(k, 0.42 - m, g); o[1] = lerp(k * 0.99, 0.38 - m, g); o[2] = lerp(k * 0.94, 0.31 - m, g);
    o[3] = -g * 0.8 + hash(i, j) * 0.1 + f8(u, v) * 0.15; o[4] = lerp(0.09, 0.85, g);
  }), 0.61);
  const brickFn = (pal, mort) => (u, v, o) => {
    const Y = v * 30, j = Math.floor(Y), X = u * 10 + (j & 1) * 0.5, i = Math.floor(X) % 10, w = (f32(u, v) - 0.5) * 0.03;
    const fx = X - Math.floor(X) + w, fy = Y - j + w * 3, e = Math.min(Math.min(fx, 1 - fx) * 3, Math.min(fy, 1 - fy));
    const g = 1 - smooth(0.05, 0.13, e), h = hash(i, j), n = f64(u, v), b = f8(u, v), p = pal[Math.floor(hash(i + 5, j + 31) * pal.length)];
    const k = (0.72 + h * 0.5) * (0.8 + n * 0.4), m = mort * (0.75 + b * 0.5);
    o[0] = lerp(p[0] * k, m, g); o[1] = lerp(p[1] * k, m * 0.94, g); o[2] = lerp(p[2] * k, m * 0.84, g);
    o[3] = -g * 1.3 + n * 0.45 + b * 0.3; o[4] = 0.86 + n * 0.12;
  };
  const brickRed = scaled(pbr(1024, 4, brickFn([[0.42, 0.17, 0.115], [0.36, 0.135, 0.095], [0.47, 0.215, 0.14], [0.29, 0.12, 0.095]], 0.40)), 2.03);
  const brickTan = scaled(pbr(1024, 4, brickFn([[0.55, 0.42, 0.27], [0.49, 0.36, 0.23], [0.60, 0.47, 0.32], [0.44, 0.32, 0.22]], 0.42)), 2.03);
  const asphalt = scaled(pbr(1024, 5, (u, v, o) => {
    const n = f64(u * 4, v * 4), a = f64(u * 2, v * 2), b = f4(u, v), c = Math.abs(f8(u, v) - 0.5), crack = 1 - smooth(0.0, 0.006, c + (f4(u + 0.3, v) > 0.55 ? 1 : 0));
    const k = (0.105 + b * 0.07 + (n > 0.68 ? 0.11 : 0) + (a - 0.5) * 0.06) * (1 - crack * 0.6);
    o[0] = k; o[1] = k * 0.99; o[2] = k * 0.98; o[3] = n * 0.8 + a * 0.6 - crack * 2; o[4] = 0.92 - n * 0.12;
  }), 3);
  const gum = [...Array(46)].map(() => [r(), r(), 0.004 + r() * 0.006, r()]);
  const concrete = scaled(pbr(1024, 3.5, (u, v, o) => {
    const X = u * 2, Y = v * 2, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, e = Math.min(fx, fy, 1 - fx, 1 - fy);
    const g = 1 - smooth(0.004, 0.012, e), n = f64(u * 2, v * 2), b = f4(u, v), st = smooth(0.55, 0.75, f8(u, v));
    let k = (0.43 + hash(i, j + 3) * 0.05 + (n - 0.5) * 0.12 + (b - 0.5) * 0.12) * (1 - st * 0.16) * (1 - g * 0.6), h = n * 0.35 - g * 1.5;
    for (const q of gum) { const d = Math.hypot(u - q[0], v - q[1]); if (d < q[2]) { k *= q[3] > 0.25 ? 0.42 : 1.2; h += 0.4; } }
    o[0] = k; o[1] = k * 0.975; o[2] = k * 0.92; o[3] = h; o[4] = 0.84 + n * 0.1;
  }), 3.05);
  const steel = scaled(pbr(512, 0.6, (u, v, o) => {
    const s = f64(u * 0.25, v * 4), b = f8(u, v); const k = 0.66 + (s - 0.5) * 0.1; o[0] = k; o[1] = k * 1.0; o[2] = k * 1.01; o[3] = s; o[4] = 0.24 + s * 0.16 + b * 0.16;
  }), 0.8);
  const wood = scaled(pbr(512, 3, (u, v, o) => {
    const n = f32(u * 0.125, v * 2), b = f4(u, v), ring = Math.sin((v * 14 + b * 5) * 6.28) * 0.5 + 0.5, k = 0.72 + n * 0.45 + ring * 0.12;
    o[0] = 0.50 * k; o[1] = 0.34 * k; o[2] = 0.20 * k; o[3] = n; o[4] = 0.62 + n * 0.2;
  }), 0.8);
  const card = scaled(pbr(256, 1.2, (u, v, o) => {
    const s = Math.sin(u * 6.28 * 64) * 0.5 + 0.5, n = f32(u, v), k = 0.9 + n * 0.2; o[0] = 0.60 * k; o[1] = 0.44 * k; o[2] = 0.285 * k; o[3] = s * 0.3 + n * 0.3; o[4] = 0.9;
  }), 0.5);
  const laminate = scaled(pbr(512, 0.8, (u, v, o) => {
    const n = f64(u, v), b = f8(u, v), k = 0.33 + (n - 0.5) * 0.3 + (b - 0.5) * 0.1; o[0] = k; o[1] = k * 0.95; o[2] = k * 0.88; o[3] = b * 0.3; o[4] = 0.24 + b * 0.2;
  }), 0.6);
  const plastic = scaled(pbr(256, 1, (u, v, o) => { const n = f64(u, v), b = f8(u, v); o[0] = o[1] = o[2] = 0.95 + (b - 0.5) * 0.08; o[3] = n * 0.5; o[4] = 0.75 + b * 0.35; }), 0.4);
  const stone = scaled(pbr(512, 2.5, (u, v, o) => { const n = f64(u, v), b = f8(u, v), k = 0.8 + (n - 0.5) * 0.3 + (b - 0.5) * 0.35; o[0] = k; o[1] = k * 0.97; o[2] = k * 0.92; o[3] = n * 0.6 + b; o[4] = 0.88; }), 1.2);
  const fabric = scaled(pbr(256, 1.6, (u, v, o) => { const w = Math.sin(u * 6.28 * 60) * Math.sin(v * 6.28 * 60), b = f8(u, v), k = 0.9 + w * 0.05 + (b - 0.5) * 0.25; o[0] = o[1] = o[2] = k; o[3] = w * 0.4 + b; o[4] = 0.8; }), 0.35);
  const bark = scaled(pbr(256, 6, (u, v, o) => { const n = f32(u, v * 0.25), k = 0.6 + n * 0.7; o[0] = 0.27 * k; o[1] = 0.215 * k; o[2] = 0.165 * k; o[3] = n * 2; o[4] = 0.95; }), 0.5);

  const M = { sets: { plaster, brickRed, brickTan, stone, fabric, plastic } };
  // inside
  M.floor = mat('in', { ...floor, normal: 0.5 }, { grime: 0.42 });
  M.ceil = mat('in', { ...ceil, normal: 0.8 }, { grime: 0.12 });
  M.wall = mat('in', { ...plaster, normal: 0.4 }, { grime: 0.2, foot: 0.3 });
  M.subway = mat('in', { ...subway, normal: 0.7 }, { grime: 0.2 });
  M.steel = mat('in', { ...steel, metalness: 1, normal: 0.05 }, { grime: 0.18 });
  M.alu = mat('in', { color: 0xb9bcc0, metalness: 1, roughness: 0.36 }, { grime: 0.2 });
  M.black = mat('in', { ...plastic, color: 0x101112, roughness: 0.55, normal: 0.3 }, { grime: 0.1 });
  M.white = mat('in', { ...plastic, color: 0xdedcd4, roughness: 0.5, normal: 0.3 }, { grime: 0.16, foot: 0.2 });
  M.cream = mat('in', { ...plastic, color: 0xcfc6ae, roughness: 0.5, normal: 0.3 }, { grime: 0.24, foot: 0.3 });
  M.red = mat('in', { ...plastic, color: 0x9c1512, roughness: 0.45, normal: 0.3 }, { grime: 0.2 });
  M.blue = mat('in', { ...plastic, color: 0x143a78, roughness: 0.45, normal: 0.3 }, { grime: 0.2 });
  M.green = mat('in', { ...plastic, color: 0x14502c, roughness: 0.45, normal: 0.3 }, { grime: 0.2 });
  M.orange = mat('in', { ...plastic, color: 0xc4560d, roughness: 0.45, normal: 0.3 }, { grime: 0.2 });
  M.wire = mat('in', { color: 0xc9ccd0, metalness: 0.9, roughness: 0.32 });
  M.laminate = mat('in', { ...laminate, normal: 0.3 }, { grime: 0.15 });
  M.wood = mat('in', { ...wood, normal: 0.6 }, { grime: 0.2 });
  M.card = mat('in', { ...card, normal: 0.5 }, { grime: 0.12 });
  M.pvc = mat('in', { color: 0xf4f6f6, transparent: true, opacity: 0.05, roughness: 0.1, depthWrite: false }); M.pvc.userData.noShadow = true;
  M.inGlass = glass('in', 1); M.led = glow(0xf1f6ff, 3.2); M.tube = glow(0xfff4e2, 5.5);
  // outside
  M.asphalt = mat('out', { ...asphalt, normal: 0.9 }, { grime: 0.3, wet: 1 });
  M.concrete = mat('out', { ...concrete, normal: 0.8 }, { grime: 0.32, wet: 0.55 });
  M.curb = mat('out', { ...stone, color: 0x8d8a84, normal: 0.8 }, { grime: 0.35, wet: 0.4 });
  M.brickRed = mat('out', { ...brickRed, normal: 0.9 }, { grime: 0.42, foot: 0.4 });
  M.brickTan = mat('out', { ...brickTan, normal: 0.9 }, { grime: 0.42, foot: 0.4 });
  M.brickPaint = mat('out', { ...brickRed, map: null, color: 0x59615f, normal: 0.9 }, { grime: 0.4, foot: 0.4 });
  M.brownstone = mat('out', { ...stone, color: 0x6a4433, normal: 0.9 }, { grime: 0.4, foot: 0.35 });
  M.limestone = mat('out', { ...stone, color: 0xaba28f, normal: 0.8 }, { grime: 0.5, foot: 0.3 });
  M.iron = mat('out', { color: 0x15171a, metalness: 0.4, roughness: 0.55 }, { grime: 0.2 });
  M.galv = mat('out', { ...steel, color: 0xa5a8aa, metalness: 0.9, normal: 0.1 }, { grime: 0.4 });
  M.oSteel = mat('out', { ...steel, metalness: 1, normal: 0.05 }, { grime: 0.25 });
  M.cornice = mat('out', { ...stone, color: 0x26382f, normal: 0.4 }, { grime: 0.4 });
  M.oWood = mat('out', { ...wood, normal: 0.7 }, { grime: 0.3 });
  M.oCard = mat('out', { ...card, normal: 0.5 }, { grime: 0.2 });
  M.bark = mat('out', { ...bark, normal: 1.2 });
  M.oWhite = mat('out', { color: 0xcfcdc6, roughness: 0.55 }, { grime: 0.35, foot: 0.3 });
  M.oGreen = mat('out', { color: 0x17442b, roughness: 0.45 }, { grime: 0.25 });
  M.oRed = mat('out', { color: 0x8e1712, roughness: 0.45 }, { grime: 0.25 });
  M.oYellow = mat('out', { color: 0xc99212, roughness: 0.5 }, { grime: 0.25 });
  M.oBlue = mat('out', { color: 0x14366e, roughness: 0.45 }, { grime: 0.25 });
  M.rubber = mat('out', { color: 0x0c0c0d, roughness: 0.85 });
  M.trash = mat('out', { color: 0x08090a, roughness: 0.27 });
  M.paint = mat('out', { color: 0xb9b6ab, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { grime: 0.7, wet: 1 }); M.paint.userData.noShadow = true;
  M.paintY = mat('out', { color: 0xb07a12, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { grime: 0.7, wet: 1 }); M.paintY.userData.noShadow = true;
  M.soil = mat('out', { ...stone, color: 0x2a1f16 });
  M.outGlass = glass('out', 1);
  M.darkGlass = mat('out', { color: 0x070a0d, roughness: 0.05, metalness: 0 });
  return M;
}

import * as THREE from 'three';
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js';
import '@fontsource/anton/latin-400.css'; import '@fontsource/bangers/latin-400.css'; import '@fontsource/pacifico/latin-400.css'; import '@fontsource/archivo-black/latin-400.css'; import '@fontsource/permanent-marker/latin-400.css';
import { Batch, lerp } from './util.js';
import { buildMaterials, zones, wetness, ambient } from './materials.js';
import { Stock } from './products.js';
import { buildStore, ROOM } from './store.js';
import { buildStreet } from './street.js';
import { Player } from './player.js';
import { Audio } from './audio.js';
import { Post } from './post.js';

const $ = (id) => document.getElementById(id), tick = () => new Promise((r) => setTimeout(r, 0));
const progress = (t, f) => { $('bar').style.width = `${f * 100}%`; $('status').textContent = t; return tick(); };

const TIMES = {
  day: { label: 'Afternoon', sun: [0.52, 0.95, 0.42], sunC: 0xffeccd, sunI: 5.5, top: 0x2f6fc4, hor: 0xb9d3e8, low: 0x8e989c, cloud: 0xffffff, cover: 0.45, fog: 0xa9bccb, fogD: 0.006, night: 0.04, wet: 0, sky: 1.15, exIn: 1.15, exOut: 0.9 },
  dusk: { label: 'Blue hour, after rain', sun: [-0.86, 0.16, 0.42], sunC: 0xff8a4a, sunI: 0.9, top: 0x223c74, hor: 0xe8a07a, low: 0x3a3440, cloud: 0xb4808c, cover: 0.55, fog: 0x5c6076, fogD: 0.009, night: 0.8, wet: 1, sky: 1.0, exIn: 1.15, exOut: 1.95 },
  night: { label: '2 AM, wet streets', sun: [0.3, 0.8, 0.4], sunC: 0x7f9bd0, sunI: 0.05, top: 0x03050b, hor: 0x2a2220, low: 0x0c0a0a, cloud: 0x2c2422, cover: 0.6, fog: 0x15131a, fogD: 0.013, night: 1, wet: 1, sky: 0.5, exIn: 1.15, exOut: 2.3 },
};

async function boot() {
  await progress('Unlocking the gate', 0.02);
  const canvas = $('view');
  // no graphics acceleration means every pixel is drawn by the processor: say so, and start with everything light
  const cpu = (() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw new Error('WebGL 2 is not available. Turn on graphics acceleration in the browser settings, or try another browser.'); const i = g.getExtension('WEBGL_debug_renderer_info'), n = String(i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|basic render|software/i.test(n); })();
  const low = cpu || matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('lite');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.className = ''; $('go').disabled = true; $('status').textContent = 'The graphics card ran out of memory. Close other tabs and reload to try again.'; });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.06, 600), post = new Post(renderer, low ? 2 : 4); scene.fog = new THREE.FogExp2(0, 0.01);
  await Promise.all(['Anton', 'Bangers', 'Pacifico', 'Archivo Black', 'Permanent Marker'].map((f) => document.fonts.load(`40px "${f}"`).catch(() => 0)));

  const cache = {}, w = { scene, colliders: [], interact: [], night: [], nightU: { value: 0 }, batch: new Batch(), stock: new Stock(), audio: new Audio(), cached: (k, f) => (cache[k] ??= f()), petT: 0 };
  let tt; w.toast = (t) => { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => ($('toast').className = ''), 2600); };
  await progress('Laying floor tile and brick', 0.06); w.M = buildMaterials();
  await progress('Stocking the shelves', 0.2); buildStore(w); w.batch.build(scene); const shop = new Set(scene.children);
  await progress('Building the block', 0.32); buildStreet(w);
  await progress('Facing products', 0.42); w.batch.build(scene); const outside = scene.children.filter((o) => !shop.has(o)); w.items = w.stock.build(scene);

  // sky
  const S = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, k: { value: 1 }, cov: { value: 0.5 }, t: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: S, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: /* glsl */`varying vec3 d; uniform vec3 top,hor,low,cl,sun,sc; uniform float k,cov,t;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
    float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); float s=max(dot(v,sun),0.); vec3 c=mix(hor,top,pow(y,.42)); c=mix(c,hor*1.5,pow(s,3.)*(1.-y)*.5); c=mix(c,low,smoothstep(.0,-.12,v.y));
      vec2 p=v.xz/(y+.13)*1.1+t*.004; float q=smoothstep(cov,cov+.32,fb(p)+.18*fb(p*3.1)); vec3 cc=mix(cl*.55,cl*1.25,clamp(fb(p+sun.xz*.25)*1.5-.2,0.,1.))+sc*pow(s,8.)*.4; c=mix(c,cc,q*smoothstep(.02,.22,v.y)*.85); c+=sc*pow(s,900.)*18.*(1.-q); gl_FragColor=vec4(c*k,1.); }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // lights: four soft ceiling banks inside, sun or moon, one shadowed street lamp and two fill lamps
  const spot = (x, y, z, tx, ty, tz, c, I, a, sh, d = 0) => { const l = new THREE.SpotLight(c, I, d, a, 1, 2); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); if (sh) { l.castShadow = true; l.shadow.mapSize.setScalar(sh); l.shadow.camera.near = 0.08; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = 5; } scene.add(l, l.target); return l; };
  for (const [x, z] of [[-1.75, -3.1], [1.6, -2.7], [-1.45, -8.6], [2.35, -8.2]]) spot(x, 2.97, z, x, 0, z - 0.01, 0xfff1dc, 21, 1.33, low ? 512 : 1024, 16);
  const lampL = [w.lamps[4], w.lamps[0], w.lamps[3], w.lamps[6]].map((p, i) => spot(p.x, p.y, p.z, p.x, 0, p.z + 0.01, 0xffd9a6, 0, 1.15, i === 0 ? 1024 : 0, 34));
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 4096); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);

  // shadows redraw only when something that casts them moves
  const casters = [], shadows = () => { for (const l of casters) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; };
  scene.traverse((o) => { if (o.isLight && o.castShadow) { o.shadow.autoUpdate = false; casters.push(o); } });
  // reflection volumes
  const zi = zones.in, zo = zones.out; zi.min.value.set(ROOM.x0, 0, ROOM.z0); zi.max.value.set(ROOM.x1, 3, 0); zi.pos.value.set(0.45, 1.55, -5.4); zo.min.value.set(-70, -0.15, 0.4); zo.max.value.set(90, 16, 18.6); zo.pos.value.set(1.5, 1.7, 6.2);
  const pm = new THREE.PMREMGenerator(renderer), capture = (z, size) => { const old = z.env, rt = pm.fromScene(scene, 0, 0.1, 600, { size, position: z.pos.value }); z.env = rt; for (const m of z.mats) { const first = !m.envMap; m.envMap = rt.texture; if (first) m.needsUpdate = true; } old?.dispose(); };
  const grid = new LightProbeGridWebGL(8.02, 3.02, 12.02, 7, 3, 10); grid.position.set(0, 1.5, -6); grid.updateBoundingBox(); const LIT = 1.35; grid.intensity = 0; scene.add(grid); grid._ensureTextures?.(); const probes = 210; let bake = null, ready = false, slow = 0, fade = 0, tod = 'dusk';

  const applyTime = (name) => {
    tod = name; const t = TIMES[name]; const lin = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
    S.top.value.set(t.top); S.hor.value.set(t.hor); S.low.value.set(t.low); S.cl.value.set(t.cloud); S.sc.value.set(t.sunC); S.sun.value.set(...t.sun).normalize(); S.k.value = t.sky; S.cov.value = t.cover;
    sun.color.set(t.sunC); sun.intensity = t.sunI; sun.position.copy(S.sun.value).multiplyScalar(70).add(sun.target.position.set(2, 0, 3)); sun.target.updateMatrixWorld();
    scene.fog.color.copy(lin(t.fog, t.sky)); scene.fog.density = t.fogD; wetness.value = t.wet; w.nightU.value = t.night; w.skyM.color.copy(lin(t.fog, t.sky * 1.15)); w.night.forEach((f) => f(t.night)); lampL.forEach((l) => (l.intensity = t.night * 260)); shadows();
  };
  const Q = new URLSearchParams(location.search), passes = +(Q.get('passes') ?? (low ? 1 : 2));
  applyTime(TIMES[Q.get('time')] ? Q.get('time') : 'dusk');
  renderer.shadowMap.autoUpdate = false; shadows();
  scene.updateMatrixWorld(true);
  { const blank = pm.fromScene(new THREE.Scene(), 0, 0.1, 10, { size: 64 }).texture; for (const z of [zi, zo]) for (const m of z.mats) m.envMap = blank; }
  await progress('Mixing paint', 0.5); { // compile in the background, off the main thread where the browser allows it
    let done = false; renderer.setRenderTarget(post.main); const all = Promise.race([renderer.compileAsync(scene, cam), new Promise((r) => setTimeout(r, 45000))]).then(() => (done = true)), t0 = performance.now();
    while (!done) { await progress('Mixing paint', 0.5 + 0.35 * (1 - Math.exp(-(performance.now() - t0) / 9000))); await new Promise((r) => setTimeout(r, 80)); } await all; renderer.setRenderTarget(null); }
  await progress('Switching on the lights', 0.88); capture(zo, 256); await progress('Polishing the glass', 0.94); capture(zi, 256); if (!cpu) { await tick(); capture(zi, 256); }
  // wait for the GPU between batches; otherwise the bake queues thousands of draws and memory balloons
  const px = new Uint8Array(4), gl = renderer.getContext(), sync = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  const bakeSome = (b, n) => {
    const c = Math.min(n, probes - b.i), amb = ambient.value, li = grid.intensity; ambient.value = 0; grid.intensity = LIT; w.stock.simplify(true); outside.forEach((o) => (o.visible = false));
    grid.bake(renderer, scene, { cubemapSize: 8, near: 0.05, far: 60, start: b.i, count: c, pass: b.p }); b.i += c;
    w.stock.simplify(false); outside.forEach((o) => (o.visible = true)); ambient.value = amb; grid.intensity = li; sync(); if (b.i >= probes) { b.i = 0; b.p++; } return b.p >= passes;
  };
  // Bounced light bakes a few milliseconds per frame while you walk around, then fades in. Devices too slow for it keep the simple ambient light.
  const bakeFrame = () => { const t0 = performance.now(); let n = 0; do { n++; if (bakeSome(bake, 1)) { bake = null; ready = true; capture(zi, low ? 256 : 512); return; } } while (performance.now() - t0 < 7); if (!Q.has('bake') && (performance.now() - t0) / n > 45 && ++slow > 12) bake = null; };
  if (passes) bake = { i: 0, p: 0 };

  // interface
  const player = (w.player = new Player(w, canvas)); let focus = null, hud = true;
  const cycle = () => { const n = Object.keys(TIMES), k = n[(n.indexOf(tod) + 1) % n.length]; applyTime(k); w.toast(TIMES[k].label); capture(zo, low ? 256 : 512); capture(zi, low ? 256 : 512); if (ready) bake = { i: 0, p: 0 }; };
  w.key = (c) => { if (c === 'KeyE') focus?.use(w); else if (c === 'KeyT') cycle(); else if (c === 'KeyM') w.toast(w.audio.mute() ? 'Sound on' : 'Sound off'); else if (c === 'KeyH') { hud = !hud; document.body.classList.toggle('clean', !hud); } };
  $('bt').onclick = cycle; $('bm').onclick = () => w.key('KeyM'); $('bu').onclick = () => w.key('KeyE');
  w.stick = (x, y, m) => { const s = $('stick'); if (x === undefined) { s.style.display = 'none'; return; } s.style.cssText = `display:block;left:${x - 55}px;top:${y - 55}px`; s.firstElementChild.style.transform = `translate(${m.x * 32}px,${m.y * 32}px)`; };
  const enter = () => { player.active = true; document.body.className = 'play'; w.audio.start(); player.lock(); };
  $('go').onclick = enter; if (cpu) $('warn').hidden = false; $('go').disabled = false; $('go').textContent = 'Walk in'; document.body.className = 'ready';
  document.addEventListener('pointerlockchange', () => { $('hint').classList.toggle('on', player.active && !document.pointerLockElement && matchMedia('(pointer:fine)').matches); });

  // resolution follows the frame rate so weaker GPUs stay smooth
  let scale = Math.min(devicePixelRatio, cpu ? 0.5 : low ? 1.1 : 1.5), acc = 0, fr = 0; const fit = () => { renderer.setPixelRatio(1); const W = Math.max(2, Math.round(innerWidth * scale)), H = Math.max(2, Math.round(innerHeight * scale)); renderer.setSize(W, H, false); post.size(W, H); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 78 : 64; cam.updateProjectionMatrix(); }; fit(); addEventListener('resize', fit);
  const fwd = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let ex = null, time = 0, shadowDirty = false;
  const step = (dt) => {
    time += dt; player.update(dt, cam); const ins = player.inside();
    const D = w.door, dist = Math.hypot(player.pos.x - 0.6, player.pos.z - 0.13), want = dist < 1.35 ? 1 : 0; if (want && !D.want) w.audio.chime(); D.want = want; if (Math.abs(D.open - want) > 0.001) { D.open += (want - D.open) * (1 - Math.exp(-dt * 5)); D.node.rotation.y = D.open * -1.5; if (player.pos.z < 0.13 || D.swing) { /* always opens to the street */ } shadowDirty = true; }
    for (const i of w.interact) if (i.node && Math.abs(i.open - i.target) > 0.001) { i.open += (i.target - i.open) * (1 - Math.exp(-dt * 6)); i.node.quaternion.copy(i.base).premultiply(q.setFromAxisAngle(up, i.axis * i.open * -0.0 + -1.5 * i.open)); }
    cam.getWorldDirection(fwd); focus = null; let best = 0.86; if (player.active) for (const i of w.interact) { v.copy(i.p); if (i.node) v.y = Math.max(0.3, Math.min(1.9, cam.position.y + fwd.y * v.distanceTo(cam.position))); v.sub(cam.position); const l = v.length(); if (l < 2.1) { const d = v.dot(fwd) / l; if (d > best) { best = d; focus = i; } } }
    const lab = focus ? (focus.node ? (focus.target ? 'Close ' : 'Open ') : 'Pet the ') + focus.label : ''; if ($('prompt').dataset.t !== lab) { $('prompt').dataset.t = lab; $('ptext').textContent = lab; $('prompt').className = lab ? 'on' : ''; }
    if (w.cat) { const b = 1 + Math.sin(time * (w.petT > 0 ? 3 : 1.7)) * 0.012; w.cat.scale.set(b, b, 1); w.petT -= dt; }
    let near = 0; for (const m of w.movers) { const p = m.node.position, dx = (player.pos.x - p.x) * m.d, block = Math.abs(player.pos.z - p.z) < 1.7 && dx > 0 && dx < 9 && player.pos.z > 4.6; m.s += ((block ? 0 : m.v) - m.s) * (1 - Math.exp(-dt * (block ? 4 : 1))); if (block && dx < 3.2) m.s = 0; p.x += m.d * m.s * dt; if (p.x * m.d > 95) p.x = -95 * m.d; near = Math.max(near, 1 - Math.hypot(player.pos.x - p.x, player.pos.z - p.z) / 22); }
    w.audio.mix(ins, ins ? Math.max(0, 1 - (3.3 - player.pos.x) / 2.5) * 0.7 : 0, Math.max(0, near));
    const t = TIMES[tod], doorway = Math.max(0, Math.min(1, (player.pos.z + 1.6) / 2.6)), e = Math.abs(player.pos.x) < 4.2 ? lerp(t.exIn, t.exOut, doorway) : t.exOut; ex = ex === null ? e : ex + (e - ex) * (1 - Math.exp(-dt * 1.8)); post.exposure = ex;
    dome.position.copy(cam.position); S.t.value = time;
    if (shadowDirty) { for (const l of casters) if (l.isSpotLight && l.position.z > -4 && l.position.z < 0) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    if (ready && fade < 1) { fade = Math.min(1, fade + dt / 1.5); ambient.value = 1 - fade; grid.intensity = LIT * fade; }
  };
  w.step = step; w.bakeStep = () => { if (bake) bakeFrame(); return !!bake; }; w.shot = () => post.render(scene, cam, time); w.renderer = renderer; w.applyTime = applyTime; if (Q.has('debug')) { window.W = w; w.cam = cam; w.post = post; w.setScale = (s) => { scale = s; fit(); }; }
  const clock = new THREE.Timer(); let last = 0;
  if (cpu) post.ao = false; let rest = 0;
  const loop = (now) => {
    requestAnimationFrame(loop); if (w.hold || now < rest) return; clock.update(now); const raw = clock.getDelta(), t0 = performance.now(); step(Math.min(raw, 0.05)); if (bake) bakeFrame(); post.render(scene, cam, time);
    if (!player.active) { sync(); rest = performance.now() + Math.min(2500, (performance.now() - t0 > 40 ? 5 : 0) * (performance.now() - t0)); acc = fr = 0; return; } // leave the start screen responsive
    if (bake || document.visibilityState !== 'visible') return; acc += raw; fr++;
    if (fr >= 45 || (acc > 1.5 && fr > 2)) { const ms = acc / fr * 1000; acc = fr = 0; if (ms > 25 && now - last > 1000) { last = now; if (scale > 0.4) { scale = Math.max(0.4, scale * Math.max(0.6, Math.sqrt(18 / ms))); fit(); } else post.ao = false; } }
  };
  if (!w.hold) requestAnimationFrame(loop);
}
boot().catch((e) => { console.error(e); $('status').textContent = 'This browser could not start the 3D view: ' + e.message; });

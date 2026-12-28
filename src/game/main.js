import icTurn from '@phosphor-icons/core/bold/arrow-clockwise-bold.svg?raw'; import icMove from '@phosphor-icons/core/bold/arrows-out-cardinal-bold.svg?raw'; import icBack from '@phosphor-icons/core/bold/arrow-left-bold.svg?raw'; import icEdit from '@phosphor-icons/core/bold/pencil-simple-bold.svg?raw'; import icPause from '@phosphor-icons/core/bold/pause-bold.svg?raw'; import icOn from '@phosphor-icons/core/bold/speaker-high-bold.svg?raw'; import icOff from '@phosphor-icons/core/bold/speaker-slash-bold.svg?raw';
import A from './assets/sprites.json'; import i0 from './assets/item0.webp'; import i1 from './assets/item1.webp'; import w0 from './assets/who0.webp'; import w1 from './assets/who1.webp'; import r0 from './assets/room0.webp'; import r1 from './assets/room1.webp'; import r2 from './assets/room2.webp';
import { ITEMS, UPGRADES, PRICES, PEOPLE, DOOR, GOALS } from './data.js';
import * as S from './sim.js';

const $ = (id) => document.getElementById(id), HW = A.hw, HH = HW / 2, cv = $('c'), g = cv.getContext('2d'), dark = matchMedia('(prefers-color-scheme:dark)'), still = matchMedia('(prefers-reduced-motion:reduce)'), COND = '"Sofia Sans Condensed Variable","Arial Narrow",sans-serif', money = (v) => (v < 0 ? '-' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('en-US');
const el = (tag, p = {}, ...kids) => { const e = document.createElement(tag); for (const k in p) k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]); e.append(...kids.filter((x) => x !== null && x !== undefined)); return e; };
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture missing')); i.src = src; });
const IMG = {}, KEY = 'bodega-game';
let s = S.fresh(), day = null, speed = 1, tab = 'sell', view = 'shop', pickd = null, ghost = null, dirty = true, W = 0, H = 0, box0 = [0, 0, 1, 1], drop = null, dpr = 1, z = 1, px = 0, py = 0, minZ = 0.2, pops = [], muted = false;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) s = o; muted = localStorage.getItem(KEY + '-mute') === '1'; } catch { /* storage is off: play without saving */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* fine */ } };

/* ---------- sound ---------- */
let ac; const tone = (f, t, d, v = 0.06, type = 'sine') => { if (muted || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(v, T + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, T + d); o.connect(a).connect(ac.destination); o.start(T); o.stop(T + d); };
const SFX = { chime: () => { tone(1047, 0, 0.5, 0.03); tone(784, 0.13, 0.6, 0.03); }, cash: () => { tone(1568, 0, 0.12, 0.04, 'triangle'); tone(2093, 0.07, 0.35, 0.05, 'triangle'); }, sad: () => { tone(233, 0, 0.16, 0.04, 'triangle'); tone(185, 0.12, 0.25, 0.04, 'triangle'); }, put: () => { tone(110, 0, 0.14, 0.16); tone(330, 0.02, 0.06, 0.04, 'square'); }, no: () => tone(140, 0, 0.18, 0.05, 'square') };
addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { /* silent */ } }, { capture: true });
let last = {}; const play = (k) => { const n = performance.now(); if (n - (last[k] || 0) > 160) { last[k] = n; SFX[k](); } };

/* ---------- drawing ---------- */
const sx = (x, y) => (x - y) * HW, sy = (x, y) => (x + y) * HH;
const spr = (key, X, Y, a) => { const f = A.f[key]; if (!f) return; const [n, x, y, w, h, ox, oy, k] = f; if (a !== undefined) g.globalAlpha = a; g.drawImage(IMG[n], x, y, w, h, X - ox / k, Y - oy / k, w / k, h / k); if (a !== undefined) g.globalAlpha = 1; };
const mid = (i) => { const [w, d] = S.foot(i.t, i.r); return [i.x + w / 2, i.y + d / 2, w, d]; };
function quad(x, y, w, d, fill, line) { g.beginPath(); g.moveTo(sx(x, y), sy(x, y)); g.lineTo(sx(x + w, y), sy(x + w, y)); g.lineTo(sx(x + w, y + d), sy(x + w, y + d)); g.lineTo(sx(x, y + d), sy(x, y + d)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 4; g.stroke(); } }
let base = null, baseKey = ''; const PAD = 90, WALL = 98 * A.wall;
const SIGN = { food: 'Deli', coffee: 'Coffee', beer: 'Cold beer', grocery: 'Grocery', drinks: 'Soda', fruit: 'Fresh fruit', flowers: 'Flowers', icecream: 'Ice cream', lotto: 'Lotto', cash: 'ATM', home: 'Household', snacks: 'Chips' };
function backdrop() { // the room plus the shop sign above its walls: your name on one side, what you sell on the other
  const have = Object.keys(SIGN).filter((k) => s.items.some((i) => ITEMS[i.t].sell === k)).map((k) => SIGN[k]), k = s.level + s.name + have; if (k === baseKey) return base;
  const f = A.f[`room/${s.level}/back`], [R, D] = S.room(s); base = document.createElement('canvas'); base.width = f[3]; base.height = f[4] + PAD; const b = base.getContext('2d'); b.drawImage(IMG[f[0]], f[1], f[2], f[3], f[4], 0, PAD, f[3], f[4]);
  const board = (len, dir, X, Y, face, edge, text, size) => { b.setTransform(HW / 100, dir * HH / 100, 0, 0.98, f[5] + X, f[6] + PAD + Y - WALL); b.fillStyle = face; b.fillRect(0, -78, len, 78); b.fillStyle = edge; b.fillRect(0, -82, len, 5); b.fillStyle = '#f6f9fb'; b.textBaseline = 'middle'; b.textAlign = 'center'; b.font = `800 ${size}px ${COND}`; const w = b.measureText(text).width, m = len - 50; if (w > m) b.font = `800 ${size * m / w}px ${COND}`; b.fillText(text, len / 2, -36); };
  let list = ''; b.font = `800 46px ${COND}`; for (const w of have) { const n = list ? list + '    ' + w : w; if (b.measureText(n).width > D * 100 - 50) break; list = n; }
  board(D * 100, -1, sx(0, D), sy(0, D), '#143a88', '#3a63b4', list, 46); board(R * 100, 1, 0, 0, '#1846a3', '#4a74c6', s.name, 68); baseKey = k; return base;
}
/* back to front: a is behind b when it ends before b begins on either floor axis */
const behind = (a, b) => (a.p && b.p ? a.x0 + a.y0 < b.x0 + b.y0 : (a.x1 <= b.x0 + 0.01 || a.y1 <= b.y0 + 0.01) && !(b.x1 <= a.x0 + 0.01 && a.y1 > b.y0 + 0.01) && !(b.y1 <= a.y0 + 0.01 && a.x1 > b.x0 + 0.01));
function sorted(L) { const out = [], st = new Uint8Array(L.length), go = (i) => { if (st[i]) return; st[i] = 1; for (let j = 0; j < L.length; j++) if (j !== i && !st[j] && behind(L[j], L[i])) go(j); out.push(L[i]); }; L.sort((a, b) => a.x1 + a.y1 - b.x1 - b.y1).forEach((_, i) => go(i)); return out; }
const box = (i, extra) => { const [w, d] = S.foot(i.t, i.r); return { x0: i.x, y0: i.y, x1: i.x + w, y1: i.y + d, i, ...extra }; };
const man = (c) => ({ x0: c.x + 0.3, y0: c.y + 0.3, x1: c.x + 0.7, y1: c.y + 0.7, p: c });
const drawMan = (c) => spr(`who/${c.kind}/${c.dir}/${c.moving ? Math.floor(c.walk * 6) % 6 : 's'}`, sx(c.x + 0.5, c.y + 0.5), sy(c.x + 0.5, c.y + 0.5), c.a);
const SKY = [[7, [206, 220, 234]], [10, [181, 209, 235]], [16, [181, 209, 235]], [19, [132, 157, 209]], [21, [58, 80, 142]], [23, [34, 49, 98]]];
function sky(h) { let k = 1; while (k < SKY.length - 1 && h > SKY[k][0]) k++; const [a, A0] = SKY[k - 1], [b, B] = SKY[k], t = Math.max(0, Math.min(1, (h - a) / (b - a))); return `rgb(${A0.map((v, i) => Math.round(v + (B[i] - v) * t))})`; }
function draw() {
  const hour = day ? day.hour : dark.matches ? 20.4 : 11, bg = sky(hour); if (bg !== draw.bg) cv.style.background = draw.bg = bg; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(z * dpr, 0, 0, z * dpr, px * dpr, py * dpr); g.imageSmoothingQuality = 'high';
  const f = A.f[`room/${s.level}/back`]; g.drawImage(backdrop(), -f[5], -f[6] - PAD); const [R, D] = S.room(s);
  if (ghost) {
    g.strokeStyle = '#1846a340'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= R; x++) { g.moveTo(sx(x, 0), sy(x, 0)); g.lineTo(sx(x, D), sy(x, D)); } for (let y = 0; y <= D; y++) { g.moveTo(sx(0, y), sy(0, y)); g.lineTo(sx(R, y), sy(R, y)); } g.stroke();
    quad(DOOR[0], D - 1, 2, 1, '#00000030'); const ok = S.fits(s, ghost), [w, d] = S.foot(ghost.t, ghost.r); for (const [x, y] of S.front(ghost)) if (ITEMS[ghost.t].sell || ghost.t === 'counter' || ghost.t === 'cat') quad(x + 0.08, y + 0.08, 0.84, 0.84, '#1846a338'); quad(ghost.x, ghost.y, w, d, ok ? '#1846a399' : '#a92a20aa', ok ? '#0f2f70' : '#6d1610');
  } else if (pickd) { const [, , w, d] = mid(pickd); for (const [x, y] of S.front(pickd)) quad(x + 0.08, y + 0.08, 0.84, 0.84, '#1846a338'); quad(pickd.x, pickd.y, w, d, '#1846a322', '#1846a3'); }
  const L = s.items.filter((i) => i.id !== ghost?.id).map((i) => box(i)), out = []; if (ghost) L.push(box(ghost, { a: 0.85 })); if (day) for (const c of day.folks) c.y < D - 0.3 ? L.push(man(c)) : out.push(c);
  for (const o of sorted(L)) if (o.p) drawMan(o.p); else { const [x, y] = mid(o.i); let up = 0; if (drop?.id === o.i.id) { const t = Math.min(1, (performance.now() - drop.t) / 260); up = 70 * (1 - t * t); if (t < 1) dirty = true; else drop = null; } spr(`item/${o.i.t}/${o.i.r}`, sx(x, y), sy(x, y) - up, o.a); }
  spr(`room/${s.level}/front`, 0, 0); out.sort((a, b) => a.x + a.y - b.x - b.y).forEach(drawMan);
  dusk(Math.max(0, Math.min(1, (hour - 17.5) / 4)), R, D); if (day) talk();
}
function dusk(n, R, D) { // evening falls on the sidewalk while the shop stays lit and spills light out of the door
  if (!n) return; const P = (x, y, h = 0) => [sx(x, y), sy(x, y) - h], top = WALL + 82, path = (L) => { L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; g.save(); g.globalCompositeOperation = 'source-atop';
  g.beginPath(); g.rect(-4000, -4000, 8000, 8000); path([P(0, D), P(0, D, top), P(0, 0, top), P(R, 0, top), P(R, 0), P(R, D)]); g.fillStyle = `rgba(20,32,84,${0.58 * n})`; g.fill('evenodd');
  const [ax, ay] = P(4, D), [bx, by] = P(4, D + 3), l = g.createLinearGradient(ax, ay, bx, by); l.addColorStop(0, `rgba(255,226,170,${0.6 * n})`); l.addColorStop(1, 'rgba(255,226,170,0)'); g.beginPath(); path([P(DOOR[0], D), P(DOOR[1], D), P(DOOR[1] + 0.9, D + 3), P(DOOR[0] - 0.9, D + 3)]); g.fillStyle = l; g.fill(); g.restore();
}
function talk() { // bubbles and money, in screen pixels so they stay readable at any zoom
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textBaseline = 'middle';
  g.font = `800 21px ${COND}`; g.textAlign = 'center'; for (const p of pops) { const X = px + sx(p.x + 0.5, p.y + 0.5) * z + (p.dx || 0), Y = py + (sy(p.x + 0.5, p.y + 0.5) - 200) * z - p.t * 34; g.globalAlpha = Math.min(1, (1.3 - p.t) * 2); g.lineWidth = 4; g.strokeStyle = '#f6f9fb'; g.lineJoin = 'round'; g.strokeText('+' + money(p.v), X, Y); g.fillStyle = '#1846a3'; g.fillText('+' + money(p.v), X, Y); } g.globalAlpha = 1; g.textAlign = 'left';
  g.font = '600 15px "Sofia Sans Variable",system-ui,sans-serif'; const used = [], C = day.folks.filter((c) => c.sayT > 0).sort((a, b) => b.sayT - a.sayT).slice(0, W < 560 ? 3 : 6);
  for (const c of C) {
    const lines = []; let q = ''; for (const w of c.say.split(' ')) { if (q && g.measureText(q + ' ' + w).width > 160) { lines.push(q); q = w; } else q = q ? q + ' ' + w : w; } lines.push(q); const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 20, h = lines.length * 18 + 12;
    const X = px + sx(c.x + 0.5, c.y + 0.5) * z, Y = py + (sy(c.x + 0.5, c.y + 0.5) - 190) * z; let x = Math.max(6, Math.min(box0[2] - w - 6, X - w / 2)), y = Math.max(box0[1] + 6, Y - h - 8); for (let n = 0; n < 6; n++) { const o = used.find((u) => x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]); if (!o) break; y = o[1] - h - 4; } if (y < box0[1] + 4) continue; used.push([x, y, w, h]);
    g.globalAlpha = Math.min(1, c.sayT * 3); g.fillStyle = c.good ? '#fdfefe' : '#15212e'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); if (y + h > Y - 40) { g.beginPath(); g.moveTo(X - 6, y + h - 1); g.lineTo(X + 6, y + h - 1); g.lineTo(X, y + h + 7); g.fill(); } g.fillStyle = c.good ? '#15212e' : '#f6f9fb'; lines.forEach((l, i) => g.fillText(l, x + 10, y + 15.5 + i * 18)); g.globalAlpha = 1;
  }
}
/* ---------- camera ---------- */
const PHONE = matchMedia('(max-width:759px) and (orientation:portrait)');
function fit() { // the store fills whatever the panel leaves free
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; const phone = PHONE.matches; box0 = phone ? [0, $('hud').offsetHeight, W, H * 0.58] : [0, 0, W - $('panel').offsetWidth, H];
  const [R, D] = S.room(s), [l, t, r, b] = box0, w = r - l - 8, h = b - t - (phone ? 16 : 40), trim = phone ? 0.15 : 1.5, x0 = -(D + trim) * HW, x1 = (R + trim) * HW, y0 = -WALL - 84, y1 = (R + D + (phone ? 1.2 : 2)) * HH;
  z = Math.min(w / (x1 - x0), h / (y1 - y0), 1.15); minZ = z * 0.8; px = l + 4 + (w - (x0 + x1) * z) / 2; py = t + (phone ? 8 : 20) + (h - (y1 - y0) * z) / 2 - y0 * z; dirty = true;
}
const world = (X, Y) => { const a = (X - px) / z / HW, b = (Y - py) / z / HH; return [(a + b) / 2, (b - a) / 2]; };
const zoom = (k, X, Y) => { const n = Math.max(minZ, Math.min(1.6, z * k)); px = X - (X - px) * n / z; py = Y - (Y - py) * n / z; z = n; dirty = true; };
const probe = document.createElement('canvas'); probe.width = probe.height = 1; const pg = probe.getContext('2d', { willReadFrequently: true });
function hit(X, Y) { // tall things are picked by their pixels, front ones first
  const wx = (X - px) / z, wy = (Y - py) / z; for (const o of sorted(s.items.map((i) => box(i))).reverse()) { const [n, x, y, w, h, ox, oy, k] = A.f[`item/${o.i.t}/${o.i.r}`], [a, b] = mid(o.i), u = (wx - sx(a, b)) * k + ox, v = (wy - sy(a, b)) * k + oy; if (u < 0 || v < 0 || u >= w || v >= h) continue; pg.clearRect(0, 0, 1, 1); pg.drawImage(IMG[n], x + u, y + v, 1, 1, 0, 0, 1, 1); if (pg.getImageData(0, 0, 1, 1).data[3] > 120) return o.i; } return null;
}
const moveGhost = (X, Y) => { const [x, y] = world(X, Y), [w, d] = S.foot(ghost.t, ghost.r), [R, D] = S.room(s), nx = Math.max(0, Math.min(R - w, Math.round(x - w / 2))), ny = Math.max(0, Math.min(D - d, Math.round(y - d / 2))); if (nx !== ghost.x || ny !== ghost.y) { ghost.x = nx; ghost.y = ny; dirty = true; show('item'); } };
const pts = new Map(); let drag = 0, pinch = 0;
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = 0; pinch = 0; });
cv.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) { if (ghost && e.pointerType === 'mouse') moveGhost(e.clientX, e.clientY); return; }
  if (pts.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(l / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = l; drag = 99; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; drag += Math.abs(dx) + Math.abs(dy); if (drag < 7) return; if (ghost && e.pointerType !== 'mouse') moveGhost(e.clientX, e.clientY - 30); else { px += dx; py += dy; dirty = true; } p[0] = e.clientX; p[1] = e.clientY;
});
const up = (e) => { const had = pts.delete(e.pointerId); if (!had || e.type === 'pointercancel' || drag >= 7 || pts.size) return; if (ghost) { moveGhost(e.clientX, e.clientY); if (e.pointerType === 'mouse') place(); return; } if (day) return; const i = hit(e.clientX, e.clientY); if (view === 'receipt' || view === 'hello') return; pickd = i === pickd ? null : i; dirty = true; show(pickd ? 'item' : 'shop'); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY); }, { passive: false });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || day || view === 'receipt' || view === 'hello') return; const k = e.key.toLowerCase(); if (k === 'r' && (ghost || pickd)) spin(); else if (k === 'escape') { ghost ? cancel() : (((pickd = null), show('shop'))); dirty = true; } else if (k === 'enter' && ghost && e.target === document.body) place(); else if ((k === 'delete' || k === 'backspace') && pickd) sell(); });

/* ---------- building ---------- */
let tt; const toast = (t) => { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => ($('toast').className = ''), 2800); };
function spot(t, id) { // a sensible first position: back to a wall, still reachable
  const [R, D] = S.room(s), try_ = []; for (let x = 0; x < R; x++) try_.push([x, 0, 0]); for (let y = 0; y < D; y++) try_.push([0, y, 1]); for (let y = 0; y < D; y++) for (let x = 0; x < R; x++) for (const r of [3, 0, 1, 2]) try_.push([x, y, r]);
  let any = null; for (const [x, y, r] of try_) { const i = { id, t, x, y, r }; if (!S.fits(s, i)) continue; any ??= i; s.items.push(i); const f = S.field(s), ok = s.items.every((q) => S.reach(f, q)); s.items.pop(); if (ok) return i; } return any;
}
function buy(t) { const d = ITEMS[t]; if (s.cash < d.cost) { play('no'); return toast(`You need ${money(d.cost - s.cash)} more for that`); } const at = spot(t, s.seq + 1); if (!at) { play('no'); return toast('No room. Move something, or expand the store'); } pickd = null; ghost = { ...at, p: 'fair', day: s.day, buy: d.cost }; dirty = true; show('item'); }
function place() { if (!S.fits(s, ghost)) { play('no'); return toast('That doesn’t fit there'); } const { buy: b, from, ...i } = ghost; if (b) { s.cash -= b; s.seq++; s.items.push(i); } else Object.assign(s.items.find((q) => q.id === i.id), i); ghost = null; if (!still.matches) drop = { id: i.id, t: performance.now() }; play('put'); const f = S.field(s), stuck = s.items.filter((q) => (ITEMS[q.t].sell || q.t === 'counter') && !S.reach(f, q)); if (stuck.length) toast(`Nobody can reach the ${ITEMS[stuck[0].t].name.toLowerCase()}`); refresh('shop'); }
const cancel = () => { ghost = null; refresh('shop'); };
function spin() { const i = ghost || pickd; if (ghost) { ghost.r = (ghost.r + 1) % 4; const [w, d] = S.foot(ghost.t, ghost.r), [R, D] = S.room(s); ghost.x = Math.min(ghost.x, R - w); ghost.y = Math.min(ghost.y, D - d); } else { const n = { ...i }; for (let k = 1; k < 4; k++) { n.r = (i.r + k) % 4; if (S.fits(s, n)) { i.r = n.r; play('put'); save(); break; } } if (i.r !== n.r) { play('no'); toast('No room to turn it here'); } } dirty = true; show('item'); }
function sell() { const v = S.value(s, pickd); s.cash += v; s.items = s.items.filter((i) => i !== pickd); toast(`Sold for ${money(v)}`); pickd = null; refresh('shop'); }
function invest(k) { const u = UPGRADES[k]; if (s.cash < u.cost) return; s.cash -= u.cost; s.ups[k] = 1; if (u.level) s.level = u.level; play('cash'); toast(u.level ? 'You have more floor to work with' : `${u.name}: bought`); pickd = null; refresh('shop'); if (u.level) fit(); }

/* ---------- the panel: one place for everything you read or press ---------- */
const icon = (svg) => { const t = el('template', { innerHTML: svg }); const n = t.content.firstElementChild; n.setAttribute('aria-hidden', 'true'); return n; };
const btn = (text, fn, ic, c = 'btn') => el('button', { className: c, onclick: fn }, ic ? icon(ic) : null, text);
function thumb(key, w, h, crop) { const c = el('canvas', { width: w * 2, height: h * 2 }), [n, x, y, W0, H0, ox] = A.f[key], x2 = c.getContext('2d'); x2.imageSmoothingQuality = 'high'; if (crop) { const q = H0 * 0.34; x2.drawImage(IMG[n], x + Math.max(0, ox - q / 2), y, q, q * h / w, 0, 5, w * 2, h * 2); } else { const k = Math.min(w * 1.84 / W0, h * 1.84 / H0); x2.drawImage(IMG[n], x, y, W0, H0, (w * 2 - W0 * k) / 2, (h * 2 - H0 * k) / 2, W0 * k, H0 * k); } return c; }
const face = (who) => thumb(`who/${who}/0/s`, 44, 52, true), short = (c) => el('span', { className: 'short', textContent: `${money(c - s.cash)} short` });
const cost = (c) => [el('span', { className: 'price', textContent: money(c) }), s.cash < c ? short(c) : null];
const goal = () => GOALS.find((q) => !s.goals[q.id]);
const VIEWS = {
  shop() {
    const asks = (s.asks || []).filter((a) => !s.items.some((i) => i.t === a.t)), up = tab === 'up', n = goal(), open = () => btn('Open store', open_, null, 'go');
    const list = up ? el('div', { className: 'ups' }, ...Object.entries(UPGRADES).filter(([k, u]) => (!u.need || s.ups[u.need])).map(([k, u]) => el('div', { className: 'up' }, el('div', {}, el('b', { textContent: u.name }), el('p', { textContent: u.note })), el('button', { className: 'btn', textContent: s.ups[k] ? 'Done' : money(u.cost), ariaLabel: `${u.name}, ${money(u.cost)}`, disabled: !!s.ups[k] || s.cash < u.cost, onclick: () => invest(k) }))))
      : el('div', { className: 'grid' }, ...Object.entries(ITEMS).filter(([, d]) => d.tab === tab).map(([t, d]) => el('button', { className: 'it', onclick: () => buy(t) }, thumb(`item/${t}/0`, 164, 123), el('b', { textContent: d.name }), ...cost(d.cost))));
    return [el('nav', { className: 'tabs' }, ...[['sell', 'Fixtures'], ['decor', 'Decor'], ['up', 'Upgrades']].map(([k, t]) => el('button', { textContent: t, ariaPressed: String(tab === k), onclick: () => { tab = k; show('shop', true); } })), open()),
      el('div', { className: 'scroll' }, tab === 'sell' && asks.length ? el('div', { className: 'asks' }, el('h3', { textContent: 'Customers asked for' }), ...asks.map((a) => el('button', { className: 'ask', onclick: () => buy(a.t) }, thumb(`item/${a.t}/0`, 104, 78), el('div', {}, el('q', { textContent: a.text }), el('b', { textContent: ITEMS[a.t].name }), el('div', {}, ...cost(ITEMS[a.t].cost)))))) : null, tab === 'sell' && asks.length ? el('h3', { textContent: 'All fixtures' }) : null, list),
      el('div', { className: 'foot' }, el('p', {}, `About ${S.crowd(s)} customers expected today.`, n ? el('br') : null, n ? `Goal: ${n.text.charAt(0).toLowerCase() + n.text.slice(1)} for ${money(n.pay)}.` : null), open())];
  },
  item() {
    const i = ghost || pickd, d = ITEMS[i.t], needs = d.sell || i.t === 'counter', at = S.reach(S.field(s), i), ok = ghost && S.fits(s, ghost), fine = matchMedia('(pointer:fine)').matches; let state = null;
    if (ghost) state = ok ? `${fine ? 'Click the floor to put it down.' : 'Drag it into place.'}${needs ? ' Customers stand on the light blue tiles.' : ''}` : 'It doesn’t fit here'; else if (!at && needs) state = 'Customers can’t reach this'; else if (i.sold !== undefined && d.sell) state = `Yesterday it sold ${i.sold} and made ${money(i.earned)}.`;
    const bad = ghost ? !ok : !at && needs;
    return [el('div', { className: 'scroll' }, el('div', { className: 'item' }, el('div', { className: 'pic' }, thumb(`item/${i.t}/${i.r}`, 344, PHONE.matches ? 344 : 236)), el('div', { className: 'txt' }, el('h2', { textContent: d.name }), el('p', { textContent: d.note })), state ? el('p', { className: bad ? 'bad' : '', textContent: state }) : null,
      !ghost && d.sell && d.unit ? el('div', { className: 'field' }, el('span', { textContent: 'Price' }), el('div', { className: 'seg' }, ...Object.entries(PRICES).map(([k, p]) => el('button', { ariaPressed: String((i.p || 'fair') === k), onclick: () => { i.p = k; save(); show('item'); } }, el('b', { textContent: p.name }), `$${(d.price * p.k).toFixed(2)}`)))) : null,
      el('div', { className: 'acts' }, ghost ? null : btn('Move', () => { ghost = { ...i, from: 1 }; pickd = null; dirty = true; show('item'); }, icMove), btn('Rotate', spin, icTurn), ghost ? btn('Cancel', cancel) : btn(`Sell for ${money(S.value(s, i))}`, sell)))),
      el('div', { className: 'foot' }, ghost ? el('button', { className: 'go', textContent: ghost.buy ? `Place for ${money(ghost.buy)}` : 'Place here', disabled: !ok, onclick: place }) : btn('Back to catalog', () => { pickd = null; dirty = true; show('shop'); }, icBack))];
  },
  live() { return [el('div', { className: 'clock' }, el('h2', { id: 'clock' }), el('p', { id: 'tally' })), el('ul', { id: 'feed' }), el('div', { className: 'foot' }, el('div', { className: 'seg', id: 'speed' }))]; },
  hello() { return [el('div', { className: 'scroll item', style: 'align-content:start;grid-template-columns:minmax(0,1fr)' }, el('h2', { textContent: 'It’s your bodega now' }), el('p', { textContent: `You have a checkout, one grocery shelf and ${money(s.cash)}. Buy fixtures, place them on the floor, then open for the day.` }), el('p', { textContent: 'Customers buy what they can find and reach. When they can’t, they tell you and walk out.' })), el('div', { className: 'foot' }, btn('Set up the store', () => { s.met = 1; refresh('shop'); }, null, 'go'))]; },
  settings() {
    const i = el('input', { id: 'nm', value: s.name, maxLength: 18 }), ok = () => { s.name = i.value.trim() || 'Lucky Star'; refresh('shop'); }; i.onkeydown = (e) => e.key === 'Enter' && ok(); let sure = false;
    const over = btn('Start over', () => { if (!sure) { sure = true; over.textContent = 'Erase this store?'; return; } s = S.fresh(); s.met = 1; pickd = null; refresh('shop'); fit(); });
    return [el('div', { className: 'scroll item', style: 'align-content:start;grid-template-columns:minmax(0,1fr)' }, el('div', { className: 'field' }, el('label', { htmlFor: 'nm', textContent: 'Store name' }), i), el('div', { className: 'acts' }, btn(muted ? 'Sound is off' : 'Sound is on', () => { muted = !muted; try { localStorage.setItem(KEY + '-mute', muted ? '1' : '0'); } catch { /* fine */ } s.name = i.value.trim() || s.name; show('settings'); }, muted ? icOff : icOn), over)), el('div', { className: 'foot' }, btn('Save', ok, null, 'go'))];
  },
  receipt() {
    const r = report, bad = r.said.filter((q) => !q.good).slice(0, 3), good = r.said.filter((q) => q.good).slice(0, 2), up = r.rep - r.was, top = Math.max(1, ...s.hist.map((q) => Math.abs(q.p))), n = goal();
    const say = (q) => el('li', { className: 'say' }, face(q.who), el('div', {}, el('q', { textContent: q.text }), el('small', { textContent: q.n === 1 ? 'Said once' : `Said ${q.n} times` }), el('div', {}, q.good ? null : fix(q.k))));
    return [el('div', { className: 'scroll', style: 'overflow-x:hidden' }, el('div', { className: 'slip feed-out' }, el('h2', { textContent: `Day ${r.day}` }),
      el('dl', {}, ...[['Sales', money(r.sales)], ['Restocking', money(-r.restock)], ['Rent', money(-r.rent)]].flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]), el('dt', { className: 'sum', textContent: 'Profit' }), el('dd', { className: 'sum' + (r.profit < 0 ? ' bad' : ''), textContent: money(r.profit) }), ...[...r.won.map((q) => ['Goal reward', q.pay]), ...(r.loan ? [['Loan from your cousin', r.loan]] : [])].flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: `+${money(b)}` })])),
      el('p', { textContent: `${r.served} served, ${r.lost} walked out. Rating ${(r.rep / 20).toFixed(1)}, ${Math.abs(up) < 0.5 ? 'holding steady' : up > 0 ? 'going up' : 'going down'}.` }), ...r.won.map((q) => el('p', { className: 'won', textContent: `Goal reached: ${q.text.charAt(0).toLowerCase() + q.text.slice(1)}.` })),
      bad.length ? el('h3', { textContent: 'What to fix' }) : null, bad.length ? el('ul', { className: 'quotes' }, ...bad.map(say)) : null, good.length ? el('h3', { textContent: 'What they liked' }) : null, good.length ? el('ul', { className: 'quotes' }, ...good.map(say)) : null,
      s.hist.length > 1 ? el('h3', { textContent: `Profit over ${s.hist.length} days` }) : null, s.hist.length > 1 ? el('div', { className: 'hist', role: 'img', ariaLabel: s.hist.map((q) => `Day ${q.d}: ${money(q.p)}`).join(', ') }, ...s.hist.map((q) => el('i', { className: q.p < 0 ? 'm' : '', style: `height:${Math.abs(q.p) / top * 100}%`, title: `Day ${q.d}: ${money(q.p)}` }))) : null, n ? el('p', { textContent: `Next goal: ${n.text.charAt(0).toLowerCase() + n.text.slice(1)} for ${money(n.pay)}.` }) : null)),
      el('div', { className: 'foot' }, btn(`Set up day ${s.day}`, () => show('shop'), null, 'go'))];
  },
};
/** A complaint you can act on: buys the missing thing, or takes you to the fixture in question. */
function fix(k) {
  const [a, b] = k.split(':'), get = (t) => el('button', { className: 'btn', textContent: `${s.cash < ITEMS[t].cost ? 'Needs' : 'Buy'} ${ITEMS[t].name.toLowerCase()}, ${money(ITEMS[t].cost)}`, disabled: s.cash < ITEMS[t].cost, onclick: () => buy(t) });
  if (a === 'miss') { const t = Object.keys(ITEMS).find((x) => ITEMS[x].sell === b), own = s.items.find((i) => i.t === t); return own ? null : get(t); }
  if (a === 'line' || a === 'noline') return a === 'line' && !s.ups.tap && s.cash >= UPGRADES.tap.cost ? btn(`Get tap to pay, ${money(UPGRADES.tap.cost)}`, () => invest('tap')) : get('counter');
  const i = s.items.find((q) => q.t === b); return i ? btn(a === 'price' ? `Change the price of the ${ITEMS[b].name.toLowerCase()}` : `Move the ${ITEMS[b].name.toLowerCase()}`, () => { pickd = i; dirty = true; show('item'); }) : el('small', { textContent: S.advice(k) });
}
let report = null;
function show(v, top) { const old = $('view').querySelector('.scroll'), y = view === v && !top ? old?.scrollTop : v === 'shop' && !top ? show.y || 0 : 0; if (view === 'shop' && old) show.y = old.scrollTop; view = v; $('view').className = v; $('panel').classList.toggle('tall', v === 'receipt'); $('view').replaceChildren(...VIEWS[v]()); const n = $('view').querySelector('.scroll'); if (n) n.scrollTop = y || 0; hud(); }
let shown = null; const cashText = () => { shown ??= s.cash; if (Math.abs(s.cash - shown) < 1 || still.matches) shown = s.cash; else shown += (s.cash - shown) * 0.18; const t = money(shown); if ($('cash').textContent !== t) $('cash').textContent = t; };
function hud() { $('name').firstElementChild.textContent = s.name; $('name').disabled = !!day; $('stars').style.setProperty('--v', s.rep + '%'); $('stars').ariaLabel = `Rating: ${(s.rep / 20).toFixed(1)} of 5 stars`; $('when').textContent = 'Day ' + (view === 'receipt' ? report.day : s.day); }
function refresh(v = view) { save(); show(v); dirty = true; }

/* ---------- the day ---------- */
function open_() { const f = S.field(s); if (!s.items.some((i) => i.t === 'counter' && S.reach(f, i))) { play('no'); return toast('You need a checkout people can reach'); } ghost = pickd = null; save(); day = S.openDay(s); pops = []; seen = 0; show('live'); speeds(); play('chime'); }
const speeds = () => $('speed').replaceChildren(...[0, 1, 2, 4].map((v) => el('button', { ariaPressed: String(speed === v), ariaLabel: v ? `Speed ${v}` : 'Pause', onclick: () => { speed = v; speeds(); } }, v ? `${v}×` : icon(icPause))));
let seen = 0; function live() {
  const h = Math.floor(day.hour), m = Math.floor((day.hour - h) * 6) * 10, set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; set('clock', `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`); set('tally', `${day.served} served, ${day.lost} walked out`);
  while (seen < day.log.length) { const e = day.log[seen++]; $('feed').append(el('li', { className: 'say new' }, face(e.who), el('div', {}, el('q', { textContent: e.text }), el('small', { textContent: PEOPLE[e.who].name })))); while ($('feed').children.length > 12) $('feed').firstChild.remove(); }
}
function finish() {
  report = S.closeDay(day); day = null; if (!speed) speed = 1; s.asks = report.said.filter((q) => q.k.startsWith('miss:')).slice(0, 3).map((q) => ({ t: Object.keys(ITEMS).find((x) => ITEMS[x].sell === q.k.slice(5)), text: q.text })); show.y = 0; refresh('receipt');
}
$('name').append(icon(icEdit)); $('name').onclick = () => { if (day || ghost) return; pickd = null; dirty = true; show(view === 'settings' ? 'shop' : 'settings'); };

let prev = 0; function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (now - prev) / 1000 || 0); prev = now; cashText(); if (day) { let t = dt * speed; while (t > 0) { S.tick(day, Math.min(t, 1 / 30)); t -= 1 / 30; } for (const e of day.events) if (e.cash) { pops.push({ x: e.x, y: e.y, v: e.cash, t: 0, dx: ((pops.at(-1)?.dx ?? -46) + 92) % 138 - 46 }); play('cash'); } else if (e === 'chime') play('chime'); else if (e === 'sad') play('sad'); day.events.length = 0; pops.forEach((p) => (p.t += dt)); pops = pops.filter((p) => p.t < 1.3); live(); draw(); if (day.done) finish(); } else if (dirty) { dirty = false; draw(); }
}
addEventListener('resize', fit); dark.addEventListener('change', () => (dirty = true));
(async () => {
  Object.assign(IMG, Object.fromEntries(await Promise.all(Object.entries({ item0: i0, item1: i1, who0: w0, who1: w1, room0: r0, room1: r1, room2: r2 }).map(async ([k, u]) => [k, await load(u)]))));
  await Promise.race([Promise.all(['800 20px "Sofia Sans Condensed Variable"', '600 16px "Sofia Sans Variable"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2000))]).catch(() => 0);
  document.body.className = ''; refresh(s.met ? 'shop' : 'hello'); fit(); requestAnimationFrame(loop); if (location.search.includes('debug')) window.G = { get s() { return s; }, get day() { return day; }, get view() { return view; }, set s(v) { s = v; refresh('shop'); fit(); }, S, world, at: (x, y) => [px + sx(x, y) * z, py + sy(x, y) * z], draw };
})().catch((e) => { $('boot').textContent = 'Could not start: ' + e.message; });

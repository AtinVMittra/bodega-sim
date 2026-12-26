import '@fontsource/archivo-black/latin.css'; import '@fontsource/archivo/latin-400.css'; import '@fontsource/archivo/latin-600.css';
import A from './assets/sprites.json'; import i0 from './assets/item0.webp'; import i1 from './assets/item1.webp'; import w0 from './assets/who0.webp'; import w1 from './assets/who1.webp'; import r0 from './assets/room0.webp'; import r1 from './assets/room1.webp'; import r2 from './assets/room2.webp';
import { ITEMS, UPGRADES, PRICES, PEOPLE, DOOR, GOALS, WANTS } from './data.js';
import * as S from './sim.js';

const $ = (id) => document.getElementById(id), HW = A.hw, HH = HW / 2, cv = $('c'), g = cv.getContext('2d'), money = (v) => (v < 0 ? '-' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('en-US');
const el = (tag, p = {}, ...kids) => { const e = document.createElement(tag); for (const k in p) k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]); e.append(...kids.filter((x) => x !== null && x !== undefined)); return e; };
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture missing')); i.src = src; });
const IMG = {}, KEY = 'bodega-game';
let s = S.fresh(), day = null, speed = 1, tab = 'sell', pickd = null, ghost = null, dirty = true, W = 0, H = 0, dpr = 1, z = 1, px = 0, py = 0, minZ = 0.2, pops = [], muted = false;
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
let base = null, baseKey = '';
function backdrop() { // room plus the store's name in neon, drawn once
  const k = s.level + s.name; if (k === baseKey) return base; const f = A.f[`room/${s.level}/back`]; base = document.createElement('canvas'); base.width = f[3]; base.height = f[4]; const b = base.getContext('2d'); b.drawImage(IMG[f[0]], f[1], f[2], f[3], f[4], 0, 0, f[3], f[4]);
  const [R] = S.room(s), big = Math.min(56, R * 100 / Math.max(6, s.name.length) * 1.15); b.setTransform(HW / 100, HH / 100, 0, 0.98, f[5] + HW * 0.4, f[6] + HH * 0.4 - 98 * 1.8); b.font = `400 ${big}px "Archivo Black",Impact,sans-serif`; b.textBaseline = 'alphabetic'; b.shadowColor = '#ff2d2d'; b.shadowBlur = 22; b.fillStyle = '#d3161d'; b.fillText(s.name, 0, 0); b.shadowBlur = 0; b.lineWidth = 2; b.strokeStyle = '#ffd9b8'; b.strokeText(s.name, 0, 0);
  baseKey = k; return base;
}
/* back to front: a is behind b when it ends before b begins on either floor axis */
const behind = (a, b) => (a.p && b.p ? a.x0 + a.y0 < b.x0 + b.y0 : (a.x1 <= b.x0 + 0.01 || a.y1 <= b.y0 + 0.01) && !(b.x1 <= a.x0 + 0.01 && a.y1 > b.y0 + 0.01) && !(b.y1 <= a.y0 + 0.01 && a.x1 > b.x0 + 0.01));
function sorted(L) { const out = [], st = new Uint8Array(L.length), go = (i) => { if (st[i]) return; st[i] = 1; for (let j = 0; j < L.length; j++) if (j !== i && !st[j] && behind(L[j], L[i])) go(j); out.push(L[i]); }; L.sort((a, b) => a.x1 + a.y1 - b.x1 - b.y1).forEach((_, i) => go(i)); return out; }
const box = (i, extra) => { const [w, d] = S.foot(i.t, i.r); return { x0: i.x, y0: i.y, x1: i.x + w, y1: i.y + d, i, ...extra }; };
const man = (c) => ({ x0: c.x + 0.3, y0: c.y + 0.3, x1: c.x + 0.7, y1: c.y + 0.7, p: c });
const drawMan = (c) => spr(`who/${c.kind}/${c.dir}/${c.moving ? Math.floor(c.walk * 6) % 6 : 's'}`, sx(c.x + 0.5, c.y + 0.5), sy(c.x + 0.5, c.y + 0.5), c.a);
const SKY = [[7, [246, 190, 70]], [10, [243, 179, 33]], [16, [243, 179, 33]], [19, [226, 98, 60]], [21, [98, 38, 72]], [23, [58, 27, 66]]];
function sky(h) { let k = 1; while (k < SKY.length - 1 && h > SKY[k][0]) k++; const [a, A0] = SKY[k - 1], [b, B] = SKY[k], t = Math.max(0, Math.min(1, (h - a) / (b - a))); return `rgb(${A0.map((v, i) => Math.round(v + (B[i] - v) * t))})`; }
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = day ? sky(day.hour) : '#f3b321'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(z * dpr, 0, 0, z * dpr, px * dpr, py * dpr); g.imageSmoothingQuality = 'high';
  const f = A.f[`room/${s.level}/back`]; g.drawImage(backdrop(), -f[5], -f[6]); const [R, D] = S.room(s);
  if (ghost) {
    g.strokeStyle = '#ffffff70'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= R; x++) { g.moveTo(sx(x, 0), sy(x, 0)); g.lineTo(sx(x, D), sy(x, D)); } for (let y = 0; y <= D; y++) { g.moveTo(sx(0, y), sy(0, y)); g.lineTo(sx(R, y), sy(R, y)); } g.stroke();
    quad(DOOR[0], D - 1, 2, 1, '#00000030'); const ok = S.fits(s, ghost), [w, d] = S.foot(ghost.t, ghost.r); for (const [x, y] of S.front(ghost)) if (ITEMS[ghost.t].sell || ghost.t === 'counter' || ghost.t === 'cat') quad(x + 0.08, y + 0.08, 0.84, 0.84, '#ffffff9a'); quad(ghost.x, ghost.y, w, d, ok ? '#1f9a4a99' : '#d3161daa', ok ? '#0d5c28' : '#7a0a10');
  } else if (pickd) { const [, , w, d] = mid(pickd); for (const [x, y] of S.front(pickd)) quad(x + 0.08, y + 0.08, 0.84, 0.84, '#ffffff8a'); quad(pickd.x, pickd.y, w, d, '#ffffff55', '#fff'); }
  const L = s.items.filter((i) => i.id !== ghost?.id).map((i) => box(i)), out = []; if (ghost) L.push(box(ghost, { a: 0.85 })); if (day) for (const c of day.folks) c.y < D - 0.3 ? L.push(man(c)) : out.push(c);
  for (const o of sorted(L)) if (o.p) drawMan(o.p); else { const [x, y] = mid(o.i); spr(`item/${o.i.t}/${o.i.r}`, sx(x, y), sy(x, y), o.a); }
  spr(`room/${s.level}/front`, 0, 0); out.sort((a, b) => a.x + a.y - b.x - b.y).forEach(drawMan);
  if (day) talk();
}
function talk() { // bubbles and money, in screen pixels so they stay readable at any zoom
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textBaseline = 'middle';
  g.font = '400 17px "Archivo Black",Impact,sans-serif'; g.textAlign = 'center'; for (const p of pops) { const X = px + sx(p.x + 0.5, p.y + 0.5) * z, Y = py + (sy(p.x + 0.5, p.y + 0.5) - 200) * z - p.t * 34; g.globalAlpha = Math.min(1, (1.3 - p.t) * 2); g.lineWidth = 4; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText('+' + money(p.v), X, Y); g.fillStyle = '#1f7a3f'; g.fillText('+' + money(p.v), X, Y); } g.globalAlpha = 1; g.textAlign = 'left';
  g.font = '600 14px Archivo,system-ui,sans-serif'; const used = [], C = day.folks.filter((c) => c.sayT > 0).sort((a, b) => b.sayT - a.sayT).slice(0, W < 560 ? 3 : 6);
  for (const c of C) {
    const lines = []; let q = ''; for (const w of c.say.split(' ')) { if (q && g.measureText(q + ' ' + w).width > 160) { lines.push(q); q = w; } else q = q ? q + ' ' + w : w; } lines.push(q); const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 20, h = lines.length * 18 + 12;
    const X = px + sx(c.x + 0.5, c.y + 0.5) * z, Y = py + (sy(c.x + 0.5, c.y + 0.5) - 190) * z; let x = Math.max(6, Math.min(W - w - 6, X - w / 2)), y = Math.max(72, Y - h - 8); for (let n = 0; n < 6; n++) { const o = used.find((u) => x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]); if (!o) break; y = o[1] - h - 4; } if (y < 66) continue; used.push([x, y, w, h]);
    g.globalAlpha = Math.min(1, c.sayT * 3); g.fillStyle = c.good ? '#fff' : '#a9141b'; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill(); if (y + h > Y - 40) { g.beginPath(); g.moveTo(X - 6, y + h - 1); g.lineTo(X + 6, y + h - 1); g.lineTo(X, y + h + 7); g.fill(); } g.fillStyle = c.good ? '#2a1210' : '#fff'; lines.forEach((l, i) => g.fillText(l, x + 10, y + 15.5 + i * 18)); g.globalAlpha = 1;
  }
}
/* ---------- camera ---------- */
function fit() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; const foot = document.querySelector('footer').offsetHeight; document.documentElement.style.setProperty('--foot', foot + 'px');
  const [R, D] = S.room(s), top = 74, h = H - top - foot - 14, trim = W < 700 ? 0.35 : 1.4, x0 = -(D + trim) * HW, x1 = (R + trim) * HW, y0 = -98 * A.wall - 14, y1 = (R + D + 1.8) * HH; z = Math.min((W - 8) / (x1 - x0), h / (y1 - y0), 1.05); minZ = z * 0.8; px = (W - (x0 + x1) * z) / 2; py = top + (h - (y1 - y0) * z) / 2 - y0 * z; dirty = true;
}
const world = (X, Y) => { const a = (X - px) / z / HW, b = (Y - py) / z / HH; return [(a + b) / 2, (b - a) / 2]; };
const zoom = (k, X, Y) => { const n = Math.max(minZ, Math.min(1.6, z * k)); px = X - (X - px) * n / z; py = Y - (Y - py) * n / z; z = n; dirty = true; };
const probe = document.createElement('canvas'); probe.width = probe.height = 1; const pg = probe.getContext('2d', { willReadFrequently: true });
function hit(X, Y) { // tall things are picked by their pixels, front ones first
  const wx = (X - px) / z, wy = (Y - py) / z; for (const o of sorted(s.items.map((i) => box(i))).reverse()) { const [n, x, y, w, h, ox, oy, k] = A.f[`item/${o.i.t}/${o.i.r}`], [a, b] = mid(o.i), u = (wx - sx(a, b)) * k + ox, v = (wy - sy(a, b)) * k + oy; if (u < 0 || v < 0 || u >= w || v >= h) continue; pg.clearRect(0, 0, 1, 1); pg.drawImage(IMG[n], x + u, y + v, 1, 1, 0, 0, 1, 1); if (pg.getImageData(0, 0, 1, 1).data[3] > 120) return o.i; } return null;
}
const moveGhost = (X, Y) => { const [x, y] = world(X, Y), [w, d] = S.foot(ghost.t, ghost.r), [R, D] = S.room(s), nx = Math.max(0, Math.min(R - w, Math.round(x - w / 2))), ny = Math.max(0, Math.min(D - d, Math.round(y - d / 2))); if (nx !== ghost.x || ny !== ghost.y) { ghost.x = nx; ghost.y = ny; dirty = true; tool(); } };
const pts = new Map(); let drag = 0, pinch = 0;
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = 0; pinch = 0; });
cv.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) { if (ghost && e.pointerType === 'mouse') moveGhost(e.clientX, e.clientY); return; }
  if (pts.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(l / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = l; drag = 99; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; drag += Math.abs(dx) + Math.abs(dy); if (drag < 7) return; if (ghost && e.pointerType !== 'mouse') moveGhost(e.clientX, e.clientY - 30); else { px += dx; py += dy; dirty = true; } p[0] = e.clientX; p[1] = e.clientY;
});
const up = (e) => { const had = pts.delete(e.pointerId); if (!had || e.type === 'pointercancel' || drag >= 7 || pts.size) return; if (ghost) { moveGhost(e.clientX, e.clientY); if (e.pointerType === 'mouse') place(); return; } if (day) return; const i = hit(e.clientX, e.clientY); pickd = i === pickd ? null : i; dirty = true; tool(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY); }, { passive: false });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || !$('veil').hidden) return; const k = e.key.toLowerCase(); if (k === 'r' && (ghost || pickd)) spin(); else if (k === 'escape') { ghost ? cancel() : ((pickd = null), tool()); dirty = true; } else if (k === 'enter' && ghost && e.target === document.body) place(); else if ((k === 'delete' || k === 'backspace') && pickd) sell(); });

/* ---------- building ---------- */
let tt; const toast = (t) => { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => ($('toast').className = ''), 2600); };
function spot(t, id) { // a sensible first position: back to a wall, still reachable
  const [R, D] = S.room(s), try_ = []; for (let x = 0; x < R; x++) try_.push([x, 0, 0]); for (let y = 0; y < D; y++) try_.push([0, y, 1]); for (let y = 0; y < D; y++) for (let x = 0; x < R; x++) for (const r of [3, 0, 1, 2]) try_.push([x, y, r]);
  let any = null; for (const [x, y, r] of try_) { const i = { id, t, x, y, r }; if (!S.fits(s, i)) continue; any ??= i; s.items.push(i); const f = S.field(s), ok = s.items.every((q) => S.reach(f, q)); s.items.pop(); if (ok) return i; } return any;
}
function buy(t) { const d = ITEMS[t]; if (s.cash < d.cost) { play('no'); return toast(`You need ${money(d.cost - s.cash)} more for that`); } const at = spot(t, s.seq + 1); if (!at) { play('no'); return toast('No room. Move something, or expand the store'); } pickd = null; ghost = { ...at, p: 'fair', day: s.day, buy: d.cost }; dirty = true; tool(); }
function place() { if (!S.fits(s, ghost)) { play('no'); return toast('That doesn’t fit there'); } const { buy: b, from, ...i } = ghost; if (b) { s.cash -= b; s.seq++; s.items.push(i); } else Object.assign(s.items.find((q) => q.id === i.id), i); ghost = null; play('put'); const f = S.field(s), stuck = s.items.filter((q) => (ITEMS[q.t].sell || q.t === 'counter') && !S.reach(f, q)); if (stuck.length) toast(`Nobody can reach the ${ITEMS[stuck[0].t].name.toLowerCase()}`); refresh(); }
const cancel = () => { ghost = null; refresh(); };
function spin() { const i = ghost || pickd; if (ghost) { ghost.r = (ghost.r + 1) % 4; const [w, d] = S.foot(ghost.t, ghost.r), [R, D] = S.room(s); ghost.x = Math.min(ghost.x, R - w); ghost.y = Math.min(ghost.y, D - d); } else { const n = { ...i }; for (let k = 1; k < 4; k++) { n.r = (i.r + k) % 4; if (S.fits(s, n)) { i.r = n.r; play('put'); save(); break; } } if (i.r !== n.r) { play('no'); toast('No room to turn it here'); } } dirty = true; tool(); }
function sell() { const v = S.value(s, pickd); s.cash += v; s.items = s.items.filter((i) => i !== pickd); toast(`Sold for ${money(v)}`); pickd = null; refresh(); }
function tool() {
  const T = $('tool'), i = ghost || pickd; T.hidden = !i || !!day; if (T.hidden) return; const d = ITEMS[i.t], f = S.field(s), at = !ghost && S.reach(f, i), B = (t, fn, c = '') => el('button', { textContent: t, onclick: fn, className: c }); T.replaceChildren();
  T.append(el('h2', { textContent: d.name }), el('p', { textContent: d.note }));
  if (ghost) { const ok = S.fits(s, ghost); T.append(el('p', { className: ok ? '' : 'bad', textContent: ok ? (matchMedia('(pointer:fine)').matches ? 'Click the floor to place it. White tiles are where customers stand.' : 'Drag it into place. White tiles are where customers stand.') : 'Doesn’t fit here' }), el('div', { className: 'btns' }, el('button', { textContent: ghost.buy ? `Place, ${money(ghost.buy)}` : 'Place', className: 'go', disabled: !ok, onclick: place }), B('Rotate', spin), B('Cancel', cancel))); return; }
  if (!at && (d.sell || i.t === 'counter')) T.append(el('p', { className: 'bad', textContent: 'Customers can’t reach this' })); else if (i.sold !== undefined && d.sell) T.append(el('p', { textContent: `Yesterday: sold ${i.sold}, made ${money(i.earned)}` }));
  if (d.sell && d.unit) T.append(el('div', { className: 'seg' }, ...Object.entries(PRICES).map(([k, p]) => el('button', { textContent: `${p.name} $${(d.price * p.k).toFixed(2)}`, ariaPressed: String((i.p || 'fair') === k), onclick: () => { i.p = k; save(); tool(); } }))));
  T.append(el('div', { className: 'btns' }, B('Move', () => { ghost = { ...i, from: 1 }; pickd = null; dirty = true; tool(); }), B('Rotate', spin), B(`Sell, ${money(S.value(s, i))}`, sell), B('Done', () => { pickd = null; dirty = true; tool(); })));
}
function thumb(key, w, h, crop) { const c = el('canvas', { width: w * 2, height: h * 2 }), [n, x, y, W0, H0, ox] = A.f[key], x2 = c.getContext('2d'); x2.imageSmoothingQuality = 'high'; if (crop) { const q = H0 * 0.34; x2.drawImage(IMG[n], x + Math.max(0, ox - q / 2), y, q, q * h / w, 0, 5, w * 2, h * 2); } else { const k = Math.min(w * 2 / W0, h * 2 / H0); x2.drawImage(IMG[n], x, y, W0, H0, (w * 2 - W0 * k) / 2, h * 2 - H0 * k, W0 * k, H0 * k); } return c; }
const thumbs = {};
function cards() {
  $('tabs').replaceChildren(...[['sell', 'Fixtures'], ['decor', 'Decor'], ['up', 'Upgrades']].map(([k, t]) => el('button', { textContent: t, ariaPressed: String(tab === k), onclick: () => { tab = k; cards(); $('cards').scrollLeft = 0; } })));
  $('cards').replaceChildren(...(tab === 'up' ? Object.entries(UPGRADES).filter(([, u]) => !u.need || s.ups[u.need]).map(([k, u]) => el('button', { className: 'card up', disabled: !!s.ups[k] || s.cash < u.cost, onclick: () => invest(k) }, el('b', { textContent: u.name }), el('i', { textContent: u.note }), el('span', { className: s.ups[k] ? 'done' : '', textContent: s.ups[k] ? 'Done' : money(u.cost) })))
    : Object.entries(ITEMS).filter(([, d]) => d.tab === tab).map(([t, d]) => el('button', { className: 'card', disabled: s.cash < d.cost, onclick: () => buy(t) }, (thumbs[t] ??= thumb(`item/${t}/0`, 102, 74)), el('b', { textContent: d.name }), el('span', { textContent: money(d.cost) })))));
}
function invest(k) { const u = UPGRADES[k]; if (s.cash < u.cost) return; s.cash -= u.cost; s.ups[k] = 1; if (u.level) s.level = u.level; play('cash'); toast(u.level ? 'More room to work with' : `${u.name}: done`); pickd = null; refresh(); if (u.level) fit(); }
function hud() { $('cash').textContent = money(s.cash); $('name').textContent = s.name; $('stars').style.setProperty('--v', s.rep + '%'); $('stars').ariaLabel = `Rating: ${(s.rep / 20).toFixed(1)} of 5 stars`; if (!day) $('when').textContent = 'Day ' + s.day; $('snd').textContent = muted ? 'Sound off' : 'Sound on'; }
function refresh() { save(); hud(); cards(); tool(); dirty = true; }

/* ---------- the day ---------- */
const sheet = (...k) => { $('sheet').replaceChildren(...k.filter(Boolean)); $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus(); }, shut = () => ($('veil').hidden = true);
function open_() { const f = S.field(s); if (!s.items.some((i) => i.t === 'counter' && S.reach(f, i))) { play('no'); return toast('You need a checkout people can reach'); } ghost = pickd = null; tool(); save(); day = S.openDay(s); pops = []; $('feed').replaceChildren(); $('build').hidden = true; $('live').hidden = false; speeds(); fit(); play('chime'); }
const speeds = () => $('speed').replaceChildren(...[1, 2, 4].map((v) => el('button', { textContent: v + '×', ariaPressed: String(speed === v), ariaLabel: `Speed ${v}`, onclick: () => { speed = v; speeds(); } })));
let seen = 0; function live() {
  const h = Math.floor(day.hour), m = Math.floor((day.hour - h) * 6) * 10; $('when').textContent = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; $('cash').textContent = money(s.cash); $('tally').textContent = `${day.served} served, ${day.lost} walked out`;
  if (day.log.length < seen) seen = 0; while (seen < day.log.length) { const e = day.log[seen++]; $('feed').append(el('li', {}, el('b', { className: e.good ? 'yes' : 'no', textContent: PEOPLE[e.who].name + ': ' }), e.text)); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
}
function finish() {
  const r = S.closeDay(day); day = null; seen = 0; save(); $('build').hidden = false; $('live').hidden = true; refresh(); fit(); const bad = r.said.filter((q) => !q.good).slice(0, 3), good = r.said.filter((q) => q.good).slice(0, 2), up = r.rep - r.was, top = Math.max(1, ...s.hist.map((q) => Math.abs(q.p)));
  const say = (q) => el('li', {}, thumb(`who/${q.who}/0/s`, 34, 40, true), el('div', {}, el('q', { textContent: q.text }), el('small', { textContent: `${q.n === 1 ? 'Once' : q.n + ' times'}. ${S.advice(q.k)}` })));
  sheet(el('h2', { textContent: `Day ${r.day} is done` }), el('div', { className: 'big ' + (r.profit < 0 ? 'minus' : 'plus'), textContent: money(r.profit) }),
    el('dl', {}, ...[['Sales', money(r.sales)], ['Restocking', money(-r.restock)], ['Rent', money(-r.rent)], ['Customers served', r.served], ['Walked out', r.lost], ['Rating', `${(r.rep / 20).toFixed(1)} stars, ${Math.abs(up) < 0.5 ? 'steady' : up > 0 ? 'going up' : 'going down'}`]].flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: String(b) })])),
    ...r.won.map((q) => el('div', { className: 'won', textContent: `${q.text}: done. The block chipped in ${money(q.pay)}.` })), r.loan ? el('div', { className: 'won', textContent: 'You were running low, so your cousin lent you $200.' }) : null,
    bad.length ? el('h3', { textContent: 'What people complained about' }) : null, bad.length ? el('ul', { className: 'said' }, ...bad.map(say)) : null, good.length ? el('h3', { textContent: 'What they liked' }) : null, good.length ? el('ul', { className: 'said' }, ...good.map(say)) : null,
    s.hist.length > 1 ? el('h3', { textContent: 'Profit, last ' + s.hist.length + ' days' }) : null, s.hist.length > 1 ? el('div', { className: 'hist' }, ...s.hist.map((q) => el('i', { className: q.p < 0 ? 'm' : '', style: `height:${Math.abs(q.p) / top * 100}%`, title: `Day ${q.d}: ${money(q.p)}` }))) : null,
    (() => { const n = GOALS.find((q) => !s.goals[q.id]); return n ? el('p', { style: 'margin:0', textContent: `Next goal: ${n.text.charAt(0).toLowerCase() + n.text.slice(1)}, worth ${money(n.pay)}.` }) : null; })(), el('button', { className: 'go', textContent: `Set up for day ${s.day}`, onclick: shut }));
}
$('open').onclick = open_; $('snd').onclick = () => { muted = !muted; try { localStorage.setItem(KEY + '-mute', muted ? '1' : '0'); } catch { /* fine */ } hud(); };
$('name').onclick = () => { if (day) return; const i = el('input', { id: 'nm', value: s.name, maxLength: 18, ariaLabel: 'Store name' }), ok = () => { s.name = i.value.trim() || 'Lucky Star'; shut(); refresh(); }; i.onkeydown = (e) => e.key === 'Enter' && ok(); let sure = false; const over = el('button', { textContent: 'Start over', onclick: () => { if (!sure) { sure = true; over.textContent = 'Erase this store?'; return; } s = S.fresh(); shut(); refresh(); fit(); } }); sheet(el('h2', { textContent: 'Name your bodega' }), i, el('div', { className: 'btns' }, el('button', { className: 'go', textContent: 'Save', onclick: ok }), el('button', { textContent: muted ? 'Turn sound on' : 'Turn sound off', onclick: (e) => { $('snd').click(); e.target.textContent = muted ? 'Turn sound on' : 'Turn sound off'; } }), over)); };
function welcome() { sheet(el('h2', { textContent: 'It’s your bodega now' }), el('p', { style: 'margin:0', textContent: `You have a checkout, one grocery shelf and ${money(s.cash)}. Buy fixtures from the bar below and place them on the floor. Then open for the day and listen: customers buy what they can find and reach, and walk out when they can’t.` }), el('p', { style: 'margin:0', textContent: 'Tip: put coffee near the door, cold drinks at the back, and small things along the way.' }), el('button', { className: 'go', textContent: 'Set up the store', onclick: () => { s.met = 1; save(); shut(); } })); }

let prev = 0; function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (now - prev) / 1000 || 0); prev = now; if (day) { let t = dt * speed; while (t > 0) { S.tick(day, Math.min(t, 1 / 30)); t -= 1 / 30; } for (const e of day.events) if (e.cash) { pops.push({ x: e.x, y: e.y, v: e.cash, t: 0 }); play('cash'); } else if (e === 'chime') play('chime'); else if (e === 'sad') play('sad'); day.events.length = 0; pops.forEach((p) => (p.t += dt)); pops = pops.filter((p) => p.t < 1.3); live(); draw(); if (day.done) finish(); } else if (dirty) { dirty = false; draw(); }
}
addEventListener('resize', fit);
(async () => {
  Object.assign(IMG, Object.fromEntries(await Promise.all(Object.entries({ item0: i0, item1: i1, who0: w0, who1: w1, room0: r0, room1: r1, room2: r2 }).map(async ([k, u]) => [k, await load(u)]))));
  await Promise.race([Promise.all(['400 20px "Archivo Black"', '400 16px Archivo', '600 16px Archivo'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2000))]).catch(() => 0);
  document.body.className = ''; refresh(); fit(); if (!s.met) welcome(); requestAnimationFrame(loop); if (location.search.includes('debug')) window.G = { get s() { return s; }, get day() { return day; }, set s(v) { s = v; refresh(); fit(); }, S, world, at: (x, y) => [px + sx(x, y) * z, py + sy(x, y) * z], draw };
})().catch((e) => { $('boot').textContent = 'Could not start: ' + e.message; });

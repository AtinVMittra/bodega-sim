import { canvasTex, mat, glow } from './materials.js';
import { font, fit } from './products.js';
import { rng } from './util.js';

const cache = {};
const once = (k, f) => (cache[k] ??= f());

/** Hand-lettered paper sign, the way every bodega does it. */
export const paper = (lines, { bg = '#f7f3df', ink = '#111', w = 384, h = 256, hi = '#c0141c', f = 'm' } = {}, zone = 'in') => once('paper' + lines + bg + zone, () => {
  const t = canvasTex(w, h, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); const r = rng(lines.join('').length * 13);
    for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(80,60,20,${r() * 0.05})`; c.fillRect(r() * w, r() * h, r() * 40, r() * 3); }
    lines.forEach((l, i) => { const hot = l[0] === '!'; c.save(); c.translate(w / 2, h * (i + 0.5) / lines.length * 0.9 + h * 0.05); c.rotate(r.range(-0.02, 0.02)); fit(c, hot ? l.slice(1) : l, 0, 0, w * 0.88, h / lines.length * 0.78, f, hot ? hi : ink); c.restore(); });
    c.fillStyle = '#e8dca880'; c.fillRect(w * 0.4, 0, w * 0.2, h * 0.07);
  });
  return mat(zone, { map: t, roughness: 0.85, side: 2 });
});
export const print = (key, w, h, draw, { k = 0, zone = 'in', ...p } = {}) => once('print' + key + zone, () => {
  const t = canvasTex(w, h, draw); return mat(zone, { map: t, roughness: 0.45, ...(k ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k } : {}), ...p });
});
/** Neon lettering: a white-hot core inside a coloured halo, added over the scene. */
export const neon = (key, w, h, draw, k = 2) => once('neon' + key, () => {
  const t = canvasTex(w, h, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const pen = (color, path) => { for (const [lw, blur, a, col] of [[h * 0.05, h * 0.2, 0.5, color], [h * 0.035, h * 0.05, 1, color], [h * 0.013, 0, 1, '#fff']]) { c.shadowColor = color; c.shadowBlur = blur; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; path(c); } c.globalAlpha = 1; c.shadowBlur = 0; };
    draw(c, w, h, pen);
  });
  const m = glow(0xffffff, k, { map: t, transparent: true, blending: 2, depthWrite: false, side: 2, fog: false }); m.userData.order = 4; return m;
});
export const neonText = (s, color, fnt = 'k') => neon(s + color, 640, 256, (c, w, h, pen) => {
  let px = 170; c.font = font(fnt, px); const m = c.measureText(s).width; if (m > w * 0.84) px *= w * 0.84 / m; c.font = font(fnt, px); pen(color, (q) => q.strokeText(s, w / 2, h / 2));
});

export const MENU = (key, title, rows) => print('menu' + key, 640, 480, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7e0f12'); g.addColorStop(1, '#4d070a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f4c22a'; c.fillRect(0, 0, w, 66); fit(c, title, w / 2, 36, w * 0.9, 50, 'a', '#7e0f12');
  const lh = (h - 84) / rows.length; c.textBaseline = 'middle';
  rows.forEach(([n, p], i) => { const y = 78 + lh * (i + 0.5); c.font = font('k', Math.min(26, lh * 0.62)); c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(n, 24, y, w * 0.72); c.textAlign = 'right'; c.fillStyle = '#ffd84a'; c.fillText(p, w - 24, y); });
}, { k: 0.85 });

export const priceStrip = (seed) => print('price' + seed, 1024, 36, (c, w, h) => {
  c.fillStyle = '#d9d7cf'; c.fillRect(0, 0, w, h); const r = rng(seed * 91 + 3);
  for (let x = 4; x < w - 50; x += r.range(52, 90)) { if (r() < 0.15) continue; c.fillStyle = r() < 0.2 ? '#ffe04a' : '#fbfbf7'; c.fillRect(x, 2, 46, h - 4); c.fillStyle = r() < 0.25 ? '#c0141c' : '#111'; c.font = font('k', 17); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((1 + Math.floor(r() * 7)) + '.' + r.pick(['99', '49', '25', '79', '50']), x + 23, h * 0.42); for (let i = 0; i < 12; i++) if (r() > 0.4) c.fillRect(x + 5 + i * 3, h * 0.72, 1.6, 6); }
});
export const lit = (key, text, bg, fg, { w = 1024, h = 128, k = 1.5, f = 'a', zone = 'in' } = {}) => print('lit' + key, w, h, (c) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); fit(c, text, w / 2, h * 0.54, w * 0.92, h * 0.72, f, fg); }, { k, zone });

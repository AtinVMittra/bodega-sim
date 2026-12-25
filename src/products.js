import * as THREE from 'three';
import { rng, lathe, merge, xf, smooth, boxGeo } from './util.js';
import { canvasTex, mat } from './materials.js';

/* ---------- label artwork: every brand here is invented ---------- */
const F = { a: 'Anton', b: 'Bangers', p: 'Pacifico', k: '"Archivo Black"', m: '"Permanent Marker"' };
export const font = (f, px) => `${px}px ${F[f]}, Impact, sans-serif`;
export function fit(c, text, x, y, maxW, px, f, fill, stroke, sw = 0.12) {
  c.font = font(f, px); const w = c.measureText(text).width; if (w > maxW) px *= maxW / w;
  c.font = font(f, px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = px * sw * 2; c.strokeText(text, x, y); }
  c.fillStyle = fill; c.fillText(text, x, y); return px;
}
const art = {
  burst(c, x, y, w, h, a) { c.fillStyle = a; c.globalAlpha = 0.35; for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283; c.beginPath(); c.moveTo(x + w / 2, y + h * 0.45); c.arc(x + w / 2, y + h * 0.45, h, t, t + 0.17); c.fill(); } c.globalAlpha = 1; },
  wave(c, x, y, w, h, a) { c.fillStyle = a; for (let k = 0; k < 2; k++) { c.globalAlpha = k ? 1 : 0.5; c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 30; i++) c.lineTo(x + w * i / 30, y + h * (0.66 + k * 0.08) + Math.sin(i / 30 * 6.28 + k) * h * 0.06); c.lineTo(x + w, y + h); c.fill(); } c.globalAlpha = 1; },
  stripe(c, x, y, w, h, a) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; for (let i = -3; i < 9; i += 2) { c.beginPath(); c.moveTo(x + w * i / 6, y + h); c.lineTo(x + w * (i + 1) / 6, y + h); c.lineTo(x + w * (i + 4) / 6, y); c.lineTo(x + w * (i + 3) / 6, y); c.fill(); } c.restore(); },
  dots(c, x, y, w, h, a) { c.fillStyle = a; for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + w * (i + (j & 1) * 0.5) / 8, y + h * j / 15, w * 0.055 * (j / 15), 0, 7); c.fill(); } },
  fruit(c, x, y, w, h, a) { const g = [[0.32, 0.74, 0.2], [0.66, 0.78, 0.22], [0.5, 0.66, 0.17]]; for (const [i, j, s] of g) { const X = x + w * i, Y = y + h * j, R = w * s, q = c.createRadialGradient(X - R * 0.35, Y - R * 0.4, R * 0.1, X, Y, R); q.addColorStop(0, '#fff8'); q.addColorStop(0.25, a); q.addColorStop(1, '#0006'); c.fillStyle = a; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); c.fillStyle = q; c.fill(); } c.fillStyle = '#2f7d32'; c.beginPath(); c.ellipse(x + w * 0.56, y + h * 0.58, w * 0.12, w * 0.045, -0.5, 0, 7); c.fill(); },
  chips(c, x, y, w, h, a) { const r = rng(w + a.length); for (let i = 0; i < 9; i++) { const X = x + w * r.range(0.2, 0.8), Y = y + h * r.range(0.62, 0.86), R = w * r.range(0.11, 0.17); c.save(); c.translate(X, Y); c.rotate(r() * 6); c.scale(1, 0.72); const q = c.createRadialGradient(-R * 0.3, -R * 0.3, 0, 0, 0, R); q.addColorStop(0, '#ffe9a6'); q.addColorStop(0.7, a); q.addColorStop(1, '#6b3a08'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.restore(); } },
  city(c, x, y, w, h, a) { c.fillStyle = a; const r = rng(4); for (let i = 0; i < 12; i++) { const H = h * r.range(0.08, 0.27); c.fillRect(x + w * i / 12, y + h - H, w / 12 + 1, H); } c.beginPath(); c.arc(x + w * 0.5, y + h * 0.3, w * 0.33, 0, 7); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1; },
  bowl(c, x, y, w, h, a) { c.fillStyle = '#f4efe2'; c.beginPath(); c.ellipse(x + w / 2, y + h * 0.7, w * 0.34, w * 0.1, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + w / 2, y + h * 0.7, w * 0.34, 0, 3.1416); c.fill(); const r = rng(8); for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? a : '#fff3'; c.beginPath(); c.arc(x + w * (0.5 + r.range(-0.3, 0.3)), y + h * 0.7 + r.range(-0.06, 0.05) * w, w * 0.035, 0, 7); c.fill(); } },
  band(c, x, y, w, h, a) { c.fillStyle = a; c.fillRect(x, y + h * 0.24, w, h * 0.42); },
};
function face(c, x, y, w, h, d) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, d.c[0]); g.addColorStop(1, d.c[3] || d.c[0]); c.fillStyle = g; c.fillRect(x, y, w, h);
  art[d.g]?.(c, x, y, w, h, d.c[1]);
  const words = d.n.split('|'), px = h * (words.length > 1 ? 0.2 : 0.26);
  words.forEach((t, i) => fit(c, t, x + w / 2, y + h * (0.38 + (i - (words.length - 1) / 2) * 0.19), w * 0.86, px, d.f || 'a', d.c[2], d.k));
  if (d.s) { c.fillStyle = '#0005'; fit(c, d.s, x + w / 2, y + h * 0.93, w * 0.8, h * 0.055, 'k', d.t || d.c[2]); }
  if (d.b) { fit(c, d.b, x + w / 2, y + h * 0.13, w * 0.7, h * 0.07, 'k', d.t || d.c[2]); }
  c.restore();
}
function facts(c, x, y, w, h, d) {
  c.fillStyle = d.c[3] || d.c[0]; c.fillRect(x, y, w, h); c.fillStyle = '#f3f1ea'; c.fillRect(x + w * 0.12, y + h * 0.16, w * 0.76, h * 0.44);
  c.fillStyle = '#111'; c.font = font('k', w * 0.1); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('Nutrition Facts', x + w * 0.15, y + h * 0.175, w * 0.7);
  for (let i = 0; i < 11; i++) c.fillRect(x + w * 0.15, y + h * (0.25 + i * 0.03), w * (i % 3 ? 0.5 : 0.7), h * 0.009);
  c.fillStyle = '#fff'; c.fillRect(x + w * 0.2, y + h * 0.68, w * 0.6, h * 0.16); c.fillStyle = '#111'; const r = rng(d.n.length * 7); for (let i = 0; i < 26; i++) c.fillRect(x + w * (0.24 + i * 0.02), y + h * 0.7, w * (r() > 0.5 ? 0.012 : 0.006), h * 0.12);
}
const wrapTex = (d, w = 512, h = 256) => canvasTex(w, h, (c) => { const q = w / 2; facts(c, 0, 0, w, h, d); for (const k of [0, 1]) { face(c, k * q + q * 0.08, 0, q * 0.84, h, d); } });
const flatTex = (d, w = 256, h = 384) => canvasTex(w, h, (c) => face(c, 0, 0, w, h, d));
const boxTex = (d, w = 384, h = 384) => canvasTex(w, h, (c) => { face(c, 0, 0, w * 0.7, h, d); facts(c, w * 0.7, 0, w * 0.3, h, d); });

/* ---------- catalogue: colours are [background, accent, text, bottom] ---------- */
const W = '#fff', K = '#111';
export const CATALOG = {
  can: [
    { n: 'BORO|COLA', s: '12 FL OZ', c: ['#b3121d', '#7d0a12', W, '#8c0d16'], f: 'p', g: 'wave' },
    { n: 'CITRUS|EXPRESS', s: 'LEMON LIME', c: ['#0b8f43', '#f2e205', W, '#04612b'], f: 'b', g: 'burst', k: '#04421e' },
    { n: 'KINGS|GINGER ALE', s: 'EXTRA DRY', c: ['#0f5a3a', '#d8b34a', '#f7e8b8', '#083a24'], f: 'a', g: 'city' },
    { n: 'SUNSET|PARK', b: 'ORANGE SODA', c: ['#f07c0a', '#ffd21f', W, '#d14b02'], f: 'b', g: 'burst', k: '#a33300' },
    { n: 'MALTA|ISLA', s: 'NON-ALCOHOLIC MALT', c: ['#3a1c0f', '#d9a62b', '#f6d987', '#1e0d06'], f: 'a', g: 'band', t: '#f6d987' },
    { n: 'STOOP|SELTZER', s: 'ZERO CALORIES', c: ['#e9eef2', '#59b7d9', '#0f3d66', '#cfe4ee'], f: 'p', g: 'wave' },
    { n: 'BLACK|CHERRY', b: 'NEIGHBORHOOD', c: ['#5b0d2a', '#d8254f', W, '#33051a'], f: 'b', g: 'fruit' },
    { n: 'DIET|BORO', s: '12 FL OZ', c: ['#d9dcdf', '#b3121d', '#b3121d', '#b4b8bc'], f: 'p', g: 'stripe', t: K },
  ],
  tall: [
    { n: 'VOLT|TRAIN', b: 'ENERGY', s: '16 FL OZ', c: ['#0d0e10', '#39ff5a', '#7dff8f', '#000'], f: 'b', g: 'burst' },
    { n: 'RIZE', b: 'ENERGY DRINK', s: 'SUGAR FREE', c: ['#dfe4ea', '#1c5fd0', '#0b2f7a', '#aab6c6'], f: 'a', g: 'stripe' },
    { n: 'BRIDGE|LAGER', s: 'BROOKLYN STYLE', c: ['#12315c', '#d8b13d', '#f3dc98', '#0a1c38'], f: 'a', g: 'city' },
    { n: 'BQE|PILSNER', s: '24 OZ TALLBOY', c: ['#efe7d2', '#b81d1d', '#b81d1d', '#e2d5b4'], f: 'a', g: 'band', t: K },
    { n: 'MANGO|ICED TEA', b: 'BODEGA BREW', c: ['#f5a70f', '#e2470f', W, '#f0790a'], f: 'b', g: 'fruit', k: '#933300' },
    { n: 'HALF &|HALF', b: 'TEA + LEMONADE', c: ['#f3d94a', '#7a4215', '#5a2c0a', '#c9872a'], f: 'p', g: 'wave' },
    { n: 'GREEN TEA', b: 'GINSENG & HONEY', c: ['#9fd4b8', '#e98aa8', '#20543c', '#d9efe0'], f: 'p', g: 'dots' },
    { n: 'NIGHT|SHIFT', b: 'ENERGY', c: ['#2a0b52', '#c13cff', '#e9b8ff', '#0f0322'], f: 'b', g: 'burst' },
  ],
  pet: [
    { n: 'BORO COLA', c: ['#b3121d', '#7d0a12', W], f: 'p', g: 'wave', liq: 0x1a0905, cap: 0xb3121d },
    { n: 'ORANGE', b: 'SUNSET PARK', c: ['#f07c0a', '#ffd21f', W], f: 'b', g: 'burst', liq: 0xe8650a, cap: 0xf07c0a, k: '#a33300' },
    { n: 'CITRUS EXPRESS', c: ['#0b8f43', '#f2e205', W], f: 'b', g: 'burst', liq: 0xa9d48a, cap: 0x0b8f43, k: '#04421e' },
    { n: 'GRAPE', b: 'QUARTER WATER', c: ['#4a1a86', '#a86be0', W], f: 'b', g: 'fruit', liq: 0x32105c, cap: 0x4a1a86 },
    { n: 'BLUE RAZZ', b: 'QUARTER WATER', c: ['#0b56c4', '#61d0ff', W], f: 'b', g: 'burst', liq: 0x0c4fc0, cap: 0xffffff },
    { n: 'FRUIT PUNCH', b: 'SPORT', c: ['#c0112f', '#ff8a5c', W], f: 'a', g: 'stripe', liq: 0xb30a20, cap: 0xf47a1c },
    { n: 'LEMON ICE', b: 'SPORT', c: ['#f3e02a', '#1d8a3a', '#134d22'], f: 'a', g: 'stripe', liq: 0xdfe04a, cap: 0xf47a1c },
    { n: 'PEACH TEA', b: 'STOOP', c: ['#f0c088', '#c5502a', '#6b230d'], f: 'p', g: 'wave', liq: 0x7a3510, cap: 0x6b230d },
  ],
  water: [
    { n: 'CATSKILL', s: 'NATURAL SPRING WATER', c: ['#dcecf5', '#2f7fb8', '#0c3f6e'], f: 'a', g: 'wave', liq: 0xb8d3de, cap: 0xffffff },
    { n: 'TAP CITY', s: 'PURIFIED WATER', c: ['#0f63a8', '#7ad0ff', W], f: 'k', g: 'city', liq: 0xb8d3de, cap: 0x0f63a8 },
  ],
  beer: [
    { n: 'BRIDGE', s: 'LAGER', c: ['#12315c', '#d8b13d', '#f3dc98'], f: 'a', g: 'city', liq: 0x3a1a07 },
    { n: 'NAVY YARD', s: 'INDIA PALE ALE', c: ['#d8622a', '#16324a', '#fff1d6'], f: 'a', g: 'wave', liq: 0x3a1a07 },
    { n: 'ISLA CLARA', s: 'CERVEZA', c: ['#f2ead2', '#12689a', '#0d3f63'], f: 'p', g: 'wave', liq: 0xc7a24a },
    { n: 'RED HOOK|RUBY', s: 'AMBER', c: ['#7c1414', '#e0b04a', '#f7dfa8'], f: 'a', g: 'band', liq: 0x2c1206 },
    { n: 'GREENPOINT', s: 'PILS', c: ['#0d5b36', '#e8e2c8', '#f5f0dc'], f: 'k', g: 'stripe', liq: 0x0e3a1c },
  ],
  juice: [
    { n: 'ORANGE|JUICE', b: 'GROVE ST', c: ['#fff3dc', '#f28a10', '#d85c00'], f: 'a', g: 'fruit', liq: 0xf09a14, cap: 0xf07c0a },
    { n: 'APPLE|JUICE', b: 'GROVE ST', c: ['#f2f4d9', '#b8c91f', '#b3121d'], f: 'a', g: 'fruit', liq: 0xb8741a, cap: 0xb3121d },
    { n: 'PASSION|FRUIT', b: 'TROPI-ISLA', c: ['#f3c219', '#8a1b7c', '#8a1b7c'], f: 'b', g: 'fruit', liq: 0xe0920a, cap: 0x8a1b7c },
    { n: 'WHOLE|MILK', b: 'HUDSON DAIRY', c: ['#fbfbf8', '#c21f1f', '#c21f1f'], f: 'k', g: 'wave', liq: 0xf2efe6, cap: 0xc21f1f },
    { n: '2% MILK', b: 'HUDSON DAIRY', c: ['#fbfbf8', '#1d58b8', '#1d58b8'], f: 'k', g: 'wave', liq: 0xf2efe6, cap: 0x1d58b8 },
  ],
  bag: [
    { n: 'STOOP|CHIPS', b: 'CLASSIC', s: 'NET WT 2 3/4 OZ', c: ['#f4c614', '#e8a31c', '#a3121a', '#eaa60c'], f: 'b', g: 'chips', k: W, t: K },
    { n: 'HOT|FUEGO', b: 'EXTRA PICANTE', s: 'CRUNCHY', c: ['#c2101a', '#ff7a1a', '#ffd52e', '#6d060c'], f: 'b', g: 'chips', k: '#2b0205' },
    { n: 'PLÁTANO|PAPI', b: 'PLANTAIN CHIPS', c: ['#0e7a3c', '#e8b02a', '#fff2a8', '#07502a'], f: 'b', g: 'chips', k: '#033018' },
    { n: 'BLUE|LINE', b: 'COOL RANCH-ISH', c: ['#1450b4', '#efc460', W, '#0b2d70'], f: 'a', g: 'chips' },
    { n: 'SALT &|VINEGAR', b: 'STOOP CHIPS', c: ['#0f8f9c', '#f0c75a', W, '#0a5c66'], f: 'b', g: 'chips', k: '#053a40' },
    { n: 'BBQ|BLOCK|PARTY', b: 'KETTLE', c: ['#5a1f10', '#e0832a', '#ffc861', '#2d0d05'], f: 'b', g: 'chips' },
    { n: 'ONION|LOOPS', b: 'ORIGINAL', c: ['#e8e0c4', '#e0a040', '#1c6b34', '#f4bf3a'], f: 'k', g: 'chips', t: K },
    { n: 'CHEESE|DOODADS', b: 'PUFFED', c: ['#f47a0c', '#ffb52a', W, '#d24c00'], f: 'b', g: 'chips', k: '#1c3f9e' },
    { n: 'LIME|TWISTS', b: 'CHILE Y LIMÓN', c: ['#7b2a94', '#9be03a', '#d9ff7a', '#42105a'], f: 'b', g: 'chips' },
    { n: 'POPPED', b: 'WHITE CHEDDAR', c: ['#151515', '#f2e6b8', '#f7ecc0', '#000'], f: 'a', g: 'chips' },
  ],
  bread: [
    { n: 'HERO|ROLLS', b: 'FLATBUSH BAKING', c: ['#f7efe0', '#d8232a', '#1a4fa0', '#ecd6ac'], f: 'k', g: 'stripe', t: K },
    { n: 'WHITE|BREAD', b: 'FLATBUSH BAKING', c: ['#ffffff', '#ffd21f', '#c21820', '#f2e6d0'], f: 'b', g: 'dots', t: K },
    { n: 'PAN DE|AGUA', b: 'LA ESQUINA', c: ['#e9c27a', '#7a3a10', '#5a2408', '#c98f42'], f: 'p', g: 'wave' },
  ],
  box: [
    { n: 'HONEY|HOOPS', b: 'TOASTED OATS', c: ['#f2b61c', '#c97a10', '#7a2a08', '#e28d0c'], f: 'b', g: 'bowl', k: W, t: K },
    { n: 'COCOA|COMETS', b: 'CEREAL', c: ['#4a2412', '#7b4422', '#ffd23a', '#2b1208'], f: 'b', g: 'bowl', k: '#1c0b04' },
    { n: 'FROST|BITES', b: 'SUGAR FLAKES', c: ['#1467c8', '#e8b24a', W, '#0a3f8c'], f: 'b', g: 'bowl', k: '#04224f' },
    { n: 'RAINBOW|RINGS', b: 'CEREAL', c: ['#d11e6a', '#38c172', '#fff13a', '#8f0e4c'], f: 'b', g: 'bowl', k: '#42052a' },
    { n: 'PANCAKE|MIX', b: 'SUNDAY', c: ['#f6ead0', '#d8902a', '#b3121d', '#e4c890'], f: 'p', g: 'bowl', t: K },
    { n: 'SALTINES', b: 'OVEN CRISP', c: ['#ece9e0', '#1b4d9c', '#ffffff', '#d8d3c2'], f: 'k', g: 'band', t: K },
    { n: 'SPAGHETTI', b: 'NONNA CARROLL', s: 'No. 8', c: ['#0d3d86', '#e8c54a', W, '#082858'], f: 'a', g: 'stripe' },
    { n: 'WHITE|RICE', b: 'LA ABUELA', s: 'LONG GRAIN', c: ['#e8d23a', '#c21820', '#c21820', '#dcb91c'], f: 'k', g: 'bowl', t: K },
  ],
  det: [
    { n: 'BRITE', b: 'LAUNDRY DETERGENT', c: ['#f26a0c', '#ffd21f', '#123c9c'], f: 'b', g: 'burst', k: W, liq: 0xe85a08, cap: 0x123c9c },
    { n: 'SUDS UP', b: 'DISH + LAUNDRY', c: ['#1467c8', '#8fe0ff', W], f: 'b', g: 'dots', liq: 0x1258b0, cap: 0xffffff },
    { n: 'BLEACH', b: 'WHITER', c: ['#f4f4f2', '#1d58b8', '#1d58b8'], f: 'k', g: 'wave', liq: 0xe8e8e6, cap: 0x1d58b8 },
    { n: 'LAVANDA', b: 'LIMPIADOR FRESCO', c: ['#7a3fb0', '#d9b0ff', W], f: 'p', g: 'fruit', liq: 0x6a2fa0, cap: 0x4a1a7a },
  ],
  tin: [
    { n: 'BLACK|BEANS', b: 'LA ABUELA', c: ['#16181c', '#d8a62b', '#ffd96a', '#16181c'], f: 'k', g: 'band' },
    { n: 'PIGEON|PEAS', b: 'LA ABUELA', c: ['#0d6b38', '#f2d21f', W, '#07452a'], f: 'k', g: 'fruit' },
    { n: 'CRUSHED|TOMATOES', b: 'NONNA CARROLL', c: ['#c41a1a', '#f4e8d0', W, '#8a0e0e'], f: 'a', g: 'fruit' },
    { n: 'CHICKEN|NOODLE', b: 'CORNER SOUP', c: ['#b3121d', '#ffffff', '#ffe9a0', '#f2ead8'], f: 'p', g: 'band' },
    { n: 'SWEET|CORN', b: 'UPSTATE', c: ['#1d7a34', '#f7d32a', '#fff6b8', '#0d4c1e'], f: 'b', g: 'dots' },
    { n: 'TUNA', b: 'CHUNK LIGHT', c: ['#0f58a4', '#e8edf2', W, '#083a74'], f: 'k', g: 'wave' },
    { n: 'COCONUT|MILK', b: 'ISLA', c: ['#e9f2ec', '#1a8a5a', '#0b4a32', '#bfe0cc'], f: 'p', g: 'wave' },
    { n: 'SALSA', b: 'EL BARRIO', c: ['#d8431a', '#f7c21f', '#fff1c0', '#9c2408'], f: 'b', g: 'fruit' },
  ],
  bar: [
    { n: 'NOUGAT KNOCKOUT', c: ['#5a2410', '#e0a040', W], f: 'b', g: 'stripe' }, { n: 'PEANUT PUNCH', c: ['#f2a40c', '#b3121d', '#7a1a08'], f: 'b', g: 'stripe' },
    { n: 'MINT LOCAL', c: ['#0f7a5a', '#b8f0d8', W], f: 'k', g: 'wave' }, { n: 'CRISPY K', c: ['#c2101a', '#ff6a5a', W], f: 'k', g: 'stripe' },
    { n: 'SOUR TRAINS', c: ['#1cb04a', '#f7f02a', '#fff'], f: 'b', g: 'burst' }, { n: 'CARAMEL AVE', c: ['#1c3f9e', '#e8b43a', '#ffe08a'], f: 'p', g: 'wave' },
    { n: 'GUMMY RATS', c: ['#8a2bb8', '#ff8ae0', W], f: 'b', g: 'dots' }, { n: 'BUBBLE GUM', c: ['#f06aa8', '#ffd0e8', '#a0104c'], f: 'b', g: 'dots' },
  ],
  pack: [
    { n: 'KINGS', s: 'FULL FLAVOR', c: ['#a81418', '#f0f0ec', W, '#f0f0ec'], f: 'a', g: 'band', t: K }, { n: 'BLUE LINE', s: 'LIGHTS', c: ['#f0f0ec', '#1a4fa0', W, '#dfe5ee'], f: 'a', g: 'band', t: K },
    { n: 'MENTHOL', s: 'COOL', c: ['#0d6b48', '#e8f4ec', '#0d6b48', '#0a5036'], f: 'k', g: 'band' }, { n: 'GOLD', s: '100s', c: ['#c9a24a', '#f4ead0', '#6b4a10', '#b08a34'], f: 'a', g: 'band', t: K },
    { n: 'EMPIRE', s: 'BLACK', c: ['#141416', '#c9a24a', '#141416', '#141416'], f: 'k', g: 'band', t: W },
  ],
  roll: [
    { n: 'MOP-UP', b: 'PAPER TOWEL', c: ['#e8f0f8', '#3a8ad8', '#0f4fa8'], f: 'b', g: 'dots' }, { n: 'BIG WIPE', b: '2-PLY', c: ['#f6f0e4', '#e0602a', '#c03a10'], f: 'k', g: 'wave' },
  ],
  tp: [{ n: 'CLOUD 9', b: 'BATH TISSUE · 9 ROLLS', c: ['#cfe4f6', '#ffffff', '#1a5cb0', '#a8cdf0'], f: 'p', g: 'dots', t: K }, { n: 'SOFT SPOT', b: 'BATH TISSUE', c: ['#f6d0dc', '#ffffff', '#b02a5c', '#eeb0c4'], f: 'p', g: 'dots', t: K }],
  noodle: [{ n: 'RAMEN|CUP', s: 'CHICKEN', c: ['#f6e8c8', '#e0a020', '#b3121d', '#f0cf80'], f: 'b', g: 'burst', t: K }, { n: 'RAMEN|CUP', s: 'PICANTE', c: ['#c2101a', '#ffb52a', W, '#7d0a12'], f: 'b', g: 'burst' }, { n: 'RAMEN|CUP', s: 'SHRIMP', c: ['#f08a6a', '#fff0d8', '#7a1a10', '#e0603a'], f: 'b', g: 'burst' }],
  carton: [
    { n: 'BRIDGE LAGER', b: '12 BOTTLES', c: ['#12315c', '#d8b13d', '#f3dc98', '#0a1c38'], f: 'a', g: 'city' }, { n: 'BORO COLA', b: '12 PACK CANS', c: ['#b3121d', '#7d0a12', W, '#8c0d16'], f: 'p', g: 'wave' },
    { n: 'ISLA CLARA', b: 'CERVEZA 12', c: ['#f2ead2', '#12689a', '#0d3f63', '#d8cca4'], f: 'p', g: 'wave' }, { n: 'NAVY YARD IPA', b: '12 BOTTLES', c: ['#d8622a', '#16324a', '#fff1d6', '#a03c10'], f: 'a', g: 'wave' },
  ],
};

/* ---------- geometry: each kind returns merged geometry with one group per material ---------- */
export const DIM = { can: [0.066, 0.122], tall: [0.066, 0.168], pet: [0.066, 0.235], water: [0.064, 0.215], beer: [0.061, 0.23], juice: [0.1, 0.25], bag: [0.17, 0.25, 0.09], bread: [0.2, 0.15, 0.13], box: [0.19, 0.28, 0.06], det: [0.17, 0.27], tin: [0.076, 0.11], bar: [0.045, 0.145, 0.018], pack: [0.056, 0.088, 0.023], roll: [0.13, 0.28], tp: [0.34, 0.24, 0.24], noodle: [0.095, 0.105], carton: [0.4, 0.26, 0.27] };
const R = (k) => DIM[k][0] / 2 - 0.0015;
function bagGeo(w, h, d, nx = 12, ny = 16) {
  const side = (s) => {
    const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2, e = (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(v) ** 5);
      const cr = Math.sin(u * 9 + v * 3 + s) * 0.0025 * smooth(0.45, 0.9, Math.abs(v)) + Math.sin(u * 4 - v * 7 + s * 2) * 0.0018;
      p.setXYZ(i, p.getX(i) * (1 - 0.07 * (1 - v * v)), p.getY(i) + h / 2, Math.max(0, e) ** 0.6 * d / 2 + cr * (e > 0 ? 1 : 0));
    }
    if (s) g.rotateY(Math.PI); g.computeVertexNormals(); return g;
  };
  return merge([merge([side(0), side(1)])], true);
}
function labelBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); g.clearGroups(); const uv = g.attributes.uv;
  for (let i = 0; i < 24; i++) { const f = i >> 2, u = uv.getX(i), v = uv.getY(i); if (f >= 4) uv.setX(i, u * 0.7); else if (f < 2) uv.setX(i, 0.7 + u * 0.3); else uv.setXY(i, 0.02 + u * 0.05, 0.94 + v * 0.05); }
  return merge([g], true);
}
function geometry(kind) {
  const r = DIM[kind].length === 2 ? R(kind) : 0, H = DIM[kind][1];
  switch (kind) {
    case 'can': case 'tall': return merge([
      lathe([[r * 0.8, 0.004], [r * 0.95, 0.009], [r, 0.016], [r, H * 0.5], [r, H - 0.017], [r * 0.93, H - 0.008], [r * 0.84, H - 0.003]], 24),
      merge([lathe([[0.0001, 0.006], [r * 0.7, 0.005], [r * 0.76, 0], [r * 0.8, 0.004]], 24), lathe([[r * 0.84, H - 0.003], [r * 0.85, H], [r * 0.81, H], [r * 0.78, H - 0.006], [0.0001, H - 0.006]], 24)])], true);
    case 'pet': case 'water': return merge([
      lathe([[r * 1.012, H * 0.40], [r * 1.012, H * 0.66]], 24),
      lathe([[0.0001, 0.004], [r * 0.7, 0], [r * 0.95, 0.008], [r, 0.022], [r * 0.95, H * 0.13], [r, H * 0.2], [r * 0.94, H * 0.27], [r, H * 0.34], [r, H * 0.38], [r, H * 0.68], [r * 0.95, H * 0.74], [r * 0.75, H * 0.82], [r * 0.46, H * 0.89], [r * 0.4, H * 0.92]], 24),
      lathe([[r * 0.43, H * 0.92], [r * 0.45, H * 0.925], [r * 0.45, H * 0.99], [r * 0.41, H], [0.0001, H]], 16)], true);
    case 'beer': return merge([
      merge([lathe([[r * 1.01, H * 0.16], [r * 1.01, H * 0.46]], 24)]),
      lathe([[0.0001, 0.004], [r * 0.85, 0], [r, 0.008], [r, H * 0.3], [r, H * 0.5], [r * 0.92, H * 0.58], [r * 0.58, H * 0.68], [r * 0.44, H * 0.76], [r * 0.41, H * 0.93], [r * 0.45, H * 0.94], [r * 0.43, H * 0.97]], 24),
      lathe([[r * 0.47, H * 0.955], [r * 0.48, H * 0.975], [r * 0.42, H], [0.0001, H]], 20)], true);
    case 'juice': case 'det': {
      const sz = kind === 'det' ? 0.55 : 0.85, S = (g) => g.scale(1, 1, sz);
      const parts = [S(lathe([[r * 1.012, H * 0.2], [r * 1.012, H * 0.6]], 28)),
        S(lathe([[0.0001, 0.003], [r * 0.88, 0], [r, 0.014], [r, H * 0.4], [r, H * 0.64], [r * 0.9, H * 0.74], [r * 0.6, H * 0.84], [r * 0.36, H * 0.89]], 28)),
        lathe([[r * 0.38, H * 0.885], [r * 0.4, H * 0.9], [r * 0.4, H * 0.985], [r * 0.36, H], [0.0001, H]], 18)];
      if (kind === 'det') { const h = new THREE.TorusGeometry(r * 0.34, r * 0.12, 8, 18); h.applyMatrix4(xf(r * 0.62, H * 0.74, 0)); parts[1] = merge([parts[1], h]); }
      return merge(parts, true);
    }
    case 'tin': return merge([lathe([[r * 0.985, 0.005], [r * 0.985, H * 0.5], [r * 0.985, H - 0.005]], 24),
      merge([lathe([[0.0001, 0.004], [r * 0.96, 0.003], [r, 0], [r, 0.005]], 24), lathe([[r, H - 0.005], [r, H], [r * 0.96, H - 0.003], [0.0001, H - 0.004]], 24)])], true);
    case 'noodle': return merge([lathe([[r * 0.72, 0.002], [r * 0.95, H - 0.006]], 24), merge([lathe([[r * 0.95, H - 0.006], [r, H - 0.004], [r, H], [0.0001, H]], 24)])], true);
    case 'roll': return merge([lathe([[r, 0.004], [r, H - 0.004]], 28), lathe([[r, H - 0.004], [r * 0.95, H], [r * 0.32, H], [r * 0.3, H * 0.8], [0.0001, H * 0.8]], 28)], true);
    case 'bag': return bagGeo(...DIM.bag);
    case 'bread': return bagGeo(...DIM.bread, 12, 10);
    default: return labelBox(...DIM[kind]);
  }
}
const label = { can: { metalness: 0.55, roughness: 0.3 }, tall: { metalness: 0.55, roughness: 0.3 }, bag: { metalness: 0.3, roughness: 0.36 }, bread: { roughness: 0.32 }, tp: { roughness: 0.3 }, roll: { roughness: 0.4 }, box: { roughness: 0.5 }, carton: { roughness: 0.5 }, tin: { roughness: 0.42 }, bar: { metalness: 0.25, roughness: 0.35 } };

function proxy([w, h, d = w], groups) { const g = new THREE.BoxGeometry(w * 0.92, h * 0.94, d * 0.92).translate(0, h / 2, 0); g.clearGroups(); if (groups) g.addGroup(0, 36, 0); return g; }

export class Stock {
  constructor() { this.map = new Map(); this.geo = {}; this.tex = {}; this.shared = {}; this.proxy = {}; this.meshes = []; }
  add(kind, id, lit, m) { const k = `${kind}|${id % CATALOG[kind].length}|${lit}`; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(m); }
  materials(kind, id, lit) {
    const d = CATALOG[kind][id], tk = kind + id;
    const map = this.tex[tk] ??= DIM[kind].length === 2 ? wrapTex(d) : kind === 'bag' ? flatTex(d) : kind === 'bread' ? flatTex(d, 384, 288) : kind === 'bar' ? canvasTex(96, 320, (c) => { c.translate(96, 0); c.rotate(Math.PI / 2); face(c, 0, 0, 320, 96, { ...d, g: d.g }); }) : boxTex(d);
    const zone = lit === 'out' ? 'out' : 'in', L = lit === 'led' ? 0.5 : 0; // cooler LEDs sit inside the case, so chilled stock carries their light itself
    const mk = (p) => mat(zone, p), main = mk({ map, ...(label[kind] || { roughness: 0.4 }), ...(L ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: L } : {}) });
    const solid = (c, p) => { const s = `${c}|${lit}|${JSON.stringify(p)}`; return this.shared[s] ??= mk({ color: c, ...(L ? { emissive: c, emissiveIntensity: L * 0.8 } : {}), ...p }); };
    if (d.liq !== undefined) return [main, solid(d.liq, { roughness: 0.08 }), solid(d.cap ?? 0xc9a24a, { roughness: 0.4, metalness: d.cap === undefined ? 0.8 : 0 })];
    if (kind === 'can' || kind === 'tall' || kind === 'tin') return [main, solid(0xc4c7ca, { metalness: 0.95, roughness: 0.28 })];
    if (kind === 'roll' || kind === 'noodle') return [main, solid(0xf2f0ea, { roughness: 0.8 })];
    return [main];
  }
  /** Light baking renders 8-pixel cube faces, so a coloured box stands in for each product. */
  simplify(on) { for (const m of this.meshes) { m.userData.full ??= m.geometry; m.geometry = on ? m.userData.proxy : m.userData.full; } }
  build(parent) {
    const r = rng(99), c = new THREE.Color(); let n = 0;
    for (const [k, ms] of this.map) {
      const [kind, id, lit] = k.split('|'), g = this.geo[kind] ??= geometry(kind), mats = this.materials(kind, +id, lit);
      const im = new THREE.InstancedMesh(g, mats.length > 1 ? mats : mats[0], ms.length);
      ms.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.setScalar(r.range(0.84, 1))); });
      im.castShadow = im.receiveShadow = true; im.userData.proxy = this.proxy[kind] ??= proxy(DIM[kind], g.groups.length); parent.add(im); this.meshes.push(im); n += ms.length;
    }
    return n;
  }
}

/** Faces a shelf the way a store does: runs of one product, slightly uneven, with a few gaps. */
export function face_shelf(kit, r, { x0, x1, y, z, depth, kind, ids, lit = 'no', run = 3, gap = 0.06, tilt = 0, max = 3 }) {
  const D = DIM[kind], w = D[0] + (D.length === 2 ? 0.006 : 0.012), dd = (D[2] ?? D[0]) + 0.006, n = Math.floor((x1 - x0) / w), rows = Math.min(max, Math.max(1, Math.floor(depth / dd))), off = (x1 - x0 - n * w) / 2;
  let id = ids[0], left = 0, q = 0;
  for (let i = 0; i < n; i++) {
    if (left-- <= 0) { id = ids[q++ % ids.length]; left = run - 1 + Math.floor(r() * 2); }
    const missing = r() < gap ? 1 + Math.floor(r() * 2) : 0;
    for (let k = missing; k < rows; k++) {
      const round = D.length === 2;
      kit.stock(kind, id, lit, x0 + off + (i + 0.5) * w + r.range(-0.002, 0.002), y, z - (k + 0.5) * dd - r() * (round ? 0.006 : 0.014), tilt, r.range(-1, 1) * (round ? 0.35 : 0.07), 0);
    }
  }
}

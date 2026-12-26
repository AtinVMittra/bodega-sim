import { ITEMS, UPGRADES, ROOMS, RENT, DOOR, PRICES, PEOPLE, SAY, GOALS } from './data.js';

export const DAY = 75, OPEN = 7, CLOSE = 23, SPEED = 2.1;
const pick = (a) => a[Math.floor(Math.random() * a.length)], DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // which way a fixture's front points at each rotation
export const fresh = () => ({ v: 1, name: 'Lucky Star', day: 1, cash: 600, rep: 50, level: 0, seq: 3, ups: {}, goals: {}, loans: 0, hist: [], items: [{ id: 1, t: 'counter', x: 0, y: 2, r: 1, p: 'fair' }, { id: 2, t: 'shelf', x: 2, y: 0, r: 0, p: 'fair' }] });
export const room = (s) => ROOMS[s.level];
export const foot = (t, r) => (r % 2 ? [ITEMS[t].d, ITEMS[t].w] : [ITEMS[t].w, ITEMS[t].d]);
export function front(i) { // floor tiles customers stand on to use it
  const [w, d] = foot(i.t, i.r), [dx, dy] = DIRS[i.r], out = [];
  if (dy) for (let a = 0; a < w; a++) out.push([i.x + a, dy > 0 ? i.y + d : i.y - 1]); else for (let a = 0; a < d; a++) out.push([dx > 0 ? i.x + w : i.x - 1, i.y + a]);
  return out;
}
export function fits(s, i) {
  const [W, D] = room(s), [w, d] = foot(i.t, i.r); if (i.x < 0 || i.y < 0 || i.x + w > W || i.y + d > D) return false;
  if (i.y + d > D - 1 && i.x < DOOR[1] && i.x + w > DOOR[0]) return false; // keep the doorway clear
  return !s.items.some((o) => { if (o.id === i.id) return false; const [a, b] = foot(o.t, o.r); return i.x < o.x + a && i.x + w > o.x && i.y < o.y + b && i.y + d > o.y; });
}
/** Walking distances from the door over open floor. */
export function field(s, from) {
  const [W, D] = room(s), g = new Int16Array(W * D).fill(-1); for (const i of s.items) { const [w, d] = foot(i.t, i.r); for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) g[(i.y + y) * W + i.x + x] = -2; }
  const q = []; for (const [x, y] of from ?? [[DOOR[0], D - 1], [DOOR[0] + 1, D - 1]]) if (x >= 0 && y >= 0 && x < W && y < D && g[y * W + x] === -1) { g[y * W + x] = 0; q.push([x, y]); }
  for (let k = 0; k < q.length; k++) { const [x, y] = q[k]; for (const [a, b] of DIRS) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < D && g[Y * W + X] === -1) { g[Y * W + X] = g[y * W + x] + 1; q.push([X, Y]); } } }
  return { g, W, D, at: (x, y) => (x < 0 || y < 0 || x >= W || y >= D ? -2 : g[y * W + x]) };
}
export const reach = (f, i) => { let b = null; for (const [x, y] of front(i)) { const v = f.at(x, y); if (v >= 0 && (!b || v < b[2])) b = [x, y, v]; } return b; };
function path(s, a, b) { // from tile a to tile b, preferring straight runs
  const f = field(s, [b]); let [x, y] = a, v = f.at(x, y), d = -1; if (v < 0) return null; const out = [];
  while (v > 0) { let n = -1; for (const k of d >= 0 ? [d, 0, 1, 2, 3] : [0, 1, 2, 3]) if (f.at(x + DIRS[k][0], y + DIRS[k][1]) === v - 1) { n = k; break; } d = n; x += DIRS[n][0]; y += DIRS[n][1]; v--; out.push([x, y]); }
  return out;
}
export const charm = (s) => Math.min(18, s.items.reduce((a, i) => a + (ITEMS[i.t].charm || 0), 0));
export const curb = (s) => { const D = room(s)[1]; return Math.min(3, s.items.filter((i) => ITEMS[i.t].curb && i.y + foot(i.t, i.r)[1] >= D - 1).length); };
export const crowd = (s) => Math.round((10 + s.rep * 0.34 + s.level * 10 + curb(s) * 3 + Math.min(8, s.day)) * (s.ups.sign ? 1.15 : 1) * (s.ups.flyer ? 1.35 : 1));
export const value = (s, i) => (i.day === s.day ? ITEMS[i.t].cost : Math.round(ITEMS[i.t].cost * 0.6));

export function openDay(s) {
  const f = field(s), n = crowd(s), have = new Set(), stock = [];
  for (const i of s.items) { i.sold = 0; i.earned = 0; const at = reach(f, i); stock.push({ i, at, d: ITEMS[i.t] }); if (ITEMS[i.t].sell && at) have.add(ITEMS[i.t].sell); }
  const D = { t: 0, hour: OPEN, s, f, stock, folks: [], log: [], said: {}, served: 0, lost: 0, visits: 0, moods: 0, sales: 0, restock: 0, missed: 0, done: false, events: [], have, queues: new Map(), due: [] };
  for (const q of stock) if (q.i.t === 'counter' && q.at) { const p = path(s, [q.at[0], q.at[1]], [DOOR[0], room(s)[1] - 1]) || []; D.queues.set(q.i.id, { at: q.at, line: [], slots: [[q.at[0], q.at[1]], ...p], item: q.i }); }
  for (let k = 0; k < n; k++) { // two rushes: morning and after work
    const u = Math.random(), h = u < 0.32 ? 7.2 + Math.random() * 2.6 : u < 0.64 ? 16 + Math.random() * 3.5 : 7 + Math.random() * 15; D.due.push(h);
  }
  D.due.sort((a, b) => a - b); return D;
}
function note(D, c, kind, text, good) { c.say = text; c.sayT = 2.9; c.good = good; const key = kind; (D.said[key] ??= { n: 0, text, good, who: c.kind }).n++; D.log.push({ who: c.kind, text, good, hour: D.hour }); D.events.push(good ? 'happy' : 'sad'); }
function weigh(w, have) { let t = 0; const e = Object.entries(w).map(([k, v]) => [k, (t += v * (have.has(k) ? 2.6 : 0.7))]); const r = Math.random() * t; return e.find((x) => r < x[1])[0]; }
function spawn(D) {
  const h = D.hour, ks = Object.keys(PEOPLE).filter((k) => h >= PEOPLE[k].when[0] && h <= PEOPLE[k].when[1]), kind = pick(ks), P = PEOPLE[kind], wants = new Set(); for (let k = 1 + Math.floor(Math.random() * 2.4); k--;) wants.add(weigh(P.want, D.have));
  const [W, H] = room(D.s), side = Math.random() < 0.5; const c = { kind, P, wants: [...wants], x: side ? -0.1 : W + 2, y: H + 1.3 + Math.random(), dir: 0, walk: Math.random(), mode: 'arrive', cart: [], bill: 0, cost: 0, cash: P.budget * (0.8 + Math.random() * 0.5), mood: 60 + charm(D.s), t: 0, seen: new Set(), a: 0, hits: 0 };
  c.path = [[DOOR[0] + 0.5, c.y - 0.5], [DOOR[0] + 0.5, H - 1]]; D.folks.push(c); D.visits++;
}
const tile = (c) => [Math.max(0, Math.round(c.x)), Math.max(0, Math.round(c.y))];
function go(D, c, to, mode) { const D1 = room(D.s)[1] - 1, a = tile(c); a[1] = Math.min(a[1], D1); const p = path(D.s, a, to); if (!p) return false; c.path = p; c.mode = mode; return true; }
function leave(D, c, mad) { const [W, H] = room(D.s), side = Math.random() < 0.5, y = H + 1.2 + Math.random(); c.gone = mad ? 'lost' : 'served'; if (!go(D, c, [DOOR[0] + (Math.random() < 0.5 ? 1 : 0), H - 1], 'leave')) c.path = []; c.mode = 'leave'; const lx = c.path.length ? c.path.at(-1)[0] : c.x; c.path.push([lx, y], [side ? -0.2 : W + 2, y]); D.moods += Math.max(0, Math.min(100, c.mood)); if (mad) { D.lost++; } else D.served++; }
function next(D, c) { // decide what to do now
  while (c.wants.length) {
    const w = c.wants[0], opts = D.stock.filter((q) => q.d.sell === w), ok = opts.filter((q) => q.at);
    if (!opts.length) { c.wants.shift(); c.mood -= 15; note(D, c, 'miss:' + w, pick(SAY.miss[w]), false); D.missed++; c.mode = 'think'; c.t = 1.1; return; }
    if (!ok.length) { c.wants.shift(); c.mood -= 17; note(D, c, 'blocked:' + opts[0].i.t, pick(SAY.blocked), false); D.missed++; c.mode = 'think'; c.t = 1.2; return; }
    ok.sort((a, b) => Math.abs(a.at[0] - c.x) + Math.abs(a.at[1] - c.y) - Math.abs(b.at[0] - c.x) - Math.abs(b.at[1] - c.y)); const q = ok[0]; c.target = q; if (go(D, c, [q.at[0], q.at[1]], 'shop')) return; c.wants.shift();
  }
  if (!c.cart.length) return leave(D, c, true);
  const qs = [...D.queues.values()].sort((a, b) => a.line.length - b.line.length); if (!qs.length) { c.mood -= 30; note(D, c, 'noline', pick(SAY.noline), false); return leave(D, c, true); }
  c.q = qs[0]; c.q.line.push(c); c.wait = 0; c.slot = -1; c.mode = 'queue'; c.path = [];
}
function take(D, c, q, impulse) {
  const p = q.d.price * PRICES[q.i.p || 'fair'].k; if (p > c.cash - c.bill) { if (!impulse) c.mood -= 2; return false; }
  if (q.i.p === 'high' && Math.random() < (0.15 + c.P.thrift * (impulse ? 1 : 0.7))) { if (!impulse) { c.mood -= 14; note(D, c, 'price:' + q.i.t, pick(SAY.price), false); D.missed++; } return false; }
  if (q.i.p === 'high') c.mood -= 12; if (q.i.p === 'low') { c.mood += 5; if (Math.random() < 0.25) note(D, c, 'cheap', pick(SAY.cheap), true); }
  let n = 1; if (!impulse && !['cash', 'lotto'].includes(q.d.sell)) while (n < 3 && Math.random() < 0.5 && p * (n + 1) <= c.cash - c.bill) n++;
  c.cart.push(q); c.lots = (c.lots || []).concat([[q, n]]); c.bill += p * n; c.cost += q.d.unit * n; c.hits++; if (q.d.sell === 'cash') c.cash += 40; return true;
}
function passing(D, c) { // impulse buys from whatever is within arm's reach
  const [x, y] = tile(c), k = x + ',' + y; if (c.last === k) return; c.last = k;
  for (const q of D.stock) { if (!q.at || c.seen.has(q.i.id) || !front(q.i).some(([a, b]) => a === x && b === y)) continue; c.seen.add(q.i.id);
    if (q.i.t === 'cat' && Math.random() < 0.5) { c.mood += 8; note(D, c, 'cat', pick(SAY.cat), true); continue; }
    if (q.d.sell && !c.cart.includes(q) && Math.random() < 0.09 * (q.d.grab || 0.6) * (c.mode === 'queue' ? 2 : 1) && take(D, c, q, true)) { c.mood += 3; if (Math.random() < 0.6) note(D, c, 'grab', pick(SAY.grab), true); } }
}
function move(c, dt, k = 1) {
  const p = c.path[0]; if (!p) return true; const dx = p[0] - c.x, dy = p[1] - c.y, l = Math.hypot(dx, dy), s = SPEED * k * dt; if (l > 0.01) c.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
  c.moving = true; c.walk = (c.walk + dt * 1.35 * k) % 1; if (l <= s) { c.x = p[0]; c.y = p[1]; c.path.shift(); return !c.path.length; } c.x += dx / l * s; c.y += dy / l * s; return false;
}
const face = (c, i) => (c.dir = (i.r + 2) % 4);
export function tick(D, dt) {
  D.t += dt; D.hour = Math.min(CLOSE, OPEN + D.t / DAY * (CLOSE - OPEN)); while (D.due.length && D.due[0] <= D.hour) { D.due.shift(); spawn(D); }
  for (const c of D.folks) {
    c.moving = false; c.sayT -= dt; c.a = Math.min(1, c.a + dt * 3);
    if (c.mode === 'arrive') { if (move(c, dt)) { D.events.push('chime'); if (charm(D.s) > 9 && Math.random() < 0.15) note(D, c, 'charm', pick(SAY.charm), true); next(D, c); } }
    else if (c.mode === 'think') { if ((c.t -= dt) <= 0) next(D, c); }
    else if (c.mode === 'shop') { passing(D, c); if (move(c, dt)) { face(c, c.target.i); if (c.target.at[2] > 13) { c.mood -= 6; if (Math.random() < 0.4) note(D, c, 'far', SAY.far[0], false); } c.mode = 'take'; c.t = c.target.d.time ?? 1.1; } }
    else if (c.mode === 'take') { if ((c.t -= dt) <= 0) { const w = c.wants.shift(); if (!c.cart.includes(c.target)) { if (take(D, c, c.target)) c.mood += 10; } c.mode = 'think'; c.t = c.say && c.sayT > 1.5 ? 0.8 : 0.1; } }
    else if (c.mode === 'queue') {
      const n = c.q.line.indexOf(c), S = c.q.slots, to = S[Math.min(n, S.length - 1)]; passing(D, c);
      if (c.slot !== n) { c.slot = n; const p = path(D.s, [tile(c)[0], Math.min(tile(c)[1], room(D.s)[1] - 1)], to); c.path = p || [to]; }
      const there = !c.path.length || move(c, dt); c.wait += dt; if (there) { if (n === 0) face(c, c.q.item); else { const a = S[Math.min(n - 1, S.length - 1)]; if (a[0] !== c.x) c.dir = a[0] > c.x ? 1 : 3; else if (a[1] !== c.y) c.dir = a[1] > c.y ? 0 : 2; } }
      if (n === 0 && there) { c.pay = (c.pay ?? (1.15 + c.cart.length * 0.3) * (D.s.ups.tap ? 0.6 : 1)) - dt; if (c.pay <= 0) { c.q.line.shift(); checkout(D, c); } }
      else if (n > 0 && c.wait > c.P.wait) { c.q.line.splice(n, 1); c.mood -= 28; note(D, c, 'line', pick(SAY.line), false); D.missed += c.cart.length; leave(D, c, true); }
    } else if (c.mode === 'leave') { if (move(c, dt)) c.off = true; if (c.path.length === 1 && Math.abs(c.path[0][0] - c.x) < 0.8) c.a = Math.max(0, Math.abs(c.path[0][0] - c.x) / 0.8); }
  }
  D.folks = D.folks.filter((c) => !c.off); if (!D.due.length && !D.folks.length && D.hour >= CLOSE) D.done = true; return D;
}
function checkout(D, c) {
  D.sales += c.bill; D.restock += c.cost; D.s.cash += c.bill; for (const [q, n] of c.lots) { q.i.sold += n; q.i.earned += n * (q.d.price * PRICES[q.i.p || 'fair'].k - q.d.unit); }
  D.events.push({ cash: c.bill, x: c.x, y: c.y }); if (c.wait > 5) c.mood -= (c.wait - 5) * 2; if (c.mood >= 84 && Math.random() < 0.65) note(D, c, 'good', pick(SAY.good), true); else if (Math.random() < 0.3 && !(c.sayT > 0)) { c.say = pick(SAY.ok); c.sayT = 1.8; c.good = true; } leave(D, c, false);
}
export function closeDay(D) {
  const s = D.s, rent = RENT[s.level], mood = D.visits ? D.moods / D.visits : 50, was = s.rep; s.cash -= D.restock + rent;
  s.rep = Math.max(5, Math.min(100, s.rep + (mood - s.rep) * 0.3)); const r = { day: s.day, sales: D.sales, restock: D.restock, rent, profit: D.sales - D.restock - rent, served: D.served, lost: D.lost, visits: D.visits, was, rep: s.rep, said: Object.entries(D.said).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.n - a.n), won: [], loan: 0 };
  for (const g of GOALS) if (!s.goals[g.id] && g.ok(s, r)) { s.goals[g.id] = 1; s.cash += g.pay; r.won.push(g); }
  if (s.cash < 40) { r.loan = 200; s.cash += 200; s.loans++; } delete s.ups.flyer; s.hist.push({ d: s.day, p: Math.round(r.profit) }); s.hist = s.hist.slice(-14); s.day++; return r;
}
/** Turns the day's most common complaint into something the player can do. */
export function advice(k) {
  const [a, b] = k.split(':'); if (a === 'miss') { const t = Object.keys(ITEMS).find((x) => ITEMS[x].sell === b); return `Add: ${ITEMS[t].name}, $${ITEMS[t].cost}`; }
  return { blocked: `Clear the floor in front of the ${ITEMS[b]?.name.toLowerCase()}`, price: `Lower the price at the ${ITEMS[b]?.name.toLowerCase()}`, line: 'Add a second checkout or tap to pay', noline: 'Place a checkout people can reach', far: 'Shorten the walk from the door', good: 'Keep it up', cat: 'Money well spent', charm: 'Decor is working', cheap: 'Low prices bring them back', grab: 'Impulse buys: keep small things on the path' }[a] || '';
}

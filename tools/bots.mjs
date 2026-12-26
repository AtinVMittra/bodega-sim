/* Bots play the rules without graphics, to check the balance: node tools/bots.mjs */
import * as S from '../src/game/sim.js';
import { ITEMS, UPGRADES } from '../src/game/data.js';

function place(s, t) {
  const [W, D] = S.room(s); let best = null;
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) for (let r = 0; r < 4; r++) {
    const i = { id: s.seq + 1, t, x, y, r, p: 'fair', day: s.day }; if (!S.fits(s, i)) continue;
    s.items.push(i); const f = S.field(s), ok = s.items.every((q) => S.reach(f, q)), open = f.g.filter((v) => v >= 0).length, far = S.reach(f, i)?.[2] ?? 99; s.items.pop();
    const score = open - far * 0.05; if (ok && (!best || score > best[0])) best = [score, i];
  }
  if (!best) return false; s.seq++; s.items.push(best[1]); s.cash -= ITEMS[t].cost; return true;
}
function run(plan, price = 'fair', days = 16) {
  const s = S.fresh(), rows = []; plan = [...plan]; let tries = 0;
  for (let d = 0; d < days; d++) {
    while (plan.length && tries < 40) {
      const t = plan[0], cost = (UPGRADES[t] || ITEMS[t]).cost; if (s.cash < cost + 40) break;
      if (UPGRADES[t]) { s.cash -= cost; s.ups[t] = 1; if (UPGRADES[t].level) s.level = UPGRADES[t].level; } else if (!place(s, t)) { plan.push(plan.shift()); tries++; continue; }
      plan.shift();
    }
    s.items.forEach((i) => (i.p = price)); const D = S.openDay(s); let n = 0; while (!D.done && n++ < 9000) S.tick(D, 1 / 30);
    const r = S.closeDay(D); rows.push(`${r.served}/${r.lost} $${Math.round(r.profit)} ★${(r.rep / 20).toFixed(1)}${D.done ? '' : ' STUCK ' + D.folks.map((c) => c.mode)}`);
  }
  return `${rows.join(' | ')}\n   cash $${Math.round(s.cash)}, ${s.items.length} fixtures, loans ${s.loans}, not bought: ${plan.join(',') || 'none'}`;
}
const smart = ['coffee', 'chips', 'cooler', 'cat', 'deli', 'tap', 'sign', 'big1', 'beer', 'fruit', 'counter', 'icecream', 'atm', 'home', 'lotto', 'big2', 'deli', 'cooler', 'flowers', 'shelf', 'arcade', 'coffee', 'plant'];
console.log('good plan, fair prices:', run(smart)); console.log('good plan, steep prices:', run(smart, 'high')); console.log('good plan, cheap prices:', run(smart, 'low'));
console.log('only decor:', run(['cat', 'plant', 'plant', 'plant', 'cat', 'plant'])); console.log('does nothing:', run([]));

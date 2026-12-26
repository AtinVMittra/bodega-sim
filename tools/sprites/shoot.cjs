// node shoot.cjs <outdir> <port> <size> <worker> <workers> [filter regex]
const { chromium } = require('playwright'), fs = require('fs'); const [, , out, port, size, i, n, re = '.'] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
  await p.goto(`http://localhost:${port}/tools/sprites/index.html`); await p.waitForFunction(() => window.ready); await p.evaluate((s) => window.start(s), +size);
  const all = [...await p.evaluate(() => window.jobs()), ...[0, 1, 2].flatMap((r) => [`room/${r}/back`, `room/${r}/front`])].filter((j) => new RegExp(re).test(j)).filter((_, k) => k % n == i); fs.mkdirSync(out, { recursive: true }); const t = Date.now();
  fs.writeFileSync(`${out}/_meta.json`, JSON.stringify(await p.evaluate(() => window.meta)));
  for (const j of all) { const f = `${out}/${j.replaceAll('/', '~')}`; if (fs.existsSync(f + '.json')) continue; const r = await p.evaluate((q) => window.take(q), j); fs.writeFileSync(f + '.png', Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; fs.writeFileSync(f + '.json', JSON.stringify(r)); }
  console.log(i, all.length, 'pictures', ((Date.now() - t) / 1000).toFixed(0) + 's'); process.exit(0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });

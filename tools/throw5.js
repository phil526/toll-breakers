// v3.5 art check: the lobber's painted throw pose, the satchel and the cage, seen at the fort.  node tools/throw5.js [level]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
  const lv = process.argv[2] || '4';
  await p.goto(url + '?level=' + lv); await p.waitForTimeout(600); await p.evaluate(() => { G.turbo = 4; });
  await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => __tb.fire(80, 0.9, null));
  await p.waitForTimeout(200); await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 });
  await p.evaluate(() => { G.turbo = 0; G.introT = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(3000);
  const info = await p.evaluate(() => ({ lob: G.lob && G.lob.n, foes: G.S.foes.map((f) => { const u = f.getUserData(); return u.t + (u.lobber ? '*L' : '') + (u.satchel ? '*S' : ''); }) }));
  await p.screenshot({ path: 'shots/v35-throw-' + lv + '.png' }); console.log(JSON.stringify(info), errs.length ? errs : 'no errors'); await b.close();
})();

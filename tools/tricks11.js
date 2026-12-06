// v4.3 check: puzzle bridges (keystone, levers, two-fort gate). Screens before and after each trick fires.  node tools/tricks11.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const url = 'http://localhost:8765/index.html'; const out = {};
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3, 3, 3, 3, 3, 3, 3], best: [], acorns: 120 })));
  for (const lv of [2, 3, 4, 6, 7]) {
    await p.goto(url + '?level=' + lv); await p.waitForTimeout(600); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate(() => { G.introT = 0; G.hint = 0; G.look = true; }); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/t11-' + lv + 'a.png' });
    await p.evaluate(() => { const S = G.S; if (S.levers.length) { const u = S.levers[0].getUserData(); u.pulled = true; S.pullQ.push(u); }
      const k = S.pieces.find((b) => b.getUserData().m === 'key'); if (k) SIM.kill(S, k, k.getUserData());
      if (S.gate) S.foes.forEach((b) => { const u = b.getUserData(); if (u.home.x < S.gate.x) SIM.kill(S, b, u); });
      G.forceStep = 4; });
    await p.waitForTimeout(lv === 7 ? 600 : 1200); await p.screenshot({ path: 'shots/t11-' + lv + 'b.png' });
    await p.waitForTimeout(2500); await p.screenshot({ path: 'shots/t11-' + lv + 'c.png' });
    out[lv] = await p.evaluate(() => SIM.foesLeft(G.S));
  }
  console.log(JSON.stringify(out), errs.length ? errs : 'no errors'); await b.close();
})();

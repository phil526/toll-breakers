// v4.2 check: quicker turns + tap to fast-forward. Measures seconds from launch to the next aim with and without a tap after the hit.  node tools/ff10.js [level]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
  const lv = process.argv[2] || '3'; const out = {};
  for (const ff of [false, true]) {
    await p.goto(url + '?level=' + lv); await p.waitForTimeout(600);
    await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => { G.introT = 0; window.__t0 = performance.now(); __tb.fire(30, 0.9, null); });
    if (ff) { await p.waitForFunction(() => G.S.flying[0] && G.S.flying[0].getUserData().hitT, null, { timeout: 20000 }).catch(() => {}); await p.mouse.click(640, 360); await p.waitForTimeout(250); await p.screenshot({ path: 'shots/ff10-' + lv + '.png' }); }
    await p.waitForTimeout(100); await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 });
    out[ff ? 'tap' : 'wait'] = await p.evaluate(() => ((performance.now() - __t0) / 1000).toFixed(2));
  }
  console.log(JSON.stringify(out), errs.length ? errs : 'no errors'); await b.close();
})();

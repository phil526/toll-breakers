// v4.8 check: each boss plays its habit between turns. node tools/habit18.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: Array(40).fill(3), best: [], acorns: 5 })));
  const ids = [8, 'W3', 'W7', 'W11', 'W15', 'W107'];
  console.log('boss levels', ids);
  for (const lv of ids || []) {
    await p.goto('http://localhost:8765/index.html?level=0'); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate((lv) => startLevel(typeof lv === 'string' ? W0 + +lv.slice(1) : lv), lv); await p.waitForTimeout(400);
    await p.evaluate(() => { const G = __tb.G; G.banner = null; G.introT = 0; G.noBoons = true; G.look = true; }); await p.waitForTimeout(3500);
    let got = null;
    for (let k = 0; k < 60 && !got; k++) { await p.waitForTimeout(120); got = await p.evaluate(() => { const G = __tb.G; return (G.S.foes || []).map((b) => b.getUserData()).map((u) => SIM.isBoss(u) || u.t === 'tollmaw' ? bossHabit(u, G.t) : null).find((x) => x) || null; }).catch((e) => 'ERR ' + e.message); }
    console.log(lv, 'habit', got); await p.screenshot({ path: 'shots/h18-' + lv + '.png' });
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

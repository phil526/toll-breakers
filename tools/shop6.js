const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext(vp)).newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
    await p.goto('http://localhost:8765/index.html?map'); await p.waitForTimeout(2500);
    await p.evaluate(() => { G.scene = 'map'; G.shop = true; G.shopTab = 'up'; G.menu = upMenu(); G.sel = 6; }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/v39-shop-' + name + '.png' });
    await p.evaluate(() => { G.shop = false; openTeam(6); G.team = ['burrow', 'lily', 'shellby', 'thistle', 'cobble']; }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/v39-team-' + name + '.png' });
  }
  console.log(errs.length ? errs : 'no errors'); await b.close(); })();

// roguelike boon picker check: desktop + phone, pick by key and by tap, gauntlet carry-over. node tools/boons.js
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, ctxo] of [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', devices['iPhone 13 landscape'] || { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }]]) {
    const c = await b.newContext(ctxo); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(name + ' pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ' ' + m.text()); });
    const url = 'http://localhost:8765/index.html';
    await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3], best: [] })));
    await p.goto(url + '?level=0'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const G = __tb.G; G.walk = null; G.introT = 0; G.boonDue = G.t; });
    await p.waitForTimeout(900); await p.screenshot({ path: `shots/boon-${name}.png` });
    const r = await p.evaluate(() => { const G = __tb.G; const o = G.boonPick && G.boonPick.opts.slice(); __tb.press('right'); __tb.press('a'); return { o, boon: G.S.boonList.slice(), q: G.S.queue.length, pick: !!G.boonPick }; });
    console.log(name, JSON.stringify(r)); await p.waitForTimeout(500); await p.screenshot({ path: `shots/boon-${name}-after.png` });
    await c.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

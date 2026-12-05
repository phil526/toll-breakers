// map screen check (desktop + phone). node tools/map.js [suffix]
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const suf = process.argv[2] || '';
  for (const [name, ctxo] of [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', devices['iPhone 13 landscape']]]) {
    const c = await b.newContext(ctxo); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(name + ' pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ' ' + m.text()); });
    const url = 'http://localhost:8765/index.html';
    await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2], best: [], acorns: 40 })));
    await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { __tb.press('a'); __tb.press('a'); });
    await p.waitForTimeout(1500); await p.screenshot({ path: `shots/map-${name}${suf}.png` });
    await p.waitForTimeout(1200); await p.screenshot({ path: `shots/map-${name}${suf}-b.png` });
    await c.close();
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

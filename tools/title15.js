// v4.6 check: Bristle title art on desktop and phone, and the wend map party. node tools/title15.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [tag, ctxo] of [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext(ctxo)).newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3], best: [], acorns: 5 })));
    await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => typeof SPR !== 'undefined' && SPR.title_key, null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.screenshot({ path: 'shots/t15-title-' + tag + '.png' });
    await p.evaluate(() => __tb.press('a')); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/t15-menu-' + tag + '.png' });
    errs.push(tag + ' icon ' + await p.evaluate(() => document.querySelector('link[rel=icon]').href));
  }
  console.log(errs); await b.close();
})();

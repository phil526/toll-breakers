// v2 screens: intro, title, map (walk), shop, a level with each new material. node tools/screens.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0,3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.waitForTimeout(800);
  await p.keyboard.press('Space'); await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/intro0.png' });
  await p.keyboard.press('Space'); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/intro1.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/title.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('tollbreakers_v1') || '{}'); }); 
  await p.screenshot({ path: 'shots/map.png' });
  await p.goto(url + '?all'); await p.waitForTimeout(500); await p.evaluate(() => { __tb.press('a'); __tb.press('a'); }); await p.waitForTimeout(300);
  await p.evaluate(() => { __tb.G.mapSel = 0; __tb.press('right'); }); await p.waitForTimeout(250); await p.screenshot({ path: 'shots/map-walk.png' });
  await p.evaluate(() => __tb.press('x')); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/shop.png' });
  for (const lv of (process.argv[2] || '3,4,5,8,9,10,11').split(',')) { await p.goto(url + '?level=' + lv); await p.waitForTimeout(3600); await p.screenshot({ path: 'shots/lv' + lv + '.png' }); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

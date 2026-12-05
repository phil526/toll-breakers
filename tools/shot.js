// screenshots + console errors: node tools/shot.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file://' + process.cwd() + '/dist/index.html';
  await p.goto(url); await p.waitForTimeout(800); await p.screenshot({ path: 'shots/title.png' });
  await p.mouse.click(640, 400); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/map.png' });
  await p.goto(url + '?level=' + (process.argv[2] || 2)); await p.waitForTimeout(2600); await p.screenshot({ path: 'shots/level.png' });
  // drag the sling
  await p.mouse.move(300, 400); await p.mouse.down(); await p.mouse.move(220, 450, { steps: 8 }); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/aim.png' });
  await p.mouse.up(); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/fly.png' }); await p.mouse.click(640, 300); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/hit.png' });
  await p.waitForTimeout(5000); await p.screenshot({ path: 'shots/after.png' });
  console.log(JSON.stringify(await p.evaluate(() => ({ state: __tb.G.S.state, score: __tb.G.S.score, queue: __tb.G.S.queue, foes: __tb.SIM.foesLeft(__tb.G.S) }))));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

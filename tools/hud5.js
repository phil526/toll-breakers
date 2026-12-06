// v3.7 check: foe health bars (full, hit, trail), boss bar, hero tooltip at the sling, hover tooltip, team screen.  node tools/hud5.js [phone]
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ph = process.argv[2] === 'phone'; const suf = ph ? '-phone' : '';
  const p = await (await b.newContext(ph ? devices['iPhone 13 landscape'] : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1, 1, 1], best: [], acorns: 120 })));
  await p.goto(url + '?level=4'); await p.waitForTimeout(500); await p.evaluate(() => { G.turbo = 4; G.hint = 0; });
  await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => { G.turbo = 0; G.hint = 0; }); await p.waitForTimeout(3600);
  await p.screenshot({ path: 'shots/v37-tip' + suf + '.png' });
  if (!ph) { const pos = await p.evaluate(() => W2S(-3.0, GROUND_Y + 0.5)); await p.mouse.move(pos[0], pos[1]); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/v37-hover.png' }); await p.mouse.move(5, 5); }
  await p.evaluate(() => { G.turbo = 4; __tb.fire(36, 2.3, null); }); await p.waitForTimeout(150);
  await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 });
  await p.evaluate(() => { G.turbo = 0; G.introT = 0; G.cam.x = G.camMax; G.look = true; G.S.foes.forEach((f, i) => { const u = f.getUserData(); if (i < 3) u.hp = u.max * [0.75, 0.45, 0.2][i]; }); }); await p.waitForTimeout(250);
  await p.screenshot({ path: 'shots/v37-bars' + suf + '.png' });
  const hp = await p.evaluate(() => G.S.foes.map((f) => { const u = f.getUserData(); return u.t + ' ' + Math.round(u.hp) + '/' + u.max + (u.dead ? ' dead' : ''); }));
  await p.goto(url + '?level=8'); await p.waitForTimeout(800); await p.evaluate(() => { G.introT = 0; G.hint = 0; }); await p.waitForTimeout(500);
  await p.screenshot({ path: 'shots/v37-boss' + suf + '.png' });
  console.log(JSON.stringify(hp), errs.length ? errs : 'no errors'); await b.close();
})();

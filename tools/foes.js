// foe pose check: every painted foe pose on the boss bridge (all five foe types). node tools/foes.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], best: [] })));
  const lv = +(process.argv[2] || 8);
  await p.goto(url + '?level=' + lv); await p.waitForTimeout(2500);
  await p.evaluate(() => { const G = __tb.G; G.walk = null; G.introT = 0; G.cam.x = G.camMax; G.lockCam = true; });
  for (const pose of ['idle_0', 'idle_2', 'duck', 'ouch', 'teeter', 'taunt_0', 'taunt_1', 'laugh', 'look', 'wet', 'sooty', 'roar', 'stomp', 'hammer_0', 'hammer_1']) {
    await p.evaluate((pose) => { const G = __tb.G; G.forcePose = pose; G.cam.x = G.camMax; }, pose); await p.waitForTimeout(80); await p.screenshot({ path: `shots/foe-${lv}-${pose}.png` }); }
  await p.evaluate(() => { const G = __tb.G; G.forcePose = null; G.fx.push(...G.S.foes.map((b, i) => { const u = b.getUserData(), q = b.getPosition(); return { k: 'tumble', x: q.x, y: q.y + 1.5, t2: u.t, s: u.r, life: 9, t: 0, vx: 0, vy: 0, rot: i, vr: 0 }; })); });
  await p.waitForTimeout(30); await p.screenshot({ path: `shots/foe-${lv}-tumble.png` });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

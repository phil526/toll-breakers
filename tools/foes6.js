// v3.10 check: Shield Ogre, Rope Goblin and Toadstool Shaman in a test fort: the first-meeting banner, the swing, a block, a heal.  node tools/foes6.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
  await p.goto(url + '?level=0'); await p.waitForTimeout(400); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
  await p.evaluate(() => { const lv = LEVELS.build(20, { name: 'Test Fort', n: 4, v4: true, area: 1, heroes: ['shellby', 'lily', 'burrow', 'cobble', 'wick', 'bristle'] }); LEVELS[0] = lv; __tb.start(0); });
  await p.waitForTimeout(700); out.banner = await p.evaluate(() => G.banner && G.banner.text); await p.screenshot({ path: 'shots/v310-banner.png' });
  await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => { G.banner = null; G.introT = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(1500);
  out.poses = await p.evaluate(() => G.S.foes.map((f) => { const u = f.getUserData(); return u.t + ':' + u.pose; })); await p.screenshot({ path: 'shots/v310-fort.png' });
  // hurt everyone a bit, fire a shot so the shaman heals at the next launch
  await p.evaluate(() => { G.look = false; G.S.foes.forEach((f) => { const u = f.getUserData(); u.hp = u.max * 0.6; }); __tb.fire(30, SIM.SLING.maxPull * 0.9, 0.9); });
  await p.waitForTimeout(300); await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 });
  out.left = await p.evaluate(() => SIM.foesLeft(G.S));
  await p.evaluate(() => { __tb.fire(18, SIM.SLING.maxPull, null); }); await p.waitForTimeout(250);
  out.healed = await p.evaluate(() => G.S.foes.filter((f) => f.getUserData().healT != null).length);
  await p.evaluate(() => { G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/v310-heal.png' });
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

// v4.0 check: Beyond the Wend (map 2) and Frostfen Falls. node tools/wend7.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  const stars = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2]; stars[100] = 3; stars[101] = 3; stars[102] = 1;
  await p.goto(url); await p.evaluate((st) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, seenFoes: ['ogre', 'ropegob', 'shaman'] })), stars);
  await p.goto(url); await p.waitForTimeout(1500);
  await p.waitForFunction(() => window.SPR && SPR.map2, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { toMap(); G.mapSel = 11; G.walk = null; }); out.scene0 = await p.evaluate(() => G.scene); await p.waitForTimeout(800); await p.screenshot({ path: 'shots/w7-river-' + tag + '.png' });
  await p.evaluate(() => __tb.press('right')); await p.waitForTimeout(800); out.scene1 = await p.evaluate(() => G.scene + ' ' + G.wendSel);
  await p.screenshot({ path: 'shots/w7-wend-' + tag + '.png' });
  for (let k = 0; k < 4; k++) { await p.evaluate(() => __tb.press('right')); await p.waitForTimeout(700); }
  out.walked = await p.evaluate(() => G.wendSel); await p.screenshot({ path: 'shots/w7-wend2-' + tag + '.png' });
  await p.evaluate(() => { G.wendSel = 100; G.wendWalk = null; __tb.press('a'); }); await p.waitForTimeout(600); out.scene2 = await p.evaluate(() => G.scene);
  await p.evaluate(() => { startLevel(100, LEVELS.wend[0].heroes); });
  await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => { G.banner = null; }); await p.waitForTimeout(800);
  await p.screenshot({ path: 'shots/w7-ford-' + tag + '.png' }); await p.evaluate(() => { G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/w7-fordfort-' + tag + '.png' }); await p.evaluate(() => { G.look = false; }); out.label = await p.evaluate(() => shortLabel(G.li) + ' | ' + bridgeLabel(G.li));
  // the boss
  await p.evaluate(() => { startLevel(103, LEVELS.wend[3].heroes); }); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
  await p.evaluate(() => { G.banner = null; G.introT = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/w7-queen-' + tag + '.png' });
  await p.evaluate(() => { const q = G.S.foes.find((f) => f.getUserData().t === 'frostqueen'); SIM.nextPhase(G.S, q, q.getUserData()); }); await p.waitForTimeout(500); out.ph2 = await p.evaluate(() => G.banner && G.banner.text);
  await p.evaluate(() => { const q = G.S.foes.find((f) => f.getUserData().t === 'frostqueen'); SIM.nextPhase(G.S, q, q.getUserData()); }); await p.waitForTimeout(400); out.ph3 = await p.evaluate(() => G.banner && G.banner.text);
  out.wood = await p.evaluate(() => G.S.pieces.filter((b) => { const u = b.getUserData(); return !u.dead && u.m === 'wood'; }).length);
  await p.screenshot({ path: 'shots/w7-freeze-' + tag + '.png' });
  await p.evaluate(() => { G.S.foes.forEach((f) => { f.getUserData().hp = 0.01; }); __tb.fire(30, SIM.SLING.maxPull, null); }); await p.waitForTimeout(500);
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

// v4.6 check: map 3 (the Toll King's Realm) page, archers shooting, the drawbridge, both bosses. node tools/realm14.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  const stars = []; for (let i = 0; i < 12; i++) stars[i] = 3; for (let i = 100; i < 116; i++) stars[i] = 3; stars[200] = 2;
  await p.goto(url); await p.evaluate((st) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, seenFoes: ['ogre', 'ropegob', 'shaman'] })), stars);
  await p.goto(url); await p.waitForTimeout(1500); await p.waitForFunction(() => typeof SPR !== 'undefined' && SPR.bg_7, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => toWend(W0 + 15)); await p.waitForTimeout(700); await p.screenshot({ path: 'shots/r14-wend-' + tag + '.png' });
  await p.evaluate(() => __tb.press('right')); await p.waitForTimeout(700); out.page = await p.evaluate(() => G.scene + ' ' + G.wendSel); await p.screenshot({ path: 'shots/r14-realm-' + tag + '.png' });
  await p.evaluate(() => __tb.press('right')); await p.waitForTimeout(900); out.walk = await p.evaluate(() => G.wendSel);
  await p.evaluate(() => startLevel(W0 + 100, LEVELS.wend[100].heroes)); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.evaluate(() => { G.banner = null; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/r14-moat-' + tag + '.png' }); out.label = await p.evaluate(() => bridgeLabel(G.li) + ' | ' + G.S.level.name + ' | lobber ' + !!lobber());
  await p.evaluate(() => { G.look = false; const l = G.S.levers[0]; SIM.pullLever(G.S, l.getUserData()); }); await p.waitForTimeout(2000); await p.evaluate(() => { G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/r14-drawbridge-' + tag + '.png' });
  out.drawAngle = await p.evaluate(() => G.S.traps[0].getAngle().toFixed(2));
  await p.evaluate(() => { G.look = false; G.lob.n = 1; lobberTurn(); }); await p.waitForTimeout(350); await p.screenshot({ path: 'shots/r14-arrow-' + tag + '.png' }); await p.waitForTimeout(800); out.queue = await p.evaluate(() => G.S.queue.length);
  for (const [i, nm] of [[103, 'captain'], [107, 'king']]) { await p.evaluate((i) => startLevel(W0 + i, LEVELS.wend[i].heroes), i); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate(() => { G.banner = null; G.introT = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/r14-' + nm + '-' + tag + '.png' });
    out[nm] = await p.evaluate(() => { const q = G.S.foes.find((f) => SIM.isBoss(f.getUserData())); SIM.nextPhase(G.S, q, q.getUserData()); return G.S.foes.filter((f) => !f.getUserData().dead && f.getUserData().t === 'archer').length; }); await p.waitForTimeout(500); }
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

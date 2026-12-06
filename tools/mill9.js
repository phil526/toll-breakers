// v4.2 check: Cogwheel Mill (gears, sliding shelves, pulley lift, the Tinker King). node tools/mill9.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  const stars = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]; [100, 101, 102, 103].forEach((i) => { stars[i] = 3; }); [104,105,106,107].forEach((i) => { stars[i] = 3; });
  await p.goto(url); await p.evaluate((st) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, seenFoes: ['ogre', 'ropegob', 'shaman'] })), stars);
  await p.goto(url); await p.waitForTimeout(1500); await p.waitForFunction(() => window.SPR && SPR.map2, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { toWend(108); }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/m9-wend-' + tag + '.png' });
  const play = async (i, name) => { await p.evaluate((i) => { startLevel(i, LEVELS.wend[i - 100].heroes); }, i); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate(() => { G.banner = null; G.hint = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/m9-' + name + '-' + tag + '.png' }); await p.evaluate(() => { G.look = false; }); };
  await play(108, 'yard');
  await p.evaluate(() => __tb.fire(20, SIM.SLING.maxPull * 0.85, null)); await p.waitForTimeout(2500); out.mudDamp = await p.evaluate(() => G.S.heroes.map((h) => h.getLinearDamping()));
  await play(109, 'shelves');
  await p.evaluate(() => __tb.fire(12, SIM.SLING.maxPull, null)); await p.waitForTimeout(3500); out.lift = await p.evaluate(() => G.S.lifts.map((l) => l[0].getPosition().y.toFixed(2) + '/' + l[1].getPosition().y.toFixed(2)));
  await p.evaluate(() => { G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(700); await p.screenshot({ path: 'shots/m9-pads2-' + tag + '.png' });
  await play(110, 'lift');
  await p.evaluate(() => __tb.fire(30, SIM.SLING.maxPull * 0.5, null)); await p.waitForTimeout(400); await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 });
  await p.evaluate(() => { G.S.queue.unshift('bristle'); __tb.fire(30, SIM.SLING.maxPull * 0.4, null); }); await p.waitForTimeout(500);
  await play(111, 'king'); await p.waitForTimeout(1500); out.king = await p.evaluate(() => { const k = G.S.foes.find((f) => f.getUserData().t === 'tinker'); return k.getPosition().x.toFixed(2) + ' ' + k.getUserData().pose; }); await p.screenshot({ path: 'shots/m9-king2-' + tag + '.png' });
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

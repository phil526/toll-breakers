// v4.4 check: Cloudspan Heights (gorge, rope bridges, gusts, Grumbold's kite). node tools/cloud12.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e) + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  const stars = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]; for (let i = 100; i < 112; i++) stars[i] = 3;
  await p.goto(url); await p.evaluate((st) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, seenFoes: ['ogre', 'ropegob', 'shaman'] })), stars);
  await p.goto(url); await p.waitForTimeout(1500); await p.waitForFunction(() => window.SPR && SPR.map2, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { toWend(112); }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/c12-wend-' + tag + '.png' });
  const play = async (i, name) => { await p.evaluate((i) => { startLevel(i, LEVELS.wend[i - 100].heroes); }, i); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate(() => { G.banner = null; G.hint = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/c12-' + name + '-' + tag + '.png' }); await p.evaluate(() => { G.look = false; }); };
  await play(112, 'ledge');
  await p.evaluate(() => __tb.fire(24, SIM.SLING.maxPull * 0.9, null)); await p.waitForTimeout(1200); out.wind = await p.evaluate(() => SIM.wind(G.S).toFixed(2)); await p.screenshot({ path: 'shots/c12-ledge2-' + tag + '.png' });
  await play(113, 'ropewalk'); await play(114, 'gate'); await play(119, 'market');
  await play(115, 'kite'); await p.waitForTimeout(1500); out.kite = await p.evaluate(() => { const k = G.S.foes.find((f) => f.getUserData().t === 'kite'); return k.getPosition().x.toFixed(2) + ',' + k.getPosition().y.toFixed(2) + ' ' + k.getUserData().pose; }); await p.screenshot({ path: 'shots/c12-kite2-' + tag + '.png' });
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

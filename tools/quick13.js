// v4.5 check: the Trick Bridges grid, the way in from the river map, and playing Trick Bridge 1 to a win. node tools/quick13.js [phone]
const { chromium } = require('playwright'); const SOL = require('./solutions_wend.json');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html?plain'; const out = {};
  const stars = [3, 3, 2]; stars[300] = 3; stars[301] = 2; stars[302] = 1;
  await p.goto(url); await p.evaluate((st) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, seenFoes: ['ogre', 'ropegob', 'shaman'] })), stars);
  await p.goto(url); await p.waitForTimeout(1500); await p.waitForFunction(() => window.SPR && SPR.bg_7, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { toMap(); G.mapSel = 2; G.walk = null; }); await p.waitForTimeout(800); await p.screenshot({ path: 'shots/q13-river-' + tag + '.png' });
  await p.evaluate(() => __tb.press('rt')); await p.waitForTimeout(800); out.scene = await p.evaluate(() => G.scene + ' ' + G.quickSel);
  await p.screenshot({ path: 'shots/q13-grid-' + tag + '.png' });
  await p.evaluate(() => { __tb.press('down'); __tb.press('a'); }); await p.waitForTimeout(400); out.locked = await p.evaluate(() => G.scene);
  await p.evaluate(() => { G.quickSel = Q0; __tb.press('a'); }); await p.waitForTimeout(500); out.dbg = await p.evaluate(() => G.scene + ' ' + G.li + ' ' + (G.S && G.S.state) + ' intro ' + G.introT + ' hop ' + G.hop); console.log(out); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); out.label = await p.evaluate(() => bridgeLabel(G.li) + ' | ' + G.S.level.name);
  await p.evaluate(() => { G.banner = null; }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/q13-play-' + tag + '.png' });
  await p.evaluate(() => { G.noBoons = true; G.turbo = 4; });
  for (const sh of SOL[200].shots.concat([[16, 2.4, 0.6], [24, 2.6, 1]])) { await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 60000 }); if (await p.evaluate(() => !!G.result)) break; await p.evaluate((sh) => __tb.shoot(sh[0], sh[1], sh[2]), sh); await p.waitForTimeout(100); }
  await p.waitForFunction(() => G.result && G.menu, null, { timeout: 60000 }).catch(() => {}); await p.evaluate(() => { G.turbo = 0; }); await p.waitForTimeout(1500); out.menu = await p.evaluate(() => (G.menu || []).join(',') + ' | ' + JSON.stringify(G.result && {won: G.result.won, stars: G.result.stars}) + ' left ' + SIM.foesLeft(G.S));
  await p.screenshot({ path: 'shots/q13-win-' + tag + '.png' });
  await p.evaluate(() => { const k = (G.menu || []).indexOf('TRICK BRIDGES'); if (k >= 0) { G.sel = k; __tb.press('a'); } }); await p.waitForTimeout(600); out.back = await p.evaluate(() => G.scene + ' ' + G.quickSel);
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

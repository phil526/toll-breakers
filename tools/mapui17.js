// v4.7 check: the 10 map ideas on all three map pages. node tools/mapui17.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  const stars = []; for (let i = 0; i < 7; i++) stars[i] = 2 + (i % 2); for (let i = 100; i < 109; i++) stars[i] = 3; for (let i = 200; i < 204; i++) stars[i] = 2;
  const seen = {}; for (let i = 1; i < 7; i++) seen['r' + i] = 1; for (let k = 1; k < 10; k++) seen['w' + k] = 1; seen.w16 = 1; seen.w18 = 1; for (let k = 101; k < 104; k++) seen['w' + k] = 1;
  await p.goto(url); await p.evaluate(([st, rs]) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 120, roadSeen: rs, seenFoes: ['ogre', 'ropegob', 'shaman'] })), [stars, seen]);
  await p.goto(url); await p.waitForTimeout(1500); await p.waitForFunction(() => typeof SPR !== 'undefined' && SPR.map, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { G.scene = 'map'; G.mapSel = 6; G.walk = null; G.menu = null; G.unlock = null; }); await p.waitForTimeout(500);
  await p.screenshot({ path: 'shots/m17-ink-' + tag + '.png' }); out.inking = await p.evaluate(() => MU.ink && MU.ink.id);
  await p.waitForTimeout(1800); out.inked = await p.evaluate(() => !!SAVE.roadSeen.r7); await p.screenshot({ path: 'shots/m17-river-' + tag + '.png' });
  out.loot = await p.evaluate(() => { const bt = G.buttons.find((q) => q.id.startsWith('loot')); if (!bt) return 'none'; const a = SAVE.acorns; bt.fn(); return bt.id + ' +' + (SAVE.acorns - a); }); await p.waitForTimeout(250); await p.screenshot({ path: 'shots/m17-loot-' + tag + '.png' });
  await p.evaluate(() => { G.lastInput = G.t - 20; }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/m17-nap-' + tag + '.png' });
  // walk to the boss stop (bridge 9, index 8? find the first boss) and check the roar
  out.boss = await p.evaluate(() => { return LEVELS.map((lv, i) => muBossOf(lv) ? i + ':' + muBossOf(lv) : '').filter(Boolean).join(' '); });
  await p.evaluate(() => { for (let i = 0; i < 12; i++) SAVE.stars[i] = SAVE.stars[i] || 1; SAVE.roadSeen = null; G.lastInput = G.t; const bi = LEVELS.findIndex((lv) => lv.boss); G.mapSel = bi - 1; G.walk = { from: bi - 1, to: bi, t: 0 }; G.mapSel = bi; }); await p.waitForTimeout(1600); out.shake = await p.evaluate(() => MU.arrive.river + ' shake ' + MU.shake.toFixed(2)); await p.screenshot({ path: 'shots/m17-boss-' + tag + '.png' });
  await p.evaluate(() => toWend(W0 + 8)); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/m17-wend-' + tag + '.png' }); out.wendInk = await p.evaluate(() => MU.ink && MU.ink.id);
  await p.waitForTimeout(2000); await p.evaluate(() => toWend(W0 + 103)); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/m17-realm-' + tag + '.png' });
  await p.waitForTimeout(2000); await p.screenshot({ path: 'shots/m17-realm2-' + tag + '.png' });
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

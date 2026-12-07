// v4.9 check: map ideas 6-10 (area banner + gates, exit sign, locked-stop reason, progress strip, tour + phone zoom). node tools/guide19.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const tag = phone ? 'phone' : 'desk'; const b = await chromium.launch();
  const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {}; const shot = (n) => p.screenshot({ path: 'shots/g19-' + n + '-' + tag + '.png' });
  const stars = []; for (let i = 0; i < 5; i++) stars[i] = 2; const seen = {}; for (let i = 0; i < 6; i++) seen['r' + i] = 1;
  await p.goto(url); await p.evaluate(([st, rs]) => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: st, best: [], acorns: 20, roadSeen: rs, mapSeen: null })), [stars, seen]);
  await p.goto(url); await p.waitForFunction(() => typeof SPR !== 'undefined' && SPR.map, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { G.scene = 'map'; G.mapSel = 5; G.walk = null; G.menu = null; G.unlock = null; }); await p.waitForTimeout(900);
  out.tour = await p.evaluate(() => MG.tour && MG.tour.key + ' ' + MG.tour.steps.length); out.zoom = await p.evaluate(() => MG.T && MG.T.z); await shot('tour1');
  await p.evaluate(() => mapPress('a')); await p.waitForTimeout(700); await shot('tour2');
  await p.evaluate(() => mapPress('a')); await p.waitForTimeout(700); await shot('tour3');
  await p.evaluate(() => mapPress('a')); await p.waitForTimeout(700); await shot('tour4');
  await p.evaluate(() => mapPress('a')); await p.waitForTimeout(300); out.tourDone = await p.evaluate(() => !MG.tour && SAVE.tour.river);
  await p.waitForTimeout(400); await shot('river');
  out.lockTap = await p.evaluate(() => { const bt = G.buttons.find((q) => q.id === 'node8'); if (!bt) return 'no node8'; bt.fn(); return MG.toast && MG.toast.a + ' / ' + MG.toast.b; }); await p.waitForTimeout(200); await shot('toast');
  out.exitTap = await p.evaluate(() => { MG.toast = null; const bt = G.buttons.find((q) => q.id === 'towend'); bt.fn(); return MG.toast && MG.toast.b; });
  out.keyLock = await p.evaluate(() => { MG.toast = null; G.mapSel = 5; mapPress('right'); return MG.toast && MG.toast.b; });
  out.banner = await p.evaluate(() => { G.mapSel = 3; MG.area.river = 0; return 1; }); await p.waitForTimeout(500); out.banner = await p.evaluate(() => MG.banner && MG.banner.name); await shot('banner');
  if (phone) { // drag the zoomed map with a finger
    const before = await p.evaluate(() => MG.T && MG.T.x); await p.mouse.move(300, 200); await p.mouse.down(); await p.mouse.move(100, 200, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(600);
    out.drag = await p.evaluate((b0) => Math.round(MG.T.x - b0), before); await shot('drag'); }
  // the second map: beat the river first
  await p.evaluate(() => { for (let i = 0; i < 12; i++) SAVE.stars[i] = 2; for (let i = 0; i < 6; i++) SAVE.stars[W0 + i] = 2; SAVE.roadSeen = null; toWend(W0 + 5); }); await p.waitForTimeout(2600);
  out.wendTour = await p.evaluate(() => MG.tour && MG.tour.key); await shot('wendtour');
  await p.evaluate(() => wendPress('b')); await p.waitForTimeout(300); out.wendSkip = await p.evaluate(() => !MG.tour && G.scene); await p.waitForTimeout(500); await shot('wend');
  out.realmLock = await p.evaluate(() => { const bt = G.buttons.find((q) => q.id === 'torealm'); if (!bt) return 'no torealm'; bt.fn(); return MG.toast && MG.toast.b; });
  out.wendLock = await p.evaluate(() => { MG.toast = null; const bt = G.buttons.find((q) => q.id === 'wnode8'); if (!bt) return 'no wnode8'; bt.fn(); return MG.toast && MG.toast.b; }); await p.waitForTimeout(200); await shot('wendtoast');
  await p.evaluate(() => { for (let i = 0; i < 16; i++) SAVE.stars[W0 + i] = 2; SAVE.tour.realm = 1; toWend(W0 + 100); }); await p.waitForTimeout(2400); await shot('realm');
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

// v3.9 look check: Burrow, Lily and Shellby in the sling, the tooltip, their special moves in flight.  node tools/heroes6b.js [phone]
const { chromium } = require('playwright');
(async () => {
  const phone = process.argv[2] === 'phone'; const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
  const plan = [['burrow', 0, 12, 1.0, 0.8], ['lily', 3, 32, 0.9, 1.0], ['shellby', 3, 32, 0.8, 0.8]];
  for (const [h, lv, ang, pk, pw] of plan) {
    await p.goto(url + '?plain&level=' + lv); await p.waitForTimeout(400); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate((h) => { G.S.queue = [h, h, h]; G.banner = null; G.introT = 0; }, h); await p.waitForTimeout(1200);
    await p.screenshot({ path: 'shots/v39-' + h + '-sling.png' });
    await p.evaluate(([ang, pk, pw]) => __tb.fire(ang, pk * SIM.SLING.maxPull, pw), [ang, pk, pw]);
    const seen = {}; const t0 = Date.now(); let n = 0;
    while (Date.now() - t0 < 4500) { await p.waitForTimeout(110); const st = await p.evaluate(() => { const hs = G.S.heroes.map((b) => { const u = b.getUserData(); return (u.dig ? 'dig' : '') + (u.roll != null ? 'roll' : '') + (u.under ? 'under' : ''); }); return { hs, fx: G.fx.filter((f) => ['mound', 'popup', 'tongue'].includes(f.k)).map((f) => f.k) }; });
      const tag = st.hs.join(',') + '|' + st.fx.join(','); if (!seen[tag] && n < 4 && (st.fx.length || /dig|roll/.test(tag))) { seen[tag] = 1; n++; await p.screenshot({ path: 'shots/v39-' + h + '-' + n + '.png' }); } }
    out[h] = Object.keys(seen);
  }
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

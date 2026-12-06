const { chromium } = require('playwright');
(async () => {
  const lvl = process.argv[2] || '0';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack)); p.on('console', (m) => { if (m.type() === 'error' || m.type()==='warning') errs.push(m.type()+' '+m.text()); });
  await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3,3,3], best: [], acorns: 5 })));
  await p.goto('http://localhost:8765/index.html?level=' + lvl); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const sl = await p.evaluate(() => { const G = __tb.G; return { state: G.S.state, scene: G.scene, banner: !!G.banner, sling: __tb.SIM.SLING, w2s: W2S(__tb.SIM.SLING.x, __tb.SIM.SLING.y) }; });
  console.log(JSON.stringify(sl));
  const [sx, sy] = sl.w2s || [300, 400];
  await p.screenshot({ path: 'shots/d-before.png' });
  await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx - (+process.argv[3] || 90), sy + (+process.argv[4] || 50), { steps: 10 }); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/d-aim.png' });
  await p.mouse.up();
  for (let k = 0; k < 8; k++) { await p.waitForTimeout(250); console.log(JSON.stringify(await p.evaluate(() => { const S = __tb.G.S; const h = S.heroes || S.hero; const hb = S.world ? (() => { let o = []; for (let bd = S.world.getBodyList(); bd; bd = bd.getNext()) { const u = bd.getUserData(); if (u && u.kind === 'hero') { const q = bd.getPosition(); o.push([u.type, +q.x.toFixed(2), +q.y.toFixed(2)]); } } return o; })() : null; return { t: +S.t.toFixed(2), state: S.state, heroes: hb, score: S.score }; }))); if (k == 2) await p.screenshot({ path: 'shots/d-fly.png' }); }
  await p.waitForTimeout(3000); await p.screenshot({ path: 'shots/d-after.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

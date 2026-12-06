// v3.8 check: goblins at their jobs, a sleeper, run for cover after a hit, the last one standing.  node tools/alive5.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const out = {};
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120 })));
  const look = async () => { await p.evaluate(() => { G.turbo = 0; G.introT = 0; G.cam.x = G.camMax; G.look = true; G.banner = null; G.hint = 0; }); };
  const LV = process.argv[2] || '1'; await p.goto(url + '?level=' + LV); await p.waitForTimeout(500); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 }); await look(); await p.waitForTimeout(900);
  out.jobs = await p.evaluate(() => G.S.foes.map((f) => { const u = f.getUserData(); return u.t + ':' + u.pose + (u.asleep ? ' (asleep)' : ''); }));
  await p.screenshot({ path: 'shots/v38-jobs.png' });
  // run for cover: a big hit next to the first goblin
  await p.evaluate(() => { const f = G.S.foes.find((b) => !b.getUserData().asleep); const q = f.getPosition(); f.getUserData().asleep = false; stirFoes({ e: 'blast', x: q.x - 1.4, y: q.y }); G.S.foes.forEach((b) => { if (b !== f) { const u = b.getUserData(); u.asleep = true; } }); }); await p.waitForTimeout(350);
  out.run = await p.evaluate(() => G.S.foes.map((f) => { const u = f.getUserData(); return u.t + ':' + u.pose + ' dx=' + (u.dx || 0).toFixed(2); }));
  await p.screenshot({ path: 'shots/v38-run.png' });
  // last one standing
  await p.evaluate(() => { G.S.foes.slice(1).forEach((b) => { const u = b.getUserData(); u.dead = true; }); }); await p.waitForTimeout(200);
  out.last = await p.evaluate(() => [SIM.foesLeft(G.S), G.S.foes.map((f) => f.getUserData().pose)]);
  await p.screenshot({ path: 'shots/v38-last.png' });
  console.log(JSON.stringify(out, null, 1), errs.length ? errs : 'no errors'); await b.close();
})();

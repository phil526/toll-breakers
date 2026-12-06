// v4.6.1 check: real mouse shots in real time. Picks a pull the sim says knocks foes out, drags the sling with the mouse
// after aiming for a few seconds, and checks the hero is on screen mid-flight and the hit lands. node tools/hit16.js [levels...]
const { chromium } = require('playwright');
(async () => {
  const lvls = process.argv.slice(2).length ? process.argv.slice(2) : ['0', '4', '9', '100', '108', '200', '203', '300'];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: Array(40).fill(3), best: [], acorns: 5, seenFoes: ['ogre', 'ropegob', 'shaman', 'archer'] })));
  for (const lv of lvls) {
    await p.goto('http://localhost:8765/index.html?level=' + lv); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    await p.evaluate(() => { const G = __tb.G; G.banner = null; G.introT = 0; G.noBoons = true; }); await p.waitForTimeout(600);
    const plan = await p.evaluate(() => { const G = __tb.G, SIM = __tb.SIM; const ty = G.S.queue[0]; let best = null;
      for (let a = -10; a <= 60; a += 2.5) for (let f = 0.5; f <= 1.001; f += 0.1) { const r = f * SIM.SLING.maxPull, th = a * Math.PI / 180; const pull = { x: -Math.cos(th) * r, y: -Math.sin(th) * r };
        const S2 = SIM.create(G.S.level, G.S.opts); S2.queue[0] = ty; const f0 = SIM.foesLeft(S2); SIM.launch(S2, SIM.launchVel(pull)); for (let k = 0; k < 900 && !(S2.state === 'aim' && k > 30); k++) SIM.step(S2, 1 / 60);
        const ko = f0 - SIM.foesLeft(S2); if (!best || ko > best.ko || (ko === best.ko && S2.score > best.sc)) best = { ko, sc: S2.score, pull }; }
      const [sx, sy] = W2S(SIM.SLING.x, SIM.SLING.y); const [tx, ty2] = W2S(SIM.SLING.x + best.pull.x / 1.15, SIM.SLING.y + best.pull.y / 1.15); return { best, sx, sy, tx, ty: ty2, foes: SIM.foesLeft(G.S) }; });
    await p.mouse.move(plan.sx, plan.sy); await p.mouse.down(); await p.mouse.move(plan.tx, plan.ty, { steps: 12 }); await p.waitForTimeout(3000); // dawdle on the aim like a real player
    await p.mouse.up(); const samples = [];
    for (let k = 0; k < 4; k++) { await p.waitForTimeout(150); samples.push(await p.evaluate(() => { const S = __tb.G.S; const h = S.flying[0]; if (!h) return S.state; const q = h.getPosition(); const [x, y] = W2S(q.x, q.y); return S.state + '@' + Math.round(x) + ',' + Math.round(y); })); }
    await p.waitForFunction(() => __tb.G.S.state === 'aim' || __tb.G.result, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(500);
    const after = await p.evaluate(() => ({ foes: __tb.SIM.foesLeft(__tb.G.S), score: __tb.G.S.score }));
    console.log(lv, 'predicted KO', plan.best.ko, '| real KO', plan.foes - after.foes, 'score', after.score, '| flight', samples.join(' '));
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

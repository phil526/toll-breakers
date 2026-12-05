// sling animation check: pull poses at 3 strengths for every hero, then the first instants after launch. node tools/sling.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], best: [], acorns: 0 })));
  await p.goto(url + '?level=10'); await p.waitForTimeout(2500);
  const heroes = ['bristle', 'cobble', 'puff', 'wick', 'thistle'];
  for (const h of heroes) for (const f of [0.15, 0.6, 1]) {
    await p.evaluate(([h, f]) => { const G = __tb.G; G.walk = null; G.introT = 0; G.hop = 0; G.inPouchT = 1; G.S.queue[0] = h; const a = 25 * Math.PI / 180, l = f * 2.6; G.aim.pull = { x: -Math.cos(a) * l, y: -Math.sin(a) * l }; G.aim.drag = true; }, [h, f]);
    await p.waitForTimeout(120); await p.screenshot({ path: `shots/sling-${h}-${f}.png`, clip: { x: 0, y: 160, width: 640, height: 480 } });
  }
  for (const h of heroes) {
    await p.goto(url + '?level=10'); await p.waitForTimeout(2200);
    await p.evaluate((h) => { const G = __tb.G; G.walk = null; G.S.queue[0] = h; G.aim.drag = false; G.aim.pull = null; __tb.shoot(28, 1, null); }, h);
    for (const ms of [40, 160, 420]) { await p.waitForTimeout(ms === 40 ? 40 : ms - 120); await p.screenshot({ path: `shots/fly-${h}-${ms}.png` }); }
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

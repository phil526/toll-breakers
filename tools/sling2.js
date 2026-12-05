// v3.2 checks: eyes follow aim, hop-in spin, queue reactions, dizzy walk-off, foe poses. node tools/sling2.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], best: [], acorns: 0 })));
  await p.goto(url + '?level=10'); await p.waitForTimeout(2500);
  const set = (h, f, ang, extra) => p.evaluate(([h, f, ang, extra]) => { const G = __tb.G; G.walk = null; G.introT = 0; G.hop = extra.hop || 0; G.inPouchT = 1; G.S.queue[0] = h; const a = ang * Math.PI / 180, l = f * 2.6; G.aim.pull = { x: -Math.cos(a) * l, y: -Math.sin(a) * l }; G.aim.drag = !extra.hop; if (extra.react) G.react = { k: extra.react, t: G.t - 1, until: G.t + 5 }; else G.react = null; }, [h, f, ang, extra]);
  for (const h of ['bristle', 'thistle']) for (const [f, ang] of [[0.2, 55], [0.2, -10], [0.6, 55], [0.6, -10]]) { await set(h, f, ang, {}); await p.waitForTimeout(100); await p.screenshot({ path: `shots/look-${h}-${f}-${ang}.png`, clip: { x: 100, y: 160, width: 540, height: 480 } }); }
  for (const hop of [0.7, 0.5, 0.3]) { await set('cobble', 0, 0, { hop }); await p.evaluate((hop) => { __tb.G.hop = hop; __tb.G.aim.drag = false; }, hop); await p.waitForTimeout(16); await p.screenshot({ path: `shots/hop-${hop}.png`, clip: { x: 0, y: 160, width: 640, height: 480 } }); }
  for (const r of ['cover', 'cheer']) { await set('wick', 0.1, 20, { react: r }); await p.waitForTimeout(150); await p.screenshot({ path: `shots/react-${r}.png`, clip: { x: 0, y: 300, width: 640, height: 400 } }); }
  await p.evaluate(() => { const G = __tb.G; G.react = null; ['bristle', 'puff', 'thistle'].forEach((h, i) => G.fx.push({ k: 'walker', x: -1 + i * 1.6, y: 0.6, life: 2.8, t2: h, r: 0.45, t: i === 0 ? 0.3 : 1.2 + i * 0.2, vx: 0, vy: 0, rot: 0, vr: 0 })); });
  await p.waitForTimeout(50); await p.screenshot({ path: 'shots/walker.png', clip: { x: 0, y: 300, width: 640, height: 400 } });
  // full pull hum + recoil after a launch
  await set('puff', 1, 30, {}); await p.waitForTimeout(80); await p.screenshot({ path: 'shots/fullpull.png', clip: { x: 100, y: 200, width: 500, height: 420 } });
  await p.evaluate(() => { const G = __tb.G; G.aim.drag = false; G.aim.pull = null; __tb.shoot(30, 1, null); });
  for (const ms of [60, 140, 260]) { await p.waitForTimeout(ms === 60 ? 60 : 80); await p.screenshot({ path: `shots/recoil-${ms}.png`, clip: { x: 100, y: 200, width: 500, height: 420 } }); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

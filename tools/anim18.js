// v4.8 check: character life in a real level. node tools/anim18.js [level] [phone]
const { chromium } = require('playwright');
(async () => {
  const lv = process.argv[2] || '0', phone = process.argv[3] === 'phone', tag = lv + (phone ? '-phone' : '');
  const b = await chromium.launch(); const p = await (await b.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: Array(40).fill(3), best: [], acorns: 5, seenFoes: ['ogre', 'ropegob', 'shaman', 'archer'] })));
  await p.goto('http://localhost:8765/index.html?level=' + lv); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
  await p.evaluate(() => { const G = __tb.G; G.banner = null; G.introT = 0; G.noBoons = true; }); await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/a18-react-' + tag + '.png' });
  await p.waitForTimeout(2500); await p.screenshot({ path: 'shots/a18-queue-' + tag + '.png' });
  const pl = await p.evaluate(() => { const SIM = __tb.SIM; const [sx, sy] = W2S(SIM.SLING.x, SIM.SLING.y); const r = SIM.SLING.maxPull, th = 25 * Math.PI / 180; const [tx, ty] = W2S(SIM.SLING.x - Math.cos(th) * r, SIM.SLING.y - Math.sin(th) * r); return { sx, sy, tx, ty }; });
  if (phone) { await p.touchscreen.tap(pl.sx, pl.sy); } await p.mouse.move(pl.sx, pl.sy); await p.mouse.down(); await p.mouse.move(pl.tx, pl.ty, { steps: 10 }); await p.waitForTimeout(2600);
  await p.screenshot({ path: 'shots/a18-nerves-' + tag + '.png' }); await p.mouse.up(); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/a18-launch-' + tag + '.png' });
  await p.waitForTimeout(500); await p.screenshot({ path: 'shots/a18-watch-' + tag + '.png' });
  for (let k = 0; k < 30; k++) { await p.waitForTimeout(150); const w = await p.evaluate(() => __tb.G.fx.some((f) => f.k === 'walker' && f.t > 0.15 && f.t < 0.7)); if (w) { await p.screenshot({ path: 'shots/a18-land-' + tag + '.png' }); break; } }
  await p.waitForFunction(() => __tb.G.S.state === 'aim' || __tb.G.result, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(() => { const G = __tb.G; addFx({ k: 'shaker', x: 4, y: SIM.WATER + 0.1, life: 1.7, t2: 'bristle', r: SIM.HERO.bristle.r }); G.laughT = G.t; }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/a18-wince-' + tag + '.png' });
  await p.evaluate(() => endLevel(true)); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/a18-win-' + tag + '.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

// v3 screens: map with gates + new buttons, shop upgrades, team pick, cottage, hats, card book, weekly, gauntlet, chest/combo in play. node tools/screens3.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html'; const shot = async (n, w) => { await p.waitForTimeout(w || 400); await p.screenshot({ path: 'shots/v3-' + n + '.png' }); };
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 1, 3, 2], best: [], acorns: 140, up: { bristle: 2, cobble: 1 }, jobs: { 0: 7, 1: 3, 2: 1 }, chests: { 0: true, 1: true }, hats: ['acorn', 'feather'], hat: 'feather', stat: { maxCombo: 5, weeklyWins: 0 }, gauntlet: { n: 2, score: 50000 } })));
  await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { __tb.press('a'); __tb.press('a'); }); await p.evaluate(() => { __tb.G.mapSel = 4; }); await shot('map', 600);
  await p.evaluate(() => __tb.press('right')); await shot('map-gate', 300); await p.evaluate(() => { __tb.G.walk = null; });
  await p.evaluate(() => { __tb.press('x'); }); await shot('shop'); await p.evaluate(() => { __tb.press('up'); __tb.press('up'); __tb.press('a'); }); await shot('shop-up'); await p.evaluate(() => { __tb.press('a'); }); await shot('shop-up-buy'); await p.evaluate(() => { __tb.press('b'); __tb.press('b'); __tb.G.walk = null; });
  await p.evaluate(() => __tb.press('start')); await shot('cottage', 600); await p.evaluate(() => { __tb.G.trophySel = 3; }); await shot('cottage-tip');
  await p.evaluate(() => { __tb.press('down'); __tb.press('a'); }); await shot('hats'); await p.evaluate(() => { __tb.press('down'); __tb.press('a'); __tb.press('b'); __tb.G.sel = 0; __tb.press('a'); }); await shot('book'); await p.evaluate(() => __tb.press('a')); await shot('book-zoom'); await p.evaluate(() => { __tb.press('b'); __tb.press('b'); __tb.G.sel = 2; __tb.press('a'); __tb.G.walk = null; });
  await p.evaluate(() => __tb.press('lb')); await shot('weekly-team', 900); await p.evaluate(() => __tb.press('y')); await shot('weekly-play', 3000);
  await p.evaluate(() => { __tb.press('b'); }); await p.evaluate(() => { __tb.G.sel = 2; __tb.press('a'); __tb.G.walk = null; }); await p.waitForTimeout(300);
  await p.evaluate(() => __tb.press('rb')); await shot('gauntlet', 3000);
  // a real shot on bridge 1 to see a chest / combo
  await p.goto(url + '?level=0'); await p.waitForTimeout(2200); await p.evaluate(() => __tb.shoot(16, 1.82, 1)); await shot('play-hit', 1500); await shot('play-end', 3500);
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

// Plays every bridge in the real game in a browser, using the level proof's shots. node tools/play.js [ua]
const { chromium } = require('playwright'); const SOL = require('./solutions.json');
(async () => {
  const b = await chromium.launch(); const ua = process.argv[2] === 'xbox' ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0' : undefined;
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, userAgent: ua }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  for (const i of Object.keys(SOL)) {
    await p.goto('http://localhost:8765/index.html?plain&level=' + i); await p.waitForTimeout(300);
    await p.evaluate(() => { __tb.G.turbo = 6; __tb.G.noBoons = true; __tb.G.introT = 0; __tb.G.hop = 0; });
    for (const sh of SOL[i].shots) {
      await p.waitForFunction(() => __tb.ready() || __tb.G.result, null, { timeout: 60000 });
      if (await p.evaluate(() => !!__tb.G.result)) break;
      await p.evaluate((sh) => __tb.shoot(sh[0], sh[1], sh[2]), sh);
      await p.waitForTimeout(100);
    }
    await p.waitForFunction(() => __tb.G.result, null, { timeout: 60000 }).catch(() => {});
    const r = await p.evaluate(() => __tb.G.result && { won: __tb.G.result.won, stars: __tb.G.result.stars, score: __tb.G.result.score });
    if (+i === 8 || +i === 0) await p.screenshot({ path: 'shots/result' + i + '.png' });
    console.log(i, JSON.stringify(r), 'proof stars', SOL[i].stars);
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

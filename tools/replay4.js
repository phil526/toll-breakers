// checks the best-shot replay matches what really happened, on still, windy, river and raft bridges. node tools/replay4.js
const { chromium } = require('playwright'); const SOL = require('./solutions.json');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.stack.split('\n').slice(0, 4).join(' | ')));
  await p.goto('http://localhost:8765/index.html'); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], best: [] })));
  for (const i of (process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 3, 4, 6, 9, 10])) {
    await p.goto('http://localhost:8765/index.html?level=' + i); await p.waitForTimeout(400); await p.evaluate(() => { G.turbo = 6; G.noBoons = true; });
    const shots = [[70, 1.2, null]].concat(SOL[i].shots).concat([[30, 2.4, 1], [25, 2.6, 1], [35, 2.6, 1], [20, 2.6, null]]);
    for (const sh of shots) { await p.waitForFunction(() => __tb.ready() || G.result, null, { timeout: 20000 }).catch(async () => console.log("stuck", i, await p.evaluate(() => JSON.stringify({ st: G.S.state, q: G.S.queue.length, hop: G.hop, intro: G.introT, bp: !!G.boonPick, scene: G.scene, res: !!G.result, paused: G.paused, banner: G.banner && G.banner.text })))); if (await p.evaluate(() => !!G.result)) break; await p.waitForTimeout(150 + Math.random() * 300); await p.evaluate((sh) => __tb.fire(sh[0], sh[1], sh[2]), sh); }
    await p.waitForFunction(() => G.result, null, { timeout: 60000 }).catch(() => {});
    const ok = await p.evaluate(() => !!(G.result && G.menu.includes('WATCH BEST SHOT')));
    if (!ok) { console.log(i, 'no best shot', await p.evaluate(() => JSON.stringify({ won: G.result && G.result.won, shots: G.rec.shots.map((s) => s.kos), kills: G.S.kills, menu: G.menu }))); continue; }
    await p.evaluate(() => { G.turbo = 0; menuPick('WATCH BEST SHOT'); }); await p.waitForFunction(() => G.scene === 'play' && G.lastReplay, null, { timeout: 60000 });
    console.log(i, JSON.stringify(await p.evaluate(() => G.lastReplay)), await p.evaluate(() => G.rec.shots.map((s) => s.kos).join(',')));
    await p.evaluate(() => { G.lastReplay = null; });
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

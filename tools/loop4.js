// v3.4 loop checks: replay of the best shot, rock lobber, boon tiers + reroll, gauntlet fork + pedlar, bounty board, mastery, cages, retaken map.
// node tools/loop4.js   (needs: python3 -m http.server 8765 -d dist)
const { chromium, devices } = require('playwright'); const SOL = require('./solutions.json');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = {};
  const ctxo = process.argv[2] === 'phone' ? devices['iPhone 13 landscape'] : { viewport: { width: 1280, height: 720 } }; const suf = process.argv[2] === 'phone' ? '-phone' : '';
  const c = await b.newContext(ctxo); const p = await c.newPage();
  p.on('pageerror', (e) => errs.push('pageerror ' + e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:8765/index.html';
  await p.goto(url); await p.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true, stars: [3, 2, 3, 1, 2, 2, 1], best: [], acorns: 120, mastery: { bristle: 41, cobble: 12, wick: 90 }, tricks: { bank: 2, sky: 1 } })));
  const shot = async (name) => p.screenshot({ path: `shots/v34-${name}${suf}.png` });
  const waitReady = async () => p.waitForFunction(() => __tb.ready() || __tb.G.result, null, { timeout: 60000 });
  // 1. cage on bridge 1-2 + play it out, then replay the best shot
  await p.goto(url + '?level=1'); await p.waitForTimeout(600); await p.evaluate(() => { G.turbo = 4; });
  out.cage = await p.evaluate(() => G.S.pieces.filter((b) => b.getUserData().m === 'cage').map((b) => b.getUserData().hold));
  await p.evaluate(() => { G.introT = 0; G.cam.x = G.camMax; G.look = true; }); await p.waitForTimeout(300); await shot('cage');
  await p.evaluate(() => { G.look = false; });
  for (const sh of SOL[1].shots.concat([[30, 2.4, null], [20, 2.4, null], [40, 2.6, null]])) { await waitReady(); if (await p.evaluate(() => !!G.result)) break; await p.evaluate((sh) => __tb.fire(sh[0], sh[1], sh[2]), sh); await p.waitForTimeout(100); }
  await p.waitForFunction(() => G.result, null, { timeout: 60000 }).catch(() => {});
  out.result1 = await p.evaluate(() => G.result && { won: G.result.won, menu: G.menu, notes: G.result.notes, shots: G.rec.shots.length, log: G.rec.log.length });
  await p.evaluate(() => { G.turbo = 0; G.result.t = 9; }); await p.waitForTimeout(300); await shot('result');
  if (out.result1 && out.result1.menu.includes('WATCH BEST SHOT')) {
    await p.evaluate(() => menuPick('WATCH BEST SHOT')); await p.waitForFunction(() => G.rp && !G.rp.ff, null, { timeout: 30000 }); await p.waitForTimeout(900); await shot('replay');
    out.replay = await p.evaluate(() => ({ kos: G.rp.sh.kos, n: G.S.n, n0: G.rp.sh.n0 }));
    await p.waitForFunction(() => G.scene === 'play', null, { timeout: 30000 }); out.replayBack = await p.evaluate(() => ({ menu: G.menu, result: !!G.result }));
    // does the replay end the same way the real shot did? (foes left after the shot)
  }
  // 2. the rock lobber on bridge 2-2 (five heroes; miss twice)
  await p.goto(url + '?level=4'); await p.waitForTimeout(600); await p.evaluate(() => { G.turbo = 4; });
  out.lobber = await p.evaluate(() => G.S.foes.filter((b) => b.getUserData().lobber).length + ' lobber, ' + G.S.foes.filter((b) => b.getUserData().satchel).length + ' satchel');
  const q0 = await p.evaluate(() => G.S.queue.length);
  await waitReady(); await p.evaluate(() => __tb.fire(80, 0.9, null)); await p.waitForTimeout(200); await waitReady(); await p.evaluate(() => { G.turbo = 0; }); await p.waitForTimeout(300); await shot('lobber');
  await p.evaluate(() => { G.turbo = 4; __tb.fire(80, 0.9, null); }); await p.waitForTimeout(200); await waitReady(); await p.evaluate(() => { G.turbo = 0; }); await p.waitForTimeout(950); await shot('rock');
  await p.waitForTimeout(700); await shot('bonk'); out.queue = [q0, await p.evaluate(() => G.S.queue.length)];
  // 3. boon tiers + reroll + combo hint
  await p.evaluate(() => { G.S.boon.wildfire = 1; G.S.boonList.push('wildfire'); G.boonPick = null; openBoonPick('satchel'); G.boonPick.opts = [{ id: 'kegs', tier: 1 }, { id: 'giant', tier: 2 }, { id: 'heavy', tier: 3 }]; G.boonPick.t = 1; });
  await p.waitForTimeout(400); await shot('boons');
  out.reroll = await p.evaluate(() => { const a = SAVE.acorns; rerollBoons(); return [a, SAVE.acorns, G.boonPick.opts.length]; });
  await p.evaluate(() => { G.boonPick.opts = [{ id: 'kegs', tier: 2 }, { id: 'giant', tier: 1 }, { id: 'heavy', tier: 1 }]; G.boonPick.t = 1; pickBoon(0); }); await p.waitForTimeout(400); out.fused = await p.evaluate(() => G.S.boon.inferno || 0); await shot('fused');
  // 4. gauntlet fork + pedlar
  await p.evaluate(() => { startGauntlet(); G.run.k = 1; openFork([]); G.fork.opts = ['chest', 'fort', 'pedlar']; }); await p.waitForTimeout(500); await shot('fork');
  await p.evaluate(() => forkGo('pedlar')); await p.waitForTimeout(300); await shot('pedlar');
  await p.evaluate(() => forkPick('BOON CARD  25 ACORNS')); await p.waitForTimeout(500); await p.evaluate(() => { G.boonPick.t = 1; pickBoon(1); });
  await p.evaluate(() => forkPick('MOVE ON')); await p.waitForTimeout(300);
  await p.evaluate(() => { G.fork.opts = ['elite', 'camp', 'fort']; forkGo('camp'); }); await p.waitForTimeout(200);
  out.run = await p.evaluate(() => ({ heroes: G.run.heroes.length, boons: G.run.boons, opts: G.fork.opts }));
  await p.evaluate(() => forkGo('elite')); await p.waitForTimeout(1500); out.elite = await p.evaluate(() => ({ scene: G.scene, name: G.S.level.name, sat: G.S.foes.filter((b) => b.getUserData().satchel).length, boons: G.S.boonList, cage: G.S.pieces.filter((b) => b.getUserData().m === 'cage').length }));
  await p.evaluate(() => { G.introT = 0; }); await p.waitForTimeout(400); await shot('elite');
  // 5. bounty board + mastery
  await p.evaluate(() => { toMap(); openCottage(); G.scene = 'board'; bounties().list[0].have = bounties().list[0].n; }); await p.waitForTimeout(300); await shot('board');
  await p.evaluate(() => { G.scene = 'mastery'; }); await p.waitForTimeout(300); await shot('mastery');
  await p.evaluate(() => { G.scene = 'cottage'; G.menu = cottageMenu(); }); await p.waitForTimeout(300); await shot('cottage');
  // 6. map with a retaken bridge + par stamp
  await p.evaluate(() => { SAVE.retaken = { i: 2 }; SAVE.par[0] = true; G.retakeMsg = { i: 2, t: 0 }; toMap(); G.mapSel = 2; G.selT = G.t; }); await p.waitForTimeout(800); await shot('map');
  console.log(JSON.stringify(out, null, 1)); console.log(errs.join('\n') || 'no errors'); await b.close();
})();

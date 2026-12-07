// v4.9 check: no foe attacks (rock lobbers / archers) until the second world. node tools/calm19.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  const run = async (save, label) => {
    await p.goto('http://localhost:8765/index.html'); await p.evaluate((s) => localStorage.setItem('tollbreakers_v1', JSON.stringify(s)), save);
    await p.goto('http://localhost:8765/index.html?level=0'); await p.waitForFunction(() => __tb.ready(), null, { timeout: 60000 });
    const out = await p.evaluate(() => { const r = []; const ids = [...Array(__tb.LEVELS.length).keys(), ...[0, 1, 2, 5, 9, 12, 100, 101, 104].map((k) => W0 + k), GAUNTLET, Q0, Q0 + 3];
      for (const i of ids) { try { startLevel(i); } catch (e) { r.push(i + ':ERR ' + e.message); continue; } const S = __tb.G.S; if (!S) continue; const lob = S.foes.filter((b) => { const u = b.getUserData(); return u.lobber || u.t === 'archer'; }).length; r.push(i + ':' + (__tb.G.lob ? 'FIGHT' : 'calm') + (lob ? '/lob' + lob : '')); } return r.join(' '); });
    console.log(label, '\n ', out);
  };
  await run({ seenIntro: true, stars: [], best: [], acorns: 5 }, 'fresh save (river not beaten):');
  await run({ seenIntro: true, stars: Array(40).fill(3), best: [], acorns: 5 }, 'river beaten:');
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

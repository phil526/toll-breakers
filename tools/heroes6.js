// v3.9 check: Burrow, Lily and Shellby in the sim. For each, the best single shot on a few bridges, with and without the power.
// node tools/heroes6.js
const SIM = require('../src/sim.js'); const { LEVELS } = require('../src/levels.js');
const ANG = []; for (let a = 8; a <= 64; a += 4) ANG.push(a); const PULL = [0.7, 0.85, 1.0].map((k) => k * SIM.SLING.maxPull);
(process.argv[2] ? process.argv[2].split(',') : ['burrow', 'lily', 'shellby', 'cobble']).forEach((h) => {
  const row = [];
  [0, 3, 6, 9].forEach((li) => {
    const lv = Object.assign({}, LEVELS[li], { heroes: [h] });
    const best = (pows) => { let b = null; for (const a of ANG) for (const p of PULL) for (const pw of pows) { const S = SIM.create(lv); let ev = []; const o = S.events; SIM.runShot(S, a, p, pw); const v = (S.foeCount - SIM.foesLeft(S)) * 1e5 + S.score; if (!b || v > b.v) b = { v, ko: S.foeCount - SIM.foesLeft(S), of: S.foeCount, s: [a, +p.toFixed(2), pw] }; } return b; };
    const n = best([null]), w = best([0.5, 0.8, 1.2]);
    row.push(`${li}: no power ${n.ko}/${n.of} ${n.v | 0}  power ${w.ko}/${w.of} ${w.v | 0} ${JSON.stringify(w.s)}`);
  });
  console.log(h.padEnd(8), row.join(' | '));
});
// event check: each power fires its own event
['burrow', 'lily', 'shellby'].forEach((h) => { const lv = Object.assign({}, LEVELS[0], { heroes: [h, h] }); const S = SIM.create(lv); const seen = {};
  const a = 30 * Math.PI / 180, p = SIM.SLING.maxPull; SIM.launch(S, { x: Math.cos(a) * p * SIM.SLING.speed, y: Math.sin(a) * p * SIM.SLING.speed });
  for (let i = 0; i < 600; i++) { if (i === 40) SIM.ability(S); SIM.step(S); S.events.forEach((e) => { seen[e.e + (e.why ? ':' + e.why : '')] = (seen[e.e + (e.why ? ':' + e.why : '')] || 0) + 1; }); S.events.length = 0; if (S.state === 'settle') break; }
  console.log(h, JSON.stringify(seen)); });

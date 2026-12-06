// Trick Bridges ease check: the world settles for a while first (like the real game's intro), then: how many first shots win outright, and can the greedy bot clear it.
// node tools/quickease.js [j]
const SIM = require('../src/sim.js'); const { LEVELS } = require('../src/levels.js');
const only = process.argv[2] !== undefined ? +process.argv[2] : null; const PRE = 150;
const ANG = []; for (let a = 8; a <= 72; a += 4) ANG.push(a); const PULL = [0.7, 0.85, 1.0].map((k) => k * SIM.SLING.maxPull); const POW = [null, 0.6, 1.0, 1.5];
function replay(lv, shots) { const S = SIM.create(lv); for (let k = 0; k < PRE; k++) SIM.step(S); shots.forEach((s) => SIM.runShot(S, s[0], s[1], s[2])); return S; }
for (let j = 0; j < 25; j++) { if (only !== null && only !== j) continue; const lv = LEVELS.wend[200 + j]; const f0 = lv.foes.length;
  let one = 0, tot = 0; for (const a of ANG) for (const p of PULL) for (const pw of POW) { tot++; if (!SIM.foesLeft(replay(lv, [[a, p, pw]]))) one++; }
  const shots = []; let S = replay(lv, []);
  for (let n = 0; S.queue.length && SIM.foesLeft(S) && n < 8; n++) { let best = null; for (const a of ANG) for (const p of PULL) for (const pw of POW) { const T = replay(lv, shots.concat([[a, p, pw]])); const v = (f0 - SIM.foesLeft(T)) * 100000 + T.score; if (!best || v > best.v) best = { v, s: [a, p, pw] }; } shots.push(best.s); S = replay(lv, shots); }
  console.log(String(j + 1).padStart(2), lv.name.padEnd(20), 'one-shot wins', (100 * one / tot).toFixed(0).padStart(3) + '%', '| bot', SIM.foesLeft(S) ? 'FAIL ' + SIM.foesLeft(S) + ' left' : 'clear', shots.length + '/' + lv.heroes.length); }

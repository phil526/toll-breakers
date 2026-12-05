// Level proof: every bridge must stand on its own, and a greedy bot must clear it with the heroes it is given.
// node tools/proof.js [levelIndex]
const SIM = require('../src/sim.js');
const { LEVELS } = require('../src/levels.js');
const only = process.argv[2] !== undefined ? +process.argv[2] : null; const SOL = {};
const ANG = []; for (let a = 8; a <= 72; a += 4) ANG.push(a);
const PULL = [0.7, 0.85, 1.0].map((k) => k * SIM.SLING.maxPull);
const POW = [null, 0.6, 1.0, 1.5];
function replay(lv, shots) { const S = SIM.create(lv); shots.forEach((s) => SIM.runShot(S, s[0], s[1], s[2])); return S; }
LEVELS.forEach((lv, i) => {
  if (only !== null && only !== i) return;
  // 1. standing still
  const S0 = SIM.create(lv); const p0 = S0.pieces.length, f0 = S0.foes.length;
  for (let k = 0; k < 240; k++) SIM.step(S0);
  const standLost = p0 - S0.pieces.length, foeLost = f0 - SIM.foesLeft(S0);
  // 2. greedy bot
  const shots = []; let S = SIM.create(lv);
  for (let n = 0; n < lv.heroes.length && SIM.foesLeft(S); n++) {
    let best = null;
    for (const a of ANG) for (const p of PULL) for (const pw of POW) {
      const T = replay(lv, shots.concat([[a, p, pw]]));
      const v = (f0 - SIM.foesLeft(T)) * 100000 + T.score;
      if (!best || v > best.v) best = { v, s: [a, p, pw], left: SIM.foesLeft(T) };
    }
    shots.push(best.s); S = replay(lv, shots);
  }
  const left = SIM.foesLeft(S); const spare = lv.heroes.length - shots.length;
  const stars = left ? 0 : spare >= 2 ? 3 : spare === 1 ? 2 : 1;
  SOL[i] = { shots, left, stars };
  console.log(`${i} ${lv.name.padEnd(26)} pieces ${p0} foes ${f0} | stand: lost ${standLost} pieces ${foeLost} foes | bot: ${left ? 'FAIL ' + left + ' left' : 'CLEAR'} in ${shots.length}/${lv.heroes.length} shots, ${stars} stars, score ${S.score} | ${JSON.stringify(shots)}`);
});

if (only === null) require('fs').writeFileSync(__dirname + '/solutions.json', JSON.stringify(SOL));

// Level proof for the Beyond the Wend bridges (game index 100 + i): each must stand, and the greedy bot must clear it.
// node tools/proofw.js [wendIndex]   -> writes tools/solutions_wend.json
const SIM = require('../src/sim.js'); const { LEVELS } = require('../src/levels.js'); const fs = require('fs');
const only = process.argv[2] !== undefined ? +process.argv[2] : null; const file = __dirname + '/solutions_wend.json';
const SOL = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
const ANG = []; for (let a = 8; a <= 72; a += 4) ANG.push(a); const PULL = [0.7, 0.85, 1.0].map((k) => k * SIM.SLING.maxPull); const POW = [null, 0.6, 1.0, 1.5];
function replay(lv, shots) { const S = SIM.create(lv); shots.forEach((s) => SIM.runShot(S, s[0], s[1], s[2])); return S; }
LEVELS.wend.forEach((lv, i) => { if (!lv || (only !== null && only !== i)) return;
  const S0 = SIM.create(lv); const p0 = S0.pieces.length, f0 = S0.foes.length; for (let k = 0; k < 240; k++) SIM.step(S0);
  const shots = []; let S = SIM.create(lv);
  for (let n = 0; S.queue.length && SIM.foesLeft(S) && n < 14; n++) { let best = null;
    for (const a of ANG) for (const p of PULL) for (const pw of POW) { const T = replay(lv, shots.concat([[a, p, pw]])); const dmg = T.foes.reduce((a, b) => { const u = b.getUserData(); return a + (u.dead ? 0 : SIM.isBoss(u) ? (u.phase || 1) * 1000 - Math.max(0, u.hp) : 0); }, 0); const v = (f0 - SIM.foesLeft(T)) * 100000 + T.score + dmg * 20; if (!best || v > best.v) best = { v, s: [a, p, pw] }; }
    shots.push(best.s); S = replay(lv, shots); }
  const left = SIM.foesLeft(S), spare = S.queue.length, stars = left ? 0 : spare >= 2 ? 3 : spare === 1 ? 2 : 1;
  SOL[i] = { shots, left, stars };
  console.log(`${i} ${lv.name.padEnd(26)} stand: lost ${p0 - S0.pieces.length} pieces ${f0 - SIM.foesLeft(S0)} foes | bot: ${left ? 'FAIL ' + left + ' left' : 'CLEAR'} in ${shots.length}/${S.used + S.queue.length} heroes, ${stars} stars | ${JSON.stringify(shots)}`); });
fs.writeFileSync(file, JSON.stringify(SOL));

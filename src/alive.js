// ---------- v3.8: foes feel alive (looks only: nothing here touches the physics, so proofs and replays are unchanged) ----------
// 2 busy jobs between shots, 4 run for cover when a hero lands close, 6 sleeping guards who jolt awake, 9 the last one standing waves a white flag
const JOBS = ['hammer', 'carry', 'sweep', 'coins'];
const hasPose = (t, name) => !!SPR['foe_' + t + '_' + name];
function setupAlive(S, i) { // a few guards start the bridge asleep
  if (G.plain) return; let n = 0;
  S.foes.forEach((b) => { const u = b.getUserData(); u.dx = 0; u.asleep = false; u.runT = null; u.wakeT = null;
    if (n < 2 && u.t !== 'tollmaw' && !u.lobber && !u.satchel && hasPose(u.t, 'sleep') && (u.id * 7 + i * 3) % 4 === 0) { u.asleep = true; n++; } });
}
function stirFoes(e) { // something landed or blew up at (x, y): sleepers wake, the ones close by run for cover
  const S = G.S; if (!S || G.plain) return; const strong = e.e === 'blast' || (e.e === 'hit' && e.k > 2.2) || e.e === 'break'; if (!strong || e.x == null) return;
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t === 'tollmaw') return; const p = b.getPosition(); const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (u.asleep && d < 5) { u.asleep = false; u.wakeT = G.t; return; }
    if (d < 3.2 && d > 0.35 && !u.asleep && !u.swing && (u.runT == null || G.t - u.runT > 2.2) && u.hp > u.max * 0.5) { u.runT = G.t; u.runDir = p.x >= e.x ? 1 : -1; } });
}
function aliveTick(u) { // eases the scurry offset out and back
  const k = u.runT != null ? G.t - u.runT : 9; const want = k < 1.1 ? u.runDir * Math.min(0.38, k * 0.9) : 0;
  u.dx = (u.dx || 0) + (want - (u.dx || 0)) * (k < 1.1 ? 0.25 : 0.06); if (Math.abs(u.dx) < 0.003) u.dx = 0;
  if (u.asleep && u.hp < u.max) { u.asleep = false; u.wakeT = G.t; }
}
// called from foePose after hurt/ouch/teeter; returns a pose name, or null to fall through to the usual poses
function alivePose(b, u, i, t, aiming) {
  const S = G.S; u.poseFlip = false; if (u.t === 'tollmaw') return null;
  if (u.wakeT != null && t - u.wakeT < 0.8) return hasPose(u.t, 'wake') ? 'wake' : 'scared';
  if (u.asleep) return 'sleep';
  if (u.runT != null && t - u.runT < 1.1 && hasPose(u.t, 'run_0')) { u.poseFlip = u.runDir < 0; return 'run_' + (Math.floor(t * 9) % 2); }
  if (u.runT != null && t - u.runT < 1.7) return hasPose(u.t, 'duck') ? 'duck' : null;
  if (S.state === 'aim' && SIM.foesLeft(S) === 1 && hasPose(u.t, 'flag')) return 'flag';
  if (S.state === 'aim' && !aiming && !G.result && u.t === 'goblin' && !u.lobber) { // goblins get on with the job between shots
    const job = JOBS[(u.id + i) % JOBS.length]; const ph = (t * 0.11 + i * 0.31) % 1; if (ph < 0.72) {
      if (job === 'coins') return hasPose('goblin', 'job_coins') ? 'job_coins' : null;
      const f = job === 'hammer' ? (Math.floor(t * 3.2) % 2) : (Math.floor(t * 2.6) % 2); return hasPose('goblin', 'job_' + job + '_' + f) ? 'job_' + job + '_' + f : null; } }
  return null;
}
function aliveExtras(u, x, y, z) { // floating z's over a sleeper, a tremble on the last one standing
  if (u.asleep) { for (let k = 0; k < 3; k++) { const f = (G.t * 0.45 + k / 3) % 1; ctx.globalAlpha = Math.sin(f * Math.PI) * 0.9; outlinedText('z', x + u.r * z * (0.5 + f * 0.9), y - u.r * z * (1.0 + f * 1.4), Math.max(10, u.r * z * (0.45 + f * 0.35)), '#fff1d6'); } ctx.globalAlpha = 1; }
}
function aliveShake(u) { return u.pose === 'flag' ? Math.sin(G.t * 47) * 0.018 : 0; }

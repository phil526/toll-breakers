// v4.8 character life (Philip 7 Dec: "Add more animations to the characters to give them a bit more character" -> "Add all 10.")
// Painted hero poses (assets/ext hero_<type>_<pose>): blink, fidget_0/1, look, wince, launch, flat, daze, shake, dance_0/1, droop.
// Every pose is optional: a missing one falls back to the older idle / cheer / dizzy frames.
const HPOSE = (ty, p) => !!SPR['hero_' + ty + '_' + p];
const HERO_CRY = { bristle: 'FOR THE ACORNS!', cobble: 'ROCK AND ROLL!', puff: 'WHEEEE!', wick: 'KA-BOOM!', thistle: 'HOO-RAAH!', burrow: 'DIG IN!', lily: 'RIBBIT!', shellby: 'FULL SPEED!' };
// 1 + 2 + 6: what a hero waiting by the log is doing right now
function queueOpts(type, i, t, rc) {
  const S = G.S; const ph = t + i * 2.3;
  if (rc === 'cover') return { idle: true, cover: true };
  if (G.result && !G.result.won && HPOSE(type, 'droop')) return { pose: 'droop' }; // 6: the bridge held
  if ((!SIM.foesLeft(S) || (G.result && G.result.won)) && HPOSE(type, 'dance_0')) return { pose: 'dance_' + (Math.floor(t * 3 + i) % 2), hop: true }; // 6: victory dance
  if (rc === 'cheer') return HPOSE(type, 'dance_0') && i % 2 ? { pose: 'dance_0', hop: true } : { idle: true, cheer: true };
  if (G.laughT != null && t - G.laughT < 1.4 && HPOSE(type, 'wince')) return { pose: 'wince' }; // 2: a miss, the trolls laugh, the queue groans
  const fl = S.flying[0]; if (fl && !fl.getUserData().hitT && HPOSE(type, 'look')) return { pose: 'look' }; // 2: everyone watches the shot
  const cyc = (ph + i * 1.7) % (7 + i * 1.3); if (cyc < 1.8 && HPOSE(type, 'fidget_0')) return { pose: 'fidget_' + (Math.floor(cyc * 1.4) % 2) }; // 1: their own little habit
  if ((ph * 0.37) % 1 < 0.035 && HPOSE(type, 'blink')) return { pose: 'blink' }; // 7: blink
  return { idle: true };
}
// 9: a hat sits on a little spring
function hatSpring(key, t, kick) { const H = G.hatS || (G.hatS = {}); const s = H[key] || (H[key] = { a: 0, v: 0, t }); const dt = clamp(t - s.t, 0, 0.05); s.t = t; s.v += (-s.a * 140 - s.v * 7 + (kick || 0)) * dt; s.a += s.v * dt; return clamp(s.a, -0.6, 0.6); }
// 4: the battle cry bubble beside a hero just launched
function drawCry(type, x, y, age, z) {
  if (age > 1.0) return; const s = HERO_CRY[type]; if (!s) return; const k = Math.min(1, age * 8), a = age > 0.75 ? (1 - age) * 4 : 1; const px = Math.max(12, z * 0.36);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x + z * 0.9, y - z * 1.3); ctx.scale(k, k); ctx.font = font(px); const w = ctx.measureText(s).width + px * 1.2, h = px * 1.7;
  ctx.beginPath(); ctx.roundRect(-w * 0.15, -h / 2, w, h, h / 2); ctx.moveTo(-w * 0.05, h * 0.3); ctx.lineTo(-w * 0.2, h * 0.75); ctx.lineTo(w * 0.08, h * 0.4);
  ctx.fillStyle = '#fff8ec'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); text(s, -w * 0.15 + w / 2, 1, px, '#b8452e', 'center', '800'); ctx.restore(); ctx.globalAlpha = 1;
}
// 3: nerves at full stretch: sweat drops fly off and a GULP if you hold it
function drawNerves(x, y, r, held) {
  if (held < 0.9) return; const n = Math.min(3, Math.floor((held - 0.9) * 3) + 1);
  for (let i = 0; i < n; i++) { const k = ((G.t * 1.6 + i / 3) % 1); const dx = (i % 2 ? 1 : -1) * r * (0.6 + k * 0.7), dy = -r * (1.0 + k * 0.5) + k * k * r * 0.8; ctx.globalAlpha = 1 - k;
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 0.09, r * 0.14, 0, 0, 7); ctx.fillStyle = '#9fd3ef'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.globalAlpha = 1; if (held > 2.2 && held < 3.2) { ctx.globalAlpha = Math.min(1, (3.2 - held) * 2); outlinedText('GULP!', x + r * 1.5, y - r * 1.7, Math.max(14, r * 0.75), '#fff3b0'); ctx.globalAlpha = 1; }
}
// 8: foes react to who is on the sling, and brace when a hero is about to hit them
const FOE_REACT = { puff: ['laugh', 'HA HA! A FLUFFBALL!'], lily: ['laugh', 'A FROG? HA!'], cobble: ['scared', 'UH-OH. ROCK!'], shellby: ['laugh', 'A SNAIL? HA HA!'], wick: ['scared', 'FIRE! FIRE!'], burrow: ['look', 'WHERE DID HE GO?'], thistle: ['look', 'WATCH THE SKY!'], bristle: ['taunt_0', 'PRICKLY LITTLE THING!'] };
function foeHeroReact(b, u, i, t) {
  const S = G.S; const fl = S.flying[0];
  if (fl && !fl.getUserData().hitT) { const p = b.getPosition(), q = fl.getPosition(), v = fl.getLinearVelocity(); const dx = p.x - q.x; if (dx > 0 && dx < 4 && v.x > 0 && Math.abs(p.y - q.y) < 3) return SPR['foe_' + foeLook(u.t) + '_duck'] ? 'duck' : 'scared'; } // brace for it
  const H = G.slingHero; if (!H || t - H.t > 2.4 || SIM.isBoss(u)) return null; const R = FOE_REACT[H.type]; if (!R) return null; if (t - H.t < i * 0.12) return null;
  const pose = R[0] === 'taunt_0' ? 'taunt_' + (Math.floor(t * 4) % 2) : R[0]; return SPR['foe_' + foeLook(u.t) + '_' + pose.replace(/_[01]$/, '_0')] ? pose : null;
}
function slingWatch(t) { // remembers when a new hero sits in the sling, for the foes' reaction and its bubble
  const S = G.S; const ty = S && canAimOrHop() ? S.queue[0] : null; if (!ty) return; if (!G.slingHero || G.slingHero.type !== ty || G.slingHero.n !== S.used) G.slingHero = { type: ty, t: t + 0.4, n: S.used };
}
function drawFoeTalk(t, z) { // the reaction bubble, over the first foe still standing
  const H = G.slingHero; if (!H || t < H.t || t - H.t > 2.2) return; const R = FOE_REACT[H.type]; if (!R) return; const b = G.S.foes.find((q) => !q.getUserData().dead && !SIM.isBoss(q.getUserData())); if (!b) return;
  const u = b.getUserData(), p = b.getPosition(); let [x, y] = W2S(p.x, p.y + u.r * 1.6); const px = Math.max(12, z * 0.32); const off = x > W - 20; x = Math.min(x, W - 20); y = clamp(y, 120, H - 120); const a = t - H.t > 1.8 ? (2.2 - (t - H.t)) / 0.4 : 1;
  ctx.save(); ctx.globalAlpha = a; ctx.font = font(px); const w = ctx.measureText(R[1]).width + px, h = px * 1.6; if (off) x -= w / 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, h / 2); if (off) { ctx.moveTo(x + w / 2 - 2, y - h * 0.7); ctx.lineTo(x + w / 2 + px * 0.8, y - h * 0.5); ctx.lineTo(x + w / 2 - 2, y - h * 0.3); } else { ctx.moveTo(x - px * 0.3, y - 1); ctx.lineTo(x, y + px * 0.6); ctx.lineTo(x + px * 0.4, y - 1); }
  ctx.fillStyle = '#fff8ec'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); text(R[1], x, y - h / 2 + 1, px, INK, 'center', '800'); ctx.restore(); ctx.globalAlpha = 1;
}
// 7 + 9: foes jiggle (ears, moss, hats) after a knock: a quick skew that wobbles out
function foeJiggle(u, t) { if (u.ouchT == null) return 0; const a = G.S.t - u.ouchT; if (a < 0 || a > 0.8) return 0; return Math.sin(a * 30) * 0.24 * Math.exp(-a * 6); }
// 6: the team on the results screen: dancing for a win, drooping for a loss
function drawResultTeam(R, cx, top, u) {
  const team = (G.S && G.S.level && G.S.level.heroes || []).filter((h, k, a) => a.indexOf(h) === k).slice(0, 4); if (!team.length || R.gauntlet) return;
  team.forEach((ty, k) => { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); const x = cx + side * (330 + row * 60) * u, y = top + (200 + row * 30) * u; if (x < 30 || x > W - 30) return;
    const r = 26 * u; let o = { idle: true }, hop = 0; if (R.won) { o = HPOSE(ty, 'dance_0') ? { pose: 'dance_' + (Math.floor(G.t * 3 + k) % 2) } : { idle: true, cheer: true }; hop = Math.abs(Math.sin(G.t * 6 + k)) * 10 * u; } else o = HPOSE(ty, 'droop') ? { pose: 'droop' } : { idle: true, mood: 'dizzy' };
    ctx.save(); ctx.translate(x, y - hop); if (side > 0) ctx.scale(-1, 1); drawHero(ctx, ty, r, G.t + k, o); ctx.restore(); });
}
// 10: bosses make an entrance the first time they come on screen, and keep a habit between turns
const BOSS_HABIT_FPS = { tollmaw: 4, frostqueen: 1.5, boghag: 3, tinker: 2, kite: 2, tollking: 1.5 };
function bossHabit(u, t) { const ty = foeLook(u.t); if (!SPR['foe_' + ty + '_habit_0']) return null; const c = (t + (u.id || 0) * 1.7) % 6.5; if (c > 2.2) return null; const fps = BOSS_HABIT_FPS[ty] || 2; return 'habit_' + (Math.floor(c * fps) % 2); }
function bossEntrance(u, x, t, z) { // returns how far above its spot the boss is drawn (screen px): it drops in, lands with a thump and a roar
  if (!SIM.isBoss(u) || G.replay) return 0; if (u.enterT == null) { if (x > W - 30 || x < 30) return 0; u.enterT = t; }
  const a = t - u.enterT; if (a > 1.4) return 0; if (a < 0.45) return (1 - (a / 0.45) * (a / 0.45)) * z * 7;
  if (!u.landed) { u.landed = true; G.shake = Math.min(1, G.shake + 0.6); sfx('crumble'); sfx('troll'); G.roarT = t + 0.05; const p = u.home || { x: 0, y: 0 }; for (let i = 0; i < 8; i++) addFx({ k: 'smoke', x: p.x + (i - 3.5) * 0.4, y: p.y - u.r * 0.8, vx: (i - 3.5) * 0.9, vy: 0.6, life: 0.9, s: 0.5, col: '#c9c2d6' }); }
  return 0;
}

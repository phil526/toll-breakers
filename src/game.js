// TOLL BREAKERS - the game: scenes, camera, input (touch, mouse, keyboard, pad, Xbox Edge), drawing, effects, saves.
'use strict';
const VERSION = 'v4.9';
const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const IS_XBOX = /Xbox/i.test(navigator.userAgent);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// ---------- save ----------
const SAVE_KEY = 'tollbreakers_v1';
let SAVE = { stars: [], best: [], sound: true, music: true, acorns: 0, boosts: {}, daily: {}, seenIntro: false, up: {}, jobs: {}, chests: {}, hats: [], hat: null, weekly: {}, gauntlet: { n: 0, score: 0 }, stat: { maxCombo: 0, weeklyWins: 0 }, cardsSeen: {}, mastery: {}, tricks: {}, par: {}, bounty: null, retaken: null };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* first run */ }
['up', 'jobs', 'chests', 'weekly', 'cardsSeen', 'mastery', 'tricks', 'par'].forEach((k) => { if (!SAVE[k] || typeof SAVE[k] !== 'object') SAVE[k] = {}; }); if (!Array.isArray(SAVE.hats)) SAVE.hats = []; SAVE.gauntlet = SAVE.gauntlet || { n: 0, score: 0 }; SAVE.stat = SAVE.stat || { maxCombo: 0, weeklyWins: 0 };
let HAT_ON = SAVE.hat || null;
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* private mode */ } }
// star gates: the road into each new area opens once you hold enough stars
const GATES = { 3: 4, 6: 10, 9: 16 };
const totalStars = () => SAVE.stars.slice(0, 12).reduce((a, b) => a + (b || 0), 0);
const gateFor = (i) => GATES[i] && totalStars() < GATES[i] ? GATES[i] : 0;
const unlocked = (i) => i >= 100 ? wendOpen(i) : params.has('all') || i === 0 || ((SAVE.stars[i - 1] || 0) > 0 && !gateFor(i));
const DAILY = -1, WEEKLY = -2, GAUNTLET = -3;
const special = (i) => i < 0;
// hats come out of the toll chests on every other bridge
const HATS = [{ k: 'acorn', name: 'ACORN CAP' }, { k: 'feather', name: 'FEATHER CAP' }, { k: 'leaves', name: 'OAK-LEAF CROWN' }, { k: 'pot', name: 'TIN POT HELMET' }, { k: 'tricorn', name: 'PIRATE HAT' }, { k: 'jester', name: 'JESTER BELLS' }];
const chestHat = (i) => i >= 0 && i % 2 === 1 ? HATS[(i - 1) / 2] : null;
// the twelve painted bridge cards (finish all three side jobs on a bridge)
const CARDS = ['The First Toll', 'The Weighhouse Scales', 'Hay and Powder', 'Mossback Wakes', 'The Rope Bridge', 'Grumbold Grumbles', 'Twin Trolls', 'The Powder Store', 'The King of the Tolls', 'Lanterns on the Water', 'Thin Ice', 'The Ferryman'];
const cardWon = (i) => (SAVE.jobs[i] || 0) === 7;
// trophies on the cottage shelves
const TROPHIES = [
  { im: 'tr_crown', name: 'TOLLMAW\'S CROWN', how: 'BEAT OLD TOLLMAW', ok: () => (SAVE.stars[8] || 0) > 0 },
  { im: 'tr_sign', name: 'THE BROKEN TOLL', how: 'CLEAR ALL 12 BRIDGES', ok: () => LEVELS.every((l, i) => (SAVE.stars[i] || 0) > 0) },
  { im: 'tr_stars', name: 'THREE-STAR SHIELD', how: '3 STARS ON EVERY BRIDGE', ok: () => LEVELS.every((l, i) => (SAVE.stars[i] || 0) >= 3) },
  { im: 'tr_horn', name: 'TOLL BREAKER HORN', how: 'CHAIN A x5 COMBO', ok: () => (SAVE.stat.maxCombo || 0) >= 5 },
  { im: 'tr_keys', name: 'THE CHEST KEYS', how: 'OPEN ALL 12 TOLL CHESTS', ok: () => LEVELS.every((l, i) => SAVE.chests[i]) },
  { im: 'tr_rosette', name: 'COLLECTOR\'S ROSETTE', how: 'WIN ALL 12 BRIDGE CARDS', ok: () => LEVELS.every((l, i) => cardWon(i)) },
  { im: 'tr_cup', name: 'GAUNTLET CUP', how: 'CLEAR 5 FORTS IN ONE GAUNTLET RUN', ok: () => (SAVE.gauntlet.n || 0) >= 5 },
  { im: 'tr_bell', name: 'WEEKLY BELL', how: 'WIN A WEEKLY TOLLMAW CHALLENGE', ok: () => (SAVE.stat.weeklyWins || 0) > 0 },
  { im: 'tr_sling', name: 'GOLDEN SLING', how: 'UPGRADE EVERY HERO TO GOLD', ok: () => ['bristle', 'cobble', 'puff', 'wick', 'thistle'].every((h) => (SAVE.up[h] || 0) >= 3) },
];
const TWIST = { gale: 'THIS WEEK: A HOWLING GALE', ice: 'THIS WEEK: THE WHOLE FORT IS ICE', nocobble: 'THIS WEEK: COBBLE STAYS HOME', rafts: 'THIS WEEK: OUT ON THE RAFTS', big: 'THIS WEEK: TROLL ARMY' };
function weekKey() { const d = new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); const wk = Math.ceil(((t - y0) / 86400000 + 1) / 7); return { key: t.getUTCFullYear() + '-W' + String(wk).padStart(2, '0'), n: t.getUTCFullYear() * 100 + wk }; }
function standing(make) { for (let t = 0; t < 14; t++) { const lv = make(t); const S = SIM.create(lv); const p0 = S.pieces.length, f0 = S.foes.length; for (let k = 0; k < 240; k++) SIM.step(S); if (S.pieces.length === p0 && SIM.foesLeft(S) === f0) return lv; } return make(0); }
function makeWeeklyLevel() { const w = weekKey(); return standing((t) => LEVELS.weekly(w.n + t * 53)); }
function heroPool() { return ['bristle', 'cobble', 'puff', 'wick'].concat((SAVE.stars[5] || 0) > 0 ? ['thistle'] : [], NEW_HEROES); }
const NEW_HEROES = ['burrow', 'lily', 'shellby']; // v3.9: the friends from Beyond the Wend join straight away
function makeGauntletLevel() { const R = G.run; return standing((t) => LEVELS.gauntlet(R.seed + t * 911, R.k, R.heroes.slice(), R.node)); }
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function makeDailyLevel() { // the same fort for everyone today; reroll quietly if a layout would not stand on its own
  const d = new Date(); const base = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  for (let t = 0; t < 12; t++) { const lv = LEVELS.daily(base * 7919 + t * 101); const S = SIM.create(lv); const p0 = S.pieces.length, f0 = S.foes.length; for (let k = 0; k < 240; k++) SIM.step(S); if (S.pieces.length === p0 && SIM.foesLeft(S) === f0) return lv; }
  return LEVELS[0];
}
const SHOP = [ // one-bridge boosts bought with acorns
  { k: 'pull', name: 'BIGGER PULL', text: 'FLING 12% HARDER', cost: 15 },
  { k: 'hero', name: 'SPARE HERO', text: 'AN EXTRA BRISTLE ON THE LOG', cost: 20 },
  { k: 'guide', name: 'AIM GUIDE', text: 'A LONGER AIMING LINE', cost: 10 },
];

// ---------- game state ----------
const G = {
  scene: 'title', t: 0, li: 0, S: null, cam: { x: 0, z: 30, yb: -3, tx: 0 }, viewW: 40, VH: 22,
  aim: { ang: 30, pow: 0.85, drag: false, sx: 0, sy: 0, pull: null }, fx: [], shake: 0, look: false,
  menu: null, sel: 0, mapSel: 0, result: null, endT: 0, hop: 0, lastShotTrail: [], trail: [], banner: null, hint: 0,
  backdrops: {}, grain: null, vign: null, buttons: [], pressed: null,
};
window.__tb = { G, SIM, LEVELS }; G.plain = params.has('plain'); // ?plain: the bridges exactly as the level proof plays them (no cages, rock lobbers or boon picks)

// ---------- sizing ----------
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  G.vign = null; G.backdrops = {}; if (G.S) fitCamera(true);
}
window.addEventListener('resize', resize);

// ---------- level flow ----------
function levelAt(i) { return i >= W0 ? LEVELS.wend[i - W0] : i === DAILY ? G.dailyLevel : i === WEEKLY ? G.weeklyLevel : i === GAUNTLET ? G.gauntletLevel : LEVELS[i]; }
const needsTeam = (i) => ((i >= 6 && !isQuick(i)) || i === WEEKLY) && !params.has('level');
function startLevel(i, team) { G.mapChecked = false;
  if (!team && needsTeam(i)) { openTeam(i); return; }
  G.li = i; let lv = levelAt(i); if (team) lv = Object.assign({}, lv, { heroes: team }); G.lastTeam = team || null; const B = SAVE.boosts || {}; G.boostsOn = Object.assign({}, B); SAVE.boosts = {}; save(); // shop boosts last one bridge
  const cage = !G.plain && lv.cage && !special(i) ? Object.assign({}, lv.cage, { hold: heroPool()[Math.floor(Math.random() * heroPool().length)] }) : null; if (cage) lv = Object.assign({}, lv, { right: Math.max(lv.right, cage.x + 2.5) });
  const opts = { speedK: B.pull ? 1.12 : 1, up: SAVE.up, boons: i === GAUNTLET && G.run ? G.run.boons || [] : [], mast: G.plain ? {} : mastOpts(), cage, hold: heroPool()[Math.floor(Math.random() * heroPool().length)] };
  G.S = SIM.create(lv, opts); G.rec = { lv, opts, log: [], shots: [] }; G.shot = null; G.mastUp = []; G.bountyNotes = []; G.trickPop = null; G.revenge = isRetaken(i); setupFoes(G.S, i); setupAlive(G.S, i);
  G.boonPick = null; G.boonDue = null; if (B.hero) G.S.queue.push('bristle'); G.idleAim = 0; G.forceStep = 0; G.stamp = null; G.newCard = null;
  G.scene = 'play'; G.fx = []; G.trail = []; G.lastShotTrail = []; G.slow = 0; G.zoomK = 1; G.leaves = []; G.taunt = 0; G.shotScore = null; G.ff = false; G.panT = 0;
  G.result = null; G.endT = 0; G.look = false; G.hop = 1; G.aim.drag = false; G.aim.pull = null; G.aim.ang = 30; G.aim.pow = 0.85;
  fitCamera(true); G.cam.x = G.camMax; G.introT = 1.6; // start looking at the fort, then glide back to the sling
  G.banner = { text: lv.name.toUpperCase(), sub: i === WEEKLY ? TWIST[lv.twist] || bridgeLabel(i) : bridgeLabel(i), goal: i === GAUNTLET ? 'HEROES CARRY ON TO THE NEXT FORT' : lv.goal ? '3RD STAR: ' + GOALS[lv.goal.k](lv.goal) : '', t: 0 };
  const nfb = !G.plain && newFoeBanner(lv); if (nfb) G.banner = nfb;
  if (G.revenge) G.banner = { text: 'TOLLMAW\'S REVENGE!', sub: 'THE TROLLS RETOOK ' + lv.name.toUpperCase() + '. WIN IT BACK FOR DOUBLE ACORNS', t: 0 };
  G.hint = lv.tip ? 7 : 0; musicPlay(lv.boss ? 'boss' : 'area' + (lv.music != null ? lv.music : lv.area));
  if (lv.wind) sfx('wind');
}
const bridgeLabel = (i) => i >= W0 ? wendLabel(i) : i === DAILY ? 'DAILY BRIDGE ' + todayKey() : i === WEEKLY ? 'WEEKLY TOLLMAW ' + weekKey().key : i === GAUNTLET ? 'GAUNTLET: FORT ' + (G.run.k + 1) : 'BRIDGE ' + (LEVELS[i].area + 1) + '-' + (i % 3 + 1);
const shortLabel = (i) => i >= W0 ? wendLabel(i).replace('BRIDGE ', 'BRIDGE ').replace('SECRET BRIDGE', 'SECRET').replace('BONUS FORT', 'BONUS') : i === DAILY ? 'DAILY' : i === WEEKLY ? 'WEEKLY' : i === GAUNTLET ? 'FORT ' + (G.run.k + 1) : 'BRIDGE ' + (LEVELS[i].area + 1) + '-' + (i % 3 + 1);
function fitCamera(snap) {
  const lv = G.S ? G.S.level : levelAt(G.li); const span = lv.right - lv.left;
  const VH = clamp(Math.min(H / 52, (span + 2) / (W / H)), 10.5, 15); // close enough to see faces; the camera pans to the fort
  G.VH = VH; G.cam.z = H / VH; G.cam.yb = -VH * 0.14; G.viewW = W / G.cam.z;
  G.camMin = lv.left; G.camMax = Math.max(lv.left, lv.right - G.viewW);
  if (snap) G.cam.x = G.camMin;
}
const W2S = (x, y) => [(x - G.cam.x) * G.cam.z, H - (y - G.cam.yb) * G.cam.z];
const S2W = (sx, sy) => [sx / G.cam.z + G.cam.x, (H - sy) / G.cam.z + G.cam.yb];

function aimPull() { // pull vector (from rest point back to the pouch) from angle + power
  if (G.aim.pull) return G.aim.pull; if (!G.kbAim) return { x: 0, y: 0 }; const a = G.aim.ang * Math.PI / 180, l = G.aim.pow * SIM.SLING.maxPull; return { x: -Math.cos(a) * l, y: -Math.sin(a) * l };
}
function canAim() { return G.scene === 'play' && G.S && G.S.state === 'aim' && G.S.queue.length && G.hop <= 0 && !G.result && G.introT <= 0; }
function fire() {
  if (!canAim()) return; const p = aimPull(); const l = Math.hypot(p.x, p.y); if (l < 0.45) { G.aim.pull = null; return; }
  const v = SIM.launchVel(p); G.idleAim = 0; G.shotScore = G.S.score; shotStart(); recLog({ a: 'L', v, type: G.S.queue[0] }); SIM.launch(G.S, v); G.aim.pull = null; G.hint = Math.min(G.hint, 0.5); G.aim.drag = false; G.lastShotTrail = G.trail; G.trail = []; G.look = false; G.flyT = 0;
}
function usePower() { if (G.S && G.S.state === 'fly' && !G.replay) { const n = G.S.n; if (SIM.ability(G.S)) { if (G.rec) G.rec.log.push({ n, a: 'P' }); return true; } } return false; }
function swapHero(to) { // pick who goes next
  const S = G.S; if (!S || S.state !== 'aim' || S.queue.length < 2 || G.result || G.hop > 0.5) return; const q = S.queue;
  if (to === 'next') q.push(q.shift()); else if (to === 'prev') q.unshift(q.pop()); else if (to > 0 && to < q.length) q.unshift(q.splice(to, 1)[0]); else return;
  G.hop = 1; G.aim.pull = null; G.aim.drag = false; sfx('hop'); sfx('tick');
}

function updatePlay(dt) {
  const S = G.S; if (!S) return;
  if (G.boonDue && G.t > G.boonDue && !G.result) { G.boonDue = null; openBoonPick(G.boonSrc); } if (G.boonPick) return; // the world waits while you choose
  if (G.introT > 0) { G.introT -= dt; }
  if (G.hop > 0) G.hop -= dt * 2.2; G.inPouchT = G.hop > 0 ? 0 : (G.inPouchT || 0) + dt; G.calmT = G.S && G.S.state === 'aim' && !G.aim.drag ? (G.calmT || 0) + dt : 0;
  if (G.taunt > 0) G.taunt -= dt;
  if (!G.result) {
    if (G.autoPower != null && S.state === 'fly' && S.t >= G.autoPower) { G.autoPower = null; usePower(); }
    G.slowAcc = (G.slowAcc || 0) + (G.slow > 0 ? 0.35 : 1); // camera moment: the last foe goes down in slow motion
    if (G.slow > 0) G.slow -= dt;
    // troll rebuilds: dawdle on the sling and a goblin patches the fort back up (from the second area on, three patches at most)
    const rb = (S.level.area >= 1 || special(G.li)) && S.rebuilt < 3 && canAim() && SIM.foesLeft(S) && S.used > 0;
    if (rb) { G.idleAim += dt; if (G.idleAim > 6 && G.idleAim - dt <= 6) { G.warnT = 2.4; sfx('goblin', G.cam.x + G.viewW * 0.8); } if (G.idleAim > 10) { G.idleAim = 0; const n0 = S.n; if (SIM.rebuildOne(S)) { G.forceStep = 1.6; if (G.rec) G.rec.log.push({ n: n0, a: 'R' }); } } }
    if (G.warnT > 0) G.warnT -= dt; if (G.forceStep > 0) G.forceStep -= dt;
    if (!SIM.idle(S) || S.rafts.length || G.forceStep > 0) { while (G.slowAcc >= 1) { G.slowAcc -= 1; SIM.step(S, 1 / 60); if (dt > 1 / 40 && S.state !== 'aim' && G.slow <= 0) SIM.step(S, 1 / 60); if (G.ff && S.state === 'fly' && G.slow <= 0) { SIM.step(S, 1 / 60); SIM.step(S, 1 / 60); } } } else G.slowAcc = 0; // G.ff: tap after the hit to fast-forward (3 steps a frame, same physics). The else drops steps saved up while idle, so a shot never jumps ahead
    if (S.state === 'fly') { G.flyT = (G.flyT || 0) + 1 / 60; if (G.flyT >= 14) S.state = 'settle'; shotTick(); }
    updateRock(dt);
    const left = SIM.foesLeft(S);
    if (!left) { G.endT += dt; if (G.endT > 1.4) { shotEnd(); endLevel(true); } }
    else if (S.state === 'settle') {
      if (!S.queue.length) { G.endT += dt; if (G.endT > 1.2) { shotEnd(); endLevel(false); } }
      else { S.state = 'aim'; G.ff = false; G.hop = 1; sfx('hop'); shotEnd(); lobberTurn(); if (G.shotKills != null && S.kills === G.shotKills && SIM.foesLeft(S)) { G.laughT = G.t; sfx('goblin', G.cam.x + G.viewW * 0.8); } G.shotKills = null; if (G.shotScore != null && S.score - G.shotScore < 600 && S.foes.some((b) => { const u = b.getUserData(); return !u.dead && (u.t === 'troll' || u.t === 'mossback' || u.t === 'tollmaw'); })) { G.taunt = 2.6; sfx('grunt', G.cam.x + G.viewW * 0.8); } G.shotScore = null; }
    }
  }
  handleEvents();
  // trail of the hero in flight
  if (S.flying[0]) { const p = S.flying[0].getPosition(); const l = G.trail[G.trail.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 0.7) G.trail.push([p.x, p.y]); }
  // fire crackle
  if (S.pieces.some((b) => b.getUserData().fire) && Math.random() < 0.3) sfx('fire', G.cam.x + G.viewW * 0.7);
  // the last foe standing: slow motion and a slow push-in when it goes
  if (!G.result && SIM.foesLeft(S) === 1 && S.state === 'fly') { const f = S.foes.find((b) => !b.getUserData().dead); const u = f.getUserData(); if (u.hp < u.max * 0.45 && !(u.t === 'tollmaw' && (u.phase < 3 || u.crowned)) && !G.slowDone) { G.slow = 1.3; G.slowDone = true; G.focus = f.getPosition().clone ? f.getPosition().clone() : { x: f.getPosition().x, y: f.getPosition().y }; } }
  if (S.state === 'aim') G.slowDone = false;
  if (S.level.wind && Math.random() < Math.abs(S.level.wind) * 0.05) G.leaves.push({ x: G.cam.x + (S.level.wind > 0 ? -1 : G.viewW + 1), y: 1 + Math.random() * G.VH * 0.8, vx: SIM.wind(S) * (1.6 + Math.random()), vy: -0.4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 6, t: 0 });
  G.leaves = G.leaves.filter((l) => { l.t += dt; l.x += l.vx * dt; l.y += (l.vy + Math.sin(l.t * 3 + l.r) * 0.6) * dt; l.r += l.vr * dt; return l.t < 14 && l.x > G.cam.x - 3 && l.x < G.cam.x + G.viewW + 3; });
  updateCamera(dt);
}
function updateCamera(dt) {
  const S = G.S; let tx = G.camMin;
  if (G.introT > 0) tx = G.introT > 0.9 ? G.camMax : lerp(G.camMin, G.camMax, ease(G.introT / 0.9));
  else if (G.look || G.panT > 0) tx = G.camMax; // v4.3: the toll gate opened, show the second fort
  else if (S.state === 'fly' && S.flying[0]) tx = S.flying[0].getPosition().x - G.viewW * 0.4;
  else if (S.state === 'fly' || G.result || !S.queue.length) tx = G.camMax;
  G.cam.x = lerp(G.cam.x, clamp(tx, G.camMin, G.camMax), G.introT > 0 ? 1 : Math.min(1, dt * 3.2));
  G.zoomK = lerp(G.zoomK || 1, G.slow > 0 ? 1.28 : 1, Math.min(1, dt * (G.slow > 0 ? 2.5 : 1.5)));
  AU.camX = G.cam.x; AU.viewW = G.viewW;
  G.shake = Math.max(0, G.shake - dt * 2.5); if (G.panT > 0) G.panT -= dt;
}
function endLevel(won) {
  if (G.result) return; const S = G.S; const spare = S.queue.length; const lv = S.level; const i = G.li;
  let stars = 0, bonus = 0; const got = [won, won && spare >= 1, won && goalMet(lv.goal, S)];
  if (won) { bonus = spare * 10000; S.score += bonus; stars = got.filter(Boolean).length; }
  if (won && S.queue.length === 0 && S.used > 1) { G.shot = { tricks: [] }; trick('gasp', 0, 3); }
  if (won && S.used === 1 && S.foeCount >= 3) { G.shot = { tricks: [] }; trick('one', 0, 3); } G.shot = null;
  let earned = S.acorns + (won ? stars * 3 : 0); const notes = [];
  if (!G.plain) { if (won) bountyAdd('wins', 1); if (won && stars === 3 && !special(i)) bountyAdd('stars3', 1); bountyAdd('burn', S.stat.burned); if (won && i === GAUNTLET) bountyAdd('fort', 1); }
  if (won && lv.par && !special(i)) { const ok = S.used <= lv.par; notes.push(ok ? 'PAR ' + lv.par + ': YOU USED ' + S.used + '. GOLD STAMP!' : 'PAR ' + lv.par + ' (YOU USED ' + S.used + ')'); if (ok) { if (!SAVE.par[i]) earned += 5; SAVE.par[i] = true; bountyAdd('par', 1); } }
  if (won && G.revenge) { earned *= 2; SAVE.retaken = null; notes.push('BRIDGE WON BACK! DOUBLE ACORNS'); } else if (won && !G.plain) maybeRetake(i);
  if (won && lv.bonus) { earned *= 2; notes.push('BONUS FORT: DOUBLE ACORNS'); }
  if (won && i === GAUNTLET && G.run && G.run.node === 'elite') { earned += 15; notes.push('ELITE FORT BROKEN: +15 ACORNS'); }
  SAVE.stat.maxCombo = Math.max(SAVE.stat.maxCombo || 0, S.maxCombo);
  // side jobs and the bridge card
  let jobs = null;
  if (!special(i) && lv.jobs) { const was = SAVE.jobs[i] || 0; let m = was; jobs = lv.jobs.map((j, k) => { const ok = jobMet(j, S, won); if (ok) m |= 1 << k; return { text: JOB_TEXT[j.k](j), ok: ok, had: !!(was & (1 << k)) }; }); SAVE.jobs[i] = m; if (m === 7 && was !== 7) { G.newCard = i; notes.push('NEW CARD FOR YOUR BOOK!'); } }
  if (won && !special(i)) { SAVE.stars[i] = Math.max(SAVE.stars[i] || 0, stars); SAVE.best[i] = Math.max(SAVE.best[i] || 0, S.score); }
  if (i === DAILY) { const k = todayKey(); SAVE.daily[k] = Math.max(SAVE.daily[k] || 0, won ? S.score : 0); }
  if (i === WEEKLY) { const k = weekKey().key; const first = won && !SAVE.weekly[k]; SAVE.weekly[k] = Math.max(SAVE.weekly[k] || 0, won ? S.score : 0); if (first) { earned += 30; SAVE.stat.weeklyWins = (SAVE.stat.weeklyWins || 0) + 1; notes.push('WEEKLY PRIZE: +30 ACORNS'); } }
  let menu;
  if (i === GAUNTLET) { const R = G.run; R.score += won ? S.score : 0;
    if (won) { R.k++; const fresh = 2 + (R.k % 3 === 0 ? 1 : 0); R.heroes = S.queue.slice(); for (let n = 0; n < fresh; n++) R.heroes.push(heroPool()[Math.floor(Math.random() * heroPool().length)]); notes.push(fresh > 2 ? 'THREE FRESH HEROES JOIN YOU!' : 'TWO FRESH HEROES JOIN YOU'); menu = [G.plain ? 'NEXT FORT' : 'CHOOSE YOUR ROAD', 'END RUN']; }
    else { notes.push('RUN OVER: ' + R.k + ' FORT' + (R.k === 1 ? '' : 'S') + ', ' + R.score.toLocaleString('en-GB')); menu = ['NEW RUN', 'RIVER MAP']; }
    if (R.k > (SAVE.gauntlet.n || 0) || (R.k === SAVE.gauntlet.n && R.score > (SAVE.gauntlet.score || 0))) { SAVE.gauntlet = { n: R.k, score: R.score }; if (!won || R.k > 0) notes.push('BEST GAUNTLET RUN!'); } }
  (G.mastUp || []).forEach((m) => notes.push(m)); (G.bountyNotes || []).forEach((m) => notes.push(m)); G.mastUp = []; G.bountyNotes = []; if (notes.length > 4) notes.splice(4);
  SAVE.acorns = (SAVE.acorns || 0) + earned;
  save(); sfx(won ? 'win' : 'lose');
  G.result = { won, stars, got, bonus, t: 0, score: S.score, shown: 0, acorns: earned, goal: lv.goal ? GOALS[lv.goal.k](lv.goal) : '', jobs, notes, gauntlet: i === GAUNTLET };
  G.menu = menu || (won ? (i >= W0 ? (wendNext(i) ? ['NEXT BRIDGE', 'TRY AGAIN', i >= Q0 ? 'TRICK BRIDGES' : 'WEND MAP'] : [i >= Q0 ? 'TRICK BRIDGES' : 'WEND MAP', 'TRY AGAIN']) : !special(i) && i < LEVELS.length - 1 && unlocked(i + 1) ? ['NEXT BRIDGE', 'TRY AGAIN', 'RIVER MAP'] : ['RIVER MAP', 'TRY AGAIN']) : ['TRY AGAIN', i >= Q0 ? 'TRICK BRIDGES' : i >= W0 ? 'WEND MAP' : 'RIVER MAP']);
  if (!G.plain && bestShot()) G.menu.splice(Math.min(1, G.menu.length), 0, 'WATCH BEST SHOT'); G.resultMenu = G.menu.slice();
  G.sel = 0;
}

// ---------- effects ----------
const CHIP_COL = { key: ['#a9a6b0', '#e8b84a'], wood: ['#b8763d', '#8a5530'], stone: ['#a9a6b0', '#77738a'], reed: ['#b8b45a', '#8f8a3a'], keg: ['#a0452e', '#5a5a66'], foe: ['#f5c542'], ice: ['#d8f0fa', '#9fcfe6'], moss: ['#8f9a6a', '#6b7f3a'], hay: ['#e3c25a', '#b8923a'], rope: ['#b89a6a', '#8a6a42'], sign: ['#c8955a', '#8a5530'], chest: ['#a0612e', '#e0a83a'], cage: ['#b8763d', '#8a5530'] };
const CHIP_SPR = { key: 'stone', chest: 'wood', cage: 'wood', wood: 'wood', reed: 'wood', keg: 'wood', rope: 'wood', sign: 'wood', stone: 'stone', moss: 'stone', ice: 'ice', hay: 'hay' };
function addFx(f) { if (G.fx.length < 400) G.fx.push(Object.assign({ t: 0, vx: 0, vy: 0, rot: 0, vr: 0 }, f)); }
function goldStars(x, y, n, spread) { for (let i = 0; i < n; i++) addFx({ k: 'star', x, y, vx: (Math.random() - 0.5) * spread, vy: 2 + Math.random() * spread, life: 0.6 + Math.random() * 0.3, s: 0.16 + Math.random() * 0.1, vr: (Math.random() - 0.5) * 10 }); }
function popText(x, y, text, big) { addFx({ k: 'text', x, y, vy: 1.2, life: 1.1, text, big }); }
function handleEvents() {
  const S = G.S; const evs = S.events.splice(0); evs.forEach(stirFoes);
  evs.forEach((e) => {
    if (e.e === 'hit') {
      if (e.foe) sfx(e.foe === 'troll' || e.foe === 'tollmaw' || e.foe === 'mossback' ? 'grunt' : 'ouch', e.x); else sfx(e.m === 'stone' ? 'stone' : e.m === 'reed' ? 'reed' : 'wood', e.x, e.k);
      if (e.k > 3) goldStars(e.x, e.y, Math.min(3, 1 + Math.floor(e.k / 6)), 3);
    } else if (e.e === 'break') {
      if (e.how === 'sink') return; if (!G.replay) { shotBreak(e); if (e.m === 'keg') bountyAdd('kegs', 1); }
      if (G.S.level.area === 6 && (e.m === 'wood' || e.m === 'stone')) addFx({ k: 'flour', x: e.x, y: e.y, vy: 0.5, life: 1.1, s: 1.4 + Math.random() * 0.6 }); // Cogwheel Mill: every break shakes out a puff of flour
      if (e.m === 'cage') { for (let i = 0; i < 6; i++) addFx({ k: 'smoke', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 2, vy: 1, life: 0.8, s: 0.4, col: '#efe4f0' }); }
      sfx(e.m === 'stone' || e.m === 'moss' ? 'crumble' : e.m === 'reed' || e.m === 'hay' ? 'reed' : e.m === 'ice' ? 'ice' : e.m === 'rope' ? 'rope' : 'crack', e.x, 8);
      const cols = CHIP_COL[e.m]; const n = Math.min(12, 4 + Math.round((e.hw * e.hh) * 10));
      for (let i = 0; i < n; i++) addFx({ k: 'chip', im: 'fx_chip_' + (CHIP_SPR[e.m] || 'wood') + '_' + (i % 3), x: e.x + (Math.random() - 0.5) * e.hw * 2, y: e.y + (Math.random() - 0.5) * e.hh * 2, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 5, life: 1.2, s: 0.08 + Math.random() * 0.14, col: cols[i % cols.length], vr: (Math.random() - 0.5) * 12, g: true });
      if (e.m === 'stone') for (let i = 0; i < 3; i++) addFx({ k: 'smoke', x: e.x, y: e.y, vx: (Math.random() - 0.5), vy: 0.6, life: 0.9, s: 0.4 + Math.random() * 0.3, col: '#c9c2d6' });
      popText(e.x, e.y + 0.3, '+' + SIM.MAT[e.m].score, false);
    } else if (e.e === 'foe') {
      G.react = { k: 'cheer', t: G.t, until: G.t + 1.3 };
      if (!G.replay) { shotFoeKO(e); bountyAdd(e.t === 'goblin' ? 'goblin' : e.t === 'troll' || e.t === 'tollmaw' ? 'troll' : 'none', 1); if (G.shot) bountyAdd('by', 1, G.shot.type); if (e.how === 'washed') bountyAdd('washed', 1);
        if (e.sat && !G.plain && !G.noBoons) { G.boonDue = G.t + 0.7; G.boonSrc = 'satchel'; popText(e.x, e.y + e.r + 1.0, 'SATCHEL!', true); sfx('coin', e.x); }
        if (e.lob) popText(e.x, e.y + e.r + 1.0, 'NO MORE ROCKS!', true); }
      S.foes.forEach((o) => { const ou = o.getUserData(); if (ou.dead) return; const q = o.getPosition(); if (Math.hypot(q.x - e.x, q.y - e.y) < 4.5) ou.gaspT = G.t; });
      sfx(e.t === 'imp' ? 'imp' : e.t === 'goblin' ? 'goblin' : 'troll', e.x); sfx('poof', e.x); if (SIM.foesLeft(G.S) === 0) G.lastKO = { x: e.x, y: e.y, t: 0 };
      if (Math.random() < 0.5 || SIM.foesLeft(G.S) === 0) { G.birdsT = 0.01; sfx('birds'); } // the birds in the trees take off
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; addFx({ k: 'smoke', x: e.x + Math.cos(a) * e.r * 0.5, y: e.y + Math.sin(a) * e.r * 0.5, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 + 0.5, life: 0.8, s: e.r * 0.6 + Math.random() * 0.2, col: '#b9a9c9' }); }
      goldStars(e.x, e.y, 5, 4); popText(e.x, e.y + e.r + 0.4, '+' + SIM.FOE[e.t].score, true);
      addFx({ k: 'pop', x: e.x, y: e.y, life: 0.35, s: e.r, t2: e.t });
      if (SPR['foe_' + e.t + '_tumble'] && e.how !== 'washed') addFx({ k: 'tumble', x: e.x, y: e.y, vx: 1.6 + Math.random() * 2.2, vy: 5.5 + Math.random() * 2, vr: -(6 + Math.random() * 5), life: 2.4, s: e.r, t2: e.t });
      else if (SPR['foe_' + e.t + '_ko']) addFx({ k: 'ko', x: e.x, y: e.y, life: 0.75, s: e.r, t2: e.t });
    } else if (v4Events(e) || trickEvents(e)) {
    } else if (e.e === 'blast') {
      if (!G.react || G.react.k !== 'cheer' || G.t > G.react.until) G.react = { k: 'cover', t: G.t, until: G.t + 0.9 };
      if (e.why === 'flare') { sfx('flare', e.x); sfx('fire', e.x); addFx({ k: 'glow', x: e.x, y: e.y, life: 0.7, s: 3.4 }); for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2; addFx({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 + 1, life: 0.6, s: 0.12 }); } }
      else if (e.why === 'quake') { sfx('crumble', e.x); sfx('stone', e.x, 9); G.shake = Math.min(1, G.shake + 0.6); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI; addFx({ k: 'smoke', x: e.x + Math.cos(a) * 1.2, y: e.y - 0.3, vx: Math.cos(a) * 3, vy: Math.sin(a) * 1.2, life: 0.9, s: 0.55, col: '#c9c2d6' }); } }
      else if (e.why === 'dig') { sfx('crumble', e.x); sfx('stone', e.x, 6); G.shake = Math.min(1, G.shake + 0.5); for (let i = 0; i < 9; i++) { const a = 0.35 + i / 8 * (Math.PI - 0.7); addFx({ k: 'smoke', x: e.x + Math.cos(a) * 0.6, y: e.y + 0.2, vx: Math.cos(a) * 3, vy: Math.sin(a) * 4, life: 1, s: 0.55, col: '#8a7a5a' }); } for (let i = 0; i < 7; i++) addFx({ k: 'chip', im: 'fx_chip_stone_' + (i % 3), x: e.x, y: e.y + 0.3, vx: (Math.random() - 0.5) * 5, vy: 5 + Math.random() * 4, life: 1.1, s: 0.18, g: true, rot: Math.random() * 6 }); addFx({ k: 'popup', x: e.x, y: e.y, life: 0.9, s: 0.5 }); }
      else if (e.why === 'seed') { sfx('seed', e.x); sfx('boom', e.x); G.shake = Math.min(1, G.shake + 0.35); addFx({ k: 'burst', x: e.x, y: e.y, life: 0.35, s: e.rad * 0.7 }); for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2; addFx({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5 + 1, life: 1, s: 0.45 + Math.random() * 0.4, col: '#8a7a5a' }); } }
      else if (e.why === 'keg') {
        sfx('boom', e.x); G.shake = Math.min(1, G.shake + 0.7);
        addFx({ k: 'burst', x: e.x, y: e.y, life: 0.45, s: e.rad });
        for (let i = 0; i < 9; i++) { const a = Math.random() * Math.PI * 2; addFx({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 + 1, life: 1.3, s: 0.6 + Math.random() * 0.6, col: '#6e5a73' }); }
        goldStars(e.x, e.y, 4, 6);
      } else { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; addFx({ k: 'smoke', x: e.x + Math.cos(a), y: e.y + Math.sin(a), vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 0.7, s: 0.6, col: '#fff7ee' }); } }
    } else if (e.e === 'launch') { sfx('twang'); sfx('whoosh'); sfx('yell_' + e.type); G.trailType = e.type; G.launchT = G.t; G.shotKills = S.kills;
      const fb = S.flying[0], lv2 = fb ? fb.getLinearVelocity() : { x: 1, y: 0.4 }, ll = Math.hypot(lv2.x, lv2.y) || 1; G.recoil = { t: G.t, dx: lv2.x / ll, dy: lv2.y / ll };
      for (let i = 0; i < 2; i++) addFx({ k: 'leaf', x: (Math.random() - 0.5) * 1.8, y: 3.0 + Math.random() * 0.4, vx: (Math.random() - 0.3) * 1.2, vy: 0.6, life: 2.2, s: 0.2, vr: (Math.random() - 0.5) * 4, v: Math.floor(Math.random() * 6) }); }
    else if (e.e === 'burrow') { sfx('crumble', e.x); for (let n = 0; n < 5; n++) addFx({ k: 'smoke', x: e.x + (Math.random() - 0.5) * 0.8, y: e.y + 0.2, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), life: 0.8, s: 0.4, col: '#8a7a5a' }); addFx({ k: 'mound', x: e.x, y: e.y, x0: e.x, x2: e.x2, life: e.dt, s: 0.5 }); }
    else if (e.e === 'tongue') { addFx({ k: 'tongue', x: e.x, y: e.y, tx: e.tx, ty: e.ty, life: 0.32, s: 0.3 }); if (e.foe) sfx('ouch', e.tx); goldStars(e.tx, e.ty, 2, 2); }
    else if (e.e === 'splash') { if (e.hero) G.react = { k: 'cover', t: G.t, until: G.t + 1.1 }; sfx('splash', e.x); for (let i = 0; i < 6; i++) addFx({ k: 'drop', v: i % 3, x: e.x + (Math.random() - 0.5) * e.s, y: e.y, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 3, life: 0.8, s: 0.12 + Math.random() * 0.1, g: true, wet: true }); addFx({ k: 'ring', x: e.x, y: e.y, life: 1.2, s: Math.max(0.6, e.s * 1.6) }); }
    else if (e.e === 'freed') { sfx('chime'); sfx('yell_' + e.hold); goldStars(e.x, e.y, 6, 4); popText(e.x, e.y + 1.2, SIM.HERO[e.hold].name + ' IS FREE!', true); addFx({ k: 'freed', x: e.x, y: e.y, vx: -5.5, vy: 7, life: 1.6, t2: e.hold, s: SIM.HERO[e.hold].r }); if (!G.replay) bountyAdd('freed', 1); G.react = { k: 'cheer', t: G.t, until: G.t + 1.5 }; }
    else if (e.e === 'fuse') onFuse(e.id);
    else if (e.e === 'chest' && G.replay) { sfx('coin', e.x); addFx({ k: 'chest', x: e.x, y: e.y, life: 1.6, s: 0.9 }); }
    else if (e.e === 'chest') { if (!G.noBoons && !G.plain) { G.boonDue = G.t + 0.7; G.boonSrc = 'chest'; } bountyAdd('chest', 1); sfx('coin', e.x); sfx('crown', e.x); addFx({ k: 'chest', x: e.x, y: e.y, life: 1.6, s: 0.9 }); for (let n = 0; n < 6; n++) addFx({ k: 'acorn', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 2.5, life: 1.1, s: 0.26, g: true }); goldStars(e.x, e.y, 4, 4);
      const i = G.li; if (!special(i) && !SAVE.chests[i]) { SAVE.chests[i] = true; S.acorns += 8; const h = chestHat(i); if (h && !SAVE.hats.includes(h.k)) { SAVE.hats.push(h.k); G.banner = { text: 'NEW HAT: ' + h.name + '!', sub: 'WEAR IT IN THE COTTAGE ON THE RIVER MAP', t: 0, hat: h.k }; } else popText(e.x, e.y + 0.8, 'TOLL CHEST! +8', true); save(); } else { S.acorns += 2; popText(e.x, e.y + 0.8, 'TOLL CHEST! +2', true); } }
    else if (e.e === 'combo') { if (e.n === 4) bountyAdd('combo', 1); popText(e.x, e.y + 1.3, 'x' + e.n + ' COMBO +' + e.bonus.toLocaleString('en-GB'), true); sfx('star'); if (e.n >= 5 && !(G.stamp && G.stamp.t < 1.6)) { G.stamp = { t: 0 }; sfx('crown'); G.shake = Math.min(1, G.shake + 0.5); } }
    else if (e.e === 'rebuild') { G.hammerT = G.t; sfx('wood', e.x, 6); sfx('goblin', e.x); addFx({ k: 'hammer', x: e.x, y: e.y + 0.6, life: 0.9, s: 0.6 }); popText(e.x, e.y + 1.0, 'PATCHED!', true); for (let n = 0; n < 4; n++) addFx({ k: 'smoke', x: e.x + (Math.random() - 0.5), y: e.y, vx: (Math.random() - 0.5), vy: 0.8, life: 0.7, s: 0.35, col: '#efe4f0' }); }
    else if (e.e === 'acorn') { sfx('coin', e.x); addFx({ k: 'acorn', x: e.x, y: e.y, vx: 0, vy: 2.5, life: 0.9, s: 0.32 }); }
    else if (e.e === 'hay') { sfx('hay', e.x); addFx({ k: 'glow', x: e.x, y: e.y, life: 0.8, s: 2.6 }); }
    else if (e.e === 'clang') { sfx('crown', e.x); goldStars(e.x, e.y + 1.4, 2, 2); }
    else if (e.e === 'crown') { sfx('crown', e.x); sfx('troll', e.x); goldStars(e.x, e.y, 6, 4); popText(e.x, e.y + 0.6, 'CROWN OFF!', true); G.shake = Math.min(1, G.shake + 0.4); }
    else if (e.e === 'phase') { G.roarT = G.t; sfx('troll', e.x); sfx('crumble', e.x); G.shake = 1; const PT = G.S.level.phaseText; G.banner = PT ? { text: PT[e.phase - 2][0], sub: PT[e.phase - 2][1], t: 0 } : { text: e.phase === 2 ? 'OLD TOLLMAW GETS BACK UP!' : 'NOW HE WEARS THE IRON CROWN!', sub: e.phase === 2 ? 'HIS LADS REBUILD THE GATEHOUSE. MORE HEROES JOIN YOU' : 'KNOCK THE CROWN OFF, THEN KNOCK HIM DOWN', t: 0 }; }
    else if (e.e === 'power') {
      sfx({ bristle: 'split', cobble: 'drop', puff: 'puff', wick: 'flare', thistle: 'owl', burrow: 'drop', lily: 'stretch', shellby: 'whoosh' }[e.type], e.x); goldStars(e.x, e.y, 3, 3); if (e.type === 'thistle') sfx('seed', e.x);
      if (e.type === 'shellby') sfx('land', e.x);
      if (e.type === 'wick') addFx({ k: 'glow', x: e.x, y: e.y, life: 0.6, s: 3.2 });
    } else if (e.e === 'gone' && e.wet && HPOSE(e.type, 'shake')) { addFx({ k: 'shaker', x: e.x, y: SIM.WATER + 0.1, life: 1.7, t2: e.type, r: e.r || SIM.HERO[e.type].r }); // v4.8: out of the river, shaking dry like a dog
    } else if (e.e === 'gone' && e.still && SPR['hero_' + e.type + '_walk_0']) { addFx({ k: 'walker', x: e.x, y: e.y, life: 2.8, t2: e.type, r: e.r || SIM.HERO[e.type].r });
    } else if (e.e === 'gone') { for (let i = 0; i < 3; i++) addFx({ k: 'smoke', x: e.x, y: e.y + 0.3, vx: (Math.random() - 0.5), vy: 0.8, life: 0.6, s: 0.3, col: '#efe4f0' }); }
  });
}
function updateFx(dt) {
  G.fx = G.fx.filter((f) => {
    f.t += dt; if (f.t > f.life) return false;
    f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    if (f.k === 'star') { f.vy -= 9 * dt; f.vx *= 0.98; }
    if (f.g) { f.vy -= 14 * dt; if (f.y < 0.05 && f.vy < 0) { f.vy *= -0.3; f.vx *= 0.6; f.y = 0.05; } }
    if (f.k === 'tumble') { f.vy -= 14 * dt; if (f.y < SIM.WATER && !f.sp) { f.sp = 1; f.life = f.t + 0.05; if (G.S.level.riverFrom != null && f.x > G.S.level.riverFrom) { sfx('splash', f.x); addFx({ k: 'ring', x: f.x, y: SIM.WATER, life: 1.2, s: f.s * 1.8 }); for (let i = 0; i < 5; i++) addFx({ k: 'drop', v: i % 3, x: f.x + (Math.random() - 0.5) * f.s, y: SIM.WATER, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 3, life: 0.8, s: 0.12 + Math.random() * 0.1, g: true, wet: true }); } } }
    if (f.k === 'leaf') { f.vy = Math.max(-1.1, f.vy - 2.5 * dt); f.vx = Math.sin(f.t * 3 + f.v) * 0.9; }
    if (f.k === 'walker' && f.t > 0.9) { f.x -= 1.7 * dt; }
    if (f.k === 'mound') f.x = f.x0 + (f.x2 - f.x0) * Math.min(1, f.t / f.life);
    if (f.k === 'bonk' || f.k === 'freed') f.vy -= 14 * dt;
    if (f.k === 'smoke') { f.vx *= 0.94; f.vy = f.vy * 0.94 + 0.4 * dt; }
    return true;
  });
}

// ---------- input ----------
const KEYS = {}; const PAD = { prev: {}, ax: 0, ay: 0 };
const ACT = { up: ['ArrowUp', 'KeyW', 'GamepadDPadUp'], down: ['ArrowDown', 'KeyS', 'GamepadDPadDown'], left: ['ArrowLeft', 'KeyA', 'GamepadDPadLeft'], right: ['ArrowRight', 'KeyD', 'GamepadDPadRight'] };
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { /* not Edge */ }
function keyName(e) { return e.code && e.code !== 'Unidentified' ? e.code : e.key; }
function anyKey(list) { return list.some((k) => KEYS[k]); }
window.addEventListener('keydown', (e) => {
  audioInit(); const k = keyName(e); const key = e.key;
  if (/^Gamepad/.test(key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) e.preventDefault();
  if (KEYS[k] || KEYS[key]) return; KEYS[k] = KEYS[key] = true;
  if (key === 'GamepadA' || k === 'Space' || k === 'Enter') press('a');
  else if (key === 'GamepadB' || k === 'Escape' || k === 'Backspace') press('b');
  else if (key === 'GamepadMenu' || k === 'KeyP') press('start');
  else if (key === 'GamepadX' || k === 'KeyR') press('x');
  else if (key === 'GamepadY' || k === 'KeyZ' || k === 'Tab') press('y');
  else if (k === 'KeyM') { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }
  else if (key === 'GamepadLeftShoulder' || k === 'KeyQ') press('lb');
  else if (key === 'GamepadRightShoulder' || k === 'KeyE') press('rb');
  else if (key === 'GamepadRightTrigger' || k === 'KeyT') press('rt');
  else if (ACT.up.includes(k) || ACT.up.includes(key)) press('up');
  else if (ACT.down.includes(k) || ACT.down.includes(key)) press('down');
  else if (ACT.left.includes(k) || ACT.left.includes(key)) press('left');
  else if (ACT.right.includes(k) || ACT.right.includes(key)) press('right');
});
window.addEventListener('keyup', (e) => { KEYS[keyName(e)] = false; KEYS[e.key] = false; });
// B on Xbox would leave the page: keep a spare history entry there
if (IS_XBOX) { history.pushState({ tb: 1 }, ''); window.addEventListener('popstate', () => { history.pushState({ tb: 1 }, ''); press('b'); }); document.body.classList.add('xbox'); }

function pollPad(dt) {
  const pads = navigator.getGamepads ? (globalThis.TrocaderoPad?.read() ?? navigator.getGamepads()) : []; let p = null; for (const q of pads) if (q && q.connected) { p = q; break; }
  if (!p) { PAD.ax = PAD.ay = 0; return; }
  const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const map = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, rt: 7, start: 9, back: 8, up: 12, down: 13, left: 14, right: 15 };
  for (const n in map) { const v = b(map[n]); if (v && !PAD.prev[n]) { audioInit(); press(n === 'back' ? 'y' : n); } PAD.prev[n] = v; }
  const ax = Math.abs(p.axes[0]) > 0.25 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.25 ? p.axes[1] : 0; PAD.ax = ax; PAD.ay = ay;
  // stick as menu arrows
  const dir = Math.abs(ax) > 0.6 ? (ax > 0 ? 'right' : 'left') : Math.abs(ay) > 0.6 ? (ay > 0 ? 'down' : 'up') : null;
  if (dir !== PAD.stickDir) { if (dir && G.scene !== 'play') press(dir); if (dir && G.scene === 'play' && (G.result || G.paused)) press(dir); PAD.stickDir = dir; }
}
function aimHeld(dt) { // keyboard / pad / stick fine aiming
  if (!canAim() || G.aim.drag) return; let da = 0, dp = 0;
  if (anyKey(ACT.up)) da += 1; if (anyKey(ACT.down)) da -= 1; if (anyKey(ACT.left)) dp += 1; if (anyKey(ACT.right)) dp -= 1;
  da -= PAD.ay * 1.0; dp -= PAD.ax * 1.0;
  if (da || dp) { G.aim.pull = null; G.kbAim = true; G.aim.ang = clamp(G.aim.ang + da * 40 * dt, -10, 85); G.aim.pow = clamp(G.aim.pow + dp * 0.6 * dt, 0.25, 1); G.aimMoved = (G.aimMoved || 0) + dt; if (G.aimMoved > 0.12) { G.aimMoved = 0; sfx('stretch'); } }
}
function press(btn) {
  G.lastInput = G.t; // Bristle naps on the map after 12 s with no input (mapui.js)
  if (G.scene === 'title') { if (!G.menu) { titleMenu(); sfx('tick'); if (!MUS.cur) musicPlay('title'); if (!SAVE.seenIntro) { SAVE.seenIntro = true; save(); G.scene = 'intro'; G.introI = 0; G.introT2 = 0; G.menu = null; } return; } return menuPress(btn); }
  if (G.scene === 'intro') { if (btn === 'a' || btn === 'right') { G.introI++; G.introT2 = 0; sfx('tick'); } else if (btn === 'b' || btn === 'start') G.introI = 99; if (G.introI >= INTRO.length) { G.scene = 'title'; titleMenu(); } return; }
  if (G.scene === 'map') return mapPress(btn);
  if (G.scene === 'wend') return wendPress(btn);
  if (G.scene === 'quick') return quickPress(btn);
  if (G.scene === 'team') return teamPress(btn);
  if (G.scene === 'cottage') return cottagePress(btn);
  if (G.scene === 'book') return bookPress(btn);
  if (G.scene === 'fork') return forkPress(btn);
  if (G.scene === 'replay') { if (btn === 'a' || btn === 'b' || btn === 'start') endReplay(); return; }
  if (G.scene === 'board' || G.scene === 'mastery') { if (btn === 'b' || btn === 'start' || btn === 'a') { G.scene = 'cottage'; G.menu = cottageMenu(); sfx('back'); } return; }
  if (G.scene === 'play') {
    if (G.result || G.paused) return menuPress(btn);
    if (G.boonPick) { if (btn === 'left') { G.boonPick.sel = (G.boonPick.sel + 2) % 3; sfx('tick'); } else if (btn === 'right') { G.boonPick.sel = (G.boonPick.sel + 1) % 3; sfx('tick'); } else if (btn === 'a') pickBoon(G.boonPick.sel); else if (btn === 'x') rerollBoons(); return; }
    if (btn === 'a') { if (G.S.state === 'fly') { if (!usePower() && (G.S.flying[0] ? G.S.flying[0].getUserData().hitT : true)) G.ff = true; } else if (!G.kbAim && !G.aim.drag) { G.kbAim = true; sfx('stretch'); } else fire(); }
    else if (btn === 'b' || btn === 'start') { G.paused = true; G.menu = ['CARRY ON', 'START AGAIN', G.li >= Q0 ? 'TRICK BRIDGES' : G.li >= W0 ? 'WEND MAP' : 'RIVER MAP', soundLabel(), musicLabel(), ...(ARCADE ? ['BACK TO ARCADE'] : [])]; G.sel = 0; sfx('tick'); }
    else if (btn === 'x') { startLevel(G.li, G.lastTeam || null); sfx('chime'); }
    else if (btn === 'y') { G.look = !G.look; sfx('tick'); }
    else if (btn === 'lb') swapHero('prev');
    else if (btn === 'rb') swapHero('next');
  }
}
// Played from the Trocadero Arcade website (phil526.github.io): the title and pause menus then offer
// BACK TO ARCADE, which opens the arcade's home page. Hidden on the Claude link and elsewhere (?arcade shows it anywhere).
const ARCADE = /^(phil526\.github\.io|(www\.)?trocaderoarcade\.com)$/.test(location.hostname) || new URLSearchParams(location.search).has('arcade');
const goToArcade = () => { setTimeout(() => { location.href = (/trocaderoarcade\.com$/.test(location.hostname) ? location.origin + '/' : 'https://www.trocaderoarcade.com/'); }, 200); };
const soundLabel = () => 'SOUND: ' + (SAVE.sound ? 'ON' : 'OFF');
const musicLabel = () => 'MUSIC: ' + (SAVE.music ? 'ON' : 'OFF');
function menuPress(btn) {
  if (!G.menu) return;
  if (btn === 'up' || btn === 'left') { G.sel = (G.sel + G.menu.length - 1) % G.menu.length; sfx('tick'); }
  else if (btn === 'down' || btn === 'right') { G.sel = (G.sel + 1) % G.menu.length; sfx('tick'); }
  else if (btn === 'a') menuPick(G.menu[G.sel]);
  else if (btn === 'b' || btn === 'start') { if (G.paused) { G.paused = false; G.menu = null; sfx('back'); } else if (G.scene === 'play' && G.result) menuPick('RIVER MAP'); }
}
function menuPick(item) {
  if (item.startsWith('SOUND')) { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); G.menu[G.sel] = soundLabel(); sfx('tick'); return; }
  if (item.startsWith('MUSIC')) { SAVE.music = !SAVE.music; setMusicOn(SAVE.music); save(); G.menu[G.sel] = musicLabel(); sfx('tick'); return; }
  sfx('chime');
  if (item === 'PLAY') { G.scene = 'map'; G.mapSel = Math.min(LEVELS.length - 1, firstOpen()); G.menu = null; musicPlay('map'); }
  else if (item === 'THE STORY') { G.scene = 'intro'; G.introI = 0; G.introT2 = 0; G.menu = null; }
  else if (item === 'CARRY ON') { G.paused = false; G.menu = null; }
  else if (item === 'BACK TO ARCADE') goToArcade();
  else if (item === 'START AGAIN' || item === 'TRY AGAIN') { G.paused = false; G.menu = null; startLevel(G.li, G.lastTeam || null); }
  else if (item === 'RIVER MAP' || item === 'WEND MAP' || item === 'TRICK BRIDGES') { G.paused = false; G.menu = null; toMap(); }
  else if (item === 'LEAVE THE SHOP') { G.shop = false; G.menu = null; }
  else if (G.shop && !G.shopTab && item !== 'HERO UPGRADES') { const it = SHOP.find((x) => item.startsWith(x.name)); if (it) { if ((SAVE.boosts || {})[it.k]) { sfx('back'); return; } if ((SAVE.acorns || 0) < it.cost) { sfx('back'); G.shopMsg = 'NOT ENOUGH ACORNS YET'; return; } SAVE.acorns -= it.cost; SAVE.boosts = SAVE.boosts || {}; SAVE.boosts[it.k] = true; save(); sfx('coin'); G.shopMsg = it.name + ' READY FOR YOUR NEXT BRIDGE'; G.menu = shopMenu(); } }
  else if (item === 'NEXT BRIDGE') { G.menu = null; startLevel(G.li >= W0 ? wendNext(G.li) : G.li + 1); }
  else if (item === 'NEXT FORT') { G.menu = null; G.run.node = 'fort'; G.gauntletLevel = makeGauntletLevel(); startLevel(GAUNTLET, G.run.heroes.slice()); }
  else if (item === 'CHOOSE YOUR ROAD') { G.menu = null; openFork([]); }
  else if (item === 'WATCH BEST SHOT') { startReplay(); }
  else if (G.scene === 'fork') forkPick(item);
  else if (item === 'NEW RUN') { G.menu = null; startGauntlet(); }
  else if (item === 'END RUN') { G.paused = false; G.menu = null; toMap(); }
  else if (item === 'HERO UPGRADES') { G.shopTab = 'up'; G.menu = upMenu(); G.sel = 0; G.shopMsg = ''; }
  else if (item === 'BACK TO THE CART') { G.shopTab = null; G.menu = shopMenu(); G.sel = 0; G.shopMsg = ''; }
  else if (G.shop && G.shopTab === 'up') { const h = Object.keys(SIM.UPGRADES)[G.sel]; if (h) buyUpgrade(h); }
  else if (G.scene === 'cottage') cottagePick(item);
}
function firstOpen() { for (let i = 0; i < LEVELS.length; i++) if (!(SAVE.stars[i] > 0)) return i; return LEVELS.length - 1; }
function shopMenu() { return SHOP.map((it) => it.name + ((SAVE.boosts || {})[it.k] ? '  (READY)' : '  ' + it.cost + ' ACORNS')).concat(['HERO UPGRADES', 'LEAVE THE SHOP']); }
function upMenu() { return Object.keys(SIM.UPGRADES).map((h) => { const l = SAVE.up[h] || 0; return SIM.HERO[h].name + (l >= 3 ? '  GOLD (DONE)' : '  ' + SIM.UP_COST[l] + ' ACORNS'); }).concat(['BACK TO THE CART']); }
function buyUpgrade(h) { const l = SAVE.up[h] || 0; if (l >= 3) { sfx('back'); return; } if (h === 'thistle' && !((SAVE.stars[5] || 0) > 0)) { sfx('back'); G.shopMsg = 'THISTLE JOINS AFTER GRUMBOLD\'S TOLL'; return; } const c = SIM.UP_COST[l]; if ((SAVE.acorns || 0) < c) { sfx('back'); G.shopMsg = 'NOT ENOUGH ACORNS YET'; return; } SAVE.acorns -= c; SAVE.up[h] = l + 1; save(); sfx('coin'); sfx('star'); G.shopMsg = SIM.HERO[h].name + ': ' + SIM.UPGRADES[h][l]; G.menu = upMenu(); }
function toMap() { if (G.li >= Q0 && G.scene !== 'title') { toQuick(G.li); return; } if (G.li >= W0 && G.scene !== 'title') { toWend(G.li); return; } G.scene = 'map'; if (!special(G.li)) G.mapSel = G.li; G.S = null; G.walk = null; G.result = null; musicPlay('map'); }
function startGauntlet() { const pool = heroPool(); G.run = { k: 0, score: 0, seed: (Date.now() % 100000) + 7, heroes: [], boons: [], node: 'fort' }; for (let n = 0; n < 5; n++) G.run.heroes.push(pool[n % pool.length]); G.gauntletLevel = makeGauntletLevel(); startLevel(GAUNTLET, G.run.heroes.slice()); }
function mapPress(btn) {
  if (G.shop) { if (btn === 'b' || btn === 'x') { if (G.shopTab) { G.shopTab = null; G.menu = shopMenu(); G.sel = 0; } else { G.shop = false; G.menu = null; } sfx('back'); return; } return menuPress(btn); }
  if (mgTourPress(btn)) return; // v4.9: the first-visit tour takes the keys while it runs
  if (G.walk) return; // the heroes are still walking to the next bridge
  if (btn === 'left' || btn === 'up') { if (G.mapSel > 0) { mapWalk(G.mapSel - 1); sfx('tick'); } }
  else if (btn === 'right' || btn === 'down') { if (G.mapSel < LEVELS.length - 1 && unlocked(G.mapSel + 1)) { mapWalk(G.mapSel + 1); sfx('tick'); } else if (G.mapSel < LEVELS.length - 1 && gateFor(G.mapSel + 1) && (SAVE.stars[G.mapSel] || 0) > 0) { sfx('back'); G.gateMsg = 2.5; } else if (G.mapSel === LEVELS.length - 1 && wendReached()) { sfx('chime'); toWend(); } else if (G.mapSel === LEVELS.length - 1) mgLocked(W0); else if (G.mapSel < LEVELS.length - 1) mgLocked(G.mapSel + 1); }
  else if (btn === 'a') { if (unlocked(G.mapSel)) { sfx('chime'); startLevel(G.mapSel); } }
  else if (btn === 'x') { G.shop = true; G.shopTab = null; G.shopMsg = ''; G.menu = shopMenu(); G.sel = 0; sfx('tick'); }
  else if (btn === 'y') { sfx('chime'); G.dailyLevel = makeDailyLevel(); startLevel(DAILY); }
  else if (btn === 'lb') { sfx('chime'); G.weeklyLevel = makeWeeklyLevel(); startLevel(WEEKLY); }
  else if (btn === 'rb') { sfx('chime'); startGauntlet(); }
  else if (btn === 'rt') { sfx('chime'); toQuick(); }
  else if (btn === 'start') { sfx('chime'); openCottage(); }
  else if (btn === 'b') { G.scene = 'title'; titleMenu(); sfx('back'); musicPlay('title'); }
}
function mapWalk(to) { G.walk = { from: G.mapSel, to, t: 0 }; G.mapSel = to; }
function titleMenu() { G.menu = ['PLAY', 'THE STORY', soundLabel(), musicLabel(), ...(ARCADE ? ['BACK TO ARCADE'] : [])]; G.sel = 0; }

// pointer
const PTR = { down: false, id: null };
function hitButton(x, y) { for (let i = G.buttons.length - 1; i >= 0; i--) { const b = G.buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
cv.addEventListener('pointerdown', (e) => {
  G.lastInput = G.t;
  audioInit(); if (!MUS.cur && AU.ready) musicPlay(G.S ? (G.S.level.boss ? 'boss' : 'area' + (G.S.level.music != null ? G.S.level.music : G.S.level.area)) : G.scene === 'map' || G.scene === 'wend' ? 'map' : 'title');
  const x = e.clientX, y = e.clientY; const b = hitButton(x, y);
  if (b) { G.pressed = b; b.fn(); return; }
  if ((G.scene === 'map' || G.scene === 'wend') && mgDragStart(x, y, e.pointerId)) return;
  if (G.scene === 'title') { if (!G.menu) press('a'); return; }
  if (G.scene === 'intro') { press('a'); return; }
  if (G.scene === 'book' && G.bookZoom != null) { G.bookZoom = null; sfx('back'); return; }
  if (G.scene !== 'play' || G.paused || G.result) return;
  if (G.S.state === 'aim' && G.S.queue.length > 1) { const w = S2W(x, y); for (let i = 1; i < G.S.queue.length; i++) { const hx = -3.0 - (i - 1) * 0.95; if (Math.abs(w[0] - hx) < 0.5 && w[1] > -0.2 && w[1] < 1.3) { swapHero(i); return; } } }
  if (G.S.state === 'fly') { if (!usePower() && (G.S.flying[0] ? G.S.flying[0].getUserData().hitT : true)) G.ff = true; return; }
  if (canAim()) { PTR.down = true; PTR.id = e.pointerId; cv.setPointerCapture(e.pointerId); G.aim.drag = true; const w = S2W(x, y); G.aim.sx = w[0]; G.aim.sy = w[1]; G.aim.pull = { x: 0, y: 0 }; }
});
cv.addEventListener('pointermove', (e) => {
  if (mgDragMove(e)) return;
  if (e.pointerType === 'mouse' && G.scene === 'play' && !PTR.down) G.hoverHero = heroAtScreen(e.clientX, e.clientY);
  if (!PTR.down || e.pointerId !== PTR.id || !G.aim.drag) return;
  const w = S2W(e.clientX, e.clientY); let px = (w[0] - G.aim.sx) * 1.15, py = (w[1] - G.aim.sy) * 1.15; const l = Math.hypot(px, py), m = SIM.SLING.maxPull;
  if (l > m) { px *= m / l; py *= m / l; }
  const prev = G.aim.pull; G.aim.pull = { x: px, y: py };
  if (prev && Math.abs(Math.hypot(px, py) - Math.hypot(prev.x, prev.y)) > 0.2) sfx('stretch');
  if (l > 0.1) { G.aim.ang = Math.atan2(-py, -px) * 180 / Math.PI; G.aim.pow = Math.min(1, l / m); }
});
function ptrUp(e) { mgDragEnd(e); if (!PTR.down || e.pointerId !== PTR.id) return; PTR.down = false; if (G.aim.drag) { G.aim.drag = false; if (G.aim.pull && Math.hypot(G.aim.pull.x, G.aim.pull.y) > 0.45) fire(); else G.aim.pull = null; } G.pressed = null; }
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
window.addEventListener('pointerup', () => { G.pressed = null; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- drawing helpers ----------
function font(px, w) { return (w || '800') + ' ' + Math.round(px) + 'px "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'; }
function plaque(x, y, w, h, opts) {
  opts = opts || {}; const r = Math.min(14, h * 0.3);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = opts.wood || '#8a5530'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, r * 0.7); ctx.fillStyle = opts.sel ? '#ffe3a1' : (opts.inner || '#f3e2c0'); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = shade('#8a5530', -0.2); ctx.stroke();
  if (opts.sel) { ctx.lineWidth = 3; ctx.strokeStyle = '#f5c542'; ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h + 8, r + 3); ctx.stroke(); }
  ctx.restore();
}
function text(s, x, y, px, col, align, w, maxW) { ctx.font = font(px, w); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; if (maxW) ctx.fillText(s, x, y, maxW); else ctx.fillText(s, x, y); }
function outlinedText(s, x, y, px, col, align) { ctx.font = font(px); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, px * 0.16); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); }
function arcadeButton(id, x, y, s, col, icon, fn) {
  const down = G.pressed && G.pressed.id === id; const img = SPR['btn_' + col + (down ? '_down' : '_up')];
  if (img) ctx.drawImage(img, x, y, s, s); else { ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.45, 0, 7); ctx.fillStyle = '#333'; ctx.fill(); }
  ctx.save(); ctx.translate(x + s / 2, y + s / 2 + (down ? 2 : 0)); ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round'; icon(s * 0.2); ctx.restore();
  G.buttons.push({ id, x, y, w: s, h: s, fn });
}
const ICON = {
  pause: (k) => { ctx.fillRect(-k * 0.7, -k * 0.8, k * 0.5, k * 1.6); ctx.fillRect(k * 0.2, -k * 0.8, k * 0.5, k * 1.6); },
  again: (k) => { ctx.beginPath(); ctx.arc(0, 0, k * 0.8, -0.3, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * 0.2, -k * 1.2); ctx.lineTo(k * 0.75, -k * 0.75); ctx.lineTo(k * 0.05, -k * 0.45); ctx.fill(); },
  look: (k) => { ctx.beginPath(); ctx.ellipse(0, 0, k * 1.1, k * 0.65, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, k * 0.35, 0, 7); ctx.fill(); },
  power: (k) => { star(ctx, 0, 0, k * 1.1, '#fff8ec', 0); },
};

// ---------- world drawing ----------
function drawWater(lv, x0w) { // painted river from x0w (world) to the right edge: tiled, drifting and gently bobbing
  const z = G.cam.z; const [sx0, sy] = W2S(x0w, SIM.WATER); const top = sy - z * 0.25; if (sx0 > W) return;
  const img = SPR.water;
  if (img) { const tw = z * 16, th = tw * img.height / img.width; let ox = sx0 - ((G.t * z * 0.6) % tw); if (top + th < H) { ctx.fillStyle = '#2e2a6a'; ctx.fillRect(Math.max(0, sx0), top + th - 2, W, H - top - th + 2); }
    for (let x = ox; x < W; x += tw - 1) { const bob = Math.sin(G.t * 1.6 + x * 0.01) * z * 0.04; ctx.drawImage(img, x, top + bob, tw, th); }
    if (ox > sx0) { /* covered by the bank */ } }
  else { const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#6f86b8'); g.addColorStop(1, '#3a4778'); ctx.fillStyle = g; ctx.fillRect(Math.max(0, sx0), top, W, H - top); }
  // little moving glints on the surface
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,236,210,0.28)'; ctx.lineWidth = Math.max(1.5, z * 0.05);
  for (let i = 0; i < 18; i++) { const x = sx0 + ((i * 211 + G.t * z * (0.5 + (i % 3) * 0.2)) % Math.max(1, W - sx0 + 100)) - 50, y = top + z * 0.15 + (i * 37 % Math.max(10, (H - top) * 0.6)); if (x < sx0) continue; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + z * (0.4 + (i % 4) * 0.2), y); ctx.stroke(); }
  ctx.restore();
}
function drawPaintedGround(lv) {
  const BR = SPR['bridge_' + lv.area] || SPR.bridge, BK = SPR['bank_' + lv.area] || SPR.bank; // Frostfen has its own snowy bridge and bank
  const z = G.cam.z; const rf = lv.riverFrom;
  // stone bridge, repeated from x = 5 (up to the broken end on river levels)
  if (rf == null || rf > 12) {
    const bh = 3.0 * z, bw = bh * BR.width / BR.height; const [bx0, by] = W2S(5, BR === SPR.bridge ? 0.3 : 0.42); const bxEnd = rf != null ? W2S(rf, 0)[0] : W + bw;
    if (rf != null && !lv.gorge) drawWater(lv, rf); // Cloudspan's gorge has no river, just the painted drop
    ctx.save(); if (rf != null) { ctx.beginPath(); ctx.rect(-10, -10, bxEnd + 10, H + 20); ctx.clip(); }
    for (let x = bx0; x < Math.min(bxEnd, W + bw); x += bw - 2) if (x + bw > -10) ctx.drawImage(BR, x, by, bw, bh);
    ctx.restore();
    if (rf != null) { const e = SPR.bridge_end; const eh = bh * 1.05; if (e) { const ew = eh * e.width / e.height; ctx.drawImage(e, bxEnd - ew * 0.55, by - eh * 0.02, ew, eh); } }
  } else if (!lv.gorge) drawWater(lv, rf);
  // raised stone platforms
  G.S.bodies.forEach((b) => { if (b.getType() !== 'static') return; const u = b.getUserData(); if (!u || u.kind !== 'ledge') return; const p = b.getPosition(); const [x0, y0] = W2S(p.x - u.w / 2 - 0.15, p.y + u.h / 2 + 0.12); drawTiledH(u.h > u.w ? SPR['pillar_' + lv.area] || SPR.pillar || SPR.platform : SPR.platform, x0, y0, (u.w + 0.3) * z, (u.h + 0.25) * z, 0.08); });
  // rafts
  G.S.rafts.forEach((b) => { const u = b.getUserData(); const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle());
    if (u.mover && SPR.pc_long) { drawSliced(ctx, SPR.pc_long, -u.w / 2 * z * 1.03, -u.h / 2 * z * 1.25, u.w * z * 1.06, u.h * z * 2.5); ctx.restore(); return; } // a sliding shelf
    const RI = u.lily && SPR.lilypad ? SPR.lilypad : SPR.raft; if (RI) { const w = (u.w + (u.lily ? 0.8 : 0.4)) * z, h = w * RI.height / RI.width; ctx.drawImage(RI, -w / 2, -u.h / 2 * z - h * (u.lily ? 0.3 : 0.18), w, h); }
    else { ctx.fillStyle = '#7a5232'; ctx.fillRect(-u.w / 2 * z, -u.h / 2 * z, u.w * z, u.h * z); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-u.w / 2 * z, -u.h / 2 * z, u.w * z, u.h * z); }
    ctx.restore(); });
  drawMill(z); drawTricks(z);
  // grassy left bank
  const kh = 3.4 * z, kw = kh * BK.width / BK.height; const [kx, ky] = W2S(11.2 - kw / z, lv.area === 5 && BK !== SPR.bank ? 1.75 : 1.0); // grass line sits ~0.29 of the way down the picture, so this puts the turf at y = 0 where the sling and heroes stand
  ctx.drawImage(BK, kx, ky, kw, kh); if (kx > 0) { ctx.drawImage(BK, kx - kw + 2, ky, kw, kh); }
}

// ---------- living backgrounds: things in the painted plate that move (positions are fractions of the plate) ----------
const LIVING = [
  { wheel: [0.827, 0.394, 0.036], smoke: [[0.8175, 0.272]], birds: [0.2, 0.36] },
  { smoke: [[0.752, 0.47]], birds: [0.16, 0.3], foam: [[0.42, 0.716, 0.075], [0.52, 0.722, 0.085], [0.625, 0.718, 0.08], [0.73, 0.712, 0.07]] },
  { smoke: [[0.912, 0.2], [0.84, 0.24]], torches: [[0.705, 0.335], [0.775, 0.305], [0.862, 0.29], [0.835, 0.27]], birds: [0.2, 0.25] },
  { smoke: [[0.716, 0.125]], torches: [[0.05, 0.265], [0.068, 0.272], [0.088, 0.265], [0.385, 0.333], [0.402, 0.34], [0.42, 0.333], [0.506, 0.274], [0.538, 0.281], [0.572, 0.274], [0.627, 0.262], [0.943, 0.272], [0.963, 0.281], [0.986, 0.265]] },
];
function frameOf(base, n, fps, t) { for (let i = n; i > 0; i--) { /* first frame that exists */ } const f = Math.floor(t * fps) % n; return SPR[base + '_' + f] || SPR[base + '_0'] || null; }
function drawLivingBackground(lv, z, t) {
  const P = G.plate; if (!P) return; const L = (lv.area === 3 && lv.livingFerry) || LIVING[lv.area] || {}; const px = (u) => P.x + u * P.w, py = (v) => P.y + v * P.h;
  if (L.wheel && SPR.wheel) { const r = L.wheel[2] * P.h * 1.15; ctx.save(); ctx.translate(px(L.wheel[0]), py(L.wheel[1])); ctx.rotate(t * 0.8); ctx.globalAlpha = 0.92; ctx.drawImage(SPR.wheel, -r, -r, r * 2, r * 2); ctx.restore(); }
  (L.smoke || []).forEach((q, i) => { for (let k = 0; k < 4; k++) { const ph = (t * 0.16 + k / 4 + i * 0.3) % 1; const im = SPR['fx_smoke_' + (k % 4)] || null; const s = P.h * (0.02 + ph * 0.05); const x = px(q[0]) + ph * P.h * 0.05 + Math.sin(t + k) * 3, y = py(q[1]) - ph * P.h * 0.16;
    ctx.globalAlpha = (1 - ph) * 0.55; if (im) ctx.drawImage(im, x - s, y - s, s * 2, s * 2); else { ctx.fillStyle = '#e9e0ee'; ctx.beginPath(); ctx.arc(x, y, s * 0.7, 0, 7); ctx.fill(); } } ctx.globalAlpha = 1; });
  (L.torches || []).forEach((q, i) => { const fl = 0.75 + Math.sin(t * 13 + i * 2) * 0.12 + Math.sin(t * 7.3 + i) * 0.1; const r = P.h * 0.025 * fl; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(px(q[0]), py(q[1]), 0, px(q[0]), py(q[1]), r * 2.2); g.addColorStop(0, 'rgba(255,190,90,' + 0.55 * fl + ')'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(px(q[0]) - r * 2.2, py(q[1]) - r * 2.2, r * 4.4, r * 4.4); ctx.restore(); });
  if (L.foam && SPR.fx_foam_0) L.foam.forEach((q, i) => { const im = frameOf('fx_foam', 3, 5, t + i * 0.37); const w = q[2] * P.w * (1 + Math.sin(t * 3 + i) * 0.04), h = w * im.height / im.width; ctx.globalAlpha = 0.75; ctx.drawImage(im, px(q[0]) - w / 2, py(q[1]) - h / 2, w, h); ctx.globalAlpha = 1; });
  // birds: a flock that lifts off the trees when something big happens, and the odd pair drifting by
  if (G.birdsT > 0 && L.birds) { G.birdsT += 1 / 60; const k = G.birdsT / 4; if (k > 1) G.birdsT = 0; else { for (let i = 0; i < 6; i++) { const x = px(L.birds[0]) + (i % 3) * 18 - k * P.w * 0.3 + Math.sin(i * 7) * 30, y = py(L.birds[1]) - k * P.h * 0.35 - (i % 2) * 14 + Math.sin(i * 3) * 10; drawBird(x, y, P.h * 0.022, t * 9 + i); } } }
  const k2 = (t * 0.02) % 1; if (L.birds) for (let i = 0; i < 2; i++) drawBird(W * (1.1 - k2 * 1.3) + i * 22, H * 0.18 + Math.sin(t * 0.7 + i) * 8 + i * 10, P.h * 0.016, t * 7 + i * 2);
}
function drawBird(x, y, s, ph) { const im = frameOf('fx_bird', 4, 1, ph); if (im) { const w = s * 3, h = w * im.height / im.width; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); } else { ctx.strokeStyle = 'rgba(58,31,61,0.75)'; ctx.lineWidth = 1.5; const f = Math.sin(ph) * s * 0.6; ctx.beginPath(); ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.3, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.3, x + s, y - f); ctx.stroke(); } }
// ---------- weather: leaves at Millrace, wind-blown leaves and mist at the weir, fireflies and embers at the gate, lantern fireflies on the ferry ----------
function drawWeather(lv, z, t) {
  const a = lv.area; const R = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  if (a === 0 || a === 1) { const n = a === 0 ? 14 : 8; for (let i = 0; i < n; i++) { const sp = 0.5 + R(i, 1) * 0.6; const ph = (t * 0.06 * sp + R(i, 2)) % 1; const x = (R(i, 3) * 1.2 - 0.1) * W + Math.sin(t * sp * 1.7 + i) * 40 + (lv.wind || 0) * ph * 120, y = -20 + ph * (H + 40); drawLeaf(x, y, Math.max(7, z * 0.22), t * sp * 2 + i, i); } }
  (G.leaves || []).forEach((l, i) => { const [x, y] = W2S(l.x, l.y); drawLeaf(x, y, Math.max(7, z * 0.22), l.r, i); });
  if (a === 1) { const im = SPR.fx_mist; ctx.globalAlpha = 0.35; if (im) { const h = H * 0.3, w = h * im.width / im.height; const ox = -((t * 12 + G.cam.x * z * 0.3) % w); for (let x = ox; x < W; x += w - 1) ctx.drawImage(im, x, H * 0.62 + Math.sin(t * 0.3) * 8, w, h); } else { const g = ctx.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, 'rgba(240,230,250,0)'); g.addColorStop(1, 'rgba(240,230,250,0.6)'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.6, W, H * 0.4); } ctx.globalAlpha = 1; }
  drawFrost(a, t);
  if (a === 2 || a === 3 || a === 5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const n = a === 2 ? 16 : 24; for (let i = 0; i < n; i++) { const x = (R(i, 4) * W + Math.sin(t * 0.4 + i) * 60 + t * 6) % W, y = H * (0.25 + R(i, 5) * 0.6) + Math.sin(t * 0.9 + i * 2) * 30; const fl = 0.5 + 0.5 * Math.sin(t * (2 + R(i, 6) * 3) + i); const r = Math.max(2, z * 0.07) * (0.6 + fl * 0.6);
    const im = SPR.fx_firefly; if (im) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 + fl * 0.55; const s2 = r * 6.5; ctx.drawImage(im, x - s2 / 2, y - s2 / 2, s2, s2); } else { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, 'rgba(255,230,140,' + (0.5 * fl + 0.2) + ')'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); } } ctx.restore(); ctx.globalAlpha = 1; }
}
function drawLeaf(x, y, s, rot, i) { const im = SPR['fx_leaf_' + (i % 6)]; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (im) { const w = s * 2, h = w * im.height / im.width; ctx.drawImage(im, -w / 2, -h / 2, w, h); } else { ctx.fillStyle = ['#d9772f', '#c8582c', '#e3a23a'][i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.45, 0, 0, 7); ctx.fill(); } ctx.restore(); }

function backdropFor(area) {
  const key = area + ':' + W + 'x' + H; if (G.backdrops[key]) return G.backdrops[key];
  const A = AREAS[area]; const bw = 2048, bh = Math.max(512, Math.round(H));
  const b = { sky: makeBackdrop(A, Math.round(W), Math.round(H), 11 + area), hills: [0, 1, 2].map((l) => makeHills(A, bw, bh, l, 100 + area * 10 + l)) };
  G.backdrops = {}; G.backdrops[key] = b; return b;
}
function drawBackdrop(area, camX, z) {
  const plate = SPR['bg_' + area];
  if (plate) { // painted plate from the ChatGPT sheets, scrolled slowly behind the world
    const groundY = H - (0 - G.cam.yb) * z; const ph = Math.max(H, groundY / 0.8, W * plate.height / plate.width), pw = plate.width * ph / plate.height;
    const lv = G.S ? G.S.level : LEVELS[0]; const range = Math.max(1, (lv.right - lv.left) * z * 0.18); const k = clamp((camX - (G.camMin || 0)) * z * 0.18 / range, 0, 1);
    const ox = -(pw - W) * clamp(0.1 + k * 0.6 * range / Math.max(1, pw - W), 0, 1);
    ctx.drawImage(plate, Math.min(0, ox), groundY - ph * 0.8, pw, ph); G.plate = { x: Math.min(0, ox), y: groundY - ph * 0.8, w: pw, h: ph }; if (G.scene === 'play') { ctx.fillStyle = 'rgba(250,226,214,0.16)'; ctx.fillRect(0, 0, W, H); } return;
  }
  const b = backdropFor(area); ctx.drawImage(b.sky, 0, 0, W, H);
  const groundY = H - (0 - G.cam.yb) * z;
  [0.08, 0.2, 0.38].forEach((par, l) => {
    const img = b.hills[l]; const scale = (groundY + 30 * (l + 1)) / img.height * [1.05, 1.0, 0.98][l];
    const iw = img.width * scale, ih = img.height * scale; let ox = -((camX * z * par) % iw); if (ox > 0) ox -= iw;
    for (let x = ox; x < W; x += iw - 1) ctx.drawImage(img, x, groundY - ih + 30 * (l + 1) * 0.6, iw, ih);
  });
}
function drawTiledH(img, x, y, w, h, capFrac) { // caps at both ends, middle repeated at its own shape
  const s = h / img.height, cap = img.width * (capFrac || 0.12), cd = cap * s, mid = img.width - cap * 2, md = mid * s;
  if (w <= cd * 2 + 2) return ctx.drawImage(img, x, y, w, h);
  ctx.drawImage(img, 0, 0, cap, img.height, x, y, cd, h);
  let px = x + cd; const end = x + w - cd; while (px < end - 0.5) { const seg = Math.min(md, end - px); ctx.drawImage(img, cap, 0, mid * seg / md, img.height, px - 0.5, y, seg + 1, h); px += seg; }
  ctx.drawImage(img, img.width - cap, 0, cap, img.height, end, y, cd, h);
}
function drawGround(lv, area) {
  if (SPR.bridge && SPR.bank) return drawPaintedGround(lv);
  const A = AREAS[area]; const z = G.cam.z; const gy = W2S(0, 0)[1];
  // river under everything
  if (!SPR['bg_' + area]) { const rg = ctx.createLinearGradient(0, gy, 0, H); rg.addColorStop(0, '#8fa6c8'); rg.addColorStop(1, '#5b6f9c'); ctx.fillStyle = rg; ctx.fillRect(0, gy, W, H - gy); }
  ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = ((i * 137 + G.t * 18) % (W + 200)) - 100, y = gy + 20 + (i * 53 % Math.max(20, H - gy - 20)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.stroke(); }
  // the stone bridge from x=10 onwards, arches below the deck
  const bx = W2S(10, 0)[0]; const ex = W2S(lv.right + 30, 0)[0];
  ctx.fillStyle = '#b3a9b7'; ctx.fillRect(bx, gy, ex - bx, H - gy);
  const archW = 6 * z, archH = (H - gy) * 0.75;
  ctx.fillStyle = '#4e5a86';
  for (let ax = 13; ax < lv.right + 30; ax += 8) { const [sx] = W2S(ax, 0); ctx.beginPath(); ctx.moveTo(sx, H); ctx.lineTo(sx, H - archH * 0.4); ctx.quadraticCurveTo(sx, gy + (H - gy) * 0.2, sx + archW / 2, gy + (H - gy) * 0.2); ctx.quadraticCurveTo(sx + archW, gy + (H - gy) * 0.2, sx + archW, H - archH * 0.4); ctx.lineTo(sx + archW, H); ctx.fill(); }
  ctx.strokeStyle = shade('#b3a9b7', -0.25); ctx.lineWidth = 1.2; for (let r = 0; r < 4; r++) { const y = gy + r * z * 0.6 + 2; ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(ex, y); ctx.stroke(); }
  ctx.fillStyle = '#9a8fa3'; ctx.fillRect(bx, gy, ex - bx, Math.max(3, z * 0.18));
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, H); ctx.lineTo(bx, gy); ctx.lineTo(ex, gy); ctx.stroke();
  // left bank: grass and earth
  const lx = W2S(10.6, 0)[0];
  ctx.beginPath(); ctx.moveTo(-10, gy - 4); ctx.lineTo(lx, gy - 2); ctx.quadraticCurveTo(lx + 0.6 * z, gy + (H - gy) * 0.5, lx - 1.5 * z, H + 5); ctx.lineTo(-10, H + 5); ctx.closePath(); ctx.fillStyle = '#7a5a46'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, gy - 6); ctx.lineTo(lx + 4, gy - 4); ctx.lineTo(lx, gy + z * 0.35); ctx.lineTo(-10, gy + z * 0.4); ctx.closePath(); ctx.fillStyle = A.near; ctx.fill(); ctx.stroke();
  for (let x = -10; x < lx; x += 9) { ctx.beginPath(); ctx.moveTo(x, gy - 4); ctx.lineTo(x + 3, gy - 10 - (x * 7 % 6)); ctx.lineTo(x + 6, gy - 4); ctx.fillStyle = shade(A.near, 0.15); ctx.fill(); }
  // raised bridge decks / ledges
  G.S.bodies.forEach((b) => { if (b.getType() !== 'static') return; const u = b.getUserData(); if (!u || u.kind !== 'ledge') return; const p = b.getPosition(); const [x0, y0] = W2S(p.x - u.w / 2, p.y + u.h / 2); const w = u.w * z, h = u.h * z;
    ctx.fillStyle = '#b8aebd'; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = SHADOW('#b8aebd'); ctx.fillRect(x0, y0 + h * 0.7, w, h * 0.3);
    ctx.strokeStyle = shade('#b8aebd', -0.25); ctx.lineWidth = 1; for (let r = 1; r < 3; r++) { ctx.beginPath(); ctx.moveTo(x0, y0 + r * h / 3); ctx.lineTo(x0 + w, y0 + r * h / 3); ctx.stroke(); for (let c2 = (r % 2) * 0.5; c2 < u.w; c2 += 1) { const xx = x0 + c2 * z; ctx.beginPath(); ctx.moveTo(xx, y0 + (r - 1) * h / 3); ctx.lineTo(xx, y0 + r * h / 3); ctx.stroke(); } }
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.strokeRect(x0, y0, w, h); });
}
function drawSling(front) {
  const z = G.cam.z; const S = G.S; const [bx, by] = W2S(0, 0); const top = SIM.SLING.y;
  const sp = SPR.sling;
  const pull = canAim() ? aimPull() : (G.aim.drag ? aimPull() : { x: 0, y: 0 });
  const rc = G.recoil && G.t - G.recoil.t < 0.9 ? G.recoil : null; const ra = rc ? G.t - rc.t : 0; const spring = rc ? 0.95 * Math.exp(-ra * 5) * Math.sin(ra * 19) : 0; // empty pouch snaps past the fork and wobbles back
  let [rx, ry] = W2S(SIM.SLING.x + pull.x + (rc ? rc.dx * spring : 0), top + pull.y + (rc ? rc.dy * spring : 0));
  const fpull = Math.hypot(pull.x, pull.y) / SIM.SLING.maxPull; const wob = fpull > 0.88 ? Math.sin(G.t * 38) * 0.07 * z : 0; // bands hum at full stretch
  const shk = rc ? Math.sin(ra * 55) * Math.exp(-ra * 7) * 0.05 * z : 0;
  const band = (x1, y1, x2, y2, w, col) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l; ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx + nx * wob, my + ny * wob, x2, y2); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  const ty = canAimOrHop() && G.hop < 0.03 ? G.S.queue[0] : null; const pose = ty && SPR['hero_' + ty + '_pull_0']; const pr = pose ? SIM.HERO[ty].r * z : 0;
  // painted pouch: the bands hook onto its rims instead of one middle point
  // painted pouch: both bands run behind it (drawn before the hero) and hook on out of sight
  const fx2 = rx, fy2 = pose ? ry - 0.3 * pr : ry, bx2 = rx, by2 = fy2;
  const tipX = sp ? 1.19 : 0.55, tipY = sp ? 3.28 : top + 0.17; const [lx, ly] = W2S(-tipX, tipY), [qx, qy] = W2S(tipX, tipY);
  if (!front) {
    if (sp) ctx.drawImage(sp, bx - 1.77 * z + shk, by - 3.5 * z, 3.4 * z, 3.55 * z);
    else {
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55 * z + 5; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 1.6 * z); ctx.moveTo(bx, by - 1.6 * z); ctx.quadraticCurveTo(bx - 0.5 * z, by - 2.2 * z, lx, ly); ctx.moveTo(bx, by - 1.6 * z); ctx.quadraticCurveTo(bx + 0.5 * z, by - 2.2 * z, qx, qy); ctx.stroke();
      ctx.strokeStyle = '#9a6537'; ctx.lineWidth = 0.55 * z; ctx.stroke();
      ctx.strokeStyle = SHADOW('#9a6537'); ctx.lineWidth = 0.18 * z; ctx.beginPath(); ctx.moveTo(bx + 0.12 * z, by); ctx.lineTo(bx + 0.12 * z, by - 1.5 * z); ctx.stroke();
    }
    // back band
    band(qx + shk, qy, bx2, by2, 0.16 * z, '#6f8f34');
    if (pose) band(lx + shk, ly, fx2, fy2, 0.18 * z, '#7fa23c');
  } else if (!pose) {
    band(lx + shk, ly, fx2, fy2, 0.18 * z, '#7fa23c');
    const pp = SPR.pouch; if (pp) { const w = 0.95 * z, h = w * pp.height / pp.width; ctx.save(); ctx.translate(rx, ry); ctx.rotate(Math.atan2(ly - qy, lx - qx) * 0 + (rc ? -spring * 0.4 : 0)); ctx.drawImage(pp, -w / 2, -h * 0.45, w, h); ctx.restore(); }
    else blob(ctx, rx, ry, 0.32 * z, 0.2 * z, '#8a5530', 2);
  }
}
// roguelike boons: breaking a toll chest offers three, you keep one (for the bridge; for the whole run in the Gauntlet)
// which painted pose a foe shows this frame (null = its mood / idle loop); drawFoe falls back when a pose is missing
function foePose(b, u, i, nF, t, aiming, fl, tauntOn) {
  const S = G.S, p = b.getPosition(), big = u.t === 'troll' || u.t === 'tollmaw' || u.t === 'mossback';
  if (G.forcePose) return G.forcePose; // test screenshots
  if (u.ouchT != null && S.t - u.ouchT < 0.45 && u.hp > 0) return 'ouch';
  const v4 = v4Pose(S, u); if (v4) return v4;
  if (u.gaspT != null && t - u.gaspT < 0.9) return 'scared';
  { const hr = foeHeroReact(b, u, i, t); if (hr) return hr; } // v4.8: reacts to who is in the sling, braces when a hero is about to hit
  if (G.laughT != null && t - G.laughT > i * 0.07 && t - G.laughT < 1.9) return 'laugh';
  const vv = b.getLinearVelocity(); if (Math.abs(b.getAngularVelocity()) > 1.2 || (Math.abs(b.getAngle()) > 0.28 && Math.hypot(vv.x, vv.y) > 0.35)) return 'teeter';
  if (u.t === 'tollmaw' || SIM.isBoss(u)) { if (G.roarT != null && t - G.roarT < 1.6) return 'roar'; if (G.hammerT != null && t - G.hammerT < 1.3) return 'hammer_' + (Math.floor((t - G.hammerT) * 5) % 2); if (G.taunt > 0) return 'taunt_' + (Math.floor(t * 4) % 2); const hb = bossHabit(u, t); if (hb && !aiming) return hb; } // v4.8: a boss habit between turns
  if (u.hp < u.max * 0.5) return u.wet ? 'wet' : null; // hurt: dizzy pose
  { const ap = alivePose(b, u, i, t, aiming); if (ap) return ap; }
  if (aiming && !big) return 'duck';
  if (fl && fl.y > p.y + 1.2 && Math.abs(fl.x - p.x) < 14) return 'look';
  if (u.wet) return 'wet'; if (u.soot) return 'sooty';
  if (tauntOn && nF && Math.floor(t / 1.9) % nF === i) return 'taunt_' + (Math.floor(t * 4) % 2);
  if (G.taunt > 0 && big) return null;
  return 'idle_' + ((Math.floor(t * 5 + i * 1.3)) % 4);
}
// coloured ribbon behind each hero in flight (its own colours; never white lines)
const TRAIL_COL = { bristle: ['rgba(201,119,58,0.75)', '#c9773a', '#f2b45a'], cobble: ['rgba(143,160,74,0.75)', '#7d9a3c', '#c9cf7a'], puff: ['rgba(242,167,195,0.8)', '#ee9cbc', '#ffd4e4'], wick: ['rgba(255,138,42,0.8)', '#ff7a1a', '#ffd24a'], thistle: ['rgba(217,168,90,0.75)', '#c98fd0', '#f0cf8a'], burrow: ['rgba(150,110,80,0.75)', '#8a6450', '#e9a7a0'], lily: ['rgba(160,200,80,0.75)', '#8fbf3c', '#f3a6c0'], shellby: ['rgba(196,140,80,0.75)', '#b07a45', '#cfe08a'] };
function drawRibbons(z, t) {
  G.S.heroes.forEach((b) => { const u = b.getUserData(); if (u.hitT && t - (u.ht || t) > 0.4) { u.rib = null; return; } const p = b.getPosition(); const r = u.rib || (u.rib = []);
    const l = r[r.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 0.12) { r.push([p.x, p.y]); if (r.length > 16) r.shift(); }
    if (r.length < 3) return; const col = (G.S.mast[u.type] >= 3 ? GOLD_TRAIL : TRAIL_COL[u.type]) || TRAIL_COL.bristle; const pts = r.concat([[p.x, p.y]]).map((q) => W2S(q[0], q[1])); const n = pts.length;
    const fade = u.hitT ? clamp(1 - (t - u.ht) / 0.4, 0, 1) : 1; const R = SIM.HERO[u.type].r * (u.r / SIM.HERO[u.type].r) * z;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[col[1], 0.62], [col[2], 0.3]].forEach(([c2, wk]) => { for (let i = 1; i < n; i++) { const f = i / (n - 1); ctx.globalAlpha = fade * f * 0.85; ctx.strokeStyle = c2; ctx.lineWidth = Math.max(1, R * 2 * wk * f); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); } });
    ctx.restore(); });
}
const GROUND_Y = 0.02; // top of the turf on the left bank (feet go here)
function drawWorld() {
  const S = G.S; const lv = S.level; const z = G.cam.z; const t = G.t; slingWatch(t);
  drawBackdrop(lv.area, G.cam.x, z);
  drawLivingBackground(lv, z, t);
  drawGround(lv, lv.area);
  // last shot's trail
  ctx.fillStyle = 'rgba(58,31,61,0.45)'; G.lastShotTrail.forEach((p, i) => { if (i % 2) return; const [x, y] = W2S(p[0], p[1]); ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, z * 0.06), 0, 7); ctx.fill(); });
  const tc = TRAIL_COL[G.trailType] || TRAIL_COL.bristle; ctx.fillStyle = tc[0]; G.trail.forEach((p) => { const [x, y] = W2S(p[0], p[1]); ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, z * 0.07), 0, 7); ctx.fill(); });
  drawRibbons(z, t);
  drawSling(false);
  // waiting heroes on the log
  const [lgx, lgy] = W2S(-4.3, 0.35); ctx.save(); ctx.translate(lgx, lgy); const lw2 = 3.6 * z, lh = 0.7 * z;
  if (SPR.log) ctx.drawImage(SPR.log, -lw2 / 2, -lh * 0.75, lw2, lh * 1.4); else { ctx.beginPath(); ctx.roundRect(-lw2 / 2, -lh / 2, lw2, lh, lh / 2); inkPath(ctx, '#8a5a3a', 2.5); ctx.fillStyle = '#7d9a3c'; ctx.fillRect(-lw2 * 0.3, -lh / 2 + 2, lw2 * 0.4, lh * 0.25); }
  ctx.restore();
  const q = S.queue; const onSling = canAimOrHop() ? q[0] : null; const waiting = onSling ? q.slice(1) : q.slice(0);
  waiting.forEach((type, i) => { // standing on the grass in front of the log; the next one up gives a little hop now and then
    const r = SIM.HERO[type].r; const ph = (t * 1.6 + i * 0.37) % 1; const bob = i === 0 && ph < 0.25 ? Math.sin(ph / 0.25 * Math.PI) * 0.18 : 0;
    const gx = -3.0 - i * 0.95; const [sx, sy] = W2S(gx, GROUND_Y); ctx.fillStyle = 'rgba(40,24,30,' + (0.32 - bob) + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, r * z * (0.95 - bob), r * z * 0.22, 0, 0, 7); ctx.fill();
    const [x, y] = W2S(gx, GROUND_Y + r + bob); ctx.save(); ctx.translate(x, y); const rc = G.react && t > G.react.t + i * 0.09 && t < G.react.until + i * 0.09 ? G.react.k : null;
    const qo = queueOpts(type, i, t, rc); const hop2 = qo.hop ? Math.abs(Math.sin(t * 6 + i)) * r * z * 0.35 : 0; const br = Math.sin(t * 2.4 + i) * 0.022; // v4.8: habits, watching, wincing, dancing, breathing
    ctx.translate(0, r * z - hop2); ctx.scale(1 - br * 0.6, 1 + br); ctx.translate(0, -r * z); qo.hatRot = hatSpring('q' + i, t, hop2 ? Math.sin(t * 12 + i) * 40 : 0); drawHero(ctx, type, r * z, t + i * 0.37, qo); ctx.restore(); });
  if (S.queue.length > 1 && canAimOrHop() && S.used === 0 && G.hint <= 0 && !G.aim.drag) { const [x, y] = W2S(-3.0, GROUND_Y + 1.25); text(IS_TOUCH ? 'TAP A HERO TO SWAP' : PAD.used ? 'LB / RB SWAP' : 'Q / E SWAP', x, y, Math.max(11, z * 0.32), '#fff8ec'); }
  if (onSling) { // hop from the log to the pouch
    const r = SIM.HERO[onSling].r; const pull = canAim() ? aimPull() : { x: 0, y: 0 }; const k = clamp(1 - G.hop, 0, 1);
    const hx = lerp(-3.0, SIM.SLING.x + pull.x, k), hy = lerp(GROUND_Y + r, SIM.SLING.y + pull.y, k) + Math.sin(k * Math.PI) * 1.5;
    const [x, y] = W2S(hx, hy); ctx.save(); ctx.translate(x, y);
    if (k > 0.97 && SPR['hero_' + onSling + '_pull_0']) { // sat in the pouch: pose by how far it is pulled, squashed along the pull, trembling at full stretch
      const f = clamp(Math.hypot(pull.x, pull.y) / SIM.SLING.maxPull, 0, 1); const st = f < 0.35 ? 0 : f < 0.75 ? 1 : 2; const la2 = Math.atan2(-pull.y, -pull.x) * 180 / Math.PI; const look = f < 0.05 || st === 2 ? '' : la2 > 36 ? 'u' : la2 < 6 ? 'd' : '';
      if (f > 0.88 && !G.fullPull) { G.fullPull = true; sfx('stretch'); } else if (f < 0.8) G.fullPull = false; const land = clamp(1 - (G.inPouchT || 0) / 0.18, 0, 1);
      if (f > 0.88) ctx.translate((Math.random() - 0.5) * r * z * 0.07, (Math.random() - 0.5) * r * z * 0.05);
      const ax = f > 0.05 ? Math.atan2(-pull.y, pull.x) : Math.PI / 2; let la = ax + Math.PI; if (la > Math.PI) la -= Math.PI * 2; const sq = 0.16 * f + 0.22 * land * Math.sin(land * Math.PI);
      ctx.rotate(ax); ctx.scale(1 - sq, 1 + sq * 0.7); ctx.rotate(-ax); ctx.rotate(clamp(la, -1.2, 1.2) * 0.25 * f);
      drawHero(ctx, onSling, r * z, t, { pull: st + look });
      if (f > 0.88) { if (G.fullSince == null) G.fullSince = t; } else G.fullSince = null; ctx.restore(); ctx.save(); ctx.translate(x, y); drawNerves(0, 0, r * z, G.fullSince == null ? 0 : t - G.fullSince); // v4.8: nerves at full stretch
    } else if (k > 0.06) { // hop-in: curl up and somersault into the pouch (Thistle flutters in)
      const e3 = (k - 0.06) / 0.91, sp3 = e3 * e3 * (3 - 2 * e3); if (onSling !== 'thistle') ctx.rotate(sp3 * Math.PI * 2); else ctx.rotate(-0.25 + sp3 * 0.25);
      drawHero(ctx, onSling, r * z, t, { fly: true });
    } else drawHero(ctx, onSling, r * z, t, {});
    ctx.restore();
  }
  // aim arc
  if (canAim() && (G.aim.drag || G.kbAim)) {
    const p = aimPull(); const l = Math.hypot(p.x, p.y);
    if (l > 0.3) { const v0 = SIM.launchVel(p); const v = { x: v0.x * S.speedK, y: v0.y * S.speedK }; ctx.fillStyle = 'rgba(255,248,236,0.9)'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
      const nDots = G.boostsOn && G.boostsOn.guide ? 34 : 16;
      for (let i = 1; i < nDots; i++) { const tt = i * 0.075; const x = SIM.SLING.x + v.x * tt, y = SIM.SLING.y + v.y * tt - 0.5 * SIM.G * tt * tt; if (y < -1) break; const [sx, sy] = W2S(x, y); ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, z * Math.max(0.04, 0.1 - i * 0.003)), 0, 7); ctx.fill(); ctx.stroke(); } }
  }
  // fort pieces
  S.pieces.forEach((b) => { const u = b.getUserData(); const p = b.getPosition(); const [x, y] = W2S(p.x, p.y - (u.rise || 0) * 3.5); if (x < -200 || x > W + 200) return; ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (u.rise) ctx.globalAlpha = 1 - u.rise * 0.6; drawPiece(ctx, u, u.hw * z, u.hh * z, t); ctx.restore(); });
  if (S.crown) { const p = S.crown.getPosition(); const [x, y] = W2S(p.x, p.y); ctx.save(); ctx.translate(x, y); ctx.rotate(-S.crown.getAngle()); const w = 0.95 * z; if (SPR.crown) ctx.drawImage(SPR.crown, -w / 2, -w * SPR.crown.height / SPR.crown.width * 0.62, w, w * SPR.crown.height / SPR.crown.width); else { ctx.fillStyle = '#6d6f7d'; ctx.fillRect(-0.36 * z, -0.2 * z, 0.72 * z, 0.4 * z); } ctx.restore(); }
  S.seeds.forEach((b) => { const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); const w = 0.62 * z; ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (SPR.fx_seed) ctx.drawImage(SPR.fx_seed, -w / 2, -w / 2, w, w); else blob(ctx, 0, 0, 0.2 * z, 0.2 * z, '#8a5a33', 2); ctx.restore(); if (Math.random() < 0.4) addFx({ k: 'spark', x: p.x, y: p.y + 0.2, vx: (Math.random() - 0.5), vy: 1, life: 0.3, s: 0.06 }); });
  // foes
  ctx.shadowColor = 'rgba(58,31,61,0.85)'; ctx.shadowBlur = 3;
  const aiming = canAim() && (G.aim.drag || G.kbAim) && Math.hypot(aimPull().x, aimPull().y) > 0.8;
  const fl = S.flying[0] && !S.flying[0].getUserData().hitT ? S.flying[0].getPosition() : null; const nF = S.foes.length;
  const tauntOn = S.state === 'aim' && !aiming && (G.calmT || 0) > 2.2 && !G.result;
  S.foes.forEach((b, i) => { const u = b.getUserData(); if (u.dead) return; const p = b.getPosition(); aliveTick(u); const [x, y] = W2S(p.x + (u.dx || 0) + aliveShake(u), p.y);
    u.mood = u.hp < u.max * 0.5 || u.wet ? 'ko' : (G.taunt > 0 && (u.t === 'troll' || u.t === 'mossback' || u.t === 'tollmaw')) ? 'angry' : (aiming && (u.t === 'goblin' || u.t === 'imp')) ? 'scared' : null;
    u.pose = lobberPose(u) || foePose(b, u, i, nF, t, aiming, fl, tauntOn);
    const drop = bossEntrance(u, x, t, z); drawFoeRope(b, u, z); ctx.save(); ctx.translate(x, y - drop); ctx.rotate(-b.getAngle() * 0.5); { const jg = foeJiggle(u, t); if (jg) { ctx.translate(0, u.r * z); ctx.transform(1, 0, jg, 1 - Math.abs(jg) * 0.4, 0, 0); ctx.translate(0, -u.r * z); } } if (u.poseFlip) ctx.scale(-1, 1); drawFoe(ctx, u.t, u.r * z, t, u); ctx.restore(); drawFoeExtras(b, u, x, y, z); aliveExtras(u, x, y, z); drawBubble(u, x, y, z, t); });
  ctx.shadowBlur = 0; S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead) return; const p = b.getPosition(); const [x, y] = W2S(p.x + (u.dx || 0), p.y); if (x > -60 && x < W + 60) drawFoeBar(b, u, x, y, z); }); drawFoeTalk(t, z); ctx.shadowBlur = 3;
  drawRock(z); drawFlood(z); drawGusts();
  // heroes in flight
  S.heroes.forEach((b) => { const u = b.getUserData(); const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); ctx.save(); ctx.translate(x, y); const vv = b.getLinearVelocity();
    if (u.lt == null) u.lt = t; const age = t - u.lt; const va = -Math.atan2(vv.y, vv.x); const blur = !u.hitT && age < 0.13 && Math.abs(u.lt - (G.launchT == null ? -9 : G.launchT)) < 0.05 && SPR['hero_' + u.type + '_blur'];
    if (!u.hitT && age < 0.6) { const s2 = 1 + 0.42 * Math.exp(-age * 8) * Math.cos(age * 24); ctx.rotate(va); ctx.scale(s2, 1 / s2); ctx.rotate(-va); } // pop long and thin, then wobble back round
    if (u.hitT) { if (u.ht == null) u.ht = t; const e2 = 0.3 * Math.exp(-(t - u.ht) * 10) * Math.cos((t - u.ht) * 30); if (Math.abs(e2) > 0.01) ctx.scale(1 + e2, 1 - e2); } // squash on the first bump
    const hpose = u.dig && !u.hitT ? 'dive' : u.roll != null && S.t - u.roll < u.rollT ? 'roll' : !u.hitT && !blur && age < 0.5 && HPOSE(u.type, 'launch') ? 'launch' : null; // v4.8: a heroic launch pose for the first half second
    if (hpose === 'dive') ctx.rotate(va - 0.6); else if (hpose === 'launch') ctx.rotate(va * 0.6); else if (blur || (u.type === 'wick' && !u.hitT)) ctx.rotate(va); else if (u.type === 'thistle' && !u.hitT) ctx.rotate(-Math.atan2(vv.y, Math.abs(vv.x) + 0.01) * 0.35); else ctx.rotate(-b.getAngle());
    const sc = u.r / SIM.HERO[u.type].r; ctx.scale(sc, sc); drawHero(ctx, u.type, SIM.HERO[u.type].r * z, t, { mood: u.hitT && !hpose ? 'dizzy' : null, fly: true, blur: !!blur && !hpose, pose: hpose, hatRot: hatSpring('f' + u.type, t, u.hitT && t - (u.ht || t) < 0.05 ? 60 : -vv.y * 0.6) }); ctx.restore();
    if (u.lt === G.launchT || Math.abs(u.lt - (G.launchT == null ? -9 : G.launchT)) < 0.05) drawCry(u.type, x, y, age, z); });
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  drawSling(true);
  // fire on burning pieces
  S.pieces.forEach((b) => { const u = b.getUserData(); if (!u.fire) return; const p = b.getPosition(); const [x, y] = W2S(p.x, p.y + u.hh * 0.6); flame(ctx, x, y, Math.max(8, Math.min(u.hw, 0.6) * z * 1.4), t, u.id); });
  // effects
  G.fx.forEach((f) => drawFx(f, z));
  drawWeather(lv, z, t);
  // colour grade per area (evening, then night), then the firelight on top
  const grade = ['rgba(0,0,0,0)', 'rgba(214,190,230,0.22)', 'rgba(120,108,190,0.3)', 'rgba(170,170,235,0.18)', 'rgba(196,222,248,0.2)', 'rgba(150,190,120,0.16)', 'rgba(240,190,130,0.14)', 'rgba(200,225,255,0.12)'][lv.area] || 'rgba(0,0,0,0)'; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = grade; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore();
  // firelight: warm glow round fires, Wick and blasts
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, a) => { const [sx, sy] = W2S(x, y); const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * z); g.addColorStop(0, 'rgba(255,170,80,' + a + ')'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r * z, sy - r * z, r * z * 2, r * z * 2); };
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.fire) { const p = b.getPosition(); glow(p.x, p.y, 2.2, 0.22 + Math.sin(t * 20 + u.id) * 0.04); } });
  S.heroes.forEach((b) => { const u = b.getUserData(); if (u.type === 'wick') { const p = b.getPosition(); glow(p.x, p.y, u.flare ? 2.6 : 1.6, u.flare ? 0.35 : 0.2); } });
  if (onSling === 'wick') glow(SIM.SLING.x, SIM.SLING.y, 1.4, 0.18);
  G.fx.forEach((f) => { if (f.k === 'burst' || f.k === 'glow') glow(f.x, f.y, f.s * 1.2, 0.5 * (1 - f.t / f.life)); });
  ctx.restore();
}
function canAimOrHop() { return G.S && G.S.state === 'aim' && G.S.queue.length && !G.result; }
function drawFx(f, z) {
  const [x, y] = W2S(f.x, f.y); const k = f.t / f.life;
  if (f.k === 'star') { star(ctx, x, y, f.s * z * (1 - k * 0.4), '#f5c542', Math.max(1, z * 0.03), f.rot); }
  else if (f.k === 'chip' && f.im && SPR[f.im]) { const im = SPR[f.im]; ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; const w = f.s * z * 2.6, h = w * im.height / im.width; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'smoke' && SPR.fx_dust_0) { const im = SPR['fx_dust_' + Math.min(3, Math.floor(k * 4))] || SPR.fx_dust_0; const w = f.s * z * (1.6 + k * 1.2), h = w * im.height / im.width; ctx.globalAlpha = (1 - k) * 0.95; ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot * 0.3); if (f.col && f.col !== '#b9a9c9' && f.col !== '#efe4f0' && f.col !== '#c9c2d6' && f.col !== '#fff7ee') { ctx.filter = f.col === '#6e5a73' || f.col === '#8a7a5a' ? 'brightness(0.65)' : 'none'; } ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'chip') { ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.beginPath(); ctx.moveTo(-f.s * z, -f.s * z * 0.5); ctx.lineTo(f.s * z, -f.s * z * 0.3); ctx.lineTo(f.s * z * 0.4, f.s * z * 0.6); ctx.closePath(); inkPath(ctx, f.col, 1.2); ctx.restore(); }
  else if (f.k === 'smoke') { ctx.globalAlpha = 1 - k; blob(ctx, x, y, f.s * z * (0.7 + k * 0.6), f.s * z * (0.6 + k * 0.5), f.col, Math.max(1, z * 0.04)); ctx.globalAlpha = 1; }
  else if (f.k === 'text') { ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; outlinedText(f.text, x, y, f.big ? Math.max(16, z * 0.75) : Math.max(11, z * 0.45), f.big ? '#f5c542' : '#fff8ec'); ctx.globalAlpha = 1; }
  else if (f.k === 'drop') { const im = SPR['fx_drop_' + (f.v || 0)] || SPR.fx_drop_0; const r = f.s * z; if (im) { const w = r * 2.4, h = w * im.height / im.width; ctx.globalAlpha = 1 - k * 0.6; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; } else { ctx.globalAlpha = 1 - k; blob(ctx, x, y, r * 0.7, r, '#bfe3f2', 1.2); ctx.globalAlpha = 1; } }
  else if (f.k === 'ring') { const im = SPR.fx_splash; if (im && k < 0.6) { const kk = k / 0.6; const w = f.s * z * (1.2 + kk * 0.6), h = w * im.height / im.width; ctx.globalAlpha = 1 - kk; ctx.drawImage(im, x - w / 2, y - h * 0.92 + h * kk * 0.3, w, h * (1 - kk * 0.3)); ctx.globalAlpha = 1; } ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = '#eaf6fb'; ctx.lineWidth = Math.max(1.5, z * 0.05); ctx.beginPath(); ctx.ellipse(x, y, f.s * z * (0.4 + k), f.s * z * (0.1 + k * 0.2), 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  else if (f.k === 'acorn') { ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; acornIcon(x, y, f.s * z * (1 + Math.sin(k * 9) * 0.06)); ctx.globalAlpha = 1; }
  else if (f.k === 'spark') { ctx.globalAlpha = 1 - k; ctx.fillStyle = k < 0.4 ? '#ffd25a' : '#f0742a'; ctx.beginPath(); ctx.arc(x, y, Math.max(1, f.s * z * (1 - k)), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  else if (f.k === 'tumble') { ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = clamp((f.life - f.t) / 0.3, 0, 1); drawFoePose(ctx, f.t2, f.s * z, 'tumble'); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'leaf') { ctx.globalAlpha = clamp((f.life - f.t) / 0.4, 0, 1); drawLeaf(x, y, Math.max(6, z * f.s), f.rot, f.v); ctx.globalAlpha = 1; }
  else if (f.k === 'heal') drawHealFx(f, x, y, k, z);
  else if (f.k === 'bubgrow') drawBogFx(f, k, z);
  else if (f.k === 'flour') { const im = SPR.fx_flour; if (im) { const [sx, sy] = W2S(f.x, f.y); const w = f.s * z * (0.6 + 0.7 * k); ctx.globalAlpha = 0.85 * (1 - k); ctx.drawImage(im, sx - w / 2, sy - w * im.height / im.width / 2, w, w * im.height / im.width); ctx.globalAlpha = 1; } }
  else if (f.k === 'mound') { const im = SPR['fx_dust_' + (Math.floor(f.t * 14) % 4)] || SPR.fx_dust_0; if (im) { const w = f.s * z * 1.8, h = w * im.height / im.width; ctx.drawImage(im, x - w / 2, y - h * 0.8, w, h); } } // Burrow tunnelling under the fort
  else if (f.k === 'popup') { const R = SIM.HERO.burrow.r * z, up = Math.sin(Math.min(1, k * 1.25) * Math.PI); ctx.save(); ctx.beginPath(); ctx.rect(x - R * 3, y - R * 6, R * 6, R * 6); ctx.clip(); ctx.translate(x, y + R * 2.4 - up * R * 3.2); drawHero(ctx, 'burrow', R, f.t, { cheer: true }); ctx.restore(); } // he pops his head up, then ducks back down
  else if (f.k === 'tongue' && SPR.fx_tongue) { const [tx, ty] = W2S(f.tx, f.ty); const d = Math.hypot(tx - x, ty - y), reach = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65 * 0.9, im = SPR.fx_tongue, h = f.s * z * 1.2; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ty - y, tx - x)); ctx.drawImage(im, 0, -h / 2, Math.max(h, d * reach), h); ctx.restore(); } // Lily's sticky tongue
  else if (f.k === 'shaker') { const R = f.r * z; const up = Math.min(1, f.t / 0.3); ctx.save(); ctx.translate(x + Math.sin(f.t * 40) * R * 0.08 * (f.t > 0.3 ? 1 : 0), y - (up - 1) * R * 2); ctx.globalAlpha = clamp((f.life - f.t) / 0.4, 0, 1); drawHero(ctx, f.t2, R, f.t, { pose: 'shake' }); ctx.restore(); ctx.globalAlpha = 1;
    if (f.t > 0.3 && Math.random() < 0.5) addFx({ k: 'drop', v: Math.floor(Math.random() * 3), x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y + f.r * 1.2, vx: (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 3, life: 0.6, s: 0.08 }); }
  else if (f.k === 'walker') { // hero sits dizzy with circling stars, then totters off home and fades
    const R = f.r * z; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = clamp((f.life - f.t) / 0.5, 0, 1);
    if (f.t < 0.9) { const fp = HPOSE(f.t2, 'flat') && f.t < 0.4 ? 'flat' : HPOSE(f.t2, 'daze') ? 'daze' : null; if (fp === 'flat') { const sq = 1 + 0.25 * Math.exp(-f.t * 12) * Math.cos(f.t * 30); ctx.translate(0, R); ctx.scale(sq, 1 / sq); ctx.translate(0, -R); } drawHero(ctx, f.t2, R, f.t, fp ? { pose: fp } : { mood: 'dizzy' }); }
    else { const wt = f.t - 0.9; ctx.translate(0, -Math.abs(Math.sin(wt * 9)) * R * 0.18); ctx.rotate(Math.sin(wt * 4.5) * 0.12); ctx.scale(-1, 1); drawHero(ctx, f.t2, R, f.t, { walk: Math.floor(wt * 6) }); }
    ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'bonk' || f.k === 'freed') { ctx.save(); ctx.translate(x, y); ctx.rotate(f.k === 'bonk' ? f.rot : -f.t * 8); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; drawHero(ctx, f.t2, f.s * z, G.t, { mood: f.k === 'bonk' ? 'dizzy' : null, fly: f.k === 'freed', cheer: f.k === 'freed' }); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'ko') { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = k > 0.5 ? (1 - k) * 2 : 1; drawFoe(ctx, f.t2, f.s * z, f.t, { mood: 'ko', hp: 1, max: 1 }); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'chest' && SPR.chest_open) { const im = SPR.chest_open; const kk = Math.min(1, k * 4); const w = f.s * z * (0.6 + ease(kk) * 0.7) * 1.6, h = w * im.height / im.width; ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.drawImage(im, x - w / 2, y - h * 0.6 - k * z * 0.8, w, h); ctx.globalAlpha = 1; }
  else if (f.k === 'hammer' && SPR.hammer) { const im = SPR.hammer; const w = f.s * z * 1.6, h = w * im.height / im.width; ctx.save(); ctx.translate(x + w * 0.3, y); ctx.rotate(-0.9 + Math.abs(Math.sin(k * Math.PI * 3)) * 1.3); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.drawImage(im, -w * 0.8, -h * 0.85, w, h); ctx.restore(); ctx.globalAlpha = 1; }
  else if (f.k === 'pop') { star(ctx, x, y, f.s * z * (0.6 + k), 'rgba(245,197,66,' + (1 - k) + ')', 0, k * 2); }
  else if (f.k === 'burst') { // flat cel explosion, drawn on twos
    const s = f.s * z * (0.35 + ease(Math.min(1, k * 1.6)) * 0.6); const fr = Math.floor(f.t * 12);
    ctx.save(); ctx.translate(x, y); ctx.rotate(fr * 0.4); ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = i % 2 ? s * 0.62 : s; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.globalAlpha = 1 - k * 0.6; inkPath(ctx, '#f0742a', 2.5);
    ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, rr = i % 2 ? s * 0.35 : s * 0.62; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#ffd25a'; ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  }
}
// ---------- old-film pass ----------
function filmPass() {
  if (!G.grain) G.grain = makeGrain(192);
  if (!G.vign) { const v = document.createElement('canvas'); v.width = 256; v.height = 256; const c = v.getContext('2d'); const g = c.createRadialGradient(128, 128, 60, 128, 128, 182); g.addColorStop(0, 'rgba(40,16,40,0)'); g.addColorStop(1, 'rgba(40,16,40,0.55)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); G.vign = v; }
  ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(Math.random() * 192), oy = Math.floor(Math.random() * 192); ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(G.grain, 'repeat'); ctx.fillRect(0, 0, W + 192, H + 192); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,214,160,0.22)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.drawImage(G.vign, 0, 0, W, H);
  // the odd dust speck and hair
  if (Math.random() < 0.06) { ctx.fillStyle = 'rgba(40,20,30,0.5)'; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 0, 7); ctx.fill(); }
  if (Math.random() < 0.015) { ctx.strokeStyle = 'rgba(40,20,30,0.35)'; ctx.lineWidth = 1; const x = Math.random() * W, y = Math.random() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y + 10, x + 10, y + 40); ctx.stroke(); }
}

// ---------- HUD + menus ----------
function drawHUD() {
  const S = G.S; const lv = S.level; const u = Math.max(0.75, Math.min(1.25, Math.min(W, H) / 700));
  if (G.scene === 'replay') { drawReplayHUD(u); return; }
  plaque(12, 12, 230 * u, 70 * u); text('SCORE  ' + S.score.toLocaleString('en-GB'), 12 + 115 * u, 12 + 26 * u, 20 * u); text(shortLabel(G.li) + '   FOES ' + SIM.foesLeft(S), 12 + 115 * u, 12 + 50 * u, 15 * u, '#7a3b3b');
  // acorns picked up on this bridge
  const ac = (SAVE.acorns || 0) + S.acorns; acornIcon(26 * u, 100 * u, 13 * u); outlinedText(String(ac), 46 * u, 101 * u, 16 * u, '#fff8ec', 'left');
  if (lv.wind) { const w = SIM.wind(S); const fx = 26 * u, fy = 140 * u; const im = SPR.wind_flag; ctx.save(); ctx.translate(fx, fy); if (w < 0) ctx.scale(-1, 1); const fl = 1 + Math.sin(G.t * 9) * 0.06; if (im) { const h = 42 * u, ww = h * im.width / im.height * Math.min(1.3, Math.abs(w) / 1.4) * fl; ctx.drawImage(im, -6 * u, -h / 2, ww, h); } else { ctx.fillStyle = '#c8582c'; ctx.beginPath(); ctx.moveTo(0, -10 * u); ctx.lineTo(Math.abs(w) * 22 * u * fl, -4 * u); ctx.lineTo(0, 4 * u); ctx.fill(); } ctx.restore(); outlinedText('WIND ' + (w > 0 ? '>' : '<') + ' ' + Math.abs(w).toFixed(1), 18 * u, 170 * u, 12 * u, '#fff8ec', 'left'); }
  // foe heads left
  
  // buttons
  const bs = Math.round(62 * u); let bx = W - bs - 12;
  arcadeButton('pause', bx, 12, bs, 'dark', ICON.pause, () => press('b')); bx -= bs + 8;
  arcadeButton('again', bx, 12, bs, 'orange', ICON.again, () => press('x')); bx -= bs + 8;
  arcadeButton('look', bx, 12, bs, 'green', ICON.look, () => press('y'));
  if (S.state === 'fly' && !S.abilityUsed && S.flying[0] && !S.flying[0].getUserData().hitT) {
    const ty = S.flying[0].getUserData().type; const msg = (IS_TOUCH ? 'TAP' : (PAD.used ? 'A' : 'SPACE / CLICK')) + ': ' + SIM.HERO[ty].power;
    plaque(W / 2 - 190 * u, H - 62 * u, 380 * u, 46 * u); text(msg, W / 2, H - 39 * u, 15 * u, INK, 'center', '800', 350 * u);
    if (IS_TOUCH) arcadeButton('power', W - 110 * u, H - 110 * u, Math.round(96 * u), 'red', ICON.power, () => usePower());
  }
  else if (S.state === 'fly' && !G.result && G.flyT > 0.6) { // waiting for the dust to settle: tap to fast-forward
    const msg = G.ff ? '>> FAST' : (IS_TOUCH ? 'TAP' : (PAD.used ? 'A' : 'SPACE / CLICK')) + ': SPEED UP';
    ctx.globalAlpha = G.ff ? 0.85 : 0.7 + 0.15 * Math.sin(G.t * 5); plaque(W / 2 - 110 * u, H - 54 * u, 220 * u, 38 * u); text(msg, W / 2, H - 35 * u, 13 * u, INK, 'center', '800', 200 * u); ctx.globalAlpha = 1;
  }
  if (G.hint > 0 && lv.tip && !G.result && !G.boonPick) { ctx.globalAlpha = Math.min(1, G.hint); const tw = Math.min(W - 24, 620 * u); plaque(W / 2 - tw / 2, H - 64 * u, tw, 48 * u, { inner: '#fff1d6' }); text(lv.tip, W / 2, H - 40 * u, 13 * u, INK, 'center', '800', tw - 28); ctx.globalAlpha = 1; }
  if (G.banner && G.banner.t < (G.banner.goal ? 3.4 : 2.4)) { const k = G.banner.t; const end = G.banner.goal ? 3.4 : 2.4; const a = k < 0.3 ? k / 0.3 : k > end - 0.5 ? (end - k) / 0.5 : 1; ctx.globalAlpha = a; plaque(W / 2 - 220 * u, H * 0.3 - 44 * u, 440 * u, 88 * u); text(G.banner.text, W / 2, H * 0.3 - 10 * u, 26 * u); text(G.banner.sub, W / 2, H * 0.3 + 22 * u, 15 * u, '#7a3b3b', 'center', '800', 420 * u); if (G.banner.hat && SPR['hat_' + G.banner.hat]) { const im = SPR['hat_' + G.banner.hat]; const hw = 90 * u, hh = hw * im.height / im.width; ctx.drawImage(im, W / 2 - hw / 2, H * 0.3 - 44 * u - hh - 6 * u, hw, hh); } if (G.banner.goal) { plaque(W / 2 - 200 * u, H * 0.3 + 50 * u, 400 * u, 36 * u, { inner: '#fff1d6' }); star(ctx, W / 2 - 178 * u, H * 0.3 + 68 * u, 8 * u, '#f5c542', 1.5); text(G.banner.goal, W / 2 + 8 * u, H * 0.3 + 69 * u, 13 * u, INK, 'center', '800', 340 * u); } ctx.globalAlpha = 1; }
  if (canAim() && !G.aim.drag && !G.kbAim && G.hint <= 0 && G.S.used === 0) { text(PAD.used ? 'STICK TO AIM, A TO FLING' : 'DRAG TO AIM AND LET GO, OR ARROWS + SPACE', W / 2, H - 22 * u, 14 * u, '#fff8ec'); }
  if (S.combo > 1 && S.t - S.lastKO < 2 && !G.result) outlinedText('COMBO x' + S.combo, W / 2, 34 * u, 24 * u * (1 + Math.max(0, 0.25 - (S.t - S.lastKO)) * 1.2), '#f5c542');
  if (G.warnT > 0 && !G.result) { ctx.globalAlpha = Math.min(1, G.warnT); outlinedText('HURRY! THE GOBLINS ARE PATCHING THE FORT', W / 2, H * 0.2, 17 * u, '#fff1d6'); ctx.globalAlpha = 1; }
  if (G.stamp && SPR.stamp_tb) { G.stamp.t += 1 / 60; const k = G.stamp.t; if (k > 2.2) G.stamp = null; else { const im = SPR.stamp_tb; const sc = k < 0.18 ? 2.4 - k / 0.18 * 1.4 : 1; const w = Math.min(W * 0.5, 360 * u) * sc, h = w * im.height / im.width; ctx.save(); ctx.globalAlpha = k > 1.7 ? (2.2 - k) * 2 : Math.min(1, k * 8); ctx.translate(W / 2, H * 0.36); ctx.rotate(-0.12); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); ctx.globalAlpha = 1; } }
  drawBossBar(u); drawHeroTips(u); drawBoonRow(u); drawTrickPop(u);
  if (G.boonPick && !G.result) drawBoonPick(u);
  if (G.result) drawResult(u);
  if (G.paused) { ctx.fillStyle = 'rgba(40,16,40,0.45)'; ctx.fillRect(0, 0, W, H); drawMenu(G.menu, W / 2, H * 0.3, u, 'RESTING ON THE BANK'); }
}
function drawMenu(items, cx, top, u, title) {
  if (title) { plaque(cx - 200 * u, top - 70 * u, 400 * u, 56 * u, { wood: '#6b3f2a' }); text(title, cx, top - 42 * u, 20 * u); }
  items.forEach((it, i) => { const y = top + i * 58 * u, w = 300 * u, h = 46 * u; plaque(cx - w / 2, y, w, h, { sel: i === G.sel }); text(it, cx, y + h / 2 + 1, 18 * u);
    G.buttons.push({ id: 'menu' + i, x: cx - w / 2, y, w, h, fn: () => { G.sel = i; menuPress('a'); } }); });
}
function drawResult(u) {
  const R = G.result; R.t += 1 / 60; ctx.fillStyle = 'rgba(40,16,40,' + Math.min(0.5, R.t) + ')'; ctx.fillRect(0, 0, W, H);
  const panel = SPR[R.won ? 'panel_win' : 'panel_lose']; let top = H * 0.16; const cx = W / 2;
  if (panel) { // painted comic strip slides in above the score card
    const k = Math.min(1, R.t * 2.2); const pw = Math.min(W * 0.62, 560 * u), ph = pw * panel.height / panel.width; const py = H * 0.03 - (1 - ease(k)) * (ph + 40);
    ctx.save(); ctx.translate(cx, py + ph / 2); ctx.rotate(-0.015); ctx.fillStyle = '#fff8ec'; ctx.fillRect(-pw / 2 - 8, -ph / 2 - 8, pw + 16, ph + 16); ctx.drawImage(panel, -pw / 2, -ph / 2, pw, ph); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(-pw / 2, -ph / 2, pw, ph); ctx.restore();
    top = Math.min(H - 375 * u - (R.jobs ? 64 * u : 0), H * 0.03 + ph + 20); }
  const extra = (R.jobs ? 64 * u : 0) + (R.notes && R.notes.length ? 20 * u * R.notes.length : 0);
  if (!R.won || R.gauntlet) top = Math.max(top - extra * 0.5, 8);
  top = Math.max(8, Math.min(top, H - (250 * u + extra + G.menu.length * 52 * u) - 6));
  plaque(cx - 250 * u, top, 500 * u, 232 * u + extra, { wood: '#6b3f2a' });
  let yy = top + 214 * u;
  if (R.jobs) { text('SIDE JOBS', cx, yy + 4 * u, 12 * u, '#7a3b3b'); R.jobs.forEach((j, k) => { const y = yy + 22 * u + k * 16 * u; const on = j.ok || j.had; ctx.fillStyle = on ? '#6f8a3a' : '#c9b9a3'; ctx.beginPath(); ctx.roundRect(cx - 156 * u, y - 6 * u, 12 * u, 12 * u, 3 * u); ctx.fill(); if (on) text('✓', cx - 150 * u, y + 1, 11 * u, '#fff8ec'); text(j.text + (j.ok && !j.had ? '  NEW!' : ''), cx - 136 * u, y + 1, 12 * u, on ? INK : '#8a7a6a', 'left', '800'); }); yy += 64 * u; }
  (R.notes || []).forEach((n, k) => text(n, cx, yy + 10 * u + k * 20 * u, 14 * u, '#b8452e'));
  if (G.newCard != null && SPR['card_' + G.newCard] && R.t > 0.8) { const im = SPR['card_' + G.newCard]; const ch = Math.min(220 * u, H * 0.4), cw = ch * im.width / im.height; const x = Math.min(W - cw - 12, cx + 262 * u); if (x > cx + 240 * u) { const k = Math.min(1, (R.t - 0.8) * 3); ctx.save(); ctx.translate(x + cw / 2, top + ch / 2 + 10 * u); ctx.rotate(0.06 - (1 - k) * 0.5); ctx.scale(k, k); ctx.drawImage(im, -cw / 2, -ch / 2, cw, ch); ctx.restore(); outlinedText('NEW CARD!', x + cw / 2, top + ch + 26 * u, 15 * u, '#f5c542'); } }
  text(R.gauntlet ? (R.won ? 'FORT BROKEN!' : 'THE GAUNTLET ENDS HERE') : R.won ? 'TOLL BROKEN!' : 'THE TROLLS HOLD THE BRIDGE', cx, top + 34 * u, (R.won ? 30 : 20) * u);
  ['CLEAR THE BRIDGE', 'ONE HERO TO SPARE', R.goal || 'BRIDGE CHALLENGE'].forEach((g, i) => { const y = top + 150 * u + i * 19 * u; star(ctx, cx - 150 * u, y, 7 * u, R.got && R.got[i] ? '#f5c542' : '#c9b9a3', 1.5); text(g, cx - 136 * u, y + 1, 13 * u, R.got && R.got[i] ? INK : '#8a7a6a', 'left', '800'); });
  acornIcon(cx + 150 * u, top + 168 * u, 12 * u); text('+' + (R.acorns || 0), cx + 168 * u, top + 169 * u, 15 * u, INK, 'left');
  for (let i = 0; i < 3; i++) { const appear = R.t - 0.4 - i * 0.35; const got = i < R.stars; const s = (got && appear > 0 ? Math.min(1, appear * 4) : 1) * 30 * u;
    if (got && appear > 0 && appear < 0.05 && R.shown <= i) { R.shown = i + 1; sfx('star'); }
    star(ctx, cx + (i - 1) * 80 * u, top + 92 * u - (i === 1 ? 10 * u : 0), s, got && appear > 0 ? '#f5c542' : '#c9b9a3', 3); }
  text('SCORE ' + R.score.toLocaleString('en-GB') + (R.bonus ? '   (SPARE HEROES +' + R.bonus.toLocaleString('en-GB') + ')' : ''), cx, top + 128 * u, 15 * u);
  drawResultTeam(R, cx, top, u); // v4.8: the team dances (or droops) beside the score card
  if (R.t > 0.6) drawMenu(G.menu, cx, top + 250 * u + extra, u * 0.9);
}
function drawTitle() {
  if (window.FSB) FSB.menu(); // full screen button, top right, while the title shows
  const key = SPR.title_key; // Bristle the mascot, hugging the acorn he won back (painted key art)
  if (key) { const k = Math.max(W / key.width, H / key.height) * (1.02 + Math.sin(G.t * 0.25) * 0.01); ctx.drawImage(key, (W - key.width * k) * 0.35, (H - key.height * k) * 0.7, key.width * k, key.height * k); }
  else if (SPR.bg_0) { const im = SPR.bg_0; const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) * 0.6, im.width * k, im.height * k); } else drawBackdrop(0, G.t * 0.6, 30);
  const u = Math.max(0.7, Math.min(1.3, Math.min(W, H) / 700));
  const gy = H * 0.84; if (!SPR.bg_0) { ctx.fillStyle = AREAS[0].near; ctx.fillRect(0, gy, W, H - gy); }
  if (!key) ['bristle', 'cobble', 'puff', 'wick'].forEach((ty, i) => { const r = 34 * u; const x = W / 2 + (i - 1.5) * 95 * u, y = gy - r - Math.abs(Math.sin(G.t * 3 + i * 0.8)) * 26 * u; ctx.save(); ctx.translate(x, y); drawHero(ctx, ty, r, G.t + i * 0.4, { idle: true }); ctx.restore(); });
  if (SPR.logo) { const lw = Math.min(W * 0.8, 640 * u), lh = lw * SPR.logo.height / SPR.logo.width; ctx.drawImage(SPR.logo, W / 2 - lw / 2, H * 0.06, lw, lh); }
  else { plaque(W / 2 - 290 * u, H * 0.08, 580 * u, 120 * u, { wood: '#7a4a2c', inner: '#f3e2c0' }); outlinedText('TOLL BREAKERS', W / 2, H * 0.08 + 62 * u, 62 * u, '#b8452e'); }
  outlinedText(key ? 'HELP BRISTLE WIN BACK HIS ACORNS FROM THE TOLL TROLLS' : 'BREAK THE TROLLS\' TOLL ON THE RIVER WEND', W / 2, H * 0.08 + 145 * u, 16 * u, '#fff8ec');
  if (!G.menu) { if (Math.sin(G.t * 4) > -0.3) outlinedText(IS_TOUCH ? 'TAP TO START' : 'PRESS A, SPACE OR CLICK', W / 2, H * 0.55, 24 * u, '#fff8ec'); }
  else drawMenu(G.menu, W / 2, H * 0.4, u);
  text(VERSION, W - 10, H - 12, 11, 'rgba(255,248,236,0.7)', 'right', '600');
}
const INTRO = [
  { im: 'intro_0', text: 'Long ago the River Wend ran free, and the hedge folk crossed its bridges whenever they pleased.' },
  { im: 'intro_1', text: 'Then the trolls came up out of the bogs, built toll forts on every bridge and charged a pocketful for each crossing.' },
  { im: 'intro_2', text: 'Old Tollmaw, the biggest troll of all, took the gate at the end of the river and called himself King of the Tolls.' },
  { im: 'intro_3', text: 'So the hedge folk cut a sling from the old forked oak. Bristle, Cobble, Puff and Wick are ready to fly.' },
];
function coverImage(im, zoom, panX) { const k = Math.max(W / im.width, H / im.height) * zoom; const w = im.width * k, h = im.height * k; ctx.drawImage(im, (W - w) / 2 + panX * (w - W) / 2, (H - h) / 2, w, h); return { x: (W - w) / 2, y: (H - h) / 2, w, h, k }; }
function drawIntro() {
  const u = Math.max(0.7, Math.min(1.3, Math.min(W, H) / 700)); const i = Math.min(G.introI || 0, INTRO.length - 1); const P = INTRO[i]; const t = G.introT2 || 0;
  if (t > 9 && G.introI < INTRO.length) { G.introI++; G.introT2 = 0; if (G.introI >= INTRO.length) { G.scene = 'title'; titleMenu(); } return; }
  const im = SPR[P.im] || SPR.bg_0; ctx.fillStyle = '#2a1828'; ctx.fillRect(0, 0, W, H);
  if (im) { ctx.globalAlpha = Math.min(1, t * 2); coverImage(im, 1.02 + t * 0.012, (i % 2 ? 1 : -1) * Math.min(1, t / 9) * 0.5); ctx.globalAlpha = 1; }
  const tw = Math.min(W - 30, 760 * u), th = 92 * u; plaque(W / 2 - tw / 2, H - th - 18 * u, tw, th, { inner: '#fff1d6' });
  wrapText(P.text, W / 2, H - th / 2 - 18 * u, tw - 40 * u, 18 * u);
  for (let k = 0; k < INTRO.length; k++) { ctx.beginPath(); ctx.arc(W / 2 + (k - (INTRO.length - 1) / 2) * 18 * u, H - th - 32 * u, 5 * u, 0, 7); ctx.fillStyle = k === i ? '#f5c542' : 'rgba(255,248,236,0.6)'; ctx.fill(); }
  outlinedText(IS_TOUCH ? 'TAP FOR NEXT' : (PAD.used ? 'A: NEXT   B: SKIP' : 'SPACE: NEXT   ESC: SKIP'), W - 16, 22 * u, 13 * u, '#fff8ec', 'right');
}
function wrapText(s, cx, cy, maxW, px) {
  ctx.font = font(px); const words = s.split(' '); const lines = []; let line = '';
  words.forEach((w) => { const tl = line ? line + ' ' + w : w; if (ctx.measureText(tl).width > maxW && line) { lines.push(line); line = w; } else line = tl; }); if (line) lines.push(line);
  lines.forEach((l, k) => text(l, cx, cy + (k - (lines.length - 1) / 2) * px * 1.25, px));
}
function acornIcon(x, y, r) { const im = SPR.acorn; if (im) { ctx.drawImage(im, x - r, y - r, r * 2, r * 2); return; } ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#e0a83a'; ctx.fill(); ctx.lineWidth = Math.max(1, r * 0.15); ctx.strokeStyle = INK; ctx.stroke(); }
// bridge spots on the painted river map (fractions of the picture), left to right in four areas
const MAP_PTS = [[0.0538, 0.4818], [0.1258, 0.5087], [0.2000, 0.5680], [0.3053, 0.5141], [0.3780, 0.5343], [0.4538, 0.5707], [0.5576, 0.4805], [0.6258, 0.4643], [0.6924, 0.5141], [0.7864, 0.5760], [0.8712, 0.5316], [0.9432, 0.5047]]; // the twelve painted bridges
function mapNodes() {
  const n = LEVELS.length; const pts = [];
  if (MAP_PTS && G.mapRect) { const R = G.mapRect; return MAP_PTS.slice(0, n).map((p) => [R.x + p[0] * R.w, R.y + p[1] * R.h]); }
  for (let i = 0; i < n; i++) { const k = i / (n - 1); pts.push([W * (0.08 + 0.84 * k), H * (0.55 + Math.sin(k * Math.PI * 2.6) * 0.16)]); } return pts;
}
function mapPoint(pts, f) { const i = Math.floor(f), k = f - i; const a = pts[clamp(i, 0, pts.length - 1)], b = pts[clamp(i + 1, 0, pts.length - 1)]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
function drawMap() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700));
  if (SPR.map) { const im = SPR.map; const kc = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * kc) / 2, (H - im.height * kc) / 2, im.width * kc, im.height * kc); ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.fillRect(0, 0, W, H); // whole map always in view, the same map dimmed behind it
    const k = Math.min(W / im.width, H / im.height) * 1.0; const w = im.width * k, h = im.height * k; G.mapRect = { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
  else { G.mapRect = null; ctx.fillStyle = '#efdcb6'; ctx.fillRect(0, 0, W, H); const R = rng(5); paintDabs(ctx, R, 0, 0, W, H, '#d9bf8f', 300, 60); paintDabs(ctx, R, 0, 0, W, H, '#fff3da', 200, 50); }
  const pts = mapNodes(); const RA = AREAS.slice(0, 4); const n = RA.length; const tM = G.t;
  const f = G.walk ? lerp(G.walk.from, G.walk.to, ease(Math.min(1, G.walk.t))) : G.mapSel; const lead = mapPoint(pts, clamp(f, 0, pts.length - 1));
  const P = muRiverPage(pts, u); P.lead = [lead[0], lead[1] - 30 * u];
  mgCamBegin(P); if (G.mapRect && SPR.map) ctx.drawImage(SPR.map, G.mapRect.x, G.mapRect.y, G.mapRect.w, G.mapRect.h); // v4.9: phones zoom in on the party (mapguide.js)
  if (G.mapRect && SPR.map) { if (!G.mapChecked) { G.mapChecked = true; mapUnlockCheck(); if (G.selT == null) { G.selT = G.t; G.selFor = G.mapSel; } } mapWater(tM); mapLandmarks(tM); mapWeather(tM); }
  muSky(P); muLight(P); muRoads(P); muLanterns(P); muStuff(P); // v4.7 map life (mapui.js)
  if (!SPR.map) {
    RA.forEach((A, i) => { ctx.fillStyle = A.hill; ctx.globalAlpha = 0.14; ctx.fillRect(W * (0.02 + i * 0.24), H * 0.18, W * 0.235, H * 0.74); ctx.globalAlpha = 1; });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, pts[0][1] + 40 * u); pts.forEach((p) => ctx.lineTo(p[0], p[1] + 40 * u)); ctx.lineTo(W, pts[pts.length - 1][1] + 40 * u);
    ctx.strokeStyle = INK; ctx.lineWidth = 26 * u; ctx.stroke(); ctx.strokeStyle = '#8fa6c8'; ctx.lineWidth = 20 * u; ctx.stroke();
  }
  muSigns(P); mgGates(P); mgExitSign(P); muStopsUnder(P); // area signposts with stars got, glowing stops, the beacon on the next bridge
  // the road between bridges
  if (!SPR.map) { ctx.setLineDash([8 * u, 10 * u]); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = 'rgba(90,49,40,0.85)'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]); }
  pts.forEach((p, i) => {
    const open = unlocked(i), sel = i === G.mapSel, done = (SAVE.stars[i] || 0) > 0; const r = (sel ? 30 : 24) * u;
    if (sel) { ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 0.5, r * 1.5, r * 0.6, 0, 0, 7); ctx.fillStyle = 'rgba(245,197,66,0.45)'; ctx.fill(); }
    const sb = sel ? mapSignBounce(i) : 1; ctx.save(); ctx.translate(p[0], p[1] + r * 0.4); ctx.scale(2 - sb, sb); ctx.translate(-p[0], -p[1] - r * 0.4);
    if (done && SPR.sign_broken_l && SPR.sign_broken_r) { // the toll sign lies snapped in two
      const a = SPR.sign_broken_l, b = SPR.sign_broken_r, w = r * 1.3; ctx.save(); ctx.translate(p[0] - w * 0.45, p[1]); ctx.rotate(-0.35); ctx.drawImage(a, -w / 2, -w * a.height / a.width / 2, w, w * a.height / a.width); ctx.restore(); ctx.save(); ctx.translate(p[0] + w * 0.5, p[1] + 3 * u); ctx.rotate(0.3); ctx.drawImage(b, -w / 2, -w * b.height / b.width / 2, w, w * b.height / b.width); ctx.restore();
    } else if (SPR.sign) { const im = SPR.sign, w = r * 2.3, h = w * im.height / im.width; if (!open) { ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(1)'; } ctx.drawImage(im, p[0] - w / 2, p[1] - h * 0.6, w, h); ctx.filter = 'none'; ctx.globalAlpha = 1; if (LEVELS[i].boss && open) { const c = SPR.crown; if (c) { const cw = r * 1.3; ctx.drawImage(c, p[0] - cw / 2, p[1] - h * 0.6 - cw * 0.5, cw, cw * c.height / c.width); } } }
    else { blob(ctx, p[0], p[1], r, r, open ? (LEVELS[i].boss ? '#a0452e' : '#b8763d') : '#9a929e', 3); }
    ctx.restore(); if (!open && !SPR.map_lock) outlinedText('?', p[0], p[1], 20 * u, '#fff8ec');
    const st = SAVE.stars[i] || 0; for (let s2 = 0; s2 < 3; s2++) star(ctx, p[0] + (s2 - 1) * 16 * u, p[1] + r + 12 * u, 7 * u, s2 < st ? '#f5c542' : '#d8c8b0', 1.5);
    if (SAVE.par[i] && SPR.medal_3) { const im = SPR.medal_3, mh = 16 * u; ctx.drawImage(im, p[0] + 26 * u, p[1] + r + 4 * u, mh * im.width / im.height, mh); }
    drawRetaken(p, i, u, r);
    if (!G.shop) G.buttons.push({ id: 'node' + i, x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, fn: () => { if (!open && gateFor(i) && (SAVE.stars[i - 1] || 0) > 0) { G.gateMsg = 2.5; sfx('back'); return; } if (!open) { mgLocked(i); return; } if (G.walk) return; if (G.mapSel === i) mapPress('a'); else { mapWalk(i); sfx('tick'); } } });
  });
  // star gates on the road into each new area
  Object.keys(GATES).forEach((gi) => { gi = +gi; const need = gateFor(gi); const a = pts[gi - 1], b = pts[gi]; if (!a || !b) return; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; const im = SPR.gate_star; if (!im) return;
    const h = (need ? 46 : 34) * u, w = h * im.width / im.height; ctx.save(); if (!need) { ctx.globalAlpha = 0.55; ctx.translate(x, y); ctx.rotate(-0.4); ctx.drawImage(im, -w / 2, -h / 2, w, h); } else { ctx.drawImage(im, x - w / 2, y - h * 0.75, w, h); } ctx.restore();
    if (need) { star(ctx, x - 14 * u, y + 14 * u, 8 * u, '#f5c542', 1.5); outlinedText(totalStars() + '/' + need, x + 6 * u, y + 15 * u, 13 * u, '#fff8ec', 'left'); } });
  if (G.gateMsg > 0) { G.gateMsg -= 1 / 60; const need = gateFor(G.mapSel + 1); if (need) { plaque(W / 2 - 230 * u, H * 0.2, 460 * u, 58 * u, { inner: '#fff1d6' }); text('THE STAR GATE IS LOCKED', W / 2, H * 0.2 + 20 * u, 17 * u); text('YOU NEED ' + need + ' STARS (YOU HAVE ' + totalStars() + '). WIN MORE STARS ON THE BRIDGES', W / 2, H * 0.2 + 42 * u, 11 * u, '#7a3b3b', 'center', '800', 440 * u); } }
  muStopsOver(P);
  if (G.mapRect && SPR.map) mapFoes(tM, pts);
  // the heroes walk the road together to the chosen bridge
  const team = ['bristle', 'cobble', 'puff', 'wick'].concat((SAVE.stars[5] || 0) > 0 || G.mapSel >= 6 ? ['thistle'] : []);
  const dir = G.walk && G.walk.to < G.walk.from ? -1 : 1;
  const cheer = G.arriveT != null && G.t - G.arriveT < 1.3;
  team.slice().reverse().forEach((ty, j0) => { const j = team.length - 1 - j0; if (ty === 'thistle' && !G.walk) { // Thistle circles over the team while it waits
      const a = G.t * 1.4; ctx.save(); ctx.translate(lead[0] + Math.cos(a) * 46 * u, lead[1] - 78 * u + Math.sin(a) * 12 * u); if (-Math.sin(a) < 0) ctx.scale(-1, 1); drawHero(ctx, ty, 12 * u, G.t, { fly: true }); ctx.restore(); return; }
    const q = mapPoint(pts, clamp(f - dir * j * 0.16, 0, pts.length - 1)); const hop = cheer && !G.walk ? Math.abs(Math.sin((G.t - G.arriveT) * 9 + j)) * 8 * u : 0; muHero(ty, q[0] - dir * j * 4 * u, q[1] - 30 * u - hop, (j ? 13 : 16) * u, !!G.walk, j === 0, j, dir < 0, cheer && j % 2 === 0); });
  muArrive(P, !!G.walk); muPops(u);
  if (G.mapRect && SPR.map) { mapGeese(tM); mapFrame(tM); mapUnlockDraw(u, pts); mapStarsDraw(u); }
  mgCamEnd(); if (G.mapRect && SPR.map) mapPreview(u, MG.T ? pts.map(mgPt) : pts); // the card is drawn at screen size beside the (zoomed) stop
  mgWith(() => muNextFlag(P, u, G.t)); // on top of the preview card: the next bridge must always be findable
  // top bar: title, acorns, back
  plaque(W / 2 - 250 * u, 16, 500 * u, 52 * u, { wood: '#6b3f2a' }); text('THE RIVER WEND', W / 2, 16 + 27 * u, 24 * u);
  acornIcon(12 + 56 * u + 26 * u, 12 + 28 * u, 15 * u); outlinedText(String(SAVE.acorns || 0), 12 + 56 * u + 46 * u, 13 + 28 * u, 18 * u, '#fff8ec', 'left');
  const lv = LEVELS[G.mapSel]; const k2 = todayKey(); plaque(W / 2 - 260 * u, H - 82 * u, 520 * u, 66 * u);
  text(lv.name.toUpperCase() + (SAVE.best[G.mapSel] ? '   BEST ' + SAVE.best[G.mapSel].toLocaleString('en-GB') : ''), W / 2, H - 62 * u, 17 * u, INK, 'center', '800', 490 * u);
  text(lv.goal ? '3RD STAR: ' + GOALS[lv.goal.k](lv.goal) : '', W / 2, H - 42 * u, 12 * u, '#7a3b3b', 'center', '800', 490 * u);
  text(IS_TOUCH ? 'TAP A BRIDGE, TAP AGAIN TO PLAY' : PAD.used ? 'A: PLAY  X: SHOP  Y: DAILY  LB: WEEKLY  RB: GAUNTLET  MENU: COTTAGE' : 'SPACE: PLAY  R: SHOP  Z: DAILY  Q: WEEKLY  E: GAUNTLET  P: COTTAGE', W / 2, H - 25 * u, 11 * u, '#5a3150', 'center', '800', 490 * u);
  arcadeButton('mapback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => mapPress('b'));
  const bs = Math.round(64 * u);
  arcadeButton('shop', W - bs - 12, H - bs * 2 - 34 * u, bs, 'orange', (k) => acornIcon(0, 0, k * 1.2), () => mapPress('x')); outlinedText('SHOP', W - bs / 2 - 12, H - bs - 26 * u, 12 * u, '#fff8ec');
  arcadeButton('daily', W - bs - 12, H - bs - 14 * u, bs, 'green', (k) => star(ctx, 0, 0, k * 1.15, '#fff8ec', 0), () => mapPress('y')); outlinedText('DAILY' + (SAVE.daily && SAVE.daily[k2] ? ' ' + SAVE.daily[k2].toLocaleString('en-GB') : ''), W - bs / 2 - 12, H - 6 * u - 4, 12 * u, '#fff8ec');
  const by = H - bs - 14 * u; const lx = 12;
  arcadeButton('weekly', lx, by - (bs + 20 * u) * 2, bs, 'red', imgIcon('ic_weekly'), () => mapPress('lb')); outlinedText('WEEKLY' + (SAVE.weekly[weekKey().key] ? ' ✓' : ''), lx + bs / 2, by - (bs + 20 * u) * 2 + bs + 8 * u, 12 * u, '#fff8ec');
  arcadeButton('gauntlet', lx, by - (bs + 20 * u), bs, 'orange', imgIcon('ic_gauntlet'), () => mapPress('rb')); outlinedText('GAUNTLET' + (SAVE.gauntlet.n ? ' ' + SAVE.gauntlet.n : ''), lx + bs / 2, by - (bs + 20 * u) + bs + 8 * u, 12 * u, '#fff8ec');
  if (!SAVE.weekly[weekKey().key]) { const pk = (G.t * 0.8) % 1; ctx.strokeStyle = 'rgba(245,197,66,' + (1 - pk) * 0.8 + ')'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(lx + bs / 2, by - (bs + 20 * u) * 2 + bs / 2, bs * (0.5 + pk * 0.3), 0, 7); ctx.stroke(); }
  arcadeButton('cottage', lx, by, bs, 'green', imgIcon('ic_cottage'), () => mapPress('start')); mapButtonLife(u, G.t, bs, lx, by); outlinedText('COTTAGE', lx + bs / 2, by + bs + 8 * u, 12 * u, '#fff8ec');
  outlinedText(totalStars() + ' / ' + LEVELS.length * 3, W - 64 * u, 40 * u, 17 * u, '#fff8ec', 'right'); star(ctx, W - 40 * u, 39 * u, 12 * u, '#f5c542', 2);
  drawWendSign(u); drawQuickSign(u);
  drawRetakeMsg(u); mgProgress(P, u, 1); mgAreaBanner(P, u); mgToast(u);
  if (G.shop) drawShop(u); else { mgTourCheck(P); mgTourDraw(P, u); }
}
function drawShop(u) {
  ctx.fillStyle = 'rgba(40,16,40,0.6)'; ctx.fillRect(0, 0, W, H); G.buttons = [];
  const im = SPR.shop; let top = H * 0.1; let mu = u * 0.92; const bot = G.shopTab === 'up' ? 74 * u : 30 * u;
  let ph = Math.min(H * 0.38, 300 * u, H - G.menu.length * 58 * mu - 62 * u - bot - H * 0.04 - 10 * u); // the cart picture shrinks (or goes) so the list always fits
  if (ph < 70 * u) { ph = 0; mu = Math.min(mu, (H - 8 - 62 * u - bot) / (G.menu.length * 58)); }
  if (im && ph) { const h = ph, w = h * im.width / im.height; ctx.drawImage(im, W / 2 - w / 2, H * 0.04, w, h); top = H * 0.04 + h + 10 * u; } else if (im) top = 8;
  else { plaque(W / 2 - 200 * u, top, 400 * u, 56 * u, { wood: '#6b3f2a' }); text('THE PEDLAR\'S CART', W / 2, top + 28 * u, 22 * u); top += 70 * u; }
  if (!ph) { ctx.fillStyle = 'rgba(40,16,40,0.8)'; ctx.fillRect(0, 0, W, top + 30 * u); } // long hero list: no room for the cart, so shade the map title behind the acorn count
  acornIcon(W / 2 - 60 * u, top + 12 * u, 14 * u); outlinedText(String(SAVE.acorns || 0) + ' ACORNS', W / 2 - 40 * u, top + 13 * u, 17 * u, '#fff8ec', 'left');
  if (G.shopMsg) outlinedText(G.shopMsg, W / 2, top + 40 * u, 13 * u, '#f5c542');
  drawMenu(G.menu, W / 2, top + 62 * u, mu);
  if (G.shopTab === 'up') { Object.keys(SIM.UPGRADES).forEach((h, k) => { const y = top + 62 * u + k * 58 * mu; const l = SAVE.up[h] || 0; ctx.save(); ctx.translate(W / 2 - 160 * mu - 8 * u, y + 24 * mu); drawHero(ctx, h, 17 * mu, G.t + k, { idle: true, hat: null }); ctx.restore(); if (l && SPR['medal_' + l]) { const im = SPR['medal_' + l]; const hh = 40 * mu; ctx.drawImage(im, W / 2 + 150 * mu, y + 2 * mu, hh * im.width / im.height, hh); } });
    const h = Object.keys(SIM.UPGRADES)[G.sel]; if (h) { const l = SAVE.up[h] || 0; plaque(W / 2 - 240 * u, H - 64 * u, 480 * u, 50 * u, { inner: '#fff1d6' }); text(l >= 3 ? SIM.HERO[h].name + ' IS FULLY UPGRADED' : 'NEXT FOR ' + SIM.HERO[h].name + ': ' + SIM.UPGRADES[h][l], W / 2, H - 46 * u, 13 * u, INK, 'center', '800', 460 * u); text('BRONZE, SILVER, THEN GOLD. UPGRADES ARE FOR KEEPS', W / 2, H - 28 * u, 11 * u, '#7a3b3b'); }
    if (SPR.ic_upgrade) { const im = SPR.ic_upgrade, hh = 70 * u; ctx.drawImage(im, W / 2 + 170 * u, top - 20 * u, hh * im.width / im.height, hh); }
    return; }
  text('BOOSTS LAST FOR ONE BRIDGE', W / 2, Math.min(H - 10 * u, top + 62 * u + G.menu.length * 58 * mu + 4 * u), 12 * u, '#fff1d6');
}
// ---------- pick your team (from Tollmaw's Gate on, and the weekly challenge) ----------
function openTeam(i) { G.teamFor = i; const lv = levelAt(i); G.team = lv.heroes.slice(); G.teamSel = 0; G.scene = 'team'; G.menu = null; sfx('tick'); }
function teamCycle(k, d) { const pool = heroPool().filter((h) => !(levelAt(G.teamFor).twist === 'nocobble' && h === 'cobble')); const j = pool.indexOf(G.team[k]); G.team[k] = pool[(j + d + pool.length) % pool.length]; sfx('hop'); }
function teamPress(btn) {
  const n = G.team.length;
  if (btn === 'left') { G.teamSel = (G.teamSel + n) % (n + 1); sfx('tick'); }
  else if (btn === 'right') { G.teamSel = (G.teamSel + 1) % (n + 1); sfx('tick'); }
  else if (btn === 'up' || btn === 'down') { if (G.teamSel < n) teamCycle(G.teamSel, btn === 'up' ? 1 : -1); }
  else if (btn === 'a') { if (G.teamSel < n) teamCycle(G.teamSel, 1); else { sfx('chime'); startLevel(G.teamFor, G.team.slice()); } }
  else if (btn === 'x') { G.team = levelAt(G.teamFor).heroes.slice(); sfx('tick'); }
  else if (btn === 'y' || btn === 'start') { sfx('chime'); startLevel(G.teamFor, G.team.slice()); }
  else if (btn === 'b') { G.scene = 'map'; sfx('back'); }
}
function dimCover(im, a) { if (im) { const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); } else { ctx.fillStyle = '#3a1f3d'; ctx.fillRect(0, 0, W, H); } ctx.fillStyle = 'rgba(40,16,40,' + a + ')'; ctx.fillRect(0, 0, W, H); }
function drawTeam() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); const lv = levelAt(G.teamFor); dimCover(SPR.map, 0.55);
  plaque(W / 2 - 260 * u, 18, 520 * u, 60 * u, { wood: '#6b3f2a' }); text('PICK YOUR TEAM', W / 2, 18 + 22 * u, 24 * u); text(lv.name.toUpperCase() + (G.teamFor === WEEKLY ? '   ' + (TWIST[lv.twist] || '') : ''), W / 2, 18 + 46 * u, 12 * u, '#7a3b3b', 'center', '800', 500 * u);
  if (SPR.ic_team) { const im = SPR.ic_team, h = 70 * u; ctx.drawImage(im, W / 2 - 330 * u, 10, h * im.width / im.height, h); }
  const n = G.team.length; const slot = Math.min(150 * u, (W - 40) / n); const x0 = W / 2 - slot * n / 2; const cy = H * 0.47;
  G.team.forEach((ty, k) => { const x = x0 + slot * (k + 0.5); const sel = k === G.teamSel;
    plaque(x - slot * 0.44, cy - 95 * u, slot * 0.88, 190 * u, { sel, inner: '#f6ead0' });
    outlinedText(String(k + 1), x - slot * 0.32, cy - 76 * u, 14 * u, '#fff8ec');
    ctx.save(); ctx.translate(x, cy + 6 * u); drawHero(ctx, ty, 36 * u, G.t + k * 0.4, { idle: true }); ctx.restore();
    text(SIM.HERO[ty].name, x, cy + 60 * u, 14 * u); const lvU = SAVE.up[ty] || 0; if (lvU && SPR['medal_' + lvU]) { const im = SPR['medal_' + lvU]; const h = 30 * u; ctx.drawImage(im, x + slot * 0.2, cy - 88 * u, h * im.width / im.height, h); }
    text('▲', x, cy - 112 * u, 16 * u, '#fff1d6'); text('▼', x, cy + 110 * u, 16 * u, '#fff1d6');
    G.buttons.push({ id: 'slot' + k, x: x - slot * 0.44, y: cy - 95 * u, w: slot * 0.88, h: 190 * u, fn: () => { G.teamSel = k; teamCycle(k, 1); } }); });
  { const tt = heroTip(G.team[Math.min(G.teamSel, n - 1)]); text(tt[0], W / 2, cy + 132 * u, 15 * u, '#fff1d6', 'center', '800', W - 30); if (tt[1]) text(tt[1], W / 2, cy + 152 * u, 13 * u, '#f3e2c0', 'center', '700', W - 30); }
  const bw = 220 * u, bh = 50 * u, by = H - bh - 26 * u;
  plaque(W / 2 + 10 * u, by, bw, bh, { sel: G.teamSel === n }); text('SET OFF!', W / 2 + 10 * u + bw / 2, by + bh / 2, 20 * u); G.buttons.push({ id: 'go', x: W / 2 + 10 * u, y: by, w: bw, h: bh, fn: () => { G.teamSel = n; teamPress('a'); } });
  plaque(W / 2 - 10 * u - bw, by, bw, bh); text('SUGGESTED TEAM', W / 2 - 10 * u - bw / 2, by + bh / 2, 15 * u); G.buttons.push({ id: 'sug', x: W / 2 - 10 * u - bw, y: by, w: bw, h: bh, fn: () => teamPress('x') });
  text(IS_TOUCH ? 'TAP A HERO TO SWAP THEM' : PAD.used ? 'D-PAD: PICK AND SWAP   Y: SET OFF   X: SUGGESTED   B: BACK' : 'ARROWS: PICK AND SWAP   Z: SET OFF   R: SUGGESTED   ESC: BACK', W / 2, by - 16 * u, 12 * u, '#fff1d6');
  arcadeButton('teamback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => teamPress('b'));
}
// ---------- the cottage: trophies, hats and the card book ----------
const SHELF = [[0.32, 0.28], [0.485, 0.28], [0.65, 0.28], [0.32, 0.442], [0.485, 0.442], [0.65, 0.442], [0.32, 0.602], [0.485, 0.602], [0.65, 0.602]]; // trophy spots on the painted shelves (fractions of the picture)
function cottageMenu() { return G.cotTab === 'hats' ? ['NO HAT'].concat(HATS.map((h) => SAVE.hats.includes(h.k) ? h.name : '??? (FIND IT IN A CHEST)')).concat(['DONE']) : ['CARD BOOK  (' + LEVELS.filter((l, i) => cardWon(i)).length + '/12)', 'BOUNTY BOARD  (' + bounties().list.filter((it) => it.have >= it.n).length + '/3)', 'HERO MASTERY', 'HATS  (' + SAVE.hats.length + '/6)', 'BACK TO THE MAP']; }
function openCottage() { G.scene = 'cottage'; G.cotTab = null; G.menu = cottageMenu(); G.sel = 0; G.trophySel = -1; }
function cottagePress(btn) { if (btn === 'b' || btn === 'start') { if (G.cotTab) { G.cotTab = null; G.menu = cottageMenu(); G.sel = 0; sfx('back'); } else { G.scene = 'map'; G.menu = null; sfx('back'); } return; } menuPress(btn); }
function cottagePick(item) {
  if (G.cotTab === 'hats') { if (item === 'DONE') { G.cotTab = null; G.menu = cottageMenu(); G.sel = 3; return; } const h = item === 'NO HAT' ? null : HATS.find((x) => x.name === item); if (item !== 'NO HAT' && !h) { sfx('back'); return; } SAVE.hat = h ? h.k : null; HAT_ON = SAVE.hat; save(); return; }
  if (item.startsWith('CARD BOOK')) { G.scene = 'book'; G.bookSel = 0; G.bookZoom = null; G.menu = null; }
  else if (item.startsWith('BOUNTY')) { G.scene = 'board'; G.menu = null; sfx('tick'); }
  else if (item.startsWith('HERO MASTERY')) { G.scene = 'mastery'; G.menu = null; sfx('tick'); }
  else if (item.startsWith('HATS')) { G.cotTab = 'hats'; G.menu = cottageMenu(); G.sel = Math.max(0, HATS.findIndex((h) => h.k === SAVE.hat) + 1); }
  else { G.scene = 'map'; G.menu = null; }
}
function drawCottage() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); const im = SPR.cottage;
  let R = { x: 0, y: 0, w: W, h: H };
  if (im) { const k = Math.max(W / im.width, H / im.height); const w = im.width * k, h = im.height * k; R = { x: (W - w) / 2, y: (H - h) / 2, w, h }; ctx.drawImage(im, R.x, R.y, w, h); } else { ctx.fillStyle = '#5a3828'; ctx.fillRect(0, 0, W, H); }
  // trophies sit on the shelves; ones not won yet are dark outlines
  let tip = null;
  TROPHIES.forEach((T, k) => { const p = SHELF[k]; const t = SPR[T.im]; if (!t) return; const h = Math.min(R.h * 0.14, R.w * 0.09), w = h * t.width / t.height; const x = R.x + p[0] * R.w, y = R.y + p[1] * R.h; const ok = T.ok();
    if (!ok) { ctx.save(); ctx.globalAlpha = 0.35; ctx.filter = 'brightness(0)'; } ctx.drawImage(t, x - w / 2, y - h + 2, w, h); if (!ok) ctx.restore();
    G.buttons.push({ id: 'tr' + k, x: x - w / 2, y: y - h, w, h, fn: () => { G.trophySel = k; sfx('tick'); } });
    if (G.trophySel === k) tip = { x, y: y - h - 8 * u, T, ok }; });
  if (tip) { const tw = 300 * u; plaque(clamp(tip.x - tw / 2, 8, W - tw - 8), tip.y - 50 * u, tw, 48 * u, { inner: '#fff1d6' }); text((tip.ok ? '' : 'LOCKED: ') + tip.T.name, clamp(tip.x, tw / 2 + 8, W - tw / 2 - 8), tip.y - 34 * u, 13 * u, INK, 'center', '800', tw - 20); text(tip.T.how, clamp(tip.x, tw / 2 + 8, W - tw / 2 - 8), tip.y - 16 * u, 11 * u, '#7a3b3b', 'center', '800', tw - 20); }
  // the team on the rug, wearing the chosen hat
  const team = heroPool(); team.forEach((ty, j) => { const x = W / 2 + (j - (team.length - 1) / 2) * 62 * u, y = R.y + R.h * 0.86; ctx.save(); ctx.translate(x, y - 22 * u - Math.abs(Math.sin(G.t * 2.5 + j)) * 4 * u); drawHero(ctx, ty, 24 * u, G.t + j * 0.3, { idle: true }); ctx.restore(); });
  plaque(W / 2 - 230 * u, 14, 460 * u, 52 * u, { wood: '#6b3f2a' }); text('THE HEDGE FOLK\'S COTTAGE', W / 2, 14 + 26 * u, 21 * u);
  text(TROPHIES.filter((T) => T.ok()).length + ' / ' + TROPHIES.length + ' TROPHIES   (TAP ONE TO SEE HOW TO WIN IT)', W / 2, 14 + 66 * u, 12 * u, '#fff1d6');
  if (G.cotTab === 'hats') { ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.fillRect(0, 0, W, H); drawMenu(G.menu, W / 2, H * 0.2, u * 0.85, 'HATS FOR THE TEAM'); G.menu.forEach((it, k) => { const h = k > 0 && k <= HATS.length && SAVE.hats.includes(HATS[k - 1].k) ? SPR['hat_' + HATS[k - 1].k] : null; if (h) { const hh = 34 * u, hw = hh * h.width / h.height; ctx.drawImage(h, W / 2 - 150 * u * 0.85 - hw - 10 * u, H * 0.2 + k * 58 * u * 0.85 + 4 * u, hw, hh); } if ((k === 0 && !SAVE.hat) || (k > 0 && k <= HATS.length && SAVE.hat === HATS[k - 1].k)) text('✓', W / 2 + 150 * u * 0.85 + 16 * u, H * 0.2 + k * 58 * u * 0.85 + 20 * u, 20 * u, '#f5c542'); }); }
  else drawMenu(G.menu, W * 0.17, H * 0.32, u * 0.8);
  arcadeButton('cotback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => cottagePress('b'));
}
// ---------- the card book ----------
function bookPress(btn) {
  if (G.bookZoom != null) { if (btn === 'b' || btn === 'a') { G.bookZoom = null; sfx('back'); } return; }
  if (btn === 'left') G.bookSel = (G.bookSel + 11) % 12; else if (btn === 'right') G.bookSel = (G.bookSel + 1) % 12; else if (btn === 'up' || btn === 'down') G.bookSel = (G.bookSel + 6) % 12;
  else if (btn === 'a') { G.bookZoom = G.bookSel; G.cardsSeen = true; SAVE.cardsSeen[G.bookSel] = true; save(); sfx('chime'); return; }
  else if (btn === 'b') { openCottage(); G.sel = 0; sfx('back'); return; } else return; sfx('tick');
}
function drawCard(i, x, y, w, h, big) {
  const won = cardWon(i); const im = won ? SPR['card_' + i] : SPR.card_back;
  ctx.save(); if (im) { const k = Math.min(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; const ix = x + (w - iw) / 2, iy = y + (h - ih) / 2; ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.roundRect(ix + 4, iy + 5, iw, ih, iw * 0.06); ctx.fill(); ctx.drawImage(im, ix, iy, iw, ih); } else { plaque(x, y, w, h); } ctx.restore();
  if (!won && !big) { const m = SAVE.jobs[i] || 0; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + w / 2 + (k - 1) * w * 0.2, y + h * 0.88, w * 0.06, 0, 7); ctx.fillStyle = m & (1 << k) ? '#f5c542' : 'rgba(255,248,236,0.35)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); } }
}
function drawBook() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); dimCover(SPR.cottage, 0.6);
  plaque(W / 2 - 230 * u, 14, 460 * u, 52 * u, { wood: '#6b3f2a' }); text('THE CARD BOOK', W / 2, 14 + 26 * u, 22 * u);
  if (SPR.ic_book) { const im = SPR.ic_book, h = 64 * u; ctx.drawImage(im, W / 2 - 300 * u, 8, h * im.width / im.height, h); }
  const ch = Math.min((H - 190 * u) / 2.15, (W - 60 - 75 * u) / 6 / 0.84), cw = ch * 0.84; const gx = W / 2 - (cw * 6 + 14 * u * 5) / 2, gy = 90 * u;
  for (let i = 0; i < 12; i++) { const c = i % 6, r = Math.floor(i / 6); const x = gx + c * (cw + 14 * u), y = gy + r * (ch + 30 * u);
    if (i === G.bookSel) { ctx.lineWidth = 4; ctx.strokeStyle = '#f5c542'; ctx.strokeRect(x - 5, y - 5, cw + 10, ch + 10); }
    drawCard(i, x, y, cw, ch); text(cardWon(i) ? CARDS[i].toUpperCase() : 'BRIDGE ' + (Math.floor(i / 3) + 1) + '-' + (i % 3 + 1), x + cw / 2, y + ch + 13 * u, 10.5 * u, '#fff1d6', 'center', '800', cw + 10);
    G.buttons.push({ id: 'card' + i, x, y, w: cw, h: ch, fn: () => { G.bookSel = i; bookPress('a'); } }); }
  text(IS_TOUCH ? 'TAP A CARD' : 'ARROWS: CHOOSE   SPACE: LOOK   ESC: BACK', W / 2, H - 16 * u, 12 * u, '#fff1d6');
  if (G.bookZoom != null) { const i = G.bookZoom; ctx.fillStyle = 'rgba(40,16,40,0.7)'; ctx.fillRect(0, 0, W, H); const h = Math.min(H * 0.62, (W * 0.5) / 0.84), w = h * 0.84; const x = W / 2 - w / 2, y = H * 0.05; drawCard(i, x, y, w, h, true);
    const lv = LEVELS[i]; plaque(W / 2 - 250 * u, y + h + 10 * u, 500 * u, 104 * u, { inner: '#fff1d6' }); text(cardWon(i) ? CARDS[i].toUpperCase() : lv.name.toUpperCase() + ': SIDE JOBS', W / 2, y + h + 30 * u, 16 * u);
    lv.jobs.forEach((j, k) => { const ok = (SAVE.jobs[i] || 0) & (1 << k); text((ok ? '✓  ' : '○  ') + JOB_TEXT[j.k](j), W / 2, y + h + 54 * u + k * 19 * u, 13 * u, ok ? '#4f6a2a' : '#8a7a6a', 'center', '800', 480 * u); });
    G.buttons = [{ id: 'zoom', x: 0, y: 0, w: W, h: H, fn: () => bookPress('b') }]; }
  arcadeButton('bookback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => bookPress('b'));
}
function imgIcon(name) { return (k) => { const im = SPR[name]; if (!im) return; const h = k * 2.6, w = h * im.width / im.height; ctx.drawImage(im, -w / 2, -h / 2, w, h); }; }
// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  pollPad(dt); if (navigator.getGamepads && [...(globalThis.TrocaderoPad?.read() ?? navigator.getGamepads())].some((p) => p && p.connected)) PAD.used = true;
  if (G.scene === 'play' && !G.paused) { aimHeld(dt); for (let i = 0; i < (G.turbo || 1); i++) { updatePlay(G.turbo ? 1 / 60 : dt); updateFx(dt); } if (G.banner) G.banner.t += dt; if (G.hint > 0 && G.S.state !== 'aim') G.hint -= dt; }
  if (G.scene === 'intro') G.introT2 = (G.introT2 || 0) + dt;
  if (G.scene === 'replay') { updateReplay(dt); if (G.banner) G.banner.t += dt; }
  if (G.walk) { G.walk.t += dt * 1.6; if (G.walk.t >= 1) { G.walk = null; G.arriveT = G.t; G.selT = G.t; G.selFor = G.mapSel; } }
  render();
  requestAnimationFrame(frame);
}
function render() {
  G.buttons = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.scene === 'title') { drawTitle(); filmPass(); return; }
  if (G.scene === 'map') { muTick(); const sh = muShakeBegin(); drawMap(); if (sh) ctx.restore(); filmPass(); return; }
  if (G.scene === 'wend') { muTick(); const sh = muShakeBegin(); drawWend(); if (sh) ctx.restore(); filmPass(); return; }
  if (G.scene === 'quick') { drawQuick(); filmPass(); return; }
  if (G.scene === 'intro') { drawIntro(); filmPass(); return; }
  if (G.scene === 'team') { drawTeam(); filmPass(); return; }
  if (G.scene === 'cottage') { drawCottage(); filmPass(); return; }
  if (G.scene === 'book') { drawBook(); filmPass(); return; }
  if (G.scene === 'fork') { drawFork(); filmPass(); return; }
  if (G.scene === 'board') { drawBoard(); filmPass(); return; }
  if (G.scene === 'mastery') { drawMastery(); filmPass(); return; }
  if (G.scene === 'replay' && G.rp && G.rp.ff) { drawReplayHUD(Math.max(0.75, Math.min(1.25, Math.min(W, H) / 700))); return; }
  ctx.save(); const sh = G.shake * 8; ctx.translate(Math.sin(G.t * 1.3) * 0.5 + (Math.random() - 0.5) * sh, Math.sin(G.t * 2.1) * 0.6 + (Math.random() - 0.5) * sh); // gate weave + shake
  if (G.zoomK > 1.002 && G.focus) { const [fx, fy] = W2S(G.focus.x, G.focus.y); const k = G.zoomK; const cx = lerp(W / 2, fx, 0.6), cy = lerp(H / 2, fy, 0.6); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); }
  drawWorld(); ctx.restore(); filmPass(); drawHUD();
}
// test hooks
window.__tb.start = (i) => startLevel(i);
window.__tb.shoot = (ang, pull, powerAt) => { const a = ang * Math.PI / 180; G.hop = 0; G.introT = 0; G.autoPower = powerAt != null ? G.S.t + powerAt - 1e-9 : null; SIM.launch(G.S, { x: Math.cos(a) * pull * SIM.SLING.speed, y: Math.sin(a) * pull * SIM.SLING.speed }); G.lastShotTrail = G.trail; G.trail = []; G.flyT = 0; };
window.__tb.ready = () => canAim();
window.__tb.fire = (ang, pull, powerAt) => { G.hop = 0; G.introT = 0; G.kbAim = true; G.aim.pull = null; G.aim.ang = ang; G.aim.pow = pull / SIM.SLING.maxPull; fire(); G.autoPower = powerAt != null ? G.S.t + powerAt - 1e-9 : null; };
window.__tb.press = press;

// ---------- boot ----------
resize(); setMuted(!SAVE.sound); AU.musicOn = SAVE.music;
loadSprites(window.TB_SPRITES || {}, () => {});
if (params.has('level')) startLevel(clamp(+params.get('level') || 0, 0, LEVELS.length - 1));
requestAnimationFrame(frame);

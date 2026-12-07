// TOLL BREAKERS - physics simulation (no DOM, so the level proof can run it in Node).
// World units are metres, y points up, the ground top is y = 0, the sling stands at x = 0.
'use strict';
const PL = (typeof planck !== 'undefined') ? planck : require('planck');
const V2 = (x, y) => PL.Vec2(x, y);

const SIM = {};
SIM.G = 10;
SIM.SLING = { x: 0, y: 3.1, maxPull: 2.6, speed: 10.2 }; // launch speed = speed * pull (m/s per m)

// ---- materials (hp = how much hit it can take) ----
SIM.MAT = {
  wood:   { density: 0.7, friction: 0.7, restitution: 0.05, hp: 48, score: 500, burns: true },
  stone:  { density: 2.2, friction: 0.8, restitution: 0.02, hp: 140, score: 800 },
  reed:   { density: 0.35, friction: 0.6, restitution: 0.05, hp: 10, score: 300, burns: true },
  keg:    { density: 0.6, friction: 0.6, restitution: 0.05, hp: 9, score: 600, burns: true, boom: true },
  ice:    { density: 0.9, friction: 0.03, restitution: 0.1, hp: 22, score: 700, shatter: true },   // slippery, shatters
  moss:   { density: 2.4, friction: 0.9, restitution: 0.02, hp: 420, score: 1500 },                // only Cobble can crack it
  hay:    { density: 0.3, friction: 0.7, restitution: 0.05, hp: 12, score: 400, burns: true, hay: true }, // goes up like a torch
  rope:   { density: 0.4, friction: 0.9, restitution: 0.02, hp: 16, score: 300, burns: true },
  sign:   { density: 0.5, friction: 0.7, restitution: 0.05, hp: 30, score: 2500, burns: true },
  chest:  { density: 0.8, friction: 0.8, restitution: 0.02, hp: 12, score: 1500, burns: true }, // toll chest: break, burn or sink it to open it
  cage:   { density: 0.6, friction: 0.8, restitution: 0.02, hp: 14, score: 2000 },               // a caged friend: break it and they join the queue
  key:    { density: 2.2, friction: 0.8, restitution: 0.02, hp: 30, score: 3000 },               // v4.3 keystone: break it and everything it holds up comes down
};
// ---- foes ----
SIM.FOE = {
  goblin:   { r: 0.42, density: 0.9, hp: 10, score: 5000 },
  imp:      { r: 0.36, density: 0.8, hp: 10, score: 5000 },
  mossback: { r: 0.62, density: 1.1, hp: 55, score: 7000 },
  troll:    { r: 0.95, density: 1.0, hp: 120, score: 10000 },
  tollmaw:  { r: 1.45, density: 1.0, hp: 320, score: 25000 },
  ogre:     { r: 0.8, density: 1.1, hp: 70, score: 8000 },   // Shield Ogre: his door blocks hits from the front, so hit him from above
  ropegob:  { r: 0.42, density: 0.9, hp: 10, score: 6000 },  // Rope Goblin: swings on a rope tied to a tower
  shaman:   { r: 0.45, density: 0.9, hp: 16, score: 7000 },  // Toadstool Shaman: heals the foes near him before each fling
  frostqueen: { r: 1.35, density: 1.0, hp: 260, score: 25000, boss: true }, // Frostfen's boss: gets back up twice; the second time she freezes every wooden piece into ice
  tinker:   { r: 1.25, density: 1.3, hp: 250, score: 25000, boss: true },
  kite:     { r: 1.15, density: 0.7, hp: 150, score: 25000, boss: true }, // Cloudspan Heights' boss: Grumbold hangs from a kite over the gorge, bobbing wider each phase // Cogwheel Mill's boss: the Tinker King walks up and down in his barrel (faster each phase)
  archer:   { r: 0.42, density: 0.9, hp: 10, score: 6000 },  // Goblin Archer (map 3): shoots arrows at the heroes waiting by the sling
  captain:  { r: 1.2, density: 1.3, hp: 120, score: 25000, boss: true }, // the Fortress boss: Captain Brassjaw behind his shield wall
  tollking: { r: 1.4, density: 1.2, hp: 300, score: 50000, boss: true }, // the final boss: the Toll King on top of his keep
  boghag:   { r: 1.3, density: 1.0, hp: 200, score: 25000, boss: true }, // Bramble Bog's boss: blows bubble shields round her lads before each fling (one more each phase; herself too in phase 3)
};
// ---- heroes ----
SIM.HERO = {
  bristle: { r: 0.42, density: 1.6, name: 'BRISTLE', power: 'SPLITS IN THREE' },
  cobble:  { r: 0.46, density: 5.5, name: 'COBBLE', power: 'STONE DROP' },
  puff:    { r: 0.44, density: 1.2, name: 'PUFF', power: 'PUFFS UP' },
  wick:    { r: 0.38, density: 1.5, name: 'WICK', power: 'SETS WOOD ALIGHT' },
  thistle: { r: 0.44, density: 1.1, name: 'THISTLE', power: 'DROPS A SEED-BOMB' }, // barn owl: glides, drops a bomb
  burrow:  { r: 0.42, density: 2.2, name: 'BURROW', power: 'DIGS UNDER THE FORT' },   // mole: tap to dive and dig, pops up under the fort
  lily:    { r: 0.40, density: 1.3, name: 'LILY', power: 'TONGUE YANK' },           // frog: skips off water, tap to yank a foe with her tongue
  shellby: { r: 0.46, density: 3.4, name: 'SHELLBY', power: 'SHELL ROLL' },           // snail: heavy, tap to tuck in and roll through the fort
};
// hero upgrades bought with acorns (level 0-3 each); SIM.up(S, type) gives the numbers for a hero
SIM.UPGRADES = {
  bristle: ['SHARPER SPINES: HITS 25% HARDER', 'SPLITS IN FOUR', 'SPLITS IN FIVE'],
  cobble:  ['HEAVIER STONE', 'QUAKE DROP: THE LANDING SHAKES THE FORT', 'BIGGER QUAKE'],
  puff:    ['BIGGER PUFF', 'STRONGER SHOVE', 'HUGE PUFF'],
  wick:    ['WIDER FLARE', 'HOTTER FIRE: WOOD BURNS FASTER', 'FIRE BURST ON THE FLARE'],
  thistle: ['BIGGER SEED-BOMB', 'TWO SEED-BOMBS', 'THREE SEED-BOMBS'],
  burrow:  ['BIGGER POP-UP', 'POPS UP TWICE', 'HUGE POP-UP'],
  lily:    ['LONGER TONGUE', 'STICKIER: YANKS HARDER', 'YANKS TWO AT ONCE'],
  shellby: ['FASTER ROLL', 'LONGER ROLL', 'CRUSHING SHELL: HITS TWICE AS HARD'],
};
SIM.UP_COST = [25, 50, 90];
SIM.isBoss = (u) => u.kind === 'foe' && (u.t === 'tollmaw' || !!(SIM.FOE[u.t] || {}).boss);
SIM.up = function (S, type) { const l = (S.upg && S.upg[type]) || 0; return l; };
// piece sizes (half widths / heights)
SIM.SHAPE = {
  plank: [1.3, 0.17], long: [2.1, 0.18], post: [0.18, 0.95], tall: [0.2, 1.5],
  block: [0.5, 0.5], slab: [1.0, 0.25], brick: [0.5, 0.25], pillar: [0.25, 0.75],
  keg: [0.34, 0.4], bale: [0.6, 0.4], beam: [0.2, 0.2], sign: [0.7, 0.42], rope: [0.34, 0.08], chest: [0.36, 0.28], cage: [0.45, 0.5], icicle: [0.18, 0.4],
};
SIM.WATER = -0.3; // river surface (only where a level has riverFrom: past that x there is no ground, just water)

SIM.create = function (level, opts) {
  opts = opts || {};
  const S = {
    level, t: 0, world: PL.World({ gravity: V2(0, -SIM.G) }),
    bodies: [], foes: [], pieces: [], heroes: [], flying: [], events: [],
    score: 0, damageOn: false, queue: (level.heroes || []).slice(), used: 0,
    fires: [], kills: 0, rng: opts.seed || 1, abilityUsed: false, shotT: 0, state: 'aim',
    seeds: [], rafts: [], gears: [], lifts: [], acorns: 0, n: 0, later: [], mast: opts.mast || {}, speedK: opts.speedK || 1, grace: 0, upg: opts.up || {}, combo: 0, maxCombo: 0, lastKO: -9, boon: {}, boonList: [], powers: 0, shotTypes: [], koShot: [], lost: [], rebuilt: 0,
    stat: { kegs: 0, kegsTotal: 0, sign: 0, signTotal: 0, burned: 0, washed: 0, ice: 0, iceTotal: 0, crown: false },
  };
  const W = S.world;
  // ground: one long static strip (bank + bridge road); on river levels it stops at riverFrom and water carries on
  const g = W.createBody({ type: 'static', position: V2(0, 0) }); S.ground = g;
  const gr = level.riverFrom != null ? level.riverFrom : 260;
  g.createFixture(PL.Box((gr + 140) / 2, 2, V2((gr - 140) / 2, -2), 0), { friction: level.icy ? 0.08 : 0.9 }); // Frostfen: the frozen road is slippery
  g.setUserData({ kind: 'ground' });
  // bobbing rafts (kinematic: they move on a fixed rhythm and carry what stands on them)
  (level.rafts || []).forEach((r, i) => {
    const b = W.createBody({ type: 'kinematic', position: V2(r.x, r.y) });
    b.createFixture(PL.Box(r.w / 2, r.h / 2), { friction: 0.95 });
    b.setUserData({ kind: 'raft', w: r.w, h: r.h, x0: r.x, y0: r.y, amp: r.amp || 0.12, per: r.per || 3.2, ph: r.ph != null ? r.ph : i * 1.3, tilt: r.tilt != null ? r.tilt : 0.025, lily: !!r.lily, sinkTo: 0, sunk: 0, id: i, ax: r.ax || 0, mover: !!r.mover });
    S.rafts.push(b);
  });
  // Cogwheel Mill: spinning gears (kinematic wheels that carry and fling what touches them)
  (level.gears || []).forEach((g) => { const b = W.createBody({ type: 'kinematic', position: V2(g.x, g.y) }); b.createFixture(PL.Circle(g.r), { friction: 1.0 }); b.setUserData({ kind: 'gear', r: g.r }); b.setAngularVelocity(g.w || 1.2); S.gears.push(b); });
  // pulley lifts: two platforms on one rope over the mill beam; drop weight on one and the other shoots up
  (level.lifts || []).forEach((l) => { const mk = (x) => { const b = W.createBody({ type: 'dynamic', position: V2(x, l.y), fixedRotation: true }); b.createFixture(PL.Box(l.w / 2, 0.14), { density: 2.2, friction: 0.95 }); b.setUserData({ kind: 'lift', w: l.w, top: l.top }); S.bodies.push(b);
      W.createJoint(PL.PrismaticJoint({ enableLimit: true, lowerTranslation: -(l.down || 1.4), upperTranslation: l.up || 1.6 }, S.ground, b, V2(x, l.y), V2(0, 1))); return b; };
    const a = mk(l.x1), c = mk(l.x2); W.createJoint(PL.PulleyJoint({}, a, c, V2(l.x1, l.top), V2(l.x2, l.top), V2(l.x1, l.y), V2(l.x2, l.y), 1)); S.lifts.push([a, c, l]); });
  // static rocks / ledges the level asks for
  (level.ground || []).forEach((r) => {
    const b = W.createBody({ type: 'static', position: V2(r.x, r.y) });
    b.createFixture(PL.Box(r.w / 2, r.h / 2), { friction: level.icy ? 0.08 : 0.9 });
    b.setUserData({ kind: 'ledge', w: r.w, h: r.h, look: r.look || 'stone' });
    S.bodies.push(b);
  });
  SIM.addTricks(S);
  level.pieces.forEach((p) => { SIM.addPiece(S, p).getUserData().src = p; });
  if (opts.cage) SIM.addPiece(S, opts.cage).getUserData().hold = opts.cage.hold || 'bristle'; // a caged friend (only in the game, so the level proof is unchanged)
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.m === 'cage' && !u.hold) u.hold = (u.src && u.src.hold) || opts.hold || 'bristle'; });
  S.ropeQ = []; (level.foes || []).forEach((f) => SIM.addFoe(S, f)); SIM.tieRopes(S); SIM.hangIcicles(S);
  (level.ropes || []).forEach((r) => SIM.addRope(S, r));
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.m === 'chest') S.stat.chestTotal = (S.stat.chestTotal || 0) + 1; if (u.m === 'keg') S.stat.kegsTotal++; if (u.m === 'ice') S.stat.iceTotal++; if (u.m === 'sign') S.stat.signTotal++; });

  W.on('post-solve', (contact, imp) => {
    if (!S.damageOn) return;
    let m = 0; const n = imp.normalImpulses; for (let i = 0; i < n.length; i++) m = Math.max(m, n[i]);
    const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody();
    const ua = a.getUserData(), ub = b.getUserData();
    if (ua && ua.kind === 'seed') ua.boom = true; if (ub && ub.kind === 'seed') ub.boom = true; // seed-bombs go off on any touch
    if (m > 1.2 && ((ua && ua.kind === 'crown' && !(ub && ub.t === 'tollmaw')) || (ub && ub.kind === 'crown' && !(ua && ua.t === 'tollmaw')))) S.crownHit = true;
    if (m > 0.4 && ((ua && ua.kind === 'lever' && ub && ub.kind !== 'ground' && ub.kind !== 'ledge') || (ub && ub.kind === 'lever' && ua && ua.kind !== 'ground' && ua.kind !== 'ledge'))) { const lv = ua.kind === 'lever' ? ua : ub; if (!lv.pulled) { lv.pulled = true; S.pullQ.push(lv); } } // v4.3 levers: anything that knocks them flips them
    if (m < 0.6) return;
    const wm = contact.getWorldManifold(null); const pt = wm && wm.points[0];
    SIM.hurt(S, a, ua, m, pt, ub); SIM.hurt(S, b, ub, m, pt, ua);
    if (ua && ub && (ua.kind === 'hero' || ub.kind === 'hero')) {
      const h = ua.kind === 'hero' ? ua : ub, o = ua.kind === 'hero' ? ub : ua;
      if (h.type === 'wick' && o.burns) o.fire = Math.max(o.fire || 0, 0.01); // Wick lights what it touches
      if (h.dig && h.digT == null && o) { const hb1 = ua.kind === 'hero' ? a : b; const q1 = hb1.getPosition(); h.digT = S.t; h.digX = q1.x; h.digY = q1.y; } // Burrow digs in where he lands
      if (o && o.kind === 'raft' && o.lily && !(h.pads || (h.pads = [])).includes(o.id)) { h.pads.push(o.id); o.sinkTo = Math.min(1.3, o.sinkTo + (h.type === 'cobble' || h.type === 'shellby' ? 0.55 : 0.32)); S.events.push({ e: 'sink', x: o.x0, y: o.y0 }); }
      if (S.level.mud && o && (o.kind === 'ground' || o.kind === 'ledge') && !h.mudded) { h.mudded = true; const hb2 = ua.kind === 'hero' ? a : b; hb2.setLinearDamping(3.2); hb2.setAngularDamping(3); const q2 = hb2.getPosition(); S.events.push({ e: 'mud', x: q2.x, y: q2.y }); } // Bramble Bog: heroes bog down in the mud
      if (!h.hitT) { h.hitT = S.t; const hb0 = ua.kind === 'hero' ? a : b; h.hitX = hb0.getPosition().x; if (o && (o.kind === 'ground' || o.kind === 'ledge' || o.kind === 'raft') && m > 1.5) h.bank = true; }
      if (h.burst && !h.bursted) { h.bursted = true; const hb = ua.kind === 'hero' ? a : b; const q = hb.getPosition(); S.blasts = S.blasts || []; S.blasts.push([q.x, q.y, 'flare']); }
      if (h.quake && !h.quaked && m > 2) { h.quaked = true; const hb = ua.kind === 'hero' ? a : b; const q = hb.getPosition(); S.blasts = S.blasts || []; S.blasts.push([q.x, q.y, 'quake', h.quake[0], h.quake[1]]); if (h.after) S.later.push([S.t + 0.55, q.x, q.y, h.quake[0] * 0.85, h.quake[1] * 0.8, 'quake']); }
    }
  });
  // settle the structure before damage counts
  for (let i = 0; i < (opts.settle || 150); i++) { SIM.moveRafts(S, i / 60); W.step(1 / 60, 8, 3); }
  S.bodies.forEach((b) => { b.setLinearVelocity(V2(0, 0)); b.setAngularVelocity(0); });
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.swing) b.setLinearVelocity(V2(u.face > 0 ? -2.6 : 2.6, 0)); }); // Rope Goblins start swinging
  S.damageOn = true;
  S.foeCount = S.foes.length;
  (opts.boons || []).forEach((bid) => { const q = String(bid).split(':'); SIM.applyBoon(S, q[0], true, +q[1] || 1); });
  return S;
};

// ---- v4.3 puzzle bridges: levers (portcullis / swinging log / sluice flood), keystones, and two-fort bridges with a gate between ----
SIM.addTricks = function (S) {
  const W = S.world, L = S.level; S.pullQ = []; S.keyQ = []; S.traps = []; S.levers = [];
  (L.levers || []).forEach((l, i) => { const b = W.createBody({ type: 'static', position: V2(l.x, l.y + 0.42) }); b.createFixture(PL.Box(0.26, 0.42), { friction: 0.8 }); const u = { kind: 'lever', i, l, pulled: false, x: l.x, y: l.y }; b.setUserData(u); S.levers.push(b);
    const a = l.act;
    if (a === 'port') { const t = W.createBody({ type: 'static', position: V2(l.px, l.py) }); t.createFixture(PL.Box(l.hw || 0.95, l.hh || 1.0), { density: 4.0, friction: 0.8 }); t.setUserData({ kind: 'trap', k: 'port', hw: l.hw || 0.95, hh: l.hh || 1.0, y0: l.py }); u.trap = t; S.traps.push(t); }
    if (a === 'log') { const ang = (l.from || 100) * Math.PI / 180 * (l.side || -1); const x = l.px + Math.sin(ang) * l.len, y = l.py - Math.cos(ang) * l.len;
      const t = W.createBody({ type: 'static', position: V2(x, y), angle: ang }); t.createFixture(PL.Box(1.0, 0.32), { density: 4.0, friction: 0.6 }); t.setUserData({ kind: 'trap', k: 'log', px: l.px, py: l.py, len: l.len }); u.trap = t; S.traps.push(t); }
    if (a === 'draw') { const th = 0.14, cx = l.px - 0.22 + 0.22 * Math.cos(th) - l.len / 2 * Math.sin(th), cy = l.py + 0.04 + 0.22 * Math.sin(th) + l.len / 2 * Math.cos(th); const t = W.createBody({ type: 'static', position: V2(cx, cy), angle: th });; t.createFixture(PL.Box(0.22, l.len / 2), { density: 3.0, friction: 0.8 }); t.setUserData({ kind: 'trap', k: 'draw', px: l.px, py: l.py, len: l.len }); u.trap = t; S.traps.push(t); } // map 3: a raised drawbridge, hinged at its foot // leans out a touch so it falls outwards
    if (a === 'flood') S.flood = { on: false, x0: l.x0, x1: l.x1, base: l.base, top: l.top, h: l.base };
  });
  if (L.gate) { const g = L.gate; const b = W.createBody({ type: 'static', position: V2(g.x, g.y + g.h / 2) }); b.createFixture(PL.Box(g.hw || 1.5, g.h / 2), { friction: 0.8 }); b.setUserData({ kind: 'ledge', look: 'gate', w: (g.hw || 1.5) * 2, h: g.h }); S.gate = { b, x: g.x, y: g.y, h: g.h, open: null }; }
};
SIM.pullLever = function (S, u) {
  const l = u.l; u.pullT = S.t; S.events.push({ e: 'lever', x: l.x, y: l.y + 0.9, act: l.act });
  if (u.trap) { const t = u.trap, tu = t.getUserData(); t.setType('dynamic'); t.setAwake(true); tu.dropT = S.t; S.bodies.push(t);
    if (tu.k === 'port') { t.setFixedRotation(true); S.world.createJoint(PL.PrismaticJoint({}, S.ground, t, t.getPosition(), V2(0, 1))); t.setLinearVelocity(V2(0, -4)); } // drops straight down its grooves
    if (tu.k === 'log') { S.world.createJoint(PL.RevoluteJoint({}, S.ground, t, V2(tu.px, tu.py))); t.setAngularDamping(0.35); }
    if (tu.k === 'draw') { S.world.createJoint(PL.RevoluteJoint({ enableLimit: true, lowerAngle: 0, upperAngle: Math.PI / 2 - 0.14 }, S.ground, t, V2(tu.px - 0.22, tu.py + 0.04))); t.setAngularVelocity(0.6); } } // hinged at its front corner so it swings clear of the stone // the drawbridge crashes down outwards across the moat
  if (l.act === 'flood' && S.flood) { S.flood.on = true; S.flood.t = S.t; S.events.push({ e: 'flood', x: (S.flood.x0 + S.flood.x1) / 2, y: S.flood.base }); }
};
SIM.stepTricks = function (S, dt) {
  if (S.pullQ.length) S.pullQ.splice(0).forEach((u) => SIM.pullLever(S, u));
  if (S.keyQ.length) S.keyQ.splice(0).forEach(([kx, ky, kr]) => { S.events.push({ e: 'keystone', x: kx, y: ky }); S.stat.keys = (S.stat.keys || 0) + 1;
    S.pieces.forEach((b) => { const u = b.getUserData(); if (u.dead) return; const p = b.getPosition(); if (Math.abs(p.x - kx) > kr || p.y < ky - 0.3) return;
      u.hp = Math.min(u.hp, u.max * 0.3); const dir = p.x >= kx ? 1 : -1; const v = b.getLinearVelocity(); b.setLinearVelocity(V2(v.x + dir * 1.8, v.y - 0.8)); b.setAngularVelocity(b.getAngularVelocity() - dir * 1.6); b.setAwake(true); });
    S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || SIM.isBoss(u)) return; const p = b.getPosition(); if (Math.abs(p.x - kx) > kr || p.y < ky - 0.3) return; u.hp -= u.max * 0.6; u.ouchT = S.t; if (u.hp <= 0) SIM.kill(S, b, u); }); });
  const f = S.flood; if (f && f.on) { if (f.h < f.top) f.h = Math.min(f.top, f.h + dt * 1.1);
    S.bodies.concat(S.heroes).forEach((b) => { const u = b.getUserData(); if (!u || u.dead || u.gone || b.getType() !== 'dynamic') return; const p = b.getPosition(); if (p.x < f.x0 || p.x > f.x1 || p.y > f.h) return;
      const m = b.getMass(), v = b.getLinearVelocity();
      if (u.kind === 'foe') { u.fw = (u.fw || 0) + dt; b.applyForceToCenter(V2(m * (1.5 - v.x), m * (SIM.G * 1.15 - v.y * 2)), true); if (u.fw > 1.3) SIM.kill(S, b, u, 'washed'); }
      else if (u.kind === 'hero') u.still = 99;
      else b.applyForceToCenter(V2(-v.x * m * 1.5, -v.y * m * 1.5), true); }); }
  if (S.gate && S.gate.open == null && !S.foes.some((b) => { const u = b.getUserData(); return !u.dead && u.home.x < S.gate.x; })) { S.gate.open = S.t; S.world.destroyBody(S.gate.b); S.events.push({ e: 'gate', x: S.gate.x, y: S.gate.y + S.gate.h }); }
};
SIM.addPiece = function (S, p) {
  const mat = SIM.MAT[p.m || 'wood'];
  const sh = SIM.SHAPE[p.s]; if (!sh) throw new Error('shape ' + p.s);
  const b = S.world.createBody({ type: 'dynamic', position: V2(p.x, p.y), angle: (p.a || 0) * Math.PI / 180 });
  b.createFixture(PL.Box(sh[0], sh[1]), { density: mat.density, friction: mat.friction, restitution: mat.restitution });
  const u = { kind: 'piece', s: p.s, m: p.m || 'wood', hw: sh[0], hh: sh[1], hp: mat.hp * (sh[0] * sh[1] * 4 > 1.2 ? 1.6 : 1), burns: !!mat.burns, boom: !!mat.boom, fire: 0, id: S.bodies.length };
  if (p.kr) u.kr = p.kr; u.max = u.hp; b.setUserData(u); S.bodies.push(b); S.pieces.push(b); return b;
};
SIM.addFoe = function (S, f) {
  const d = SIM.FOE[f.t];
  const b = S.world.createBody({ type: 'dynamic', position: V2(f.x, f.y), angularDamping: 2.5 });
  b.createFixture(PL.Circle(d.r), { density: d.density, friction: 0.8, restitution: 0.1 });
  const hp0 = f.t === 'tollmaw' && !S.level.boss ? 200 : d.hp; // the weekly Tollmaw fights alone, without his gatehouse phases
  const u = { kind: 'foe', t: f.t, r: d.r, hp: hp0, max: hp0, id: S.bodies.length, face: f.face || -1, home: { x: f.x, y: f.y }, phase: (f.t === 'tollmaw' || d.boss) && S.level.boss ? 1 : 0, bubble: f.bubble ? 1 : 0 };
  if (f.t === 'kite') b.setGravityScale(0); // Grumbold's kite holds him up
  b.setUserData(u); S.bodies.push(b); S.foes.push(b);
  if (f.rope) S.ropeQ.push([b, f.rope]); // tied on once every piece is in
  return b;
};
// Frostfen icicles hang under the piece just above them, held by a weld that snaps on a hard jolt
SIM.hangIcicles = function (S) {
  S.icicles = [];
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.s !== 'icicle') return; const p = b.getPosition(); let best = null, bd = 0.5;
    S.pieces.forEach((o) => { if (o === b) return; const q = o.getPosition(), ou = o.getUserData(); const gap = (p.y + u.hh) - (q.y - ou.hh); if (Math.abs(q.x - p.x) < ou.hw && Math.abs(gap) < bd) { bd = Math.abs(gap); best = o; } });
    if (best) { u.weld = S.world.createJoint(PL.WeldJoint({}, best, b, V2(p.x, p.y + u.hh))); u.holder = best; S.icicles.push(b); } });
};
// a Rope Goblin hangs from whatever piece is at the rope's top end (or the sky hook of the ground if none)
SIM.tieRopes = function (S) {
  S.ropeQ.forEach(([b, a]) => { const u = b.getUserData(); let best = null, bd = 0.9;
    S.pieces.forEach((o) => { const q = o.getPosition(), ou = o.getUserData(); const d = Math.max(Math.abs(q.x - a.x) - ou.hw, 0) + Math.max(Math.abs(q.y - a.y) - ou.hh, 0); if (d < bd) { bd = d; best = o; } });
    const ab = best || S.ground; const len = Math.hypot(b.getPosition().x - a.x, b.getPosition().y - a.y);
    u.ropeJ = S.world.createJoint(PL.RopeJoint({ maxLength: len, localAnchorA: V2(0, u.r * 0.8), localAnchorB: ab.getLocalPoint(V2(a.x, a.y)) }, b, ab)); u.ropeB = ab; u.ropeL = ab.getLocalPoint(V2(a.x, a.y)); u.swing = true; });
  S.ropeQ.length = 0;
};

// a rope bridge: a chain of short planks pinned to the ground body at both ends
SIM.addRope = function (S, r) {
  const n = Math.max(2, Math.round(Math.hypot(r.x2 - r.x1, r.y2 - r.y1) / 0.66)); let prev = S.ground; const segs = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n; const b = SIM.addPiece(S, { s: 'rope', m: 'rope', x: r.x1 + (r.x2 - r.x1) * k, y: r.y1 + (r.y2 - r.y1) * k, a: Math.atan2(r.y2 - r.y1, r.x2 - r.x1) * 180 / Math.PI });
    const ax = r.x1 + (r.x2 - r.x1) * i / n, ay = r.y1 + (r.y2 - r.y1) * i / n;
    S.world.createJoint(PL.RevoluteJoint({}, prev, b, V2(ax, ay))); prev = b; segs.push(b);
  }
  S.world.createJoint(PL.RevoluteJoint({}, prev, S.ground, V2(r.x2, r.y2)));
  return segs;
};
SIM.moveRafts = function (S, t) {
  S.rafts.forEach((b) => { const u = b.getUserData(); const w = Math.PI * 2 / u.per; const a = w * t + u.ph;
    let sv = 0; if (u.sunk < u.sinkTo - 0.005) { sv = -0.45; u.sunk += 0.45 / 60; } // Bramble Bog: a lily pad sinks a little more each time a hero lands on it
    b.setLinearVelocity(V2(u.ax * w * Math.cos(a), u.amp * w * Math.cos(a) + sv)); b.setAngularVelocity(u.tilt * w * Math.cos(a + 0.8)); }); // Cogwheel Mill: some planks slide side to side
};

SIM.hurt = function (S, body, u, m, pt, other) {
  if (!u || u.dead) return;
  if (u.kind === 'piece' || u.kind === 'foe') {
    if (S.t < S.grace) return; // Tollmaw's lads are still putting the gatehouse back up
    if (u.phasing) return;
    if (S.gate && S.gate.open == null && (u.kind === 'foe' ? u.home.x : (u.src ? u.src.x : -1)) > S.gate.x) return; // the second fort is locked behind the toll gate
    if (u.t === 'tollmaw' && u.crowned) { if (m > 3) S.events.push({ e: 'clang', x: body.getPosition().x, y: body.getPosition().y }); return; } // the crown protects him
    if (u.kind === 'foe' && u.popT != null && S.t - u.popT < 0.25) return; // the bubble just took that hit
    if (u.kind === 'foe' && u.bubble) { if (m > 2.1) SIM.popBubble(S, body, u); return; } // Bog Hag's bubble shield takes the first real hit
    let k = m - 0.6;
    if (other && other.kind === 'hero') k *= (other.type === 'cobble' && u.m === 'stone') ? 1.8 : (other.type === 'bristle' && u.m === 'reed') ? 1.6 : 1.15;
    if (other && other.kind === 'hero' && other.type === 'bristle' && SIM.up(S, 'bristle') >= 1) k *= 1.25;
    if (other && other.kind === 'hero' && other.roll != null && S.t - other.roll < other.rollT) k *= SIM.up(S, 'shellby') >= 3 ? 1.8 : 1.4; // Shellby rolling
    if (other && other.kind === 'hero' && (S.mast[other.type] || 0) >= 1) k *= (S.mast[other.type] >= 3 ? 1.25 : 1.15); // hero mastery
    if (S.boon.collapse && u.kind === 'foe' && other && other.kind === 'piece') k *= 2;
    if (u.m === 'moss') k *= (other && other.kind === 'hero' && other.type === 'cobble') ? 12 : 0.3;
    if (u.m === 'ice' && other && other.kind === 'hero') k *= 1.3;
    if (u.kind === 'foe' && other && other.falling) k *= 3; // a falling icicle
    if (other && other.kind === 'trap') k *= 2.5;
    if (u.m === 'key') k *= other && (other.kind === 'hero' || other.kind === 'seed') ? 2 : 0.25; // keystones shrug off settling knocks but crack under a hero // v4.3: a dropped portcullis or the battering log
    if (u.kind === 'foe') k *= (u.t === 'goblin' || u.t === 'imp' || u.t === 'ropegob') ? 1.25 : 0.9;
    if ((u.t === 'ogre' || u.t === 'captain') && other && other.kind === 'hero' && pt) { const q = body.getPosition(); if ((pt.x - q.x) * u.face > -0.15 * u.r && pt.y < q.y + u.r * (u.t === 'captain' ? 0.15 : 0.45)) { k *= other.type === 'cobble' || other.type === 'shellby' ? 0.5 : 0.25; u.blockT = S.t; if (m > 2) S.events.push({ e: 'block', x: pt.x, y: pt.y }); } } // the door shield takes a front hit
    if (S.boon.heavy && other && other.kind === 'hero') k *= 1.1 + 0.2 * Math.min(3, S.boon.heavy); // goblins and imps go down easier (Philip 5 Dec: first bridge too hard)
    u.hp -= k; if (u.kind === 'foe' && k > 1.5) u.ouchT = S.t;
    if (k > 1.5) S.events.push({ e: 'hit', x: pt ? pt.x : body.getPosition().x, y: pt ? pt.y : body.getPosition().y, m: u.m || 'foe', k, foe: u.kind === 'foe' ? u.t : null });
    if (u.hp <= 0) SIM.kill(S, body, u);
  }
};

SIM.kill = function (S, body, u, how) {
  if (u.dead) return;
  if (SIM.isBoss(u) && u.phase && u.phase < 3) { if (!u.phasing) { u.phasing = true; S.phaseQ = [body, u]; } return; } // he gets back up, twice (after this physics step)
  u.dead = true;
  const p = body.getPosition();
  if (u.kind === 'foe') { // knock-outs close together chain into a combo: each one after the first is worth half again more
    S.combo = S.t - S.lastKO < 2 ? S.combo + 1 : 1; S.lastKO = S.t; S.maxCombo = Math.max(S.maxCombo, S.combo); S.koShot[S.used] = (S.koShot[S.used] || 0) + 1;
    if (S.combo > 1) { const cb = Math.round(SIM.FOE[u.t].score * 0.5 * (S.combo - 1) * (1 + (S.boon.combo2 || 0))); S.score += cb; S.events.push({ e: 'combo', n: S.combo, x: p.x, y: p.y, bonus: cb }); if (S.boon.jackpot) { S.acorns += 3; S.events.push({ e: 'acorn', x: p.x, y: p.y + 0.5 }); } }
    S.score += SIM.FOE[u.t].score; S.kills++; S.acorns += (u.t === 'troll' || u.t === 'tollmaw' ? 4 : 2) * (1 + (S.boon.acorns || 0)); S.events.push({ e: 'foe', x: p.x, y: p.y, t: u.t, r: u.r, how, sat: !!u.satchel, lob: !!u.lobber }); if (how === 'washed') S.stat.washed++; }
  else {
    if (how !== 'sink') { S.score += SIM.MAT[u.m].score; if (u.id % 3 === 0) { S.acorns++; S.events.push({ e: 'acorn', x: p.x, y: p.y }); } }
    if (u.src) S.lost.push(u.src);
    if (u.m === 'chest') { S.stat.chest = (S.stat.chest || 0) + 1; S.events.push({ e: 'chest', x: p.x, y: p.y }); }
    if (u.m === 'key') S.keyQ.push([p.x, p.y, u.kr || 2.5]);
    if (u.m === 'cage') { S.stat.freed = (S.stat.freed || 0) + 1; S.queue.push(u.hold); S.events.push({ e: 'freed', x: p.x, y: p.y, hold: u.hold }); }
    if (u.m === 'keg') S.stat.kegs++; if (u.m === 'ice') S.stat.ice++; if (u.m === 'sign') S.stat.sign++; if (u.fire) S.stat.burned++; if (u.m === 'rope') S.ropeSnapped = true; if (u.m === 'moss') S.mossBroken = (S.mossBroken || 0) + 1;
    S.events.push({ e: 'break', x: p.x, y: p.y, m: u.m, s: u.s, hw: u.hw, hh: u.hh, a: body.getAngle(), how });
  }
  S.dead = S.dead || []; S.dead.push(body);
  if (u.boom) { S.blasts = S.blasts || []; S.blasts.push([p.x, p.y]); }
};

// troll rebuilds: a goblin patches one broken piece back where it stood (only where nothing is in the way now)
SIM.rebuildOne = function (S) {
  for (let i = S.lost.length - 1; i >= 0; i--) {
    const p = S.lost[i]; if (p.m === 'chest' || p.m === 'sign' || p.m === 'rope' || p.m === 'keg') continue; const sh = SIM.SHAPE[p.s]; let clear = true; const a = (p.a || 0) * Math.PI / 180, ex = Math.abs(Math.cos(a)) * sh[0] + Math.abs(Math.sin(a)) * sh[1], ey = Math.abs(Math.sin(a)) * sh[0] + Math.abs(Math.cos(a)) * sh[1];
    S.world.queryAABB(PL.AABB(V2(p.x - ex - 0.05, p.y - ey - 0.05), V2(p.x + ex + 0.05, p.y + ey + 0.05)), (f) => { const ou = f.getBody().getUserData(); if (ou && ou.kind !== 'ground' && ou.kind !== 'ledge' && ou.kind !== 'raft') { clear = false; return false; } return true; });
    if (!clear) continue;
    S.lost.splice(i, 1); const b = SIM.addPiece(S, p); const u = b.getUserData(); u.src = p; u.rise = 1; S.rebuilt++; S.events.push({ e: 'rebuild', x: p.x, y: p.y }); return true;
  }
  return false;
};
// radial push + damage (kegs, Puff)
// Old Tollmaw: knocked down twice, he jumps back up while his lads rebuild; the third time he wears the iron crown
SIM.nextPhase = function (S, body, u) {
  u.phase++; u.hp = u.max; const lv = S.level; S.grace = S.t + 1.2;
  (lv.rebuild && lv.rebuild[u.phase - 2] || []).forEach((p) => { const b = SIM.addPiece(S, p); b.getUserData().rise = 1; });
  (lv.phaseHeroes && lv.phaseHeroes[u.phase - 2] || []).forEach((h) => S.queue.push(h));
  (lv.summon && lv.summon[u.phase - 2] || []).forEach((f) => SIM.addFoe(S, f)); // map 3 bosses call fresh lads (archers) up onto the walls
  const hx = lv.bossHome ? lv.bossHome.x : u.home.x, hy = lv.bossHome ? lv.bossHome.y : u.home.y;
  body.setTransform(V2(hx, hy), 0); body.setLinearVelocity(V2(0, 0)); body.setAngularVelocity(0);
  if (u.t === 'frostqueen' && u.phase === 3) { S.pieces.forEach((b) => { const pu = b.getUserData(); if (pu.dead || pu.m !== 'wood') return; pu.m = 'ice'; pu.burns = false; pu.fire = 0; const k = SIM.MAT.ice.hp / SIM.MAT.wood.hp; pu.hp *= k; pu.max *= k; for (let fx = b.getFixtureList(); fx; fx = fx.getNext()) fx.setFriction(SIM.MAT.ice.friction); }); S.events.push({ e: 'freeze', x: hx, y: hy }); } // the Frost Troll Queen turns every wooden piece to ice
  if (u.phase === 3 && u.t === 'tollmaw') { // the crown, welded to his head until something knocks it off
    const c = S.world.createBody({ type: 'dynamic', position: V2(hx, hy + u.r + 0.12) });
    c.createFixture(PL.Box(0.36, 0.2), { density: 0.6, friction: 0.6, restitution: 0.2 }); c.setUserData({ kind: 'crown', hw: 0.36, hh: 0.2 });
    S.crownJoint = S.world.createJoint(PL.WeldJoint({}, body, c, V2(hx, hy + u.r))); S.crown = c; S.bodies.push(c); u.crowned = true;
  }
  S.events.push({ e: 'phase', phase: u.phase, x: hx, y: hy });
};

SIM.popBubble = function (S, body, u) { u.bubble = 0; u.popT = S.t; const q = body.getPosition(); S.events.push({ e: 'pop', x: q.x, y: q.y, r: u.r }); };
SIM.blast = function (S, x, y, rad, force, why) {
  S.events.push({ e: 'blast', x, y, rad, why });
  S.bodies.forEach((b) => {
    const u = b.getUserData(); if (!u || u.dead || b.getType() !== 'dynamic') return;
    const p = b.getPosition(); const dx = p.x - x, dy = p.y - y; const d = Math.hypot(dx, dy);
    if (d > rad || d < 0.01) return;
    const f = force * (1 - d / rad);
    if (u.kind === 'foe' && (why === 'flare' || why === 'keg')) u.soot = 1;
    if (why === 'dig') b.applyLinearImpulse(V2(dx / d * f * b.getMass() * 0.12, (Math.abs(dy) / d * 0.4 + 0.9) * f * b.getMass() * 0.25), p, true); // the ground heaves up under the fort
    else b.applyLinearImpulse(V2(dx / d * f * b.getMass() * 0.25, (dy / d * f + f * 0.3) * b.getMass() * 0.25), p, true);
    if (u.kind === 'foe' && u.bubble && d < rad && why !== 'puff' && why !== 'shove') { SIM.popBubble(S, b, u); return; }
    if ((why === 'keg' || why === 'seed' || why === 'quake' || why === 'flare' || why === 'shove' || why === 'dig') && !(u.t === 'tollmaw' && u.crowned) && S.t >= S.grace) { u.hp -= f * (why === 'seed' ? 0.75 : why === 'quake' || why === 'dig' ? 0.5 : why === 'flare' ? 0.4 : why === 'shove' ? 0.35 : 0.9) * (u.kind === 'foe' ? 1.5 : 1) * (u.m === 'moss' ? 0.3 : 1); if (u.hp <= 0) SIM.kill(S, b, u); }
    if ((why === 'keg' || why === 'flare' || (S.boon.inferno && why !== 'puff' && why !== 'shove')) && u.burns) u.fire = Math.max(u.fire, 0.01);
    if (S.boon.inferno && u.kind === 'foe' && why !== 'puff' && why !== 'shove' && !(u.t === 'tollmaw' && u.crowned) && S.t >= S.grace) { u.soot = 1; u.hp -= 4; if (u.hp <= 0) SIM.kill(S, b, u); }
  });
};

// ---- the sling ----
SIM.launchVel = function (pull) { // pull = vector from rest point to pouch (pointing back)
  const len = Math.min(Math.hypot(pull.x, pull.y), SIM.SLING.maxPull);
  const a = Math.atan2(-pull.y, -pull.x);
  return { x: Math.cos(a) * len * SIM.SLING.speed, y: Math.sin(a) * len * SIM.SLING.speed };
};
SIM.launch = function (S, vel) {
  S.emptyT = null;
  S.launchT = S.t;
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t !== 'shaman' || !S.used) return; const p = b.getPosition(); let n = 0; // the Toadstool Shaman patches up his friends between flings
    S.foes.forEach((o) => { const ou = o.getUserData(); if (ou.dead || ou.hp >= ou.max) return; const q = o.getPosition(); if (Math.hypot(q.x - p.x, q.y - p.y) > 4.5) return; ou.hp = Math.min(ou.max, ou.hp + ou.max * 0.35); ou.healT = S.t; n++; S.events.push({ e: 'heal', x: q.x, y: q.y, by: o === b }); });
    if (n) { u.castT = S.t; S.events.push({ e: 'cast', x: p.x, y: p.y, n }); } });
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t !== 'boghag' || !S.used) return; const p = b.getPosition(); const n = u.phase || 1; // the Bog Hag bubbles her lads
    const cand = S.foes.filter((o) => { const ou = o.getUserData(); return o !== b && !ou.dead && !ou.bubble; }).sort((A, B) => Math.abs(A.getPosition().x - p.x) - Math.abs(B.getPosition().x - p.x));
    const got = cand.slice(0, n); if ((u.phase || 1) >= 3 && !u.bubble) got.push(b);
    got.forEach((o) => { const ou = o.getUserData(); ou.bubble = 1; const q = o.getPosition(); S.events.push({ e: 'bubble', x: q.x, y: q.y, r: ou.r, fx: p.x, fy: p.y + u.r }); });
    if (got.length) { u.castT = S.t; S.events.push({ e: 'hagcast', x: p.x, y: p.y, n: got.length }); } });
  const type = S.queue.shift(); if (!type) return null;
  const h = SIM.spawnHero(S, type, SIM.SLING.x, SIM.SLING.y, { x: vel.x * S.speedK, y: vel.y * S.speedK });
  S.used++; S.shotTypes.push(type); S.abilityUsed = false; S.shotT = S.t; S.state = 'fly';
  S.events.push({ e: 'launch', type });
  if (S.boon.volley) { const a = Math.atan2(vel.y, vel.x) + 0.12, sp = Math.hypot(vel.x, vel.y) * S.speedK * 0.95; SIM.spawnHero(S, type, SIM.SLING.x, SIM.SLING.y + 0.3, { x: Math.cos(a) * sp, y: Math.sin(a) * sp }, 0.75); }
  return h;
};
SIM.spawnHero = function (S, type, x, y, vel, small) {
  const d = SIM.HERO[type]; const r = d.r * (small || 1) * (S.boon.giant && !small ? 1.15 + 0.15 * Math.min(3, S.boon.giant) : 1);
  const b = S.world.createBody({ type: 'dynamic', position: V2(x, y), bullet: true, angularDamping: 0.4 });
  b.createFixture(PL.Circle(r), { density: d.density * (type === 'cobble' && SIM.up(S, 'cobble') >= 1 ? 1.2 : 1) * (S.boon.boulder ? 1.8 : 1), friction: 0.6, restitution: type === 'lily' ? 0.45 : 0.25 });
  b.setLinearVelocity(V2(vel.x, vel.y));
  b.setUserData({ kind: 'hero', type, r, born: S.t, trail: [], burst: (S.boon.pop && !small) || (S.boon.firestorm && small) ? true : undefined });
  S.heroes.push(b); S.flying.push(b); return b;
};
// the power of the hero in flight (tap / A / Space)
SIM.ability = function (S) {
  if (S.abilityUsed || S.state !== 'fly') return false;
  const b = S.flying[0]; if (!b) return false; const u = b.getUserData();
  if (u.hitT) return false; // only before it hits anything
  S.abilityUsed = true; S.powers++; const p = b.getPosition(), v = b.getLinearVelocity(); const lvl = SIM.up(S, u.type);
  S.events.push({ e: 'power', type: u.type, x: p.x, y: p.y });
  if (u.type === 'bristle') {
    const sp = Math.hypot(v.x, v.y), a = Math.atan2(v.y, v.x);
    (lvl >= 3 ? [-0.4, -0.2, 0.2, 0.4] : lvl >= 2 ? [-0.24, 0.2, 0.42] : [-0.2, 0.2]).concat(S.boon.splits ? [[-0.55, 0.55], [-0.55, 0.55, 0.7], [-0.7, -0.55, 0.55, 0.7]][Math.min(3, S.boon.splits) - 1] : []).concat((S.mast.bristle || 0) >= 2 ? [-0.32, 0.32] : []).forEach((da) => SIM.spawnHero(S, 'bristle', p.x, p.y + da, { x: Math.cos(a + da) * sp, y: Math.sin(a + da) * sp }, 0.8));
    b.setLinearVelocity(V2(v.x, v.y));
  } else if (u.type === 'cobble') {
    b.setLinearVelocity(V2(v.x * 0.15, -26)); u.slam = true; if (lvl >= 2) u.quake = lvl >= 3 ? [3.0, 30] : [2.2, 22];
    if ((S.mast.cobble || 0) >= 2) { if (!u.quake) u.quake = [2.0, 20]; u.after = true; } // mastery: an aftershock
  } else if (u.type === 'puff') {
    u.puffT = S.t; // grows over a few frames in step()
  } else if (u.type === 'wick') {
    b.setLinearVelocity(V2(v.x * 1.5, v.y * 1.5)); u.flare = true;
    if (lvl >= 3) u.burst = true; // gold Wick bursts into flame where he lands
    S.bodies.forEach((o) => { const ou = o.getUserData(); if (!ou || !ou.burns || ou.dead) return; const q = o.getPosition(); if (Math.hypot(q.x - p.x, q.y - p.y) < (lvl >= 3 ? 5.6 : lvl >= 1 ? 4.4 : 3.2)) ou.fire = Math.max(ou.fire, 0.01); });
    if ((S.mast.wick || 0) >= 2) S.foes.forEach((o) => { const ou = o.getUserData(); if (ou.dead || (ou.t === 'tollmaw' && ou.crowned)) return; const q = o.getPosition(); if (Math.hypot(q.x - p.x, q.y - p.y) < 4.4) { ou.soot = 1; ou.hp -= 8; if (ou.hp <= 0) SIM.kill(S, o, ou); } }); // mastery: the flare scorches foes
  } else if (u.type === 'thistle') { // lets go of a seed-bomb and flaps on
    (lvl >= 3 ? [0, -1.2, 1.2] : lvl >= 2 ? [-0.7, 0.7] : [0]).concat((S.mast.thistle || 0) >= 2 ? [1.9] : []).forEach((dx) => {
      const sb = S.world.createBody({ type: 'dynamic', position: V2(p.x + dx * 0.7, p.y - 0.7), bullet: true });
      sb.createFixture(PL.Circle(0.2), { density: 4, friction: 0.5, restitution: 0.1 }); sb.setLinearVelocity(V2(v.x * 0.35 + dx, Math.min(-3, v.y)));
      sb.setUserData({ kind: 'seed', born: S.t, big: lvl >= 1 }); S.seeds.push(sb); }); b.setLinearVelocity(V2(v.x * 1.1, Math.max(v.y, 0) + 2.5));
  } else if (u.type === 'burrow') { // dives nose-first; where he lands he digs in and pops up under the fort
    b.setLinearVelocity(V2(v.x * 0.45, Math.min(v.y, 0) - 16)); u.dig = true; u.digDir = v.x >= 0 ? 1 : -1;
  } else if (u.type === 'lily') { // tongue yank: grabs the nearest foe (or a piece if no foe is in reach) and pulls it towards her
    const reach = lvl >= 1 ? 9 : 7.5, pull = lvl >= 2 ? 9.5 : 7, dmg = (S.mast.lily || 0) >= 2 ? 10 : 6;
    const near = (list, ok) => list.map((o) => { const ou = o.getUserData(); if (!ou || ou.dead || !ok(ou) || o.getType() !== 'dynamic') return null; const q = o.getPosition(); const d = Math.hypot(q.x - p.x, q.y - p.y); return d < reach ? [d, o] : null; }).filter(Boolean).sort((x, y) => x[0] - y[0] || x[1].getUserData().id - y[1].getUserData().id).map((x) => x[1]);
    let got = near(S.foes, (ou) => !ou.phasing); const foe = got.length > 0; if (!foe) got = near(S.pieces, () => true);
    got.slice(0, lvl >= 3 && foe ? 2 : 1).forEach((o) => { const ou = o.getUserData(), q = o.getPosition(); const dx = p.x - q.x, dy = p.y - q.y, d = Math.max(0.3, Math.hypot(dx, dy)); const m = o.getMass();
      o.applyLinearImpulse(V2(dx / d * m * pull, (dy / d * 0.5 + 0.45) * m * pull), q, true);
      if (ou.kind === 'foe' && !(ou.t === 'tollmaw' && ou.crowned) && S.t >= S.grace) { ou.hp -= dmg; ou.ouchT = S.t; if (ou.hp <= 0) SIM.kill(S, o, ou); }
      S.events.push({ e: 'tongue', x: p.x, y: p.y, tx: q.x, ty: q.y, foe: ou.kind === 'foe' }); });
    if (got.length) { const q = got[0].getPosition(), d = Math.max(0.3, Math.hypot(q.x - p.x, q.y - p.y)); b.setLinearVelocity(V2(v.x * 0.5 + (q.x - p.x) / d * 6, v.y * 0.5 + (q.y - p.y) / d * 6)); }
  } else if (u.type === 'shellby') { // tucks into his shell and rolls hard along the ground
    const dir = v.x >= 0 ? 1 : -1; const sp = Math.max(Math.abs(v.x), 9) * (lvl >= 1 ? 1.35 : 1.2);
    b.setLinearVelocity(V2(dir * sp, Math.min(v.y, 0) - 4)); b.setAngularVelocity(-dir * 25); u.roll = S.t; u.rollDir = dir; u.rollT = 2.5 + (lvl >= 2 ? 1 : 0) + ((S.mast.shellby || 0) >= 2 ? 1 : 0);
  }
  return true;
};

SIM.wind = function (S) { const w = S.level.wind || 0, g = S.level.gust; if (!w && !g) return 0; const tt = S.t - (S.launchT || 0); let v = w ? w * (0.75 + 0.25 * Math.sin(tt * 0.9 + (S.used || 0) * 1.3)) : 0;
  if (g) { const k = Math.max(0, Math.sin((tt + (S.used || 0) * 0.7) * Math.PI * 2 / g.per)); v += g.str * Math.pow(k, 6); } return v; }; // Cloudspan: sharp gusts on top of the steady wind // gusts follow each shot, so a shot flies the same however long you aimed
SIM.step = function (S, dt) {
  dt = dt || 1 / 60; S.t += dt; S.n++; SIM.moveRafts(S, S.t + 2.5);
  S.rafts.forEach((rb) => { if (!rb.getUserData().mover) return; for (let ce = rb.getContactList(); ce; ce = ce.next) if (ce.contact.isTouching()) { const ou = ce.other.getUserData(); if (ou) ou.ride = S.t; } }); // riders on the sliding shelves move with them
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t !== 'tinker' || u.phasing || S.t < S.grace || !S.damageOn) return; // the Tinker King stomps up and down his platform
    const p = b.getPosition(), v = b.getLinearVelocity(); if (Math.abs(v.y) > 0.6 || Math.abs(b.getAngle()) > 0.5) return; const home = S.level.bossHome || u.home;
    if (u.dir == null) u.dir = -1; if (p.x < home.x - (S.level.walk || 1.2)) u.dir = 1; else if (p.x > home.x + (S.level.walk || 1.2)) u.dir = -1;
    b.setLinearVelocity(V2(u.dir * (0.5 + 0.3 * ((u.phase || 1) - 1)), v.y)); b.setAngularVelocity(0); u.walking = true; });
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t !== 'kite' || !S.damageOn) return; // Grumbold floats under his kite and bobs about over the gorge
    u.walking = true; if (u.phasing || (u.ouchT && S.t - u.ouchT < 0.7)) return;
    const home = S.level.bossHome || u.home, ph = u.phase || 1, ax = 0.6 + 0.45 * (ph - 1), ay = 0.5 + 0.25 * (ph - 1);
    const tx = home.x + Math.sin(S.t * (0.55 + 0.15 * ph)) * ax, ty = home.y + Math.sin(S.t * (0.9 + 0.2 * ph)) * ay; const p = b.getPosition();
    const vx = Math.max(-3, Math.min(3, (tx - p.x) * 2)); u.vx = vx; b.setLinearVelocity(V2(vx, Math.max(-3, Math.min(3, (ty - p.y) * 2)))); b.setAngularVelocity(-b.getAngle() * 3); });
  // delayed blasts (Cobble's aftershock, Puff's second puff)
  if (S.later.length) S.later = S.later.filter((q) => { if (S.t < q[0]) return true; let x = q[1], y = q[2]; if (x === null) { const hb = q[2]; if (!hb.getUserData() || hb.getUserData().gone) return false; const hp = hb.getPosition(); x = hp.x; y = hp.y; } SIM.blast(S, x, y, q[3], q[4], q[5]); return false; });
  // wind pushes everything in the air; Thistle glides (gravity only half counts while she has not hit anything)
  const wind = SIM.wind(S);
  S.flying.forEach((b) => { const u = b.getUserData(); const m = b.getMass();
    if (wind) b.applyForceToCenter(V2(m * wind, 0), true);
    if (u.type === 'thistle' && !u.hitT) { const v = b.getLinearVelocity(); b.applyForceToCenter(V2(-v.x * m * 0.04, m * SIM.G * 0.5), true); } });
  S.seeds.forEach((b) => { if (wind) b.applyForceToCenter(V2(b.getMass() * wind * 0.6, 0), true); });
  // Puff swells up and pushes things away
  S.flying.forEach((b) => {
    const u = b.getUserData();
    if (u.type === 'puff' && u.puffT !== undefined && !u.puffDone) {
      const k = Math.min(1, (S.t - u.puffT) / 0.25); const pl = SIM.up(S, 'puff'); const r = SIM.HERO.puff.r * (1 + (pl >= 3 ? 2.5 : pl >= 1 ? 2.2 : 1.9) * k);
      b.destroyFixture(b.getFixtureList()); b.createFixture(PL.Circle(r), { density: 0.25, friction: 0.6, restitution: 0.3 }); u.r = r;
      if (k >= 1) { u.puffDone = true; const p = b.getPosition(); SIM.blast(S, p.x, p.y, pl >= 3 ? 5.0 : pl >= 1 ? 4.3 : 3.6, pl >= 3 ? 36 : pl >= 2 ? 30 : 22, pl >= 2 ? 'shove' : 'puff'); if ((S.mast.puff || 0) >= 2) S.later.push([S.t + 0.45, null, b, 4.0, 26, 'shove']); }
    }
  });
  // Shellby keeps rolling while he is tucked in
  S.flying.forEach((b) => { const u = b.getUserData(); if (u.roll == null || S.t - u.roll > u.rollT) return; const v = b.getLinearVelocity(); if (v.x * u.rollDir < 9) b.applyForceToCenter(V2(b.getMass() * 24 * u.rollDir, 0), true); if (b.getAngularVelocity() * -u.rollDir < 15) b.setAngularVelocity(-u.rollDir * 15); });
  S.world.step(dt, 8, 3);
  SIM.stepTricks(S, dt);
  // icicles let go when the piece holding them is jolted or broken, and fall point first
  if (S.icicles && S.icicles.length && S.damageOn) S.icicles = S.icicles.filter((b) => { const u = b.getUserData(); if (u.dead || !u.weld) return false; const hu = u.holder.getUserData();
    const f = u.weld.getReactionForce(1 / dt); if (hu.dead || Math.hypot(f.x, f.y) > b.getMass() * SIM.G * 6) { if (!hu.dead) S.world.destroyJoint(u.weld); u.weld = null; u.falling = true; const p = b.getPosition(); S.events.push({ e: 'icicle', x: p.x, y: p.y }); return false; } return true; });
  // Burrow has dug in: he tunnels to the nearest foe ahead (or a few steps on) and the ground heaves up there
  S.flying.forEach((b) => { const u = b.getUserData(); if (u.digT == null || u.under) return; u.under = true;
    const lvl = SIM.up(S, 'burrow'), dir = u.digDir, gy = u.digY - u.r * 0.5; let best = null;
    S.foes.forEach((o) => { const ou = o.getUserData(); if (ou.dead) return; const q = o.getPosition(); const ax = (q.x - u.digX) * dir; if (ax < -0.8 || ax > 7.5) return; if (!best || Math.abs(q.x - u.digX) < Math.abs(best - u.digX)) best = q.x; });
    const px = best != null ? best : u.digX + dir * 2.5; const rad = lvl >= 3 ? 3.6 : lvl >= 1 ? 3.1 : 2.7, force = lvl >= 3 ? 42 : 34;
    S.later.push([S.t + 0.55, px, gy, rad, force, 'dig']); if (lvl >= 2 || (S.mast.burrow || 0) >= 2) S.later.push([S.t + 0.95, px + dir * 1.6, gy, rad * 0.85, force * 0.8, 'dig']);
    S.events.push({ e: 'burrow', x: u.digX, y: gy, x2: px, dt: 0.55 }); });
  // seed-bombs that touched something go off
  S.seeds = S.seeds.filter((b) => { const u = b.getUserData(); const p = b.getPosition();
    if (u.boom || p.y < SIM.WATER - 0.2 || S.t - u.born > 6) { if (u.boom || p.y >= SIM.WATER - 0.2) { S.blasts = S.blasts || []; S.blasts.push([p.x, p.y, u.big ? 'seed+' : 'seed']); } else S.events.push({ e: 'splash', x: p.x, y: SIM.WATER, s: 0.5 }); S.world.destroyBody(b); return false; } return true; });
  for (let n = 0; S.blasts && S.blasts.length && n < 20; n++) { const q = S.blasts.shift(); if (q[2] === 'seed' || q[2] === 'seed+') SIM.blast(S, q[0], q[1], q[2] === 'seed+' ? 3.0 : 2.4, 34, 'seed'); else if (q[2] === 'quake') SIM.blast(S, q[0], q[1], q[3], q[4], 'quake'); else if (q[2] === 'flare') SIM.blast(S, q[0], q[1], 2.6 + 0.7 * Math.max(0, Math.min(3, S.boon.pop || 0) - 1), 14, 'flare'); else SIM.blast(S, q[0], q[1], S.boon.kegs ? 4.4 + 0.6 * Math.min(3, S.boon.kegs) : 3.4, S.boon.kegs ? 47 + 8 * Math.min(3, S.boon.kegs) : 40, 'keg'); }
  if (S.phaseQ) { const q = S.phaseQ; S.phaseQ = null; q[1].phasing = false; SIM.nextPhase(S, q[0], q[1]); }
  // the crown comes off when something hits it hard enough
  if (S.crownHit && S.crownJoint) { S.world.destroyJoint(S.crownJoint); S.crownJoint = null; S.foes.forEach((b) => { const u = b.getUserData(); if (u.t === 'tollmaw') u.crowned = false; }); S.stat.crown = true; const q = S.crown.getPosition(); S.events.push({ e: 'crown', x: q.x, y: q.y }); }
  S.crownHit = false;
  // the river: past riverFrom, anything below the surface floats, drifts downstream and is carried away
  if (S.level.gorge) S.pieces.forEach((b) => { const u = b.getUserData(); if (!u.dead && b.getPosition().y < -4) SIM.kill(S, b, u, 'fell'); }); // Cloudspan: pieces that fall into the gorge are gone
  if (S.level.riverFrom != null && !S.level.gorge) S.bodies.concat(S.heroes).forEach((b) => {
    const u = b.getUserData(); if (!u || u.dead || u.gone || b.getType() !== 'dynamic') return; const p = b.getPosition();
    if (p.x < S.level.riverFrom || p.y > SIM.WATER + 0.1) { if (u.wet) u.wet = 0; return; }
    if (u.type === 'lily' && (u.hops || 0) < 2 + (SIM.up(S, 'lily') >= 3 ? 1 : 0)) { const v = b.getLinearVelocity(); if (v.y < -1) { u.hops = (u.hops || 0) + 1; b.setLinearVelocity(V2(v.x * 0.85, Math.max(5, -v.y * 0.75))); S.events.push({ e: 'splash', x: p.x, y: SIM.WATER, s: 0.5, hero: true, skip: true }); return; } }
    if (!u.wet) { u.wet = 0.001; S.events.push({ e: 'splash', x: p.x, y: SIM.WATER, s: u.kind === 'foe' ? u.r : u.kind === 'hero' ? 0.5 : Math.max(u.hw || 0.4, u.hh || 0.4), hero: u.kind === 'hero', foe: u.kind === 'foe' ? u.t : null }); }
    u.wet += dt; const m = b.getMass(), v = b.getLinearVelocity(), depth = Math.min(1, (SIM.WATER + 0.1 - p.y) / 0.6);
    b.applyForceToCenter(V2(m * (2.6 - v.x * 1.2), m * (SIM.G * 1.25 * depth - v.y * 2.2)), true);
    if (u.kind === 'foe' && u.wet > 1.6) { if (SIM.isBoss(u) && u.phase && u.phase < 3) { u.wet = 0; SIM.kill(S, b, u, 'washed'); } else SIM.kill(S, b, u, 'washed'); }
    else if (u.kind === 'piece' && u.wet > 2.5) SIM.kill(S, b, u, 'sink');
    else if (u.kind === 'hero' && u.wet > 0.5) u.still = 99;
  });
  // burning wood: loses hp, spreads to touching wood
  S.pieces.forEach((b) => {
    const u = b.getUserData(); if (u.dead || !u.fire) return;
    if (u.wet) { u.fire = 0; return; } // the river puts it out
    u.fire += dt; u.hp -= dt * (1 + Math.min(3, S.boon.wildfire || 0)) * (u.max / (u.m === 'hay' ? 1.1 : 2.6)) * (SIM.up(S, 'wick') >= 2 ? 1.35 : 1);
    if (u.fire > 0.7) for (let c = b.getContactList(); c; c = c.next) { const ou = c.other.getUserData(); if (ou && ou.burns && !ou.fire && !ou.dead && c.contact.isTouching()) ou.fire = 0.01; if (ou && ou.kind === 'foe' && c.contact.isTouching()) ou.soot = 1; }
    if (u.m === 'hay' && u.fire > 0.3 && !u.spread) { u.spread = true; const p = b.getPosition(); S.events.push({ e: 'hay', x: p.x, y: p.y });
      S.bodies.forEach((o) => { const ou = o.getUserData(); if (!ou || ou.dead) return; const q = o.getPosition(); const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < 2.4 && ou.burns) ou.fire = Math.max(ou.fire, 0.01); if (d < 2.0 && ou.kind === 'foe' && !(ou.t === 'tollmaw' && ou.crowned)) { ou.soot = 1; ou.hp -= 14; if (ou.hp <= 0) SIM.kill(S, o, ou); } }); }
    if (u.hp <= 0) SIM.kill(S, b, u);
  });
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.rise > 0) u.rise = Math.max(0, u.rise - dt * 1.6); });
  S.foes.forEach((b) => { const u = b.getUserData(); if (!u.ropeJ) return; const bu = u.ropeB.getUserData(); if (u.dead || (bu && (bu.dead || bu.fire > 0.4)) || u.soot) { if (!(bu && bu.dead) && !u.dead) S.world.destroyJoint(u.ropeJ); u.ropeJ = null; u.swing = false; if (!u.dead) { const q = b.getPosition(); S.events.push({ e: 'snap', x: q.x, y: q.y }); } } });
  // foes that fall off the edge of the world or sit in the river count as out
  S.foes.forEach((b) => { const u = b.getUserData(); if (!u.dead && b.getPosition().y < -3) SIM.kill(S, b, u); });
  if (S.level.icy) S.foes.forEach((b) => { const u = b.getUserData(); if (!u.dead && !SIM.isBoss(u) && b.getPosition().x > S.level.right + 4) { S.events.push({ e: 'slid', x: S.level.right + 3, y: 1 }); SIM.kill(S, b, u); } }); // Frostfen: slid off the end of the icy road
  if (S.crown && S.crown.getPosition().y < -3) { S.world.destroyBody(S.crown); S.bodies = S.bodies.filter((b) => b !== S.crown); S.crown = null; }
  if (S.dead && S.dead.length) { S.dead.forEach((b) => { S.world.destroyBody(b); }); S.bodies = S.bodies.filter((b) => !b.getUserData().dead); S.pieces = S.pieces.filter((b) => !b.getUserData().dead); S.dead.length = 0; }
  // heroes leave once they have stopped or left the field
  S.heroes = S.heroes.filter((b) => {
    const u = b.getUserData(), p = b.getPosition(), v = b.getLinearVelocity();
    const slow = Math.hypot(v.x, v.y) < 0.6; if (slow) u.still = (u.still || 0) + dt; else u.still = 0;
    const done = u.still > 0.6 || u.wet > 1.0 || (u.hitT && p.x > S.level.right + 2) || (u.hitT && S.t - u.hitT > 3.5 && !(u.roll != null && S.t - u.roll < u.rollT)); // quicker turns (v4.2): a hero that has stopped, or has been rolling about for 3.5 s after its first hit, hops off
    if (p.x > S.level.right + 25 || p.x < -30 || p.y < -10 || done || S.t - u.born > 9 || u.under) {
      S.events.push({ e: 'gone', x: p.x, y: p.y, type: u.type, r: u.r, still: done && !u.wet && !u.under, under: !!u.under, wet: !!u.wet && !u.under }); S.world.destroyBody(b); u.gone = true; return false;
    }
    return true;
  });
  S.flying = S.flying.filter((b) => !b.getUserData().gone);
  if (S.state === 'fly') {
    const alive = S.foes.some((b) => !b.getUserData().dead);
    if (!alive) S.state = 'settle';
    else if (!S.heroes.length) { if (S.emptyT == null) S.emptyT = S.t; if (SIM.quiet(S) || (S.t - S.emptyT > 1.4 && !S.seeds.length && !S.later.length && !(S.flood && S.flood.on && S.flood.h < S.flood.top))) S.state = 'settle'; } // the fort can finish wobbling while you aim
  }
};
SIM.quiet = function (S) {
  if (S.seeds.length || S.t < S.grace + 0.5 || S.later.some((q) => q[5] === 'dig') || (S.flood && S.flood.on && S.flood.h < S.flood.top) || S.pullQ.length || S.keyQ.length) return false;
  let moving = 0; S.bodies.forEach((b) => { if (b.getType() === 'dynamic' && b.isAwake() && !b.getUserData().wet && !b.getUserData().swing && !b.getUserData().walking && !(b.getUserData().ride > S.t - 0.2)) { const v = b.getLinearVelocity(); if (Math.hypot(v.x, v.y) > 0.25 || Math.abs(b.getAngularVelocity()) > 0.4) moving++; } });
  const burning = S.pieces.some((b) => b.getUserData().fire);
  return !moving && !burning;
};
// roguelike boons picked from toll chests (applied once each; 'carried' = brought along from an earlier Gauntlet fort)
SIM.BOONS = ['splits', 'giant', 'wildfire', 'hero', 'wobbly', 'combo2', 'heavy', 'acorns', 'power', 'kegs', 'pop'];
SIM.BOON_STACK = { hero: 1, power: 1 }; // these add up; the rest keep their best tier (1 common, 2 rare, 3 gold)
SIM.COMBOS = { inferno: ['wildfire', 'kegs'], boulder: ['giant', 'heavy'], firestorm: ['splits', 'pop'], jackpot: ['acorns', 'combo2'], volley: ['hero', 'power'], collapse: ['wobbly', 'heavy'] };
SIM.applyBoon = function (S, id, carried, tier) {
  const t = Math.max(1, Math.min(3, tier || 1)); const had = S.boon[id] || 0;
  S.boon[id] = SIM.BOON_STACK[id] ? had + t : Math.max(had, t); S.boonList.push(id);
  if (id === 'power') S.speedK *= 1.05 + 0.05 * t;
  if (id === 'wobbly' && S.boon.wobbly > had) { const f = (0.75 - 0.1 * S.boon.wobbly) / (had ? 0.75 - 0.1 * had : 1); S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead) return; u.hp *= f; u.max *= f; }); }
  if (id === 'hero' && !carried) { const pool = (S.level.heroes || ['bristle']); for (let i = 0; i < t; i++) S.queue.push(pool[Math.floor(S.t * 7 + i * 3) % pool.length]); }
  const fused = []; Object.keys(SIM.COMBOS).forEach((c) => { if (!S.boon[c] && SIM.COMBOS[c].every((k) => S.boon[k])) { S.boon[c] = 1; S.boonList.push(c); fused.push(c); if (!carried) S.events.push({ e: 'fuse', id: c }); } });
  return fused;
};
SIM.foesLeft = function (S) { return S.foes.filter((b) => !b.getUserData().dead).length; };

// run a whole shot headless (for the level proof). powerAt = seconds after launch to use the power, or null.
SIM.runShot = function (S, angDeg, pull, powerAt) {
  const a = angDeg * Math.PI / 180;
  SIM.launch(S, { x: Math.cos(a) * pull * SIM.SLING.speed, y: Math.sin(a) * pull * SIM.SLING.speed });
  const t0 = S.t;
  for (let i = 0; i < 60 * 14; i++) { // same rules as the game: power at a sim time, stop when settled, give up after 14 s
    if (powerAt != null && !S.abilityUsed && S.t >= t0 + powerAt - 1e-9) SIM.ability(S);
    SIM.step(S);
    if (!SIM.foesLeft(S) || S.state === 'settle') break;
  }
  S.state = 'aim'; for (let i = 0; i < 180 && SIM.foesLeft(S) && !SIM.idle(S); i++) SIM.step(S); // the fort keeps settling while the next shot is aimed
  S.state = 'aim'; S.events.length = 0;
};
// the game skips physics while waiting to aim if nothing is moving (so a replay matches the proof step for step)
SIM.idle = function (S) { return S.state === 'aim' && !S.heroes.length && SIM.quiet(S); };

if (typeof module !== 'undefined') module.exports = SIM;

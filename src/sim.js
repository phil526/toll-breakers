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
};
// ---- foes ----
SIM.FOE = {
  goblin:   { r: 0.42, density: 0.9, hp: 24, score: 5000 },
  imp:      { r: 0.36, density: 0.8, hp: 18, score: 5000 },
  mossback: { r: 0.62, density: 1.1, hp: 55, score: 7000 },
  troll:    { r: 0.95, density: 1.0, hp: 120, score: 10000 },
  tollmaw:  { r: 1.45, density: 1.0, hp: 320, score: 25000 },
};
// ---- heroes ----
SIM.HERO = {
  bristle: { r: 0.42, density: 1.6, name: 'BRISTLE', power: 'SPLITS IN THREE' },
  cobble:  { r: 0.46, density: 5.5, name: 'COBBLE', power: 'STONE DROP' },
  puff:    { r: 0.44, density: 1.2, name: 'PUFF', power: 'PUFFS UP' },
  wick:    { r: 0.38, density: 1.5, name: 'WICK', power: 'SETS WOOD ALIGHT' },
};
// piece sizes (half widths / heights)
SIM.SHAPE = {
  plank: [1.3, 0.17], long: [2.1, 0.18], post: [0.18, 0.95], tall: [0.2, 1.5],
  block: [0.5, 0.5], slab: [1.0, 0.25], brick: [0.5, 0.25], pillar: [0.25, 0.75],
  keg: [0.34, 0.4], bale: [0.6, 0.4], beam: [0.2, 0.2],
};

SIM.create = function (level, opts) {
  opts = opts || {};
  const S = {
    level, t: 0, world: PL.World({ gravity: V2(0, -SIM.G) }),
    bodies: [], foes: [], pieces: [], heroes: [], flying: [], events: [],
    score: 0, damageOn: false, queue: (level.heroes || []).slice(), used: 0,
    fires: [], kills: 0, rng: opts.seed || 1, abilityUsed: false, shotT: 0, state: 'aim',
  };
  const W = S.world;
  // ground: one long static strip plus the bridge deck (same height)
  const g = W.createBody({ type: 'static', position: V2(0, 0) });
  g.createFixture(PL.Box(200, 2, V2(60, -2), 0), { friction: 0.9 });
  g.setUserData({ kind: 'ground' });
  // static rocks / ledges the level asks for
  (level.ground || []).forEach((r) => {
    const b = W.createBody({ type: 'static', position: V2(r.x, r.y) });
    b.createFixture(PL.Box(r.w / 2, r.h / 2), { friction: 0.9 });
    b.setUserData({ kind: 'ledge', w: r.w, h: r.h, look: r.look || 'stone' });
    S.bodies.push(b);
  });
  level.pieces.forEach((p) => SIM.addPiece(S, p));
  (level.foes || []).forEach((f) => SIM.addFoe(S, f));

  W.on('post-solve', (contact, imp) => {
    if (!S.damageOn) return;
    let m = 0; const n = imp.normalImpulses; for (let i = 0; i < n.length; i++) m = Math.max(m, n[i]);
    if (m < 0.6) return;
    const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody();
    const ua = a.getUserData(), ub = b.getUserData();
    const wm = contact.getWorldManifold(null); const pt = wm && wm.points[0];
    SIM.hurt(S, a, ua, m, pt, ub); SIM.hurt(S, b, ub, m, pt, ua);
    if (ua && ub && (ua.kind === 'hero' || ub.kind === 'hero')) {
      const h = ua.kind === 'hero' ? ua : ub, o = ua.kind === 'hero' ? ub : ua;
      if (h.type === 'wick' && o.burns) o.fire = Math.max(o.fire || 0, 0.01); // Wick lights what it touches
      if (!h.hitT) h.hitT = S.t;
    }
  });
  // settle the structure before damage counts
  for (let i = 0; i < (opts.settle || 150); i++) W.step(1 / 60, 8, 3);
  S.bodies.forEach((b) => { b.setLinearVelocity(V2(0, 0)); b.setAngularVelocity(0); });
  S.damageOn = true;
  S.foeCount = S.foes.length;
  return S;
};

SIM.addPiece = function (S, p) {
  const mat = SIM.MAT[p.m || 'wood'];
  const sh = SIM.SHAPE[p.s]; if (!sh) throw new Error('shape ' + p.s);
  const b = S.world.createBody({ type: 'dynamic', position: V2(p.x, p.y), angle: (p.a || 0) * Math.PI / 180 });
  b.createFixture(PL.Box(sh[0], sh[1]), { density: mat.density, friction: mat.friction, restitution: mat.restitution });
  const u = { kind: 'piece', s: p.s, m: p.m || 'wood', hw: sh[0], hh: sh[1], hp: mat.hp * (sh[0] * sh[1] * 4 > 1.2 ? 1.6 : 1), burns: !!mat.burns, boom: !!mat.boom, fire: 0, id: S.bodies.length };
  u.max = u.hp; b.setUserData(u); S.bodies.push(b); S.pieces.push(b); return b;
};
SIM.addFoe = function (S, f) {
  const d = SIM.FOE[f.t];
  const b = S.world.createBody({ type: 'dynamic', position: V2(f.x, f.y), angularDamping: 2.5 });
  b.createFixture(PL.Circle(d.r), { density: d.density, friction: 0.8, restitution: 0.1 });
  const u = { kind: 'foe', t: f.t, r: d.r, hp: d.hp, max: d.hp, id: S.bodies.length, face: f.face || -1 };
  b.setUserData(u); S.bodies.push(b); S.foes.push(b); return b;
};

SIM.hurt = function (S, body, u, m, pt, other) {
  if (!u || u.dead) return;
  if (u.kind === 'piece' || u.kind === 'foe') {
    let k = m - 0.6;
    if (other && other.kind === 'hero') k *= (other.type === 'cobble' && u.m === 'stone') ? 1.8 : (other.type === 'bristle' && u.m === 'reed') ? 1.6 : 1.15;
    if (u.kind === 'foe') k *= 0.9;
    u.hp -= k;
    if (k > 1.5) S.events.push({ e: 'hit', x: pt ? pt.x : body.getPosition().x, y: pt ? pt.y : body.getPosition().y, m: u.m || 'foe', k, foe: u.kind === 'foe' ? u.t : null });
    if (u.hp <= 0) SIM.kill(S, body, u);
  }
};

SIM.kill = function (S, body, u) {
  if (u.dead) return; u.dead = true;
  const p = body.getPosition();
  if (u.kind === 'foe') { S.score += SIM.FOE[u.t].score; S.kills++; S.events.push({ e: 'foe', x: p.x, y: p.y, t: u.t, r: u.r }); }
  else { S.score += SIM.MAT[u.m].score; S.events.push({ e: 'break', x: p.x, y: p.y, m: u.m, s: u.s, hw: u.hw, hh: u.hh, a: body.getAngle() }); }
  S.dead = S.dead || []; S.dead.push(body);
  if (u.boom) { S.blasts = S.blasts || []; S.blasts.push([p.x, p.y]); }
};

// radial push + damage (kegs, Puff)
SIM.blast = function (S, x, y, rad, force, why) {
  S.events.push({ e: 'blast', x, y, rad, why });
  S.bodies.forEach((b) => {
    const u = b.getUserData(); if (!u || u.dead || b.getType() !== 'dynamic') return;
    const p = b.getPosition(); const dx = p.x - x, dy = p.y - y; const d = Math.hypot(dx, dy);
    if (d > rad || d < 0.01) return;
    const f = force * (1 - d / rad);
    b.applyLinearImpulse(V2(dx / d * f * b.getMass() * 0.25, (dy / d * f + f * 0.3) * b.getMass() * 0.25), p, true);
    if (why === 'keg') { u.hp -= f * 0.9 * (u.kind === 'foe' ? 1.5 : 1); if (u.hp <= 0) SIM.kill(S, b, u); }
    if (why === 'keg' && u.burns) u.fire = Math.max(u.fire, 0.01);
  });
};

// ---- the sling ----
SIM.launchVel = function (pull) { // pull = vector from rest point to pouch (pointing back)
  const len = Math.min(Math.hypot(pull.x, pull.y), SIM.SLING.maxPull);
  const a = Math.atan2(-pull.y, -pull.x);
  return { x: Math.cos(a) * len * SIM.SLING.speed, y: Math.sin(a) * len * SIM.SLING.speed };
};
SIM.launch = function (S, vel) {
  const type = S.queue.shift(); if (!type) return null;
  const h = SIM.spawnHero(S, type, SIM.SLING.x, SIM.SLING.y, vel);
  S.used++; S.abilityUsed = false; S.shotT = S.t; S.state = 'fly';
  S.events.push({ e: 'launch', type });
  return h;
};
SIM.spawnHero = function (S, type, x, y, vel, small) {
  const d = SIM.HERO[type]; const r = d.r * (small || 1);
  const b = S.world.createBody({ type: 'dynamic', position: V2(x, y), bullet: true, angularDamping: 0.4 });
  b.createFixture(PL.Circle(r), { density: d.density, friction: 0.6, restitution: 0.25 });
  b.setLinearVelocity(V2(vel.x, vel.y));
  b.setUserData({ kind: 'hero', type, r, born: S.t, trail: [] });
  S.heroes.push(b); S.flying.push(b); return b;
};
// the power of the hero in flight (tap / A / Space)
SIM.ability = function (S) {
  if (S.abilityUsed || S.state !== 'fly') return false;
  const b = S.flying[0]; if (!b) return false; const u = b.getUserData();
  if (u.hitT) return false; // only before it hits anything
  S.abilityUsed = true; const p = b.getPosition(), v = b.getLinearVelocity();
  S.events.push({ e: 'power', type: u.type, x: p.x, y: p.y });
  if (u.type === 'bristle') {
    const sp = Math.hypot(v.x, v.y), a = Math.atan2(v.y, v.x);
    [-0.2, 0.2].forEach((da) => SIM.spawnHero(S, 'bristle', p.x, p.y + da, { x: Math.cos(a + da) * sp, y: Math.sin(a + da) * sp }, 0.8));
    b.setLinearVelocity(V2(v.x, v.y));
  } else if (u.type === 'cobble') {
    b.setLinearVelocity(V2(v.x * 0.15, -26)); u.slam = true;
  } else if (u.type === 'puff') {
    u.puffT = S.t; // grows over a few frames in step()
  } else if (u.type === 'wick') {
    b.setLinearVelocity(V2(v.x * 1.5, v.y * 1.5)); u.flare = true;
    S.bodies.forEach((o) => { const ou = o.getUserData(); if (!ou || !ou.burns || ou.dead) return; const q = o.getPosition(); if (Math.hypot(q.x - p.x, q.y - p.y) < 3.2) ou.fire = Math.max(ou.fire, 0.01); });
  }
  return true;
};

SIM.step = function (S, dt) {
  dt = dt || 1 / 60; S.t += dt;
  // Puff swells up and pushes things away
  S.flying.forEach((b) => {
    const u = b.getUserData();
    if (u.type === 'puff' && u.puffT !== undefined && !u.puffDone) {
      const k = Math.min(1, (S.t - u.puffT) / 0.25); const r = SIM.HERO.puff.r * (1 + 1.9 * k);
      b.destroyFixture(b.getFixtureList()); b.createFixture(PL.Circle(r), { density: 0.25, friction: 0.6, restitution: 0.3 }); u.r = r;
      if (k >= 1) { u.puffDone = true; const p = b.getPosition(); SIM.blast(S, p.x, p.y, 3.6, 22, 'puff'); }
    }
  });
  S.world.step(dt, 8, 3);
  for (let n = 0; S.blasts && S.blasts.length && n < 20; n++) { const q = S.blasts.shift(); SIM.blast(S, q[0], q[1], 3.4, 40, 'keg'); }
  // burning wood: loses hp, spreads to touching wood
  S.pieces.forEach((b) => {
    const u = b.getUserData(); if (u.dead || !u.fire) return;
    u.fire += dt; u.hp -= dt * (u.max / 2.6);
    if (u.fire > 0.7) for (let c = b.getContactList(); c; c = c.next) { const ou = c.other.getUserData(); if (ou && ou.burns && !ou.fire && !ou.dead && c.contact.isTouching()) ou.fire = 0.01; }
    if (u.hp <= 0) SIM.kill(S, b, u);
  });
  // foes that fall off the edge of the world or sit in the river count as out
  S.foes.forEach((b) => { const u = b.getUserData(); if (!u.dead && b.getPosition().y < -3) SIM.kill(S, b, u); });
  if (S.dead && S.dead.length) { S.dead.forEach((b) => { S.world.destroyBody(b); }); S.bodies = S.bodies.filter((b) => !b.getUserData().dead); S.pieces = S.pieces.filter((b) => !b.getUserData().dead); S.dead.length = 0; }
  // heroes leave once they have stopped or left the field
  S.heroes = S.heroes.filter((b) => {
    const u = b.getUserData(), p = b.getPosition(), v = b.getLinearVelocity();
    const slow = Math.hypot(v.x, v.y) < 0.3; if (slow) u.still = (u.still || 0) + dt; else u.still = 0;
    if (p.x > S.level.right + 25 || p.x < -30 || p.y < -10 || u.still > 1.2 || S.t - u.born > 12) {
      S.events.push({ e: 'gone', x: p.x, y: p.y, type: u.type }); S.world.destroyBody(b); u.gone = true; return false;
    }
    return true;
  });
  S.flying = S.flying.filter((b) => !b.getUserData().gone);
  if (S.state === 'fly') {
    const alive = S.foes.some((b) => !b.getUserData().dead);
    if (!alive) S.state = 'settle';
    else if (!S.heroes.length && SIM.quiet(S)) S.state = 'settle';
  }
};
SIM.quiet = function (S) {
  let moving = 0; S.bodies.forEach((b) => { if (b.getType() === 'dynamic' && b.isAwake()) { const v = b.getLinearVelocity(); if (Math.hypot(v.x, v.y) > 0.25 || Math.abs(b.getAngularVelocity()) > 0.4) moving++; } });
  const burning = S.pieces.some((b) => b.getUserData().fire);
  return !moving && !burning;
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
  S.state = 'aim'; S.events.length = 0;
};
// the game skips physics while waiting to aim if nothing is moving (so a replay matches the proof step for step)
SIM.idle = function (S) { return S.state === 'aim' && !S.heroes.length && SIM.quiet(S); };

if (typeof module !== 'undefined') module.exports = SIM;

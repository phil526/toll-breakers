// TOLL BREAKERS - the bridges of the River Wend, in the order you travel downstream (the route never doubles back).
'use strict';
const LEVELS = (function () {
  // builders: each returns the y of its top surface. x is the centre.
  function L() { const o = { pieces: [], foes: [], ground: [] }; return o; }
  const P = (o, s, x, y, m, a) => { o.pieces.push({ s, x: +x.toFixed(3), y: +y.toFixed(3), m: m || 'wood', a: a || 0 }); };
  const F = (o, t, x, y, extra) => { o.foes.push(Object.assign({ t, x, y }, extra || {})); };
  // v4 foes: a Rope Goblin swinging under a beam between two tall posts; a Shield Ogre in front of a hut; a Toadstool Shaman inside one
  function swingGate(o, x, base, F2) { P(o, 'tall', x - 1.6, base + 1.5); P(o, 'tall', x + 1.6, base + 1.5); P(o, 'long', x, base + 3.18); F(o, 'ropegob', x, base + 1.25, { rope: { x, y: base + 3.0 } }); if (F2) F(o, F2, x, base + 3.81); return base + 3.36; }
  function ogreHut(o, x, base, m) { const y = hut(o, x + 0.6, base, m); F(o, 'goblin', x + 0.6, base + 0.45); F(o, 'ogre', x - 1.25, base + 0.8); return y; }
  function shamanHut(o, x, base, m) { let y = hut(o, x, base, m); F(o, 'shaman', x, base + 0.45); y = hut(o, x, y); F(o, 'goblin', x, y + 0.45); return y; }
  // two posts and a plank across: 2.2 m wide, 1.9 m tall posts
  function hut(o, x, y, m, top) {
    const postS = m === 'stone' ? 'pillar' : 'post', ph = m === 'stone' ? 0.75 : 0.95, off = m === 'stone' ? 1.0 : 1.1;
    P(o, postS, x - off, y + ph, m); P(o, postS, x + off, y + ph, m);
    const ts = top || (m === 'stone' ? 'slab' : 'plank'), th = m === 'stone' ? 0.25 : 0.17;
    P(o, ts, x, y + ph * 2 + th, m);
    return y + ph * 2 + th * 2;
  }
  function blocks(o, x, y, n, m, s) { s = s || 'block'; const h = s === 'brick' ? 0.25 : 0.5; for (let i = 0; i < n; i++) P(o, s, x, y + h + i * h * 2, m); return y + n * h * 2; }
  function roof(o, x, y, m) { P(o, 'beam', x - 0.9, y + 0.2, m); P(o, 'beam', x + 0.9, y + 0.2, m); P(o, 'plank', x, y + 0.54, m); return y + 0.68; }
  function keg(o, x, y) { P(o, 'keg', x, y + 0.4, 'keg'); return y + 0.8; }
  function deck(o, x, w, h) { o.ground.push({ x, y: h / 2, w, h, look: 'bridge' }); return h; }
  // v4.3 puzzle pieces: a keystone holds up everything within kr of it; levers drop a portcullis, swing a log or open a sluice; a toll gate splits two forts
  function keyst(o, x, y, kr) { o.pieces.push({ s: 'block', x: +x.toFixed(3), y: +(y + 0.5).toFixed(3), m: 'key', a: 0, kr }); return y + 1; }
  function lever(o, x, y, act, extra) { o.levers = o.levers || []; o.levers.push(Object.assign({ x, y, act }, extra || {})); }
  function gate(o, x, y, h, hw) { o.gate = { x, y, h: h || 3.0, hw: hw || 1.5 }; }
  function sign(o, x, y) { P(o, 'sign', x, y + 0.42, 'sign'); return y + 0.84; }
  function raft(o, x, w, extra) { o.rafts = o.rafts || []; o.rafts.push(Object.assign({ x, y: -0.12, w, h: 0.5 }, extra || {})); return 0.13; }
  function rope(o, x1, y1, x2, y2) { o.ropes = o.ropes || []; o.ropes.push({ x1, y1, x2, y2 }); }
  // every bridge hides one toll chest: on the highest flat top with room for it
  const HS = { plank: [1.3, 0.17], long: [2.1, 0.18], post: [0.18, 0.95], tall: [0.2, 1.5], block: [0.5, 0.5], slab: [1.0, 0.25], brick: [0.5, 0.25], pillar: [0.25, 0.75], keg: [0.34, 0.4], bale: [0.6, 0.4], beam: [0.2, 0.2], sign: [0.7, 0.42], rope: [0.34, 0.08], chest: [0.36, 0.28], cage: [0.45, 0.5], icicle: [0.18, 0.4] };
  function placeChest(o) { const c = spotFor(o, 'chest'); if (c) o.pieces.push(c); }
  function spotFor(o, kind) { // a free spot on the highest flat top for a chest (or a cage)
    const SZ = HS[kind]; const flat = o.pieces.filter((p) => ['plank', 'long', 'slab', 'block'].includes(p.s) && p.m !== 'ice' && !p.a).sort((a, b) => (b.y + HS[b.s][1]) - (a.y + HS[a.s][1]));
    for (const p of flat) { const top = p.y + HS[p.s][1]; const hw = HS[p.s][0];
      for (const off of [0.55, -0.55, 0.9, -0.9, 0]) { if (Math.abs(off) + SZ[0] * 0.84 > hw) continue; const cx = p.x + off, cy = top + SZ[1] + 0.01;
        const hitP = o.pieces.some((q) => q !== p && Math.abs(q.x - cx) < HS[q.s][0] + SZ[0] + 0.04 && Math.abs(q.y - cy) < HS[q.s][1] + SZ[1] + 0.02);
        const hitF = o.foes.some((f) => Math.hypot(f.x - cx, f.y - cy) < SZ[1] + 0.17 + (f.t === 'tollmaw' ? 1.45 : f.t === 'troll' ? 0.95 : f.t === 'mossback' ? 0.62 : 0.42) || (Math.abs(f.x - cx) < 1.6 && f.y > cy && f.y < cy + 2.2));
        if (!hitP && !hitF) return { s: kind, x: +cx.toFixed(3), y: +cy.toFixed(3), m: kind, a: 0 }; } }
    if (kind === 'cage') for (const g of (o.ground || []).filter((q) => q.look === 'bridge')) { // else on the bridge deck itself, in a gap between the huts
      const top = g.y + g.h / 2, cy = top + SZ[1] + 0.01;
      for (let cx = g.x + g.w / 2 - 0.8; cx > g.x - g.w / 2 + 0.8; cx -= 0.25) {
        const hitP = o.pieces.some((q) => Math.abs(q.x - cx) < HS[q.s][0] + SZ[0] + 0.15 && Math.abs(q.y - cy) < HS[q.s][1] + SZ[1] + 0.05);
        const hitF = o.foes.some((f) => Math.abs(f.x - cx) < SZ[0] + 1.0 && f.y < cy + 3);
        if (!hitP && !hitF) return { s: kind, x: +cx.toFixed(3), y: +cy.toFixed(3), m: kind, a: 0 }; } }
    return null;
  }
  function fin(o, name, heroes, extra) { if (!o.noChest && !o.pieces.some((p) => p.m === 'chest')) placeChest(o); let r = 0; o.pieces.forEach((p) => r = Math.max(r, p.x)); o.foes.forEach((f) => r = Math.max(r, f.x)); (o.rafts || []).forEach((q) => r = Math.max(r, q.x + q.w / 2 - 2)); o.right = r + 3; o.left = -7; o.name = name; o.heroes = heroes; Object.assign(o, extra || {}); return o; }

  const out = [];
  // ---------- MILLRACE BRIDGE ----------
  { const o = L(); // 1-1: first toll booth, two goblins
    let y = hut(o, 24, 0); F(o, 'goblin', 24, 0.45); F(o, 'goblin', 24, y + 0.45);
    hut(o, 27.4, 0); P(o, 'post', 29.6, 0.95, 'reed');
    out.push(fin(o, 'Millrace Bridge', ['bristle', 'bristle', 'bristle'], { area: 0, goal: { k: 'spare', n: 2 }, tip: 'DRAG BACK ON THE SLING AND LET GO. TAP IN FLIGHT: BRISTLE SPLITS IN THREE' })); }
  { const o = L(); // 1-2: two-storey booth, stone base
    const d = deck(o, 28, 10, 1.2);
    let y = hut(o, 25.5, d); F(o, 'goblin', 25.5, d + 0.45); y = hut(o, 25.5, y); F(o, 'goblin', 25.5, y + 0.45);
    blocks(o, 29, d, 2, 'stone'); y = hut(o, 31, d); F(o, 'goblin', 31, d + 0.45); y = roof(o, 31, y); sign(o, 31, y);
    out.push(fin(o, 'Millrace Weighhouse', ['bristle', 'cobble', 'bristle', 'bristle'], { area: 0, goal: { k: 'sign' }, tip: 'COBBLE IS HEAVY. TAP IN FLIGHT AND HE DROPS LIKE A STONE' })); }
  { const o = L(); // 1-3: the toll gate with the TOLL sign, an imp and goblins behind reed walls
    const d = deck(o, 30, 14, 1.2);
    P(o, 'bale', 23.6, d + 0.4, 'hay'); P(o, 'bale', 23.6, d + 1.2, 'hay');
    let y = hut(o, 26.5, d); F(o, 'goblin', 26.5, d + 0.45); y = hut(o, 26.5, y); F(o, 'imp', 26.5, y + 0.4);
    keg(o, 29.2, d);
    y = hut(o, 31.8, d); F(o, 'goblin', 31.8, d + 0.45); y = hut(o, 31.8, y); P(o, 'long', 32.6, y + 0.18); F(o, 'goblin', 31.2, y + 0.73);
    P(o, 'tall', 34.6, d + 1.5); F(o, 'imp', 35.6, d + 0.4);
    lever(o, 36.75, d, 'port', { px: 35.65, py: d + 3.3, hw: 0.62, hh: 0.85 }); // v4.3: knock the lever and the portcullis drops on the imp
    out.push(fin(o, 'Millrace Toll Gate', ['bristle', 'wick', 'cobble', 'bristle'], { area: 0, goal: { k: 'kegs' }, tip: 'WICK SETS WOOD ALIGHT AND KEGS GO BOOM. HIT THE LEVER TO DROP THE PORTCULLIS' })); }
  // ---------- WEIR CROSSING ----------
  { const o = L(); // 2-1: stone towers, first Mossback
    const d = deck(o, 31, 14, 1.4);
    let y = hut(o, 26, d, 'stone'); F(o, 'goblin', 26, d + 0.45); y = hut(o, 26, y); F(o, 'goblin', 26, y + 0.45);
    y = blocks(o, 29.3, keyst(o, 29.3, d, 3.6), 2, 'stone'); P(o, 'plank', 30.4, y + 0.14, 'ice'); // v4.3: the gold-rune keystone holds up both towers
    y = hut(o, 31.6, d, 'stone'); F(o, 'mossback', 31.6, d + 0.62); y = hut(o, 31.6, y, 'stone'); F(o, 'imp', 31.6, y + 0.4);
    keg(o, 34.2, d); P(o, 'bale', 35.8, d + 0.4, 'reed'); F(o, 'goblin', 35.8, d + 1.25);
    out.push(fin(o, 'Weir Crossing', ['puff', 'bristle', 'cobble', 'wick'], { area: 1, wind: 1.6, riverFrom: 38, goal: { k: 'washed', n: 1 }, tip: 'BREAK THE GOLD-RUNE KEYSTONE AND EVERYTHING IT HOLDS UP COMES DOWN. WIND BENDS YOUR SHOT' })); }
  { const o = L(); // 2-2: the sluice house, high and narrow
    const d = deck(o, 31, 12, 1.4);
    let y = d; for (let i = 0; i < 3; i++) { y = hut(o, 28, y); F(o, i === 2 ? 'mossback' : 'goblin', 28, y - (i === 2 ? 0 : 0) + (i === 2 ? 0.62 : 0.45)); }
    keg(o, 30.6, d); keg(o, 30.6, d + 0.8);
    y = d; for (let i = 0; i < 2; i++) { y = hut(o, 33.2, y, i ? 'wood' : 'stone'); } F(o, 'imp', 33.2, d + 0.4); F(o, 'goblin', 33.2, y + 0.45);
    o.ground.push({ x: 36.4, y: d + 1.6, w: 1.0, h: 3.2, look: 'stone' }); o.ground.push({ x: 41.6, y: d + 1.6, w: 1.0, h: 3.2, look: 'stone' });
    rope(o, 36.9, d + 3.15, 41.1, d + 3.15); F(o, 'goblin', 39.0, d + 3.7);
    lever(o, 36.4, d + 3.2, 'flood', { x0: 25.4, x1: 35.9, base: d, top: d + 3.0 }); // v4.3: the sluice lever floods the bottom two floors
    out.push(fin(o, 'Sluice House', ['bristle', 'wick', 'puff', 'cobble', 'bristle'], { area: 1, wind: -1.2, riverFrom: 42.1, goal: { k: 'rope' }, tip: 'HIT THE SLUICE LEVER ON THE STONE PILLAR TO FLOOD THE SLUICE HOUSE. SNAP THE ROPE BRIDGE TOO' })); }
  { const o = L(); // 2-3: first troll, Grumbold, behind a stone wall
    const d = deck(o, 32, 16, 1.4);
    blocks(o, 25.5, d, 3, 'moss'); blocks(o, 26.5, d, 2, 'moss'); P(o, 'bale', 26.5, d + 2.4, 'hay');
    let y = hut(o, 29.6, d, 'stone', 'slab'); P(o, 'pillar', 28.6, y + 0.75, 'stone'); P(o, 'pillar', 30.6, y + 0.75, 'stone'); P(o, 'slab', 29.6, y + 1.75, 'stone'); F(o, 'goblin', 29.6, y + 0.45);
    F(o, 'troll', 33.4, d + 0.95); P(o, 'tall', 32.0, d + 1.5); P(o, 'tall', 34.8, d + 1.5); P(o, 'long', 33.4, d + 3.18);
    F(o, 'goblin', 33.4, d + 3.81); keg(o, 36.6, d); F(o, 'goblin', 37.8, d + 0.45);
    out.push(fin(o, 'Grumbold\'s Toll', ['cobble', 'bristle', 'wick', 'puff'], { area: 1, wind: 1.0, riverFrom: 40, goal: { k: 'moss' }, tip: 'MOSSY STONE: ONLY COBBLE CAN CRACK IT. TROLLS TAKE A LOT OF KNOCKING DOWN' })); }
  // ---------- TOLLMAW'S GATE ----------
  { const o = L(); // 3-1: twin trolls
    const d = deck(o, 33, 18, 1.6);
    let y = hut(o, 26, d, 'stone'); F(o, 'imp', 26, d + 0.4); y = hut(o, 26, y); F(o, 'goblin', 26, y + 0.45);
    P(o, 'tall', 28.4, d + 1.5); P(o, 'tall', 31.2, d + 1.5); P(o, 'long', 29.8, d + 3.18); F(o, 'troll', 29.8, d + 0.95);
    keg(o, 32.6, d); P(o, 'tall', 34.0, d + 1.5); P(o, 'tall', 36.8, d + 1.5); P(o, 'long', 35.4, d + 3.18); F(o, 'troll', 35.4, d + 0.95);
    F(o, 'goblin', 35.4, d + 3.73); blocks(o, 38.6, d, 2, 'stone'); F(o, 'mossback', 38.6, d + 2.62);
    lever(o, 24.3, d, 'log', { px: 35.4, py: d + 6.8, len: 5.6, side: 1, from: 100 }); // v4.3: the battering log swings through both troll gates
    out.push(fin(o, 'Twin Trolls\' Span', ['thistle', 'cobble', 'wick', 'puff', 'cobble'], { area: 2, goal: { k: 'spare', n: 1 }, tip: 'THISTLE THE OWL GLIDES: TAP TO DROP A SEED-BOMB. THE LEVER BY THE FIRST HUT LETS GO OF THE BATTERING LOG' })); }
  { const o = L(); // 3-2: the keg store, and (v4.3) a second fort behind a toll gate
    const d = deck(o, 38, 26, 1.6);
    let y = hut(o, 27, d); keg(o, 26.5, d); keg(o, 27.5, d); y = hut(o, 27, y); F(o, 'goblin', 27, y + 0.45);
    y = hut(o, 30.4, d, 'stone'); F(o, 'mossback', 30.4, d + 0.62); y = hut(o, 30.4, y, 'stone'); F(o, 'mossback', 30.4, y + 0.62);
    keg(o, 33, d); keg(o, 33, d + 0.8); y = hut(o, 35.6, d); F(o, 'troll', 35.6, y + 0.95);
    gate(o, 38.4, d, 3.0, 1.5);
    y = hut(o, 41.2, d, 'stone'); F(o, 'goblin', 41.2, d + 0.45); y = hut(o, 41.2, y); F(o, 'imp', 41.2, y + 0.4); keg(o, 43.4, d);
    P(o, 'tall', 44.8, d + 1.5); P(o, 'tall', 47.6, d + 1.5); P(o, 'long', 46.2, d + 3.18); F(o, 'mossback', 46.2, d + 0.62); F(o, 'goblin', 46.2, d + 3.81);
    out.push(fin(o, 'Powder Store', ['wick', 'thistle', 'puff', 'cobble', 'bristle', 'cobble', 'wick'], { area: 2, goal: { k: 'kegs' }, tip: 'TWO FORTS: CLEAR THE FIRST AND THE TOLL GATE OPENS ON THE SECOND' })); }
  { const o = L(); // 3-3: OLD TOLLMAW on his gatehouse
    const d = deck(o, 35, 22, 1.8);
    blocks(o, 26, d, 3, 'stone'); F(o, 'goblin', 26, d + 3.45);
    let y = hut(o, 29, d, 'stone'); F(o, 'imp', 29, d + 0.4); y = hut(o, 29, y); F(o, 'goblin', 29, y + 0.45);
    keg(o, 31.6, d);
    [33.4, 35.4, 37.4].forEach((x) => { P(o, 'pillar', x, d + 0.75, 'stone'); P(o, 'pillar', x, d + 2.25, 'stone'); });
    P(o, 'slab', 34.4, d + 3.25, 'stone'); P(o, 'slab', 36.4, d + 3.25, 'stone');
    F(o, 'mossback', 34.4, d + 0.62); F(o, 'mossback', 36.4, d + 0.62);
    F(o, 'tollmaw', 35.4, d + 3.5 + 1.45);
    keg(o, 39.6, d); y = hut(o, 41.6, d, 'stone'); F(o, 'troll', 41.6, y + 0.95); P(o, 'chest', 43.7, d + 0.29, 'chest');
    // what his lads put back up when he is knocked down (phase 2, then phase 3)
    const re1 = L(); [33.4, 37.4].forEach((x) => P(re1, 'pillar', x, d + 0.75, 'stone')); P(re1, 'slab', 34.4, d + 1.75, 'stone'); P(re1, 'slab', 36.4, d + 1.75, 'stone'); keg(re1, 31.6, d); P(re1, 'bale', 39.4, d + 0.4, 'hay');
    const re2 = L(); [33.4, 37.4].forEach((x) => P(re2, 'post', x, d + 0.95)); P(re2, 'long', 35.4, d + 2.08); P(re2, 'bale', 31.8, d + 0.4, 'hay'); keg(re2, 39.4, d);
    out.push(fin(o, 'Old Tollmaw\'s Gatehouse', ['cobble', 'bristle', 'wick', 'puff', 'cobble', 'thistle'], { area: 2, boss: true, bossHome: { x: 35.4, y: d + 3.5 + 1.45 },
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble'], ['bristle', 'puff']], goal: { k: 'spare', n: 1 },
      tip: 'OLD TOLLMAW GETS UP TWICE. THE THIRD TIME, KNOCK HIS IRON CROWN OFF FIRST' })); }
  // ---------- THE MOONLIT FERRY (forts on bobbing rafts) ----------
  { const o = L(); // 4-1: the ferry landing
    let t = raft(o, 24, 5.4); let y = hut(o, 23.4, t); F(o, 'goblin', 23.4, t + 0.45); F(o, 'goblin', 23.4, y + 0.45); keg(o, 25.6, t);
    t = raft(o, 31, 4.6, { ph: 1.7 }); y = hut(o, 31, t, 'stone'); F(o, 'imp', 31, t + 0.4); sign(o, 31, y); P(o, 'chest', 32.75, t + 0.29, 'chest');
    out.push(fin(o, 'Ferry Landing', ['bristle', 'thistle', 'cobble', 'bristle'], { area: 3, riverFrom: 9, goal: { k: 'washed', n: 2 }, tip: 'THE FORTS FLOAT. KNOCK THEM OFF THE RAFTS INTO THE RIVER' })); }
  { const o = L(); // 4-2: lantern rafts, ice and a crosswind
    let t = raft(o, 23.5, 4.4); let y = hut(o, 23.5, t, 'wood', 'plank'); P(o, 'plank', 23.5, y + 0.17, 'ice'); F(o, 'goblin', 23.5, t + 0.45); F(o, 'imp', 23.5, y + 0.74);
    t = raft(o, 29.5, 4.6, { ph: 2.2 }); y = blocks(o, 28.6, t, 2, 'ice'); F(o, 'mossback', 30.4, t + 0.62); F(o, 'goblin', 28.6, y + 0.45);
    t = raft(o, 35.5, 4.4, { ph: 0.6 }); y = hut(o, 35.5, t, 'stone'); F(o, 'goblin', 35.5, t + 0.45); y = hut(o, 35.5, y); F(o, 'imp', 35.5, y + 0.4);
    out.push(fin(o, 'Lantern Rafts', ['wick', 'puff', 'thistle', 'bristle', 'cobble'], { area: 3, riverFrom: 9, wind: -1.4, goal: { k: 'ice' }, tip: 'ICE IS SLIPPERY AND SHATTERS' })); }
  { const o = L(); // 4-3: the ferryman's toll, a troll on the big raft behind a mossy wall
    let t = raft(o, 25, 4, { amp: 0.08 }); blocks(o, 24.4, t, 2, 'moss'); blocks(o, 25.6, t, 1, 'moss'); F(o, 'imp', 25.6, t + 1.4);
    t = raft(o, 33, 8.4, { amp: 0.07, per: 4 }); let y = hut(o, 30.6, t, 'stone'); F(o, 'goblin', 30.6, t + 0.45); F(o, 'mossback', 30.6, y + 0.62);
    P(o, 'tall', 33.2, t + 1.5); P(o, 'tall', 35.6, t + 1.5); P(o, 'long', 34.4, t + 3.18); F(o, 'troll', 34.4, t + 0.95); sign(o, 34.4, t + 3.36); keg(o, 36.6, t);
    out.push(fin(o, 'The Ferryman\'s Toll', ['cobble', 'thistle', 'wick', 'puff', 'bristle', 'cobble'], { area: 3, riverFrom: 9, wind: 0.8, goal: { k: 'sign' } })); }
  // ---------- the daily bridge: a fort built from the date (same for everyone that day) ----------
  out.daily = function (seed) {
    let st = seed >>> 0 || 1; const R = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; }; const pick = (a) => a[Math.floor(R() * a.length)];
    const o = L(); const area = Math.floor(R() * 4); const onRafts = area === 3; const deckH = onRafts ? 0 : 1.2 + Math.round(R() * 3) * 0.2;
    let x = 24 + R() * 2; const n = 3 + Math.floor(R() * 2); const goals = ['spare'];
    if (!onRafts) deck(o, x + n * 3.4 / 2 + 1, n * 3.6 + 6, deckH);
    for (let i = 0; i < n; i++) {
      const base = onRafts ? raft(o, x, 4.2, { ph: R() * 6 }) : deckH; const kind = pick(['hut', 'hut', 'tower', 'gate', 'keg']); let y;
      if (kind === 'hut') { const m = pick(['wood', 'wood', 'stone']); y = hut(o, x, base, m); F(o, pick(['goblin', 'imp']), x, base + 0.45); if (R() < 0.6) { y = hut(o, x, y); F(o, pick(['goblin', 'goblin', 'mossback']), x, y + 0.62); } if (R() < 0.35) { sign(o, x, y); goals.push('sign'); } }
      else if (kind === 'tower') { const m = pick(['stone', 'ice', 'moss', 'stone']); y = blocks(o, x, base, 2 + Math.floor(R() * 2), m); F(o, 'goblin', x, y + 0.45); if (m === 'ice') goals.push('ice'); if (m === 'moss') goals.push('moss'); }
      else if (kind === 'gate') { P(o, 'tall', x - 1.2, base + 1.5); P(o, 'tall', x + 1.2, base + 1.5); P(o, 'long', x, base + 3.18); F(o, R() < 0.5 ? 'troll' : 'mossback', x, base + (R() < 0.5 ? 0.95 : 0.62)); if (R() < 0.5) F(o, 'goblin', x, base + 3.81); }
      else { keg(o, x - 0.5, base); P(o, 'bale', x + 0.8, base + 0.4, 'hay'); F(o, 'imp', x + 0.8, base + 1.2); goals.push('kegs'); }
      x += 3.4 + R() * 0.6;
    }
    const pool = ['bristle', 'cobble', 'puff', 'wick', 'thistle']; const heroes = []; for (let i = 0; i < 4 + (n > 3 ? 1 : 0); i++) heroes.push(pick(pool));
    const k = pick(goals); const goal = k === 'spare' ? { k, n: 1 } : { k };
    return fin(o, 'Daily Bridge', heroes, { area, goal, wind: R() < 0.4 ? Math.round((R() - 0.5) * 30) / 10 : 0, riverFrom: onRafts ? 9 : undefined, daily: true });
  };
  // three side jobs on every bridge (finish all three to win that bridge's painted card)
  const JOBS = [
    [{ k: 'chest' }, { k: 'first' }, { k: 'shots', n: 1 }],
    [{ k: 'chest' }, { k: 'combo', n: 2 }, { k: 'shots', n: 2 }],
    [{ k: 'chest' }, { k: 'burn', n: 3 }, { k: 'combo', n: 3 }],
    [{ k: 'chest' }, { k: 'shots', n: 2 }, { k: 'combo', n: 2 }],
    [{ k: 'chest' }, { k: 'combo', n: 3 }, { k: 'burn', n: 2 }],
    [{ k: 'chest' }, { k: 'shots', n: 3 }, { k: 'first' }],
    [{ k: 'chest' }, { k: 'combo', n: 2 }, { k: 'shots', n: 4 }],
    [{ k: 'chest' }, { k: 'combo', n: 3 }, { k: 'burn', n: 4 }],
    [{ k: 'chest' }, { k: 'shots', n: 6 }, { k: 'combo', n: 2 }],
    [{ k: 'chest' }, { k: 'washed', n: 3 }, { k: 'shots', n: 2 }],
    [{ k: 'chest' }, { k: 'combo', n: 2 }, { k: 'shots', n: 3 }],
    [{ k: 'chest' }, { k: 'shots', n: 3 }, { k: 'first' }],
  ];
  out.forEach((lv, i) => { lv.jobs = JOBS[i]; });
  // forts built from a seed: the weekly Tollmaw challenge and the gauntlet use the same builder as the daily bridge
  out.build = function (seed, opt) {
    let st = seed >>> 0 || 1; const R = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; }; const pick = (a) => a[Math.floor(R() * a.length)];
    const o = L(); const area = opt.area != null ? opt.area : Math.floor(R() * 3); const onRafts = area === 3; const deckH = onRafts ? 0 : 1.2 + Math.round(R() * 3) * 0.2;
    let x = 24 + R() * 2; const n = opt.n; const big = opt.big || 0;
    const step = opt.v4 ? 4.4 : 3.6; if (!onRafts) deck(o, x + (n + (opt.tollmaw ? 1 : 0)) * step / 2 + 1, (n + (opt.tollmaw ? 1.4 : 0)) * step + 6, deckH);
    for (let i = 0; i < n; i++) {
      const base = onRafts ? raft(o, x, 4.2, { ph: R() * 6 }) : deckH; const kind = pick(opt.v4 && !onRafts ? ['hut', 'hut', 'tower', 'gate', 'keg', 'ogre', 'swing', 'shaman'] : ['hut', 'hut', 'tower', 'gate', 'keg']); let y;
      if (kind === 'ogre') { ogreHut(o, x, base, pick(['wood', 'stone'])); x += 4.2 + R() * 0.6; continue; }
      if (kind === 'swing') { swingGate(o, x, base, R() < 0.5 ? 'goblin' : null); x += 4.0 + R() * 0.6; continue; }
      if (kind === 'shaman') { shamanHut(o, x, base, pick(['wood', 'stone'])); x += 3.4 + R() * 0.6; continue; }
      const foe = (a) => R() < big ? pick(['mossback', 'mossback', 'troll']) : a;
      if (kind === 'hut') { const m = pick(['wood', 'wood', 'stone']); y = hut(o, x, base, m); const f1 = foe(pick(['goblin', 'imp'])); F(o, f1 === 'troll' ? 'mossback' : f1, x, base + (f1 === 'goblin' ? 0.45 : f1 === 'imp' ? 0.4 : 0.62)); if (R() < 0.6) { y = hut(o, x, y); const f2 = pick(['goblin', 'goblin', 'mossback']); F(o, f2, x, y + (f2 === 'goblin' ? 0.45 : 0.62)); } }
      else if (kind === 'tower') { const m = pick(['stone', 'ice', 'moss', 'stone']); y = blocks(o, x, base, 2 + Math.floor(R() * 2), m); F(o, 'goblin', x, y + 0.45); }
      else if (kind === 'gate') { P(o, 'tall', x - 1.2, base + 1.5); P(o, 'tall', x + 1.2, base + 1.5); P(o, 'long', x, base + 3.18); const t = R() < 0.4 + big ? 'troll' : 'mossback'; F(o, t, x, base + (t === 'troll' ? 0.95 : 0.62)); if (R() < 0.5) F(o, 'goblin', x, base + 3.81); }
      else { keg(o, x - 0.5, base); P(o, 'bale', x + 0.8, base + 0.4, 'hay'); F(o, 'imp', x + 0.8, base + 1.2); }
      x += 3.4 + R() * 0.6;
    }
    if (opt.tollmaw) { const base = onRafts ? raft(o, x + 0.8, 5.2, { ph: R() * 6, amp: 0.06 }) : deckH; x += 0.8; P(o, 'tall', x - 1.75, base + 1.5, 'stone'); P(o, 'tall', x + 1.75, base + 1.5, 'stone'); P(o, 'long', x, base + 3.18, 'stone'); F(o, 'tollmaw', x, base + 1.46); }
    if (opt.twist === 'ice') o.pieces.forEach((p) => { if (p.m === 'wood') p.m = 'ice'; });
    if (opt.cage) { const c = spotFor(o, 'cage'); if (c) o.pieces.push(c); }
    for (let c = 1; c < (opt.chests || 1); c++) placeChest(o);
    let heroes = opt.heroes;
    if (!heroes) { const pool = opt.twist === 'nocobble' ? ['bristle', 'puff', 'wick', 'thistle'] : ['bristle', 'cobble', 'puff', 'wick', 'thistle']; heroes = []; for (let i = 0; i < (opt.nHeroes || 4 + (n > 3 ? 1 : 0)); i++) heroes.push(pick(pool)); }
    const wind = opt.twist === 'gale' ? (R() < 0.5 ? -1 : 1) * 2.4 : (opt.windOK && R() < 0.4 ? Math.round((R() - 0.5) * 30) / 10 : 0);
    return fin(o, opt.name, heroes, { area, goal: opt.goal || { k: 'spare', n: 1 }, wind, riverFrom: onRafts ? 9 : undefined, daily: true, twist: opt.twist });
  };
  out.weekly = function (seed) { const tw = ['gale', 'ice', 'nocobble', 'rafts', 'big'][seed % 5]; return out.build(seed * 7919 + 13, { name: 'Tollmaw\'s Weekly Toll', n: 3, tollmaw: true, twist: tw, area: tw === 'rafts' ? 3 : 2, big: tw === 'big' ? 0.6 : 0.15, nHeroes: tw === 'nocobble' ? 7 : 6, windOK: true }); };
  out.gauntlet = function (seed, k, heroes, node) { return out.build(seed + k * 7717, { name: (node === 'elite' ? 'Elite Fort ' : node === 'chest' ? 'Treasure Fort ' : 'Gauntlet Fort ') + (k + 1), v4: k >= 1, n: Math.min(4, 2 + Math.floor(k / 3) + (node === 'elite' ? 1 : 0)), big: Math.min(0.75, k * 0.06 + (node === 'elite' ? 0.3 : 0)), area: k % 4 === 3 ? 3 : k % 3, heroes, windOK: k > 2, cage: k % 2 === 1, chests: node === 'chest' ? 2 : 1 }); };
  // par: how many heroes a good run needs (the level proof's shots plus one)
  [2, 2, 2, 4, 3, 2, 5, 7, 8, 2, 3, 2].forEach((n, i) => { out[i].par = n; });
  // caged friends sit on these bridges (only added by the game, so the proof's levels stay the same)
  // ---------- BEYOND THE WEND (map 2; game index 100 + i) ----------
  // 0-15: four areas of three bridges and a boss; 16-17: secret bridges (3-star the bridge before); 18-19: bonus forts up the side paths
  const wend = [];
  const icicle = (o, x, yUnder) => P(o, 'icicle', x, yUnder - 0.4, 'ice'); // hangs under the piece whose underside is at yUnder
  { const o = L(); // 5-1 Frostfen Ford: an icy road, ice huts, icicles over the goblins' heads
    const d = deck(o, 28.5, 13, 1.2);
    let y = hut(o, 24.5, d, 'ice'); F(o, 'goblin', 24.5, d + 0.45); icicle(o, 24.5, y - 0.34);
    y = hut(o, 28.3, d); F(o, 'goblin', 28.3, d + 0.45); icicle(o, 28.3, y - 0.34); y = hut(o, 28.3, y, 'ice'); F(o, 'imp', 28.3, y + 0.4);
    ogreHut(o, 33.2, d, 'stone');
    wend[0] = fin(o, 'Frostfen Ford', ['shellby', 'burrow', 'bristle', 'cobble'], { area: 4, icy: true, goal: { k: 'spare', n: 1 }, tip: 'THE ROAD IS ICE: EVERYTHING SLIDES. KNOCK THE HUTS TO DROP THEIR ICICLES' }); }
  { const o = L(); // 5-2 Icicle Arch: three icicles over a Shield Ogre, and a Rope Goblin
    const d = deck(o, 30, 15, 1.2);
    P(o, 'tall', 25.4, d + 1.5); P(o, 'tall', 28.6, d + 1.5); P(o, 'long', 27, d + 3.18);
    [26.0, 27.0, 28.0].forEach((x) => icicle(o, x, d + 3.0)); F(o, 'ogre', 27.2, d + 0.8); F(o, 'goblin', 27, d + 3.81);
    swingGate(o, 32.6, d, 'goblin');
    let y = hut(o, 36.4, d, 'ice'); F(o, 'imp', 36.4, d + 0.4);
    wend[1] = fin(o, 'Icicle Arch', ['lily', 'cobble', 'burrow', 'wick', 'bristle'], { area: 4, icy: true, goal: { k: 'ice' }, tip: 'HIT THE ARCH AND THE ICICLES FALL ON THE OGRE' }); }
  { const o = L(); // 5-3 Frozen Falls Lookout: a Toadstool Shaman behind an ice tower
    const d = deck(o, 30.5, 17, 1.4);
    shamanHut(o, 24.4, d, 'stone');
    let y = blocks(o, 27.8, d, 3, 'ice'); F(o, 'goblin', 27.8, y + 0.45);
    y = hut(o, 31.2, d); F(o, 'mossback', 31.2, d + 0.62); icicle(o, 30.6, y - 0.34); y = hut(o, 31.2, y, 'ice'); F(o, 'imp', 31.2, y + 0.4);
    ogreHut(o, 35.4, d, 'wood');
    wend[2] = fin(o, 'Frozen Falls Lookout', ['shellby', 'lily', 'wick', 'burrow', 'cobble', 'bristle'], { area: 4, icy: true, goal: { k: 'spare', n: 1 }, tip: 'THE TOADSTOOL SHAMAN HEALS HIS FRIENDS. GET HIM FIRST' }); }
  { const o = L(); // 5-4 the Frost Troll Queen's hall
    const d = deck(o, 34, 22, 1.8);
    let y = hut(o, 25.6, d, 'ice'); F(o, 'goblin', 25.6, d + 0.45); icicle(o, 25.6, y - 0.34);
    shamanHut(o, 29, d, 'stone');
    [32.4, 34.4, 36.4].forEach((x) => { P(o, 'pillar', x, d + 0.75, 'stone'); P(o, 'pillar', x, d + 2.25, 'stone'); });
    P(o, 'slab', 33.4, d + 3.25, 'stone'); P(o, 'slab', 35.4, d + 3.25, 'stone');
    F(o, 'mossback', 33.4, d + 0.62); F(o, 'mossback', 35.4, d + 0.62);
    F(o, 'frostqueen', 34.4, d + 3.5 + 1.35);
    y = hut(o, 40, d); F(o, 'troll', 40, y + 0.95);
    const re1 = L(); [32.4, 36.4].forEach((x) => P(re1, 'pillar', x, d + 0.75, 'ice')); P(re1, 'slab', 33.4, d + 1.75, 'ice'); P(re1, 'slab', 35.4, d + 1.75, 'ice');
    const re2 = L(); [32.4, 36.4].forEach((x) => P(re2, 'post', x, d + 0.95)); P(re2, 'long', 34.4, d + 2.08); P(re2, 'plank', 29, d + 2.2);
    wend[3] = fin(o, 'The Frost Troll Queen', ['cobble', 'shellby', 'wick', 'burrow', 'lily', 'bristle'], { area: 4, icy: true, boss: true, bossName: 'THE FROST TROLL QUEEN', bossHome: { x: 34.4, y: d + 3.5 + 1.35 },
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble', 'wick'], ['shellby', 'bristle']], goal: { k: 'spare', n: 1 },
      phaseText: [['THE FROST TROLL QUEEN GETS BACK UP!', 'HER GOBLINS RAISE ICE WALLS. MORE HEROES JOIN YOU'], ['THE QUEEN FREEZES HER FORT!', 'EVERY WOODEN PIECE IS ICE NOW: IT SLIDES AND SHATTERS']],
      tip: 'THE FROST TROLL QUEEN GETS UP TWICE. THE SECOND TIME SHE TURNS HER FORT TO ICE' }); }
  { const o = L(); // secret: Snowdrift Hollow (3-star Icicle Arch)
    const d = deck(o, 30, 16, 1.0);
    [24.6, 27.4, 30.2].forEach((x, k) => { const y = hut(o, x, d, k === 1 ? 'stone' : 'ice'); F(o, k === 1 ? 'shaman' : 'goblin', x, d + 0.45); icicle(o, x + 0.5, y - 0.34); });
    swingGate(o, 34, d, 'imp');
    wend[16] = fin(o, 'Snowdrift Hollow', ['burrow', 'lily', 'shellby', 'wick'], { area: 4, icy: true, secret: true, goal: { k: 'ice' }, tip: 'A SECRET BRIDGE! THREE ICICLES, THREE HUTS' }); }
  { const o = L(); // bonus fort: the Smugglers' Icehouse (up the side path from Frozen Falls Lookout)
    const d = deck(o, 29, 14, 1.2);
    let y = blocks(o, 24.6, d, 2, 'ice'); F(o, 'goblin', 24.6, y + 0.45);
    keg(o, 26.6, d); keg(o, 26.6, d + 0.8); y = hut(o, 29, d, 'ice'); F(o, 'ropegob', 29, d + 0.45); P(o, 'chest', 30.9, d + 0.29, 'chest');
    ogreHut(o, 33.4, d, 'ice');
    wend[18] = fin(o, 'Smugglers\' Icehouse', ['wick', 'burrow', 'shellby', 'lily'], { area: 4, icy: true, bonus: true, goal: { k: 'kegs' }, tip: 'A BONUS FORT FULL OF POWDER KEGS. DOUBLE ACORNS' }); }
  // ---------- BRAMBLE BOG (area 5): mud that bogs heroes down, lily-pad forts that sink, the Bog Hag's bubble shields ----------
  const B = { bubble: true };
  { const o = L(); // 6-1 Bramble Ford: a muddy road, two goblins already in bubbles
    const d = deck(o, 28.5, 13, 1.2);
    let y = hut(o, 24.4, d); F(o, 'goblin', 24.4, d + 0.45, B); y = hut(o, 24.4, y); F(o, 'imp', 24.4, y + 0.4);
    y = blocks(o, 28, d, 2, 'stone'); F(o, 'goblin', 28, y + 0.45);
    y = hut(o, 31.6, d, 'wood'); F(o, 'mossback', 31.6, d + 0.62); F(o, 'goblin', 31.6, y + 0.45, B);
    wend[4] = fin(o, 'Bramble Ford', ['lily', 'bristle', 'cobble', 'wick', 'shellby'], { area: 5, mud: true, goal: { k: 'spare', n: 1 }, tip: 'MUD SLOWS YOUR HEROES DOWN. A BUBBLE TAKES THE FIRST HIT: POP IT, THEN HIT AGAIN' }); }
  { const o = L(); // 6-2 Lily Pad Landing: forts on lily pads over the bog pool; every hero that lands on a pad sinks it a bit more
    let t = raft(o, 22.6, 4.2, { lily: true, amp: 0.06 }); let y = hut(o, 22.6, t); F(o, 'goblin', 22.6, t + 0.45); F(o, 'imp', 22.6, y + 0.4);
    t = raft(o, 28.4, 4.6, { lily: true, amp: 0.06, ph: 1.7 }); y = hut(o, 28.4, t, 'stone'); F(o, 'goblin', 28.4, t + 0.45, B); y = hut(o, 28.4, y); F(o, 'goblin', 28.4, y + 0.45);
    t = raft(o, 34.2, 4.2, { lily: true, amp: 0.06, ph: 0.6 }); y = blocks(o, 33.4, t, 2); F(o, 'imp', 33.4, y + 0.4); F(o, 'mossback', 35.1, t + 0.62);
    wend[5] = fin(o, 'Lily Pad Landing', ['cobble', 'lily', 'shellby', 'bristle', 'puff'], { area: 5, riverFrom: 9, goal: { k: 'washed', n: 2 }, tip: 'LILY PADS SINK A LITTLE EACH TIME A HERO LANDS ON ONE. SINK THEM AND THE FOES GO IN THE BOG' }); }
  { const o = L(); // 6-3 Toadstool Thicket: mud, a shaman, a swinging goblin and a bubbled ogre
    const d = deck(o, 30.5, 17, 1.4);
    shamanHut(o, 24.2, d);
    swingGate(o, 28.6, d, 'imp');
    const y = ogreHut(o, 33.6, d, 'stone'); F(o, 'goblin', 34.2, y + 0.45, B);
    o.foes.forEach((f) => { if (f.t === 'ogre') f.bubble = true; });
    wend[6] = fin(o, 'Toadstool Thicket', ['shellby', 'wick', 'lily', 'burrow', 'cobble', 'bristle'], { area: 5, mud: true, goal: { k: 'spare', n: 1 }, tip: 'THE OGRE IS IN A BUBBLE: POP IT, THEN HIT HIM FROM ABOVE' }); }
  { const o = L(); // 6-4 the Bog Hag's hut on stilts
    const d = deck(o, 34, 22, 1.8);
    let y = hut(o, 25.4, d); F(o, 'goblin', 25.4, d + 0.45); F(o, 'imp', 25.4, y + 0.4);
    y = blocks(o, 29.2, d, 2, 'stone'); F(o, 'goblin', 29.2, y + 0.45);
    [32.4, 34.4, 36.4].forEach((x) => { P(o, 'tall', x, d + 1.5, 'stone'); }); P(o, 'long', 34.4, d + 3.18, 'stone');
    F(o, 'mossback', 33.4, d + 0.62); F(o, 'goblin', 35.4, d + 0.45);
    F(o, 'boghag', 34.4, d + 3.36 + 1.3);
    y = hut(o, 40, d, 'stone'); F(o, 'troll', 40, y + 0.95);
    const re1 = L(); [32.4, 36.4].forEach((x) => P(re1, 'post', x, d + 0.95)); P(re1, 'long', 34.4, d + 2.08);
    const re2 = L(); [32.4, 36.4].forEach((x) => P(re2, 'pillar', x, d + 0.75, 'stone')); P(re2, 'slab', 33.4, d + 1.75, 'stone'); P(re2, 'slab', 35.4, d + 1.75, 'stone');
    wend[7] = fin(o, 'The Bog Hag', ['cobble', 'lily', 'wick', 'shellby', 'burrow', 'bristle'], { area: 5, mud: true, boss: true, bossName: 'THE BOG HAG', bossHome: { x: 34.4, y: d + 3.36 + 1.3 },
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble', 'puff'], ['shellby', 'bristle']], goal: { k: 'spare', n: 1 },
      phaseText: [['THE BOG HAG GETS BACK UP!', 'NOW SHE BUBBLES TWO OF HER LADS BEFORE EVERY FLING'], ['THE BOG HAG BUBBLES HERSELF!', 'POP HER BUBBLE, THEN HIT HER AGAIN QUICK']],
      tip: 'BEFORE EVERY FLING THE BOG HAG BLOWS A BUBBLE ROUND ONE OF HER LADS. A BUBBLE TAKES ONE HIT' }); }
  { const o = L(); // secret: Frogspawn Pond (3-star Lily Pad Landing)
    let t = raft(o, 23, 4.0, { lily: true, amp: 0.05 }); F(o, 'goblin', 22.2, t + 0.45, B); F(o, 'goblin', 23.8, t + 0.45, B);
    t = raft(o, 28.6, 4.6, { lily: true, amp: 0.05, ph: 1.1 }); let y = hut(o, 28.6, t); F(o, 'shaman', 28.6, t + 0.45); F(o, 'imp', 28.6, y + 0.4, B);
    t = raft(o, 34.2, 4.0, { lily: true, amp: 0.05, ph: 2.4 }); keg(o, 33.4, t); F(o, 'mossback', 34.9, t + 0.62, B);
    wend[17] = fin(o, 'Frogspawn Pond', ['lily', 'cobble', 'shellby', 'wick', 'puff'], { area: 5, riverFrom: 9, secret: true, goal: { k: 'washed', n: 3 }, tip: 'A SECRET BRIDGE! EVERY FOE IS IN A BUBBLE, BUT BUBBLES DON\'T STOP THE BOG' }); }
  // ---------- COGWHEEL MILL (area 6): spinning gears, sliding shelves, pulley lifts, the Tinker King in his walking barrel ----------
  const gear = (o, x, y, r, w) => { o.gears = o.gears || []; o.gears.push({ x, y, r, w }); };
  const mover = (o, x, y, w, ax, per, ph) => { o.rafts = o.rafts || []; o.rafts.push({ x, y, w, h: 0.3, ax, amp: 0, tilt: 0, per: per || 4, ph: ph || 0, mover: true }); return y + 0.15; };
  const lift = (o, x1, x2, y, top, w) => { o.lifts = o.lifts || []; o.lifts.push({ x1, x2, y, top, w: w || 1.8 }); return y + 0.14; };
  { const o = L(); // 7-1 Millwheel Yard: two big gears turn between the huts; whatever lands on them gets flung
    const d = deck(o, 29, 14, 1.2);
    let y = hut(o, 24, d); F(o, 'goblin', 24, d + 0.45); F(o, 'imp', 24, y + 0.4);
    gear(o, 26.9, d + 0.9, 0.85, 1.4);
    y = hut(o, 29.8, d, 'stone'); F(o, 'goblin', 29.8, d + 0.45); y = hut(o, 29.8, y); F(o, 'goblin', 29.8, y + 0.45);
    gear(o, 32.7, d + 0.9, 0.85, -1.4);
    y = blocks(o, 35, d, 2); F(o, 'mossback', 35, y + 0.62);
    wend[8] = fin(o, 'Millwheel Yard', ['bristle', 'cobble', 'wick', 'burrow', 'puff'], { area: 6, goal: { k: 'spare', n: 1 }, tip: 'THE GEARS SPIN: ANYTHING THAT LANDS ON ONE GETS FLUNG' }); }
  { const o = L(); // 7-2 Sliding Shelves: goblins ride planks that slide side to side
    const d = deck(o, 30.5, 18, 1.2);
    let y = hut(o, 24, d); F(o, 'goblin', 24, d + 0.45);
    let t = mover(o, 29.5, d + 3.4, 3.4, 1.2, 4.2); F(o, 'goblin', 29.5, t + 0.45);
    t = mover(o, 31.5, d + 1.0, 3.4, -1.2, 4.2); F(o, 'imp', 31.5, t + 0.4);
    y = hut(o, 36.6, d, 'stone'); F(o, 'mossback', 36.6, d + 0.62); F(o, 'goblin', 36.6, y + 0.45);
    wend[9] = fin(o, 'Sliding Shelves', ['lily', 'bristle', 'thistle', 'cobble', 'wick'], { area: 6, goal: { k: 'spare', n: 1 }, tip: 'THE SHELVES SLIDE: TIME YOUR FLING. LILY\'S TONGUE PULLS FOES RIGHT OFF THEM' }); }
  { const o = L(); // 7-3 The Pulley Lift: drop something on one platform and the other shoots up
    const d = deck(o, 30.5, 17, 1.2);
    let y = hut(o, 24, d); F(o, 'goblin', 24, d + 0.45);
    P(o, 'tall', 29, d + 1.5, 'stone'); P(o, 'tall', 31, d + 1.5, 'stone'); P(o, 'long', 30, d + 3.18, 'stone'); F(o, 'imp', 29.2, d + 3.36 + 0.4); F(o, 'imp', 30.8, d + 3.36 + 0.4);
    const t = lift(o, 26.6, 33.4, d + 0.6, d + 4.2, 1.8); F(o, 'goblin', 26.6, t + 0.45); F(o, 'goblin', 33.4, t + 0.45);
    ogreHut(o, 37.4, d, 'stone');
    wend[10] = fin(o, 'The Pulley Lift', ['cobble', 'shellby', 'bristle', 'wick', 'burrow', 'lily'], { area: 6, goal: { k: 'spare', n: 1 }, tip: 'LAND A HEAVY HERO ON ONE LIFT AND THE OTHER ONE FLINGS ITS GOBLIN UP' }); }
  { const o = L(); // 7-4 the Tinker King's workshop
    const d = deck(o, 34, 22, 1.8);
    let y = hut(o, 25.4, d); F(o, 'goblin', 25.4, d + 0.45); F(o, 'imp', 25.4, y + 0.4);
    gear(o, 28.6, d + 0.9, 0.85, 1.5);
    o.ground.push({ x: 34.4, y: d + 1.2, w: 5.6, h: 2.4, look: 'stone' }); const top = d + 2.4;
    F(o, 'tinker', 34.4, top + 1.26);
    F(o, 'goblin', 30.6, d + 0.45);
    y = hut(o, 38.8, d); F(o, 'goblin', 38.8, d + 0.45);
    y = hut(o, 41.4, d); F(o, 'troll', 41.4, y + 0.95);
    const re1 = L(); P(re1, 'post', 32.2, top + 0.95); P(re1, 'post', 36.6, top + 0.95); P(re1, 'long', 34.4, top + 2.08);
    const re2 = L(); P(re2, 'pillar', 32.2, top + 0.75, 'stone'); P(re2, 'pillar', 36.6, top + 0.75, 'stone'); P(re2, 'slab', 33.2, top + 1.75, 'stone'); P(re2, 'slab', 35.6, top + 1.75, 'stone');
    wend[11] = fin(o, 'The Tinker King', ['cobble', 'bristle', 'wick', 'shellby', 'lily', 'burrow'], { area: 6, boss: true, bossName: 'THE TINKER KING', bossHome: { x: 34.4, y: top + 1.26 }, walk: 1.3,
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble', 'puff'], ['shellby', 'thistle']], goal: { k: 'spare', n: 1 },
      phaseText: [['THE TINKER KING GETS BACK UP!', 'HE WINDS HIS BARREL UP: HE WALKS FASTER NOW'], ['THE TINKER KING AT FULL STEAM!', 'HE STOMPS UP AND DOWN FASTER THAN EVER']],
      tip: 'THE TINKER KING WALKS UP AND DOWN IN HIS BARREL. TIME YOUR FLING' }); }
  // ---------- CLOUDSPAN HEIGHTS (area 7): stone pillars over a gorge, rope bridges, gusts, and Grumbold on his kite ----------
  const cliff = (o, x, top, w) => { o.ground.push({ x, y: (top - 9) / 2, w, h: top + 9, look: 'stone' }); return top; }; // a stone pillar rising out of the gorge
  const CS = { area: 7, gorge: true, riverFrom: 21 };
  { const o = L(); // 8-1 Windy Ledge: two pillars and a rope bridge; gusts come in sharp bursts
    let t = cliff(o, 26, 1.2, 3.6); let y = hut(o, 26, t); F(o, 'goblin', 26, t + 0.45); F(o, 'imp', 26, y + 0.4);
    const t2 = cliff(o, 34.4, 2.0, 3.6); rope(o, 27.8, t, 32.6, t2); F(o, 'goblin', 30.2, (t + t2) / 2 + 0.55);
    y = blocks(o, 34.4, t2, 2, 'stone'); F(o, 'mossback', 34.4, y + 0.62); keg(o, 35.7, t2);
    wend[12] = fin(o, 'Windy Ledge', ['puff', 'bristle', 'cobble', 'lily', 'wick'], Object.assign({ wind: 0.5, gust: { per: 5, str: 3.2 }, goal: { k: 'rope' }, tip: 'GUSTS SWEEP THE GORGE IN SHARP BURSTS. ANYTHING THAT FALLS IN IS GONE FOR GOOD' }, CS)); }
  { const o = L(); // 8-2 Rope Walk: three pillars, two rope bridges, a swinging goblin, and a keystone tower on the far pillar
    let t = cliff(o, 25, 1.6, 3.0); let y = hut(o, 25, t); F(o, 'goblin', 25, t + 0.45); F(o, 'imp', 25, y + 0.4);
    const t2 = cliff(o, 32, 2.4, 3.6); rope(o, 26.5, t, 30.2, t2); F(o, 'goblin', 28.35, (t + t2) / 2 + 0.55);
    swingGate(o, 32, t2, 'goblin');
    const t3 = cliff(o, 40.2, 1.6, 5.0); rope(o, 33.8, t2, 37.7, t3); F(o, 'goblin', 35.75, (t2 + t3) / 2 + 0.55);
    y = hut(o, 39, t3); F(o, 'goblin', 39, t3 + 0.45); y = blocks(o, 41.4, keyst(o, 41.4, t3, 3.0), 2, 'stone'); F(o, 'mossback', 41.4, y + 0.62);
    wend[13] = fin(o, 'Rope Walk', ['bristle', 'wick', 'lily', 'cobble', 'puff', 'shellby'], Object.assign({ wind: -0.4, gust: { per: 6, str: -2.6 }, goal: { k: 'spare', n: 1 }, tip: 'BURN A ROPE BRIDGE AND ITS GOBLIN DROPS INTO THE GORGE. FIND THE KEYSTONE ON THE FAR PILLAR' }, CS)); }
  { const o = L(); // 8-3 Eagle's Gate: one long cliff top, two forts with a toll gate between, a lever that lets the battering log go
    const t = cliff(o, 34, 1.4, 20);
    let y = hut(o, 25.6, t); F(o, 'goblin', 25.6, t + 0.45); y = hut(o, 25.6, y); F(o, 'goblin', 25.6, y + 0.45);
    ogreHut(o, 29.0, t, 'stone');
    gate(o, 32.6, t, 3.0, 1.5);
    shamanHut(o, 36.0, t, 'wood'); P(o, 'tall', 38.6, t + 1.5); P(o, 'tall', 41.4, t + 1.5); P(o, 'long', 40.0, t + 3.18); F(o, 'troll', 40.0, t + 0.95); F(o, 'goblin', 40.0, t + 3.81);
    lever(o, 43.4, t, 'log', { px: 40.0, py: t + 6.4, len: 5.0, side: 1, from: 95 });
    wend[14] = fin(o, 'Eagle\'s Gate', ['bristle', 'cobble', 'wick', 'puff', 'shellby', 'lily', 'burrow'], Object.assign({ wind: 0.6, gust: { per: 5.5, str: 2.8 }, goal: { k: 'spare', n: 1 }, tip: 'CLEAR THE FIRST FORT TO OPEN THE GATE. THE LEVER AT THE FAR END LETS THE BATTERING LOG GO' }, CS)); }
  { const o = L(); // 8-4 Grumbold's Kite: he bobs over the gorge on his kite, tied to the far pillar
    let t = cliff(o, 25.4, 1.2, 4.2); let y = hut(o, 25.4, t, 'stone'); F(o, 'goblin', 25.4, t + 0.45); y = hut(o, 25.4, y); F(o, 'imp', 25.4, y + 0.4);
    const t2 = cliff(o, 39.6, 1.8, 5.0); rope(o, 27.5, t, 37.1, t2); F(o, 'goblin', 30.6, t + 0.6); F(o, 'goblin', 34.2, t2 - 0.05);
    y = hut(o, 38.6, t2, 'stone'); F(o, 'goblin', 38.6, t2 + 0.45); P(o, 'tall', 41.4, t2 + 1.5, 'stone'); F(o, 'mossback', 41.4, t2 + 3.62);
    F(o, 'kite', 32.6, 6.4);
    const re1 = L(); y = hut(re1, 38.6, t2 + 2.24); const re2 = L(); P(re2, 'long', 31.6, t + 2.0, 'rope');
    wend[15] = fin(o, 'Grumbold\'s Kite', ['cobble', 'bristle', 'wick', 'lily', 'puff', 'shellby'], Object.assign({ wind: 0.4, gust: { per: 5, str: 3.0 }, boss: true, bossName: 'GRUMBOLD THE KITE TROLL', bossHome: { x: 32.6, y: 6.4 }, kiteAnchor: { x: 41.4, y: t2 + 3.0 },
      rebuild: [re1.pieces, []], phaseHeroes: [['cobble', 'thistle'], ['shellby', 'puff', 'bristle']], goal: { k: 'spare', n: 1 },
      phaseText: [['GRUMBOLD CLIMBS BACK UP HIS STRING!', 'HE LETS OUT MORE STRING: HE SWOOPS WIDER NOW'], ['GRUMBOLD RIDES THE STORM!', 'HE DIVES AND SOARS ALL OVER THE GORGE']],
      tip: 'GRUMBOLD BOBS ABOUT ON HIS KITE OVER THE GORGE. TIME YOUR FLING AND WATCH THE GUSTS' }, CS)); }
  { const o = L(); // bonus fort up the side path: the Cloud Market, kegs everywhere and double acorns
    let t = cliff(o, 26, 1.4, 4.4); keg(o, 25, t); keg(o, 25, t + 0.8); let y = hut(o, 26.8, t); F(o, 'goblin', 26.8, t + 0.45); F(o, 'goblin', 26.8, y + 0.45);
    const t2 = cliff(o, 35, 2.2, 4.4); rope(o, 28.2, t, 32.8, t2); F(o, 'imp', 30.5, (t + t2) / 2 + 0.5);
    keg(o, 34, t2); y = hut(o, 35.6, t2); F(o, 'goblin', 35.6, t2 + 0.45); keg(o, 35.6, y); F(o, 'imp', 36.9, t2 + 0.4);
    wend[19] = fin(o, 'Cloud Market', ['wick', 'bristle', 'lily', 'puff'], Object.assign({ wind: 0.3, gust: { per: 6, str: 2.4 }, bonus: true, goal: { k: 'kegs' }, tip: 'A BONUS FORT: EVERY ACORN COUNTS DOUBLE HERE' }, CS)); }
  // ---------- MAP 3: THE TOLL KING'S REALM (Philip 6 Dec: "later stages, like a fortress and a castle"); game index 200 + i (wend[100 + i]) ----------
  // stone bases rise out of the moat; Goblin Archers shoot at the queue; drawbridges crash down outwards when their lever is knocked
  const moat = (o, x, top, w) => { o.ground.push({ x, y: (top - 3) / 2, w, h: top + 3, look: 'stone' }); return top; };
  const wall = (o, x, base, n) => { let y = blocks(o, x, base, n, 'stone'); P(o, 'brick', x, y + 0.25, 'stone'); return y + 0.5; }; // a stone wall stack with a battlement brick on top
  const FT = { area: 8, riverFrom: 19 }, CT = { area: 9, riverFrom: 19 };
  { const o = L(); // 9-1 Moat Watch: an outpost in the moat, a raised drawbridge, the gatehouse behind it
    const t = moat(o, 29, 1.6, 10); moat(o, 21.4, 0.9, 1.4); F(o, 'goblin', 21.4, 0.9 + 0.45);
    let y = hut(o, 25.8, t, 'stone'); F(o, 'goblin', 25.8, t + 0.45); F(o, 'archer', 25.3, y + 0.45);
    lever(o, 26.5, y, 'draw', { px: 24.2, py: t, len: 3.2 }); // the drawbridge stands at the front of the gatehouse; its lever is on the roof
    y = wall(o, 30, t, 3); F(o, 'archer', 30, y + 0.45); y = hut(o, 32.6, t); F(o, 'goblin', 32.6, t + 0.45); F(o, 'imp', 32.6, y + 0.4);
    wend[100] = fin(o, 'Moat Watch', ['bristle', 'cobble', 'wick', 'thistle', 'puff'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'GOBLIN ARCHERS SHOOT AT YOUR HEROES. KNOCK THE LEVER ON THE GATEHOUSE AND THE DRAWBRIDGE CRASHES DOWN' }, FT)); }
  { const o = L(); // 9-2 Archers' Wall: a long wall, three archers on the battlements, a keystone in the middle
    const t = moat(o, 30, 1.4, 12);
    let y = wall(o, 25.4, t, 3); F(o, 'archer', 25.4, y + 0.45);
    y = blocks(o, 28.2, keyst(o, 28.2, t, 3.2), 2, 'stone'); P(o, 'slab', 28.2, y + 0.25, 'stone'); F(o, 'archer', 28.2, y + 0.95);
    y = wall(o, 31, t, 3); F(o, 'archer', 31, y + 0.45); F(o, 'goblin', 29.6, t + 0.45); F(o, 'goblin', 26.8, t + 0.45);
    y = hut(o, 34, t, 'stone'); F(o, 'mossback', 34, t + 0.62); F(o, 'goblin', 34, y + 0.45);
    wend[101] = fin(o, 'Archers\' Wall', ['bristle', 'cobble', 'puff', 'wick', 'thistle', 'bristle'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'THREE ARCHERS ON THE WALL. THE KEYSTONE IN THE MIDDLE HOLDS IT ALL UP' }, FT)); }
  { const o = L(); // 9-3 The Bailey Gate: an outer bailey with a drawbridge, a toll gate, the inner tower
    const t = moat(o, 32, 1.4, 16);
    lever(o, 26.0, t + 2.24, 'draw', { px: 24.4, py: t, len: 3.2 }); let y = hut(o, 26.0, t, 'stone'); F(o, 'goblin', 26.0, t + 0.45); moat(o, 21.4, 0.8, 1.4); F(o, 'archer', 21.4, 0.8 + 0.45);
    y = wall(o, 28.6, t, 2); F(o, 'archer', 28.6, y + 0.45);
    gate(o, 31.2, t, 3.0, 1.5);
    y = hut(o, 34.6, t, 'stone'); F(o, 'goblin', 34.6, t + 0.45); y = hut(o, 34.6, y); F(o, 'archer', 34.6, y + 0.45); y = wall(o, 37.2, t, 3); F(o, 'mossback', 37.2, y + 0.62);
    wend[102] = fin(o, 'The Bailey Gate', ['cobble', 'bristle', 'wick', 'puff', 'thistle', 'cobble', 'bristle'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'CLEAR THE OUTER BAILEY TO OPEN THE TOLL GATE. THE LEVER ON THE HUT ROOF DROPS THE DRAWBRIDGE' }, FT)); }
  { const o = L(); // 9-4 Captain Brassjaw: the fortress captain behind his shield, archers on the walls
    const t = moat(o, 32, 1.6, 16);
    let y = wall(o, 25.6, t, 3); F(o, 'archer', 25.6, y + 0.45); y = hut(o, 28.4, t, 'stone'); F(o, 'goblin', 28.4, t + 0.45);
    F(o, 'captain', 32.4, t + 1.2);
    y = wall(o, 35.8, t, 4); F(o, 'archer', 35.8, y + 0.45); y = hut(o, 38.4, t); F(o, 'goblin', 38.4, t + 0.45);
    const re1 = L(); hut(re1, 28.4, t, 'stone'); const re2 = L(); blocks(re2, 30.2, t, 2, 'stone');
    wend[103] = fin(o, 'Captain Brassjaw', ['cobble', 'bristle', 'thistle', 'wick', 'puff', 'shellby'], Object.assign({ boss: true, bossName: 'CAPTAIN BRASSJAW', bossHome: { x: 32.4, y: t + 1.2 },
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble', 'thistle'], ['shellby', 'puff', 'bristle']], summon: [[{ t: 'archer', x: 28.4, y: t + 2.3 }], [{ t: 'archer', x: 30.2, y: t + 2.5 }, { t: 'archer', x: 25.6, y: t + 3.5 }]], goal: { k: 'spare', n: 1 },
      phaseText: [['CAPTAIN BRASSJAW GETS BACK UP!', 'HE CALLS AN ARCHER UP ONTO THE WALL'], ['BRASSJAW BLOWS HIS HORN!', 'TWO MORE ARCHERS. HIS SHIELD STILL BLOCKS FROM THE FRONT']],
      tip: 'CAPTAIN BRASSJAW\'S SHIELD BLOCKS HITS FROM THE FRONT. DROP HEROES ON HIM FROM ABOVE' }, FT)); }
  { const o = L(); // 10-1 Castle Gate: a portcullis over the gate, towers either side
    const t = moat(o, 31, 1.6, 14);
    let y = wall(o, 25, t, 4); F(o, 'archer', 25, y + 0.45); y = hut(o, 27.6, t, 'stone'); F(o, 'goblin', 27.6, t + 0.45); F(o, 'imp', 27.6, y + 0.4);
    P(o, 'tall', 29.6, t + 1.5, 'stone'); F(o, 'ogre', 30.8, t + 0.8); lever(o, 32.6, t, 'port', { px: 31.0, py: t + 3.3, hw: 0.75, hh: 0.9 });
    y = wall(o, 34.2, t, 4); F(o, 'archer', 34.2, y + 0.45); y = hut(o, 36.6, t); F(o, 'goblin', 36.6, t + 0.45);
    wend[104] = fin(o, 'Castle Gate', ['bristle', 'cobble', 'thistle', 'wick', 'puff', 'shellby'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'THE PORTCULLIS HANGS OVER THE OGRE. KNOCK THE LEVER BEHIND HIM' }, CT)); }
  { const o = L(); // 10-2 Twin Towers: two tall towers full of archers, a keystone at the foot of the far one
    const t = moat(o, 31, 1.4, 14);
    let y = t; for (let i = 0; i < 3; i++) { y = hut(o, 26.4, y, i ? 'wood' : 'stone'); F(o, i === 2 ? 'archer' : 'goblin', 26.4, y + 0.45); }
    blocks(o, 31.4, t, 2, 'stone'); blocks(o, 33.4, t, 2, 'stone'); blocks(o, 32.4, keyst(o, 32.4, t, 3.4), 1, 'stone'); P(o, 'slab', 32.4, t + 2.25, 'stone'); // the far tower stands on a keystone between two stone columns
    const yf = t + 2.5; y = hut(o, 32.4, yf, 'stone'); F(o, 'goblin', 32.4, yf + 0.45); y = hut(o, 32.4, y); F(o, 'archer', 32.4, y + 0.45);
    F(o, 'goblin', 29.4, t + 0.45); P(o, 'post', 29.4 + 0.9, t + 0.95);
    wend[105] = fin(o, 'Twin Towers', ['bristle', 'cobble', 'puff', 'wick', 'thistle', 'cobble'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'TWO TALL TOWERS. BREAK THE KEYSTONE AT THE FOOT OF THE FAR ONE' }, CT)); }
  { const o = L(); // 10-3 The Great Hall: a battering ram hangs over the hall; a shaman heals the guards
    const t = moat(o, 32.5, 1.6, 18);
    let y = wall(o, 25, t, 3); F(o, 'archer', 25, y + 0.45); shamanHut(o, 28.2, t, 'stone');
    P(o, 'tall', 31.4, t + 1.5, 'stone'); P(o, 'tall', 34.6, t + 1.5, 'stone'); P(o, 'long', 33, t + 3.18, 'stone'); F(o, 'troll', 33, t + 0.95); F(o, 'archer', 33, t + 3.81);
    lever(o, 37.4, t, 'log', { px: 33, py: t + 6.6, len: 5.2, side: 1, from: 95 }); y = hut(o, 39.2, t); F(o, 'goblin', 39.2, t + 0.45);
    wend[106] = fin(o, 'The Great Hall', ['wick', 'cobble', 'bristle', 'thistle', 'puff', 'shellby', 'cobble'], Object.assign({ goal: { k: 'spare', n: 1 }, tip: 'BURN THE SHAMAN\'S HUT. THE LEVER AT THE BACK LETS THE BATTERING RAM SWING THROUGH THE HALL' }, CT)); }
  { const o = L(); // 10-4 The Toll King: on top of his keep, archers on the towers either side
    const t = moat(o, 33.5, 1.6, 20);
    let y = wall(o, 25.6, t, 4); F(o, 'archer', 25.6, y + 0.45); y = hut(o, 28.4, t, 'stone'); F(o, 'goblin', 28.4, t + 0.45);
    [31.4, 33.4, 35.4].forEach((x) => { P(o, 'pillar', x, t + 0.75, 'stone'); P(o, 'pillar', x, t + 2.25, 'stone'); }); P(o, 'slab', 32.4, t + 3.25, 'stone'); P(o, 'slab', 34.4, t + 3.25, 'stone');
    F(o, 'mossback', 32.4, t + 0.62); F(o, 'goblin', 34.4, t + 0.45); F(o, 'tollking', 33.4, t + 3.5 + 1.4);
    y = wall(o, 38.6, t, 4); F(o, 'archer', 38.6, y + 0.45); y = hut(o, 41.2, t); F(o, 'goblin', 41.2, t + 0.45);
    const re1 = L(); [31.4, 35.4].forEach((x) => P(re1, 'post', x, t + 0.95)); P(re1, 'long', 33.4, t + 2.08); const re2 = L(); hut(re2, 28.4, t, 'stone'); blocks(re2, 37.0, t, 2, 'stone');
    wend[107] = fin(o, 'The Toll King', ['cobble', 'bristle', 'wick', 'thistle', 'puff', 'shellby', 'lily'], Object.assign({ boss: true, bossName: 'THE TOLL KING', bossHome: { x: 33.4, y: t + 3.5 + 1.4 },
      rebuild: [re1.pieces, re2.pieces], phaseHeroes: [['cobble', 'thistle'], ['shellby', 'puff', 'bristle']], summon: [[{ t: 'archer', x: 28.4, y: t + 2.3 }], [{ t: 'archer', x: 37.0, y: t + 2.5 }, { t: 'archer', x: 25.6, y: t + 4.5 }]], goal: { k: 'spare', n: 1 },
      phaseText: [['THE TOLL KING STANDS BACK UP!', 'HE RINGS FOR HIS ARCHERS'], ['THE TOLL KING\'S LAST STAND!', 'EVERY ARCHER IN THE CASTLE TO THE WALLS']],
      tip: 'THE TOLL KING RULES EVERY BRIDGE FROM HIS KEEP. BRING HIM DOWN AND THE RIVER RUNS FREE' }, CT)); }
  // ---------- TRICK BRIDGES (v4.5, Philip 6 Dec: "25 more levels"): quick one-trick bridges, 5 sets of 5, game index 300 + j (wend[200 + j]) ----------
  const QK = []; const q = (o, name, heroes, extra) => QK.push(fin(o, name, heroes.concat(heroes.slice(0, 1)), Object.assign({ quick: true, goal: { k: 'spare', n: 1 } }, extra)));
  // set 1: Millrace (area 0), the basics
  { const o = L(); let y = hut(o, 24, 0); F(o, 'goblin', 24, 0.45); F(o, 'goblin', 24, y + 0.45);
    q(o, 'One Good Fling', ['bristle', 'cobble'], { area: 0, tip: 'ONE HUT, TWO GOBLINS. CAN YOU DO IT WITH ONE HERO?' }); }
  { const o = L(); keg(o, 23.2, 0); keg(o, 23.2, 0.8); F(o, 'goblin', 24.3, 0.45); keg(o, 25.4, 0); let y = hut(o, 27, 0); F(o, 'goblin', 27, 0.45); F(o, 'imp', 27, y + 0.4);
    q(o, 'Keg Pop', ['wick', 'bristle'], { area: 0, goal: { k: 'kegs' }, tip: 'WICK SETS THE KEGS OFF. ONE SPARK DOES IT ALL' }); }
  { const o = L(); let y = blocks(o, 24, 0, 4); F(o, 'imp', 24, y + 0.4); y = hut(o, 26.6, 0); F(o, 'goblin', 26.6, 0.45); F(o, 'goblin', 26.6, y + 0.45);
    q(o, 'Topple Tower', ['puff', 'cobble'], { area: 0, tip: 'PUSH THE TALL TOWER OVER ONTO THE HUT' }); }
  { const o = L(); blocks(o, 23.4, 0, 2, 'stone'); let y = hut(o, 25.6, 0); sign(o, 25.6, y); F(o, 'goblin', 25.6, 0.45); F(o, 'goblin', 27.6, 0.45); P(o, 'post', 28.6, 0.95);
    q(o, 'Toll Sign', ['cobble', 'bristle', 'wick'], { area: 0, goal: { k: 'sign' }, tip: 'KNOCK THE TOLL SIGN DOWN AS WELL' }); }
  { const o = L(); P(o, 'pillar', 24, 0.75, 'stone'); P(o, 'pillar', 26.6, 0.75, 'stone'); keyst(o, 25.3, 1.5, 2.6); P(o, 'slab', 24, 1.75, 'stone'); P(o, 'slab', 26.6, 1.75, 'stone');
    F(o, 'goblin', 25.3, 0.45); F(o, 'goblin', 24, 2.45); F(o, 'imp', 26.6, 2.4);
    q(o, 'Keystone Arch', ['bristle', 'cobble'], { area: 0, tip: 'BREAK THE GOLD-RUNE KEYSTONE AND THE ARCH COMES DOWN' }); }
  // set 2: Frostfen (area 4), ice and icicles
  { const o = L(); const d = deck(o, 27, 9, 1.2); let y = hut(o, 25, d); F(o, 'goblin', 25, d + 0.45); icicle(o, 24.6, y - 0.34); icicle(o, 25.4, y - 0.34); y = hut(o, 28.2, d, 'ice'); F(o, 'goblin', 28.2, d + 0.45); icicle(o, 28.2, y - 0.34);
    q(o, 'Icicle Drop', ['bristle', 'cobble'], { area: 4, icy: true, tip: 'SHAKE THE HUTS AND THE ICICLES FALL ON THE GOBLINS' }); }
  { const o = L(); const d = deck(o, 26, 8, 1.2); F(o, 'goblin', 26.4, d + 0.45); F(o, 'goblin', 27.4, d + 0.45); F(o, 'imp', 28.4, d + 0.4); P(o, 'block', 25.2, d + 0.5, 'ice');
    q(o, 'Slippery Slide', ['shellby', 'puff'], { area: 4, icy: true, tip: 'THE ROAD IS ICE: SHOVE THEM ALL OFF THE END' }); }
  { const o = L(); const d = deck(o, 27, 9, 1.2); let y = blocks(o, 25.6, d, 3, 'ice'); F(o, 'goblin', 25.6, y + 0.45); y = hut(o, 27.8, d, 'ice'); F(o, 'imp', 27.8, d + 0.4); F(o, 'goblin', 27.8, y + 0.45);
    q(o, 'Ice Tower', ['cobble', 'wick', 'bristle'], { area: 4, icy: true, tip: 'ICE SHATTERS UNDER A HEAVY HERO' }); }
  { const o = L(); const d = deck(o, 27, 10, 1.2); let y = hut(o, 24.6, d, 'ice'); F(o, 'goblin', 24.6, d + 0.45); P(o, 'tall', 27, d + 1.5); F(o, 'goblin', 28.1, d + 0.45); F(o, 'imp', 28.1, d + 1.25);
    lever(o, 29.75, d, 'port', { px: 28.65, py: d + 3.3, hw: 0.62, hh: 0.85 });
    q(o, 'Frozen Portcullis', ['bristle', 'cobble', 'lily'], { area: 4, icy: true, tip: 'HIT THE LEVER AT THE BACK AND THE PORTCULLIS DROPS' }); }
  { const o = L(); const d = deck(o, 27.5, 10, 1.2); P(o, 'tall', 24.4, d + 1.5); P(o, 'tall', 27.6, d + 1.5); P(o, 'long', 26, d + 3.18); [25.2, 26.0, 26.8].forEach((x) => icicle(o, x, d + 3.0)); F(o, 'ogre', 26.1, d + 0.8); F(o, 'goblin', 26, d + 3.81);
    q(o, 'Ogre On Ice', ['cobble', 'shellby', 'bristle'], { area: 4, icy: true, tip: 'THE OGRE BLOCKS FROM THE FRONT. DROP THE ICICLES ON HIM' }); }
  // set 3: Bramble Bog (area 5), bubbles, pads, mud, floods
  { const o = L(); const d = deck(o, 27, 9, 1.2); let y = hut(o, 25, d); F(o, 'goblin', 25, d + 0.45, B); F(o, 'goblin', 25, y + 0.45, B); F(o, 'imp', 28, d + 0.4);
    q(o, 'Pop the Bubble', ['bristle', 'cobble', 'lily'], { area: 5, tip: 'A BUBBLE TAKES THE FIRST HIT. BRISTLE POPS LOTS AT ONCE' }); }
  { const o = L(); let t = raft(o, 23.4, 4.0, { lily: true, amp: 0.05 }); let y = hut(o, 23.4, t); F(o, 'goblin', 23.4, t + 0.45); F(o, 'goblin', 23.4, y + 0.45);
    q(o, 'Sinking Pad', ['cobble', 'shellby'], { area: 5, riverFrom: 9, goal: { k: 'washed', n: 1 }, tip: 'HEAVY HEROES SINK THE LILY PAD' }); }
  { const o = L(); const d = deck(o, 27, 9, 1.2); let y = hut(o, 24.6, d); F(o, 'goblin', 24.6, d + 0.45); y = blocks(o, 27.6, d, 2); F(o, 'mossback', 27.6, y + 0.62);
    q(o, 'Mud Hut', ['shellby', 'bristle', 'cobble'], { area: 5, mud: true, tip: 'MUD STOPS YOUR HEROES DEAD. HIT THE FORT FIRST TIME' }); }
  { const o = L(); const d = deck(o, 27, 10, 1.2); shamanHut(o, 25, d); F(o, 'goblin', 28, d + 0.45); P(o, 'post', 28.9, d + 0.95);
    q(o, 'Shaman\'s Hut', ['wick', 'cobble', 'lily'], { area: 5, tip: 'THE SHAMAN HEALS. BURN HIS HUT DOWN' }); }
  { const o = L(); const d = deck(o, 28, 10, 1.2); let y = hut(o, 24.6, d); F(o, 'goblin', 24.6, d + 0.45); y = hut(o, 24.6, y); F(o, 'imp', 24.6, y + 0.4); F(o, 'goblin', 26.8, d + 0.45);
    o.ground.push({ x: 28.6, y: d + 1.4, w: 1.0, h: 2.8, look: 'stone' }); lever(o, 28.6, d + 2.8, 'flood', { x0: 22.6, x1: 28.1, base: d, top: d + 2.8 });
    q(o, 'Sluice Flood', ['bristle', 'cobble'], { area: 5, tip: 'HIT THE LEVER ON THE PILLAR AND THE BOG FLOODS IN' }); }
  // set 4: Cogwheel Mill (area 6), gears, shelves, lifts, levers
  { const o = L(); const d = deck(o, 27, 10, 1.2); let y = hut(o, 24.4, d); F(o, 'goblin', 24.4, d + 0.45); gear(o, 26.8, d + 0.9, 0.85, 1.6); y = hut(o, 29, d); F(o, 'goblin', 29, d + 0.45); F(o, 'imp', 29, y + 0.4);
    q(o, 'One Gear', ['bristle', 'cobble'], { area: 6, tip: 'LAND ON THE GEAR AND IT FLINGS YOU ON' }); }
  { const o = L(); const d = deck(o, 27, 10, 1.2); let t = mover(o, 26, d + 2.2, 3.0, 1.0, 4.0); F(o, 'goblin', 26, t + 0.45); F(o, 'goblin', 26.8, t + 0.45); F(o, 'imp', 29.4, d + 0.4);
    q(o, 'Shelf Shot', ['lily', 'bristle', 'cobble'], { area: 6, tip: 'THE SHELF SLIDES. TIME IT, OR YANK THEM OFF WITH LILY' }); }
  { const o = L(); const d = deck(o, 27, 11, 1.2); const t = lift(o, 24.4, 29.4, d + 0.6, d + 4.0, 1.8); F(o, 'goblin', 24.4, t + 0.45); F(o, 'goblin', 29.4, t + 0.45); P(o, 'tall', 26.9, d + 1.5, 'stone'); F(o, 'imp', 26.9, d + 3.4);
    q(o, 'Pulley Pop', ['cobble', 'bristle', 'shellby'], { area: 6, tip: 'DROP A HEAVY HERO ON ONE LIFT AND THE OTHER FLIES UP' }); }
  { const o = L(); const d = deck(o, 28, 11, 1.2); P(o, 'tall', 27.6, d + 1.5); P(o, 'tall', 30.4, d + 1.5); P(o, 'long', 29, d + 3.18); F(o, 'mossback', 29, d + 0.62); F(o, 'goblin', 29, d + 3.81);
    lever(o, 24.4, d, 'log', { px: 29, py: d + 6.4, len: 5.0, side: 1, from: 95 });
    q(o, 'Swinging Log', ['bristle', 'cobble'], { area: 6, tip: 'HIT THE LEVER AT THE FRONT AND THE BIG LOG SWINGS THROUGH' }); }
  { const o = L(); const d = deck(o, 30, 16, 1.2); let y = hut(o, 24.6, d); F(o, 'goblin', 24.6, d + 0.45); F(o, 'goblin', 24.6, y + 0.45); gate(o, 28.2, d, 3.0, 1.5);
    y = hut(o, 31.8, d); F(o, 'goblin', 31.8, d + 0.45); keg(o, 33.6, d); F(o, 'imp', 31.8, y + 0.4);
    q(o, 'Two Little Forts', ['wick', 'cobble', 'bristle', 'puff'], { area: 6, goal: { k: 'kegs' }, tip: 'CLEAR THE FIRST FORT AND THE GATE OPENS ON THE SECOND' }); }
  // set 5: Cloudspan (area 7), gusts, the gorge and rope bridges
  { const o = L(); let t = cliff(o, 25, 1.2, 3.0); let y = hut(o, 25, t); F(o, 'goblin', 25, t + 0.45); F(o, 'goblin', 25, y + 0.45);
    q(o, 'Gusty Gap', ['bristle', 'cobble'], Object.assign({ wind: 0.4, gust: { per: 5, str: 3.0 }, tip: 'WATCH THE WIND FLAG. FLING BETWEEN THE GUSTS' }, CS)); }
  { const o = L(); let t = cliff(o, 24.4, 1.4, 2.6); F(o, 'goblin', 24.4, t + 0.45); const t2 = cliff(o, 31, 1.4, 2.6); rope(o, 25.8, t, 29.6, t2); F(o, 'goblin', 27.7, t + 0.55); F(o, 'imp', 31, t2 + 0.4);
    q(o, 'Rope Snap', ['wick', 'bristle', 'cobble'], Object.assign({ wind: 0.3, goal: { k: 'rope' }, tip: 'BURN THE ROPE BRIDGE AND ITS GOBLIN FALLS' }, CS)); }
  { const o = L(); const t = cliff(o, 26, 1.4, 5.0); let y = blocks(o, 26, keyst(o, 26, t, 2.6), 2, 'stone'); F(o, 'mossback', 26, y + 0.62); F(o, 'goblin', 24.6, t + 0.45); F(o, 'goblin', 27.4, t + 0.45);
    q(o, 'Crag Keystone', ['bristle', 'cobble'], Object.assign({ wind: 0.4, gust: { per: 6, str: 2.4 }, tip: 'THE KEYSTONE HOLDS THE WHOLE TOWER UP' }, CS)); }
  { const o = L(); let t = cliff(o, 24.6, 1.0, 2.6); let y = hut(o, 24.6, t); F(o, 'goblin', 24.6, t + 0.45); const t2 = cliff(o, 31.4, 3.2, 2.6); y = hut(o, 31.4, t2); F(o, 'goblin', 31.4, t2 + 0.45); F(o, 'imp', 31.4, y + 0.4);
    q(o, 'High Perch', ['thistle', 'cobble', 'bristle'], Object.assign({ wind: 0.5, gust: { per: 5, str: 2.6 }, tip: 'THE FAR CRAG IS HIGH. THISTLE GLIDES THERE' }, CS)); }
  { const o = L(); let t = cliff(o, 24.6, 1.2, 3.0); keg(o, 23.8, t); let y = hut(o, 25.2, t); F(o, 'goblin', 25.2, t + 0.45); F(o, 'goblin', 25.2, y + 0.45);
    const t2 = cliff(o, 32, 2.0, 3.6); rope(o, 26.1, t, 30.2, t2); F(o, 'goblin', 28.1, (t + t2) / 2 + 0.55); y = hut(o, 32, t2, 'stone'); F(o, 'mossback', 32, t2 + 0.62); keg(o, 32, y);
    q(o, 'Sky Market Run', ['wick', 'cobble', 'bristle', 'lily'], Object.assign({ wind: 0.4, gust: { per: 5.5, str: 2.6 }, goal: { k: 'kegs' }, tip: 'THE LAST TRICK BRIDGE: KEGS, ROPES AND GUSTS' }, CS)); }
  QK.forEach((lv, j) => { wend[200 + j] = lv; });
  wend.forEach((lv, i) => { if (lv) { lv.wi = i; lv.music = lv.area < 4 ? lv.area : lv.area === 5 || lv.area === 7 ? 1 : lv.area === 6 ? 0 : 3; } });
  out.wend = wend;
  out.spotFor = spotFor; out.swingGate = swingGate; out.ogreHut = ogreHut; out.shamanHut = shamanHut; [1, 4, 7, 10].forEach((i) => { const c = spotFor(out[i], 'cage'); if (c) out[i].cage = c; });
  return out;
})();
const JOB_TEXT = { chest: () => 'OPEN THE TOLL CHEST', first: () => 'KNOCK OUT A FOE WITH YOUR FIRST FLING', combo: (j) => 'CHAIN A x' + j.n + ' COMBO', burn: (j) => 'BURN ' + j.n + ' PIECES', shots: (j) => 'WIN USING ' + j.n + (j.n > 1 ? ' HEROES' : ' HERO') + ' OR FEWER', washed: (j) => 'WASH ' + j.n + ' FOES DOWN THE RIVER' };
function jobMet(j, S, won) {
  if (j.k === 'chest') return (S.stat.chest || 0) > 0; if (!won) return false;
  if (j.k === 'first') return (S.koShot[1] || 0) > 0; if (j.k === 'combo') return S.maxCombo >= j.n; if (j.k === 'burn') return S.stat.burned >= j.n;
  if (j.k === 'shots') return S.used <= j.n; if (j.k === 'washed') return S.stat.washed >= j.n; return false;
}
const AREAS = [
  { name: 'MILLRACE', sky: ['#f3c98d', '#e7a07a', '#b97a9a'], hill: '#9c7aa0', near: '#7f8f4e', leaf: '#d9772f' },
  { name: 'WEIR CROSSING', sky: ['#f0d6a0', '#d99a83', '#8f7cab'], hill: '#7f78a8', near: '#6f8a58', leaf: '#c8582c' },
  { name: 'TOLLMAW\'S GATE', sky: ['#e9a66f', '#b8607a', '#4e4377'], hill: '#5d5584', near: '#5b6a4a', leaf: '#a6402e' },
  { name: 'MOONLIT FERRY', sky: ['#5a6aa8', '#3c3f7a', '#1f2048'], hill: '#3d4270', near: '#3e4f45', leaf: '#8a6a9a' },
  { name: 'FROSTFEN FALLS', sky: ['#f6d9c4', '#c9c3e0', '#8fa6cf'], hill: '#8ea2c8', near: '#d8e4ee', leaf: '#ffffff' },
  { name: 'BRAMBLE BOG', sky: ['#e6d79a', '#a8b07a', '#5d6d58'], hill: '#5e6e4e', near: '#4c5a36', leaf: '#8a9a3a' },
  { name: 'COGWHEEL MILL', sky: ['#f2c48a', '#cf8a5e', '#7a5a62'], hill: '#7a6258', near: '#6a5a40', leaf: '#c97a2e' },
  { name: 'CLOUDSPAN HEIGHTS', sky: ['#cfe6f6', '#a9c8ea', '#7a9ad0'], hill: '#9ab2d6', near: '#7f9a6a', leaf: '#e8f0ff' },
  { name: 'THE FORTRESS', sky: ['#e8c6a0', '#b98a7a', '#6a5a7a'], hill: '#6e6478', near: '#5e6a4e', leaf: '#b8743a' },
  { name: 'THE CASTLE', sky: ['#f0b08a', '#b0607a', '#3e3060'], hill: '#4e4670', near: '#4a5642', leaf: '#d9a03a' },
];
// the third star on each bridge
const GOALS = {
  spare: (g) => 'FINISH WITH ' + g.n + ' HERO' + (g.n > 1 ? 'ES' : '') + ' TO SPARE', sign: () => 'BREAK THE TOLL SIGN', kegs: () => 'BREAK EVERY KEG',
  washed: (g) => 'WASH ' + (g.n > 1 ? g.n + ' FOES' : 'A FOE') + ' DOWN THE RIVER', rope: () => 'SNAP THE ROPE BRIDGE', moss: () => 'CRACK THE MOSSY WALL', ice: () => 'SHATTER ALL THE ICE',
};
function goalMet(g, S) {
  const st = S.stat; if (!g) return false;
  if (g.k === 'spare') return S.queue.length >= g.n; if (g.k === 'sign') return st.sign >= st.signTotal && st.signTotal > 0; if (g.k === 'kegs') return st.kegs >= st.kegsTotal;
  if (g.k === 'washed') return st.washed >= g.n; if (g.k === 'ice') return st.ice >= st.iceTotal;
  if (g.k === 'rope') return S.ropeSnapped || false; if (g.k === 'moss') return (S.mossBroken || 0) > 0; return false;
}
if (typeof module !== 'undefined') module.exports = { LEVELS, AREAS, GOALS, goalMet, JOB_TEXT, jobMet };

// TOLL BREAKERS - the bridges of the River Wend, in the order you travel downstream (the route never doubles back).
'use strict';
const LEVELS = (function () {
  // builders: each returns the y of its top surface. x is the centre.
  function L() { const o = { pieces: [], foes: [], ground: [] }; return o; }
  const P = (o, s, x, y, m, a) => { o.pieces.push({ s, x: +x.toFixed(3), y: +y.toFixed(3), m: m || 'wood', a: a || 0 }); };
  const F = (o, t, x, y) => { o.foes.push({ t, x, y }); };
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
  function fin(o, name, heroes, extra) { let r = 0; o.pieces.forEach((p) => r = Math.max(r, p.x)); o.foes.forEach((f) => r = Math.max(r, f.x)); o.right = r + 3; o.left = -7; o.name = name; o.heroes = heroes; Object.assign(o, extra || {}); return o; }

  const out = [];
  // ---------- MILLRACE BRIDGE ----------
  { const o = L(); // 1-1: first toll booth, two goblins
    let y = hut(o, 24, 0); F(o, 'goblin', 24, 0.45); F(o, 'goblin', 24, y + 0.45);
    hut(o, 27.4, 0); P(o, 'post', 29.6, 0.95, 'reed');
    out.push(fin(o, 'Millrace Bridge', ['bristle', 'bristle', 'bristle'], { area: 0, tip: 'DRAG BACK ON THE SLING AND LET GO. TAP IN FLIGHT: BRISTLE SPLITS IN THREE' })); }
  { const o = L(); // 1-2: two-storey booth, stone base
    const d = deck(o, 28, 10, 1.2);
    let y = hut(o, 25.5, d); F(o, 'goblin', 25.5, d + 0.45); y = hut(o, 25.5, y); F(o, 'goblin', 25.5, y + 0.45);
    blocks(o, 29, d, 2, 'stone'); y = hut(o, 31, d); F(o, 'goblin', 31, d + 0.45); roof(o, 31, y);
    out.push(fin(o, 'Millrace Weighhouse', ['bristle', 'cobble', 'bristle', 'bristle'], { area: 0, tip: 'COBBLE IS HEAVY. TAP IN FLIGHT AND HE DROPS LIKE A STONE' })); }
  { const o = L(); // 1-3: the toll gate with the TOLL sign, an imp and goblins behind reed walls
    const d = deck(o, 30, 14, 1.2);
    P(o, 'bale', 23.6, d + 0.4, 'reed'); P(o, 'bale', 23.6, d + 1.2, 'reed');
    let y = hut(o, 26.5, d); F(o, 'goblin', 26.5, d + 0.45); y = hut(o, 26.5, y); F(o, 'imp', 26.5, y + 0.4);
    keg(o, 29.2, d);
    y = hut(o, 31.8, d); F(o, 'goblin', 31.8, d + 0.45); y = hut(o, 31.8, y); P(o, 'long', 32.6, y + 0.18); F(o, 'goblin', 31.2, y + 0.73);
    P(o, 'tall', 34.6, d + 1.5); F(o, 'imp', 35.6, d + 0.4);
    out.push(fin(o, 'Millrace Toll Gate', ['bristle', 'wick', 'cobble', 'bristle'], { area: 0, tip: 'WICK SETS WOOD ALIGHT. KEGS GO BOOM' })); }
  // ---------- WEIR CROSSING ----------
  { const o = L(); // 2-1: stone towers, first Mossback
    const d = deck(o, 31, 14, 1.4);
    let y = hut(o, 26, d, 'stone'); F(o, 'goblin', 26, d + 0.45); y = hut(o, 26, y); F(o, 'goblin', 26, y + 0.45);
    y = blocks(o, 29.3, d, 3, 'stone'); P(o, 'plank', 30.4, y + 0.14);
    y = hut(o, 31.6, d, 'stone'); F(o, 'mossback', 31.6, d + 0.62); y = hut(o, 31.6, y, 'stone'); F(o, 'imp', 31.6, y + 0.4);
    keg(o, 34.2, d); P(o, 'bale', 35.8, d + 0.4, 'reed'); F(o, 'goblin', 35.8, d + 1.25);
    out.push(fin(o, 'Weir Crossing', ['puff', 'bristle', 'cobble', 'wick'], { area: 1, tip: 'PUFF SWELLS UP AND SHOVES EVERYTHING NEAR HIM' })); }
  { const o = L(); // 2-2: the sluice house, high and narrow
    const d = deck(o, 31, 12, 1.4);
    let y = d; for (let i = 0; i < 3; i++) { y = hut(o, 28, y); F(o, i === 2 ? 'mossback' : 'goblin', 28, y - (i === 2 ? 0 : 0) + (i === 2 ? 0.62 : 0.45)); }
    keg(o, 30.6, d); keg(o, 30.6, d + 0.8);
    y = d; for (let i = 0; i < 2; i++) { y = hut(o, 33.2, y, i ? 'wood' : 'stone'); } F(o, 'imp', 33.2, d + 0.4); F(o, 'goblin', 33.2, y + 0.45);
    out.push(fin(o, 'Sluice House', ['bristle', 'wick', 'puff', 'cobble'], { area: 1 })); }
  { const o = L(); // 2-3: first troll, Grumbold, behind a stone wall
    const d = deck(o, 32, 16, 1.4);
    blocks(o, 25.5, d, 3, 'stone'); blocks(o, 26.5, d, 2, 'stone'); P(o, 'bale', 26.5, d + 2.4, 'reed');
    let y = hut(o, 29.6, d, 'stone', 'slab'); P(o, 'pillar', 28.6, y + 0.75, 'stone'); P(o, 'pillar', 30.6, y + 0.75, 'stone'); P(o, 'slab', 29.6, y + 1.75, 'stone'); F(o, 'goblin', 29.6, y + 0.45);
    F(o, 'troll', 33.4, d + 0.95); P(o, 'tall', 32.0, d + 1.5); P(o, 'tall', 34.8, d + 1.5); P(o, 'long', 33.4, d + 3.18);
    keg(o, 33.4, d + 3.28); keg(o, 36.6, d); F(o, 'goblin', 37.8, d + 0.45);
    out.push(fin(o, 'Grumbold\'s Toll', ['cobble', 'bristle', 'wick', 'puff'], { area: 1, tip: 'TROLLS TAKE A LOT OF KNOCKING DOWN' })); }
  // ---------- TOLLMAW'S GATE ----------
  { const o = L(); // 3-1: twin trolls
    const d = deck(o, 33, 18, 1.6);
    let y = hut(o, 26, d, 'stone'); F(o, 'imp', 26, d + 0.4); y = hut(o, 26, y); F(o, 'goblin', 26, y + 0.45);
    P(o, 'tall', 28.4, d + 1.5); P(o, 'tall', 31.2, d + 1.5); P(o, 'long', 29.8, d + 3.18); F(o, 'troll', 29.8, d + 0.95);
    keg(o, 32.6, d); P(o, 'tall', 34.0, d + 1.5); P(o, 'tall', 36.8, d + 1.5); P(o, 'long', 35.4, d + 3.18); F(o, 'troll', 35.4, d + 0.95);
    F(o, 'goblin', 35.4, d + 3.73); blocks(o, 38.6, d, 2, 'stone'); F(o, 'mossback', 38.6, d + 2.62);
    out.push(fin(o, 'Twin Trolls\' Span', ['bristle', 'cobble', 'wick', 'puff', 'cobble'], { area: 2 })); }
  { const o = L(); // 3-2: the keg store
    const d = deck(o, 33, 16, 1.6);
    let y = hut(o, 27, d); keg(o, 26.5, d); keg(o, 27.5, d); y = hut(o, 27, y); F(o, 'goblin', 27, y + 0.45);
    y = hut(o, 30.4, d, 'stone'); F(o, 'mossback', 30.4, d + 0.62); y = hut(o, 30.4, y, 'stone'); F(o, 'mossback', 30.4, y + 0.62);
    keg(o, 33, d); keg(o, 33, d + 0.8); y = hut(o, 35.6, d); F(o, 'troll', 35.6, y + 0.95);
    out.push(fin(o, 'Powder Store', ['wick', 'bristle', 'puff', 'cobble', 'bristle'], { area: 2 })); }
  { const o = L(); // 3-3: OLD TOLLMAW on his gatehouse
    const d = deck(o, 35, 22, 1.8);
    blocks(o, 26, d, 3, 'stone'); F(o, 'goblin', 26, d + 3.45);
    let y = hut(o, 29, d, 'stone'); F(o, 'imp', 29, d + 0.4); y = hut(o, 29, y); F(o, 'goblin', 29, y + 0.45);
    keg(o, 31.6, d);
    [33.4, 35.4, 37.4].forEach((x) => { P(o, 'pillar', x, d + 0.75, 'stone'); P(o, 'pillar', x, d + 2.25, 'stone'); });
    P(o, 'slab', 34.4, d + 3.25, 'stone'); P(o, 'slab', 36.4, d + 3.25, 'stone');
    F(o, 'mossback', 34.4, d + 0.62); F(o, 'mossback', 36.4, d + 0.62);
    F(o, 'tollmaw', 35.4, d + 3.5 + 1.45);
    keg(o, 39.6, d); y = hut(o, 41.6, d, 'stone'); F(o, 'troll', 41.6, y + 0.95);
    out.push(fin(o, 'Old Tollmaw\'s Gatehouse', ['cobble', 'bristle', 'wick', 'puff', 'cobble', 'bristle'], { area: 2, boss: true })); }
  return out;
})();
const AREAS = [
  { name: 'MILLRACE', sky: ['#f3c98d', '#e7a07a', '#b97a9a'], hill: '#9c7aa0', near: '#7f8f4e', leaf: '#d9772f' },
  { name: 'WEIR CROSSING', sky: ['#f0d6a0', '#d99a83', '#8f7cab'], hill: '#7f78a8', near: '#6f8a58', leaf: '#c8582c' },
  { name: 'TOLLMAW\'S GATE', sky: ['#e9a66f', '#b8607a', '#4e4377'], hill: '#5d5584', near: '#5b6a4a', leaf: '#a6402e' },
];
if (typeof module !== 'undefined') module.exports = { LEVELS, AREAS };

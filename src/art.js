// TOLL BREAKERS - drawing: painted backgrounds, inked cel actors and fort pieces, effects and the old-film pass.
// Every actor/piece first looks for a cut-out picture in SPR (from the ChatGPT sheets) and falls back to code drawing.
'use strict';
const INK = '#3a1f3d';
const SPR = {}; // name -> HTMLImageElement / canvas
function loadSprites(list, done) {
  let n = 0; const keys = Object.keys(list); if (!keys.length) return done && done();
  keys.forEach((k) => { const im = new Image(); im.onload = () => { SPR[k] = im; if (++n === keys.length && done) done(); }; im.onerror = () => { if (++n === keys.length && done) done(); }; im.src = list[k]; });
}
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k * 0.7; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
const SHADOW = (hex) => { // one crisp shadow tone, pushed cool/violet
  const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return '#' + [r * 0.62 + 20, g * 0.58 + 8, b * 0.7 + 38].map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('');
};
function inkPath(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function blob(c, x, y, rx, ry, fill, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); inkPath(c, fill, lw); }
function shadowCrescent(c, x, y, r, col) { // lower-right shadow inside a circle
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.arc(x - r * 0.28, y - r * 0.3, r * 0.98, 0, Math.PI * 2, true); c.fillStyle = col; c.fill('evenodd'); c.restore();
}
function eye(c, x, y, s, look, mood) {
  blob(c, x, y, s, s * 1.1, '#fffbe9', s * 0.28);
  c.beginPath(); c.arc(x + look * s * 0.35, y + s * 0.1, s * 0.5, 0, 7); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(x + look * s * 0.35 - s * 0.15, y - s * 0.1, s * 0.16, 0, 7); c.fillStyle = '#fff'; c.fill();
  if (mood === 'cross') { c.beginPath(); c.moveTo(x - s * 1.1, y - s * 1.3); c.lineTo(x + s * 1.1, y - s * 0.6 * (look || 1)); c.lineWidth = s * 0.4; c.strokeStyle = INK; c.stroke(); }
  if (mood === 'dizzy') { c.fillStyle = '#fffbe9'; c.beginPath(); c.arc(x, y, s * 0.9, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = s * 0.3; c.beginPath(); for (let a = 0; a < 9; a += 0.4) c.lineTo(x + Math.cos(a) * a * s * 0.09, y + Math.sin(a) * a * s * 0.09); c.stroke(); }
}

// ---------- actors (drawn in a unit box: radius r in pixels, centre 0,0) ----------
const HERO_COL = { bristle: '#8a5a33', cobble: '#9a9aa2', puff: '#f4eee6', wick: '#f06a22' };
const HAT_DX = { bristle: 0.1, cobble: 0, puff: 0, wick: -0.05, thistle: 0, burrow: 0.05, lily: 0.05, shellby: 0.35 }, HAT_DY = { bristle: 0.16, cobble: 0.02, puff: 0.12, wick: 0.22, thistle: 0.1, burrow: 0.18, lily: 0.2, shellby: 0.25 };
const FLY_PX = { bristle: 128, cobble: 132, puff: 118, wick: 78, thistle: 112 }; // size of the body (px) on the flying sheet
function drawHero(c, type, r, t, opts) {
  opts = opts || {}; const lw = Math.max(1.2, r * 0.11);
  const hatDraw = (hs, x, y, w, h) => { if (opts.hatRot) { c.save(); c.translate(x + w / 2, y + h * 0.9); c.rotate(opts.hatRot); c.drawImage(hs, -w / 2, -h * 0.9, w, h); c.restore(); } else c.drawImage(hs, x, y, w, h); }; // v4.8: hats sit on a spring
  const hatOf = () => { const hat = opts.hat !== undefined ? opts.hat : (typeof HAT_ON !== 'undefined' ? HAT_ON : null); return hat && SPR['hat_' + hat]; };
  // sitting in the sling pouch: painted pull-back poses (ready / bracing / full pull), pouch included; (0,0) = the pouch
  if (opts.pull != null && SPR['hero_' + type + '_pull_0']) { const ref = SPR['hero_' + type + '_pull_0'], sp = SPR['hero_' + type + '_pull_' + opts.pull] || SPR['hero_' + type + '_pull_' + parseInt(opts.pull)] || ref; const pn = parseInt(opts.pull);
    const k = 3.3 * r / ref.width, w = sp.width * k, h = sp.height * k; c.drawImage(sp, -w * 0.5, -h * 0.66, w, h);
    const hs = hatOf(); if (hs) { const hw2 = r * (type === 'cobble' ? 1.25 : 1.45), hh2 = hw2 * hs.height / hs.width; hatDraw(hs, (0.12 + (HAT_DX[type] || 0) * 0.5) * r - hw2 / 2, -h * 0.66 + h * 0.06 * (1 + pn) - hh2 * 0.72, hw2, hh2); }
    return; }
  // in flight: painted 4-frame cycle, and a stretched launch frame for the first instant
  const cyc = SPR['hero_' + type + '_flyc_0'];
  if (opts.fly && opts.mood !== 'dizzy' && cyc && (!opts.blur || SPR['hero_' + type + '_blur'])) {
    const sp = opts.blur ? SPR['hero_' + type + '_blur'] : (SPR['hero_' + type + '_flyc_' + (Math.floor(t * (type === 'thistle' ? 10 : 12)) % 4)] || cyc);
    const k = 2.5 * r / (FLY_PX[type] || 135), w = sp.width * k, h = sp.height * k; // one scale for the whole sheet, so every frame matches
    const ox = opts.blur ? -(w - h * 0.5) : type === 'wick' ? -(w - h * 0.33) : -w / 2; c.drawImage(sp, ox, -h / 2, w, h);
    const hs = hatOf(); if (hs && !opts.blur) { const hw2 = r * (type === 'cobble' ? 1.25 : 1.45), hh2 = hw2 * hs.height / hs.width; hatDraw(hs, (HAT_DX[type] || 0) * r - hw2 / 2, -r * 1.05 - hh2 * 0.6, hw2, hh2); }
    return; }
  // painted frames: idle bounce on the bank, flap cycle in flight (Thistle), a curled-up ball once it has hit something
  const fr = (name, n, fps) => SPR['hero_' + type + '_' + name + '_' + (Math.floor(t * fps) % n)];
  const base = (opts.fly && SPR['hero_' + type + '_fly']) || SPR['hero_' + type];
  let sp = base;
  if (opts.pose && SPR['hero_' + type + '_' + opts.pose]) sp = SPR['hero_' + type + '_' + opts.pose]; // a painted special-move pose (Burrow's dive, Shellby's roll)
  else if (opts.fly && opts.mood === 'dizzy' && SPR['hero_' + type + '_ball']) sp = SPR['hero_' + type + '_ball'];
  else if (opts.mood === 'dizzy' && SPR['hero_' + type + '_dizzy'] && (!opts.fly || type !== 'wick')) sp = SPR['hero_' + type + '_dizzy'];
  else if (opts.fly && SPR['hero_' + type + '_flap_0']) sp = fr('flap', 4, 10) || base;
  else if (!opts.fly && opts.cover && SPR['hero_' + type + '_cover']) sp = SPR['hero_' + type + '_cover'];
  else if (!opts.fly && opts.walk != null && SPR['hero_' + type + '_walk_0']) sp = SPR['hero_' + type + '_walk_' + (opts.walk % 2)] || base;
  else if (!opts.fly && opts.cheer && SPR['hero_' + type + '_cheer']) sp = SPR['hero_' + type + '_cheer'];
  else if (!opts.fly && opts.idle && SPR['hero_' + type + '_idle_0']) sp = fr('idle', 4, 6) || base;
  if (sp) { const ref = (sp !== base && !(opts.fly && type === 'wick') && SPR['hero_' + type + '_idle_0']) || base; const big = Math.max(ref.width, ref.height); const k = (opts.fly ? (type === 'wick' ? 3.6 : 2.45) : 2.6) * r / (type === 'wick' && opts.fly ? base.width : big); const w = sp.width * k, h = sp.height * k;
    if (opts.fly && type === 'wick') c.drawImage(sp, -w * 0.78, -h / 2, w, h); else c.drawImage(sp, -w / 2, opts.fly ? -h / 2 : r - h, w, h);
    const hat = opts.hat !== undefined ? opts.hat : (typeof HAT_ON !== 'undefined' ? HAT_ON : null); const hs = hat && SPR['hat_' + hat];
    if (hs && !(opts.fly && opts.mood === 'dizzy')) { const top = opts.fly ? (type === 'wick' ? -h * 0.42 : -h / 2) : r - h; const hw2 = r * (type === 'cobble' ? 1.25 : 1.45), hh2 = hw2 * hs.height / hs.width; const hx = (HAT_DX[type] || 0) * r; hatDraw(hs, hx - hw2 / 2, top + h * (HAT_DY[type] || 0.12) - hh2 * 0.72, hw2, hh2); }
    return; }
  const col = HERO_COL[type];
  if (type === 'bristle') {
    c.beginPath(); const n = 18; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.92 : r * 1.22; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    inkPath(c, col, lw); shadowCrescent(c, 0, 0, r * 0.95, SHADOW(col));
    blob(c, r * 0.35, r * 0.15, r * 0.48, r * 0.4, '#e9c49a', lw * 0.8); // face
    blob(c, r * 0.78, r * 0.18, r * 0.12, r * 0.1, INK, 0.1);
    eye(c, r * 0.32, -r * 0.12, r * 0.17, 1, opts.mood);
  } else if (type === 'cobble') {
    c.beginPath(); c.moveTo(-r, r * 0.2); c.quadraticCurveTo(-r * 0.95, -r * 0.95, 0, -r); c.quadraticCurveTo(r * 0.95, -r * 0.95, r, r * 0.2); c.quadraticCurveTo(r, r, 0, r); c.quadraticCurveTo(-r, r, -r, r * 0.2);
    inkPath(c, col, lw); shadowCrescent(c, 0, 0, r * 0.98, SHADOW(col));
    c.beginPath(); c.moveTo(-r * 0.7, -r * 0.55); c.quadraticCurveTo(0, -r * 1.1, r * 0.7, -r * 0.55); c.quadraticCurveTo(0, -r * 0.75, -r * 0.7, -r * 0.55); inkPath(c, '#7d9a3c', lw * 0.8);
    c.beginPath(); c.moveTo(-r * 0.55, 0); c.quadraticCurveTo(-r * 0.6, r * 0.95, 0, r * 0.98); c.quadraticCurveTo(r * 0.6, r * 0.95, r * 0.55, 0); c.quadraticCurveTo(0, r * 0.3, -r * 0.55, 0); inkPath(c, '#86a345', lw * 0.8);
    blob(c, 0, -r * 0.05, r * 0.2, r * 0.17, '#e9a4a0', lw * 0.7);
    eye(c, -r * 0.3, -r * 0.3, r * 0.13, 1, opts.mood); eye(c, r * 0.3, -r * 0.3, r * 0.13, 1, opts.mood);
  } else if (type === 'puff') {
    c.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const a2 = ((i + 0.5) / n) * Math.PI * 2; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(Math.cos(a2) * r * 1.2, Math.sin(a2) * r * 1.2, Math.cos(a + Math.PI * 2 / n) * r, Math.sin(a + Math.PI * 2 / n) * r); }
    inkPath(c, col, lw); shadowCrescent(c, 0, 0, r * 0.9, '#d6c9dc');
    eye(c, -r * 0.28, -r * 0.1, r * 0.16, 1, opts.mood); eye(c, r * 0.28, -r * 0.1, r * 0.16, 1, opts.mood);
    c.beginPath(); c.arc(0, r * 0.25, r * 0.15, 0.2, Math.PI - 0.2); c.lineWidth = lw * 0.8; c.strokeStyle = INK; c.stroke();
    blob(c, -r * 0.5, r * 0.18, r * 0.12, r * 0.07, '#f5b3b8', 0.01); blob(c, r * 0.5, r * 0.18, r * 0.12, r * 0.07, '#f5b3b8', 0.01);
  } else if (type === 'wick') {
    const w = Math.sin(t * 14) * r * 0.12;
    c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.25, r, -r * 1.1, -r * 0.3, -r * 0.3, -r * 0.8); c.quadraticCurveTo(w, -r * 1.3, -r * 0.05 + w, -r * 1.7); c.quadraticCurveTo(r * 0.5 + w, -r * 1.2, r * 0.6, -r * 0.6); c.bezierCurveTo(r * 1.2, -r * 0.1, r * 1.1, r, 0, r);
    inkPath(c, col, lw); c.save(); c.clip(); c.beginPath(); c.arc(r * 0.1, r * 0.3, r * 0.7, 0, 7); c.fillStyle = '#ffc23a'; c.fill(); c.restore();
    c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.25, r, -r * 1.1, -r * 0.3, -r * 0.3, -r * 0.8); c.quadraticCurveTo(w, -r * 1.3, -r * 0.05 + w, -r * 1.7); c.quadraticCurveTo(r * 0.5 + w, -r * 1.2, r * 0.6, -r * 0.6); c.bezierCurveTo(r * 1.2, -r * 0.1, r * 1.1, r, 0, r); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    eye(c, -r * 0.25, r * 0.05, r * 0.15, 1, opts.mood); eye(c, r * 0.3, r * 0.05, r * 0.15, 1, opts.mood);
  }
}
const FOE_POSE_K = 1 / 0.72; // the v3.2 foe pose sheets are stored at 72% to keep the page small
// a painted foe pose centred on (0,0) at the foe's usual scale (used for the KO tumble)
const FOE_WK = { goblin: 2.7, imp: 2.9, mossback: 2.9, troll: 2.5, tollmaw: 2.85, ogre: 2.75, ropegob: 3.0, shaman: 2.9, frostqueen: 2.7, boghag: 2.9, tinker: 2.6, kite: 2.6, archer: 2.45, captain: 3.0, tollking: 3.0 }; // drawn width of the neutral pose, in foe radii
const FOE_ALIAS = { archer: 'goblin', captain: 'ogre', tollking: 'tollmaw' }; // map 3 foes borrow a look until their own paintings are in
const foeLook = (t) => (SPR['foe_' + t + '_n'] || SPR['foe_' + t] || !FOE_ALIAS[t] ? t : FOE_ALIAS[t]);
function drawFoePose(c, type, r, name) { type = foeLook(type); const sp = SPR['foe_' + type + '_' + name] || SPR['foe_' + type + '_ko']; const ref = SPR['foe_' + type + '_n'] || SPR['foe_' + type]; if (!sp || !ref) return; const wk = FOE_WK[type] || 2.6; const k = wk * r / ref.width * FOE_POSE_K, w = sp.width * k, h = sp.height * k; c.drawImage(sp, -w / 2, -h / 2, w, h); }
const FOE_COL = { goblin: '#e88a35', imp: '#8fae3e', mossback: '#d9893c', troll: '#8f97a6', tollmaw: '#8a8ea0', frostqueen: '#9fc4e6', boghag: '#8fa070', tinker: '#a8743a', kite: '#8f97a6', ogre: '#8f7a5a', ropegob: '#e88a35', shaman: '#b05a8a' };
function drawFoe(c, type, r, t, u) {
  type = foeLook(type);
  const lw = Math.max(1.2, r * (type === 'troll' || type === 'tollmaw' ? 0.06 : 0.1));
  const hurt = u && u.hp < u.max * 0.5; const mood = u && u.dizzy > 0 ? 'dizzy' : (hurt ? 'dizzy' : 'cross'); const look = -1;
  const mo = u && u.mood; const base = SPR['foe_' + type + '_n'] || SPR['foe_' + type]; // the newer pose sheets share one scale, so their neutral pose stands in for the cast-sheet sprite
  const ps = u && u.pose && SPR['foe_' + type + '_' + u.pose]; const hurtStars = hurt && !(u && u.pose && ps && u.pose !== 'wet');
  const sp = ps || (mo === 'ko' && (SPR['foe_' + type + '_ko'] || SPR['foe_' + type + '_dizzy'])) || (mo === 'scared' && SPR['foe_' + type + '_scared']) || (mo === 'angry' && SPR['foe_' + type + '_angry']) || (u && u.crowned && SPR.foe_tollmaw_crown) || (hurt && SPR['foe_' + type + '_dizzy']) || base;
  if (sp) { const wk = FOE_WK[type] || 2.6; const ref = (sp !== base && SPR['foe_' + type + '_n']) || base || sp; const k = wk * r / ref.width * (sp.kscale || 1) * (ps ? FOE_POSE_K : 1); const w = sp.width * k, h = sp.height * k; const sq = 1 + Math.sin(t * 3 + r * 5) * 0.025;
    c.save(); c.translate(0, r); c.scale(1 / sq, sq); c.drawImage(sp, -w / 2, -h * 1.0 + r * 0.12, w, h); c.restore();
    if (hurtStars || (hurt && !ps)) { c.fillStyle = '#f5c542'; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(c, Math.cos(a) * r * 0.7, -r * 0.95 + Math.sin(a) * r * 0.2, r * 0.16, '#f5c542', 1); } }
    return; }
  const col = FOE_COL[type]; const breathe = 1 + Math.sin(t * 3 + r) * 0.02;
  c.save(); c.scale(1, breathe);
  if (type === 'goblin' || type === 'mossback') {
    // body
    blob(c, 0, r * 0.25, r * 0.85, r * 0.75, type === 'mossback' ? '#7d6a4a' : '#8a5f3b', lw); // tunic
    // turnip head
    c.beginPath(); c.moveTo(0, r * 0.35); c.bezierCurveTo(-r * 1.0, r * 0.25, -r * 0.95, -r * 0.75, 0, -r * 0.7); c.bezierCurveTo(r * 0.95, -r * 0.75, r * 1.0, r * 0.25, 0, r * 0.35); inkPath(c, col, lw);
    shadowCrescent(c, 0, -r * 0.15, r * 0.6, SHADOW(col));
    // ears
    c.beginPath(); c.moveTo(-r * 0.7, -r * 0.2); c.lineTo(-r * 1.35, -r * 0.45); c.lineTo(-r * 0.75, r * 0.05); inkPath(c, col, lw);
    c.beginPath(); c.moveTo(r * 0.7, -r * 0.2); c.lineTo(r * 1.35, -r * 0.45); c.lineTo(r * 0.75, r * 0.05); inkPath(c, col, lw);
    // acorn cap
    c.beginPath(); c.moveTo(-r * 0.78, -r * 0.35); c.quadraticCurveTo(-r * 0.8, -r * 1.05, 0, -r * 1.05); c.quadraticCurveTo(r * 0.8, -r * 1.05, r * 0.78, -r * 0.35); c.closePath(); inkPath(c, '#8b6a45', lw);
    c.save(); c.clip(); c.strokeStyle = SHADOW('#8b6a45'); c.lineWidth = lw * 0.6; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * r * 0.25, -r * 1.1); c.lineTo(i * r * 0.25 + r * 0.6, -r * 0.3); c.stroke(); c.beginPath(); c.moveTo(i * r * 0.25, -r * 1.1); c.lineTo(i * r * 0.25 - r * 0.6, -r * 0.3); c.stroke(); } c.restore();
    c.beginPath(); c.moveTo(0, -r * 1.05); c.lineTo(r * 0.05, -r * 1.25); c.lineWidth = lw * 1.5; c.strokeStyle = INK; c.stroke();
    eye(c, -r * 0.28 + look * r * 0.08, -r * 0.12, r * 0.15, look, mood); eye(c, r * 0.22 + look * r * 0.08, -r * 0.12, r * 0.15, look, mood);
    c.beginPath(); c.moveTo(-r * 0.3, r * 0.15); c.quadraticCurveTo(-r * 0.05, hurt ? r * 0.02 : r * 0.28, r * 0.25, r * 0.15); c.lineWidth = lw * 0.8; c.strokeStyle = INK; c.stroke();
    if (!hurt) { c.fillStyle = '#fffbe9'; c.fillRect(-r * 0.15, r * 0.14, r * 0.08, r * 0.08); }
    if (type === 'mossback') { // moss shoulders + plank shield
      blob(c, -r * 0.6, r * 0.35, r * 0.4, r * 0.25, '#7d9a3c', lw); blob(c, r * 0.6, r * 0.35, r * 0.4, r * 0.25, '#7d9a3c', lw);
      blob(c, -r * 0.75, r * 0.55, r * 0.45, r * 0.45, '#a0572f', lw); c.beginPath(); c.arc(-r * 0.75, r * 0.55, r * 0.15, 0, 7); inkPath(c, '#c4a46a', lw * 0.7);
    }
  } else if (type === 'imp') {
    blob(c, 0, r * 0.2, r, r * 0.78, col, lw); shadowCrescent(c, 0, r * 0.2, r * 0.8, SHADOW(col));
    blob(c, 0, r * 0.45, r * 0.6, r * 0.35, '#d9d27c', lw * 0.7);
    eye(c, -r * 0.45, -r * 0.55, r * 0.3, look, hurt ? 'dizzy' : null); eye(c, r * 0.45, -r * 0.55, r * 0.3, look, hurt ? 'dizzy' : null);
    c.beginPath(); c.moveTo(-r * 0.5, r * 0.05); c.quadraticCurveTo(0, r * 0.3, r * 0.5, r * 0.05); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-r * 0.5 + i * r * 0.32, r * 0.05 - (i % 2) * r * 0.1, r * 0.07, 0, 7); c.fillStyle = SHADOW(col); c.fill(); }
  } else { // trolls
    const big = type === 'tollmaw';
    blob(c, 0, r * 0.18, r * 0.95, r * 0.82, col, lw); shadowCrescent(c, 0, r * 0.18, r * 0.82, SHADOW(col));
    if (big) { c.save(); c.beginPath(); c.arc(0, r * 0.18, r * 0.94, 0, 7); c.clip(); c.strokeStyle = '#c9a86a'; c.lineWidth = lw * 0.8; for (let i = -6; i < 7; i++) { c.beginPath(); c.moveTo(i * r * 0.25, -r); c.lineTo(i * r * 0.25 + r, r * 1.2); c.stroke(); c.beginPath(); c.moveTo(i * r * 0.25, -r); c.lineTo(i * r * 0.25 - r, r * 1.2); c.stroke(); } c.restore(); }
    // waistcoat
    c.beginPath(); c.moveTo(-r * 0.75, r * 0.1); c.quadraticCurveTo(-r * 0.6, r * 0.9, 0, r * 0.95); c.lineTo(0, r * 0.3); c.closePath(); inkPath(c, big ? '#8a3b3b' : '#8f4a44', lw);
    c.beginPath(); c.moveTo(r * 0.75, r * 0.1); c.quadraticCurveTo(r * 0.6, r * 0.9, 0, r * 0.95); c.lineTo(0, r * 0.3); c.closePath(); inkPath(c, big ? '#8a3b3b' : '#8f4a44', lw);
    // mane
    c.beginPath(); const n = 16; for (let i = 0; i <= n; i++) { const a = Math.PI * 1.05 + (i / n) * Math.PI * 0.9; const rr = i % 2 ? r * 0.72 : r * 1.0; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - r * 0.15); } c.lineTo(r * 0.5, -r * 0.1); c.lineTo(-r * 0.5, -r * 0.1); c.closePath(); inkPath(c, big ? '#7a8a3a' : '#8a9a40', lw);
    // face
    blob(c, 0, -r * 0.1, r * 0.48, r * 0.38, shade(col, 0.08), lw);
    eye(c, -r * 0.2, -r * 0.2, r * 0.1, look, mood); eye(c, r * 0.16, -r * 0.2, r * 0.1, look, mood);
    blob(c, -r * 0.04, -r * 0.02, r * 0.14, r * 0.1, '#d98f95', lw * 0.8);
    c.beginPath(); c.moveTo(-r * 0.25, r * 0.14); c.lineTo(-r * 0.22, r * 0.01); c.lineTo(-r * 0.17, r * 0.14); inkPath(c, '#fffbe9', lw * 0.6);
    c.beginPath(); c.moveTo(r * 0.12, r * 0.14); c.lineTo(r * 0.15, r * 0.01); c.lineTo(r * 0.2, r * 0.14); inkPath(c, '#fffbe9', lw * 0.6);
    if (!big) { blob(c, r * 0.45, r * 0.55, r * 0.18, r * 0.16, '#a7743f', lw * 0.8); c.beginPath(); c.arc(r * 0.45, r * 0.55, r * 0.07, 0, 7); c.fillStyle = '#f2c14e'; c.fill(); }
    if (big) { // coin crown
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * r * 0.16, -r * 0.72 - Math.abs(i) * -r * 0.03, r * 0.11, 0, 7); inkPath(c, '#f2c14e', lw * 0.7); }
    }
  }
  c.restore();
}
// ---------- fort pieces (size in pixels: hw, hh) ----------
const MAT_COL = { key: '#c9b27a', chest: '#a0612e', wood: '#b8763d', stone: '#a9a6b0', reed: '#a9a64a', keg: '#a0452e', ice: '#cfe9f5', moss: '#8f9a6a', hay: '#e3c25a', rope: '#b89a6a', sign: '#c8955a' };
function drawPiece(c, u, hw, hh, t) {
  if (u.m === 'key' && drawKeystone(c, u, hw, hh, t)) return;
  const dmg = 1 - u.hp / u.max; const lw = Math.max(1, Math.min(hw, hh) * 0.16, 1.2);
  if (u.m === 'rope' && SPR.pc_rope) { const im = SPR.pc_rope, w = hw * 2.2, h = w * im.height / im.width * 0.75; c.drawImage(im, -w / 2, -h * 0.4, w, h); return; }
  if (u.m === 'chest' && SPR.chest) { const im = SPR.chest, w = hw * 2.25, h = w * im.height / im.width; c.drawImage(im, -w / 2, hh * 1.05 - h, w, h); if (u.fire) { c.globalAlpha = Math.min(0.5, u.fire * 0.25); c.fillStyle = '#2a1018'; c.fillRect(-hw, -hh, hw * 2, hh * 2); c.globalAlpha = 1; } return; }
  if (u.m === 'cage') { // a friend in a cage: their own painted cage if there is one, else posts and a plank round them
    if (SPR.cage) { const im = SPR.cage, w = hw * 2.3, h = w * im.height / im.width; if (u.hold) { c.save(); c.translate(0, hh * 0.18); drawHero(c, u.hold, hh * 0.62, t, { idle: true, cover: Math.sin(t * 1.3 + u.id) > 0.3 }); c.restore(); } c.drawImage(im, -w / 2, hh * 1.04 - h, w, h); return; }
    if (u.hold) { c.save(); c.translate(0, hh * 0.25); drawHero(c, u.hold, hh * 0.6, t, { idle: true, cover: Math.sin(t * 1.3 + u.id) > 0.3 }); c.restore(); }
    const post = SPR.pc_post, plank = SPR.pc_plank; if (post) { [-0.82, -0.27, 0.27, 0.82].forEach((k) => { c.drawImage(post, k * hw - hw * 0.13, -hh * 1.02, hw * 0.26, hh * 2.04); }); } if (plank) { c.drawImage(plank, -hw * 1.12, -hh * 1.18, hw * 2.24, hh * 0.42); c.drawImage(plank, -hw * 1.12, hh * 0.78, hw * 2.24, hh * 0.4); }
    return; }
  if (u.s === 'icicle' && SPR.pc_icicle1) { const im = SPR['pc_icicle' + (1 + (u.id || 0) % 6)] || SPR.pc_icicle1, h = hh * 2.3, w = h * im.width / im.height; c.drawImage(im, -w / 2, -h / 2, w, h); return; } // one hanging icicle (painted), point down
  if (u.m === 'sign' && SPR.sign) { const im = SPR.sign; c.drawImage(im, -hw * 1.1, -hh * 1.15, hw * 2.2, hh * 2.3); return; }
  const mk = u.m === 'ice' ? (hw > hh * 1.8 || hh > hw * 1.8 ? 'pc_ice' : 'pc_iceblock') : u.m === 'moss' ? 'pc_moss' : u.m === 'hay' ? 'pc_hay' : null;
  if (mk && SPR[mk]) { const im = SPR[mk]; c.save(); if (mk === 'pc_ice' && hh > hw) c.rotate(Math.PI / 2); const W = hh > hw && mk === 'pc_ice' ? hh : hw, H = hh > hw && mk === 'pc_ice' ? hw : hh;
    if (mk === 'pc_ice') drawSliced(c, im, -W * 1.04, -H * 1.3, W * 2.08, H * 2.6); else c.drawImage(im, -W * 1.08, -H * 1.12, W * 2.16, H * 2.24);
    if (dmg > 0.33) { c.globalAlpha = Math.min(0.5, dmg * 0.5); c.strokeStyle = INK; c.lineWidth = lw * 0.6; const R2 = rng(u.id * 13 + 1); c.beginPath(); let x = (R2() - 0.5) * W, y = -H; c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (R2() - 0.5) * W * 0.6; y += H * 0.5; c.lineTo(x, y); } c.stroke(); c.globalAlpha = 1; }
    if (u.fire) { c.globalAlpha = Math.min(0.55, u.fire * 0.25); c.fillStyle = '#2a1018'; c.fillRect(-W, -H, W * 2, H * 2); c.globalAlpha = 1; }
    c.restore(); return; }
  const key = 'pc_' + u.s + (dmg > 0.66 ? '_3' : dmg > 0.33 ? '_2' : '');
  const sp = SPR[key] || SPR['pc_' + u.s];
  if (sp) { drawSliced(c, sp, -hw * 1.04, -hh * 1.1, hw * 2.08, hh * 2.2); if (u.fire) { c.globalAlpha = Math.min(0.55, u.fire * 0.25); c.fillStyle = '#2a1018'; c.fillRect(-hw, -hh, hw * 2, hh * 2); c.globalAlpha = 1; } }
  else {
    const col = MAT_COL[u.m] || '#b8763d';
    c.beginPath(); c.rect(-hw, -hh, hw * 2, hh * 2); c.fillStyle = col; c.fill();
    c.fillStyle = SHADOW(col); c.fillRect(-hw, hh - Math.min(hh * 0.5, hh * 2 * 0.28), hw * 2, Math.min(hh * 0.5, hh * 2 * 0.28)); c.fillRect(hw - Math.min(hw * 0.5, hw * 2 * 0.18), -hh, Math.min(hw * 0.5, hw * 2 * 0.18), hh * 2);
    const R = rng(u.id * 7 + 3);
    if (u.m === 'wood') { c.strokeStyle = shade(col, -0.3); c.lineWidth = lw * 0.5; const long = hw > hh; for (let i = 1; i < 3; i++) { c.beginPath(); if (long) { const y = -hh + (hh * 2 * i) / 3; c.moveTo(-hw * 0.9, y); c.quadraticCurveTo(0, y + (R() - 0.5) * hh * 0.4, hw * 0.9, y); } else { const x = -hw + (hw * 2 * i) / 3; c.moveTo(x, -hh * 0.9); c.quadraticCurveTo(x + (R() - 0.5) * hw * 0.4, 0, x, hh * 0.9); } c.stroke(); } if (long) { c.fillStyle = '#6b5a62'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * (hw - hh * 0.7), 0, hh * 0.25, 0, 7); c.fill(); }); } }
    if (u.m === 'stone') { c.fillStyle = '#7f9a3e'; c.beginPath(); c.ellipse(-hw * 0.5, hh * 0.7, hw * 0.35, hh * 0.25, 0, 0, 7); c.fill(); c.strokeStyle = SHADOW(col); c.lineWidth = lw * 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((R() - 0.5) * hw * 1.4, (R() - 0.5) * hh * 1.4, Math.min(hw, hh) * 0.2, R() * 3, R() * 3 + 1.5); c.stroke(); } }
    if (u.m === 'reed') { c.strokeStyle = shade(col, -0.35); c.lineWidth = lw * 0.4; for (let i = -hh * 0.8; i < hh; i += hh * 0.3) { c.beginPath(); c.moveTo(-hw * 1.05, i); c.lineTo(hw * 1.05, i + (R() - 0.5) * hh * 0.2); c.stroke(); } c.fillStyle = '#d6a24c'; [-0.45, 0.45].forEach((s) => c.fillRect(s * hw - hw * 0.06, -hh, hw * 0.12, hh * 2)); }
    if (u.m === 'keg') { c.fillStyle = '#5a5a66'; c.fillRect(-hw, -hh * 0.75, hw * 2, hh * 0.14); c.fillRect(-hw, hh * 0.6, hw * 2, hh * 0.14); star(c, 0, 0, hh * 0.45, '#f5c542', lw * 0.5); }
    c.beginPath(); c.rect(-hw, -hh, hw * 2, hh * 2); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    if (dmg > 0.33) { c.strokeStyle = INK; c.lineWidth = lw * 0.6; const R2 = rng(u.id * 13 + 1); c.beginPath(); let x = (R2() - 0.5) * hw, y = -hh; c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (R2() - 0.5) * hw * 0.6; y += hh * 0.5; c.lineTo(x, y); } c.stroke(); if (dmg > 0.66) { c.beginPath(); x = -hw; y = (R2() - 0.5) * hh; c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += hw * 0.5; y += (R2() - 0.5) * hh * 0.6; c.lineTo(x, y); } c.stroke(); } }
  }
}
// keeps the ends of planks and posts at their drawn shape and stretches only the middle
function drawSliced(c, img, x, y, w, h) {
  const iw = img.width, ih = img.height;
  if (w >= h) { const s = h / ih, cap = Math.min(iw * 0.3, ih * 0.9), cd = cap * s; if (cd * 2 >= w * 0.9) return c.drawImage(img, x, y, w, h);
    c.drawImage(img, 0, 0, cap, ih, x, y, cd, h); c.drawImage(img, cap, 0, iw - cap * 2, ih, x + cd - 0.5, y, w - cd * 2 + 1, h); c.drawImage(img, iw - cap, 0, cap, ih, x + w - cd, y, cd, h); }
  else { const s = w / iw, cap = Math.min(ih * 0.3, iw * 0.9), cd = cap * s; if (cd * 2 >= h * 0.9) return c.drawImage(img, x, y, w, h);
    c.drawImage(img, 0, 0, iw, cap, x, y, w, cd); c.drawImage(img, 0, cap, iw, ih - cap * 2, x, y + cd - 0.5, w, h - cd * 2 + 1); c.drawImage(img, 0, ih - cap, iw, cap, x, y + h - cd, w, cd); }
}
function star(c, x, y, r, fill, lw, rot) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
  c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
}
// a cel flame (flat shapes, drawn on twos)
function flame(c, x, y, s, t, seed) {
  const f = Math.floor(t * 12 + seed) % 4;
  const k = [1, 0.85, 1.1, 0.92][f];
  c.beginPath(); c.moveTo(x - s * 0.5, y); c.quadraticCurveTo(x - s * 0.6, y - s * 0.7 * k, x - s * 0.1 + (f - 1.5) * s * 0.08, y - s * 1.4 * k); c.quadraticCurveTo(x + s * 0.15, y - s * 0.7, x + s * 0.25, y - s * 0.9 * k); c.quadraticCurveTo(x + s * 0.65, y - s * 0.4, x + s * 0.5, y); c.closePath();
  c.fillStyle = '#f0742a'; c.fill(); c.lineWidth = Math.max(1, s * 0.08); c.strokeStyle = '#b8381f'; c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.25, y); c.quadraticCurveTo(x - s * 0.25, y - s * 0.5 * k, x, y - s * 0.8 * k); c.quadraticCurveTo(x + s * 0.3, y - s * 0.4, x + s * 0.25, y); c.closePath(); c.fillStyle = '#ffd25a'; c.fill();
}

// ---------- painted backgrounds (made once per area, then scrolled) ----------
function paintDabs(c, R, x, y, w, h, col, n, size) { for (let i = 0; i < n; i++) { c.fillStyle = col; c.globalAlpha = 0.08 + R() * 0.12; const px = x + R() * w, py = y + R() * h, s = size * (0.5 + R()); c.beginPath(); c.ellipse(px, py, s, s * (0.3 + R() * 0.5), R() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; }
function hillPts(R, w, base, amp, step) { const pts = []; for (let x = 0; x <= w + step; x += step) pts.push([x, base - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + R() * 0.6)) - R() * amp * 0.25]); return pts; }
function hillPath(c, pts, base) { c.beginPath(); c.moveTo(0, base + 4000); pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(pts[pts.length - 1][0], base + 4000); c.closePath(); }
function makeBackdrop(area, w, h, seed) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const R = rng(seed || 7);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, area.sky[2]); g.addColorStop(0.45, area.sky[1]); g.addColorStop(0.8, area.sky[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  // sun + clouds
  const sx = w * 0.62, sy = h * 0.5; const sg = c.createRadialGradient(sx, sy, 0, sx, sy, h * 0.5); sg.addColorStop(0, 'rgba(255,240,200,0.75)'); sg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const cx = R() * w, cy = h * (0.1 + R() * 0.3); c.fillStyle = 'rgba(255,236,220,0.35)'; for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(cx + j * 40 - 80, cy + Math.sin(j) * 8, 70 + R() * 40, 18 + R() * 10, 0, 0, 7); c.fill(); } }
  paintDabs(c, R, 0, 0, w, h * 0.6, '#fff4e0', 260, 40);
  return cv;
}
function makeHills(area, w, h, layer, seed) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const R = rng(seed);
  const cols = [shade(area.hill, 0.25), area.hill, shade(area.near, -0.1)];
  const col = cols[layer]; const base = h * [0.55, 0.68, 0.82][layer], amp = h * [0.32, 0.22, 0.14][layer];
  const pts = hillPts(R, w, base, amp, 30); hillPath(c, pts, base); c.fillStyle = col; c.fill();
  // painted texture + trees
  c.save(); hillPath(c, pts, base); c.clip(); paintDabs(c, R, 0, base - amp, w, h, shade(col, 0.2), 500, 26); paintDabs(c, R, 0, base - amp, w, h, shade(col, -0.25), 400, 22);
  const tc = [area.leaf, shade(area.leaf, 0.25), '#7a8a3a', shade(area.hill, -0.2)];
  for (let i = 0; i < (layer === 0 ? 60 : 40); i++) { const x = R() * w, y = base - amp * 0.3 + R() * h * 0.25; const s = [10, 18, 30][layer] * (0.6 + R()); c.fillStyle = tc[Math.floor(R() * tc.length)]; c.globalAlpha = layer === 0 ? 0.55 : 0.9; c.beginPath(); c.ellipse(x, y, s, s * 1.2, 0, 0, 7); c.fill(); }
  c.restore(); c.globalAlpha = 1;
  // mist band
  const mg = c.createLinearGradient(0, base - amp * 0.2, 0, base + amp * 0.6); mg.addColorStop(0, 'rgba(255,235,230,0)'); mg.addColorStop(1, 'rgba(255,235,230,' + [0.5, 0.35, 0.1][layer] + ')'); c.fillStyle = mg; c.fillRect(0, base - amp, w, h);
  return cv;
}
// film grain tile + vignette
function makeGrain(n) { const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'); const id = c.createImageData(n, n); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 120; id.data[i] = v; id.data[i + 1] = v * 0.97; id.data[i + 2] = v * 0.92; id.data[i + 3] = 255; } c.putImageData(id, 0, 0); return cv; }

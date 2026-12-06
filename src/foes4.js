// v4 foes: Shield Ogre (blocks front hits), Rope Goblin (swings on a rope), Toadstool Shaman (heals friends between flings).
// The rules live in sim.js; this file is the look: poses, the painted rope, heal sparkles and the first-meeting banner.
const FOE_INFO = {
  ogre: ['SHIELD OGRE', 'HIS DOOR BLOCKS HITS FROM THE FRONT. DROP SOMETHING ON HIS HEAD'],
  ropegob: ['ROPE GOBLIN', 'SWINGS ON A ROPE. BURN IT OR BREAK HIS BEAM AND DOWN HE GOES'],
  shaman: ['TOADSTOOL SHAMAN', 'HEALS THE FOES NEAR HIM BEFORE EVERY FLING. TAKE HIM OUT FIRST'],
};
function v4Pose(S, u) {
  if ((u.t === 'ogre' || u.t === 'captain') && u.blockT != null && S.t - u.blockT < 0.7) return 'block';
  if (u.t === 'shaman' && u.castT != null && S.t - u.castT < 1.4) return 'heal';
  if (u.t === 'ropegob' && u.ropeJ) return 'swing';
  if (u.t === 'boghag' && u.castT != null && S.t - u.castT < 1.2) return 'cast';
  if (u.t === 'tinker' || u.t === 'kite') u.poseFlip = false;
  if (u.t === 'kite' && u.hp > 0 && (!u.ouchT || S.t - u.ouchT > 0.45) && !(G.roarT != null && G.t - G.roarT < 1.6)) return Math.abs(u.vx || 0) > 0.5 ? (u.vx < 0 ? 'walk_0' : 'walk_1') : null; // Grumbold glides with his kite
  if (u.t === 'tinker' && u.walking && u.hp > 0 && (!u.ouchT || S.t - u.ouchT > 0.45)) { u.poseFlip = u.dir > 0; return 'walk_' + (Math.floor(S.t * 3.2) % 2); }
  return null;
}
function drawFoeRope(b, u, z) { // the painted rope from the beam down to the goblin's hands
  if (!u.ropeJ || !u.ropeB) return; const im = SPR.fx_rope; const a = u.ropeB.getWorldPoint(u.ropeL), h = b.getWorldPoint(V2(0, u.r * 0.8));
  const [ax, ay] = W2S(a.x, a.y), [hx, hy] = W2S(h.x, h.y); const len = Math.hypot(ax - hx, ay - hy); if (len < 2) return;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(ax - hx, -(ay - hy))); const w = Math.max(3, z * 0.14);
  if (im) ctx.drawImage(im, -w / 2, -len, w, len); ctx.restore();
}
function newFoeBanner(lv) { // first time a new kind of foe turns up, say what it does
  SAVE.seenFoes = SAVE.seenFoes || []; const t = (lv.foes || []).map((f) => f.t).find((t) => FOE_INFO[t] && !SAVE.seenFoes.includes(t)); if (!t) return null;
  SAVE.seenFoes.push(t); save(); return { text: 'NEW FOE: ' + FOE_INFO[t][0], sub: FOE_INFO[t][1], t: 0, foe: t };
}
function v4Events(e) {
  if (e.e === 'block') { sfx('crown', e.x); sfx('wood', e.x, 4); popText(e.x, e.y + 0.6, 'BLOCKED!', false); for (let n = 0; n < 3; n++) addFx({ k: 'chip', im: 'fx_chip_wood_' + n, x: e.x, y: e.y, vx: -2 - Math.random() * 3, vy: 2 + Math.random() * 3, life: 0.9, s: 0.12, g: true, rot: Math.random() * 6 }); return true; }
  if (e.e === 'cast') { sfx('chime'); popText(e.x, e.y + 1.4, 'THE SHAMAN HEALS ' + (e.n > 1 ? e.n + ' FOES' : 'A FOE'), true); return true; }
  if (e.e === 'heal') { for (let n = 0; n < 3; n++) addFx({ k: 'heal', x: e.x + (Math.random() - 0.5) * 0.8, y: e.y + 0.2 + Math.random() * 0.6, vy: 0.9, life: 1.1, s: 0.42 }); return true; }
  if (e.e === 'icicle') { sfx('ice', e.x); return true; }
  if (e.e === 'slid') { sfx('whoosh', e.x); popText(e.x, e.y + 1, 'SLID AWAY!', false); return true; }
  if (e.e === 'freeze') { sfx('ice', e.x); sfx('ice', e.x + 2); G.shake = Math.min(1, G.shake + 0.5); G.freezeT = G.t; for (let n = 0; n < 14; n++) addFx({ k: 'chip', im: 'fx_chip_ice_' + (n % 3), x: e.x + (Math.random() - 0.5) * 8, y: e.y + Math.random() * 3, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 4, life: 1.0, s: 0.22, vr: (Math.random() - 0.5) * 8, g: true }); return true; }
  if (e.e === 'bubble') { sfx('seed', e.x); addFx({ k: 'bubgrow', x: e.fx, y: e.fy, tx: e.x, ty: e.y, r: e.r, life: 0.5 }); return true; }
  if (e.e === 'hagcast') { sfx('chime'); popText(e.x, e.y + 1.6, e.n > 1 ? 'BUBBLES FOR ' + e.n + '!' : 'A BUBBLE SHIELD!', true); return true; }
  if (e.e === 'pop') { sfx('poof', e.x); popText(e.x, e.y + e.r + 0.5, 'POP!', false); for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2; addFx({ k: 'drop', x: e.x + Math.cos(a) * e.r, y: e.y + Math.sin(a) * e.r, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 + 1, life: 0.5, s: 0.12 }); } return true; }
  if (e.e === 'sink') { sfx('splash', e.x); return true; }
  if (e.e === 'mud') { sfx('land', e.x); for (let n = 0; n < 5; n++) addFx({ k: 'chip', im: 'fx_mud_' + (n % 3), col: '#6b4a2a', x: e.x, y: e.y - 0.3, vx: (Math.random() - 0.5) * 4, vy: 1.5 + Math.random() * 2.5, life: 0.8, s: 0.16 + Math.random() * 0.1, vr: (Math.random() - 0.5) * 8, g: true }); return true; }
  if (e.e === 'snap') { sfx('rope', e.x); popText(e.x, e.y + 1.0, 'SNAP!', false); return true; }
  return false;
}
function drawHealFx(f, x, y, k, z) { const im = SPR.fx_heal; if (!im) return; const w = f.s * z * (1 + k * 0.4), h = w * im.height / im.width; ctx.globalAlpha = 1 - k; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; }

// Frostfen: a frosty flash when the Queen freezes her fort, and snow drifting down (code-drawn dots, like the gold stars)
function drawFrost(a, t) {
  if (a !== 4) return; ctx.save(); ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 46; i++) { const r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12345.678; const fx = r1 - Math.floor(r1), fy = r2 - Math.floor(r2);
    const sp = 0.4 + fx * 0.6, ph = (t * 0.05 * sp + fy) % 1; const x = ((fx * 1.3 - 0.15) * W + Math.sin(t * sp * 1.3 + i) * 30 + W * 2) % W, y = -10 + ph * (H + 20); const r = 1.4 + fy * 2.6;
    ctx.globalAlpha = 0.35 + fx * 0.45; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  if (G.freezeT != null && G.t - G.freezeT < 1.4) { ctx.globalAlpha = 0.5 * (1 - (G.t - G.freezeT) / 1.4); ctx.fillStyle = '#d8ecff'; ctx.fillRect(0, 0, W, H); }
  ctx.restore(); ctx.globalAlpha = 1;
}

// Bramble Bog: the Bog Hag's bubble shield round a foe (painted bubble; it wobbles), and a bubble growing on its way from her staff
function drawBubble(u, x, y, z, t) { if (!u.bubble || u.dead) return; const im = SPR.fx_bubble; const r = u.r * z * 1.45 * (1 + Math.sin(t * 4 + u.id) * 0.03);
  if (im) { ctx.globalAlpha = 0.9; ctx.drawImage(im, x - r, y - r * (1 + Math.cos(t * 4 + u.id) * 0.03), r * 2, r * 2); ctx.globalAlpha = 1; }
  else { ctx.strokeStyle = 'rgba(190,255,200,0.8)'; ctx.lineWidth = Math.max(2, z * 0.06); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); } }
function drawBogFx(f, k, z) { if (f.k === 'bubgrow') { const x = lerp(f.x, f.tx, k), y = lerp(f.y, f.ty, k) + Math.sin(k * Math.PI) * 1.2; const [sx, sy] = W2S(x, y); const r = f.r * z * 1.45 * (0.3 + 0.7 * k); const im = SPR.fx_bubble; if (im) { ctx.globalAlpha = 0.8; ctx.drawImage(im, sx - r, sy - r, r * 2, r * 2); ctx.globalAlpha = 1; } return true; } return false; }

// Cogwheel Mill: the spinning gears, and the pulley lifts (painted platform, painted rope, a gear for the pulley wheel)
function drawMill(z) { const S = G.S; if (!S) return;
  (S.gears || []).forEach((b) => { const u = b.getUserData(), p = b.getPosition(); const [x, y] = W2S(p.x, p.y); const im = SPR.pc_gear; const r = u.r * z * 1.18;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (im) ctx.drawImage(im, -r, -r, r * 2, r * 2); else { ctx.fillStyle = '#a8743a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); } ctx.restore(); });
  (S.lifts || []).forEach(([a, c, l]) => { const wheel = (x0) => { const [x, y] = W2S(x0, l.top); const P = SPR.pc_pulley; if (P) { const w = 0.95 * z, h = w * P.height / P.width; ctx.drawImage(P, x - w * 0.52, y - h * 0.6, w, h); return; } const r = 0.42 * z; const im = SPR.pc_gear; ctx.save(); ctx.translate(x, y); ctx.rotate(-(a.getPosition().y) * 2.4); if (im) ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore(); };
    const rope = (x0, y0, x1, y1) => { const [ax, ay] = W2S(x0, y0), [bx, by] = W2S(x1, y1); const im = SPR.fx_rope; const len = Math.hypot(bx - ax, by - ay); if (!im || len < 2) return; ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(bx - ax, -(by - ay))); const w = Math.max(3, z * 0.12); ctx.drawImage(im, -w / 2, -len, w, len); ctx.restore(); };
    const pa = a.getPosition(), pc = c.getPosition(); rope(pa.x, pa.y, pa.x, l.top); rope(pc.x, pc.y, pc.x, l.top); rope(pa.x, l.top + 0.4, pc.x, l.top + 0.4); wheel(pa.x); wheel(pc.x);
    [a, c].forEach((b) => { const p = b.getPosition(); const [x, y] = W2S(p.x - l.w / 2, p.y + 0.14); const PL = SPR.pc_liftplank; if (PL) { const w = (l.w + 0.3) * z, h = w * PL.height / PL.width; ctx.drawImage(PL, x - 0.15 * z, y - 0.05 * z - h * 0.3, w, h); } else if (SPR.platform) drawTiledH(SPR.platform, x - 0.1 * z, y - 0.05 * z, (l.w + 0.2) * z, 0.42 * z); }); });
}

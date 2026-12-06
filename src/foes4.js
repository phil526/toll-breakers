// v4 foes: Shield Ogre (blocks front hits), Rope Goblin (swings on a rope), Toadstool Shaman (heals friends between flings).
// The rules live in sim.js; this file is the look: poses, the painted rope, heal sparkles and the first-meeting banner.
const FOE_INFO = {
  ogre: ['SHIELD OGRE', 'HIS DOOR BLOCKS HITS FROM THE FRONT. DROP SOMETHING ON HIS HEAD'],
  ropegob: ['ROPE GOBLIN', 'SWINGS ON A ROPE. BURN IT OR BREAK HIS BEAM AND DOWN HE GOES'],
  shaman: ['TOADSTOOL SHAMAN', 'HEALS THE FOES NEAR HIM BEFORE EVERY FLING. TAKE HIM OUT FIRST'],
};
function v4Pose(S, u) {
  if (u.t === 'ogre' && u.blockT != null && S.t - u.blockT < 0.7) return 'block';
  if (u.t === 'shaman' && u.castT != null && S.t - u.castT < 1.4) return 'heal';
  if (u.t === 'ropegob' && u.ropeJ) return 'swing';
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
  if (e.e === 'snap') { sfx('rope', e.x); popText(e.x, e.y + 1.0, 'SNAP!', false); return true; }
  return false;
}
function drawHealFx(f, x, y, k, z) { const im = SPR.fx_heal; if (!im) return; const w = f.s * z * (1 + k * 0.4), h = w * im.height / im.width; ctx.globalAlpha = 1 - k; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; }

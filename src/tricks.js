// TOLL BREAKERS v4.3 - puzzle bridges: keystones, levers (portcullis / swinging log / sluice flood) and two-fort bridges with a toll gate between.
// The physics lives in sim.js (SIM.addTricks / SIM.stepTricks); this file draws the painted pieces and reacts to their events.
'use strict';
function trickRope(x0, y0, x1, y1, z) { // a painted rope (or chain) between two world points
  const [ax, ay] = W2S(x0, y0), [bx, by] = W2S(x1, y1); const im = SPR.fx_rope; const len = Math.hypot(bx - ax, by - ay); if (len < 2) return;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(bx - ax, -(by - ay))); const w = Math.max(3, z * 0.12);
  if (im) { const seg = w * im.height / im.width * 0.5; for (let d = 0; d < len; d += seg) ctx.drawImage(im, -w / 2, -d - seg, w, Math.min(seg, len - d) + 1); }
  else { ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = w * 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); }
  ctx.restore();
}
function drawTricks(z) { const S = G.S; if (!S || !S.levers) return; const t = G.t;
  // the toll gate between the two forts sinks into the deck once the first fort is cleared
  if (S.gate) { const g = S.gate, im = SPR.tollgate; const k = g.open == null ? 0 : Math.min(1, (S.t - g.open) / 0.9); if (k < 1) {
    const w = ((S.level.gate.hw || 1.5) * 2 + 0.2) * z, h = im ? w * im.height / im.width : g.h * z; const [x, y] = W2S(g.x, g.y);
    ctx.save(); ctx.beginPath(); ctx.rect(x - w, y - h * 1.2, w * 2, h * 1.2); ctx.clip(); const dy = k * k * h; const wob = g.open != null ? Math.sin(t * 40) * 2 * (1 - k) : 0;
    if (im) ctx.drawImage(im, x - w / 2 + wob, y - h + dy, w, h); else { ctx.fillStyle = '#7a5232'; ctx.fillRect(x - w / 2, y - h + dy, w, h); }
    ctx.restore(); } }
  // Grumbold's kite string, tied to the post on the far pillar
  const ka = S.level.kiteAnchor; if (ka) S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead || u.t !== 'kite') return; const p = b.getPosition(); trickRope(ka.x, ka.y, p.x + 0.2, p.y - u.r * 0.1, z); });
  // levers: painted up, painted down once something knocks them
  S.levers.forEach((b) => { const u = b.getUserData(); const down = u.pullT != null && S.t - u.pullT > 0.06; const im = down ? (SPR.lever_down || SPR.lever_up) : SPR.lever_up; if (!im) return;
    const k = 1.0 * z / (SPR.lever_up || im).height, h = im.height * k, w = im.width * k; const [x, y] = W2S(u.x, u.y); const glow = !down ? 0.25 + 0.2 * Math.sin(t * 4 + u.i) : 0;
    if (glow > 0) { ctx.globalAlpha = glow; ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.ellipse(x, y - h * 0.55, w * 0.62, h * 0.62, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.drawImage(im, x - (down ? w * 0.4 : w / 2), y - h, w, h); });
  // traps: the portcullis hangs on two ropes until its lever is knocked; the battering log is held up and swings down on its chain
  S.traps.forEach((b) => { const u = b.getUserData(), p = b.getPosition(); const [x, y] = W2S(p.x, p.y);
    if (u.k === 'draw') { const im = SPR.drawbridge; const w = 0.62 * z, h = u.len * z; const tip = b.getWorldPoint(V2(0, u.len / 2)); if (u.dropT == null) { trickRope(tip.x, tip.y, u.px + 0.9, u.py + u.len + 0.4, z); }
      ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (im) ctx.drawImage(im, -w / 2 - 0.1 * z, -h / 2, w + 0.2 * z, h); else { ctx.fillStyle = '#7a5232'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-w / 2, -h / 2, w, h); } ctx.restore(); }
    if (u.k === 'port') { if (u.dropT == null) { trickRope(p.x - u.hw * 0.7, p.y + u.hh, p.x - u.hw * 0.7, p.y + u.hh + 3, z); trickRope(p.x + u.hw * 0.7, p.y + u.hh, p.x + u.hw * 0.7, p.y + u.hh + 3, z); }
      const im = SPR.portcullis; const w = u.hw * 2.15 * z, h = u.hh * 2.2 * z; ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h); else { ctx.fillStyle = '#5a4a3a'; ctx.fillRect(-w / 2, -h / 2, w, h); } ctx.restore(); }
    if (u.k === 'log') { trickRope(u.px, u.py, p.x, p.y, z); const [px, py] = W2S(u.px, u.py); ctx.fillStyle = '#4a3a2a'; ctx.beginPath(); ctx.arc(px, py, z * 0.14, 0, 7); ctx.fill();
      const im = SPR.ramlog; const w = 2.25 * z, h = im ? w * im.height / im.width : 0.7 * z; ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); if (im) ctx.drawImage(im, -w / 2, -h * 0.62, w, h); else { ctx.fillStyle = '#7a5232'; ctx.fillRect(-w / 2, -h / 2, w, h); } ctx.restore(); } });
}
function drawFlood(z) { const f = G.S && G.S.flood; if (!f || !f.on || f.h <= f.base + 0.02) return; // the sluice water fills the lower floor
  const [x0, y0] = W2S(f.x0, f.h), [x1, y1] = W2S(f.x1, f.base); const im = SPR.fx_flood; const h = y1 - y0;
  ctx.globalAlpha = 0.8; if (im) { const th = 0.75 * z, tw = th * im.width / im.height; const off = (G.t * 30) % tw; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - 0.25 * z, x1 - x0, h + 0.25 * z); ctx.clip();
    ctx.fillStyle = '#2a8f8e'; ctx.fillRect(x0, y0 + th * 0.85, x1 - x0, h); for (let x = x0 - off; x < x1; x += tw) ctx.drawImage(im, x, y0 - 0.2 * z, tw + 1, th); ctx.restore(); } // painted wave band on top, its deep water colour below
  else { ctx.fillStyle = '#5aa0b8'; ctx.fillRect(x0, y0, x1 - x0, h); } ctx.globalAlpha = 1; }
function drawKeystone(c, u, hw, hh, t) { const im = SPR.pc_keystone; if (!im) return false; // a keystone: painted rune block with a soft gold pulse so players can find it
  c.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3.2 + u.id); c.fillStyle = '#ffd86b'; c.beginPath(); c.ellipse(0, 0, hw * 1.5, hh * 1.5, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  c.drawImage(im, -hw * 1.1, -hh * 1.1, hw * 2.2, hh * 2.2);
  const dmg = 1 - u.hp / u.max; if (dmg > 0.3) { c.globalAlpha = Math.min(0.6, dmg * 0.6); c.strokeStyle = INK; c.lineWidth = Math.max(1, hw * 0.08); c.beginPath(); c.moveTo(-hw * 0.4, -hh); c.lineTo(-hw * 0.1, -hh * 0.2); c.lineTo(-hw * 0.3, hh * 0.4); c.lineTo(hw * 0.1, hh); c.stroke(); c.globalAlpha = 1; }
  return true; }
function trickEvents(e) {
  if (e.e === 'lever') { sfx('wood', e.x, 6); sfx('chime'); popText(e.x, e.y + 0.6, e.act === 'port' ? 'PORTCULLIS!' : e.act === 'log' ? 'LOOK OUT BELOW!' : e.act === 'draw' ? 'DRAWBRIDGE!' : 'SLUICE OPEN!', true); return true; }
  if (e.e === 'keystone') { sfx('crumble', e.x); sfx('stone', e.x, 10); G.shake = Math.min(1, G.shake + 0.7); goldStars(e.x, e.y + 0.5, 6, 4); popText(e.x, e.y + 1.4, 'KEYSTONE!', true);
    for (let i = 0; i < 8; i++) addFx({ k: 'smoke', x: e.x + (Math.random() - 0.5) * 2, y: e.y, vx: (Math.random() - 0.5) * 2, vy: 0.8, life: 1.1, s: 0.6, col: '#c9c2d6' }); return true; }
  if (e.e === 'flood') { sfx('splash', e.x); sfx('splash', e.x - 2); sfx('splash', e.x + 2); return true; }
  if (e.e === 'gate') { sfx('crumble', e.x); sfx('crack', e.x, 8); G.shake = Math.min(1, G.shake + 0.4); popText(e.x, e.y + 0.6, 'THE GATE OPENS!', true); G.panT = 2.6; return true; }
  return false;
}
// Cloudspan gusts: painted breeze curls sweep across the screen while a gust blows
function drawGusts() { const S = G.S; if (!S || !S.level.gust || !SPR.fx_gust) return; const g = S.level.gust, w = SIM.wind(S) - (S.level.wind || 0) * 0.75, k = Math.max(0, Math.min(1, w / g.str));
  if (k < 0.05) return; const im = SPR.fx_gust, h = Math.min(W, H) * 0.16; ctx.save();
  for (let i = 0; i < 5; i++) { const sp = 0.35 + (i % 3) * 0.12, x = ((G.t * sp * W * 0.6 + i * W * 0.29) % (W * 1.4)) - W * 0.2, y = H * (0.12 + ((i * 0.37) % 0.6)), s = h * (0.7 + (i % 2) * 0.5);
    ctx.globalAlpha = k * 0.4; ctx.drawImage(im, x, y, s * im.width / im.height, s); }
  ctx.restore(); }

// ---------- v3.7: foe health bars and hero tooltips (UI only, no new paintings) ----------
const HERO_TIP = {
  bristle: ['SPLITS INTO THREE HEDGEHOGS', 'LIGHT AND PRICKLY: SPREADS HITS ACROSS A FORT'],
  cobble: ['DROPS STRAIGHT DOWN LIKE A STONE', 'HEAVY: THE ONLY HERO WHO CRACKS MOSSY STONE'],
  puff: ['PUFFS UP AND SHOVES EVERYTHING AWAY', 'SOFT AND BOUNCY: TOPPLES TALL TOWERS'],
  wick: ['FLARES UP AND SETS WOOD ALIGHT', 'BURNS WOOD, HAY, ROPE AND POWDER KEGS'],
  thistle: ['DROPS A SEED-BOMB STRAIGHT BELOW', 'GLIDES FAR: REACHES FORTS AT THE BACK'],
  burrow: ['DIVES, DIGS IN AND POPS UP UNDER THE FORT', 'THE GROUND HEAVES: TOWERS TIP OVER'],
  lily: ['TONGUE YANK: PULLS THE NEAREST FOE TO HER', 'SKIPS OFF THE RIVER TWICE'],
  shellby: ['TUCKS IN AND ROLLS THROUGH THE FORT', 'HEAVY: ROLLING HITS HARDER'],
};
function tapWord() { return IS_TOUCH ? 'TAP' : PAD.used ? 'PRESS A' : 'PRESS SPACE'; }
function heroTip(ty) { const t = HERO_TIP[ty]; return t ? [tapWord() + ' IN FLIGHT: ' + t[0], t[1]] : [tapWord() + ' IN FLIGHT: ' + ((SIM.HERO[ty] || {}).power || ''), '']; }

// a tooltip card: hero name, what the tap does, what the hero is good at; (ax, ay) = the point it hangs from
function drawHeroTip(ty, ax, ay, u, a) {
  if (!SIM.HERO[ty]) return; const [l1, l2] = heroTip(ty); const s = clamp(u * 1.08, 0.9, 1.25);
  ctx.font = font(12 * s); const tw = Math.max(ctx.measureText(l1).width, l2 ? ctx.measureText(l2).width : 0);
  const w = Math.min(W - 20, tw + 76 * s), h = (l2 ? 74 : 56) * s; let x = ax - w * 0.3, y = ay - h - 14 * s;
  x = clamp(x, 10, W - w - 10); y = clamp(y, 90 * u, H - h - 10);
  ctx.save(); ctx.globalAlpha = a; plaque(x, y, w, h, { inner: '#fff1d6' });
  // little tail pointing at the hero
  const tx = clamp(ax, x + 20, x + w - 20); if (ay > y + h) { ctx.beginPath(); ctx.moveTo(tx - 9 * s, y + h - 2); ctx.lineTo(tx, y + h + 11 * s); ctx.lineTo(tx + 9 * s, y + h - 2); ctx.fillStyle = '#8a5530'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.save(); ctx.translate(x + 30 * s, y + h / 2); drawHero(ctx, ty, 17 * s, G.t, { idle: true }); ctx.restore();
  text(SIM.HERO[ty].name, x + 56 * s, y + 18 * s, 15 * s, INK, 'left', '800');
  text(l1, x + 56 * s, y + (l2 ? 38 : 38) * s, 12 * s, '#7a3b3b', 'left', '800', w - 66 * s);
  if (l2) text(l2, x + 56 * s, y + 56 * s, 11 * s, '#5a4a3a', 'left', '700', w - 66 * s);
  ctx.restore();
}

// shown for a few seconds each time a new hero sits in the sling, and whenever the mouse rests on a waiting hero
function drawHeroTips(u) {
  const S = G.S; if (!S || G.scene !== 'play' || G.result || G.boonPick || G.paused || G.rp) return;
  const key = S.queue[0] + ':' + S.used + ':' + S.queue.length; if (G.tipKey !== key) { G.tipKey = key; G.tipT = 0; }
  if (!(G.banner && G.banner.t < (G.banner.goal ? 3.4 : 2.4))) G.tipT = (G.tipT || 0) + 1 / 60;
  const z = G.cam.z; const hov = G.hoverHero;
  if (hov != null && S.state === 'aim' && S.queue[hov]) { const gx = -3.0 - (hov - 1) * 0.95; const r = SIM.HERO[S.queue[hov]].r; const [x, y] = W2S(gx, GROUND_Y + r * 2.2); drawHeroTip(S.queue[hov], x, y, u, 1); return; }
  if (!canAim() || G.aim.drag || G.kbAim || G.tipT <= 0) return; const ty = S.queue[0]; const show = SAVE.tipsOff ? 0 : G.tipT < 6 ? 1 : 0; if (!show && G.tipT > 6.4) return;
  const a = clamp(Math.min(G.tipT * 4, (6.4 - G.tipT) * 2.5), 0, 1); if (a <= 0) return;
  const [x, y] = W2S(SIM.SLING.x + 0.2, SIM.SLING.y + SIM.HERO[ty].r + 1.0); drawHeroTip(ty, x, y, u, a);
}
function heroAtScreen(x, y) { // which waiting hero (queue index) is under this screen point
  const S = G.S; if (!S || S.state !== 'aim' || S.queue.length < 2) return null; const w = S2W(x, y);
  for (let i = 1; i < S.queue.length; i++) { const hx = -3.0 - (i - 1) * 0.95; if (Math.abs(w[0] - hx) < 0.5 && w[1] > GROUND_Y - 0.2 && w[1] < GROUND_Y + 1.3) return i; } return null;
}

// health bars: one over every foe, with a cream trail that drains after a hit; a big one for a boss
const HP_COL = (k) => (k > 0.6 ? '#79c04f' : k > 0.3 ? '#f0b030' : '#e0503a');
function hpBar(x, y, w, h, k, trail, a) {
  ctx.save(); ctx.globalAlpha = a; const r = h / 2;
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, r + 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = '#5a3a4a'; ctx.fill();
  if (trail > k) { ctx.beginPath(); ctx.roundRect(x, y, w * trail, h, r); ctx.fillStyle = '#fff1d6'; ctx.fill(); }
  if (k > 0) { ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * k), h, r); ctx.fillStyle = HP_COL(k); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + r, y + 1, Math.max(0, w * k - 2 * r), Math.max(1, h * 0.28)); }
  ctx.restore();
}
function foeBarTick(u) { // keeps the drained trail moving toward the real health
  const k = clamp(u.hp / u.max, 0, 1); if (u.barK == null || k > u.barK) { u.barK = k; u.barT = 0; }
  if (u.barK > k) { u.barT = (u.barT || 0) + 1 / 60; if (u.barT > 0.35) u.barK = Math.max(k, u.barK - 0.9 / 60); } else u.barT = 0;
  if (k < 1 && u.hitAt == null) u.hitAt = G.t; return k;
}
function drawFoeBar(b, u, x, y, z) {
  if (u.dead || G.scene === 'title') return; const k = foeBarTick(u); if (u.boss || u.t === 'tollmaw') return; // the boss has its own bar in the HUD
  const w = Math.max(30, Math.min(110, u.r * z * 1.7)), h = Math.max(5, Math.min(9, z * 0.13));
  const lift = u.r * z * (u.lobber && G.lob && G.lob.n >= 1 ? 2.15 : 1.35) + 10;
  hpBar(x - w / 2, y - lift, w, h, k, u.barK, k >= 1 ? 0.7 : 0.95);
}
function drawBossBar(u) {
  const S = G.S; if (!S || G.result) return; const bf = S.foes.find((b) => { const d = b.getUserData(); return !d.dead && (d.boss || d.t === 'tollmaw'); }); if (!bf) return;
  const d = bf.getUserData(); const k = foeBarTick(d); const w = Math.min(W * 0.5, 420 * u), h = 14 * u, x = W / 2 - w / 2, y = 64 * u;
  outlinedText(d.bossName || S.level.bossName || 'OLD TOLLMAW', W / 2, y - 12 * u, 15 * u, '#f5c542'); hpBar(x, y, w, h, k, d.barK, 1);
}

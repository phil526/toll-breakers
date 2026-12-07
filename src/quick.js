// TRICK BRIDGES (v4.5, Philip 6 Dec: "make 25 more levels"): 25 quick one-trick bridges in 5 sets of 5, game index 300 + j (LEVELS.wend[200 + j]).
// A grid of painted cards like a level box: each row is one area (its painted backdrop on the card), each card a bridge.
const Q0 = W0 + 200, QN = 25;
const QSETS = [['MILLRACE', 0], ['FROSTFEN FALLS', 4], ['BRAMBLE BOG', 5], ['COGWHEEL MILL', 6], ['CLOUDSPAN HEIGHTS', 7]];
const isQuick = (i) => i >= Q0 && i < Q0 + QN;
function quickOpen(i) { const j = i - Q0; if (!LEVELS.wend[200 + j]) return false; if (params.has('all')) return true; return j === 0 ? true : (SAVE.stars[i - 1] || 0) > 0; }
const quickLabel = (i) => 'TRICK BRIDGE ' + (i - Q0 + 1);
const quickNext = (i) => (i - Q0 < QN - 1 && quickOpen(i + 1) ? i + 1 : null);
function quickStars() { let n = 0; for (let j = 0; j < QN; j++) n += SAVE.stars[Q0 + j] || 0; return n; }
function toQuick(sel) { G.scene = 'quick'; G.quickSel = sel != null ? sel : (G.quickSel != null ? G.quickSel : (() => { let s = Q0; for (let j = 0; j < QN; j++) if (quickOpen(Q0 + j)) s = Q0 + j; return s; })()); G.S = null; G.result = null; G.menu = null; musicPlay('map'); }
function quickPress(btn) {
  const j = G.quickSel - Q0; const go = (d) => { const n = j + d; if (n >= 0 && n < QN) { G.quickSel = Q0 + n; sfx('tick'); } };
  if (btn === 'left') go(-1); else if (btn === 'right') go(1); else if (btn === 'up') go(-5); else if (btn === 'down') go(5);
  else if (btn === 'a') { if (quickOpen(G.quickSel)) { sfx('chime'); startLevel(G.quickSel); } else sfx('back'); }
  else if (btn === 'b' || btn === 'rt') { sfx('back'); G.scene = 'map'; G.walk = null; }
}
function drawQuick() {
  const u = Math.max(0.62, Math.min(1.2, Math.min(W / 900, H / 640)));
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3d2a4a'); g.addColorStop(1, '#1f1830'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  plaque(W / 2 - 230 * u, 12, 460 * u, 50 * u, { wood: '#7a4a2a' }); text('TRICK BRIDGES', W / 2, 12 + 26 * u, 24 * u);
  outlinedText(quickStars() + ' / ' + QN * 3, W - 64 * u, 38 * u, 17 * u, '#fff8ec', 'right'); star(ctx, W - 40 * u, 37 * u, 12 * u, '#f5c542', 2);
  const top = 74 * u, bot = H - 74 * u, lw = Math.min(150 * u, W * 0.2), gx0 = 12 + lw, gw = W - gx0 - 12, rows = QSETS.length;
  const rh = (bot - top) / rows, cw = Math.min(gw / 5, rh * 1.55), ch = Math.min(rh, cw / 1.55); const ox = gx0 + (gw - cw * 5) / 2;
  QSETS.forEach(([name, area], r) => { const y = top + r * rh + (rh - ch) / 2;
    text(name, 12 + lw / 2, y + ch / 2, Math.min(14 * u, lw / 9), '#fff1d6', 'center', '800', lw - 8);
    for (let c = 0; c < 5; c++) { const j = r * 5 + c, i = Q0 + j, lv = LEVELS.wend[200 + j]; if (!lv) continue; const x = ox + c * cw + 4, w = cw - 8, h = ch - 8, open = quickOpen(i), sel = G.quickSel === i;
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, 10 * u); ctx.clip(); const bg = SPR['bg_' + area];
      if (bg) { const k = Math.max(w / bg.width, h / bg.height); ctx.drawImage(bg, x + (w - bg.width * k) / 2, y + 4 + (h - bg.height * k) / 2, bg.width * k, bg.height * k); } else { ctx.fillStyle = (AREAS[area] && AREAS[area].hill) || '#776'; ctx.fillRect(x, y + 4, w, h); }
      ctx.fillStyle = open ? 'rgba(20,10,20,0.28)' : 'rgba(20,10,30,0.66)'; ctx.fillRect(x, y + 4, w, h); ctx.restore();
      ctx.lineWidth = sel ? 4 * u : 2.5 * u; ctx.strokeStyle = sel ? '#f5c542' : '#2a1a14'; ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, 10 * u); ctx.stroke();
      outlinedText(open ? String(j + 1) : '?', x + w / 2, y + 4 + h * 0.4, Math.min(26 * u, h * 0.36), '#fff8ec');
      const st = SAVE.stars[i] || 0; if (open) for (let s = 0; s < 3; s++) star(ctx, x + w / 2 + (s - 1) * Math.min(16 * u, w * 0.2), y + 4 + h * 0.78, Math.min(7 * u, h * 0.1), s < st ? '#f5c542' : '#d8c8b0', 1.5);
      G.buttons.push({ id: 'qcard' + j, x, y: y + 4, w, h, fn: () => { if (!open) { sfx('back'); return; } if (G.quickSel === i) quickPress('a'); else { G.quickSel = i; sfx('tick'); } } }); } });
  const lv = LEVELS.wend[G.quickSel - W0]; plaque(W / 2 - 260 * u, H - 66 * u, 520 * u, 58 * u);
  if (lv) { text(quickLabel(G.quickSel) + ': ' + lv.name.toUpperCase() + (SAVE.best[G.quickSel] ? '   BEST ' + SAVE.best[G.quickSel].toLocaleString('en-GB') : ''), W / 2, H - 50 * u, 15 * u, INK, 'center', '800', 490 * u);
    text(lv.goal ? '3RD STAR: ' + GOALS[lv.goal.k](lv.goal) : '', W / 2, H - 32 * u, 12 * u, '#7a3b3b', 'center', '800', 490 * u); }
  text(IS_TOUCH ? 'TAP A CARD, TAP AGAIN TO PLAY' : PAD.used ? 'A: PLAY  B: BACK TO THE RIVER WEND' : 'SPACE: PLAY  ESC: BACK TO THE RIVER WEND', W / 2, H - 16 * u, 10 * u, '#5a3150', 'center', '800', 490 * u);
  arcadeButton('quickback', 12, 12, Math.round(50 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => quickPress('b'));
}
// on the river map: the way in to the Trick Bridges (under the Beyond the Wend sign)
function drawQuickSign(u) { const bs = Math.round(56 * u), x = W - bs - 12, y = 58 * u + 6 + bs + 22 * u; // v4.9: under the Beyond the Wend sign, which now always shows
  arcadeButton('toquick', x, y, bs, 'orange', (k) => star(ctx, 0, 0, k * 1.1, '#fff8ec', 0), () => { sfx('chime'); toQuick(); });
  outlinedText('TRICK BRIDGES' + (PAD.used ? ' (RT)' : IS_TOUCH ? '' : ' (T)'), x - 8 * u, y + bs / 2, 13 * u, '#fff8ec', 'right'); }

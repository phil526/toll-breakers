// BEYOND THE WEND: the second map page (Philip 6 Dec, v4). Its bridges are game index 100 + i (levels.js LEVELS.wend).
// 0-15 four areas of three bridges and a boss; 16-17 secret bridges (3-star the bridge named in WEND_SECRET); 18-19 bonus forts up the side paths.
const W0 = 100;
const WEND_PTS = { // spots on the painted map (fractions of the picture)
  0: [0.0453, 0.517], 1: [0.0855, 0.513], 2: [0.1279, 0.509], 3: [0.1681, 0.522], 16: [0.2135, 0.526],
  4: [0.2632, 0.519], 5: [0.3121, 0.516], 18: [0.296, 0.165], 6: [0.3618, 0.526], 7: [0.4094, 0.516], 17: [0.4583, 0.513],
  8: [0.5015, 0.532], 9: [0.546, 0.519], 10: [0.5936, 0.513], 11: [0.6396, 0.529],
  12: [0.6835, 0.548], 19: [0.731, 0.15], 13: [0.7325, 0.545], 14: [0.7822, 0.539], 15: [0.8275, 0.529],
};
const WEND_ROUTE = [0, 1, 2, 3, 16, 4, 5, 18, 6, 7, 17, 8, 9, 10, 11, 12, 19, 13, 14, 15]; // walking order along the road (side paths included)
const WEND_SECRET = { 16: 1, 17: 5 }; // secret bridge -> the bridge to 3-star
const WEND_BONUS = { 18: 2, 19: 13 }; // bonus fort -> the bridge to beat first
const WEND_AREAS = [['FROSTFEN FALLS', 1], ['BRAMBLE BOG', 5], ['COGWHEEL MILL', 9], ['CLOUDSPAN HEIGHTS', 13]];
// map 3, the Toll King's Realm (v4.6): its bridges are LEVELS.wend[100..107], game index 200..207, on a second painted page
const REALM_PTS = { 100: [0.102, 0.812], 101: [0.23, 0.721], 102: [0.355, 0.643], 103: [0.493, 0.597], 104: [0.577, 0.509], 105: [0.705, 0.465], 106: [0.784, 0.381], 107: [0.899, 0.335] }; // the 8 stone stops on the painted map3 picture
const REALM_ROUTE = [100, 101, 102, 103, 104, 105, 106, 107];
const REALM_AREAS = [['THE FORTRESS', 101], ['THE CASTLE', 105]];
const PAGES = [{ pts: WEND_PTS, route: WEND_ROUTE, areas: WEND_AREAS, title: 'BEYOND THE WEND', img: 'map2', wood: '#4f5f7a' }, { pts: REALM_PTS, route: REALM_ROUTE, areas: REALM_AREAS, title: 'THE TOLL KING\'S REALM', img: 'map3', wood: '#5a3a5a' }];
const wendPage = () => PAGES[G.wendSel != null && G.wendSel - W0 >= 100 && G.wendSel - W0 < 200 ? 1 : 0];
const realmReached = () => params.has('all') || (SAVE.stars[W0 + 15] || 0) > 0; // past Grumbold's Kite
const wendLv = (i) => LEVELS.wend[i - W0];
const isWend = (i) => i >= W0;
function wendOpen(i) { const k = i - W0; if (k >= 200) return quickOpen(i); if (k >= 100) { if (!LEVELS.wend[k]) return false; if (params.has('all')) return true; return k === 100 ? realmReached() : (SAVE.stars[i - 1] || 0) > 0; } if (params.has('all')) return !!LEVELS.wend[k];
  if (!LEVELS.wend[k]) return false;
  if (WEND_SECRET[k] != null) return (SAVE.stars[W0 + WEND_SECRET[k]] || 0) >= 3;
  if (WEND_BONUS[k] != null) return (SAVE.stars[W0 + WEND_BONUS[k]] || 0) > 0;
  return k === 0 ? wendReached() : (SAVE.stars[W0 + k - 1] || 0) > 0; }
const wendReached = () => params.has('all') || (SAVE.stars[LEVELS.length - 1] || 0) > 0; // past the Ferryman's Toll
function wendLabel(i) { const k = i - W0; if (k >= 200) return quickLabel(i); if (k >= 100) return 'BRIDGE ' + (9 + Math.floor((k - 100) / 4)) + '-' + ((k - 100) % 4 + 1); const lv = LEVELS.wend[k]; if (WEND_SECRET[k] != null) return 'SECRET BRIDGE'; if (WEND_BONUS[k] != null) return 'BONUS FORT'; return 'BRIDGE ' + (5 + Math.floor(k / 4)) + '-' + (k % 4 + 1); }
function wendNext(i) { const k = i - W0; if (k >= 200) return quickNext(i); if (k >= 100) return k < 107 && wendOpen(i + 1) ? i + 1 : null; if (k >= 15 || WEND_SECRET[k] != null || WEND_BONUS[k] != null) return null; return wendOpen(i + 1) ? i + 1 : null; }
function toWend(sel) { G.scene = 'wend'; G.wendSel = sel != null ? sel : (G.wendSel != null ? G.wendSel : W0); G.S = null; G.result = null; G.wendWalk = null; G.menu = null; musicPlay('map'); }
function wendStars() { let n = 0; Object.keys(wendPage().pts).forEach((k) => { n += SAVE.stars[W0 + +k] || 0; }); return n; }
function wendPress(btn) {
  if (mgTourPress(btn)) return; if (G.wendWalk) return; const PG = wendPage(), RT = PG.route; const j = RT.indexOf(G.wendSel - W0);
  const step = (d) => { if (PG === PAGES[0] && d > 0 && j === RT.length - 1 && realmReached()) { sfx('chime'); toWend(W0 + 100); return; } if (PG === PAGES[1] && d < 0 && j === 0) { sfx('tick'); toWend(W0 + 15); return; } for (let q = j + d; q >= 0 && q < RT.length; q += d) { const i = W0 + RT[q]; if (wendOpen(i)) { G.wendWalk = { from: G.wendSel, to: i, t: 0 }; G.wendSel = i; sfx('tick'); return; } if (!WEND_SECRET[RT[q]] && !WEND_BONUS[RT[q]]) { mgLocked(i); return; } } if (PG === PAGES[0] && d > 0 && j === RT.length - 1) mgLocked(W0 + 100); };
  if (btn === 'left' || btn === 'up') step(-1); else if (btn === 'right' || btn === 'down') step(1);
  else if (btn === 'a') { if (wendOpen(G.wendSel)) { sfx('chime'); startLevel(G.wendSel); } else sfx('back'); }
  else if (btn === 'b') { sfx('back'); if (PG === PAGES[1]) { toWend(W0 + 15); return; } G.scene = 'map'; G.mapSel = LEVELS.length - 1; G.walk = null; }
}
function wendPt(k) { const R = G.wendRect, p = wendPage().pts[k]; return [R.x + p[0] * R.w, R.y + p[1] * R.h]; }
function drawWend() {
  const PG = wendPage(); const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); const im = SPR[PG.img];
  if (im) { const kc = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * kc) / 2, (H - im.height * kc) / 2, im.width * kc, im.height * kc); ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.fillRect(0, 0, W, H);
    const k = Math.min(W / im.width, H / im.height); const w = im.width * k, h = im.height * k; G.wendRect = { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
  else { G.wendRect = { x: 0, y: 0, w: W, h: H }; ctx.fillStyle = '#dfe8f2'; ctx.fillRect(0, 0, W, H); }
  if (G.wendWalk) { G.wendWalk.t += 1 / 60 / 0.55; if (G.wendWalk.t >= 1) G.wendWalk = null; }
  const at = G.wendWalk ? (() => { const a = wendPt(G.wendWalk.from - W0), b = wendPt(G.wendWalk.to - W0), e = ease(Math.min(1, G.wendWalk.t)); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; })() : wendPt(G.wendSel - W0);
  const P = muWendPage(PG, u); P.lead = [at[0], at[1] - 34 * u]; mgCamBegin(P); if (im) ctx.drawImage(im, G.wendRect.x, G.wendRect.y, G.wendRect.w, G.wendRect.h);
  muSky(P); muLight(P); muRoads(P); muLanterns(P); muStuff(P); muSigns(P); mgGates(P); mgExitSign(P); muStopsUnder(P); // v4.7 map life (mapui.js), v4.9 gates + exit sign (mapguide.js)
  Object.keys(PG.pts).forEach((ks) => { const k = +ks, i = W0 + k, p = wendPt(k), lv = LEVELS.wend[k]; const open = wendOpen(i), sel = i === G.wendSel, sec = WEND_SECRET[k] != null, bon = WEND_BONUS[k] != null;
    if (sec && !open) return; // secret bridges only show once found
    const r = (sel ? 26 : 20) * u;
    if (sel) { ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 0.5, r * 1.5, r * 0.6, 0, 0, 7); ctx.fillStyle = 'rgba(245,197,66,0.45)'; ctx.fill(); }
    const done = (SAVE.stars[i] || 0) > 0;
    if (done && SPR.sign_broken_l && SPR.sign_broken_r) { const a = SPR.sign_broken_l, b = SPR.sign_broken_r, w = r * 1.3; ctx.save(); ctx.translate(p[0] - w * 0.45, p[1]); ctx.rotate(-0.35); ctx.drawImage(a, -w / 2, -w * a.height / a.width / 2, w, w * a.height / a.width); ctx.restore(); ctx.save(); ctx.translate(p[0] + w * 0.5, p[1] + 3 * u); ctx.rotate(0.3); ctx.drawImage(b, -w / 2, -w * b.height / b.width / 2, w, w * b.height / b.width); ctx.restore(); }
    else if (SPR.sign) { const s = SPR.sign, w = r * 2.3, h = w * s.height / s.width; if (!open) { ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(1)'; } ctx.drawImage(s, p[0] - w / 2, p[1] - h * 0.6, w, h); ctx.filter = 'none'; ctx.globalAlpha = 1;
      if (lv && lv.boss && open && SPR.crown) { const c = SPR.crown, cw = r * 1.3; ctx.drawImage(c, p[0] - cw / 2, p[1] - h * 0.6 - cw * 0.5, cw, cw * c.height / c.width); } }
    if (bon && SPR.chest) { const c = SPR.chest, cw = r * 1.2; ctx.drawImage(c, p[0] + r * 0.7, p[1] - r * 0.2, cw, cw * c.height / c.width); }
    if (!open && !SPR.map_lock) outlinedText('?', p[0], p[1], 18 * u, '#fff8ec');
    const st = SAVE.stars[i] || 0; if (lv) for (let s2 = 0; s2 < 3; s2++) star(ctx, p[0] + (s2 - 1) * 14 * u, p[1] + r + 10 * u, 6 * u, s2 < st ? '#f5c542' : '#d8c8b0', 1.5);
    G.buttons.push({ id: 'wnode' + k, x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, fn: () => { if (G.wendWalk) return; if (!open) { mgLocked(i); return; } if (G.wendSel === i) wendPress('a'); else { G.wendWalk = { from: G.wendSel, to: i, t: 0 }; G.wendSel = i; sfx('tick'); } } });
  });
  // the team: the lead hero hops along to the chosen spot, two friends behind
  muStopsOver(P);
  const wdir = G.wendWalk && G.wendWalk.to < G.wendWalk.from ? -1 : 1;
  ['burrow', 'bristle', 'shellby'].forEach((ty, j) => muHero(ty, at[0] - (j - 1) * 24 * u * wdir, at[1] - 34 * u - (j === 1 ? 6 * u : 0), (j === 1 ? 15 : 13) * u, !!G.wendWalk, j === 1, j, wdir < 0, false));
  muArrive(P, !!G.wendWalk); muPops(u); muNextFlag(P, u, G.t); mgCamEnd();
  // top bar and the plaque for the chosen bridge
  plaque(W / 2 - 250 * u, 16, 500 * u, 52 * u, { wood: PG.wood }); text(PG.title, W / 2, 16 + 27 * u, 24 * u);
  outlinedText(wendStars() + ' / ' + Object.keys(PG.pts).length * 3, W - 64 * u, 40 * u, 17 * u, '#fff8ec', 'right'); star(ctx, W - 40 * u, 39 * u, 12 * u, '#f5c542', 2);
  const lv = wendLv(G.wendSel); plaque(W / 2 - 260 * u, H - 82 * u, 520 * u, 66 * u);
  if (lv) { text(wendLabel(G.wendSel) + ': ' + lv.name.toUpperCase() + (SAVE.best[G.wendSel] ? '   BEST ' + SAVE.best[G.wendSel].toLocaleString('en-GB') : ''), W / 2, H - 62 * u, 16 * u, INK, 'center', '800', 490 * u);
    text(lv.goal ? '3RD STAR: ' + GOALS[lv.goal.k](lv.goal) : '', W / 2, H - 42 * u, 12 * u, '#7a3b3b', 'center', '800', 490 * u); }
  else text('THIS PART OF THE MAP IS STILL BEING PAINTED. COMING SOON', W / 2, H - 52 * u, 13 * u, INK, 'center', '800', 490 * u);
  text(IS_TOUCH ? 'TAP A BRIDGE, TAP AGAIN TO PLAY' : PAD.used ? (PG === PAGES[1] ? 'A: PLAY  B: BACK TO BEYOND THE WEND' : 'A: PLAY  B: BACK TO THE RIVER WEND') : (PG === PAGES[1] ? 'SPACE: PLAY  ESC: BACK TO BEYOND THE WEND' : 'SPACE: PLAY  ESC: BACK TO THE RIVER WEND'), W / 2, H - 25 * u, 11 * u, '#5a3150', 'center', '800', 490 * u);
  arcadeButton('wendback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => wendPress('b'));
  if (PG === PAGES[0]) { const bs = Math.round(56 * u), x = W - bs - 12, y = 58 * u + 6; // the road on to map 3 (v4.9: shown locked until Grumbold is beaten)
    mgExitButton('torealm', x, y, bs, u, { name: 'THE TOLL KING\'S REALM', open: realmReached(), lockI: W0 + 100, go: () => toWend(W0 + 100) }); }
  mgProgress(P, u, PG === PAGES[1] ? 3 : 2); mgAreaBanner(P, u); mgToast(u); mgTourCheck(P); mgTourDraw(P, u);
}
// on the river map: the way on to Beyond the Wend, past the last bridge
function drawWendSign(u) { // v4.9: always shown; locked, it says what opens it (mapguide.js)
  const bs = Math.round(56 * u), x = W - bs - 12, y = 58 * u + 6; mgExitButton('towend', x, y, bs, u, { name: 'BEYOND THE WEND', open: wendReached(), lockI: W0, go: () => toWend() });
}

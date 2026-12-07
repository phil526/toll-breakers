// v4.9 map clarity, ideas 6-10 (Philip 7 Dec: "Add the rest of the map recommendations apart from 4"):
// 6 area banners + gates between areas, 7 an exit sign to the next map that says what opens it, 8 tap a locked stop to see why,
// 9 a progress strip under the title, 10 a first-visit tour, a camera that pans to a newly opened stop and zooms in on phones.
const MG = { cam: {}, T: null, b0: 0, drag: null, banner: null, area: {}, page: null, toast: null, tour: null, exit: null };
const mgPhone = () => Math.min(W, H) < 520;
const mgZoom = () => (mgPhone() ? 1.55 : 1);
const mgWLabel = (i) => wendLabel(i) + (wendLv(i) ? ': ' + wendLv(i).name.toUpperCase() : '');
const mgRLabel = (i) => bridgeLabel(i) + ': ' + LEVELS[i].name.toUpperCase();

// ---------- 10: the camera (phones zoom in and follow the party; it pans to a road as it inks in) ----------
function mgFocus(P) {
  if (MG.tour && MG.tour.key === P.key) { const s = MG.tour.steps[MG.tour.i]; if (s && s.at) return s.at; }
  if (MU.ink) { const s = P.segs.find((q) => q.id === MU.ink.id); if (s) { const [x, y] = segPt(s, clamp(MU.ink.t / 1.4, 0, 1), s.len * 0.05); return [x, y]; } }
  return P.lead || (P.nodes[0] && P.nodes[0].p) || [W / 2, H / 2];
}
function mgCamBegin(P) {
  MG.T = null; const R = P.R, z = mgZoom(); if (!R || z === 1) { MG.cam[P.key] = null; return false; }
  const f = mgFocus(P); let C = MG.cam[P.key]; if (!C) C = MG.cam[P.key] = { x: f[0], y: f[1], px: 0, py: 0 };
  if (G.walk || G.wendWalk || MU.ink || MG.tour) { C.px *= 0.9; C.py *= 0.9; } // the party is on the move: let go of any drag
  const k = 1 - Math.pow(0.004, MU.dt); C.x += (f[0] + C.px - C.x) * k; C.y += (f[1] + C.py - C.y) * k;
  const fit = (c, lo, len, half) => (len > half * 2 ? clamp(c, lo + half, lo + len - half) : lo + len / 2);
  C.x = fit(C.x, R.x, R.w, W / 2 / z); C.y = fit(C.y, R.y, R.h, H / 2 / z);
  MG.T = { z, x: C.x, y: C.y }; MG.b0 = G.buttons.length; mgApply(); return true;
}
function mgApply() { const T = MG.T; if (!T) return; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(T.z, T.z); ctx.translate(-T.x, -T.y); }
function mgPt(p) { const T = MG.T; return T ? [(p[0] - T.x) * T.z + W / 2, (p[1] - T.y) * T.z + H / 2] : p; }
function mgCamEnd() { // back to screen space; the stop buttons pushed while zoomed are moved to where they are drawn
  const T = MG.T; if (!T) return; ctx.restore();
  for (let i = MG.b0; i < G.buttons.length; i++) { const b = G.buttons[i]; if (b.mg) continue; const [x, y] = mgPt([b.x, b.y]); b.x = x; b.y = y; b.w *= T.z; b.h *= T.z; b.mg = 1; }
}
function mgWith(fn) { if (!MG.T) { fn(); return; } MG.b0 = G.buttons.length; mgApply(); fn(); mgCamEnd(); }
// drag the zoomed map with a finger (taps on stops still go to the stops)
function mgDragStart(x, y, id) { if (!MG.T || MG.tour) return false; const C = MG.cam[G.scene === 'map' ? 'river' : wendPage() === PAGES[1] ? 'realm' : 'wend']; if (!C) return false; MG.drag = { x, y, id, C, px: C.px, py: C.py }; return true; }
function mgDragMove(e) { const D = MG.drag; if (!D || e.pointerId !== D.id) return false; const z = MG.T ? MG.T.z : 1; D.C.px = D.px - (e.clientX - D.x) / z; D.C.py = D.py - (e.clientY - D.y) / z; D.C.px = clamp(D.C.px, -W, W); D.C.py = clamp(D.C.py, -H, H); return true; }
function mgDragEnd(e) { if (MG.drag && (!e || e.pointerId === MG.drag.id)) { MG.drag = null; return true; } return false; }

// ---------- 8: tap a locked stop to see why it is locked ----------
function mgLockReason(i) {
  if (i >= 0 && i < LEVELS.length) { const g = gateFor(i); if (g && (SAVE.stars[i - 1] || 0) > 0) return ['THE STAR GATE IS LOCKED', 'YOU NEED ' + g + ' STARS (YOU HAVE ' + totalStars() + '). WIN MORE STARS ON THE BRIDGES']; return ['BRIDGE LOCKED', 'BEAT ' + mgRLabel(i - 1) + ' FIRST']; }
  const k = i - W0;
  if (k >= 100 && k < 200) return k === 100 ? ['THE TOLL KING\'S REALM IS LOCKED', 'BEAT ' + mgWLabel(W0 + 15) + ' FIRST'] : ['BRIDGE LOCKED', 'BEAT ' + mgWLabel(i - 1) + ' FIRST'];
  if (WEND_SECRET[k] != null) return ['SECRET BRIDGE', 'GET 3 STARS ON ' + mgWLabel(W0 + WEND_SECRET[k]) + ' TO FIND IT'];
  if (WEND_BONUS[k] != null) return ['BONUS FORT LOCKED', 'BEAT ' + mgWLabel(W0 + WEND_BONUS[k]) + ' TO OPEN IT'];
  if (k === 0) return ['BEYOND THE WEND IS LOCKED', 'BEAT ' + mgRLabel(LEVELS.length - 1) + ' FIRST'];
  return ['BRIDGE LOCKED', 'BEAT ' + mgWLabel(i - 1) + ' FIRST'];
}
function mgLocked(i) { sfx('back'); const [a, b] = mgLockReason(i); MG.toast = { a, b, t: G.t }; }
function mgToast(u) {
  const T = MG.toast; if (!T) return; const age = G.t - T.t; if (age > 2.8) { MG.toast = null; return; } const al = Math.min(1, age / 0.12, (2.8 - age) / 0.3);
  ctx.save(); ctx.globalAlpha = al; const w = Math.min(W - 20, 470 * u), x = W / 2 - w / 2, y = Math.max(H * 0.22, 162 * u) - (1 - Math.min(1, age / 0.15)) * 10 * u; // below the area banner
  plaque(x, y, w, 60 * u, { inner: '#fff1d6' }); if (SPR.map_lock) { const im = SPR.map_lock, h = 34 * u; ctx.drawImage(im, x + 12 * u, y + 13 * u, h * im.width / im.height, h); }
  text(T.a, W / 2 + 14 * u, y + 21 * u, 16 * u, INK, 'center', '800', w - 70 * u); text(T.b, W / 2 + 14 * u, y + 42 * u, 11 * u, '#7a3b3b', 'center', '800', w - 70 * u); ctx.restore();
}

// ---------- 6: a banner as you walk into a new area, and a gate on the road between areas ----------
function mgAreaBanner(P, u) {
  if (MG.page !== P.key) { MG.page = P.key; MG.area[P.key] = undefined; }
  const sel = P.nodes.find((n) => n.sel); const walking = !!(G.walk || G.wendWalk); if (!sel || walking || MG.tour) return;
  if (MG.area[P.key] !== sel.area) { MG.area[P.key] = sel.area; const A = AREAS[sel.area]; if (A) { const ns = P.nodes.filter((n) => n.area === sel.area && !n.side); MG.banner = { name: A.name, got: ns.reduce((m, n) => m + n.stars, 0), of: ns.length * 3, t: G.t, n: P.signs.findIndex((g) => g.area === sel.area) + 1 }; } }
  const B = MG.banner; if (!B) return; const age = G.t - B.t; if (age > 2.6) { MG.banner = null; return; }
  const drop = age < 0.35 ? easeOutBack(age / 0.35) : 1; const al = Math.min(1, (2.6 - age) / 0.4); const w = Math.min(W - 30, 400 * u), h = 50 * u, x = W / 2, y = 96 * u + 54 * u * drop - 54 * u;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
  [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(s * w * 0.42, 8 * u); ctx.lineTo(s * (w / 2 + 22 * u), 8 * u); ctx.lineTo(s * (w / 2 + 10 * u), 8 * u + h / 2); ctx.lineTo(s * (w / 2 + 22 * u), 8 * u + h); ctx.lineTo(s * w * 0.42, 8 * u + h); ctx.closePath(); ctx.fillStyle = '#8f2a22'; ctx.fill(); ctx.stroke(); });
  ctx.beginPath(); ctx.roundRect(-w / 2, 0, w, h, 6 * u); ctx.fillStyle = '#c0392b'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-w / 2 + 5 * u, 5 * u, w - 10 * u, h - 10 * u, 4 * u); ctx.stroke();
  text('AREA ' + B.n + (B.of ? '   ★ ' + B.got + '/' + B.of : ''), 0, 15 * u, 10 * u, '#fff3b0', 'center', '800'); outlinedText(B.name, 0, 33 * u, 19 * u, '#fff8ec'); ctx.restore();
}
function easeOutBack(k) { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
function mgGates(P) { // map space: a little wooden gate on the road into each new area (the river already has its star gates)
  const u = P.u, t = G.t; P.signs.forEach((g) => { if (!g.from) return; const i = +g.at.id.slice(1); if (P.key === 'river' && GATES[i]) return;
    const s = P.segs.find((q) => q.b === g.at); if (!s) return; const [x, y] = segPt(s, 0.62, s.len * 0.05); const open = g.at.open; const h = 30 * u, w = 30 * u;
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    const post = (px) => { ctx.fillStyle = '#7a4c2a'; ctx.fillRect(px - 3 * u, -h, 6 * u, h + 3 * u); ctx.strokeRect(px - 3 * u, -h, 6 * u, h + 3 * u); }; post(-w / 2); post(w / 2);
    ctx.fillStyle = '#9a6234'; ctx.fillRect(-w / 2 - 6 * u, -h - 6 * u, w + 12 * u, 7 * u); ctx.strokeRect(-w / 2 - 6 * u, -h - 6 * u, w + 12 * u, 7 * u);
    if (open) { [-1, 1].forEach((sd) => { ctx.save(); ctx.translate(sd * w / 2, 0); ctx.transform(1, -0.25 * sd, 0, 1, 0, 0); ctx.fillStyle = '#b5824a'; ctx.fillRect(sd > 0 ? 0 : -9 * u, -h * 0.75, 9 * u, h * 0.72); ctx.strokeRect(sd > 0 ? 0 : -9 * u, -h * 0.75, 9 * u, h * 0.72); ctx.restore(); }); }
    else { ctx.fillStyle = '#b5824a'; ctx.fillRect(-w / 2 + 3 * u, -h * 0.78, w - 6 * u, h * 0.76); ctx.strokeRect(-w / 2 + 3 * u, -h * 0.78, w - 6 * u, h * 0.76); ctx.beginPath(); ctx.moveTo(-w / 2 + 3 * u, -h * 0.78); ctx.lineTo(w / 2 - 3 * u, -2 * u); ctx.moveTo(w / 2 - 3 * u, -h * 0.78); ctx.lineTo(-w / 2 + 3 * u, -2 * u); ctx.stroke();
      if (!muSpr('map_lock', 0, -h * 0.4, 16 * u, { rot: Math.sin(t * 2) * 0.1 })) outlinedText('?', 0, -h * 0.4, 12 * u, '#fff8ec'); }
    ctx.restore(); });
}

// ---------- 7: an exit sign at the end of the road, saying what opens the next map ----------
function mgExitInfo(P) {
  if (P.key === 'river') return { name: 'BEYOND THE WEND', open: wendReached(), lockI: W0, go: () => toWend() };
  if (P.key === 'wend') return { name: 'THE TOLL KING\'S REALM', open: realmReached(), lockI: W0 + 100, go: () => toWend(W0 + 100) };
  return null;
}
function mgExitSign(P) { // map space, just past the last stop
  const E = mgExitInfo(P); const main = P.nodes.filter((n) => !n.side); const last = main[main.length - 1]; MG.exit = null; if (!E || !last) return;
  const u = P.u, t = G.t; const x = last.p[0] + 46 * u, y = last.p[1] + 4 * u; const w = 74 * u, h = 22 * u, sw = Math.sin(t * 1.6) * 0.04;
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-3 * u, -40 * u, 6 * u, 40 * u); ctx.strokeRect(-3 * u, -40 * u, 6 * u, 40 * u); ctx.rotate(sw);
  ctx.beginPath(); ctx.moveTo(-w / 2, -46 * u); ctx.lineTo(w / 2 - 8 * u, -46 * u); ctx.lineTo(w / 2 + 4 * u, -46 * u + h / 2); ctx.lineTo(w / 2 - 8 * u, -46 * u + h); ctx.lineTo(-w / 2, -46 * u + h); ctx.closePath();
  ctx.fillStyle = E.open ? '#d9a650' : '#9a929e'; ctx.fill(); ctx.stroke(); text(E.open ? 'ONWARDS' : 'LOCKED', -4 * u, -46 * u + h / 2, 10 * u, E.open ? '#3a1f1a' : '#f0ecf2', 'center', '800', w - 16 * u);
  if (!E.open) muSpr('map_lock', w / 2 - 2 * u, -50 * u, 15 * u, { rot: Math.sin(t * 2) * 0.1 }); else if ((t * 0.8) % 2 < 1) muGlow(0, -46 * u + h / 2, 34 * u, 'rgba(255,220,130,A)', 0.35);
  ctx.restore(); MG.exit = { p: [x, y - 30 * u] };
  G.buttons.push({ id: 'mgexit', x: x - w / 2, y: y - 50 * u, w: w + 8 * u, h: 52 * u, fn: () => { if (MG.tour) return; if (E.open) { sfx('chime'); E.go(); } else mgLocked(E.lockI); } });
}
// the corner button to the next map is always there; locked, it is grey with a padlock and says what opens it
function mgExitButton(id, x, y, bs, u, E) {
  arcadeButton(id, x, y, bs, E.open ? 'green' : 'dark', (k) => { if (E.open) { ctx.beginPath(); ctx.moveTo(-k * 0.6, -k); ctx.lineTo(k * 0.7, 0); ctx.lineTo(-k * 0.6, k); ctx.stroke(); } else { ctx.lineWidth = k * 0.35; ctx.beginPath(); ctx.arc(0, -k * 0.35, k * 0.5, Math.PI, 0); ctx.stroke(); ctx.fillRect(-k * 0.8, -k * 0.35, k * 1.6, k * 1.25); } }, () => { if (E.open) { sfx('chime'); E.go(); } else mgLocked(E.lockI); });
  outlinedText(E.name, x - 8 * u, y + bs / 2 - (E.open ? 0 : 7 * u), 13 * u, E.open ? '#fff8ec' : '#d8d0dc', 'right');
  if (!E.open) outlinedText(mgLockReason(E.lockI)[1].replace(/ FIRST$/, ' TO OPEN'), x - 8 * u, y + bs / 2 + 9 * u, 9 * u, '#f5c542', 'right');
}

// ---------- 9: a progress strip under the title: one pip per stop, grouped by area ----------
function mgProgress(P, u, mapNo) {
  const main = P.nodes.filter((n) => !n.side); if (!main.length) return; const r = 4.6 * u, sp = 12.5 * u, gap = 9 * u;
  let w = 0; main.forEach((n, i) => { w += sp; if (i && n.area !== main[i - 1].area) w += gap; }); const lw = 58 * u; const tw = w + lw + 26 * u; const x0 = W / 2 - tw / 2, y = 16 + 52 * u + 13 * u;
  ctx.save(); ctx.fillStyle = 'rgba(40,16,40,0.62)'; ctx.beginPath(); ctx.roundRect(x0, y - 10 * u, tw, 20 * u, 10 * u); ctx.fill(); ctx.restore();
  text('MAP ' + mapNo + '/3', x0 + 10 * u + lw / 2, y + 0.5 * u, 10 * u, '#fff3b0', 'center', '800', lw); let x = x0 + lw + 16 * u;
  main.forEach((n, i) => { if (i && n.area !== main[i - 1].area) { ctx.fillStyle = 'rgba(255,243,176,0.35)'; ctx.fillRect(x + gap / 2 - 1, y - 6 * u, 2, 12 * u); x += gap; }
    const cx = x + sp / 2, boss = !!muBossOf(n.lv); const col = n.done ? '#f5c542' : n === P.next ? '#fff8ec' : n.open ? '#e8d9bf' : '#6e6878';
    ctx.beginPath(); if (boss) { ctx.moveTo(cx, y - r * 1.3); ctx.lineTo(cx + r * 1.3, y); ctx.lineTo(cx, y + r * 1.3); ctx.lineTo(cx - r * 1.3, y); ctx.closePath(); } else ctx.arc(cx, y, r, 0, 7);
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    if (n === P.next) { const k = (G.t * 1.2) % 1; ctx.strokeStyle = 'rgba(255,230,150,' + (1 - k) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, y, r + k * 7 * u, 0, 7); ctx.stroke(); }
    if (n.sel) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(cx - 4 * u, y + 9 * u); ctx.lineTo(cx + 4 * u, y + 9 * u); ctx.lineTo(cx, y + 5 * u); ctx.fill(); }
    x += sp; });
  // the "?" button replays the tour
  const hx = x0 + tw + 14 * u, hr = 10 * u; ctx.beginPath(); ctx.arc(hx, y, hr, 0, 7); ctx.fillStyle = '#f3e2c0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); text('?', hx, y + 0.5 * u, 13 * u, INK, 'center', '800');
  G.buttons.push({ id: 'mghelp', x: hx - hr * 1.4, y: y - hr * 1.4, w: hr * 2.8, h: hr * 2.8, fn: () => { sfx('tick'); mgTourStart(P, true); } });
}

// ---------- 10: a short tour the first time you see each map (the "?" plays it again) ----------
function mgTourSteps(P) {
  const main = P.nodes.filter((n) => !n.side); const first = main[0], last = main[main.length - 1]; const locked = main.find((n) => !n.open); const nx = P.next || main.find((n) => n.sel) || first;
  const at = (n) => n && [n.p[0], n.p[1] - 10 * P.u];
  if (P.key === 'river') return [
    { a: 'THE RIVER WEND', b: 'FOLLOW THE ROAD FROM BRIDGE TO BRIDGE. EACH STOP HAS ITS NUMBER', at: at(first) },
    { a: 'PLAY NEXT', b: 'THE RED FLAG AND THE GLOWING STOP SHOW WHERE TO GO NEXT', at: at(nx) },
    { a: 'LOCKED STOPS', b: 'GREY ROADS AND PADLOCKS OPEN AS YOU WIN. TAP ONE TO SEE WHAT OPENS IT', at: at(locked || last) },
    { a: 'THE ROAD GOES ON', b: 'BEAT THE LAST BRIDGE TO OPEN THE NEXT MAP: BEYOND THE WEND', at: MG.exit ? MG.exit.p : at(last) },
  ];
  return [
    { a: P.key === 'realm' ? 'THE TOLL KING\'S REALM' : 'BEYOND THE WEND', b: 'A NEW MAP! FOLLOW THE ROAD FROM STOP TO STOP', at: at(first) },
    { a: 'PLAY NEXT', b: 'THE RED FLAG SHOWS THE NEXT BRIDGE. GATES MARK EACH NEW AREA', at: at(nx) },
    P.key === 'realm' ? { a: 'THE LAST STAND', b: 'THE TOLL KING WAITS AT THE END OF THE ROAD', at: at(last) } : { a: 'SECRETS AND FORTS', b: 'SIDE PATHS OPEN BONUS FORTS. 3 STARS ON SOME BRIDGES FINDS A SECRET ONE', at: MG.exit ? MG.exit.p : at(last) },
  ];
}
function mgTourStart(P, again) { MG.tour = { key: P.key, i: 0, t: G.t, steps: mgTourSteps(P), again }; }
function mgTourCheck(P) { // first time on this page: start the tour (after the road has finished inking)
  if (MG.tour || G.shop || MU.ink || G.unlock || G.walk || G.wendWalk || params.has('notour')) return; SAVE.tour = SAVE.tour || {}; if (SAVE.tour[P.key]) return; mgTourStart(P, false);
}
function mgTourEnd() { const T = MG.tour; if (!T) return; SAVE.tour = SAVE.tour || {}; SAVE.tour[T.key] = 1; save(); MG.tour = null; }
function mgTourNext() { const T = MG.tour; if (!T) return; sfx('tick'); if (T.i >= T.steps.length - 1) mgTourEnd(); else { T.i++; T.t = G.t; } }
function mgTourPress(btn) { if (!MG.tour) return false; if (btn === 'b' || btn === 'start') { sfx('back'); mgTourEnd(); } else if (btn === 'a' || btn === 'right' || btn === 'down') mgTourNext(); else if ((btn === 'left' || btn === 'up') && MG.tour.i > 0) { MG.tour.i--; MG.tour.t = G.t; sfx('tick'); } return true; }
function mgTourDraw(P, u) { // screen space, drawn last; while it runs it owns every tap
  const T = MG.tour; if (!T || T.key !== P.key) return; const s = T.steps[T.i]; if (!s) { mgTourEnd(); return; }
  const tp = s.at ? mgPt(s.at) : [W / 2, H / 2]; const age = G.t - T.t; const rr = (46 + Math.sin(G.t * 3) * 4) * u * (MG.T ? MG.T.z : 1);
  ctx.save(); ctx.fillStyle = 'rgba(20,8,24,' + (0.62 * Math.min(1, age / 0.25 + (T.i ? 1 : 0))) + ')'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(tp[0] + rr, tp[1]); ctx.arc(tp[0], tp[1], rr, 0, Math.PI * 2, true); ctx.closePath(); ctx.fill('evenodd');
  ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3 * u; ctx.setLineDash([8 * u, 6 * u]); ctx.lineDashOffset = -G.t * 20; ctx.beginPath(); ctx.arc(tp[0], tp[1], rr, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  const below = tp[1] < H * 0.5; const cw = Math.min(W - 24, 440 * u), ch = 78 * u; const cx = W / 2 - cw / 2, cy = below ? clamp(tp[1] + rr + 26 * u, 90 * u, H - ch - 12) : clamp(tp[1] - rr - 26 * u - ch, 90 * u, H - ch - 12);
  const ax = clamp(tp[0], cx + 20 * u, cx + cw - 20 * u), b = Math.abs(Math.sin(G.t * 4)) * 5 * u; ctx.fillStyle = '#f5c542'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath();
  if (below) { ctx.moveTo(ax - 10 * u, cy - 4 * u - b); ctx.lineTo(ax + 10 * u, cy - 4 * u - b); ctx.lineTo(ax, cy - 20 * u - b); } else { ctx.moveTo(ax - 10 * u, cy + ch + 4 * u + b); ctx.lineTo(ax + 10 * u, cy + ch + 4 * u + b); ctx.lineTo(ax, cy + ch + 20 * u + b); } ctx.closePath(); ctx.fill(); ctx.stroke();
  plaque(cx, cy, cw, ch, { inner: '#fff1d6' }); text(s.a, W / 2, cy + 22 * u, 17 * u, INK, 'center', '800', cw - 30 * u); text(s.b, W / 2, cy + 43 * u, 11 * u, '#7a3b3b', 'center', '800', cw - 24 * u);
  text((T.i + 1) + '/' + T.steps.length + '   ' + (IS_TOUCH ? 'TAP TO GO ON' : PAD.used ? 'A: NEXT   B: SKIP' : 'SPACE: NEXT   ESC: SKIP'), W / 2, cy + 62 * u, 10 * u, '#5a3150', 'center', '800', cw - 24 * u);
  G.buttons = [{ id: 'mgtour', x: 0, y: 0, w: W, h: H, fn: () => mgTourNext() }]; const sw = 74 * u, sh = 30 * u, sx = W - sw - 14, sy = H - sh - 14;
  ctx.save(); ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8 * u); ctx.fillStyle = '#3a1f3d'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#f3e2c0'; ctx.stroke(); ctx.restore(); text('SKIP', sx + sw / 2, sy + sh / 2, 12 * u, '#fff3b0', 'center', '800');
  G.buttons.push({ id: 'mgskip', x: sx, y: sy, w: sw, h: sh, fn: () => { sfx('back'); mgTourEnd(); } });
}

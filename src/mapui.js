// v4.7 map life (Philip 6 Dec: "10 improvements to the map UI ... I want the bits in between levels to stand out a bit more"; "Add all 10.")
// One road model shared by the three map pages (river map, Beyond the Wend, the Toll King's Realm):
// 1 paw-print trail, 2 the road inks itself in after a win, 3 pick-ups on the road, 4 little scenes on the road,
// 5 swinging area signposts, 6 Bristle walks and naps, 7 glowing stops / beacon / padlocks, 8 time of day + lanterns,
// 9 cloud shadows, crows, boats and weather, 10 boss stops (shield face, torch road, roar).
// Every painted sticker is optional: a missing one falls back to a simple drawn shape or is skipped.
const MU = { crow: {}, pops: [], ink: null, arrive: {}, shake: 0, dt: 1 / 60, lt: null };
function muTick() { MU.dt = MU.lt == null ? 1 / 60 : clamp(G.t - MU.lt, 0, 0.05); MU.lt = G.t; } // real frame time, so slow screens ink at the same pace
const muHash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; };
function muSpr(name, x, y, h, o) { // a sticker centred on screen point (x, y); o.bottom stands it on the point
  const im = SPR[name]; if (!im) return false; o = o || {}; const w = h * im.width / im.height;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); if (o.a != null) ctx.globalAlpha = o.a;
  ctx.drawImage(im, -w / 2, o.bottom ? -h : -h / 2, w, h); ctx.restore(); ctx.globalAlpha = 1; return true;
}
const muBossOf = (lv) => { if (!lv || !lv.boss) return null; const f = (lv.foes || []).find((q) => SIM.isBoss({ kind: 'foe', t: q.t })); return f ? f.t : 'tollmaw'; };
// ---------- the page model ----------
function muRiverPage(pts, u) {
  const nodes = pts.map((p, i) => ({ id: 'r' + i, p, open: unlocked(i), done: (SAVE.stars[i] || 0) > 0, lv: LEVELS[i], area: LEVELS[i].area, stars: SAVE.stars[i] || 0, sel: i === G.mapSel, num: bridgeLabel(i).replace('BRIDGE ', '') }));
  const segs = []; for (let i = 1; i < nodes.length; i++) segs.push({ a: nodes[i - 1], b: nodes[i] });
  return muFinish({ key: 'river', look: 'morning', nodes, segs, u, R: G.mapRect, crowSeg: 4, lead: null, walkTo: (n) => { if (!G.walk && !G.unlock) { mapWalk(+n.id.slice(1)); sfx('hop'); } } });
}
function muWendPage(PG, u) {
  const keys = PG.route; const node = {}; const nodes = [];
  keys.forEach((k) => { const i = W0 + k, lv = LEVELS.wend[k]; if (!lv) return; const sec = WEND_SECRET[k] != null, bon = WEND_BONUS[k] != null; const open = wendOpen(i);
    if (sec && !open) return; node[k] = { id: 'w' + k, p: wendPt(k), open, done: (SAVE.stars[i] || 0) > 0, lv, area: lv.area, stars: SAVE.stars[i] || 0, sel: i === G.wendSel, side: sec || bon, num: sec || bon ? '★' : wendLabel(i).replace('BRIDGE ', '') }; nodes.push(node[k]); });
  const segs = []; let prev = null; keys.forEach((k) => { const n = node[k]; if (!n) return; if (n.side) { if (prev) segs.push({ a: prev, b: n, spur: true }); return; } if (prev) segs.push({ a: prev, b: n }); prev = n; });
  const realm = PG === PAGES[1]; return muFinish({ key: realm ? 'realm' : 'wend', look: realm ? 'dusk' : 'golden', nodes, segs, u, R: G.wendRect, crowSeg: realm ? 2 : 7, walkTo: (n) => { if (!G.wendWalk) { const to = W0 + +n.id.slice(1); G.wendWalk = { from: G.wendSel, to, t: 0 }; G.wendSel = to; sfx('hop'); } } });
}
function muFinish(P) {
  P.k = P.R ? P.R.w / 1318 : 1;
  P.segs.forEach((s, j) => { s.j = j; s.id = s.b.id; s.walked = s.b.open && s.a.open; s.len = Math.hypot(s.b.p[0] - s.a.p[0], s.b.p[1] - s.a.p[1]); s.boss = !!muBossOf(s.b.lv); });
  // area signposts sit on the road into the first stop of each area (the very first stop gets one on its left)
  P.signs = []; const main = P.nodes.filter((n) => !n.side); main.forEach((n, i) => { if (i === 0 || n.area !== main[i - 1].area) P.signs.push({ area: n.area, at: n, from: i ? main[i - 1] : null }); });
  P.signSegs = {}; P.signs.forEach((s) => { if (s.from) P.signSegs[s.at.id] = 1; });
  P.next = main.find((n) => n.open && !n.done) || null;
  return P;
}
function muInitSeen() { // first run of v4.7: every road already walked counts as inked, so nothing replays
  if (SAVE.roadSeen) return; SAVE.roadSeen = {}; LEVELS.forEach((_, i) => { if (unlocked(i)) SAVE.roadSeen['r' + i] = 1; });
  (LEVELS.wend || []).forEach((lv, k) => { if (lv && wendOpen(W0 + k)) SAVE.roadSeen['w' + k] = 1; }); save();
}
const segPt = (s, f, bow) => { const a = s.a.p, b = s.b.p; const dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; const off = Math.sin(f * Math.PI) * (bow || 0); return [a[0] + dx * f - dy / L * off, a[1] + dy * f + dx / L * off, Math.atan2(dy, dx)]; };
// ---------- 8 + 9: light, weather, boats (under the road) ----------
function muSky(P) {
  const R = P.R; if (!R) return; const t = G.t; const M = (x, y) => [R.x + x * R.w, R.y + y * R.h];
  if (P.key !== 'river') for (let i = 0; i < 3; i++) { const x = ((t * 0.008 + i * 0.37) % 1.5) - 0.25; const [sx, sy] = M(x, 0.25 + i * 0.25); ctx.save(); ctx.globalCompositeOperation = 'multiply'; muSpr('map_cloud', sx, sy, 170 * P.k, { a: 0.3 }); ctx.restore(); }
  if (P.key === 'wend') { // snow over Frostfen, mist over the bog, cloud wisps round Cloudspan, a boat on the sea
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 40; i++) { const k = (t * 0.06 + i * 0.137) % 1; const [x, y] = M(0.02 + ((i * 0.071) % 0.19) + Math.sin(k * 7 + i) * 0.01, 0.06 + k * 0.86); ctx.beginPath(); ctx.arc(x, y, (1.2 + (i % 3) * 0.6) * P.k * 1.6, 0, 7); ctx.fill(); }
    [[0.27, 0.72], [0.34, 0.8], [0.3, 0.88]].forEach(([x, y], i) => { const [sx, sy] = M(x + Math.sin(t * 0.15 + i) * 0.02, y); muSpr('fx_mist', sx, sy, 60 * P.k, { a: 0.3 + Math.sin(t * 0.3 + i) * 0.08 }); });
    [[0.66, 0.62], [0.76, 0.7], [0.71, 0.56]].forEach(([x, y], i) => { const [sx, sy] = M(x + Math.sin(t * 0.1 + i * 2) * 0.03, y); muSpr('map_cloud', sx, sy, 70 * P.k, { a: 0.45 }); });
    const [bx, by] = M(0.92 + Math.sin(t * 0.12) * 0.04, 0.64 + Math.sin(t * 1.1) * 0.003); muSpr('map_boat', bx, by, 34 * P.k, { bottom: true, rot: Math.sin(t * 1.3) * 0.06, flip: Math.cos(t * 0.12) < 0 });
  }
  if (P.key === 'realm') { const f = (t * 0.01) % 2, g = f < 1 ? f : 2 - f; const [bx, by] = M(0.18 + g * 0.55, 0.905 + Math.sin(t * 1.1) * 0.002); muSpr('map_boat', bx, by, 34 * P.k, { bottom: true, rot: Math.sin(t * 1.3) * 0.06, flip: f >= 1 }); }
}
function muLight(P) { // 8: time of day over the painted map only
  const R = P.R; if (!R) return; ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
  if (P.look === 'morning') { ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(R.x + R.w * 0.1, R.y, 0, R.x + R.w * 0.1, R.y, R.w * 0.8); g.addColorStop(0, 'rgba(255,244,210,0.3)'); g.addColorStop(1, 'rgba(255,244,210,0)'); ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h); }
  else if (P.look === 'golden') { ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, 'rgba(255,170,70,0.45)'); g.addColorStop(1, 'rgba(255,120,60,0.2)'); ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.globalCompositeOperation = 'screen'; const s = ctx.createRadialGradient(R.x + R.w * 0.93, R.y + R.h * 0.25, 0, R.x + R.w * 0.93, R.y + R.h * 0.25, R.w * 0.35); s.addColorStop(0, 'rgba(255,200,120,0.35)'); s.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = s; ctx.fillRect(R.x, R.y, R.w, R.h); }
  else { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(120,90,160,0.32)'; ctx.fillRect(R.x, R.y, R.w, R.h); }
  ctx.restore();
  if (P.look === 'dusk') { const t = G.t; for (let i = 0; i < 14; i++) { const x = R.x + R.w * (0.45 + ((i * 0.137) % 0.5) + Math.sin(t * 0.5 + i) * 0.012), y = R.y + R.h * (0.35 + ((i * 0.311) % 0.5) + Math.cos(t * 0.7 + i * 2) * 0.012); if (!muSpr('fx_firefly', x, y, 9 * P.k * 1.4, { a: 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)) })) { ctx.fillStyle = 'rgba(255,230,120,0.8)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); } } }
}
// ---------- 1 + 2 + 10: the road itself ----------
function muGlow(x, y, r, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
function muPaws(s, upTo, u, gold) { // hedgehog paw prints stepping along the road, left, right, left...
  const step = 11 * u, n = Math.max(2, Math.floor(s.len / step)); const bow = s.spur ? -s.len * 0.12 : s.len * 0.05; let headAt = null;
  for (let i = 1; i < n; i++) { const f = i / n; if (f > upTo) break; const [x, y, a] = segPt(s, f, bow); const side = i % 2 ? 1 : -1; const px = x - Math.sin(a) * side * 3 * u, py = y + Math.cos(a) * side * 3 * u; headAt = [px, py];
    if (gold) muGlow(px, py, 9 * u, 'rgba(255,200,80,A)', 0.5);
    if (!muSpr('map_paw', px, py, 10 * u, { rot: a + Math.PI / 2, a: 0.95 })) { ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = '#f5c542'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, 0.9 * u);
      ctx.beginPath(); ctx.ellipse(0, 1 * u, 2.6 * u, 2.2 * u, 0, 0, 7); ctx.fill(); ctx.stroke(); [-2.4, 0, 2.4].forEach((tx) => { ctx.beginPath(); ctx.arc(tx * u, -2.6 * u - (tx ? 0 : 0.7 * u), 1.1 * u, 0, 7); ctx.fill(); ctx.stroke(); }); ctx.restore(); } }
  return headAt;
}
function muRoads(P) {
  const u = P.u, t = G.t; muInitSeen();
  if (!MU.ink && !(P.key === 'river' && G.unlock && G.unlock.t < 0.5)) { const s = P.segs.find((q) => q.walked && !SAVE.roadSeen[q.id]); if (s) MU.ink = { id: s.id, t: 0 }; }
  const R = P.R; if (R) { ctx.fillStyle = 'rgba(40,20,40,0.16)'; ctx.fillRect(R.x, R.y, R.w, R.h); } // fade the busy painting a touch so the road reads
  const road = (s, k, col, w) => { const bow = s.spur ? -s.len * 0.12 : s.len * 0.05; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const [x, y] = segPt(s, i / 16 * k, bow); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  P.segs.forEach((s) => road(s, 1, 'rgba(58,31,61,0.9)', (s.walked ? 12 : 9) * u)); // ink outline under everything, so the whole route joins up
  P.segs.forEach((s) => { const inking = MU.ink && MU.ink.id === s.id; const k = !s.walked ? 0 : inking ? clamp(MU.ink.t / 1.4, 0, 1) : SAVE.roadSeen[s.id] ? 1 : 0;
    road(s, 1, s.walked ? '#cbbfa8' : 'rgba(150,140,155,0.95)', (s.walked ? 8 : 5.5) * u); if (k > 0) road(s, k, '#f3cf6e', 8 * u); });
  ctx.restore();
  P.segs.forEach((s) => {
    if (s.boss) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,90,40,' + (0.16 + Math.sin(t * 5) * 0.05) + ')'; ctx.lineWidth = 14 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.a.p[0], s.a.p[1]); ctx.lineTo(s.b.p[0], s.b.p[1]); ctx.stroke(); ctx.restore(); }
    if (!s.walked) return;
    const inking = MU.ink && MU.ink.id === s.id; const k = inking ? clamp(MU.ink.t / 1.4, 0, 1) : SAVE.roadSeen[s.id] ? 1 : 0;
    if (k > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; const bow = s.spur ? -s.len * 0.12 : s.len * 0.05; const n = 16;
      [[16, 0.10], [8, 0.16]].forEach(([w, al]) => { ctx.strokeStyle = 'rgba(255,190,80,' + (al + (inking ? 0.1 : 0)) + ')'; ctx.lineWidth = w * u; ctx.beginPath(); for (let i = 0; i <= n; i++) { const f = i / n * k; const [x, y] = segPt(s, f, bow); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }); ctx.restore(); }
    const head = muPaws(s, k, u, true);
    if (inking && head) { star(ctx, head[0], head[1] - 4 * u, 5 * u, '#f5c542', 1); muGlow(head[0], head[1], 16 * u, 'rgba(255,220,120,A)', 0.6); if (Math.random() < 0.25) MU.pops.push({ leaf: (Math.random() * 6) | 0, x: head[0], y: head[1], vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, t: 0 }); }
    if (s.boss) [0.45, 0.8].forEach((f, q) => [-1, 1].forEach((sd) => { const [x, y, a] = segPt(s, f, s.len * 0.05); const tx = x - Math.sin(a) * sd * 11 * u, ty = y + Math.cos(a) * sd * 11 * u; muGlow(tx, ty - 14 * u, (14 + Math.sin(t * 13 + q + sd) * 2) * u, 'rgba(255,150,60,A)', 0.5); if (!muSpr('map_torch', tx, ty, 22 * u, { bottom: true })) { ctx.fillStyle = '#e8742a'; ctx.beginPath(); ctx.arc(tx, ty - 14 * u, 3 * u, 0, 7); ctx.fill(); } }));
  });
  if (MU.ink) { MU.ink.t += MU.dt; if (MU.ink.t <= MU.dt) sfx('hop'); if (Math.floor(MU.ink.t * 7) !== Math.floor((MU.ink.t - MU.dt) * 7) && MU.ink.t < 1.4) sfx('tick'); if (MU.ink.t > 1.6) { SAVE.roadSeen[MU.ink.id] = 1; save(); sfx('chime'); MU.lit = { id: MU.ink.id, t: G.t }; const sg = P.segs.find((q) => q.id === MU.ink.id); MU.ink = null; if (sg && sg.a.sel && sg.b === P.next && P.walkTo) P.walkTo(sg.b); } }
}
// ---------- 8: lanterns along the walked road (golden hour and dusk pages) ----------
function muLanterns(P) {
  if (P.look === 'morning') return; const u = P.u, t = G.t;
  P.segs.forEach((s) => { if (s.j % 2 !== 1 || s.spur || !s.walked || !SAVE.roadSeen[s.id] || P.signSegs[s.id]) return; const [x, y, a] = segPt(s, 0.5, s.len * 0.05); const lx = x - Math.sin(a) * 16 * u, ly = y + Math.cos(a) * 16 * u + 6 * u;
    const fresh = MU.lit && MU.lit.id === s.id ? clamp((G.t - MU.lit.t) / 0.6, 0, 1) : 1; muGlow(lx, ly - 15 * u, (18 + Math.sin(t * 9 + s.j) * 2) * u * (0.6 + fresh * 0.4) + (1 - fresh) * 20 * u, 'rgba(255,200,110,A)', 0.55);
    if (!muSpr('map_lantern', lx, ly, 22 * u, { bottom: true, rot: Math.sin(t * 1.5 + s.j) * 0.04 })) { ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(lx, ly - 14 * u, 3 * u, 0, 7); ctx.fill(); } });
}
// ---------- 3 + 4 + 9: pick-ups, little scenes, the crow ----------
const MU_LOOT = [['pouch', 5, 16], ['acorn', 2, 13], ['hat_feather', 3, 15], ['hat_tricorn', 3, 15]];
const MU_SCENES = { // [busy pose(s), white-flag pose, height]
  job_hammer: [['foe_goblin_job_hammer_0', 'foe_goblin_job_hammer_1'], 'foe_goblin_flag', 'foe_goblin_run_', 27],
  job_sweep: [['foe_goblin_job_sweep_0', 'foe_goblin_job_sweep_1'], 'foe_goblin_flag', 'foe_goblin_run_', 27],
  job_carry: [['foe_goblin_job_carry_0', 'foe_goblin_job_carry_1'], 'foe_goblin_flag', 'foe_goblin_run_', 27],
  job_coins: [['foe_goblin_job_coins'], 'foe_goblin_flag', 'foe_goblin_run_', 26],
  troll_nap: [['foe_troll_sleep'], 'foe_troll_flag', 'foe_troll_run_', 30, true],
  imp_nap: [['foe_imp_sleep'], 'foe_imp_flag', 'foe_imp_run_', 24, true],
  moss_nap: [['foe_mossback_sleep'], 'foe_mossback_flag', 'foe_mossback_run_', 27, true],
  archer: [['foe_archer_n', 'foe_archer_taunt_0'], 'foe_archer_scared', null, 28, false, true],
};
const MU_SCENE_LIST = { river: ['job_hammer', 'troll_nap', 'job_sweep', 'imp_nap', 'job_carry', 'moss_nap', 'job_coins'], wend: ['job_hammer', 'moss_nap', 'job_carry', 'troll_nap', 'job_sweep', 'imp_nap'], realm: ['archer', 'job_hammer', 'archer', 'troll_nap', 'archer', 'job_coins'] };
function muStuff(P) {
  const u = P.u, t = G.t; SAVE.roadLoot = SAVE.roadLoot || {};
  P.segs.forEach((s) => {
    if (s.spur) return; const [rx, ry, a] = segPt(s, 0.5, s.len * 0.05); const mx = rx - Math.sin(a) * 24 * u, my = ry + Math.cos(a) * 24 * u + 4 * u; // v4.8: off the road, on the verge
    // 3: a pick-up dropped on the road (once the road is yours)
    if (s.j % 4 === 2 && s.walked && !SAVE.roadLoot[s.id]) { const L = MU_LOOT[muHash(s.id) % MU_LOOT.length]; const bob = Math.sin(t * 3 + s.j) * 2 * u; muGlow(mx, my - 6 * u, 13 * u, 'rgba(255,230,140,A)', 0.4 + Math.sin(t * 4) * 0.15);
      if (!muSpr(L[0], mx, my + bob, L[2] * u, { bottom: true, rot: Math.sin(t * 2 + s.j) * 0.08 })) acornIcon(mx, my - 7 * u + bob, 7 * u);
      if ((t * 1.3 + s.j) % 2 < 0.18) star(ctx, mx + 6 * u, my - 14 * u, 3 * u, '#fff3b0', 1);
      if (!G.shop) G.buttons.push({ id: 'loot' + s.id, x: mx - 14 * u, y: my - 22 * u, w: 28 * u, h: 28 * u, fn: () => { SAVE.roadLoot[s.id] = 1; SAVE.acorns = (SAVE.acorns || 0) + L[1]; save(); sfx('coin'); MU.pops.push({ text: '+' + L[1], x: mx, y: my - 18 * u, vx: 0, vy: -30, t: 0 }); for (let i = 0; i < 6; i++) MU.pops.push({ star: 1, x: mx, y: my - 8 * u, vx: Math.cos(i) * 70, vy: -50 - i * 10, t: 0 }); } }); }
    // 4: a little scene beside the road: busy or napping trolls folk until the next bridge falls, then a white flag
    if (s.j % 3 === 0 && !P.signSegs[s.id] && !s.boss && s.len > 34 * u) { const list = MU_SCENE_LIST[P.key]; const S = MU_SCENES[list[(muHash(s.id) >> 2) % list.length]]; const sx = rx + Math.sin(a) * 44 * u, sy = ry - Math.cos(a) * 44 * u - 4 * u; const h = S[3] * 1.1 * u;
      const running = MU.ink && MU.ink.id === s.id && S[2]; const won = s.b.done;
      if (running) { const k = clamp(MU.ink.t / 1.4, 0, 1); muSpr(S[2] + (Math.floor(t * 10) % 2), sx + k * 40 * u, sy - Math.abs(Math.sin(t * 14)) * 3 * u, h, { bottom: true, a: 1 - k, flip: true }); }
      else if (won) { if (!muSpr(S[1], sx, sy, h, { bottom: true, rot: Math.sin(t * 2.5 + s.j) * 0.05, a: 0.95 })) muSpr(S[0][0], sx, sy, h, { bottom: true, a: 0.5 }); }
      else { const fr = S[0][Math.floor(t * (S[5] ? 1.2 : 3) + s.j) % S[0].length]; muSpr(fr, sx, sy + (S[4] ? 0 : -Math.abs(Math.sin(t * 3 + s.j)) * 1.5 * u), h, { bottom: true });
        if (S[4]) { for (let z = 0; z < 3; z++) { const k = (t * 0.5 + z / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); outlinedText('z', sx + 8 * u + k * 10 * u, sy - h - k * 16 * u, (7 + k * 5) * u, '#fff8ec'); } ctx.globalAlpha = 1; }
        if (P.key === 'realm' && S[5]) muSpr('map_campfire', sx - 14 * u, sy, 13 * u, { bottom: true, a: 0.95 }), muGlow(sx - 14 * u, sy - 6 * u, (12 + Math.sin(t * 11) * 2) * u, 'rgba(255,150,60,A)', 0.45); } }
  });
  // 9: a crow sits on the road and flaps off when the heroes come by, then drifts back once they've gone
  const s = P.segs[P.crowSeg]; if (s && P.lead) { const [cx0, cy0, ca] = segPt(s, 0.35, s.len * 0.05); const cx = cx0 + Math.sin(ca) * 26 * u, cy = cy0 - Math.cos(ca) * 26 * u; const C = MU.crow[P.key] = MU.crow[P.key] || { fly: null, away: 0 }; const d = Math.hypot(P.lead[0] - cx, P.lead[1] - cy);
    if (C.fly == null && d < 60 * u) { C.fly = 0; sfx('birds'); } if (C.fly != null) { C.fly += MU.dt; if (d > 150 * u) C.away += MU.dt; else C.away = 0; if (C.away > 6) { C.fly = null; C.away = 0; } }
    if (C.fly == null) muSpr('map_crow_sit', cx, cy - 2 * u, 15 * u, { bottom: true, flip: Math.sin(t * 0.4) > 0.7 });
    else if (C.fly < 2.5) { const k = C.fly / 2.5; muSpr(Math.floor(t * 8) % 2 ? 'map_crow_fly' : 'map_crow_sit', cx + k * 180 * u, cy - 2 * u - k * 140 * u + Math.sin(k * 9) * 4 * u, 16 * u, { flip: true, a: 1 - k * 0.6 }); } }
}
// ---------- 5: area signposts ----------
function muSigns(P) {
  const u = P.u, t = G.t;
  P.signs.forEach((g, i) => { let x, y; if (g.from) { const s = P.segs.find((q) => q.b === g.at); const [mx, my, a] = segPt(s, 0.5, s.len * 0.05); x = mx - Math.sin(a) * -34 * u; y = my - Math.cos(a) * 34 * u; } else { x = g.at.p[0] + 6 * u; y = g.at.p[1] - 40 * u; }
    const nodes = P.nodes.filter((n) => n.area === g.area); const got = nodes.reduce((m, n) => m + n.stars, 0); const A = AREAS[g.area]; const h = 62 * u; const rot = Math.sin(t * 1.4 + i * 1.7) * 0.05;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const im = SPR.map_signpost; let pw = 88 * u, py = -h * 0.7;
    if (im) { const w = h * im.width / im.height; ctx.drawImage(im, -w / 2, -h, w, h); pw = w * 0.78; } else { ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-3 * u, -h, 6 * u, h); ctx.fillStyle = '#b5824a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-pw / 2, -h, pw, h * 0.42); ctx.strokeRect(-pw / 2, -h, pw, h * 0.42); }
    text(A ? A.name : '', 0, -h * (im ? 0.77 : 0.84), Math.min(9 * u, pw / Math.max(6, (A ? A.name.length : 6) * 0.62)), '#3a1f1a', 'center', '800', pw * 0.92);
    const sy2 = -h * (im ? 0.62 : 0.68); star(ctx, -12 * u, sy2, 4.5 * u, '#f5c542', 1.2); text(got + '/' + nodes.length * 3, 4 * u, sy2, 8 * u, '#3a1f1a', 'center', '800');
    ctx.restore(); });
}
// ---------- 7 + 10: the stops ----------
function muStopsUnder(P) {
  const u = P.u, t = G.t;
  P.nodes.forEach((n) => { const [x, y] = n.p; const boss = muBossOf(n.lv);
    if (n.done) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + 10 * u, 21 * u, 8 * u, 0, 0, 7); ctx.strokeStyle = 'rgba(245,197,66,0.95)'; ctx.lineWidth = 3 * u; ctx.shadowColor = 'rgba(255,210,90,0.9)'; ctx.shadowBlur = 10 * u; ctx.stroke(); ctx.restore(); }
    if (n === P.next) { const pulse = 0.55 + Math.sin(t * 3.2) * 0.25; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, y - 120 * u, 0, y + 8 * u); g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(1, 'rgba(255,220,130,' + (0.5 * pulse) + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 9 * u, y - 120 * u); ctx.lineTo(x + 9 * u, y - 120 * u); ctx.lineTo(x + 20 * u, y + 8 * u); ctx.lineTo(x - 20 * u, y + 8 * u); ctx.fill(); ctx.restore(); muGlow(x, y + 6 * u, 30 * u, 'rgba(255,220,130,A)', 0.5 * pulse); }
  });
}
function muBossShield(n, u, t) { // 10: the boss's face on a shield hung beside his stop, until he is beaten
  const boss = muBossOf(n.lv); if (!boss || !n.open || n.done) return; const r = 15 * u, x = n.p[0] - 28 * u, y = n.p[1] - 34 * u + Math.sin(t * 2) * 1.5 * u;
  if (!muSpr('map_shield', x, y, r * 2.5, {})) { ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, 7); ctx.fillStyle = '#7a2a22'; ctx.fill(); ctx.lineWidth = 2.5 * u; ctx.strokeStyle = '#f5c542'; ctx.stroke(); }
  const im = SPR['foe_' + boss + '_angry'] || SPR['foe_' + boss + '_n'] || SPR['foe_' + foeLook(boss) + '_n'] || SPR.tollmaw_n;
  if (im) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, 7); ctx.clip(); ctx.fillStyle = '#e9d3a8'; ctx.fill(); const s = r * 2.7 / im.width; ctx.drawImage(im, x - im.width * s / 2, y - r * 1.05, im.width * s, im.height * s); ctx.restore(); }
  if ((t * 0.6) % 3 < 0.4) muGlow(x, y, r * 2, 'rgba(255,80,40,A)', 0.4);
}
function muBadge(n, u, next) { // 1: a round number badge on every stop, coloured by state
  const [x, y] = n.p, r = 11 * u, bx = x - 24 * u, by = y - 20 * u; const fill = !n.open ? '#8d8794' : n.done ? '#f5c542' : next ? '#fff3b0' : '#e8d9bf';
  ctx.save(); ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = Math.max(1.5, 2.2 * u); ctx.strokeStyle = INK; ctx.stroke();
  const s = n.num || ''; text(s, bx, by + 0.5 * u, (s.length > 3 ? 7.5 : 9.5) * u, !n.open ? '#e9e4ee' : INK, 'center', '800', r * 1.8); ctx.restore();
}
function muNextFlag(P, u, t) { // 4: a PLAY NEXT flag over the next stop (when the party isn't already standing on it)
  const n = P.next; if (!n || n.sel) return; const [x, y] = n.p; const b = Math.abs(Math.sin(t * 3)) * 4 * u; const fy = y - 92 * u - b;
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.moveTo(x, fy + 26 * u); ctx.lineTo(x, y - 46 * u); ctx.stroke();
  const w = 74 * u, h = 24 * u; const wv = Math.sin(t * 5) * 2 * u; ctx.beginPath(); ctx.moveTo(x - w / 2, fy); ctx.lineTo(x + w / 2, fy + wv); ctx.lineTo(x + w / 2 - 7 * u, fy + h / 2 + wv); ctx.lineTo(x + w / 2, fy + h + wv); ctx.lineTo(x - w / 2, fy + h); ctx.closePath();
  ctx.fillStyle = '#c0392b'; ctx.fill(); ctx.lineWidth = 2 * u; ctx.stroke(); ctx.restore(); outlinedText('PLAY NEXT', x - 3 * u, fy + h / 2 + wv / 2, 11 * u, '#fff3b0');
}
function muStopsOver(P) {
  const u = P.u, t = G.t;
  P.nodes.forEach((n) => { const [x, y] = n.p; muBossShield(n, u, t); muBadge(n, u, n === P.next);
    if (n.done) { const sk = Math.sin(t * 4 + x) * 0.12; ctx.save(); ctx.translate(x + 17 * u, y + 6 * u); ctx.transform(1, sk * 0.3, 0, 1, 0, 0); if (!muSpr('map_pennant', 0, 0, 22 * u, { bottom: true })) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.lineTo(12 * u, -16 * u); ctx.lineTo(0, -12 * u); ctx.fill(); ctx.fillRect(-1, -20 * u, 2, 20 * u); } ctx.restore(); }
    if (!n.open) { const sw = Math.sin(t * 2 + x) * 0.1; if (!muSpr('map_lock', x, y + 2 * u, 25 * u, { rot: sw })) outlinedText('?', x, y, 18 * u, '#fff8ec'); }
    if (n === P.next && !n.sel) { const b = Math.abs(Math.sin(t * 4)) * 6 * u; if (!muSpr('map_arrow', x, y - 50 * u - b, 20 * u, {})) { ctx.fillStyle = '#f5c542'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8 * u, y - 62 * u - b); ctx.lineTo(x + 8 * u, y - 62 * u - b); ctx.lineTo(x, y - 48 * u - b); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  });
}
// ---------- 6: the party walks the road, waves, and Bristle naps if you leave him ----------
function muHero(ty, x, y, size, walking, lead, j, flip, cheer) { // draws one hero of the walking party
  const idle = G.t - (G.lastInput != null ? G.lastInput : 0); let rot = 0, opts = { idle: true, cheer };
  if (walking) { opts = { walk: Math.floor(G.t * 8 + j) }; y -= Math.abs(Math.sin(G.t * 16 + j)) * 2.5 * size / 16; }
  else if (lead && idle > 12) { rot = -0.5; opts = { idle: true, mood: 'dizzy' }; y += size * 0.35; }
  else if (lead && (G.t % 7) < 0.9) opts = { idle: true, cheer: true };
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); if (rot) ctx.rotate(rot); drawHero(ctx, ty, size, G.t + j * 0.3, opts); ctx.restore();
  if (lead && !walking && idle > 12) { for (let z = 0; z < 3; z++) { const k = (G.t * 0.45 + z / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); outlinedText('Z', x + size * 0.6 + k * size * 0.8, y - size * 1.2 - k * size * 1.4, (0.5 + k * 0.4) * size, '#fff8ec'); } ctx.globalAlpha = 1; }
}
// ---------- 10: arriving at a boss stop: a roar and a shake ----------
function muArrive(P, walking) {
  const sel = P.nodes.find((n) => n.sel); const A = MU.arrive[P.key]; if (walking) { MU.arrive[P.key] = 'walk'; return; }
  if (A === 'walk' && sel && muBossOf(sel.lv) && sel.open) { sfx('troll'); sfx('crumble'); MU.shake = 0.45; } MU.arrive[P.key] = sel ? sel.id : null;
}
function muShakeBegin() { if (MU.shake > 0) { MU.shake -= MU.dt; const s = MU.shake * 14; ctx.save(); ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s); return true; } return false; }
function muPops(u) {
  MU.pops = MU.pops.filter((q) => { q.t += MU.dt; q.x += q.vx / 60; q.y += q.vy / 60; q.vy += (q.text ? 0 : 160) / 60; if (q.t > 1) return false; ctx.globalAlpha = 1 - q.t;
    if (q.text) outlinedText(q.text, q.x, q.y, 16 * u, '#f5c542'); else if (q.star) star(ctx, q.x, q.y, 5 * u, '#f5c542', 1); else if (q.leaf != null) { if (SPR['fx_leaf_' + q.leaf]) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.t * 6); ctx.drawImage(SPR['fx_leaf_' + q.leaf], -5 * u, -5 * u, 10 * u, 10 * u); ctx.restore(); } }
    ctx.globalAlpha = 1; return true; });
}

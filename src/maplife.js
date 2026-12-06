// ---------- the living river map (v3.3): everything here is painted (map_* stickers from ChatGPT) and only placed / moved by code ----------
// map space: 0..1 across and down the painted map (G.mapRect); MS() turns it into screen pixels, MK() is screen px per map px
const MS = (x, y) => { const R = G.mapRect; return [R.x + x * R.w, R.y + y * R.h]; };
const MK = () => G.mapRect.w / 1318;
// the middle of the painted River Wend, west to east
const RIVER = [[-0.03, 0.505], [0.05, 0.5], [0.12, 0.525], [0.2, 0.56], [0.26, 0.545], [0.32, 0.53], [0.38, 0.535], [0.45, 0.555], [0.5, 0.548], [0.56, 0.52], [0.62, 0.495], [0.68, 0.51], [0.74, 0.545], [0.8, 0.56], [0.86, 0.54], [0.92, 0.52], [1.03, 0.515]];
function riverAt(f) { // f 0..1 along the river -> [x, y, angle]
  const n = RIVER.length - 1, k = clamp(f, 0, 0.9999) * n, i = Math.floor(k), t = k - i; const a = RIVER[i], b = RIVER[i + 1];
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2((b[1] - a[1]) * G.mapRect.h, (b[0] - a[0]) * G.mapRect.w)];
}
const CHIMNEYS = [[0.215, 0.175, 0], [0.45, 0.27, 1], [0.66, 0.13, 2], [0.135, 0.65, 0], [0.945, 0.29, 3]];
const LANTERNS = [[0.762, 0.33], [0.808, 0.325], [0.835, 0.316], [0.866, 0.322], [0.555, 0.31], [0.665, 0.31]];
const HERON = [0.41, 0.62];
const MILL = [0.153, 0.31, 0.0245]; // centre and radius (fraction of map width) of the painted mill wheel
function mspr(name, x, y, h, opts) { // draw a sticker centred on map point (x, y), h = height in map px
  const im = SPR[name]; if (!im) return; opts = opts || {}; const [sx, sy] = MS(x, y); const k = MK(); const hh = h * k, ww = hh * im.width / im.height;
  ctx.save(); ctx.translate(sx, sy); if (opts.squash) ctx.scale(opts.squash, 1); if (opts.rot) ctx.rotate(opts.rot); if (opts.flip) ctx.scale(-1, 1); if (opts.a != null) ctx.globalAlpha = opts.a; if (opts.sx) ctx.scale(opts.sx, 1);
  ctx.drawImage(im, -ww / 2, opts.bottom ? -hh : -hh / 2, ww, hh); ctx.restore(); ctx.globalAlpha = 1;
}
const fr2 = (t, fps) => Math.floor(t * fps) % 2;
// 1 + 5: water: ripples flow downstream, a raft and a log drift by, lily pads bob, ducks paddle, goblins from beaten forts swim off
function mapWater(t) {
  for (let i = 0; i < 14; i++) { const f = ((t * 0.018 + i / 14 + Math.sin(i * 7.3) * 0.03) % 1 + 1) % 1; const [x, y] = riverAt(f); const life = (t * 0.25 + i * 0.37) % 1;
    mspr('map_rip_' + (i % 3), x + Math.sin(i * 3.1) * 0.006, y + Math.cos(i * 5.7) * 0.012, 20, { a: Math.sin(life * Math.PI) * 0.9 }); }
  [[0.012, 0.1, 'map_raft', 40], [0.009, 0.55, 'map_log', 26]].forEach(([sp, ph, n, h]) => { const f = (t * sp + ph) % 1; const [x, y, a] = riverAt(f); mspr(n, x, y - 0.004, h, { rot: a * 0.6 + Math.sin(t * 1.3 + ph * 9) * 0.05, a: Math.min(1, Math.min(f, 1 - f) * 12) }); });
  [[0.285, 0.565], [0.6, 0.5], [0.9, 0.53]].forEach(([x, y], i) => mspr('map_lily', x, y + Math.sin(t * 1.1 + i) * 0.002, 21, { rot: Math.sin(t * 0.6 + i * 2) * 0.08 }));
  [[0.004, 0.3], [0.0035, 0.72]].forEach(([sp, ph], i) => { const f = (t * sp + ph) % 1; const [x, y] = riverAt(f); const dip = ((t * 0.4 + i * 0.5) % 1) < 0.18; mspr(dip ? 'map_duck_1' : 'map_duck_0', x + 0.004, y + 0.016 - i * 0.03, 22, { a: Math.min(1, Math.min(f, 1 - f) * 15) }); });
  // a goblin swims away from each beaten bridge now and then (washed out of his fort)
  mapNodesNorm().forEach((p, i) => { if (!(SAVE.stars[i] > 0)) return; const c = (t * 0.07 + i * 0.29) % 1; if (c > 0.45) return; const k = c / 0.45;
    mspr('map_swim_' + fr2(t + i, 3), p[0] + 0.012 + k * 0.05, p[1] + 0.045 + Math.sin(k * 9) * 0.004, 21, { a: Math.sin(k * Math.PI) }); });
  // the heron in the weir pool: stands, then spears a fish
  const hc = (t * 0.17) % 1; mspr(hc > 0.82 && hc < 0.92 ? 'map_heron_1' : 'map_heron_0', HERON[0], HERON[1], 50, { bottom: true });
}
// 2: landmarks: chimney smoke, the mill wheel, flickering lanterns and fireflies in the moonlit area
function mapLandmarks(t) {
  if (SPR.map_wheel) { const [x, y] = MILL; mspr('map_wheel', x, y, MILL[2] * 1318 * 2, { rot: t * 0.9, squash: 0.86 }); }
  CHIMNEYS.forEach(([x, y, s], ci) => { for (let i = 0; i < 4; i++) { const k = ((t * 0.22 + i / 4 + ci * 0.13) % 1); mspr('map_smoke', x + k * 0.02 + Math.sin(k * 5 + ci) * 0.004, y - k * 0.07, 9 + k * 16, { a: (1 - k) * 0.7 * Math.min(1, k * 5) }); } });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; LANTERNS.forEach(([x, y], i) => { const [sx, sy] = MS(x, y); const r = (16 + Math.sin(t * 9 + i * 2.3) * 2 + Math.sin(t * 23 + i) * 1.5) * MK();
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); g.addColorStop(0, 'rgba(255,200,110,0.45)'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); }); ctx.restore();
  if (SPR.fx_firefly) for (let i = 0; i < 12; i++) { const x = 0.74 + ((i * 0.137) % 0.24) + Math.sin(t * 0.5 + i) * 0.012, y = 0.3 + ((i * 0.311) % 0.45) + Math.cos(t * 0.7 + i * 2) * 0.012; mspr('fx_firefly', x, y, 9, { a: 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.7)) }); }
}
// 4: weather: cloud shadows drift over, autumn leaves fall in the west, mist rolls over the weir and the night lake
function mapWeather(t) {
  for (let i = 0; i < 3; i++) { const x = ((t * 0.008 + i * 0.37) % 1.5) - 0.25; ctx.save(); ctx.globalCompositeOperation = 'multiply'; mspr('map_cloud', x, 0.25 + i * 0.25, 170, { a: 0.35 }); ctx.restore(); }
  for (let i = 0; i < 9; i++) { const k = (t * 0.09 + i * 0.113) % 1; mspr('fx_leaf_' + (i % 6), 0.02 + (i * 0.041) % 0.34 + Math.sin(k * 8 + i) * 0.015, -0.02 + k * 1.0, 9, { rot: k * 9 + i, a: Math.min(1, (1 - k) * 4) }); }
  if (SPR.fx_mist) [[0.39, 0.42, 0], [0.47, 0.47, 1], [0.86, 0.44, 2], [0.8, 0.62, 3]].forEach(([x, y, i]) => mspr('fx_mist', x + Math.sin(t * 0.15 + i) * 0.03, y, 60, { a: 0.28 + Math.sin(t * 0.3 + i) * 0.08, sx: 1.6 }));
}
// 5: geese cross the sky now and then (drawn over everything but the frame)
function mapGeese(t) {
  const c = (t / 26) % 1; if (c > 0.42) return; const k = c / 0.42; const wing = fr2(t, 4);
  [[0, 0], [-0.03, 0.02], [-0.03, -0.02], [-0.06, 0.04], [-0.06, -0.04]].forEach(([dx, dy], i) => mspr('map_goose_' + ((wing + i) % 2), -0.1 + k * 1.25 + dx, 0.2 - k * 0.08 + dy, 24, {}));
}
// 3: tiny foes on the bridges still to be won; Old Tollmaw shakes his pole on his gatehouse
function mapFoes(t, pts) {
  pts.forEach((p, i) => { if (!unlocked(i) || (SAVE.stars[i] || 0) > 0) return; const boss = LEVELS[i].boss; const name = boss ? 'map_maw_' : 'map_gob_';
    if (!SPR[name + '0']) return; const k = MK(); const pace = boss ? 0 : Math.sin(t * 0.9 + i) * 7 * k; const flip = !boss && Math.cos(t * 0.9 + i) < 0;
    const im = SPR[name + fr2(t + i * 0.3, boss ? 2.5 : 3)]; const h = (boss ? 48 : 30) * k * (G.mapSel === i ? 1.15 : 1), w = h * im.width / im.height;
    ctx.save(); ctx.translate(p[0] + (boss ? 28 : 24) * k + pace, p[1] + 4 * k); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); });
}
// 9: reeds and a branch frame the corners and sway; the whole map leans a touch towards the chosen bridge
function mapFrame(t) {
  const R = G.mapRect; const k = MK();
  [['map_reeds', 0.0, 1.0, 150, false], ['map_reeds', 1.0, 1.0, 140, true]].forEach(([n, x, y, h, flip], i) => { const im = SPR[n]; if (!im) return; const [sx, sy] = MS(x, y); const hh = h * k, ww = hh * im.width / im.height;
    ctx.save(); ctx.translate(sx + (flip ? -ww * 0.3 : ww * 0.3), sy); if (flip) ctx.scale(-1, 1); ctx.rotate(Math.sin(t * 0.9 + i) * 0.04); ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore(); });
  const br = SPR.map_branch; if (br) { const hh = 120 * k, ww = hh * br.width / br.height; ctx.save(); ctx.translate(R.x + R.w - ww * 0.32, R.y + 10 * k); ctx.rotate(Math.sin(t * 0.7) * 0.03); ctx.drawImage(br, -ww * 0.68, -hh * 0.2, ww, hh); ctx.restore();
    ctx.save(); ctx.translate(R.x + ww * 0.3, R.y + 6 * k); ctx.scale(-1, 1); ctx.rotate(Math.sin(t * 0.8 + 1) * 0.03); ctx.drawImage(br, -ww * 0.68, -hh * 0.2, ww * 0.8, hh * 0.8); ctx.restore(); }
}
function mapNodesNorm() { return MAP_PTS.slice(0, LEVELS.length); }
// 6: the chosen bridge: its sign springs up and a little painted card shows the fort's area, its foes and your best
function mapSignBounce(i) { const s = G.selT != null && G.selFor === i ? G.t - G.selT : 9; return 1 + Math.exp(-s * 6) * Math.sin(s * 22) * 0.25; }
function mapPreview(u, pts) {
  if (G.walk || G.shop || G.gateMsg > 0) return; const i = G.mapSel; const lv = LEVELS[i]; const p = pts[i]; if (!p || !unlocked(i)) return;
  const a = clamp(((G.selT != null ? G.t - G.selT : 9) - 0.15) / 0.25, 0, 1); if (a <= 0) return;
  const cw = 178 * u, ch = 140 * u; let x = clamp(p[0] - cw / 2, 8, W - cw - 8), y = p[1] - 64 * u - ch; const top = 84 * u, bot = H - 92 * u;
  if (y < top) { y = p[1] + 52 * u; if (y + ch > bot) { y = clamp(p[1] - ch / 2, top, bot - ch); x = p[0] + 58 * u + cw < W - 8 ? p[0] + 58 * u : p[0] - 58 * u - cw; } }
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 12 * u);
  plaque(x, y, cw, ch, { inner: '#fff1d6' }); const bg = SPR['bg_' + lv.area]; const ix = x + 9 * u, iy = y + 9 * u, iw = cw - 18 * u, ih = 62 * u;
  if (bg) { ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip(); const s = Math.max(iw / bg.width, ih / bg.height); ctx.drawImage(bg, ix + iw / 2 - bg.width * s / 2, iy + ih / 2 - bg.height * s * 0.45, bg.width * s, bg.height * s);
    const types = []; (lv.foes || []).forEach((f) => { if (types.length < 5) types.push(f.t); }); types.forEach((ty, j) => { const im = SPR['foe_' + ty + '_idle_' + fr2(G.t + j * 0.4, 2)] || SPR['foe_' + ty + '_n']; if (!im) return; const h = (ty === 'troll' || ty === 'tollmaw' ? 42 : 30) * u, w = h * im.width / im.height; ctx.drawImage(im, ix + iw - 12 * u - (types.length - j) * 26 * u - w / 2 + 13 * u, iy + ih - h - 2 * u, w, h); });
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(ix, iy, iw, ih); }
  text(lv.name.toUpperCase(), x + cw / 2, iy + ih + 16 * u, 12 * u, INK, 'center', '800', cw - 14 * u);
  const st = SAVE.stars[i] || 0; for (let s2 = 0; s2 < 3; s2++) star(ctx, x + cw / 2 + (s2 - 1) * 18 * u, iy + ih + 34 * u, 7 * u, s2 < st ? '#f5c542' : '#d8c8b0', 1.5);
  text((SAVE.best[i] ? 'BEST ' + SAVE.best[i].toLocaleString('en-GB') : (lv.foes || []).length + ' FOES TO SHIFT') + (lv.par ? '   PAR ' + lv.par + (SAVE.par[i] ? ' ✓' : '') : ''), x + cw / 2, iy + ih + 50 * u, 10 * u, '#7a3b3b', 'center', '800', cw - 14 * u);
  if (isRetaken(i)) outlinedText('RETAKEN! x2 ACORNS', x + cw / 2, iy + ih - 10 * u, 10 * u, '#ffb59a');
  ctx.restore();
}
// 8: unlock moments: the bridge you just beat snaps its sign with a puff of dust, a gold road paints itself to the next bridge, a star gate swings open
function mapUnlockCheck() {
  const beaten = LEVELS.map((_, i) => (SAVE.stars[i] || 0) > 0 ? 1 : 0); const open = LEVELS.map((_, i) => unlocked(i) ? 1 : 0); const seen = SAVE.mapSeen;
  if (!seen) { SAVE.mapSeen = { beaten, open }; save(); return; }
  const snap = beaten.findIndex((b, i) => b && !seen.beaten[i]); const opened = open.findIndex((o, i) => o && !seen.open[i]);
  if (snap >= 0 || opened >= 0) { G.unlock = { t: 0, snap, opened, from: snap >= 0 ? snap : Math.max(0, opened - 1) }; SAVE.mapSeen = { beaten, open }; save(); }
}
function mapUnlockDraw(u, pts) {
  const U = G.unlock; if (!U) return; U.t += 1 / 60; const t = U.t;
  if (U.snap >= 0 && t < 1.2) { const p = pts[U.snap]; if (t < 0.05) { sfx('crack'); sfx('wood'); } for (let i = 0; i < 6; i++) { const k = clamp(t / 0.9, 0, 1); const im = SPR['fx_dust_' + (i % 4)]; if (!im) continue; const a2 = i / 6 * Math.PI * 2; const r = (10 + k * 34) * u, s = (16 + k * 20) * u;
    ctx.globalAlpha = (1 - k) * 0.9; ctx.drawImage(im, p[0] + Math.cos(a2) * r - s / 2, p[1] + Math.sin(a2) * r * 0.5 - s / 2, s, s); } ctx.globalAlpha = 1; }
  if (U.opened >= 0) { const a = pts[U.from], b = pts[U.opened]; const k = clamp((t - 0.5) / 1.1, 0, 1); if (k > 0 && k < 1 && Math.floor(t * 10) !== Math.floor((t - 1 / 60) * 10)) sfx('tick');
    for (let i = 0; i <= 14; i++) { const f = i / 14; if (f > k) break; const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f) - Math.sin(f * Math.PI) * 10 * u; ctx.globalAlpha = t > 3 ? Math.max(0, 1 - (t - 3)) : 1; star(ctx, x, y, 4 * u, '#f5c542', 1); }
    ctx.globalAlpha = 1; if (t > 1.6 && t < 1.65) { sfx('crown'); goldBurstMap(b); } if (t > 1.6 && t < 3.2) outlinedText('NEW BRIDGE OPEN!', b[0], b[1] - 70 * u - Math.min(1, t - 1.6) * 8 * u, 15 * u, '#f5c542'); }
  if (t > 4) G.unlock = null;
}
function goldBurstMap(p) { G.mapStars = (G.mapStars || []).concat(Array.from({ length: 8 }, (_, i) => ({ x: p[0], y: p[1], vx: Math.cos(i / 8 * 7) * 90, vy: -60 - Math.random() * 80, t: 0 }))); }
function mapStarsDraw(u) { G.mapStars = (G.mapStars || []).filter((s) => { s.t += 1 / 60; s.x += s.vx / 60; s.y += s.vy / 60; s.vy += 220 / 60; if (s.t > 0.9) return false; ctx.globalAlpha = 1 - s.t / 0.9; star(ctx, s.x, s.y, 6 * u, '#f5c542', 1); ctx.globalAlpha = 1; return true; }); }
// 10: the corner buttons keep busy: smoke from the cottage, the gauntlet flag flaps, the weekly notice flutters until it is done
function mapButtonLife(u, t, bs, lx, by) {
  const cx = lx + bs * 0.62, cy = by + bs * 0.18; for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; const im = SPR.map_smoke || SPR.fx_smoke_0; if (!im) break; const s = (8 + k * 12) * u; ctx.globalAlpha = (1 - k) * 0.75; ctx.drawImage(im, cx + k * 8 * u - s / 2, cy - k * 26 * u - s / 2, s, s); } ctx.globalAlpha = 1;
}

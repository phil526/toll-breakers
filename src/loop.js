// TOLL BREAKERS - the deeper loop (v3.4): boon rarity + gold combos, rerolls and elite satchels, foes that lob rocks,
// a branching Gauntlet road, hero mastery, trick shots, a daily bounty board, caged friends, Tollmaw's revenge, par and the best-shot replay.
// Loaded before game.js: everything here is a function or a plain table, used once the game is running.
'use strict';

// ---------- boons: three tiers (common, rare, gold), and pairs that fuse into a gold combo ----------
const BOON_NAME = { splits: 'BRAMBLE BURST', giant: 'BIG BONES', wildfire: 'WILDFIRE', hero: 'SPARE HERO', wobbly: 'WOBBLY KNEES', combo2: 'HOT STREAK', heavy: 'HEAVY HITTER', acorns: 'ACORN RAIN', power: 'STRONG SLING', kegs: 'BIG BANGS', pop: 'EMBER POP',
  inferno: 'INFERNO', boulder: 'BOULDER', firestorm: 'FIRESTORM', jackpot: 'JACKPOT', volley: 'VOLLEY', collapse: 'COLLAPSE' };
const BOON_TEXT = {
  splits: ['BRISTLE SPLITS INTO TWO MORE', 'BRISTLE SPLITS INTO THREE MORE', 'BRISTLE SPLITS INTO FOUR MORE'],
  giant: ['EVERY HERO IS A THIRD BIGGER', 'EVERY HERO IS HALF AGAIN BIGGER', 'EVERY HERO IS 60% BIGGER'],
  wildfire: ['FIRE BURNS TWICE AS FAST', 'FIRE BURNS THREE TIMES AS FAST', 'FIRE BURNS FOUR TIMES AS FAST'],
  hero: ['ONE MORE HERO JOINS THE QUEUE', 'TWO MORE HEROES JOIN THE QUEUE', 'THREE MORE HEROES JOIN THE QUEUE'],
  wobbly: ['EVERY FOE LOSES A THIRD OF ITS HEALTH', 'EVERY FOE LOSES NEARLY HALF ITS HEALTH', 'EVERY FOE LOSES MORE THAN HALF ITS HEALTH'],
  combo2: ['COMBO POINTS ARE DOUBLED', 'COMBO POINTS ARE TRIPLED', 'COMBO POINTS x4'],
  heavy: ['HEROES HIT A THIRD HARDER', 'HEROES HIT HALF AGAIN HARDER', 'HEROES HIT 70% HARDER'],
  acorns: ['DOUBLE ACORNS FOR EVERY KNOCKOUT', 'TRIPLE ACORNS FOR EVERY KNOCKOUT', 'FOUR TIMES THE ACORNS FOR EVERY KNOCKOUT'],
  power: ['EVERY SHOT FLIES FURTHER', 'EVERY SHOT FLIES MUCH FURTHER', 'EVERY SHOT FLIES FAR FURTHER'],
  kegs: ['KEGS BLOW UP HALF AGAIN AS WIDE', 'KEGS BLOW UP MUCH WIDER', 'KEGS BLOW UP NEARLY TWICE AS WIDE'],
  pop: ['EVERY HERO BURSTS INTO FLAME WHEN IT HITS', 'HEROES BURST INTO BIG FLAMES WHEN THEY HIT', 'HEROES BURST INTO HUGE FLAMES WHEN THEY HIT'],
  inferno: ['EVERY BLAST SETS WOOD ALIGHT AND SINGES FOES'], boulder: ['HEROES ARE NEARLY TWICE AS HEAVY'], firestorm: ['BRISTLE\'S SPLITS BURST INTO FLAME TOO'],
  jackpot: ['EVERY COMBO KNOCKOUT DROPS 3 ACORNS'], volley: ['A LITTLE TWIN FLIES WITH EVERY HERO'], collapse: ['FALLING PIECES HIT FOES TWICE AS HARD'],
};
const TIER_NAME = ['', 'COMMON', 'RARE', 'GOLD'];
const TIER_COL = ['', '#c9a77a', '#5f8fd6', '#f5c542'];
const boonText = (id, t) => { const a = BOON_TEXT[id] || ['']; return a[Math.min(a.length, t || 1) - 1]; };
function rollTier(src) { const r = Math.random(); const odds = src === 'satchel' || src === 'elite' ? [0.45, 0.83] : [0.68, 0.95]; return r < odds[0] ? 1 : r < odds[1] ? 2 : 3; }
function heldBoons() { if (G.S) return G.S.boon; const h = {}; ((G.run && G.run.boons) || []).forEach((b) => { const q = String(b).split(':'); const t = +q[1] || 1; h[q[0]] = SIM.BOON_STACK[q[0]] ? (h[q[0]] || 0) + t : Math.max(h[q[0]] || 0, t); }); return h; }
function comboFor(id, held) { for (const c of Object.keys(SIM.COMBOS)) { const p = SIM.COMBOS[c]; if (!held[c] && p.includes(id) && p.every((k) => k === id || held[k])) return c; } return null; }
function boonOptions(src) {
  const held = heldBoons(); const pool = SIM.BOONS.filter((id) => SIM.BOON_STACK[id] || !held[id]).filter((id) => id !== 'splits' || !G.S || G.S.queue.includes('bristle') || (G.run && G.li === GAUNTLET));
  const opts = []; while (opts.length < 3 && pool.length) { const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; opts.push({ id, tier: rollTier(src) }); }
  return opts;
}
function openBoonPick(src) { G.boonPick = { opts: boonOptions(src || 'chest'), sel: 1, t: 0, src: src || 'chest', rerolls: 0 }; sfx('crown'); }
const rerollCost = () => 5 * Math.pow(2, (G.boonPick && G.boonPick.rerolls) || 0);
function rerollBoons() { const bp = G.boonPick; if (!bp || bp.t < 0.45) return; const c = rerollCost(); const have = (SAVE.acorns || 0) + (G.S ? G.S.acorns : 0); if (have < c) { sfx('back'); bp.msg = 'NOT ENOUGH ACORNS'; bp.msgT = G.t; return; }
  let left = c; const fromSave = Math.min(SAVE.acorns || 0, left); SAVE.acorns -= fromSave; left -= fromSave; if (left && G.S) G.S.acorns -= left; save();
  bp.rerolls++; bp.opts = boonOptions(bp.src); bp.t = 0.2; sfx('coin'); sfx('hop'); }
function pickBoon(i) {
  const bp = G.boonPick; if (!bp || bp.t < 0.45) return; const o = bp.opts[i]; if (!o) return;
  if (G.S) { SIM.applyBoon(G.S, o.id, false, o.tier); recLog({ a: 'B', id: o.id, tier: o.tier }); }
  if (G.run && (G.li === GAUNTLET || !G.S)) G.run.boons = (G.run.boons || []).concat(o.id + ':' + o.tier);
  G.boonPick = null; sfx('coin'); sfx('tick');
  const fused = G.S ? G.S.events.filter((e) => e.e === 'fuse') : []; if (!fused.length) G.banner = { text: (o.tier > 1 ? TIER_NAME[o.tier] + ': ' : '') + BOON_NAME[o.id], sub: boonText(o.id, o.tier), t: 0.4 };
  if (!G.S) { const held = heldBoons(); const f2 = Object.keys(SIM.COMBOS).find((k) => SIM.COMBOS[k].every((q) => held[q]) && !(G.run.fusedSeen || []).includes(k)); if (f2) { G.run.fusedSeen = (G.run.fusedSeen || []).concat(f2); G.forkMsg = { text: 'GOLD COMBO: ' + BOON_NAME[f2] + '!', sub: boonText(f2, 1), t: 0 }; sfx('crown'); } }
}
function boonIcon(id) { return SPR['boon_' + id] || (id === 'pop' && SPR.hero_wick_flyc_1); }
function drawBoonArt(id, x, y, s) { // a combo shows both of its halves overlapped until it has its own painting
  const own = SPR['boon_' + id]; if (own || !SIM.COMBOS[id]) { const im = boonIcon(id); if (im) { const h = s * im.height / im.width; ctx.drawImage(im, x - s / 2, y, s, h); } return; }
  SIM.COMBOS[id].forEach((k, j) => { const im = boonIcon(k); if (!im) return; const w = s * 0.72, h = w * im.height / im.width; ctx.save(); ctx.translate(x + (j ? 0.18 : -0.18) * s, y + h / 2 + (j ? 0.08 : 0) * s); ctx.rotate(j ? 0.12 : -0.12); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); });
}
function drawBoonPick(u) {
  const bp = G.boonPick; bp.t += 1 / 60; const a = Math.min(1, bp.t / 0.25); ctx.fillStyle = 'rgba(40,16,40,' + 0.6 * a + ')'; ctx.fillRect(0, 0, W, H);
  outlinedText(bp.src === 'satchel' ? 'THE SATCHEL HOLDS A BOON. PICK ONE' : bp.src === 'pedlar' ? 'THE PEDLAR\'S CARDS. PICK ONE' : 'THE CHEST HOLDS A BOON. PICK ONE', W / 2, H * 0.11, 22 * u, '#f5c542');
  const held = heldBoons();
  const cw = Math.min(210 * u, (W - 60) / 3.3, H * 0.56 / 1.45), ch = cw * 1.45, gap = cw * 0.15, x0 = W / 2 - (cw * 3 + gap * 2) / 2, y0 = Math.max(H * 0.11 + 26 * u, H / 2 - ch / 2 - 18 * u);
  bp.opts.forEach((o, i) => { const id = o.id; const k = clamp((bp.t - i * 0.08) / 0.3, 0, 1); const sel = i === bp.sel; const x = x0 + i * (cw + gap), y = y0 + (1 - k) * 60 * u - (sel ? 10 * u : 0);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate((i - 1) * 0.04 * (1 - k));
    plaque(-cw / 2, -ch / 2, cw, ch, { inner: o.tier === 3 ? '#fff0c4' : sel ? '#fff1d6' : '#f3e3c3' });
    ctx.strokeStyle = TIER_COL[o.tier]; ctx.lineWidth = (o.tier > 1 ? 5 : 3) * u; ctx.strokeRect(-cw / 2 + 6 * u, -ch / 2 + 6 * u, cw - 12 * u, ch - 12 * u);
    if (sel) { ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 4 * u; ctx.strokeRect(-cw / 2 - 3, -ch / 2 - 3, cw + 6, ch + 6); }
    if (o.tier === 3) { const sh = (G.t * 0.6 + i * 0.3) % 1; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-cw / 2 + sh * cw * 2 - cw, 0, -cw / 2 + sh * cw * 2, 0); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.5, 'rgba(255,220,120,0.22)'); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.restore(); }
    drawBoonArt(id, 0, -ch / 2 + cw * 0.14, cw * 0.74);
    if (o.tier > 1) { ctx.fillStyle = TIER_COL[o.tier]; ctx.beginPath(); ctx.roundRect(-cw * 0.26, -ch / 2 - 9 * u, cw * 0.52, 20 * u, 8 * u); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); text(TIER_NAME[o.tier], 0, -ch / 2 + 1 * u, 11 * u, o.tier === 3 ? INK : '#fff8ec'); }
    text(BOON_NAME[id], 0, ch * 0.14, 15 * u, INK, 'center', 800, cw * 0.9);
    const words = boonText(id, o.tier).split(' '); let line = '', ly = ch * 0.25; ctx.font = font(11 * u);
    words.forEach((w2) => { const tst = line ? line + ' ' + w2 : w2; if (ctx.measureText(tst).width > cw * 0.84 && line) { text(line, 0, ly, 11 * u, '#5a3a3a'); ly += 14 * u; line = w2; } else line = tst; }); if (line) text(line, 0, ly, 11 * u, '#5a3a3a');
    const c = comboFor(id, held); if (c) { const cy2 = ch / 2 - 22 * u; ctx.fillStyle = '#3a1f3d'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, cy2 - 10 * u, cw * 0.84, 20 * u, 8 * u); ctx.fill(); text('COMBO: MAKES ' + BOON_NAME[c] + '!', 0, cy2, 10 * u, '#f5c542', 'center', '800', cw * 0.8); }
    ctx.restore(); G.buttons.push({ id: 'boon' + i, x, y, w: cw, h: ch, fn: () => { if (G.boonPick && G.boonPick.sel === i) pickBoon(i); else if (G.boonPick) { G.boonPick.sel = i; sfx('tick'); if (IS_TOUCH) pickBoon(i); } } }); });
  // reroll button (acorns; the price doubles each time)
  const c = rerollCost(), rw = 230 * u, rh = 40 * u, rx = W / 2 - rw / 2, ry = Math.min(H - rh - 30 * u, y0 + ch + 14 * u);
  plaque(rx, ry, rw, rh, { inner: '#fff1d6' }); acornIcon(rx + 24 * u, ry + rh / 2, 11 * u); text('REROLL: ' + c + ' ACORNS', rx + rw / 2 + 10 * u, ry + rh / 2 + 1, 14 * u, INK, 'center', '800', rw - 50 * u);
  G.buttons.push({ id: 'reroll', x: rx, y: ry, w: rw, h: rh, fn: () => rerollBoons() });
  if (bp.msg && G.t - bp.msgT < 1.5) outlinedText(bp.msg, W / 2, ry - 12 * u, 13 * u, '#f5c542');
  text(IS_TOUCH ? 'TAP A CARD' : PAD.used ? 'LEFT / RIGHT, A TO TAKE IT, X TO REROLL' : 'LEFT / RIGHT AND SPACE, R TO REROLL, OR CLICK', W / 2, Math.min(H - 12 * u, ry + rh + 16 * u), 13 * u, '#fff1d6');
}
function onFuse(id) { if (G.replay) return; G.banner = { text: 'GOLD COMBO: ' + BOON_NAME[id] + '!', sub: boonText(id, 1), t: 0.2 }; sfx('crown'); sfx('star'); }
// the boons you hold, as little painted cards under the acorn count
function drawBoonRow(u) {
  const S = G.S; if (!S || !S.boonList.length) return; const seen = {}; const list = S.boonList.filter((id) => { if (seen[id]) return false; seen[id] = 1; return true; });
  const s = 26 * u; list.forEach((id, k) => { const x = 14 + (k % 8) * (s + 4 * u), y = 122 * u + Math.floor(k / 8) * (s * 1.3 + 4 * u) + (S.level.wind ? 64 * u : 0); const gold = !!SIM.COMBOS[id] || (S.boon[id] || 0) >= 3 && !SIM.BOON_STACK[id];
    ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.beginPath(); ctx.roundRect(x, y, s, s * 1.25, 4 * u); ctx.fill(); ctx.strokeStyle = gold ? '#f5c542' : (S.boon[id] || 0) >= 2 && !SIM.BOON_STACK[id] ? '#5f8fd6' : 'rgba(255,241,214,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    drawBoonArt(id, x + s / 2, y + s * 0.12, s * 0.9); });
}

// ---------- foes fight back: one goblin lobs rocks at the heroes waiting on the bank ----------
// v4.9 (Philip 7 Dec): foes don't attack until the second world. River map bridges never get a rock lobber;
// the Gauntlet, Weekly and Quick Play only get one once the river is beaten (the Wend is reached).
const foesFight = (i) => (i >= W0 && i < Q0) || ((special(i) || isQuick(i)) && wendReached());
function setupFoes(S, i) {
  if (G.plain) return; const lv = S.level; const fight = foesFight(i); const deep = lv.area >= 1 || special(i);
  const live = S.foes.map((b) => b.getUserData());
  if (fight && deep && live.length >= 3) { const small = S.foes.filter((b) => { const u = b.getUserData(); return u.t === 'goblin' || u.t === 'imp'; }).sort((a, b) => a.getPosition().x - b.getPosition().x); if (small[0]) small[0].getUserData().lobber = true; }
  const big = S.foes.filter((b) => { const u = b.getUserData(); return (u.t === 'mossback' || u.t === 'troll') && !u.lobber; }).sort((a, b) => b.getUserData().max - a.getUserData().max);
  const elite = i === GAUNTLET && G.run && G.run.node === 'elite';
  if ((deep || elite) && big[0]) big[0].getUserData().satchel = true; else if (elite) { const any = S.foes.filter((b) => !b.getUserData().lobber && b.getUserData().t !== 'tollmaw'); if (any[0]) any[0].getUserData().satchel = true; }
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.t === 'archer') u.lobber = true; }); // map 3: every Goblin Archer shoots at the heroes in the queue
  G.lob = fight ? { n: 0, throws: 0, told: false } : null; G.rock = null;
}
const lobber = () => G.S && G.S.foes.find((b) => { const u = b.getUserData(); return (u.lobber || u.t === 'archer') && !u.dead; });
function lobberTurn() { // called each time a shot ends and the next hero hops up
  const S = G.S; const lb = lobber(); const arch = lb && lb.getUserData().t === 'archer'; if (!lb || G.plain || !G.lob || G.lob.throws >= (arch ? 4 : 2) || S.queue.length < 3) { if (G.lob) G.lob.n = Math.min(G.lob.n, 1); return; }
  G.lob.n++; if (G.lob.n === 1 && !G.lob.told) { G.lob.told = true; G.banner = arch ? { text: 'GOBLIN ARCHERS!', sub: 'KNOCK THEM OUT BEFORE THEY PIN A HERO', t: 0.2 } : { text: 'A GOBLIN IS LOBBING ROCKS!', sub: 'KNOCK HIM OUT BEFORE HE BONKS A HERO', t: 0.2 }; sfx('goblin', lb.getPosition().x); }
  if (G.lob.n >= 2) { const p = lb.getPosition(); G.rock = { t: 0, x0: p.x - 0.3, y0: p.y + lb.getUserData().r + 0.4, arrow: arch }; G.lob.n = 0; G.lob.throws++; sfx('whoosh', p.x); }
}
function updateRock(dt) {
  const R = G.rock; if (!R) return; R.t += dt; const S = G.S; const waiting = S.queue.length - 1; const gx = -3.0 - Math.max(0, waiting - 1) * 0.95; R.x1 = gx; R.y1 = GROUND_Y + 0.5;
  const TT = R.arrow ? 0.75 : 1.1; if (R.t >= TT && !R.hit) { R.hit = true; if (S.queue.length >= 3 && !G.result) { const ty = S.queue.pop(); sfx('stone', gx); sfx('ouch', gx); G.shake = Math.min(1, G.shake + 0.3); popText(gx, GROUND_Y + 1.6, R.arrow ? 'PINNED!' : 'BONK!', true); addFx({ k: 'bonk', x: gx, y: GROUND_Y + 0.5, vx: -3.2, vy: 6, vr: 7, life: 1.6, s: SIM.HERO[ty].r, t2: ty }); G.react = { k: 'cover', t: G.t, until: G.t + 1.2 }; } }
  if (R.t > 1.25) G.rock = null;
}
function drawRock(z) { const R = G.rock; if (!R || R.hit || R.x1 == null) return; const TT = R.arrow ? 0.75 : 1.1, arc = R.arrow ? 2.5 : 7; const k = Math.min(1, R.t / TT); const x = lerp(R.x0, R.x1, k), y = lerp(R.y0, R.y1, k) + Math.sin(k * Math.PI) * arc;
  if (R.arrow && SPR.fx_arrow) { const im = SPR.fx_arrow, w = 1.1 * z, h = w * im.height / im.width; const dx = R.x1 - R.x0, dy = (R.y1 - R.y0) + Math.cos(k * Math.PI) * Math.PI * arc; const [ax, ay] = W2S(x, y); ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(-dy, dx)); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return; } const [sx, sy] = W2S(x, y); const im = SPR.fx_rock || SPR.fx_chip_stone_0; if (!im) return; const s = 0.6 * z; ctx.save(); ctx.translate(sx, sy); ctx.rotate(R.t * 9); ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore(); }
function drawFoeExtras(b, u, x, y, z) { // the rock held up by the lobber, the satchel on the elite
  if ((u.lobber || u.t === 'archer') && G.lob && (G.lob.n >= 1 || (G.rock && G.rock.t < 0.15)) && G.S.state === 'aim') { const im = !SPR['foe_' + u.t + '_throw'] && (SPR.fx_rock || SPR.fx_chip_stone_0); const s = u.r * z * 0.95; const bob = Math.sin(G.t * 8) * 2; if (im) ctx.drawImage(im, x + u.r * z * 0.15 - s / 2, y - u.r * z * 1.55 - s / 2 + bob, s, s); outlinedText('!', x + u.r * z * 0.9, y - u.r * z * 1.5 + bob, Math.max(14, u.r * z * 0.9), '#f5c542'); }
  if (u.satchel) { const im = SPR.satchel || SPR.chest; if (im) { const w = u.r * z * 0.95, h = w * im.height / im.width; ctx.save(); ctx.translate(x - u.r * z * 0.72, y + u.r * z * 0.18); ctx.rotate(Math.sin(G.t * 3 + u.id) * 0.08 - b.getAngle() * 0.5); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); if ((G.t * 0.7 + u.id) % 1 < 0.06) goldStars(b.getPosition().x - u.r * 0.7, b.getPosition().y, 1, 1); } }
}
function lobberPose(u) { if (!(u.lobber || u.t === 'archer') || !G.lob) return null; if (G.rock && G.rock.t < 0.25) return 'laugh'; if (G.lob.n >= 1 && G.S.state === 'aim') return SPR['foe_' + u.t + '_throw'] ? 'throw' : 'taunt_' + (Math.floor(G.t * 4) % 2); return null; }

// ---------- trick shots ----------
const TRICKS = { bank: ['BANK SHOT', 3], long: ['LONG SHOT', 3], sky: ['SKY HIGH', 3], domino: ['DOMINO!', 4], splash: ['SPLASHDOWN', 4], one: ['ONE AND DONE', 6], gasp: ['LAST GASP', 5] };
function shotStart() { const S = G.S; G.shot = { n0: S.n, kos0: S.kills, sc0: S.score, type: S.queue[0], maxY: 0, broken: 0, washed: 0, tricks: [], kos: 0 }; }
function trick(k, x, y) {
  const sh = G.shot; if (!sh || G.replay || G.plain || sh.tricks.includes(k) || sh.tricks.length >= 2) return; sh.tricks.push(k); const T = TRICKS[k];
  G.S.acorns += T[1]; SAVE.tricks[k] = (SAVE.tricks[k] || 0) + 1; save(); bountyAdd('trick', 1);
  G.trickPop = { text: T[0] + '!  +' + T[1], t: 0 }; sfx('star'); sfx('coin', x); goldStars(x, y + 0.5, 4, 3);
}
function shotTick() { const S = G.S, sh = G.shot; if (!sh) return; S.flying.forEach((b) => { sh.maxY = Math.max(sh.maxY, b.getPosition().y); }); }
function shotFoeKO(e) { const S = G.S, sh = G.shot; if (!sh || S.state === 'aim') return; sh.kos++;
  const hs = S.heroes.map((b) => b.getUserData()); if (hs.some((h) => h.bank)) trick('bank', e.x, e.y);
  if (hs.some((h) => h.hitX != null && h.hitX > S.level.right - 6) && S.level.right > 30) trick('long', e.x, e.y);
  if (sh.maxY >= 12.5) trick('sky', e.x, e.y); if (e.how === 'washed') { sh.washed++; if (sh.washed >= 2) trick('splash', e.x, e.y); } }
function shotBreak(e) { const sh = G.shot; if (!sh || e.how === 'sink') return; sh.broken++; if (sh.broken >= 8) trick('domino', e.x, e.y); }
function shotEnd() { // the shot has settled (or the level ended): file it for the replay and mastery
  const S = G.S, sh = G.shot; if (!sh) return; G.shot = null; const kos = S.kills - sh.kos0;
  if (G.rec) G.rec.shots.push({ n0: sh.n0, n1: S.n, kos, sc: S.score - sh.sc0, type: sh.type });
  if (kos && !G.replay && !G.plain) masteryAdd(sh.type, kos);
}
function drawTrickPop(u) { const P = G.trickPop; if (!P) return; P.t += 1 / 60; if (P.t > 1.8) { G.trickPop = null; return; } const k = P.t < 0.15 ? P.t / 0.15 : 1; ctx.globalAlpha = P.t > 1.4 ? (1.8 - P.t) / 0.4 : 1; outlinedText(P.text, W / 2, H * 0.22 - (1 - k) * 20 * u, 24 * u * (0.7 + 0.3 * k), '#f5c542'); ctx.globalAlpha = 1; }

// ---------- hero mastery: knockouts with a hero earn bronze, silver and gold ----------
const MAST_AT = [15, 40, 80];
const MAST_PERK = { bristle: 'SPLITS INTO TWO MORE', cobble: 'AFTERSHOCK: A SECOND QUAKE', puff: 'PUFFS TWICE', wick: 'THE FLARE SCORCHES FOES', thistle: 'ONE MORE SEED-BOMB', burrow: 'A SECOND POP-UP', lily: 'THE TONGUE STINGS HARDER', shellby: 'ROLLS FOR LONGER' };
const mastRank = (h) => { const n = SAVE.mastery[h] || 0; return n >= MAST_AT[2] ? 3 : n >= MAST_AT[1] ? 2 : n >= MAST_AT[0] ? 1 : 0; };
const mastPerkText = (h, r) => r === 1 ? 'HITS 15% HARDER' : r === 2 ? MAST_PERK[h] : 'MASTER: HITS 25% HARDER, GOLDEN TRAIL';
function mastOpts() { const m = {}; Object.keys(SIM.HERO).forEach((h) => { const r = mastRank(h); if (r) m[h] = r; }); return m; }
function masteryAdd(h, n) { const r0 = mastRank(h); SAVE.mastery[h] = (SAVE.mastery[h] || 0) + n; const r1 = mastRank(h); save(); if (r1 > r0) G.mastUp = (G.mastUp || []).concat(SIM.HERO[h].name + ' MASTERY: ' + ['', 'BRONZE', 'SILVER', 'GOLD'][r1] + '! ' + mastPerkText(h, r1)); }
const GOLD_TRAIL = ['rgba(245,197,66,0.8)', '#e8a92a', '#ffe08a'];
function drawMastery() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); dimCover(SPR.cottage, 0.62);
  plaque(W / 2 - 230 * u, 14, 460 * u, 52 * u, { wood: '#6b3f2a' }); text('HERO MASTERY', W / 2, 14 + 26 * u, 22 * u);
  text('KNOCKOUTS WITH A HERO EARN BRONZE (15), SILVER (40) AND GOLD (80)', W / 2, 14 + 68 * u, 12 * u, '#fff1d6', 'center', '800', W - 40);
  const hs = Object.keys(SIM.HERO); const rh = Math.min(84 * u, (H - 150 * u) / hs.length); const w = Math.min(W - 30, 640 * u);
  hs.forEach((h, k) => { const y = 100 * u + k * rh; const r = mastRank(h); const n = SAVE.mastery[h] || 0; plaque(W / 2 - w / 2, y, w, rh - 8 * u, { inner: '#f6ead0' });
    ctx.save(); ctx.translate(W / 2 - w / 2 + 40 * u, y + rh / 2 - 2 * u); drawHero(ctx, h, Math.min(24 * u, rh * 0.3), G.t + k * 0.4, { idle: true }); ctx.restore();
    text(SIM.HERO[h].name, W / 2 - w / 2 + 80 * u, y + rh * 0.3, 16 * u, INK, 'left'); text(n + ' KNOCKOUTS' + (r < 3 ? '   NEXT AT ' + MAST_AT[r] + ': ' + mastPerkText(h, r + 1) : '   ' + mastPerkText(h, 3)), W / 2 - w / 2 + 80 * u, y + rh * 0.58, 11 * u, '#7a3b3b', 'left', '800', w - 160 * u);
    for (let j = 1; j <= 3; j++) { const im = SPR['medal_' + j]; if (!im) continue; const mh = Math.min(34 * u, rh * 0.5), mw = mh * im.width / im.height; ctx.save(); if (r < j) { ctx.globalAlpha = 0.3; ctx.filter = 'grayscale(1)'; } ctx.drawImage(im, W / 2 + w / 2 - (4 - j) * (mw + 6 * u) - 6 * u, y + rh / 2 - mh / 2 - 4 * u, mw, mh); ctx.restore(); } });
  arcadeButton('mastback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => { G.scene = 'cottage'; G.menu = cottageMenu(); sfx('back'); });
}

// ---------- the daily bounty board (in the cottage) ----------
const BOUNTIES = [
  { k: 'goblin', n: 12, text: 'KNOCK OUT 12 GOBLINS', pay: 15, icon: 'foe_goblin_n' }, { k: 'troll', n: 2, text: 'KNOCK OUT 2 TROLLS', pay: 20, icon: 'foe_troll_n' },
  { k: 'by', n: 6, text: 'KNOCK OUT 6 FOES WITH ', pay: 20, hero: true }, { k: 'washed', n: 4, text: 'WASH 4 FOES DOWN THE RIVER', pay: 20, icon: 'foe_goblin_wet' },
  { k: 'kegs', n: 5, text: 'BLOW UP 5 KEGS', pay: 15, icon: 'pc_keg' }, { k: 'chest', n: 2, text: 'OPEN 2 TOLL CHESTS', pay: 15, icon: 'chest' },
  { k: 'trick', n: 3, text: 'LAND 3 TRICK SHOTS', pay: 20, icon: 'stamp_tb' }, { k: 'wins', n: 3, text: 'WIN 3 BRIDGES OR FORTS', pay: 15, icon: 'sign_broken_l' },
  { k: 'stars3', n: 1, text: 'WIN 3 STARS ON A BRIDGE', pay: 20, icon: 'medal_3' }, { k: 'burn', n: 10, text: 'BURN 10 PIECES', pay: 15, icon: 'hero_wick' },
  { k: 'combo', n: 1, text: 'CHAIN A x4 COMBO', pay: 20, icon: 'tr_horn' }, { k: 'freed', n: 1, text: 'FREE A CAGED FRIEND', pay: 20, icon: 'hero_puff_cheer' },
  { k: 'par', n: 1, text: 'BEAT PAR ON A BRIDGE', pay: 20, icon: 'medal_1' }, { k: 'fort', n: 2, text: 'CLEAR 2 GAUNTLET FORTS', pay: 25, icon: 'ic_gauntlet' },
];
function bounties() {
  const day = todayKey(); if (SAVE.bounty && SAVE.bounty.day === day) return SAVE.bounty;
  let st = 0; for (const ch of day) st = (st * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const pool = BOUNTIES.slice(); const list = []; while (list.length < 3) { const b = pool.splice(Math.floor(R() * pool.length), 1)[0]; const it = { k: b.k, n: b.n, have: 0 }; if (b.hero) it.h = ['bristle', 'cobble', 'puff', 'wick'][Math.floor(R() * 4)]; list.push(it); }
  SAVE.bounty = { day, list, bonus: false }; save(); return SAVE.bounty;
}
const bountyDef = (it) => BOUNTIES.find((b) => b.k === it.k);
const bountyText = (it) => bountyDef(it).text + (it.h ? SIM.HERO[it.h].name : '');
function bountyAdd(k, amt, h) {
  if (G.replay || G.plain || !amt) return; const B = bounties(); let changed = false;
  B.list.forEach((it) => { if (it.k !== k || it.have >= it.n || (it.h && it.h !== h)) return; it.have = Math.min(it.n, it.have + amt); changed = true;
    if (it.have >= it.n) { const pay = bountyDef(it).pay; SAVE.acorns = (SAVE.acorns || 0) + pay; G.bountyNotes = (G.bountyNotes || []).concat('BOUNTY DONE: ' + bountyText(it) + '  +' + pay); G.trickPop = { text: 'BOUNTY DONE!  +' + pay, t: 0 }; sfx('crown'); } });
  if (!B.bonus && B.list.every((it) => it.have >= it.n)) { B.bonus = true; SAVE.acorns = (SAVE.acorns || 0) + 25; G.bountyNotes = (G.bountyNotes || []).concat('ALL THREE BOUNTIES DONE: +25 ACORNS'); }
  if (changed) save();
}
function drawBoard() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); dimCover(SPR.cottage, 0.62); const B = bounties();
  plaque(W / 2 - 230 * u, 14, 460 * u, 52 * u, { wood: '#6b3f2a' }); text('THE BOUNTY BOARD', W / 2, 14 + 26 * u, 22 * u);
  text('THREE NEW JOBS EVERY DAY. FINISH ALL THREE FOR 25 MORE ACORNS', W / 2, 14 + 68 * u, 12 * u, '#fff1d6', 'center', '800', W - 40);
  const n = 3; const cw = Math.min(220 * u, (W - 40) / 3.2), ch = Math.min(cw * 1.35, H * 0.52), gap = cw * 0.12, x0 = W / 2 - (cw * n + gap * (n - 1)) / 2, y0 = 100 * u;
  B.list.forEach((it, i) => { const x = x0 + i * (cw + gap), y = y0 + (i === 1 ? 8 * u : 0); const d = bountyDef(it); const done = it.have >= it.n;
    ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate((i - 1) * 0.03); plaque(-cw / 2, -ch / 2, cw, ch, { inner: done ? '#e9f0d0' : '#f6ead0' });
    const im = it.h ? SPR['hero_' + it.h] : SPR[d.icon]; if (im) { const s = Math.min(cw * 0.5, ch * 0.34), h = s * im.height / im.width; ctx.drawImage(im, -s / 2, -ch / 2 + 16 * u, s, Math.min(h, ch * 0.4)); }
    const lines = []; let line = ''; ctx.font = font(13 * u); bountyText(it).split(' ').forEach((w2) => { const t2 = line ? line + ' ' + w2 : w2; if (ctx.measureText(t2).width > cw * 0.84 && line) { lines.push(line); line = w2; } else line = t2; }); lines.push(line);
    lines.forEach((l, j) => text(l, 0, ch * 0.06 + j * 16 * u, 13 * u, INK));
    const bw = cw * 0.76, by = ch * 0.3; ctx.fillStyle = '#c9b9a3'; ctx.fillRect(-bw / 2, by, bw, 10 * u); ctx.fillStyle = done ? '#6f8a3a' : '#e0a83a'; ctx.fillRect(-bw / 2, by, bw * it.have / it.n, 10 * u); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-bw / 2, by, bw, 10 * u);
    const ry = Math.max(by + 30 * u, ch / 2 - 22 * u); text(it.have + ' / ' + it.n, bw / 2, ry + 1, 13 * u, '#7a3b3b', 'right'); acornIcon(-bw / 2 + 10 * u, ry, 10 * u); text('+' + d.pay, -bw / 2 + 24 * u, ry + 1, 14 * u, INK, 'left');
    if (done) outlinedText('DONE!', 0, -ch * 0.06, 26 * u, '#6f8a3a');
    ctx.restore(); });
  const ty = y0 + ch + 30 * u; const tk = Object.keys(TRICKS).map((k) => TRICKS[k][0] + ' ' + (SAVE.tricks[k] || 0));
  text('TRICK SHOTS LANDED', W / 2, ty, 14 * u, '#f5c542'); text(tk.slice(0, 4).join('   '), W / 2, ty + 20 * u, 11 * u, '#fff1d6', 'center', '800', W - 30); text(tk.slice(4).join('   '), W / 2, ty + 36 * u, 11 * u, '#fff1d6', 'center', '800', W - 30);
  arcadeButton('boardback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => { G.scene = 'cottage'; G.menu = cottageMenu(); sfx('back'); });
}

// ---------- the Gauntlet road forks: fort, treasure fort, elite fort, campfire or the pedlar ----------
const NODES = {
  fort: { name: 'A FORT', text: 'AN ORDINARY TOLL FORT', icon: 'foe_goblin_n' },
  chest: { name: 'TREASURE FORT', text: 'TWO TOLL CHESTS: TWO BOON PICKS', icon: 'chest' },
  elite: { name: 'ELITE FORT', text: 'TOUGHER FOES, A RICH SATCHEL AND +15 ACORNS', icon: 'foe_troll_angry' },
  camp: { name: 'CAMPFIRE', text: 'REST UP: TWO MORE HEROES JOIN YOU', icon: 'hero_puff_cheer' },
  pedlar: { name: 'THE PEDLAR', text: 'SPEND ACORNS ON HEROES AND BOON CARDS', icon: 'shop' },
};
function openFork(used) {
  used = used || []; const pool = ['chest', 'elite', 'camp', 'pedlar'].filter((k) => !used.includes(k) && !(k === 'pedlar' && (SAVE.acorns || 0) < 15)); const pick = [];
  while (pick.length < 2 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  pick.splice(Math.floor(Math.random() * (pick.length + 1)), 0, 'fort'); if (used.includes('camp') || used.includes('pedlar')) { const i2 = pick.findIndex((k) => k === 'camp' || k === 'pedlar'); if (i2 >= 0 && pick.filter((k) => k === 'fort' || k === 'chest' || k === 'elite').length < 2) pick[i2] = !pick.includes('chest') ? 'chest' : 'elite'; }
  G.fork = { opts: pick, sel: 0, used, t: 0, ped: false }; G.scene = 'fork'; G.menu = null; G.result = null; G.S = null; sfx('tick'); musicPlay('map');
}
function forkGo(k) {
  const R = G.run; const F = G.fork;
  if (k === 'camp') { const pool = heroPool(); for (let n = 0; n < 2; n++) R.heroes.push(pool[Math.floor(Math.random() * pool.length)]); sfx('chime'); sfx('hop'); G.forkMsg = { text: 'THE CAMPFIRE', sub: 'TWO MORE HEROES JOIN YOU', t: 0 }; openFork(F.used.concat('camp')); return; }
  if (k === 'pedlar') { F.ped = true; G.menu = ['SPARE HERO  15 ACORNS', 'BOON CARD  25 ACORNS', 'MOVE ON']; G.sel = 0; sfx('tick'); return; }
  R.node = k; G.gauntletLevel = makeGauntletLevel(); sfx('chime'); startLevel(GAUNTLET, R.heroes.slice());
}
function forkPick(item) {
  const R = G.run; if (item === 'MOVE ON') { openFork(G.fork.used.concat('pedlar')); return; }
  const cost = item.startsWith('SPARE') ? 15 : 25; if ((SAVE.acorns || 0) < cost) { sfx('back'); G.forkMsg = { text: 'NOT ENOUGH ACORNS', sub: 'YOU HAVE ' + (SAVE.acorns || 0), t: 0 }; return; }
  SAVE.acorns -= cost; save(); sfx('coin');
  if (cost === 15) { const pool = heroPool(); R.heroes.push(pool[Math.floor(Math.random() * pool.length)]); G.forkMsg = { text: 'A SPARE HERO JOINS', sub: 'HEROES: ' + R.heroes.length, t: 0 }; }
  else openBoonPick('pedlar');
}
function forkPress(btn) {
  const F = G.fork; if (G.boonPick) { if (btn === 'left') { G.boonPick.sel = (G.boonPick.sel + 2) % 3; sfx('tick'); } else if (btn === 'right') { G.boonPick.sel = (G.boonPick.sel + 1) % 3; sfx('tick'); } else if (btn === 'a') pickBoon(G.boonPick.sel); else if (btn === 'x') rerollBoons(); return; }
  if (F.ped) return menuPress(btn);
  if (btn === 'left' || btn === 'up') { F.sel = (F.sel + F.opts.length - 1) % F.opts.length; sfx('tick'); }
  else if (btn === 'right' || btn === 'down') { F.sel = (F.sel + 1) % F.opts.length; sfx('tick'); }
  else if (btn === 'a') forkGo(F.opts[F.sel]);
  else if (btn === 'b' || btn === 'start') { G.fork = null; toMap(); sfx('back'); }
}
function drawFork() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700)); const F = G.fork; const R = G.run; F.t += 1 / 60; dimCover(SPR.map, 0.6);
  plaque(W / 2 - 250 * u, 14, 500 * u, 58 * u, { wood: '#6b3f2a' }); text('THE ROAD FORKS', W / 2, 14 + 22 * u, 24 * u); text('GAUNTLET: ' + R.k + ' FORT' + (R.k === 1 ? '' : 'S') + ' BROKEN   HEROES: ' + R.heroes.length + '   BOONS: ' + (R.boons || []).length, W / 2, 14 + 46 * u, 12 * u, '#7a3b3b', 'center', '800', 480 * u);
  // the team you carry on with
  const hs = R.heroes.slice(0, 12); hs.forEach((h, j) => { ctx.save(); ctx.translate(W / 2 + (j - (hs.length - 1) / 2) * 34 * u, 100 * u); drawHero(ctx, h, 13 * u, G.t + j * 0.3, { idle: true }); ctx.restore(); });
  const n = F.opts.length; const cw = Math.min(200 * u, (W - 50) / (n + 0.4)), ch = Math.min(cw * 1.4, H * 0.5), gap = cw * 0.14, x0 = W / 2 - (cw * n + gap * (n - 1)) / 2, y0 = Math.max(128 * u, H * 0.5 - ch / 2);
  F.opts.forEach((k, i) => { const N = NODES[k]; const sel = i === F.sel && !F.ped; const kk = clamp((F.t - i * 0.08) / 0.3, 0, 1); const x = x0 + i * (cw + gap), y = y0 + (1 - kk) * 40 * u - (sel ? 10 * u : 0);
    ctx.save(); ctx.globalAlpha = kk; plaque(x, y, cw, ch, { inner: sel ? '#fff1d6' : '#f3e3c3', sel });
    const im = SPR['node_' + k] || SPR[N.icon]; if (im) { const s = Math.min(cw * 0.66, ch * 0.42 * im.width / im.height), h = s * im.height / im.width; ctx.drawImage(im, x + cw / 2 - s / 2, y + ch * 0.08 + (ch * 0.42 - h) / 2, s, h); }
    text(N.name, x + cw / 2, y + ch * 0.6, 15 * u, INK, 'center', '800', cw * 0.9); let line = '', ly = y + ch * 0.72; ctx.font = font(11 * u);
    N.text.split(' ').forEach((w2) => { const t2 = line ? line + ' ' + w2 : w2; if (ctx.measureText(t2).width > cw * 0.84 && line) { text(line, x + cw / 2, ly, 11 * u, '#5a3a3a'); ly += 14 * u; line = w2; } else line = t2; }); if (line) text(line, x + cw / 2, ly, 11 * u, '#5a3a3a');
    ctx.restore(); G.buttons.push({ id: 'node' + i, x, y, w: cw, h: ch, fn: () => { if (G.fork.ped || G.boonPick) return; if (G.fork.sel === i || IS_TOUCH) forkGo(k); else { G.fork.sel = i; sfx('tick'); } } }); });
  text(IS_TOUCH ? 'TAP A ROAD' : PAD.used ? 'LEFT / RIGHT, A TO TAKE THAT ROAD, B TO END THE RUN' : 'LEFT / RIGHT AND SPACE, OR CLICK. ESC ENDS THE RUN', W / 2, Math.min(H - 14 * u, y0 + ch + 24 * u), 13 * u, '#fff1d6');
  if (G.forkMsg) { const M = G.forkMsg; M.t += 1 / 60; if (M.t > 2.6) G.forkMsg = null; else { ctx.globalAlpha = Math.min(1, M.t * 4, (2.6 - M.t) * 2); plaque(W / 2 - 220 * u, H * 0.3 - 40 * u, 440 * u, 80 * u); text(M.text, W / 2, H * 0.3 - 8 * u, 22 * u); text(M.sub, W / 2, H * 0.3 + 20 * u, 13 * u, '#7a3b3b', 'center', '800', 420 * u); ctx.globalAlpha = 1; } }
  if (F.ped && !G.boonPick) { ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.fillRect(0, 0, W, H); const im = SPR.shop; let top = H * 0.36; if (im) { const h = Math.min(H * 0.28, 220 * u), w = h * im.width / im.height; ctx.drawImage(im, W / 2 - w / 2, H * 0.04, w, h); top = H * 0.04 + h + 70 * u; }
    acornIcon(W / 2 - 60 * u, top - 50 * u, 14 * u); outlinedText(String(SAVE.acorns || 0) + ' ACORNS', W / 2 - 40 * u, top - 49 * u, 17 * u, '#fff8ec', 'left'); drawMenu(G.menu, W / 2, top, u * 0.9); }
  if (G.boonPick) drawBoonPick(u);
  arcadeButton('forkback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => { if (G.fork && G.fork.ped) { G.fork.ped = false; G.menu = null; } else forkPress('b'); });
}

// ---------- Tollmaw's revenge: now and then the trolls retake a bridge you have broken ----------
function maybeRetake(i) {
  if (SAVE.retaken || special(i)) return; const beaten = LEVELS.map((l, j) => j).filter((j) => (SAVE.stars[j] || 0) > 0 && j !== i);
  if (beaten.length < 3 || Math.random() > 0.3) return; const j = beaten[Math.floor(Math.random() * beaten.length)]; SAVE.retaken = { i: j }; G.retakeMsg = { i: j, t: 0 };
}
const isRetaken = (i) => SAVE.retaken && SAVE.retaken.i === i;
function drawRetaken(p, i, u, r) { if (!isRetaken(i)) return; const pk = (G.t * 0.9) % 1; ctx.strokeStyle = 'rgba(200,60,40,' + (1 - pk) * 0.9 + ')'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 0.3, r * (1.2 + pk * 0.6), r * (0.6 + pk * 0.3), 0, 0, 7); ctx.stroke();
  const im = SPR.map_maw_0 || SPR.foe_troll_angry; if (im) { const h = r * 1.5, w = h * im.width / im.height, hop = Math.abs(Math.sin(G.t * 4)) * 4 * u; ctx.drawImage(im, p[0] + r * 0.3, p[1] - r * 1.7 - hop, w, h); } outlinedText('RETAKEN!', p[0], p[1] - r * 1.9, 12 * u, '#ffb59a'); }
function drawRetakeMsg(u) { const M = G.retakeMsg; if (!M) return; M.t += 1 / 60; if (M.t > 4) { G.retakeMsg = null; return; } ctx.globalAlpha = Math.min(1, M.t * 3, (4 - M.t) * 2); plaque(W / 2 - 250 * u, H * 0.22, 500 * u, 64 * u, { inner: '#fff1d6' }); text('THE TROLLS RETOOK ' + LEVELS[M.i].name.toUpperCase() + '!', W / 2, H * 0.22 + 22 * u, 17 * u, '#a0452e', 'center', '800', 480 * u); text('WIN IT BACK FOR DOUBLE ACORNS', W / 2, H * 0.22 + 46 * u, 12 * u, INK); ctx.globalAlpha = 1; }

// ---------- the best shot of the bridge, replayed: the run is played again from the start, step for step ----------
function recLog(e) { if (G.rec && G.S && !G.replay) G.rec.log.push(Object.assign({ n: G.S.n }, e)); }
function bestShot() { if (!G.rec) return null; let best = null; G.rec.shots.forEach((s) => { if (s.kos > 0 && (!best || s.kos > best.kos || (s.kos === best.kos && s.sc > best.sc))) best = s; }); return best; }
function startReplay() {
  const sh = bestShot(); if (!sh || !G.rec) return; const S2 = SIM.create(G.rec.lv, G.rec.opts); const real = G.S;
  G.rp = { S2, real, sh, li: 0, ff: true, end: sh.n1 + 75, acc: 0, fx: G.fx, trail: G.trail, last: G.lastShotTrail }; G.scene = 'replay'; G.replay = true; G.menu = null;
}
function rpApply(S2) { const L = G.rec.log; const R = G.rp; while (R.li < L.length && L[R.li].n === S2.n) { const e = L[R.li++];
  if (e.a === 'L') { S2.queue.unshift(e.type); SIM.launch(S2, e.v); } else if (e.a === 'P') SIM.ability(S2); else if (e.a === 'R') SIM.rebuildOne(S2); else if (e.a === 'B') SIM.applyBoon(S2, e.id, false, e.tier); } }
function updateReplay(dt) {
  const R = G.rp; if (!R) return; const S2 = R.S2;
  if (R.ff) { for (let i = 0; i < 600 && S2.n < R.sh.n0; i++) { rpApply(S2); SIM.step(S2); S2.events.length = 0; }
    if (S2.n >= R.sh.n0) { R.ff = false; R.k0 = S2.kills; G.S = S2; G.fx = []; G.trail = []; G.lastShotTrail = []; G.slow = 0; G.zoomK = 1; G.focus = null; } return; }
  R.acc += 0.75; while (R.acc >= 1) { R.acc -= 1; rpApply(S2); SIM.step(S2); } handleEvents(); updateFx(dt);
  if (S2.flying[0]) { const p = S2.flying[0].getPosition(); const l = G.trail[G.trail.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 0.7) G.trail.push([p.x, p.y]); }
  updateCamera(dt); if (S2.n >= R.end) endReplay();
}
function endReplay() { const R = G.rp; if (!R) return; G.lastReplay = { kos: R.S2.kills - (R.k0 || 0), want: R.sh.kos }; G.S = R.real; G.fx = R.fx; G.trail = R.trail; G.lastShotTrail = R.last; G.rp = null; G.replay = false; G.scene = 'play'; G.menu = (G.resultMenu || ['RIVER MAP']).slice(); G.sel = 0; }
function drawReplayHUD(u) {
  const R = G.rp; const bar = Math.min(60 * u, H * 0.1); ctx.fillStyle = '#140a14'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  if (R && R.ff) { ctx.fillStyle = 'rgba(20,10,20,0.7)'; ctx.fillRect(0, 0, W, H); outlinedText('WINDING BACK THE FILM...', W / 2, H / 2, 22 * u, '#fff1d6'); return; }
  outlinedText('BEST SHOT', 20 * u, bar / 2, 20 * u, '#f5c542', 'left'); if (R) text(R.sh.kos + ' KNOCKOUT' + (R.sh.kos > 1 ? 'S' : '') + '   +' + R.sh.sc.toLocaleString('en-GB'), W / 2, H - bar / 2, 16 * u, '#fff1d6');
  if (Math.sin(G.t * 5) > 0) { ctx.fillStyle = '#c8452e'; ctx.beginPath(); ctx.arc(W - 120 * u, bar / 2, 7 * u, 0, 7); ctx.fill(); } text('REPLAY', W - 106 * u, bar / 2 + 1, 15 * u, '#fff1d6', 'left');
  G.buttons.push({ id: 'rpskip', x: 0, y: 0, w: W, h: H, fn: () => endReplay() });
}

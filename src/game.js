// TOLL BREAKERS - the game: scenes, camera, input (touch, mouse, keyboard, pad, Xbox Edge), drawing, effects, saves.
'use strict';
const VERSION = 'v1';
const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const IS_XBOX = /Xbox/i.test(navigator.userAgent);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// ---------- save ----------
const SAVE_KEY = 'tollbreakers_v1';
let SAVE = { stars: [], best: [], sound: true, music: true };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* first run */ }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* private mode */ } }
const unlocked = (i) => params.has('all') || i === 0 || (SAVE.stars[i - 1] || 0) > 0;

// ---------- game state ----------
const G = {
  scene: 'title', t: 0, li: 0, S: null, cam: { x: 0, z: 30, yb: -3, tx: 0 }, viewW: 40, VH: 22,
  aim: { ang: 30, pow: 0.85, drag: false, sx: 0, sy: 0, pull: null }, fx: [], shake: 0, look: false,
  menu: null, sel: 0, mapSel: 0, result: null, endT: 0, hop: 0, lastShotTrail: [], trail: [], banner: null, hint: 0,
  backdrops: {}, grain: null, vign: null, buttons: [], pressed: null,
};
window.__tb = { G, SIM, LEVELS };

// ---------- sizing ----------
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  G.vign = null; G.backdrops = {}; if (G.S) fitCamera(true);
}
window.addEventListener('resize', resize);

// ---------- level flow ----------
function startLevel(i) {
  G.li = i; const lv = LEVELS[i]; G.S = SIM.create(lv); G.scene = 'play'; G.fx = []; G.trail = []; G.lastShotTrail = [];
  G.result = null; G.endT = 0; G.look = false; G.hop = 1; G.aim.drag = false; G.aim.pull = null; G.aim.ang = 30; G.aim.pow = 0.85;
  fitCamera(true); G.cam.x = G.camMax; G.introT = 1.6; // start looking at the fort, then glide back to the sling
  G.banner = { text: lv.name.toUpperCase(), sub: 'BRIDGE ' + (lv.area + 1) + '-' + (i % 3 + 1), t: 0 };
  G.hint = lv.tip ? 7 : 0; musicStart(lv.area); if (MUS.theme !== lv.area) MUS.theme = lv.area;
}
function fitCamera(snap) {
  const lv = LEVELS[G.li]; const span = lv.right - lv.left;
  const VH = clamp(Math.min(H / 52, (span + 2) / (W / H)), 10.5, 15); // close enough to see faces; the camera pans to the fort
  G.VH = VH; G.cam.z = H / VH; G.cam.yb = -VH * 0.14; G.viewW = W / G.cam.z;
  G.camMin = lv.left; G.camMax = Math.max(lv.left, lv.right - G.viewW);
  if (snap) G.cam.x = G.camMin;
}
const W2S = (x, y) => [(x - G.cam.x) * G.cam.z, H - (y - G.cam.yb) * G.cam.z];
const S2W = (sx, sy) => [sx / G.cam.z + G.cam.x, (H - sy) / G.cam.z + G.cam.yb];

function aimPull() { // pull vector (from rest point back to the pouch) from angle + power
  if (G.aim.pull) return G.aim.pull; if (!G.kbAim) return { x: 0, y: 0 }; const a = G.aim.ang * Math.PI / 180, l = G.aim.pow * SIM.SLING.maxPull; return { x: -Math.cos(a) * l, y: -Math.sin(a) * l };
}
function canAim() { return G.scene === 'play' && G.S && G.S.state === 'aim' && G.S.queue.length && G.hop <= 0 && !G.result && G.introT <= 0; }
function fire() {
  if (!canAim()) return; const p = aimPull(); const l = Math.hypot(p.x, p.y); if (l < 0.45) { G.aim.pull = null; return; }
  const v = SIM.launchVel(p); SIM.launch(G.S, v); G.aim.pull = null; G.hint = Math.min(G.hint, 0.5); G.aim.drag = false; G.lastShotTrail = G.trail; G.trail = []; G.look = false; G.flyT = 0;
}
function usePower() { if (G.S && G.S.state === 'fly' && SIM.ability(G.S)) return true; return false; }

function updatePlay(dt) {
  const S = G.S; if (!S) return;
  if (G.introT > 0) { G.introT -= dt; }
  if (G.hop > 0) G.hop -= dt * 2.2;
  if (!G.result) {
    if (G.autoPower != null && S.state === 'fly' && S.t >= G.autoPower) { G.autoPower = null; usePower(); }
    if (!SIM.idle(S)) { SIM.step(S, 1 / 60); if (dt > 1 / 40 && S.state !== 'aim') SIM.step(S, 1 / 60); } // catch up a little on slow frames
    if (S.state === 'fly') { G.flyT = (G.flyT || 0) + 1 / 60; if (G.flyT >= 14) S.state = 'settle'; }
    const left = SIM.foesLeft(S);
    if (!left) { G.endT += dt; if (G.endT > 1.4) endLevel(true); }
    else if (S.state === 'settle') {
      if (!S.queue.length) { G.endT += dt; if (G.endT > 1.2) endLevel(false); }
      else { S.state = 'aim'; G.hop = 1; sfx('hop'); }
    }
  }
  handleEvents();
  // trail of the hero in flight
  if (S.flying[0]) { const p = S.flying[0].getPosition(); const l = G.trail[G.trail.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 0.7) G.trail.push([p.x, p.y]); }
  // fire crackle
  if (S.pieces.some((b) => b.getUserData().fire) && Math.random() < 0.3) sfx('fire', G.cam.x + G.viewW * 0.7);
  updateCamera(dt);
}
function updateCamera(dt) {
  const S = G.S; let tx = G.camMin;
  if (G.introT > 0) tx = G.introT > 0.9 ? G.camMax : lerp(G.camMin, G.camMax, ease(G.introT / 0.9));
  else if (G.look) tx = G.camMax;
  else if (S.state === 'fly' && S.flying[0]) tx = S.flying[0].getPosition().x - G.viewW * 0.4;
  else if (S.state === 'fly' || G.result || !S.queue.length) tx = G.camMax;
  G.cam.x = lerp(G.cam.x, clamp(tx, G.camMin, G.camMax), G.introT > 0 ? 1 : Math.min(1, dt * 3.2));
  AU.camX = G.cam.x; AU.viewW = G.viewW;
  G.shake = Math.max(0, G.shake - dt * 2.5);
}
function endLevel(won) {
  if (G.result) return; const S = G.S; const spare = S.queue.length;
  let stars = 0, bonus = 0;
  if (won) { bonus = spare * 10000; S.score += bonus; stars = spare >= 2 ? 3 : spare === 1 ? 2 : 1; SAVE.stars[G.li] = Math.max(SAVE.stars[G.li] || 0, stars); SAVE.best[G.li] = Math.max(SAVE.best[G.li] || 0, S.score); save(); sfx('win'); }
  else sfx('lose');
  G.result = { won, stars, bonus, t: 0, score: S.score, shown: 0 };
  G.menu = won ? (G.li < LEVELS.length - 1 ? ['NEXT BRIDGE', 'TRY AGAIN', 'RIVER MAP'] : ['RIVER MAP', 'TRY AGAIN']) : ['TRY AGAIN', 'RIVER MAP'];
  G.sel = 0;
}

// ---------- effects ----------
const CHIP_COL = { wood: ['#b8763d', '#8a5530'], stone: ['#a9a6b0', '#77738a'], reed: ['#b8b45a', '#8f8a3a'], keg: ['#a0452e', '#5a5a66'], foe: ['#f5c542'] };
function addFx(f) { if (G.fx.length < 400) G.fx.push(Object.assign({ t: 0, vx: 0, vy: 0, rot: 0, vr: 0 }, f)); }
function goldStars(x, y, n, spread) { for (let i = 0; i < n; i++) addFx({ k: 'star', x, y, vx: (Math.random() - 0.5) * spread, vy: 2 + Math.random() * spread, life: 0.6 + Math.random() * 0.3, s: 0.16 + Math.random() * 0.1, vr: (Math.random() - 0.5) * 10 }); }
function popText(x, y, text, big) { addFx({ k: 'text', x, y, vy: 1.2, life: 1.1, text, big }); }
function handleEvents() {
  const S = G.S; const evs = S.events.splice(0);
  evs.forEach((e) => {
    if (e.e === 'hit') {
      if (e.foe) sfx(e.foe === 'troll' || e.foe === 'tollmaw' || e.foe === 'mossback' ? 'grunt' : 'ouch', e.x); else sfx(e.m === 'stone' ? 'stone' : e.m === 'reed' ? 'reed' : 'wood', e.x, e.k);
      if (e.k > 3) goldStars(e.x, e.y, Math.min(3, 1 + Math.floor(e.k / 6)), 3);
    } else if (e.e === 'break') {
      sfx(e.m === 'stone' ? 'crumble' : e.m === 'reed' ? 'reed' : 'crack', e.x, 8);
      const cols = CHIP_COL[e.m]; const n = Math.min(12, 4 + Math.round((e.hw * e.hh) * 10));
      for (let i = 0; i < n; i++) addFx({ k: 'chip', x: e.x + (Math.random() - 0.5) * e.hw * 2, y: e.y + (Math.random() - 0.5) * e.hh * 2, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 5, life: 1.2, s: 0.08 + Math.random() * 0.14, col: cols[i % cols.length], vr: (Math.random() - 0.5) * 12, g: true });
      if (e.m === 'stone') for (let i = 0; i < 3; i++) addFx({ k: 'smoke', x: e.x, y: e.y, vx: (Math.random() - 0.5), vy: 0.6, life: 0.9, s: 0.4 + Math.random() * 0.3, col: '#c9c2d6' });
      popText(e.x, e.y + 0.3, '+' + SIM.MAT[e.m].score, false);
    } else if (e.e === 'foe') {
      sfx(e.t === 'imp' ? 'imp' : e.t === 'goblin' ? 'goblin' : 'troll', e.x); sfx('poof', e.x);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; addFx({ k: 'smoke', x: e.x + Math.cos(a) * e.r * 0.5, y: e.y + Math.sin(a) * e.r * 0.5, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 + 0.5, life: 0.8, s: e.r * 0.6 + Math.random() * 0.2, col: '#b9a9c9' }); }
      goldStars(e.x, e.y, 5, 4); popText(e.x, e.y + e.r + 0.4, '+' + SIM.FOE[e.t].score, true);
      addFx({ k: 'pop', x: e.x, y: e.y, life: 0.35, s: e.r, t2: e.t });
    } else if (e.e === 'blast') {
      if (e.why === 'keg') {
        sfx('boom', e.x); G.shake = Math.min(1, G.shake + 0.7);
        addFx({ k: 'burst', x: e.x, y: e.y, life: 0.45, s: e.rad });
        for (let i = 0; i < 9; i++) { const a = Math.random() * Math.PI * 2; addFx({ k: 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 + 1, life: 1.3, s: 0.6 + Math.random() * 0.6, col: '#6e5a73' }); }
        goldStars(e.x, e.y, 4, 6);
      } else { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; addFx({ k: 'smoke', x: e.x + Math.cos(a), y: e.y + Math.sin(a), vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 0.7, s: 0.6, col: '#fff7ee' }); } }
    } else if (e.e === 'launch') { sfx('twang'); sfx('whoosh'); }
    else if (e.e === 'power') {
      sfx({ bristle: 'split', cobble: 'drop', puff: 'puff', wick: 'flare' }[e.type], e.x); goldStars(e.x, e.y, 3, 3);
      if (e.type === 'wick') addFx({ k: 'glow', x: e.x, y: e.y, life: 0.6, s: 3.2 });
    } else if (e.e === 'gone') { for (let i = 0; i < 3; i++) addFx({ k: 'smoke', x: e.x, y: e.y + 0.3, vx: (Math.random() - 0.5), vy: 0.8, life: 0.6, s: 0.3, col: '#efe4f0' }); }
  });
}
function updateFx(dt) {
  G.fx = G.fx.filter((f) => {
    f.t += dt; if (f.t > f.life) return false;
    f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    if (f.k === 'star') { f.vy -= 9 * dt; f.vx *= 0.98; }
    if (f.g) { f.vy -= 14 * dt; if (f.y < 0.05 && f.vy < 0) { f.vy *= -0.3; f.vx *= 0.6; f.y = 0.05; } }
    if (f.k === 'smoke') { f.vx *= 0.94; f.vy = f.vy * 0.94 + 0.4 * dt; }
    return true;
  });
}

// ---------- input ----------
const KEYS = {}; const PAD = { prev: {}, ax: 0, ay: 0 };
const ACT = { up: ['ArrowUp', 'KeyW', 'GamepadDPadUp'], down: ['ArrowDown', 'KeyS', 'GamepadDPadDown'], left: ['ArrowLeft', 'KeyA', 'GamepadDPadLeft'], right: ['ArrowRight', 'KeyD', 'GamepadDPadRight'] };
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { /* not Edge */ }
function keyName(e) { return e.code && e.code !== 'Unidentified' ? e.code : e.key; }
function anyKey(list) { return list.some((k) => KEYS[k]); }
window.addEventListener('keydown', (e) => {
  audioInit(); const k = keyName(e); const key = e.key;
  if (/^Gamepad/.test(key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) e.preventDefault();
  if (KEYS[k] || KEYS[key]) return; KEYS[k] = KEYS[key] = true;
  if (key === 'GamepadA' || k === 'Space' || k === 'Enter') press('a');
  else if (key === 'GamepadB' || k === 'Escape' || k === 'Backspace') press('b');
  else if (key === 'GamepadMenu' || k === 'KeyP') press('start');
  else if (key === 'GamepadX' || k === 'KeyR') press('x');
  else if (key === 'GamepadY' || k === 'KeyZ' || k === 'Tab') press('y');
  else if (k === 'KeyM') { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }
  else if (ACT.up.includes(k) || ACT.up.includes(key)) press('up');
  else if (ACT.down.includes(k) || ACT.down.includes(key)) press('down');
  else if (ACT.left.includes(k) || ACT.left.includes(key)) press('left');
  else if (ACT.right.includes(k) || ACT.right.includes(key)) press('right');
});
window.addEventListener('keyup', (e) => { KEYS[keyName(e)] = false; KEYS[e.key] = false; });
// B on Xbox would leave the page: keep a spare history entry there
if (IS_XBOX) { history.pushState({ tb: 1 }, ''); window.addEventListener('popstate', () => { history.pushState({ tb: 1 }, ''); press('b'); }); document.body.classList.add('xbox'); }

function pollPad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (const q of pads) if (q && q.connected) { p = q; break; }
  if (!p) { PAD.ax = PAD.ay = 0; return; }
  const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const map = { a: 0, b: 1, x: 2, y: 3, start: 9, back: 8, up: 12, down: 13, left: 14, right: 15 };
  for (const n in map) { const v = b(map[n]); if (v && !PAD.prev[n]) { audioInit(); press(n === 'back' ? 'y' : n); } PAD.prev[n] = v; }
  const ax = Math.abs(p.axes[0]) > 0.25 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.25 ? p.axes[1] : 0; PAD.ax = ax; PAD.ay = ay;
  // stick as menu arrows
  const dir = Math.abs(ax) > 0.6 ? (ax > 0 ? 'right' : 'left') : Math.abs(ay) > 0.6 ? (ay > 0 ? 'down' : 'up') : null;
  if (dir !== PAD.stickDir) { if (dir && G.scene !== 'play') press(dir); if (dir && G.scene === 'play' && (G.result || G.paused)) press(dir); PAD.stickDir = dir; }
}
function aimHeld(dt) { // keyboard / pad / stick fine aiming
  if (!canAim() || G.aim.drag) return; let da = 0, dp = 0;
  if (anyKey(ACT.up)) da += 1; if (anyKey(ACT.down)) da -= 1; if (anyKey(ACT.left)) dp += 1; if (anyKey(ACT.right)) dp -= 1;
  da -= PAD.ay * 1.0; dp -= PAD.ax * 1.0;
  if (da || dp) { G.aim.pull = null; G.kbAim = true; G.aim.ang = clamp(G.aim.ang + da * 40 * dt, -10, 85); G.aim.pow = clamp(G.aim.pow + dp * 0.6 * dt, 0.25, 1); G.aimMoved = (G.aimMoved || 0) + dt; if (G.aimMoved > 0.12) { G.aimMoved = 0; sfx('stretch'); } }
}
function press(btn) {
  if (G.scene === 'title') { if (!G.menu) { titleMenu(); sfx('tick'); if (!MUS.on) musicStart(0); return; } return menuPress(btn); }
  if (G.scene === 'map') return mapPress(btn);
  if (G.scene === 'play') {
    if (G.result || G.paused) return menuPress(btn);
    if (btn === 'a') { if (G.S.state === 'fly') usePower(); else if (!G.kbAim && !G.aim.drag) { G.kbAim = true; sfx('stretch'); } else fire(); }
    else if (btn === 'b' || btn === 'start') { G.paused = true; G.menu = ['CARRY ON', 'START AGAIN', 'RIVER MAP', soundLabel(), musicLabel()]; G.sel = 0; sfx('tick'); }
    else if (btn === 'x') { startLevel(G.li); sfx('chime'); }
    else if (btn === 'y') { G.look = !G.look; sfx('tick'); }
  }
}
const soundLabel = () => 'SOUND: ' + (SAVE.sound ? 'ON' : 'OFF');
const musicLabel = () => 'MUSIC: ' + (SAVE.music ? 'ON' : 'OFF');
function menuPress(btn) {
  if (!G.menu) return;
  if (btn === 'up' || btn === 'left') { G.sel = (G.sel + G.menu.length - 1) % G.menu.length; sfx('tick'); }
  else if (btn === 'down' || btn === 'right') { G.sel = (G.sel + 1) % G.menu.length; sfx('tick'); }
  else if (btn === 'a') menuPick(G.menu[G.sel]);
  else if (btn === 'b' || btn === 'start') { if (G.paused) { G.paused = false; G.menu = null; sfx('back'); } else if (G.scene === 'play' && G.result) menuPick('RIVER MAP'); }
}
function menuPick(item) {
  if (item.startsWith('SOUND')) { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); G.menu[G.sel] = soundLabel(); sfx('tick'); return; }
  if (item.startsWith('MUSIC')) { SAVE.music = !SAVE.music; AU.musicOn = SAVE.music; save(); G.menu[G.sel] = musicLabel(); sfx('tick'); return; }
  sfx('chime');
  if (item === 'PLAY') { G.scene = 'map'; G.mapSel = Math.min(LEVELS.length - 1, firstOpen()); G.menu = null; musicStart(0); }
  else if (item === 'CARRY ON') { G.paused = false; G.menu = null; }
  else if (item === 'START AGAIN' || item === 'TRY AGAIN') { G.paused = false; G.menu = null; startLevel(G.li); }
  else if (item === 'RIVER MAP') { G.paused = false; G.menu = null; G.scene = 'map'; G.mapSel = G.li; G.S = null; }
  else if (item === 'NEXT BRIDGE') { G.menu = null; startLevel(G.li + 1); }
}
function firstOpen() { for (let i = 0; i < LEVELS.length; i++) if (!(SAVE.stars[i] > 0)) return i; return LEVELS.length - 1; }
function mapPress(btn) {
  if (btn === 'left' || btn === 'up') { if (G.mapSel > 0) { G.mapSel--; sfx('tick'); } }
  else if (btn === 'right' || btn === 'down') { if (G.mapSel < LEVELS.length - 1 && unlocked(G.mapSel + 1)) { G.mapSel++; sfx('tick'); } }
  else if (btn === 'a') { if (unlocked(G.mapSel)) { sfx('chime'); startLevel(G.mapSel); } }
  else if (btn === 'b') { G.scene = 'title'; titleMenu(); sfx('back'); }
}
function titleMenu() { G.menu = ['PLAY', soundLabel(), musicLabel()]; G.sel = 0; }

// pointer
const PTR = { down: false, id: null };
function hitButton(x, y) { for (let i = G.buttons.length - 1; i >= 0; i--) { const b = G.buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
cv.addEventListener('pointerdown', (e) => {
  audioInit(); if (!MUS.on && AU.ready) musicStart(G.S ? LEVELS[G.li].area : 0);
  const x = e.clientX, y = e.clientY; const b = hitButton(x, y);
  if (b) { G.pressed = b; b.fn(); return; }
  if (G.scene === 'title') { if (!G.menu) titleMenu(); return; }
  if (G.scene !== 'play' || G.paused || G.result) return;
  if (G.S.state === 'fly') { usePower(); return; }
  if (canAim()) { PTR.down = true; PTR.id = e.pointerId; cv.setPointerCapture(e.pointerId); G.aim.drag = true; const w = S2W(x, y); G.aim.sx = w[0]; G.aim.sy = w[1]; G.aim.pull = { x: 0, y: 0 }; }
});
cv.addEventListener('pointermove', (e) => {
  if (!PTR.down || e.pointerId !== PTR.id || !G.aim.drag) return;
  const w = S2W(e.clientX, e.clientY); let px = (w[0] - G.aim.sx) * 1.15, py = (w[1] - G.aim.sy) * 1.15; const l = Math.hypot(px, py), m = SIM.SLING.maxPull;
  if (l > m) { px *= m / l; py *= m / l; }
  const prev = G.aim.pull; G.aim.pull = { x: px, y: py };
  if (prev && Math.abs(Math.hypot(px, py) - Math.hypot(prev.x, prev.y)) > 0.2) sfx('stretch');
  if (l > 0.1) { G.aim.ang = Math.atan2(-py, -px) * 180 / Math.PI; G.aim.pow = Math.min(1, l / m); }
});
function ptrUp(e) { if (!PTR.down || e.pointerId !== PTR.id) return; PTR.down = false; if (G.aim.drag) { G.aim.drag = false; if (G.aim.pull && Math.hypot(G.aim.pull.x, G.aim.pull.y) > 0.45) fire(); else G.aim.pull = null; } G.pressed = null; }
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
window.addEventListener('pointerup', () => { G.pressed = null; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- drawing helpers ----------
function font(px, w) { return (w || '800') + ' ' + Math.round(px) + 'px "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'; }
function plaque(x, y, w, h, opts) {
  opts = opts || {}; const r = Math.min(14, h * 0.3);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = opts.wood || '#8a5530'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, r * 0.7); ctx.fillStyle = opts.sel ? '#ffe3a1' : (opts.inner || '#f3e2c0'); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = shade('#8a5530', -0.2); ctx.stroke();
  if (opts.sel) { ctx.lineWidth = 3; ctx.strokeStyle = '#f5c542'; ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h + 8, r + 3); ctx.stroke(); }
  ctx.restore();
}
function text(s, x, y, px, col, align, w, maxW) { ctx.font = font(px, w); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; if (maxW) ctx.fillText(s, x, y, maxW); else ctx.fillText(s, x, y); }
function outlinedText(s, x, y, px, col, align) { ctx.font = font(px); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, px * 0.16); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); }
function arcadeButton(id, x, y, s, col, icon, fn) {
  const down = G.pressed && G.pressed.id === id; const img = SPR['btn_' + col + (down ? '_down' : '_up')];
  if (img) ctx.drawImage(img, x, y, s, s); else { ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.45, 0, 7); ctx.fillStyle = '#333'; ctx.fill(); }
  ctx.save(); ctx.translate(x + s / 2, y + s / 2 + (down ? 2 : 0)); ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round'; icon(s * 0.2); ctx.restore();
  G.buttons.push({ id, x, y, w: s, h: s, fn });
}
const ICON = {
  pause: (k) => { ctx.fillRect(-k * 0.7, -k * 0.8, k * 0.5, k * 1.6); ctx.fillRect(k * 0.2, -k * 0.8, k * 0.5, k * 1.6); },
  again: (k) => { ctx.beginPath(); ctx.arc(0, 0, k * 0.8, -0.3, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * 0.2, -k * 1.2); ctx.lineTo(k * 0.75, -k * 0.75); ctx.lineTo(k * 0.05, -k * 0.45); ctx.fill(); },
  look: (k) => { ctx.beginPath(); ctx.ellipse(0, 0, k * 1.1, k * 0.65, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, k * 0.35, 0, 7); ctx.fill(); },
  power: (k) => { star(ctx, 0, 0, k * 1.1, '#fff8ec', 0); },
};

// ---------- world drawing ----------
function drawPaintedGround(lv) {
  const z = G.cam.z;
  // stone bridge, repeated from x = 9 to past the fort
  const bh = 3.0 * z, bw = bh * SPR.bridge.width / SPR.bridge.height; const [bx0, by] = W2S(5, 0.3);
  for (let x = bx0; x < W + bw; x += bw - 2) if (x + bw > -10) ctx.drawImage(SPR.bridge, x, by, bw, bh);
  // fill under the bridge deck so nothing shows through below the road
  // raised stone platforms
  G.S.bodies.forEach((b) => { if (b.getType() !== 'static') return; const u = b.getUserData(); if (!u || u.kind !== 'ledge') return; const p = b.getPosition(); const [x0, y0] = W2S(p.x - u.w / 2 - 0.15, p.y + u.h / 2 + 0.12); drawTiledH(SPR.platform, x0, y0, (u.w + 0.3) * z, (u.h + 0.25) * z, 0.08); });
  // grassy left bank
  const kh = 3.4 * z, kw = kh * SPR.bank.width / SPR.bank.height; const [kx, ky] = W2S(11.2 - kw / z, 0.5);
  ctx.drawImage(SPR.bank, kx, ky, kw, kh); if (kx > 0) { ctx.drawImage(SPR.bank, kx - kw + 2, ky, kw, kh); }
}

function backdropFor(area) {
  const key = area + ':' + W + 'x' + H; if (G.backdrops[key]) return G.backdrops[key];
  const A = AREAS[area]; const bw = 2048, bh = Math.max(512, Math.round(H));
  const b = { sky: makeBackdrop(A, Math.round(W), Math.round(H), 11 + area), hills: [0, 1, 2].map((l) => makeHills(A, bw, bh, l, 100 + area * 10 + l)) };
  G.backdrops = {}; G.backdrops[key] = b; return b;
}
function drawBackdrop(area, camX, z) {
  const plate = SPR['bg_' + area];
  if (plate) { // painted plate from the ChatGPT sheets, scrolled slowly behind the world
    const groundY = H - (0 - G.cam.yb) * z; const ph = Math.max(H, groundY / 0.8), pw = plate.width * ph / plate.height;
    const lv = G.S ? G.S.level : LEVELS[0]; const range = Math.max(1, (lv.right - lv.left) * z * 0.18); const k = clamp((camX - (G.camMin || 0)) * z * 0.18 / range, 0, 1);
    const ox = -(pw - W) * clamp(0.1 + k * 0.6 * range / Math.max(1, pw - W), 0, 1);
    ctx.drawImage(plate, Math.min(0, ox), groundY - ph * 0.8, pw, ph); if (G.scene === 'play') { ctx.fillStyle = 'rgba(250,226,214,0.16)'; ctx.fillRect(0, 0, W, H); } return;
  }
  const b = backdropFor(area); ctx.drawImage(b.sky, 0, 0, W, H);
  const groundY = H - (0 - G.cam.yb) * z;
  [0.08, 0.2, 0.38].forEach((par, l) => {
    const img = b.hills[l]; const scale = (groundY + 30 * (l + 1)) / img.height * [1.05, 1.0, 0.98][l];
    const iw = img.width * scale, ih = img.height * scale; let ox = -((camX * z * par) % iw); if (ox > 0) ox -= iw;
    for (let x = ox; x < W; x += iw - 1) ctx.drawImage(img, x, groundY - ih + 30 * (l + 1) * 0.6, iw, ih);
  });
}
function drawTiledH(img, x, y, w, h, capFrac) { // caps at both ends, middle repeated at its own shape
  const s = h / img.height, cap = img.width * (capFrac || 0.12), cd = cap * s, mid = img.width - cap * 2, md = mid * s;
  if (w <= cd * 2 + 2) return ctx.drawImage(img, x, y, w, h);
  ctx.drawImage(img, 0, 0, cap, img.height, x, y, cd, h);
  let px = x + cd; const end = x + w - cd; while (px < end - 0.5) { const seg = Math.min(md, end - px); ctx.drawImage(img, cap, 0, mid * seg / md, img.height, px - 0.5, y, seg + 1, h); px += seg; }
  ctx.drawImage(img, img.width - cap, 0, cap, img.height, end, y, cd, h);
}
function drawGround(lv, area) {
  if (SPR.bridge && SPR.bank) return drawPaintedGround(lv);
  const A = AREAS[area]; const z = G.cam.z; const gy = W2S(0, 0)[1];
  // river under everything
  if (!SPR['bg_' + area]) { const rg = ctx.createLinearGradient(0, gy, 0, H); rg.addColorStop(0, '#8fa6c8'); rg.addColorStop(1, '#5b6f9c'); ctx.fillStyle = rg; ctx.fillRect(0, gy, W, H - gy); }
  ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = ((i * 137 + G.t * 18) % (W + 200)) - 100, y = gy + 20 + (i * 53 % Math.max(20, H - gy - 20)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.stroke(); }
  // the stone bridge from x=10 onwards, arches below the deck
  const bx = W2S(10, 0)[0]; const ex = W2S(lv.right + 30, 0)[0];
  ctx.fillStyle = '#b3a9b7'; ctx.fillRect(bx, gy, ex - bx, H - gy);
  const archW = 6 * z, archH = (H - gy) * 0.75;
  ctx.fillStyle = '#4e5a86';
  for (let ax = 13; ax < lv.right + 30; ax += 8) { const [sx] = W2S(ax, 0); ctx.beginPath(); ctx.moveTo(sx, H); ctx.lineTo(sx, H - archH * 0.4); ctx.quadraticCurveTo(sx, gy + (H - gy) * 0.2, sx + archW / 2, gy + (H - gy) * 0.2); ctx.quadraticCurveTo(sx + archW, gy + (H - gy) * 0.2, sx + archW, H - archH * 0.4); ctx.lineTo(sx + archW, H); ctx.fill(); }
  ctx.strokeStyle = shade('#b3a9b7', -0.25); ctx.lineWidth = 1.2; for (let r = 0; r < 4; r++) { const y = gy + r * z * 0.6 + 2; ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(ex, y); ctx.stroke(); }
  ctx.fillStyle = '#9a8fa3'; ctx.fillRect(bx, gy, ex - bx, Math.max(3, z * 0.18));
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, H); ctx.lineTo(bx, gy); ctx.lineTo(ex, gy); ctx.stroke();
  // left bank: grass and earth
  const lx = W2S(10.6, 0)[0];
  ctx.beginPath(); ctx.moveTo(-10, gy - 4); ctx.lineTo(lx, gy - 2); ctx.quadraticCurveTo(lx + 0.6 * z, gy + (H - gy) * 0.5, lx - 1.5 * z, H + 5); ctx.lineTo(-10, H + 5); ctx.closePath(); ctx.fillStyle = '#7a5a46'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, gy - 6); ctx.lineTo(lx + 4, gy - 4); ctx.lineTo(lx, gy + z * 0.35); ctx.lineTo(-10, gy + z * 0.4); ctx.closePath(); ctx.fillStyle = A.near; ctx.fill(); ctx.stroke();
  for (let x = -10; x < lx; x += 9) { ctx.beginPath(); ctx.moveTo(x, gy - 4); ctx.lineTo(x + 3, gy - 10 - (x * 7 % 6)); ctx.lineTo(x + 6, gy - 4); ctx.fillStyle = shade(A.near, 0.15); ctx.fill(); }
  // raised bridge decks / ledges
  G.S.bodies.forEach((b) => { if (b.getType() !== 'static') return; const u = b.getUserData(); if (!u || u.kind !== 'ledge') return; const p = b.getPosition(); const [x0, y0] = W2S(p.x - u.w / 2, p.y + u.h / 2); const w = u.w * z, h = u.h * z;
    ctx.fillStyle = '#b8aebd'; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = SHADOW('#b8aebd'); ctx.fillRect(x0, y0 + h * 0.7, w, h * 0.3);
    ctx.strokeStyle = shade('#b8aebd', -0.25); ctx.lineWidth = 1; for (let r = 1; r < 3; r++) { ctx.beginPath(); ctx.moveTo(x0, y0 + r * h / 3); ctx.lineTo(x0 + w, y0 + r * h / 3); ctx.stroke(); for (let c2 = (r % 2) * 0.5; c2 < u.w; c2 += 1) { const xx = x0 + c2 * z; ctx.beginPath(); ctx.moveTo(xx, y0 + (r - 1) * h / 3); ctx.lineTo(xx, y0 + r * h / 3); ctx.stroke(); } }
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.strokeRect(x0, y0, w, h); });
}
function drawSling(front) {
  const z = G.cam.z; const S = G.S; const [bx, by] = W2S(0, 0); const top = SIM.SLING.y;
  const sp = SPR.sling;
  const pull = canAim() ? aimPull() : (G.aim.drag ? aimPull() : { x: 0, y: 0 });
  const [rx, ry] = W2S(SIM.SLING.x + pull.x, top + pull.y);
  const tipX = sp ? 1.19 : 0.55, tipY = sp ? 3.28 : top + 0.17; const [lx, ly] = W2S(-tipX, tipY), [qx, qy] = W2S(tipX, tipY);
  if (!front) {
    if (sp) ctx.drawImage(sp, bx - 1.77 * z, by - 3.5 * z, 3.4 * z, 3.55 * z);
    else {
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55 * z + 5; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 1.6 * z); ctx.moveTo(bx, by - 1.6 * z); ctx.quadraticCurveTo(bx - 0.5 * z, by - 2.2 * z, lx, ly); ctx.moveTo(bx, by - 1.6 * z); ctx.quadraticCurveTo(bx + 0.5 * z, by - 2.2 * z, qx, qy); ctx.stroke();
      ctx.strokeStyle = '#9a6537'; ctx.lineWidth = 0.55 * z; ctx.stroke();
      ctx.strokeStyle = SHADOW('#9a6537'); ctx.lineWidth = 0.18 * z; ctx.beginPath(); ctx.moveTo(bx + 0.12 * z, by); ctx.lineTo(bx + 0.12 * z, by - 1.5 * z); ctx.stroke();
    }
    // back band
    ctx.strokeStyle = INK; ctx.lineWidth = 0.16 * z + 3; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(rx, ry); ctx.stroke(); ctx.strokeStyle = '#6f8f34'; ctx.lineWidth = 0.16 * z; ctx.stroke();
  } else {
    ctx.strokeStyle = INK; ctx.lineWidth = 0.18 * z + 3; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.stroke(); ctx.strokeStyle = '#7fa23c'; ctx.lineWidth = 0.18 * z; ctx.stroke();
    blob(ctx, rx, ry, 0.32 * z, 0.2 * z, '#8a5530', 2);
  }
}
function drawWorld() {
  const S = G.S; const lv = S.level; const z = G.cam.z; const t = G.t;
  drawBackdrop(lv.area, G.cam.x, z);
  drawGround(lv, lv.area);
  // last shot's trail
  ctx.fillStyle = 'rgba(58,31,61,0.45)'; G.lastShotTrail.forEach((p, i) => { if (i % 2) return; const [x, y] = W2S(p[0], p[1]); ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, z * 0.06), 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,248,236,0.8)'; G.trail.forEach((p) => { const [x, y] = W2S(p[0], p[1]); ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, z * 0.07), 0, 7); ctx.fill(); });
  drawSling(false);
  // waiting heroes on the log
  const [lgx, lgy] = W2S(-4.3, 0.35); ctx.save(); ctx.translate(lgx, lgy); const lw2 = 3.6 * z, lh = 0.7 * z;
  if (SPR.log) ctx.drawImage(SPR.log, -lw2 / 2, -lh * 0.75, lw2, lh * 1.4); else { ctx.beginPath(); ctx.roundRect(-lw2 / 2, -lh / 2, lw2, lh, lh / 2); inkPath(ctx, '#8a5a3a', 2.5); ctx.fillStyle = '#7d9a3c'; ctx.fillRect(-lw2 * 0.3, -lh / 2 + 2, lw2 * 0.4, lh * 0.25); }
  ctx.restore();
  const q = S.queue; const onSling = canAimOrHop() ? q[0] : null; const waiting = onSling ? q.slice(1) : q.slice(0);
  waiting.forEach((type, i) => { const r = SIM.HERO[type].r; const bob = Math.abs(Math.sin(t * 3 + i)) * 0.08; const [x, y] = W2S(-3.0 - i * 0.95, 0.55 + r + bob); ctx.save(); ctx.translate(x, y); drawHero(ctx, type, r * z, t); ctx.restore(); });
  if (onSling) { // hop from the log to the pouch
    const r = SIM.HERO[onSling].r; const pull = canAim() ? aimPull() : { x: 0, y: 0 }; const k = clamp(1 - G.hop, 0, 1);
    const hx = lerp(-3.0, SIM.SLING.x + pull.x, k), hy = lerp(0.55 + r, SIM.SLING.y + pull.y, k) + Math.sin(k * Math.PI) * 1.5;
    const [x, y] = W2S(hx, hy); ctx.save(); ctx.translate(x, y); drawHero(ctx, onSling, r * z, t, { fly: k > 0.95 && onSling !== 'wick' }); ctx.restore();
  }
  // aim arc
  if (canAim() && (G.aim.drag || G.kbAim)) {
    const p = aimPull(); const l = Math.hypot(p.x, p.y);
    if (l > 0.3) { const v = SIM.launchVel(p); ctx.fillStyle = 'rgba(255,248,236,0.9)'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
      for (let i = 1; i < 16; i++) { const tt = i * 0.075; const x = SIM.SLING.x + v.x * tt, y = SIM.SLING.y + v.y * tt - 0.5 * SIM.G * tt * tt; const [sx, sy] = W2S(x, y); ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, z * (0.1 - i * 0.004)), 0, 7); ctx.fill(); ctx.stroke(); } }
  }
  // fort pieces
  S.pieces.forEach((b) => { const u = b.getUserData(); const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); if (x < -200 || x > W + 200) return; ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle()); drawPiece(ctx, u, u.hw * z, u.hh * z, t); ctx.restore(); });
  // foes
  ctx.shadowColor = 'rgba(58,31,61,0.85)'; ctx.shadowBlur = 3;
  S.foes.forEach((b) => { const u = b.getUserData(); if (u.dead) return; const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); ctx.save(); ctx.translate(x, y); ctx.rotate(-b.getAngle() * 0.5); drawFoe(ctx, u.t, u.r * z, t, u); ctx.restore(); });
  // heroes in flight
  S.heroes.forEach((b) => { const u = b.getUserData(); const p = b.getPosition(); const [x, y] = W2S(p.x, p.y); ctx.save(); ctx.translate(x, y); const vv = b.getLinearVelocity(); if (u.type === 'wick' && !u.hitT) ctx.rotate(-Math.atan2(vv.y, vv.x)); else ctx.rotate(-b.getAngle()); const sc = u.r / SIM.HERO[u.type].r; ctx.scale(sc, sc); drawHero(ctx, u.type, SIM.HERO[u.type].r * z, t, { mood: u.hitT ? 'dizzy' : null, fly: true }); ctx.restore(); });
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  drawSling(true);
  // fire on burning pieces
  S.pieces.forEach((b) => { const u = b.getUserData(); if (!u.fire) return; const p = b.getPosition(); const [x, y] = W2S(p.x, p.y + u.hh * 0.6); flame(ctx, x, y, Math.max(8, Math.min(u.hw, 0.6) * z * 1.4), t, u.id); });
  // effects
  G.fx.forEach((f) => drawFx(f, z));
  // colour grade per area (evening, then night), then the firelight on top
  const grade = ['rgba(0,0,0,0)', 'rgba(214,190,230,0.22)', 'rgba(120,108,190,0.3)'][lv.area]; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = grade; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore();
  // firelight: warm glow round fires, Wick and blasts
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, a) => { const [sx, sy] = W2S(x, y); const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * z); g.addColorStop(0, 'rgba(255,170,80,' + a + ')'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r * z, sy - r * z, r * z * 2, r * z * 2); };
  S.pieces.forEach((b) => { const u = b.getUserData(); if (u.fire) { const p = b.getPosition(); glow(p.x, p.y, 2.2, 0.22 + Math.sin(t * 20 + u.id) * 0.04); } });
  S.heroes.forEach((b) => { const u = b.getUserData(); if (u.type === 'wick') { const p = b.getPosition(); glow(p.x, p.y, u.flare ? 2.6 : 1.6, u.flare ? 0.35 : 0.2); } });
  if (onSling === 'wick') glow(SIM.SLING.x, SIM.SLING.y, 1.4, 0.18);
  G.fx.forEach((f) => { if (f.k === 'burst' || f.k === 'glow') glow(f.x, f.y, f.s * 1.2, 0.5 * (1 - f.t / f.life)); });
  ctx.restore();
}
function canAimOrHop() { return G.S && G.S.state === 'aim' && G.S.queue.length && !G.result; }
function drawFx(f, z) {
  const [x, y] = W2S(f.x, f.y); const k = f.t / f.life;
  if (f.k === 'star') { star(ctx, x, y, f.s * z * (1 - k * 0.4), '#f5c542', Math.max(1, z * 0.03), f.rot); }
  else if (f.k === 'chip') { ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; ctx.beginPath(); ctx.moveTo(-f.s * z, -f.s * z * 0.5); ctx.lineTo(f.s * z, -f.s * z * 0.3); ctx.lineTo(f.s * z * 0.4, f.s * z * 0.6); ctx.closePath(); inkPath(ctx, f.col, 1.2); ctx.restore(); }
  else if (f.k === 'smoke') { ctx.globalAlpha = 1 - k; blob(ctx, x, y, f.s * z * (0.7 + k * 0.6), f.s * z * (0.6 + k * 0.5), f.col, Math.max(1, z * 0.04)); ctx.globalAlpha = 1; }
  else if (f.k === 'text') { ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; outlinedText(f.text, x, y, f.big ? Math.max(16, z * 0.75) : Math.max(11, z * 0.45), f.big ? '#f5c542' : '#fff8ec'); ctx.globalAlpha = 1; }
  else if (f.k === 'pop') { star(ctx, x, y, f.s * z * (0.6 + k), 'rgba(245,197,66,' + (1 - k) + ')', 0, k * 2); }
  else if (f.k === 'burst') { // flat cel explosion, drawn on twos
    const s = f.s * z * (0.35 + ease(Math.min(1, k * 1.6)) * 0.6); const fr = Math.floor(f.t * 12);
    ctx.save(); ctx.translate(x, y); ctx.rotate(fr * 0.4); ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = i % 2 ? s * 0.62 : s; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.globalAlpha = 1 - k * 0.6; inkPath(ctx, '#f0742a', 2.5);
    ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, rr = i % 2 ? s * 0.35 : s * 0.62; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#ffd25a'; ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  }
}
// ---------- old-film pass ----------
function filmPass() {
  if (!G.grain) G.grain = makeGrain(192);
  if (!G.vign) { const v = document.createElement('canvas'); v.width = 256; v.height = 256; const c = v.getContext('2d'); const g = c.createRadialGradient(128, 128, 60, 128, 128, 182); g.addColorStop(0, 'rgba(40,16,40,0)'); g.addColorStop(1, 'rgba(40,16,40,0.55)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); G.vign = v; }
  ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(Math.random() * 192), oy = Math.floor(Math.random() * 192); ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(G.grain, 'repeat'); ctx.fillRect(0, 0, W + 192, H + 192); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,214,160,0.22)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.drawImage(G.vign, 0, 0, W, H);
  // the odd dust speck and hair
  if (Math.random() < 0.06) { ctx.fillStyle = 'rgba(40,20,30,0.5)'; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 0, 7); ctx.fill(); }
  if (Math.random() < 0.015) { ctx.strokeStyle = 'rgba(40,20,30,0.35)'; ctx.lineWidth = 1; const x = Math.random() * W, y = Math.random() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y + 10, x + 10, y + 40); ctx.stroke(); }
}

// ---------- HUD + menus ----------
function drawHUD() {
  const S = G.S; const lv = S.level; const u = Math.max(0.75, Math.min(1.25, Math.min(W, H) / 700));
  plaque(12, 12, 230 * u, 70 * u); text('SCORE  ' + S.score.toLocaleString('en-GB'), 12 + 115 * u, 12 + 26 * u, 20 * u); text('BRIDGE ' + (lv.area + 1) + '-' + (G.li % 3 + 1) + '   FOES ' + SIM.foesLeft(S), 12 + 115 * u, 12 + 50 * u, 15 * u, '#7a3b3b');
  // foe heads left
  
  // buttons
  const bs = Math.round(62 * u); let bx = W - bs - 12;
  arcadeButton('pause', bx, 12, bs, 'dark', ICON.pause, () => press('b')); bx -= bs + 8;
  arcadeButton('again', bx, 12, bs, 'orange', ICON.again, () => press('x')); bx -= bs + 8;
  arcadeButton('look', bx, 12, bs, 'green', ICON.look, () => press('y'));
  if (S.state === 'fly' && !S.abilityUsed && S.flying[0] && !S.flying[0].getUserData().hitT) {
    const ty = S.flying[0].getUserData().type; const msg = (IS_TOUCH ? 'TAP' : (PAD.used ? 'A' : 'SPACE / CLICK')) + ': ' + SIM.HERO[ty].power;
    plaque(W / 2 - 190 * u, H - 62 * u, 380 * u, 46 * u); text(msg, W / 2, H - 39 * u, 15 * u, INK, 'center', '800', 350 * u);
    if (IS_TOUCH) arcadeButton('power', W - 110 * u, H - 110 * u, Math.round(96 * u), 'red', ICON.power, () => usePower());
  }
  if (G.hint > 0 && lv.tip && !G.result) { ctx.globalAlpha = Math.min(1, G.hint); const tw = Math.min(W - 24, 620 * u); plaque(W / 2 - tw / 2, H - 64 * u, tw, 48 * u, { inner: '#fff1d6' }); text(lv.tip, W / 2, H - 40 * u, 13 * u, INK, 'center', '800', tw - 28); ctx.globalAlpha = 1; }
  if (G.banner && G.banner.t < 2.4) { const k = G.banner.t; const a = k < 0.3 ? k / 0.3 : k > 1.9 ? (2.4 - k) / 0.5 : 1; ctx.globalAlpha = a; plaque(W / 2 - 220 * u, H * 0.3 - 44 * u, 440 * u, 88 * u); text(G.banner.text, W / 2, H * 0.3 - 10 * u, 26 * u); text(G.banner.sub, W / 2, H * 0.3 + 22 * u, 15 * u, '#7a3b3b'); ctx.globalAlpha = 1; }
  if (canAim() && !G.aim.drag && !G.kbAim && G.hint <= 0 && G.S.used === 0) { text(PAD.used ? 'STICK TO AIM, A TO FLING' : 'DRAG TO AIM AND LET GO, OR ARROWS + SPACE', W / 2, H - 22 * u, 14 * u, '#fff8ec'); }
  if (G.result) drawResult(u);
  if (G.paused) { ctx.fillStyle = 'rgba(40,16,40,0.45)'; ctx.fillRect(0, 0, W, H); drawMenu(G.menu, W / 2, H * 0.3, u, 'RESTING ON THE BANK'); }
}
function drawMenu(items, cx, top, u, title) {
  if (title) { plaque(cx - 200 * u, top - 70 * u, 400 * u, 56 * u, { wood: '#6b3f2a' }); text(title, cx, top - 42 * u, 20 * u); }
  items.forEach((it, i) => { const y = top + i * 58 * u, w = 300 * u, h = 46 * u; plaque(cx - w / 2, y, w, h, { sel: i === G.sel }); text(it, cx, y + h / 2 + 1, 18 * u);
    G.buttons.push({ id: 'menu' + i, x: cx - w / 2, y, w, h, fn: () => { G.sel = i; menuPress('a'); } }); });
}
function drawResult(u) {
  const R = G.result; R.t += 1 / 60; ctx.fillStyle = 'rgba(40,16,40,' + Math.min(0.5, R.t) + ')'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, top = H * 0.16; plaque(cx - 230 * u, top, 460 * u, 190 * u, { wood: '#6b3f2a' });
  text(R.won ? 'TOLL BROKEN!' : 'THE TROLLS HOLD THE BRIDGE', cx, top + 34 * u, (R.won ? 30 : 20) * u);
  for (let i = 0; i < 3; i++) { const appear = R.t - 0.4 - i * 0.35; const got = i < R.stars; const s = (got && appear > 0 ? Math.min(1, appear * 4) : 1) * 30 * u;
    if (got && appear > 0 && appear < 0.05 && R.shown <= i) { R.shown = i + 1; sfx('star'); }
    star(ctx, cx + (i - 1) * 80 * u, top + 92 * u - (i === 1 ? 10 * u : 0), s, got && appear > 0 ? '#f5c542' : '#c9b9a3', 3); }
  text('SCORE ' + R.score.toLocaleString('en-GB') + (R.bonus ? '   (SPARE HEROES +' + R.bonus.toLocaleString('en-GB') + ')' : ''), cx, top + 150 * u, 15 * u);
  if (R.t > 0.6) drawMenu(G.menu, cx, top + 220 * u, u);
}
function drawTitle() {
  if (SPR.bg_0) { const im = SPR.bg_0; const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) * 0.6, im.width * k, im.height * k); } else drawBackdrop(0, G.t * 0.6, 30);
  const u = Math.max(0.7, Math.min(1.3, Math.min(W, H) / 700));
  const gy = H * 0.84; if (!SPR.bg_0) { ctx.fillStyle = AREAS[0].near; ctx.fillRect(0, gy, W, H - gy); }
  ['bristle', 'cobble', 'puff', 'wick'].forEach((ty, i) => { const r = 34 * u; const x = W / 2 + (i - 1.5) * 95 * u, y = gy - r - Math.abs(Math.sin(G.t * 3 + i * 0.8)) * 26 * u; ctx.save(); ctx.translate(x, y); drawHero(ctx, ty, r, G.t); ctx.restore(); });
  if (SPR.logo) { const lw = Math.min(W * 0.8, 640 * u), lh = lw * SPR.logo.height / SPR.logo.width; ctx.drawImage(SPR.logo, W / 2 - lw / 2, H * 0.06, lw, lh); }
  else { plaque(W / 2 - 290 * u, H * 0.08, 580 * u, 120 * u, { wood: '#7a4a2c', inner: '#f3e2c0' }); outlinedText('TOLL BREAKERS', W / 2, H * 0.08 + 62 * u, 62 * u, '#b8452e'); }
  text('BREAK THE TROLLS\' TOLL ON THE RIVER WEND', W / 2, H * 0.08 + 145 * u, 16 * u, '#3a1f3d');
  if (!G.menu) { if (Math.sin(G.t * 4) > -0.3) outlinedText(IS_TOUCH ? 'TAP TO START' : 'PRESS A, SPACE OR CLICK', W / 2, H * 0.55, 24 * u, '#fff8ec'); }
  else drawMenu(G.menu, W / 2, H * 0.4, u);
  text(VERSION, W - 10, H - 12, 11, 'rgba(255,248,236,0.7)', 'right', '600');
}
function mapNodes() {
  const n = LEVELS.length; const pts = []; for (let i = 0; i < n; i++) { const k = i / (n - 1); pts.push([W * (0.1 + 0.8 * k), H * (0.55 + Math.sin(k * Math.PI * 2.2) * 0.17)]); } return pts;
}
function drawMap() {
  const u = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 700));
  ctx.fillStyle = '#efdcb6'; ctx.fillRect(0, 0, W, H); const R = rng(5); paintDabs(ctx, R, 0, 0, W, H, '#d9bf8f', 300, 60); paintDabs(ctx, R, 0, 0, W, H, '#fff3da', 200, 50);
  // three areas tinted
  AREAS.forEach((A, i) => { ctx.fillStyle = A.hill; ctx.globalAlpha = 0.14; ctx.fillRect(W * (0.03 + i * 0.315), H * 0.18, W * 0.31, H * 0.74); ctx.globalAlpha = 1; text(A.name, W * (0.185 + i * 0.315), H * 0.22, 16 * u, '#5a3150'); });
  const pts = mapNodes();
  // the river, flowing left to right (the route never doubles back)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, pts[0][1] + 40 * u); pts.forEach((p) => ctx.lineTo(p[0], p[1] + 40 * u)); ctx.lineTo(W, pts[pts.length - 1][1] + 40 * u);
  ctx.strokeStyle = INK; ctx.lineWidth = 26 * u; ctx.stroke(); ctx.strokeStyle = '#8fa6c8'; ctx.lineWidth = 20 * u; ctx.stroke();
  // road between bridges
  ctx.setLineDash([8 * u, 10 * u]); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = '#8a5530'; ctx.lineWidth = 4 * u; ctx.stroke(); ctx.setLineDash([]);
  pts.forEach((p, i) => {
    const open = unlocked(i), sel = i === G.mapSel; const r = (sel ? 30 : 24) * u;
    blob(ctx, p[0], p[1], r, r, open ? (LEVELS[i].boss ? '#a0452e' : '#b8763d') : '#9a929e', 3);
    if (sel) { ctx.beginPath(); ctx.arc(p[0], p[1], r + 6 * u, 0, 7); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 4; ctx.stroke(); }
    text(open ? String(i % 3 + 1) : '?', p[0], p[1] + 1, 20 * u, '#fff8ec');
    const st = SAVE.stars[i] || 0; for (let s = 0; s < 3; s++) star(ctx, p[0] + (s - 1) * 16 * u, p[1] + r + 14 * u, 7 * u, s < st ? '#f5c542' : '#d8c8b0', 1.5);
    G.buttons.push({ id: 'node' + i, x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, fn: () => { if (!open) return; if (G.mapSel === i) mapPress('a'); else { G.mapSel = i; sfx('tick'); } } });
  });
  const sp = pts[G.mapSel]; ctx.save(); ctx.translate(sp[0], sp[1] - 52 * u - Math.abs(Math.sin(G.t * 4)) * 10 * u); drawHero(ctx, 'bristle', 18 * u, G.t); ctx.restore();
  plaque(W / 2 - 250 * u, 16, 500 * u, 52 * u, { wood: '#6b3f2a' }); text('THE RIVER WEND', W / 2, 16 + 27 * u, 24 * u);
  const lv = LEVELS[G.mapSel]; plaque(W / 2 - 250 * u, H - 78 * u, 500 * u, 62 * u); text(lv.name.toUpperCase() + (SAVE.best[G.mapSel] ? '   BEST ' + SAVE.best[G.mapSel].toLocaleString('en-GB') : ''), W / 2, H - 56 * u, 17 * u);
  text(IS_TOUCH ? 'TAP A BRIDGE, TAP AGAIN TO PLAY' : 'LEFT / RIGHT TO CHOOSE, A OR SPACE TO PLAY, B TO GO BACK', W / 2, H - 32 * u, 12 * u, '#7a3b3b');
  arcadeButton('mapback', 12, 12, Math.round(56 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(k * 0.7, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.7, k); ctx.stroke(); }, () => mapPress('b'));
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  pollPad(dt); if (navigator.getGamepads && [...navigator.getGamepads()].some((p) => p && p.connected)) PAD.used = true;
  if (G.scene === 'play' && !G.paused) { aimHeld(dt); for (let i = 0; i < (G.turbo || 1); i++) { updatePlay(G.turbo ? 1 / 60 : dt); updateFx(dt); } if (G.banner) G.banner.t += dt; if (G.hint > 0 && G.S.state !== 'aim') G.hint -= dt; }
  render();
  requestAnimationFrame(frame);
}
function render() {
  G.buttons = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.scene === 'title') { drawTitle(); filmPass(); return; }
  if (G.scene === 'map') { drawMap(); filmPass(); return; }
  ctx.save(); const sh = G.shake * 8; ctx.translate(Math.sin(G.t * 1.3) * 0.5 + (Math.random() - 0.5) * sh, Math.sin(G.t * 2.1) * 0.6 + (Math.random() - 0.5) * sh); // gate weave + shake
  drawWorld(); ctx.restore(); filmPass(); drawHUD();
}
// test hooks
window.__tb.start = (i) => startLevel(i);
window.__tb.shoot = (ang, pull, powerAt) => { const a = ang * Math.PI / 180; G.hop = 0; G.introT = 0; G.autoPower = powerAt != null ? G.S.t + powerAt - 1e-9 : null; SIM.launch(G.S, { x: Math.cos(a) * pull * SIM.SLING.speed, y: Math.sin(a) * pull * SIM.SLING.speed }); G.lastShotTrail = G.trail; G.trail = []; G.flyT = 0; };
window.__tb.ready = () => canAim();
window.__tb.press = press;

// ---------- boot ----------
resize(); setMuted(!SAVE.sound); AU.musicOn = SAVE.music;
loadSprites(window.TB_SPRITES || {}, () => {});
if (params.has('level')) startLevel(clamp(+params.get('level') || 0, 0, LEVELS.length - 1));
requestAnimationFrame(frame);

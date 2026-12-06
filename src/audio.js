// TOLL BREAKERS - sound. Recorded effects (Mirelo takes, inlined as base64 by tools/build.py into window.TB_SFX)
// and a recorded soundtrack (ElevenLabs instrumentals in music/, streamed through <audio> and crossfaded at the loop).
// Only the arcade menu tick and three-bell chime are still made in Web Audio (the shared PALAX feel across the games).
'use strict';
const AU = { ctx: null, ready: false, muted: false, musicOn: true, camX: 0, viewW: 40, buf: {} };
const clampA = (v, a, b) => Math.max(a, Math.min(b, v));
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(); AU.ctx = ctx;
  AU.master = ctx.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.9; AU.master.connect(ctx.destination);
  AU.sfx = ctx.createGain(); AU.sfx.gain.value = 0.85; AU.sfx.connect(AU.master);
  AU.mus = ctx.createGain(); AU.mus.gain.value = 0.42; AU.mus.connect(AU.master);
  AU.duck = ctx.createGain(); AU.duck.gain.value = 1; AU.duck.connect(AU.mus);
  AU.ready = true; if (ctx.state === 'suspended') ctx.resume();
  // decode the recorded effects
  const list = window.TB_SFX || {};
  Object.keys(list).forEach((k) => {
    try {
      const bin = atob(list[k].split(',')[1]); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const p = ctx.decodeAudioData(arr.buffer, (b) => { AU.buf[k] = b; }, () => {}); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* skip a bad clip */ }
  });
  if (MUS.want) musicPlay(MUS.want, true);
}
function aOut(pan) {
  const ctx = AU.ctx; const g = ctx.createGain(); let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clampA(pan, -0.9, 0.9); g.connect(p); node = p; }
  node.connect(AU.sfx); return g;
}
function tone(f, dur, o) {
  o = o || {}; const ctx = AU.ctx, t = (o.at || ctx.currentTime) + (o.delay || 0);
  const osc = ctx.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  const g = ctx.createGain(); const v = o.gain || 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let src = osc; if (o.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); src = f2; }
  src.connect(g); g.connect(o.dest || aOut(o.pan)); osc.start(t); osc.stop(t + dur + 0.05);
}
function bell(f, at, gain, dest) { tone(f, 1.4, { at, gain, dest, att: 0.002 }); tone(f * 2.76, 0.5, { at, gain: gain * 0.35, dest }); tone(f * 5.4, 0.18, { at, gain: gain * 0.15, dest }); }
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const rr = (a, b) => a + Math.random() * (b - a);
// game sound name -> [clip, gain, pitch low, pitch high, shortest gap between plays]
const SFX = {
  yell_bristle: ['yell_bristle', 0.55, 0.97, 1.06], yell_cobble: ['yell_cobble', 0.6, 0.95, 1.05], yell_puff: ['yell_puff', 0.55, 0.97, 1.06], yell_wick: ['yell_wick', 0.55, 0.97, 1.06], yell_thistle: ['yell_thistle', 0.45, 0.97, 1.06], yell_burrow: ['yell_cobble', 0.5, 1.12, 1.2], yell_lily: ['yell_puff', 0.5, 1.15, 1.25], yell_shellby: ['yell_cobble', 0.55, 0.8, 0.86],
  stretch: ['stretch', 0.35, 0.95, 1.1, 0.12], twang: ['twang', 0.8, 0.95, 1.05], whoosh: ['whoosh', 0.45, 0.95, 1.1],
  wood: ['wood', 0.7, 0.85, 1.15, 0.05], stone: ['stone', 0.7, 0.85, 1.1, 0.05], reed: ['reed', 0.6, 0.9, 1.15, 0.06],
  crack: ['crack', 0.9, 0.9, 1.1, 0.06], crumble: ['crumble', 0.8, 0.9, 1.1, 0.08], boom: ['boom', 1, 0.9, 1.05],
  goblin: ['goblin', 0.75, 0.95, 1.15, 0.1], imp: ['imp', 0.75, 0.95, 1.1, 0.1], troll: ['trollko', 0.9, 0.9, 1.05, 0.2],
  ouch: ['goblin', 0.35, 1.25, 1.45, 0.25], grunt: ['troll', 0.6, 0.9, 1.1, 0.35], poof: ['poof', 0.6, 0.9, 1.1, 0.08],
  split: ['split', 0.7, 0.95, 1.05], drop: ['drop', 0.7, 0.95, 1.05], puff: ['puff', 0.9, 0.95, 1.05], flare: ['flare', 0.8, 0.95, 1.05],
  fire: ['fire', 0.22, 0.85, 1.15, 0.9], land: ['land', 0.5, 0.9, 1.1, 0.1], hop: ['hop', 0.45, 0.95, 1.1],
  splash: ['splash', 0.7, 0.9, 1.1, 0.12], ice: ['ice', 0.8, 0.9, 1.1, 0.06], rope: ['rope', 0.8, 0.95, 1.05, 0.2],
  owl: ['owl', 0.7, 0.98, 1.04], seed: ['seed', 0.85, 0.95, 1.05], coin: ['coin', 0.55, 0.95, 1.1, 0.04],
  wind: ['wind', 0.35, 0.9, 1.05, 1.5], birds: ['birds', 0.45, 0.95, 1.05, 2], hay: ['hay', 0.8, 0.95, 1.05, 0.2],
  crown: ['crown', 0.8, 0.95, 1.05], cheer: ['cheer', 0.6, 0.97, 1.05], star: ['coin', 0.5, 1.3, 1.3, 0.05],
};
let lastSfx = {};
function playClip(clip, gain, rate, pan, at) {
  const b = AU.buf[clip]; if (!b) return false; const ctx = AU.ctx;
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1;
  const g = aOut(pan); g.gain.value = gain; s.connect(g); s.start(at || 0); return true;
}
function sfx(name, x, k) {
  if (!AU.ready || AU.muted) return; const ctx = AU.ctx, now = ctx.currentTime;
  const pan = x === undefined ? 0 : clampA((x - AU.camX - AU.viewW / 2) / (AU.viewW * 0.7), -0.8, 0.8);
  if (name === 'tick') { tone(1800, 0.03, { type: 'square', gain: 0.05, lp: 5000 }); return; } // PALAX menu tick
  if (name === 'chime') { [88, 92, 95].forEach((n, i) => bell(midi(n), now + i * 0.09, 0.056, aOut(0))); return; } // three-bell chime
  if (name === 'back') { tone(900, 0.05, { type: 'square', gain: 0.04, lp: 3000 }); return; }
  if (name === 'win' || name === 'lose') { musicSting(name); if (name === 'win') playClip('cheer', 0.5, 1, 0, now + 0.4); return; }
  const d = SFX[name]; if (!d) return;
  if (lastSfx[name] && now - lastSfx[name] < (d[4] || 0.035)) return; lastSfx[name] = now;
  const kk = k === undefined ? 1 : clampA(k / 6, 0.35, 1.3);
  playClip(d[0], d[1] * kk, rr(d[2], d[3]), pan);
}

// ---- recorded soundtrack: one <audio> pair per scene, crossfaded where the track loops ----
const MUS = { on: false, want: null, cur: null, els: {}, timer: null, fade: 2.0 };
const TRACKS = { title: 'title', map: 'map', area0: 'area0', area1: 'area1', area2: 'area2', area3: 'area3', boss: 'boss', win: 'win', lose: 'lose' };
function musEl(name, slot) {
  const key = name + slot; if (MUS.els[key]) return MUS.els[key];
  const el = new Audio(); el.src = 'music/' + TRACKS[name] + '.mp3'; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  const o = { el, g: null };
  try { const src = AU.ctx.createMediaElementSource(el); o.g = AU.ctx.createGain(); o.g.gain.value = 0; src.connect(o.g); o.g.connect(AU.duck); } catch (e) { o.g = null; }
  MUS.els[key] = o; return o;
}
function setVol(o, v, secs) {
  if (o.g) { const t = AU.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(v, t + (secs || 0.01)); }
  else o.el.volume = clampA(v, 0, 1);
}
function musicPlay(name, force) {
  MUS.want = name; if (!AU.ready) return; if (!force && MUS.cur && MUS.cur.name === name) return;
  const old = MUS.cur; if (old) { setVol(old.o, 0, 0.8); const e = old.o.el; setTimeout(() => { if (!MUS.cur || MUS.cur.o !== old.o) e.pause(); }, 900); }
  const o = musEl(name, 0); o.el.currentTime = 0; setVol(o, 0, 0.01); setVol(o, AU.musicOn ? 1 : 0, 0.6);
  const p = o.el.play(); if (p && p.catch) p.catch(() => {});
  MUS.cur = { name, o, slot: 0 }; MUS.on = true;
  if (!MUS.timer) MUS.timer = setInterval(musicTick, 200);
}
function musicTick() { // start the other copy a little before the end and crossfade, so the loop never stops
  const c = MUS.cur; if (!c) return; const el = c.o.el; if (!el.duration || isNaN(el.duration)) return;
  if (el.currentTime > el.duration - MUS.fade - 0.25 && !c.crossing) {
    c.crossing = true; const slot = 1 - c.slot; const o = musEl(c.name, slot); o.el.currentTime = 0; setVol(o, 0, 0.01); setVol(o, AU.musicOn ? 1 : 0, MUS.fade);
    const p = o.el.play(); if (p && p.catch) p.catch(() => {}); setVol(c.o, 0, MUS.fade); const e = el; setTimeout(() => e.pause(), MUS.fade * 1000 + 300);
    MUS.cur = { name: c.name, o, slot };
  }
}
function musicSting(name) { // win / lose: duck the level music and play the short sting over it
  if (!AU.ready) return; const t = AU.ctx.currentTime; AU.duck.gain.cancelScheduledValues(t); AU.duck.gain.setValueAtTime(AU.duck.gain.value, t); AU.duck.gain.linearRampToValueAtTime(0.15, t + 0.3); AU.duck.gain.setValueAtTime(0.15, t + 7.5); AU.duck.gain.linearRampToValueAtTime(1, t + 9.5);
  const o = musEl(name, 0); o.el.currentTime = 0; setVol(o, AU.musicOn ? 1.25 : 0, 0.01); const p = o.el.play(); if (p && p.catch) p.catch(() => {});
}
function musicStop() { if (MUS.cur) { setVol(MUS.cur.o, 0, 0.5); const e = MUS.cur.o.el; setTimeout(() => e.pause(), 600); } MUS.cur = null; MUS.on = false; }
function setMusicOn(on) { AU.musicOn = on; if (MUS.cur) setVol(MUS.cur.o, on ? 1 : 0, 0.3); }
function setMuted(m) { AU.muted = m; if (AU.master) AU.master.gain.value = m ? 0 : 0.9; }

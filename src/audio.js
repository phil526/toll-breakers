// TOLL BREAKERS - sound, all made in Web Audio (no files): sling twang, wood/stone knocks, goblin squeaks,
// troll grunts, kegs, the PALAX menu tick and three-bell chime, and a small folk tune.
'use strict';
const AU = { ctx: null, ready: false, muted: false, musicOn: true, camX: 0, viewW: 40 };
const clampA = (v, a, b) => Math.max(a, Math.min(b, v));
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(); AU.ctx = ctx;
  AU.master = ctx.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.9; AU.master.connect(ctx.destination);
  AU.sfx = ctx.createGain(); AU.sfx.gain.value = 0.9; AU.sfx.connect(AU.master);
  AU.mus = ctx.createGain(); AU.mus.gain.value = 0.32; AU.mus.connect(AU.master);
  // a little room
  const conv = ctx.createConvolver(); const len = ctx.sampleRate * 1.6; const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  conv.buffer = ir; AU.verbSend = ctx.createGain(); AU.verbSend.gain.value = 0.25; AU.verbSend.connect(conv); conv.connect(AU.master);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; AU.noise = nb;
  AU.ready = true; if (ctx.state === 'suspended') ctx.resume();
}
function aOut(pan, verb) {
  const ctx = AU.ctx; const g = ctx.createGain(); let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clampA(pan, -0.9, 0.9); g.connect(p); node = p; }
  node.connect(AU.sfx); if (verb) { const s = ctx.createGain(); s.gain.value = verb; node.connect(s); s.connect(AU.verbSend); }
  return g;
}
function tone(f, dur, o) {
  o = o || {}; const ctx = AU.ctx, t = (o.at || ctx.currentTime) + (o.delay || 0);
  const osc = ctx.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.slide || dur));
  const g = ctx.createGain(); const v = o.gain || 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let src = osc; if (o.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); src = f2; }
  src.connect(g); g.connect(o.dest || aOut(o.pan, o.verb)); osc.start(t); osc.stop(t + dur + 0.05);
  return osc;
}
function noiseHit(dur, f, o) {
  o = o || {}; const ctx = AU.ctx, t = (o.at || ctx.currentTime) + (o.delay || 0);
  const s = ctx.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = o.rate || 1;
  const fl = ctx.createBiquadFilter(); fl.type = o.ft || 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.Q.value = o.q || 1; if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const g = ctx.createGain(); const v = o.gain || 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(o.dest || aOut(o.pan, o.verb)); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function bell(f, at, gain, dest) { tone(f, 1.4, { at, gain, dest, att: 0.002 }); tone(f * 2.76, 0.5, { at, gain: gain * 0.35, dest }); tone(f * 5.4, 0.18, { at, gain: gain * 0.15, dest }); }
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const rr = (a, b) => a + Math.random() * (b - a);
let lastSfx = {};
function sfx(name, x, k) {
  if (!AU.ready || AU.muted) return; const ctx = AU.ctx, now = ctx.currentTime;
  if (lastSfx[name] && now - lastSfx[name] < 0.035) return; lastSfx[name] = now;
  const pan = x === undefined ? 0 : clampA((x - AU.camX - AU.viewW / 2) / (AU.viewW * 0.7), -0.8, 0.8);
  const o = (e) => Object.assign({ pan }, e); k = k || 1; const kk = clampA(k / 6, 0.3, 1.4);
  switch (name) {
    case 'tick': tone(1800, 0.03, { type: 'square', gain: 0.05, lp: 5000 }); break; // PALAX menu tick
    case 'chime': [88, 92, 95].forEach((n, i) => bell(midi(n), now + i * 0.09, 0.056, aOut(0, 0.5))); break; // three-bell chime
    case 'back': tone(900, 0.05, { type: 'square', gain: 0.04, lp: 3000, to: 600 }); break;
    case 'stretch': tone(rr(180, 220), 0.12, o({ type: 'triangle', gain: 0.04, to: 260 })); noiseHit(0.08, 1200, o({ gain: 0.03, q: 3 })); break;
    case 'twang': tone(330, 0.35, o({ type: 'triangle', gain: 0.2, to: 120, slide: 0.3 })); tone(660, 0.12, o({ type: 'sawtooth', gain: 0.05, lp: 2000, to: 200 })); noiseHit(0.18, 2400, o({ gain: 0.12, to: 600 })); break;
    case 'whoosh': noiseHit(0.35, 600, o({ gain: 0.06, to: 2400, q: 1.2 })); break;
    case 'wood': noiseHit(0.12 * kk + 0.05, 700 + rr(-150, 150), o({ gain: 0.22 * kk, q: 1.5, verb: 0.2 })); tone(rr(170, 230), 0.1, o({ type: 'triangle', gain: 0.16 * kk, to: 110 })); break;
    case 'stone': noiseHit(0.1 * kk + 0.04, 2600 + rr(-400, 400), o({ gain: 0.18 * kk, q: 2, verb: 0.3 })); tone(rr(100, 130), 0.12, o({ gain: 0.2 * kk, to: 60 })); break;
    case 'reed': noiseHit(0.18, 3500, o({ gain: 0.1 * kk, q: 0.6, ft: 'highpass' })); break;
    case 'crack': noiseHit(0.22, 1400, o({ gain: 0.3, q: 0.9, to: 400, verb: 0.3 })); tone(140, 0.15, o({ type: 'square', gain: 0.08, lp: 900, to: 60 })); break;
    case 'crumble': for (let i = 0; i < 4; i++) noiseHit(0.1, 1800 + rr(-500, 500), o({ gain: 0.18, q: 1.5, delay: i * 0.05, verb: 0.3 })); tone(90, 0.3, o({ gain: 0.2, to: 45 })); break;
    case 'boom': noiseHit(1.3, 900, o({ gain: 0.7, ft: 'lowpass', to: 80, verb: 0.6 })); tone(90, 0.7, o({ gain: 0.5, to: 30 })); noiseHit(0.2, 3000, o({ gain: 0.25 })); break;
    case 'goblin': tone(rr(700, 850), 0.09, o({ type: 'square', gain: 0.07, lp: 2600, to: 1300 })); tone(1200, 0.2, o({ type: 'square', gain: 0.06, lp: 2600, to: 400, delay: 0.08 })); break;
    case 'imp': tone(300, 0.12, o({ type: 'triangle', gain: 0.12, to: 900 })); tone(500, 0.18, o({ type: 'square', gain: 0.05, lp: 1800, to: 180, delay: 0.1 })); break;
    case 'troll': tone(rr(85, 100), 0.5, o({ type: 'sawtooth', gain: 0.22, lp: 600, to: 55 })); tone(rr(130, 150), 0.4, o({ type: 'sawtooth', gain: 0.1, lp: 500, to: 70, delay: 0.05 })); noiseHit(0.4, 300, o({ gain: 0.1, ft: 'lowpass' })); break;
    case 'ouch': tone(rr(500, 620), 0.07, o({ type: 'square', gain: 0.05, lp: 2400, to: 900 })); break;
    case 'grunt': tone(rr(110, 130), 0.18, o({ type: 'sawtooth', gain: 0.12, lp: 500, to: 80 })); break;
    case 'poof': noiseHit(0.5, 800, o({ gain: 0.2, ft: 'lowpass', to: 200, verb: 0.4 })); [79, 83, 86].forEach((n, i) => bell(midi(n), now + 0.05 + i * 0.05, 0.03, aOut(pan, 0.4))); break;
    case 'split': tone(900, 0.15, o({ type: 'triangle', gain: 0.1, to: 1600 })); noiseHit(0.1, 5000, o({ gain: 0.08 })); break;
    case 'drop': tone(500, 0.3, o({ type: 'triangle', gain: 0.14, to: 120 })); noiseHit(0.3, 900, o({ gain: 0.08, to: 300 })); break;
    case 'puff': noiseHit(0.5, 500, o({ gain: 0.35, ft: 'lowpass', to: 1500, verb: 0.4 })); tone(160, 0.3, o({ gain: 0.15, to: 320 })); break;
    case 'flare': noiseHit(0.6, 1200, o({ gain: 0.25, to: 4000, q: 0.7 })); tone(220, 0.4, o({ type: 'sawtooth', gain: 0.06, lp: 1200, to: 440 })); break;
    case 'fire': noiseHit(0.05, 2000 + rr(-800, 2000), o({ gain: 0.05, q: 3 })); break;
    case 'land': noiseHit(0.12, 400, o({ gain: 0.12, ft: 'lowpass' })); break;
    case 'hop': tone(400, 0.1, { type: 'triangle', gain: 0.07, to: 700 }); break;
    case 'win': [62, 66, 69, 74, 78, 81].forEach((n, i) => bell(midi(n + 12), now + i * 0.11, 0.06, aOut(0, 1))); break;
    case 'star': bell(midi(86), now, 0.06, aOut(0, 0.6)); bell(midi(91), now + 0.06, 0.04, aOut(0, 0.6)); break;
    case 'lose': [69, 65, 62, 57].forEach((n, i) => tone(midi(n), 0.4, { type: 'triangle', gain: 0.1, at: now + i * 0.2 })); break;
  }
}
// ---- a small folk tune: lute-like plucks over a drone, one theme per area ----
const MUS = { on: false, next: 0, step: 0, theme: 0, timer: null };
const THEMES = [
  { bpm: 96, chords: [[50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66], [47, 54, 59, 62], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 69]] },
  { bpm: 88, chords: [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [40, 47, 52, 56], [45, 52, 57, 60], [48, 55, 60, 64], [43, 50, 55, 59], [40, 47, 52, 59]] },
  { bpm: 104, chords: [[38, 45, 50, 53], [36, 43, 48, 52], [34, 41, 46, 50], [33, 40, 45, 49], [38, 45, 50, 53], [41, 48, 53, 57], [36, 43, 48, 52], [33, 45, 49, 52]] },
];
function pluck(f, at, g) { tone(f, 0.9, { type: 'triangle', gain: g, at, att: 0.003, dest: AU.mus }); tone(f * 2, 0.25, { type: 'sine', gain: g * 0.3, at, dest: AU.mus }); }
function musicStart(theme) {
  MUS.theme = theme || 0; if (MUS.on || !AU.ready) return; MUS.on = true; MUS.next = AU.ctx.currentTime + 0.1; MUS.step = 0;
  MUS.timer = setInterval(musicTick, 60);
}
function musicStop() { MUS.on = false; clearInterval(MUS.timer); }
function musicTick() {
  if (!AU.ready || !MUS.on) return; const ctx = AU.ctx; const th = THEMES[MUS.theme]; const sp = 60 / th.bpm / 2;
  while (MUS.next < ctx.currentTime + 0.25) {
    const bar = Math.floor(MUS.step / 8) % th.chords.length, s = MUS.step % 8; const ch = th.chords[bar];
    if (AU.musicOn && !AU.muted) {
      if (s === 0) tone(midi(ch[0] - 12), sp * 7.5, { type: 'sine', gain: 0.12, at: MUS.next, att: 0.05, dest: AU.mus });
      const pat = [0, 2, 1, 3, 2, 1, 3, 2]; pluck(midi(ch[pat[s]] + 12), MUS.next, s % 2 ? 0.05 : 0.08);
      if (s === 4 && bar % 2) pluck(midi(ch[3] + 24), MUS.next, 0.035);
    }
    MUS.next += sp; MUS.step++;
  }
}
function setMuted(m) { AU.muted = m; if (AU.master) AU.master.gain.value = m ? 0 : 0.9; }

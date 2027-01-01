/* Gitarøkta: lyd. Metronom, gitarstrenger (som i Form & Farge) og en liten backing-trio. */
(function () {
'use strict';
let AC, M, NB; const cache = {};
const hz = m => 440 * 2 ** ((m - 69) / 12);
function ac() {
  if (!AC) {
    try { navigator.audioSession && (navigator.audioSession.type = 'playback'); } catch (e) {}
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const c = AC.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 3; M = AC.createGain(); M.gain.value = .8; M.connect(c); c.connect(AC.destination);
    NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state !== 'running') AC.resume(); return AC;
}
function ks(m) {
  if (cache[m]) return cache[m];
  const sr = AC.sampleRate, f = hz(m), N = Math.max(2, Math.floor(sr / f - .5)), T = m < 52 ? 4 : 3, len = Math.floor(sr * 2.6), b = AC.createBuffer(1, len, sr), d = b.getChannelData(0), P = Math.max(1, Math.round(N * .16)), e = new Float32Array(N);
  let p = 0, pk = 0; for (let i = 0; i < N; i++) { p = p * .42 + (Math.random() * 2 - 1) * .58; e[i] = p; }
  for (let i = N - 1; i >= P; i--) e[i] -= e[i - P]; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(e[i])); for (let i = 0; i < N; i++) d[i] = e[i] / pk * .9;
  const rho = Math.pow(.001, 1 / (f * T)); for (let i = N; i < len; i++) d[i] = rho * (.5 * d[i - N] + .5 * (i > N ? d[i - N - 1] : 0));
  const fo = Math.floor(sr * .2); for (let i = 0; i < fo; i++) d[len - 1 - i] *= i / fo;
  return cache[m] = { b, r: f * (N + .5) / sr };
}
let shapeG;
function shape(notes, down) {
  const a = ac(); if (shapeG) shapeG.gain.setTargetAtTime(0, a.currentTime, .03);
  const g = shapeG = a.createGain(); g.gain.value = .55; g.connect(M);
  const ms = notes.map(x => GI.TU[x.s] + x.f), run = ms.length > 5, t = a.currentTime + .04; if (down) ms.reverse();
  const play = (m, at) => { const k = ks(m), s = a.createBufferSource(); s.buffer = k.b; s.playbackRate.value = k.r; s.connect(g); s.start(at); };
  ms.forEach((m, j) => play(m, t + j * (run ? .2 : .26))); if (!run) ms.forEach((m, j) => play(m, t + ms.length * .26 + .15 + j * .02));
}
function env(o, t, v, d, a = .004) { const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); return g; }
function osc(type, f, t, d) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + d + .05); return o; }
function noise(t, d, type, f, v, out) { const s = AC.createBufferSource(), q = AC.createBiquadFilter(); s.buffer = NB; q.type = type; q.frequency.value = f; s.connect(q); env(q, t, v, d, .001).connect(out); s.start(t, Math.random() * .5, d + .05); }
const click = (t, hi, out) => env(osc('triangle', hi ? 1760 : 1175, t, .06), t, hi ? .5 : .32, .06, .001).connect(out);
const kick = (t, v, out) => { const o = osc('sine', 130, t, .22); o.frequency.exponentialRampToValueAtTime(48, t + .09); env(o, t, .75 * v, .22, .002).connect(out); };
const snare = (t, v, out) => { noise(t, .15, 'highpass', 1400, .26 * v, out); env(osc('triangle', 190, t, .1), t, .22 * v, .1, .002).connect(out); };
const hat = (t, v, d, out) => noise(t, d, 'highpass', 7500, .13 * v, out);
function bass(m, t, d, out) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(300, t + d); osc('sawtooth', hz(m), t, d).connect(f); const g = env(f, t, .26, d, .008); osc('sine', hz(m), t, d).connect(env2(t, .3, d, out)); g.connect(out); }
function env2(t, v, d, out) { const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + d); g.connect(out); return g; }
function ep(m, t, d, v, out) { const c = osc('sine', hz(m), t, d), mo = osc('sine', hz(m), t, d), mg = AC.createGain(); mg.gain.setValueAtTime(hz(m) * 1.3, t); mg.gain.exponentialRampToValueAtTime(hz(m) * .15, t + .5); mo.connect(mg); mg.connect(c.frequency); env(c, t, v, d, .006).connect(out); }

/* én sekvenser av gangen: cb(steg, tid) per sekstendel (eller åttendel i swing) */
let seq = null;
function stop() { if (seq) { clearInterval(seq.iv); const g = seq.g; try { g.gain.setTargetAtTime(0, AC.currentTime, .03); } catch (e) {} setTimeout(() => g.disconnect(), 400); seq = null; } }
function start(o) {
  stop(); const a = ac(), g = a.createGain(); g.connect(M); const q = seq = { o, g, i: 0, t: a.currentTime + .12, bpm: o.bpm };
  q.iv = setInterval(() => {
    if (a.state !== 'running') { q.t = Math.max(q.t, a.currentTime + .1); return; }
    if (q.t < a.currentTime - .05) q.t = a.currentTime + .05;
    while (q.t < a.currentTime + .16) {
      const per = o.per, base = 60 / q.bpm / per, sw = o.swing || .5, off = q.i % 2 ? base * (2 * sw - 1) : 0, i = q.i, at = q.t + off;
      o.play(i, at, base, g); if (o.see) setTimeout(() => { if (seq === q) o.see(i); }, Math.max(0, (at - a.currentTime) * 1000));
      q.i++; q.t += base;
    }
  }, 30);
}
const metro = (bpm, see, per = 1) => start({ bpm, per, see, play: (i, t, b, g) => { if (i % per === 0) click(t, i % (4 * per) === 0, g); } });
let KEYS = 1;
function voic(root, q) { const e = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [4, 7, 11, 14], 7: [4, 10, 14], m7: [3, 7, 10, 14], m7b5: [0, 3, 6, 10] }[q]; return e.map(x => { let m = root + x; while (m > 67) m -= 12; while (m < 55) m += 12; return m; }); }
function band(bk, key, bpm, see) {
  const N = bk.ch.length, sw = bk.st === 'swing', per = sw ? 2 : 4, bar = 4 * per;
  const R = bk.ch.map(([d]) => { let m = 36 + (key + d) % 12; if (m < 40) m += 12; return m; });
  start({ bpm, per, swing: sw ? .64 : .55, see: i => see(i - bar, per), play(i0, t, b, g) {
    const i = i0 - bar; if (i < 0) { if (i0 % per === 0) click(t, i0 === 0, g); return; }
    const s = i % bar, bi = Math.floor(i / bar), c = bi % N, [d, q] = bk.ch[c], rt = R[c], fifth = q === 'm7b5' ? 6 : 7, third = q[0] === 'm' && q !== 'maj' && q !== 'maj7' ? 3 : 4, beat = 60 / bpm, kr = 60 + (key + d) % 12;
    const keys = (len, v) => { if (KEYS) voic(kr, q).forEach(m => ep(m, t, len, v, g)); };
    if (sw) {
      if (s % 2 === 0) { hat(t, .9, .22, g); if (s === 2 || s === 6) hat(t, 1.3, .04, g); } else if (s === 3 || s === 7) hat(t, .7, .14, g);
      if (s === 0) kick(t, .4, g);
      if (s % 2 === 0) { const nx = R[(c + 1) % N], same = nx === rt; const m = [rt, rt + third, rt + fifth, same ? rt + 12 : nx + (nx > rt ? -1 : 1)][s / 2]; bass(m, t, beat * .9, g); }
      if (s === 0 && bi % 2 === 0) keys(beat * 2.6, .07); if (s === 3 && bi % 2) keys(beat * 1.2, .07); if (s === 5 && bi % 2 === 0) keys(beat, .05);
    } else {
      if (s % 2 === 0) hat(t, s % 4 ? .7 : 1, .045, g); else if (s === 7 || s === 15) hat(t, .4, .03, g);
      if (s === 0 || s === 10 || (s === 7 && bi % 2)) kick(t, s ? .75 : 1, g);
      if (s === 4 || s === 12) snare(t, 1, g); if (s === 9 && bi % 2) snare(t, .2, g);
      if (s === 0) bass(rt, t, beat * 1.3, g); if (s === 7) bass(rt, t, beat * .4, g); if (s === 10) bass(rt + fifth, t, beat * .8, g); if (s === 14) bass(rt + 12, t, beat * .4, g);
      if (s === 0) keys(beat * 2.4, .075); if (s === 10) keys(beat * 1.3, .05);
    }
  } });
}
/* lett trommegroove til Tempotrappa: åttendeler, tempo kan endres underveis */
const groove = (bpm, see) => start({ bpm, per: 2, see, play(i, t, b, g) { const s = i % 8; if (i < 8) { if (s % 2 === 0) click(t, s === 0, g); return; } hat(t, s % 2 ? .5 : .9, .045, g); if (s === 0 || s === 5) kick(t, s ? .7 : 1, g); if (s === 2 || s === 6) snare(t, .8, g); } });
function strum(notes) { const a = ac(); if (shapeG) shapeG.gain.setTargetAtTime(0, a.currentTime, .03); const g = shapeG = a.createGain(); g.gain.value = .55; g.connect(M); notes.forEach((x, j) => { const k = ks(GI.TU[x.s] + x.f), s = a.createBufferSource(); s.buffer = k.b; s.playbackRate.value = k.r; s.connect(g); s.start(a.currentTime + .03 + j * .025); }); }
/* ok(n): lyden stiger jo flere på rad */
function ok(n) { const a = ac(), t = a.currentTime + .02, P = [0, 2, 4, 7, 9, 12, 14, 16, 19], b = 76 + P[Math.min(Math.max(n - 1, 0), P.length - 1)]; [0, 7].forEach((x, j) => env(osc('triangle', hz(b + x), t + j * .07, .25), t + j * .07, .11, .25).connect(M)); }
function bad() { const a = ac(), t = a.currentTime + .01, o = osc('triangle', 150, t, .22); o.frequency.exponentialRampToValueAtTime(80, t + .2); env(o, t, .25, .22).connect(M); }

/* mikrofon: samme tonegjenkjenning som i Finn noten */
let MS = null, LI = 0;
function pitch(x, sr) {
  const n = x.length; let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; const rms = Math.sqrt(e / n); if (rms < .005) return [0, rms];
  const minL = Math.floor(sr / 1400), maxL = Math.min(Math.floor(sr / 70), n >> 1), ns = new Float32Array(maxL + 2);
  for (let L = minL; L <= maxL + 1; L++) { let r = 0, m = 0; for (let i = 0; i < n - L; i++) { const a = x[i], b = x[i + L]; r += a * b; m += a * a + b * b; } ns[L] = m ? 2 * r / m : 0; }
  let L = minL; while (L < maxL && ns[L] > 0) L++; const pk = []; let pos = false, bi = 0, bv = -1, mx = 0;
  for (; L <= maxL; L++) { if (ns[L] > 0) { pos = true; if (ns[L] > bv) { bv = ns[L]; bi = L; } } else if (pos) { pk.push([bi, bv]); mx = Math.max(mx, bv); pos = false; bv = -1; } }
  if (!pk.length || mx < .65) return [0, rms]; const p = pk.find(q => q[1] >= .88 * mx)[0], a = ns[p - 1], b = ns[p], c = ns[p + 1], d = a - 2 * b + c, sh = d ? (a - c) / (2 * d) : 0;
  return [sr / (p + sh), rms];
}
async function micOn() {
  ac(); if (MS) return true;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw 0;
    try { navigator.audioSession && (navigator.audioSession.type = 'play-and-record'); } catch (e) {}
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const an = AC.createAnalyser(); an.fftSize = 2048; const src = AC.createMediaStreamSource(st); src.connect(an); MS = { st, an, src, buf: new Float32Array(2048) }; return true;
  } catch (e) { try { navigator.audioSession && (navigator.audioSession.type = 'playback'); } catch (_) {} return false; }
}
function micOff() { clearInterval(LI); if (MS) { MS.st.getTracks().forEach(t => t.stop()); MS.src.disconnect(); MS = null; try { navigator.audioSession && (navigator.audioSession.type = 'playback'); } catch (e) {} } }
/* cb(midi, antall like målinger på rad, nytt anslag) */
function listen(cb) {
  clearInterval(LI); if (!MS) return; let last = -1, cnt = 0, prev = 0, on = false;
  LI = setInterval(() => {
    if (!MS) return; MS.an.getFloatTimeDomainData(MS.buf); const [f, rms] = pitch(MS.buf, AC.sampleRate);
    if (rms > Math.max(.01, prev * 1.5)) on = true; prev = rms * .5 + prev * .5; if (!f) { cnt = 0; last = -1; return; }
    const m = Math.round(69 + 12 * Math.log2(f / 440)); if (m === last) cnt++; else { last = m; cnt = 1; } if (cb(m, cnt, on)) on = false;
  }, 30);
}
function chime(end) { const a = ac(), t = a.currentTime + .03; (end ? [0, 4, 7, 12] : [0, 7]).forEach((x, j) => env(osc('triangle', hz(76 + x), t + j * .1, .6), t + j * .1, .16, .6).connect(M)); }
window.LYD = { ac, stop, metro, groove, band, shape, strum, ok, bad, chime, micOn, micOff, listen, unlisten: () => clearInterval(LI), bpm: b => { if (seq) seq.bpm = b; }, keys: v => v == null ? KEYS : (KEYS = v), on: () => !!seq, suspend: () => AC && AC.suspend() };
})();

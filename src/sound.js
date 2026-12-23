// All sound is generated here. Nothing plays until unlock() runs inside a tap.
let ac, out, noiseBuf; export let on = false;
export function unlock() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!out) { const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .55; out.connect(c); c.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } on = true; } catch { on = false; } }
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(f, at = 0, d = .12, v = .2, type = 'square', to) { if (!on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .005, d, v); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(at = 0, d = .3, v = .3, f = 1200, q = .8, type = 'bandpass', a = .005, to) { if (!on) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, a, d, v); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + a + d + .05); }
const seq = (notes, step, v = .13, type = 'square') => notes.forEach((n, i) => n && tone(440 * 2 ** ((n - 69) / 12), i * step, step * .95, v, type));
export const sfx = {
  blip: () => tone(660, 0, .06, .12), ok: () => seq([72, 76, 79], .07), no: () => seq([55, 50], .12),
  beat: () => { tone(110, 0, .25, .5, 'sine', 55); tone(440, 0, .08, .16); }, go: () => { tone(880, 0, .3, .3); tone(1320, 0, .3, .15); },
  slam: () => { tone(90, 0, .5, .8, 'sine', 32); hiss(0, .25, .5, 300, .7, 'lowpass'); },
  crush: k => { tone(130, 0, .5, .9, 'sine', 30); hiss(0, .12, .8, 2500, .5); for (let i = 0; i < 4 + k * 10; i++) hiss(.05 + i * .045 + Math.random() * .03, .05, .3, 1800 + Math.random() * 3500, 6); hiss(.02, .5, .35, 5000, 1, 'highpass'); },
  fizz: (k = .5) => { hiss(.05, .8 + k * 1.4, .16 + k * .2, 6500, .6, 'highpass', .02); hiss(.05, .5 + k, .2, 3200, 1.2, 'bandpass', .02, 900); },
  kiai: () => { tone(420, 0, .12, .2, 'sawtooth', 760); tone(760, .12, .28, .3, 'sawtooth', 300); hiss(.12, .25, .25, 1500, 1.5); },
  crowd: (v = .5, d = 2.2) => { hiss(0, d, v * .5, 900, .6, 'bandpass', .35, 600); hiss(.05, d * .8, v * .35, 1700, .9, 'bandpass', .25); }, groan: () => { hiss(0, 1.2, .3, 420, 1.4, 'bandpass', .2, 220); tone(180, .1, .9, .06, 'sawtooth', 110); },
  intro: () => { seq([40, 40, 52, 40, 43, 40, 50, 48, 40, 40, 52, 40, 43, 45, 46, 47], .13, .2, 'sawtooth'); [0, 4, 8, 12].forEach(i => tone(100, i * .13, .15, .6, 'sine', 40)); },
  tally: () => tone(990, 0, .03, .07), win: () => seq([60, 64, 67, 72, 0, 67, 72], .11, .18),
  champion: () => { seq([60, 60, 60, 60, 0, 56, 58, 60, 0, 58, 60], .17, .2); seq([48, 48, 48, 48, 0, 44, 46, 48, 0, 46, 48], .17, .2, 'triangle'); sfx.crowd(1, 5); },
  pole: () => hiss(0, 1.5, .1, 200, 3, 'bandpass', .8, 2400),
};
export function say(text, rate = .85) { try { if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = .1; u.rate = rate; u.lang = 'en-US'; speechSynthesis.speak(u); } catch { /* no voice on this device */ } }

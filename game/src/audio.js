// Tiny WebAudio bleeps only — no audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
  return muted;
}
export function isMuted() {
  return muted;
}

function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function beep(freq, dur = 0.1, type = 'sine', vol = 0.1, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(vol, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur);
}

export function countdownBeep(final) {
  beep(final ? 880 : 440, final ? 0.28 : 0.12, 'square', 0.08);
}

export function clickBeep() {
  beep(660, 0.06, 'sine', 0.07);
}

export function finishFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.16, 'triangle', 0.1, i * 0.13));
}

export function scrapeBeep() {
  beep(180, 0.05, 'sawtooth', 0.03);
}

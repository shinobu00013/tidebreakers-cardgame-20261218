// audio.js — tiny WebAudio sea-shanty blips, no audio files needed.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  pick: () => tone(660, 0.07, 'triangle', 0.05),
  play: () => { tone(392, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.06, 0.06); },
  foePlay: () => tone(262, 0.12, 'triangle', 0.06),
  winTrick: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'sine', 0.08, i * 0.07)),
  loseTrick: () => [392, 330, 262].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, i * 0.08)),
  tide: () => tone(880, 0.2, 'sine', 0.045),
  victory: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, i * 0.13)),
  defeat: () => [440, 415, 349, 262].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, i * 0.17)),
};

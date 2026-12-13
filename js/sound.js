// Little sound effects made on the fly with the Web Audio API (no sound files to download).
// Sound.play('tap' | 'right' | 'wrong' | 'star' | 'trophy' | 'buy' | 'pop'), Sound.muted / Sound.toggle().

const Sound = (() => {
  const KEY = 'learn-muted';
  let ctx = null;
  let muted = localStorage.getItem(KEY) === '1';

  const audio = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  // One soft note: frequency (Hz), when (s from now), length (s), wave shape, loudness.
  const note = (freq, when = 0, len = 0.15, type = 'sine', vol = 0.18) => {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + when;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
  };
  const slide = (from, to, len = 0.25, type = 'triangle', vol = 0.15) => {
    const a = audio();
    if (!a) return;
    const t = a.currentTime;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + len);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
  };

  const SOUNDS = {
    tap: () => note(660, 0, 0.07, 'triangle', 0.08),
    pop: () => slide(400, 900, 0.12, 'sine', 0.12),
    right: () => { note(784, 0, 0.12); note(1047, 0.1, 0.22); },
    wrong: () => slide(330, 200, 0.28, 'triangle', 0.12),
    star: () => [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.08, 0.22, 'sine', 0.16)),
    buy: () => { note(1319, 0, 0.1, 'square', 0.06); note(1760, 0.09, 0.25, 'square', 0.06); },
    trophy: () => {
      [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.13, 0.2, 'triangle', 0.18));
      [1047, 1319, 1568].forEach((f) => note(f, 0.6, 0.7, 'sine', 0.12));
    },
  };

  const play = (name) => {
    if (muted || !SOUNDS[name]) return;
    try { SOUNDS[name](); } catch { /* sound is optional */ }
  };
  const toggle = () => {
    muted = !muted;
    localStorage.setItem(KEY, muted ? '1' : '0');
    if (!muted) play('pop');
    return muted;
  };

  return { play, toggle, context: audio, get muted() { return muted; } };
})();

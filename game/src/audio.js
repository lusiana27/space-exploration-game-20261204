// audio.js — sounds, synthesized live with WebAudio. No audio files, no
// network: every blip is an oscillator the game builds when it needs it.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = AC ? new AC() : null;
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

// A short tone: frequency in Hz, length in seconds, kind of wave, volume.
export function blip(freq, dur = 0.08, type = 'sine', vol = 0.05) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here never stops the game.
  }
}

// Named game sounds, one line each at the call site.
export const sfx = {
  thrust() { blip(90, 0.05, 'sawtooth', 0.015); },
  scan() { blip(660, 0.12, 'sine', 0.06); setTimeout(() => blip(990, 0.12, 'sine', 0.05), 90); },
  discovery() { blip(523, 0.1, 'triangle', 0.07); setTimeout(() => blip(784, 0.16, 'triangle', 0.07), 110); },
  dock() { blip(392, 0.1, 'square', 0.04); setTimeout(() => blip(523, 0.14, 'square', 0.04), 100); },
  alarm() { blip(220, 0.18, 'sawtooth', 0.06); setTimeout(() => blip(185, 0.22, 'sawtooth', 0.06), 160); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.07), i * 130));
  },
};

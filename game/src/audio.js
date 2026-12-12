// Tiny WebAudio synth: no audio files, every sound is an oscillator envelope.
let ctx = null;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  card: () => tone(620, 0.09, 'triangle', 0.1, 880),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.14, 70); tone(90, 0.2, 'square', 0.08, 50); },
  block: () => tone(320, 0.12, 'square', 0.07, 240),
  hurt: () => tone(240, 0.22, 'sawtooth', 0.13, 110),
  turn: () => tone(440, 0.1, 'triangle', 0.09, 560),
  gold: () => { tone(990, 0.09, 'sine', 0.1); tone(1320, 0.14, 'sine', 0.1, null, 0.07); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.17)),
};

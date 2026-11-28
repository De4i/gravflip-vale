// Sound: tiny WebAudio beeps, built the moment the player first acts (browsers allow audio only after
// a gesture). No files, no assets: every tone is an oscillator with a short envelope.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** One shaped tone, sliding from `from` to `to` hertz over `dur` seconds. */
  function tone(from, to, dur, type, volume, delay = 0) {
    const audio = ensure();
    if (!audio) return;
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const sounds = {
    dig: () => tone(190, 85, 0.09, 'square', 0.05),
    place: () => tone(300, 180, 0.1, 'triangle', 0.06),
    flip: () => {
      tone(160, 620, 0.28, 'sine', 0.07);
      tone(240, 960, 0.34, 'triangle', 0.04, 0.03);
    },
    crystal: () => {
      tone(700, 700, 0.1, 'triangle', 0.06);
      tone(940, 940, 0.1, 'triangle', 0.06, 0.08);
      tone(1400, 1400, 0.18, 'sine', 0.05, 0.16);
    },
    lose: () => {
      tone(320, 70, 0.5, 'sawtooth', 0.06);
      tone(150, 40, 0.6, 'square', 0.04, 0.05);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.055, i * 0.11));
    },
    start: () => {
      tone(330, 440, 0.12, 'triangle', 0.05);
      tone(440, 660, 0.16, 'sine', 0.05, 0.09);
    },
  };

  return {
    play(name) {
      const sound = sounds[name];
      if (sound) sound();
    },
    unlock() {
      ensure();
    },
  };
}

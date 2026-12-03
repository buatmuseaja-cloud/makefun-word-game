// Tiny synthesized sounds (WebAudio, no audio files): a click for picking a tile, a
// rising arpeggio for a forged word, a low buzz for a wrong word, a tick for the last
// ten seconds. Created lazily on the first user gesture, so it never blocks boot.
export function createSound() {
  let audio = null;

  function ensure() {
    if (audio) return audio;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
    } catch {
      return null;
    }
    return audio;
  }

  function tone(freq, start, duration, type, volume) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    pick() {
      tone(660, 0, 0.07, 'triangle', 0.12);
    },
    forge(multiplier) {
      const base = [523, 659, 784];
      base.forEach((freq, i) => tone(freq, i * 0.07, 0.16, 'triangle', 0.14));
      if (multiplier > 1) tone(1047, 0.24, 0.2, 'triangle', 0.12);
    },
    bad() {
      tone(160, 0, 0.22, 'sawtooth', 0.1);
      tone(110, 0.05, 0.25, 'sawtooth', 0.08);
    },
    hint() {
      tone(880, 0, 0.1, 'sine', 0.1);
    },
    tick() {
      tone(1200, 0, 0.04, 'square', 0.05);
    },
    over() {
      [392, 330, 262].forEach((freq, i) => tone(freq, i * 0.12, 0.24, 'triangle', 0.12));
    },
  };
}

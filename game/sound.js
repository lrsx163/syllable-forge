// sound.js — the forge's voice, synthesized with WebAudio so the game ships no audio files.
// A hammer clink for a forged word (brighter as the streak grows), a dull buzz for a miss,
// a soft tick for tile picks, a countdown tick in the last seconds, and a short chime when
// the round ends. Everything is best-effort: browsers that block audio simply stay silent.

let ctx = null;
let muted = false;

/** Lazily create the audio context on the first user gesture, as browsers require. */
function ensureContext() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** One enveloped oscillator note: frequency, seconds from now, length, waveform, volume. */
function note(freq, delay, length, type = "sine", volume = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

/** A metallic clink: a bright partial stack that decays fast, like steel on the anvil. */
function clink(baseFreq, volume = 0.1) {
  note(baseFreq, 0, 0.18, "triangle", volume);
  note(baseFreq * 2.76, 0, 0.1, "sine", volume * 0.5);
  note(baseFreq * 5.4, 0, 0.05, "sine", volume * 0.25);
}

export const sound = {
  /** Call from any click/key handler so the context unlocks before it is needed. */
  unlock() {
    const ac = ensureContext();
    if (ac && ac.state === "suspended") ac.resume();
  },
  setMuted(value) {
    muted = Boolean(value);
  },
  isMuted() {
    return muted;
  },
  /** Picking a tile up: a soft wooden tick. */
  pick() {
    note(620, 0, 0.06, "triangle", 0.05);
  },
  /** Putting a tile back: a lower tick. */
  unpick() {
    note(420, 0, 0.06, "triangle", 0.04);
  },
  /** A forged word: the hammer rings, higher with each streak step. */
  forged(streak = 1) {
    const step = Math.min(streak, 10);
    clink(520 + step * 40, 0.11);
    note(780 + step * 40, 0.05, 0.16, "sine", 0.06);
  },
  /** A streak bonus lands: a little two-note sparkle over the clink. */
  bonus() {
    note(1046, 0.08, 0.14, "sine", 0.07);
    note(1568, 0.16, 0.2, "sine", 0.06);
  },
  /** A miss: the metal cracks — a short low buzz. */
  miss() {
    note(140, 0, 0.16, "sawtooth", 0.06);
    note(110, 0.02, 0.18, "square", 0.03);
  },
  /** Shuffling the rack: three quick ticks. */
  shuffle() {
    note(500, 0, 0.05, "triangle", 0.04);
    note(560, 0.05, 0.05, "triangle", 0.04);
    note(640, 0.1, 0.05, "triangle", 0.04);
  },
  /** The last-seconds countdown tick. */
  tick() {
    note(880, 0, 0.05, "sine", 0.05);
  },
  /** Round over: a small rising chime, brighter with more stars. */
  over(stars = 0) {
    const base = [523, 659, 784];
    base.forEach((f, i) => note(f, i * 0.09, 0.3, "sine", 0.07));
    if (stars >= 2) note(1046, 0.28, 0.35, "sine", 0.07);
    if (stars >= 3) note(1318, 0.38, 0.45, "sine", 0.07);
  },
};

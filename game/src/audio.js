// VOIDLIGHT EXPEDITION — sound: a tiny WebAudio synth, no audio files.
// Short blips for survey ticks, mining clinks, alarms and the finish fanfare.
// Created lazily on first user gesture so browsers allow it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, kind, gainValue, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    get muted() { return muted; },
    blip() { tone(880, 0.09, 'sine', 0.05); },
    surveyTick() { tone(1320, 0.05, 'square', 0.025); },
    surveyed() {
      tone(523, 0.12, 'sine', 0.07);
      tone(784, 0.16, 'sine', 0.07, 0.1);
      tone(1046, 0.22, 'sine', 0.07, 0.2);
    },
    mined() { tone(392, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.06, 0.07); },
    hit() { tone(140, 0.18, 'sawtooth', 0.09); },
    alarm() { tone(220, 0.3, 'sawtooth', 0.06); tone(180, 0.3, 'sawtooth', 0.06, 0.15); },
    docked() { tone(660, 0.1, 'sine', 0.05); tone(880, 0.14, 'sine', 0.05, 0.09); },
    fanfare() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.28, 'triangle', 0.08, i * 0.12));
    },
  };
}

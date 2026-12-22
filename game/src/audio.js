// All sound is synthesised in WebAudio: engine hum, drift hiss, item chimes,
// the countdown beeps and a little lagoon marimba loop. No audio files.

export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let musicTimer = 0;
  let noteStep = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];

  return {
    unlock() { ensure(); },
    engine(speedRatio, drifting, racing) {
      if (!ctx || !engineOsc) return;
      const target = racing ? 0.028 + speedRatio * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(70 + speedRatio * 210 + (drifting ? 26 : 0), ctx.currentTime, 0.05);
    },
    music(dt, racing) {
      if (!ctx || !racing) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 0.42;
        const note = SCALE[noteStep % SCALE.length];
        noteStep += 1;
        tone(note, 0.34, 'triangle', 0.045);
        if (noteStep % 4 === 0) tone(note / 2, 0.8, 'sine', 0.05);
      }
    },
    beep(final) { if (ensure()) tone(final ? 1046 : 523, final ? 0.55 : 0.22, 'square', 0.12); },
    pickup() { tone(880, 0.12, 'sine', 0.14); tone(1318, 0.2, 'sine', 0.14, null, 0.07); },
    item(id) {
      if (id === 'pearl' || id === 'tide') tone(392, 0.5, 'sawtooth', 0.08, 1174);
      else if (id === 'bubble') tone(659, 0.35, 'sine', 0.14, 988);
      else if (id === 'comet') tone(1568, 0.45, 'triangle', 0.13, 523);
      else tone(330, 0.25, 'sine', 0.12, 196);
    },
    driftBoost(gold) { tone(gold ? 784 : 587, 0.45, 'sawtooth', 0.09, gold ? 1568 : 1174); },
    pad() { tone(523, 0.35, 'sawtooth', 0.07, 1046); },
    bump() { tone(140, 0.14, 'square', 0.1, 90); },
    spin() { tone(900, 0.7, 'triangle', 0.14, 180); },
    shieldPop() { tone(1180, 0.2, 'sine', 0.15, 620); },
    lap(final) {
      tone(784, 0.16, 'square', 0.1);
      tone(988, 0.16, 'square', 0.1, null, 0.14);
      if (final) tone(1318, 0.5, 'square', 0.12, null, 0.28);
    },
    fanfare() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, null, i * 0.16));
    },
  };
}

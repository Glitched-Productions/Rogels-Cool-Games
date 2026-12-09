/* All sounds are synthesised with Web Audio, so there are no audio files to host. */
(function (CR) {
  'use strict';

  let ctx = null;
  let noiseBuffer = null;

  function context() {
    if (!CR.save.settings.sound) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function envelope(c, vol, start, duration) {
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    gain.connect(c.destination);
    return gain;
  }

  function tone(from, to, type, duration, vol, delay = 0) {
    const c = context();
    if (!c) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    osc.connect(envelope(c, vol, start, duration));
    osc.start(start);
    osc.stop(start + duration);
  }

  function noise(duration, vol, cutoff, delay = 0) {
    const c = context();
    if (!c) return;
    if (!noiseBuffer) {
      noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const start = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    src.connect(filter);
    filter.connect(envelope(c, vol, start, duration));
    src.start(start);
    src.stop(start + duration);
  }

  CR.audio = {
    unlock() { context(); },
    jump()   { tone(180, 360, 'triangle', 0.12, 0.13); },
    bump()   { tone(120, 80, 'square', 0.07, 0.05); },
    coin()   { tone(750, 1100, 'sine', 0.08, 0.1); tone(1100, 1500, 'sine', 0.12, 0.1, 0.07); },
    power()  { [520, 660, 880, 1040].forEach((f, i) => tone(f, f * 1.1, 'triangle', 0.1, 0.1, i * 0.06)); },
    shield() { tone(900, 200, 'square', 0.25, 0.08); noise(0.2, 0.2, 3000); },
    hit()    { tone(220, 40, 'sawtooth', 0.35, 0.25); noise(0.15, 0.2, 900); },
    splash() { noise(0.45, 0.35, 2200); },
    buy()    { [660, 880, 1320].forEach((f, i) => tone(f, f, 'sine', 0.14, 0.1, i * 0.08)); },
    deny()   { tone(180, 120, 'sawtooth', 0.18, 0.08); },
    alarm()  { for (let i = 0; i < 4; i++) tone(880, 880, 'square', 0.1, 0.035, i * 0.25); },
    horn()   { tone(311, 305, 'sawtooth', 0.5, 0.05, 0); tone(370, 362, 'sawtooth', 0.5, 0.05, 0); },
    screech(){ tone(1900, 900, 'sawtooth', 0.35, 0.07); tone(2100, 1000, 'square', 0.3, 0.03, 0.12); },
    mission(){ [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 'triangle', 0.16, 0.09, i * 0.09)); }
  };
})(window.CR);

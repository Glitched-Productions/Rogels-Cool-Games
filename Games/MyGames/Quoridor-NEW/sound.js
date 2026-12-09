/* Tiny Web Audio synth for sound effects (no audio files needed). */
(function (root) {
  'use strict';
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(type, f0, f1, dur, vol, delay) {
    var a = ensure();
    if (!a) return;
    var t = a.currentTime + (delay || 0);
    var osc = a.createOscillator();
    var g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function play(kind) {
    if (muted) return;
    try {
      if (kind === 'move') blip('triangle', 300, 600, 0.15, 0.15);
      else if (kind === 'wall') { blip('sawtooth', 160, 90, 0.22, 0.12); blip('square', 90, 60, 0.12, 0.06); }
      else if (kind === 'error') blip('square', 130, 80, 0.25, 0.1);
      else if (kind === 'win') [400, 520, 659, 880].forEach(function (f, i) { blip('sine', f, f, 0.22, 0.15, i * 0.1); });
      else if (kind === 'lose') [440, 370, 311, 220].forEach(function (f, i) { blip('triangle', f, f, 0.25, 0.14, i * 0.13); });
    } catch (e) { /* audio blocked: ignore */ }
  }

  root.QuoridorSound = {
    play: play,
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})(window);

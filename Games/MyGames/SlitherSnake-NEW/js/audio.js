/* ==========================================================================
   audio.js — tiny synthesised sound effects (no audio files needed)
   ========================================================================== */
(function (S) {
    'use strict';

    let ctx = null;
    let master = null;

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try {
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = 0.16;
                master.connect(ctx.destination);
            } catch (e) { ctx = null; return null; }
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function tone(freq, dur, opts) {
        opts = opts || {};
        const c = ensure();
        if (!c || S.state.muted) return;
        const t0 = c.currentTime + (opts.delay || 0);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = opts.type || 'square';
        osc.frequency.setValueAtTime(freq, t0);
        if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
        const vol = opts.vol || 1;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
    }

    const sfx = {
        eat()   { tone(520, 0.09, { type: 'triangle', to: 780, vol: 0.9 }); },
        gold()  { tone(660, 0.09, { type: 'triangle' }); tone(880, 0.09, { type: 'triangle', delay: 0.07 }); tone(1320, 0.16, { type: 'triangle', delay: 0.14 }); },
        rot()   { tone(180, 0.12, { type: 'sawtooth', to: 110, vol: 0.35 }); },
        die()   { tone(260, 0.5, { type: 'sawtooth', to: 45, vol: 0.9 }); tone(130, 0.55, { type: 'square', to: 35, vol: 0.5, delay: 0.04 }); },
        start() { tone(440, 0.07, { type: 'triangle' }); tone(660, 0.1, { type: 'triangle', delay: 0.06 }); },
        buy()   { tone(440, 0.08, { type: 'triangle' }); tone(740, 0.14, { type: 'triangle', delay: 0.07 }); },
        error() { tone(150, 0.14, { type: 'square', vol: 0.5 }); },
        click() { tone(900, 0.03, { type: 'square', vol: 0.25 }); },
        win()   { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', delay: i * 0.09 })); }
    };

    S.audio = {
        play(name) { if (sfx[name]) sfx[name](); },
        unlock: ensure
    };

})(window.Slither);

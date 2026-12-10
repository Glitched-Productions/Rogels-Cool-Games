/* ==========================================================================
   util.js — small helpers + a tiny event bus
   ========================================================================== */
(function (S) {
    'use strict';

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const TAU = Math.PI * 2;

    const decimals = (step) => {
        const s = String(step), i = s.indexOf('.');
        return i === -1 ? 0 : s.length - i - 1;
    };
    // Snap v onto the grid  min, min+step, min+2*step ...  (and kill float noise)
    const snap = (v, min, step) => Number((min + Math.round((v - min) / step) * step).toFixed(decimals(step) + 2));

    const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

    function rgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    // f > 0 lightens towards white, f < 0 darkens towards black
    function shade(hex, f) {
        const c = rgb(hex), t = f < 0 ? 0 : 255, p = Math.abs(f);
        return `rgb(${Math.round((t - c[0]) * p + c[0])},${Math.round((t - c[1]) * p + c[1])},${Math.round((t - c[2]) * p + c[2])})`;
    }
    function mix(hexA, hexB, t) {
        const a = rgb(hexA), b = rgb(hexB);
        return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
    }

    const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

    // --- event bus -------------------------------------------------------
    const handlers = {};
    const bus = {
        on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); },
        emit(evt, a, b) { (handlers[evt] || []).forEach(fn => fn(a, b)); }
    };

    S.util = { clamp, lerp, TAU, decimals, snap, isHex, rgb, shade, mix, easeOutBack };
    S.bus = bus;

})(window.Slither);

/* ==========================================================================
   main.js — boot sequence and the animation loop
   ========================================================================== */
(function (S) {
    'use strict';

    S.shop.hydrate(S.state.upgrades);
    S.shop.init(document.getElementById('shop-items'), document.getElementById('shop-tabs'));
    S.game.reset();
    S.ui.init();

    let last = performance.now();
    function frame(now) {
        const dt = Math.min(100, now - last);   // clamp so a background tab can't cause a huge jump
        last = now;
        S.game.update(dt);
        S.render.draw(dt, now);
        S.ui.tick(dt);
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Offline support. Registered on https (GitHub Pages) only, so local edits are never served stale.
    // Add ?sw to the URL to test it on localhost.
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function () { /* not fatal */ });
        });
    }

})(window.Slither);

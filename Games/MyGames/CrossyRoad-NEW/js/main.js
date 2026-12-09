/* Keyboard, touch and start-up. */
(function (CR) {
  'use strict';

  if (!CR.game) return;   // WebGL failed; game.js has already shown a message

  const KEYS = {
    arrowup: 'forward', w: 'forward',
    arrowdown: 'backward', s: 'backward',
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right'
  };
  const inGame = () => CR.ui.screen === null || CR.ui.screen === 'menu';

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();

    if (CR.ui.loginOpen) {
      if (key === 'escape') CR.ui.closeLogin();
      return;
    }
    if (e.target.matches('input:not([type="checkbox"]), select, textarea')) return;
    if (key === 'z' && !e.repeat) {
      e.preventDefault();
      CR.ui.toggleAdmin();
      return;
    }
    if (key === 'escape' || key === 'p') {
      if (CR.ui.screen === 'shop' || CR.ui.screen === 'settings') CR.ui.back();
      else if (CR.game.state === 'playing') CR.game.pause();
      else if (CR.game.state === 'paused') CR.game.resume();
      return;
    }
    if (KEYS[key]) {
      if (!inGame()) return;
      e.preventDefault();
      if (!e.repeat) CR.game.move(KEYS[key]);
      return;
    }
    if ((key === ' ' || key === 'enter') && !e.target.matches('button, input')) {
      e.preventDefault();
      if (e.repeat) return;
      if (CR.ui.screen === 'over') CR.game.restart();
      else if (CR.ui.screen === 'menu') CR.game.start();
      else if (CR.ui.screen === 'pause') CR.game.resume();
      else if (CR.ui.screen === null && key === ' ') CR.game.move('forward');
    }
  });

  /* Tap to hop forward, swipe to hop in any direction. */
  const stage = document.getElementById('stage');
  let swipe = null;

  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return;
    CR.audio.unlock();
    swipe = { x: e.clientX, y: e.clientY, done: false };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!swipe || swipe.done || !e.isPrimary) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    swipe.done = true;
    if (!inGame()) return;
    if (Math.abs(dx) > Math.abs(dy)) CR.game.move(dx > 0 ? 'right' : 'left');
    else CR.game.move(dy > 0 ? 'backward' : 'forward');
  });

  stage.addEventListener('pointerup', (e) => {
    if (swipe && !swipe.done && e.isPrimary && CR.ui.screen === null) CR.game.move('forward');
    swipe = null;
  });
  stage.addEventListener('pointercancel', () => { swipe = null; });

  /* Hidden admin gesture: press and hold the bottom-right corner for a second. */
  let hold = null;
  const release = () => {
    if (hold) clearTimeout(hold.timer);
    hold = null;
  };
  window.addEventListener('pointerdown', (e) => {
    release();
    const corner = e.clientX > window.innerWidth - 70 && e.clientY > window.innerHeight - 70;
    if (!corner || e.target.closest('button, input, select, #admin')) return;
    hold = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        swipe = null;
        CR.ui.toggleAdmin();
      }, 900)
    };
  });
  window.addEventListener('pointermove', (e) => {
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 20) release();
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('contextmenu', (e) => {
    if (!e.target.matches('input')) e.preventDefault();
  });

  CR.ui.bind();
  CR.startEngine();
  CR.ui.hud(0);
  CR.ui.show('menu');

  // Installable and playable offline once hosted (does nothing when opened as a local file).
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window.CR);

/* Quoridor UI: canvas rendering, input, game flow, AI worker plumbing. */
(function () {
  'use strict';

  var Q = window.Quoridor;
  var AI = window.QuoridorAI;
  var Snd = window.QuoridorSound;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Geometry ---------- */
  var N = 9, CELL = 46, GAP = 12, PAD = 24, U = CELL + GAP;
  var TOTAL = N * CELL + (N - 1) * GAP + PAD * 2;

  var canvas = $('board');
  var ctx = canvas.getContext('2d');
  var scale = 1;

  var COLORS = {
    bg: '#0d1117',
    groove: '#161b22',
    cell: '#21262d',
    cellHover: '#30363d',
    goal0: 'rgba(59,130,246,0.10)',
    goal1: 'rgba(239,68,68,0.10)',
    wall: ['#238636', '#ef4444'],
    pawnA: ['#93c5fd', '#fca5a5'],
    pawnB: ['#1d4ed8', '#b91c1c'],
    glow: ['rgba(59,130,246,0.7)', 'rgba(239,68,68,0.7)']
  };

  function cellX(c) { return PAD + c * U; }
  function cellY(r) { return PAD + r * U; }

  /* ---------- Settings ---------- */
  var STORE = 'rcg-quoridor-v2';
  var settings = { mode: 'ai', elo: 5000, first: 'you', sound: true };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    for (var k in saved) if (k in settings) settings[k] = saved[k];
  } catch (e) { /* storage unavailable */ }
  function saveSettings() {
    try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }

  /* ---------- Game state ---------- */
  var G = {
    s: null,
    history: [],
    over: false,
    thinking: false,
    hover: null,    // {kind:'cell'|'wall', ... , valid}
    pending: null   // touch: wall awaiting confirmation
  };
  var disp = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; // animated pawn centres
  var lastOrient = 0;

  function isAITurn() {
    return settings.mode === 'ai' && G.s.turn === 1 && !G.over;
  }
  function humanCanAct() {
    return !G.over && !G.thinking && !(settings.mode === 'ai' && G.s.turn === 1);
  }

  /* ---------- AI plumbing (Web Worker with main-thread fallback) ---------- */
  var worker = null;
  var aiToken = 0;
  var currentReq = null;

  function makeWorker() {
    if (!window.Worker) return null;
    try {
      var w = new Worker('worker.js');
      w.onmessage = function (e) { onAIResult(e.data.id, e.data.move); };
      w.onerror = function (err) {
        console.warn('Worker failed, falling back to main thread', err);
        try { w.terminate(); } catch (x) { /* ignore */ }
        if (worker === w) worker = null;
        if (currentReq && G.thinking) runOnMainThread(currentReq);
      };
      return w;
    } catch (e) {
      return null; // e.g. opened from file:// in some browsers
    }
  }

  function recentAICells() {
    var out = [];
    for (var i = G.history.length - 1; i >= 0 && out.length < 6; i--) {
      var h = G.history[i];
      if (h.p === 1 && h.m.t === 'p') out.push(h.u.r * 9 + h.u.c);
    }
    return out;
  }

  function askAI() {
    G.thinking = true;
    var id = ++aiToken;
    currentReq = {
      id: id,
      state: Q.cloneState(G.s),
      elo: settings.elo,
      recent: recentAICells(),
      t0: Date.now()
    };
    updateUI();
    if (!worker) worker = makeWorker();
    if (worker) worker.postMessage(currentReq);
    else runOnMainThread(currentReq);
  }

  function runOnMainThread(req) {
    setTimeout(function () {
      var mv = AI.choose(req.state, req.elo, req.recent);
      onAIResult(req.id, mv);
    }, 40);
  }

  function onAIResult(id, move) {
    if (id !== aiToken || !G.thinking) return;
    var wait = Math.max(0, 380 - (Date.now() - currentReq.t0)); // feels more natural
    setTimeout(function () {
      if (id !== aiToken || !G.thinking) return;
      G.thinking = false;
      if (!move) { // should never happen
        finish(0, 'Computer AI has no legal moves');
        return;
      }
      play(move);
    }, wait);
  }

  function cancelAI() {
    aiToken++;
    G.thinking = false;
    if (worker) {
      try { worker.terminate(); } catch (e) { /* ignore */ }
      worker = makeWorker();
    }
  }

  /* ---------- Game flow ---------- */
  function newGame() {
    cancelAI();
    var first = settings.mode === 'ai' && settings.first === 'cpu' ? 1 : 0;
    G.s = Q.createState(first);
    G.history = [];
    G.over = false;
    G.hover = null;
    G.pending = null;
    $('overlay').hidden = true;
    snapPawns();
    refresh();
    if (isAITurn()) askAI();
  }

  function play(m) {
    var p = G.s.turn;
    var u = Q.apply(G.s, m);
    G.history.push({ m: m, u: u, p: p });
    G.hover = null;
    G.pending = null;
    Snd.play(m.t === 'p' ? 'move' : 'wall');

    var w = Q.winner(G.s);
    if (w >= 0) { finish(w, ''); return; }
    refresh();
    if (isAITurn()) askAI();
  }

  function finish(winnerIdx, reason) {
    G.over = true;
    G.thinking = false;
    var title = $('overlayTitle');
    $('overlaySub').textContent = reason || 'Match Concluded';
    var name;
    if (settings.mode === 'ai') name = winnerIdx === 0 ? 'You win!' : 'Computer AI wins!';
    else name = winnerIdx === 0 ? 'Player 1 wins!' : 'Player 2 wins!';
    title.textContent = name;
    title.className = 'overlay-title ' + (winnerIdx === 0 ? 'blue' : 'red');
    $('overlay').hidden = false;
    Snd.play(settings.mode === 'ai' && winnerIdx === 1 ? 'lose' : 'win');
    refresh();
  }

  function resign() {
    if (G.over) return;
    if (!window.confirm('Resign this game?')) return;
    var loser = settings.mode === 'ai' ? 0 : G.s.turn;
    cancelAI();
    var who = settings.mode === 'ai' ? 'You resigned' : 'Player ' + (loser + 1) + ' resigned';
    finish(1 - loser, who);
  }

  function canUndo() {
    if (!G.history.length) return false;
    if (settings.mode === 'ai') return G.history.some(function (h) { return h.p === 0; });
    return true;
  }

  function undo() {
    if (!canUndo()) return;
    cancelAI();
    G.over = false;
    $('overlay').hidden = true;
    var humanPopped = false;
    while (!humanPopped && G.history.length) {
      var h = G.history.pop();
      Q.undo(G.s, h.m, h.u);
      if (settings.mode === 'local' || h.p === 0) humanPopped = true;
    }
    G.hover = null;
    G.pending = null;
    refresh();
    if (isAITurn()) askAI();
  }

  /* ---------- Input ---------- */
  function hitTest(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var bx = (clientX - rect.left) * TOTAL / rect.width - PAD;
    var by = (clientY - rect.top) * TOTAL / rect.height - PAD;
    if (bx < 0 || by < 0) return null;
    var col = Math.floor(bx / U), row = Math.floor(by / U);
    if (col > 8 || row > 8) return null;
    var rx = bx - col * U, ry = by - row * U;
    var inX = rx < CELL, inY = ry < CELL;

    if (inX && inY) return { kind: 'cell', r: row, c: col };
    if (inX && !inY) { // horizontal groove
      if (row > 7) return null;
      lastOrient = 0;
      return { kind: 'wall', o: 0, r: row, c: clamp(rx < CELL / 2 ? col - 1 : col, 0, 7) };
    }
    if (!inX && inY) { // vertical groove
      if (col > 7) return null;
      lastOrient = 1;
      return { kind: 'wall', o: 1, r: clamp(ry < CELL / 2 ? row - 1 : row, 0, 7), c: col };
    }
    if (row > 7 || col > 7) return null; // intersection
    return { kind: 'wall', o: lastOrient, r: row, c: col };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sameTarget(a, b) {
    return a && b && a.kind === b.kind && a.r === b.r && a.c === b.c && a.o === b.o;
  }

  function withValidity(t) {
    if (t.kind === 'wall') t.valid = Q.canPlaceWall(G.s, t.o, t.r, t.c);
    return t;
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    if (!humanCanAct()) { if (G.hover) { G.hover = null; requestDraw(); } return; }
    var t = hitTest(e.clientX, e.clientY);
    if (!sameTarget(t, G.hover)) {
      G.hover = t ? withValidity(t) : null;
      requestDraw();
    }
  }

  function onPointerLeave(e) {
    if (e.pointerType === 'touch') return;
    G.hover = null;
    requestDraw();
  }

  function onPointerUp(e) {
    if (e.button > 0) return;
    if (!humanCanAct()) return;
    var t = hitTest(e.clientX, e.clientY);
    var touch = e.pointerType === 'touch';

    if (!t) { G.pending = null; G.hover = null; setHint(); requestDraw(); return; }

    if (t.kind === 'cell') {
      G.pending = null;
      var ok = Q.pawnMoves(G.s, G.s.turn).some(function (m) { return m.r === t.r && m.c === t.c; });
      if (ok) play({ t: 'p', r: t.r, c: t.c });
      else { Snd.play('error'); G.hover = touch ? null : withValidity(t); requestDraw(); }
      setHint();
      return;
    }

    withValidity(t);
    if (touch) {
      if (G.pending && sameTarget(G.pending, t)) {
        G.pending = null;
        if (t.valid) play({ t: 'w', o: t.o, r: t.r, c: t.c });
        else { Snd.play('error'); G.hover = null; requestDraw(); }
      } else {
        G.pending = t;
        G.hover = t;
        setHint(t.valid ? 'Tap the same spot again to place the wall.' : 'That wall is not allowed there.');
        requestDraw();
      }
      return;
    }
    if (t.valid) play({ t: 'w', o: t.o, r: t.r, c: t.c });
    else { Snd.play('error'); requestDraw(); }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerup', onPointerUp);

  /* ---------- Rendering ---------- */
  var raf = 0;
  function requestDraw() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    var moving = stepAnim();
    render();
    if (moving) requestDraw();
  }

  function pawnTarget(i) {
    return { x: cellX(G.s.c[i]) + CELL / 2, y: cellY(G.s.r[i]) + CELL / 2 };
  }
  function snapPawns() {
    for (var i = 0; i < 2; i++) { var t = pawnTarget(i); disp[i].x = t.x; disp[i].y = t.y; }
  }
  function stepAnim() {
    var moving = false;
    for (var i = 0; i < 2; i++) {
      var t = pawnTarget(i), d = disp[i];
      var dx = t.x - d.x, dy = t.y - d.y;
      if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4) { d.x = t.x; d.y = t.y; }
      else { d.x += dx * 0.35; d.y += dy * 0.35; moving = true; }
    }
    return moving;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wallRect(o, r, c) {
    if (o === 0) return { x: cellX(c), y: cellY(r) + CELL, w: CELL * 2 + GAP, h: GAP };
    return { x: cellX(c) + CELL, y: cellY(r), w: GAP, h: CELL * 2 + GAP };
  }

  function drawWall(o, r, c, fill, glow, stroke) {
    var w = wallRect(o, r, c);
    ctx.save();
    if (glow) { ctx.shadowColor = fill; ctx.shadowBlur = 8; }
    ctx.fillStyle = fill;
    roundRect(w.x, w.y, w.w, w.h, 4);
    ctx.fill();
    ctx.restore();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      roundRect(w.x, w.y, w.w, w.h, 4);
      ctx.stroke();
    }
  }

  function drawPawn(i) {
    var x = disp[i].x, y = disp[i].y, rad = CELL * 0.35;
    var g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, rad);
    g.addColorStop(0, COLORS.pawnA[i]);
    g.addColorStop(1, COLORS.pawnB[i]);
    ctx.save();
    ctx.shadowColor = COLORS.glow[i];
    ctx.shadowBlur = G.s.turn === i && !G.over ? 18 : 8;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  function render() {
    if (!G.s) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, TOTAL, TOTAL);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, TOTAL, TOTAL);

    // grooves
    ctx.fillStyle = COLORS.groove;
    for (var i = 0; i < 8; i++) {
      var off = PAD + (i + 1) * CELL + i * GAP;
      ctx.fillRect(PAD, off, TOTAL - PAD * 2, GAP);
      ctx.fillRect(off, PAD, GAP, TOTAL - PAD * 2);
    }

    var canAct = humanCanAct();
    var hov = G.hover;
    var moves = canAct ? Q.pawnMoves(G.s, G.s.turn) : [];

    // cells
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var hot = hov && hov.kind === 'cell' && hov.r === r && hov.c === c;
        ctx.fillStyle = hot ? COLORS.cellHover : COLORS.cell;
        roundRect(cellX(c), cellY(r), CELL, CELL, 6);
        ctx.fill();
        if (r === 0 || r === 8) {
          ctx.fillStyle = r === 0 ? COLORS.goal0 : COLORS.goal1;
          roundRect(cellX(c), cellY(r), CELL, CELL, 6);
          ctx.fill();
        }
      }
    }

    // legal pawn moves
    if (canAct) {
      var tp = G.s.turn;
      var fill = tp === 0 ? 'rgba(59,130,246,0.25)' : 'rgba(239,68,68,0.25)';
      var line = tp === 0 ? 'rgba(59,130,246,0.75)' : 'rgba(239,68,68,0.75)';
      moves.forEach(function (m) {
        ctx.fillStyle = fill;
        ctx.strokeStyle = line;
        ctx.lineWidth = 2;
        roundRect(cellX(m.c) + 2, cellY(m.r) + 2, CELL - 4, CELL - 4, 6);
        ctx.fill();
        ctx.stroke();
      });
    }

    // placed walls
    var last = G.history.length ? G.history[G.history.length - 1] : null;
    G.history.forEach(function (h) {
      if (h.m.t === 'w') drawWall(h.m.o, h.m.r, h.m.c, COLORS.wall[h.p], true,
        h === last ? '#ffffff' : null);
    });

    // last pawn move: mark where it came from
    if (last && last.m.t === 'p') {
      ctx.strokeStyle = last.p === 0 ? 'rgba(147,197,253,0.45)' : 'rgba(252,165,165,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      roundRect(cellX(last.u.c) + 3, cellY(last.u.r) + 3, CELL - 6, CELL - 6, 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // wall ghost
    if (hov && hov.kind === 'wall' && canAct) {
      drawWall(hov.o, hov.r, hov.c,
        hov.valid ? 'rgba(245,158,11,0.55)' : 'rgba(239,68,68,0.45)', false,
        G.pending ? '#ffffff' : null);
    }

    drawPawn(0);
    drawPawn(1);
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = window.devicePixelRatio || 1;
    var px = Math.round(rect.width * dpr);
    if (canvas.width !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    scale = canvas.width / TOTAL;
    requestDraw();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(canvas);
  window.addEventListener('resize', resizeCanvas);

  /* ---------- Side panels ---------- */
  function pips(el, n) {
    var html = '';
    for (var i = 0; i < 10; i++) html += '<span class="pip' + (i < n ? ' on' : '') + '"></span>';
    el.innerHTML = html;
  }

  function notate(h) {
    var f = 'abcdefghi';
    var m = h.m;
    if (m.t === 'p') return f[m.c] + (9 - m.r);
    return 'Wall ' + f[m.c] + (8 - m.r) + (m.o === 0 ? 'h' : 'v');
  }

  function nameOf(p) {
    if (settings.mode === 'ai') return p === 0 ? 'You' : 'CPU';
    return 'P' + (p + 1);
  }

  function updateLog() {
    var log = $('moveLog');
    var html = '';
    G.history.forEach(function (h, i) {
      html += '<li><span class="n">' + (i + 1) + '.</span><span class="who-' + h.p + '">' +
        nameOf(h.p) + '</span><span>' + notate(h) + '</span></li>';
    });
    log.innerHTML = html;
    log.scrollTop = log.scrollHeight;
  }

  function setHint(text) {
    var el = $('boardHint');
    if (text) { el.textContent = text; return; }
    el.textContent = 'Click a highlighted square to move, or the gaps between squares to place a wall.';
    if ('ontouchstart' in window && navigator.maxTouchPoints > 0) {
      el.textContent = 'Tap a highlighted square to move. Tap a gap once to preview a wall, again to place it.';
    }
  }

  function updateUI() {
    var s = G.s;
    $('p1Walls').textContent = s.walls[0];
    $('p2Walls').textContent = s.walls[1];
    pips($('p1Pips'), s.walls[0]);
    pips($('p2Pips'), s.walls[1]);
    $('p1Steps').textContent = Q.dist(s, 0);
    $('p2Steps').textContent = Q.dist(s, 1);
    $('p1Name').textContent = settings.mode === 'ai' ? 'You' : 'Player 1';
    $('p2Name').textContent = settings.mode === 'ai' ? 'Computer AI' : 'Player 2';

    $('card0').className = 'player-card blue' + (!G.over && s.turn === 0 ? ' active' : '');
    $('card1').className = 'player-card red' + (!G.over && s.turn === 1 ? ' active' : '');

    var tc = $('turnCard');
    if (G.over) {
      tc.className = 'turn-card done';
      tc.textContent = 'GAME OVER';
    } else if (G.thinking) {
      tc.className = 'turn-card think';
      tc.textContent = 'AI IS THINKING…';
    } else if (s.turn === 0) {
      tc.className = 'turn-card blue';
      tc.textContent = settings.mode === 'ai' ? 'YOUR TURN' : "PLAYER 1'S TURN";
    } else {
      tc.className = 'turn-card red';
      tc.textContent = settings.mode === 'ai' ? "COMPUTER'S TURN" : "PLAYER 2'S TURN";
    }

    $('btnUndo').disabled = !canUndo();
    $('btnResign').disabled = G.over;
    updateLog();
  }

  function refresh() {
    updateUI();
    requestDraw();
  }

  /* ---------- Controls ---------- */
  function levelFor(elo) {
    if (elo < 1000) return { n: 'Beginner', c: 'lvl-1' };
    if (elo < 3000) return { n: 'Easy', c: 'lvl-2' };
    if (elo < 6000) return { n: 'Hard', c: 'lvl-3' };
    if (elo < 9500) return { n: 'Expert', c: 'lvl-4' };
    return { n: 'Master', c: 'lvl-5' };
  }

  function updateEloBadge() {
    var lv = levelFor(settings.elo);
    var b = $('eloBadge');
    b.textContent = 'ELO ' + settings.elo + ' · ' + lv.n;
    b.className = 'badge ' + lv.c;
  }

  function setMode(mode, silent) {
    settings.mode = mode;
    $('modeAI').classList.toggle('active', mode === 'ai');
    $('modeLocal').classList.toggle('active', mode === 'local');
    $('settingsPanel').classList.toggle('dim', mode !== 'ai');
    saveSettings();
    if (!silent) newGame();
  }

  function setSound(on) {
    settings.sound = on;
    Snd.setMuted(!on);
    $('btnSound').textContent = on ? '🔊' : '🔇';
    saveSettings();
  }

  $('modeAI').addEventListener('click', function () { if (settings.mode !== 'ai') setMode('ai'); });
  $('modeLocal').addEventListener('click', function () { if (settings.mode !== 'local') setMode('local'); });
  $('btnUndo').addEventListener('click', undo);
  $('btnResign').addEventListener('click', resign);
  $('btnRestart').addEventListener('click', newGame);
  $('overlayBtn').addEventListener('click', newGame);
  $('btnSound').addEventListener('click', function () { setSound(!settings.sound); });

  $('eloSlider').addEventListener('input', function () {
    settings.elo = parseInt(this.value, 10);
    updateEloBadge();
  });
  $('eloSlider').addEventListener('change', saveSettings);
  $('firstSelect').addEventListener('change', function () {
    settings.first = this.value;
    saveSettings();
    if (settings.mode === 'ai' && G.history.length === 0) newGame();
  });

  var rules = $('rulesDialog');
  function openRules() {
    if (rules.showModal) rules.showModal(); else rules.setAttribute('open', '');
  }
  function closeRules() {
    if (rules.close) rules.close(); else rules.removeAttribute('open');
  }
  $('btnRules').addEventListener('click', openRules);
  $('rulesClose').addEventListener('click', closeRules);
  $('rulesOk').addEventListener('click', closeRules);

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (rules.open) return;
    var k = e.key.toLowerCase();
    if (k === 'u' || k === 'z') undo();
    else if (k === 'n') newGame();
    else if (k === 'm') setSound(!settings.sound);
  });

  /* ---------- Boot ---------- */
  $('eloSlider').value = settings.elo;
  $('firstSelect').value = settings.first;
  updateEloBadge();
  setSound(settings.sound);
  setMode(settings.mode, true);
  setHint();
  worker = makeWorker();
  resizeCanvas();
  newGame();
})();

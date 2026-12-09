/* Quoridor AI: iterative-deepening negamax with alpha-beta pruning.
 * Strength (the "ELO" slider, 250..10000) controls search depth, thinking
 * time, and how much randomness is allowed when picking among good moves.
 */
(function (root) {
  'use strict';
  var Q = root.Quoridor;
  var WIN = 100000;
  var TIMEOUT = { timeout: true };

  var deadline = 0;
  var useDeadline = false;
  var nodes = 0;

  /* Static evaluation from the point of view of the side to move. */
  function evaluate(s) {
    var me = s.turn, op = 1 - me;
    var dm = Q.dist(s, me), dop = Q.dist(s, op);
    return (dop - dm) * 10 + (s.walls[me] - s.walls[op]) * 1.5 + 2;
  }

  /* Candidate moves for the side to move:
   *  - every pawn move (closest-to-goal first)
   *  - only walls that touch the opponent's shortest path AND are a net gain
   *    (opponent loses more steps than we do).  Illegal walls are rejected. */
  function genMoves(s) {
    var p = s.turn, op = 1 - p, goal = Q.GOAL[p];
    var moves = [];

    var pm = Q.pawnMoves(s, p);
    pm.sort(function (a, b) { return Math.abs(a.r - goal) - Math.abs(b.r - goal); });
    for (var i = 0; i < pm.length; i++) moves.push({ t: 'p', r: pm[i].r, c: pm[i].c });

    if (s.walls[p] > 0) {
      var path = Q.shortestPath(s, op);
      if (path && path.length > 1) {
        var baseOp = path.length - 1;
        var baseMe = Q.dist(s, p);
        var seen = {};
        var walls = [];

        var tryWall = function (o, r, c) {
          if (r < 0 || r > 7 || c < 0 || c > 7) return;
          var key = o * 64 + r * 8 + c;
          if (seen[key]) return;
          seen[key] = 1;
          if (!Q.wallFits(s, o, r, c)) return;
          Q.setWall(s, o, r, c, 1);
          var dOp = Q.dist(s, op);
          var dMe = -1;
          if (dOp > baseOp) dMe = Q.dist(s, p);
          Q.setWall(s, o, r, c, 0);
          if (dOp < 0 || dMe < 0) return; // no gain, or illegal (cuts someone off)
          var net = (dOp - baseOp) - (dMe - baseMe);
          if (net >= 1) walls.push({ t: 'w', o: o, r: r, c: c, net: net });
        };

        for (var k = 0; k < path.length - 1; k++) {
          var a = path[k], b = path[k + 1];
          var ar = (a / 9) | 0, ac = a - ar * 9;
          var br = (b / 9) | 0, bc = b - br * 9;
          if (ar !== br) {
            var mr = Math.min(ar, br);
            tryWall(0, mr, ac - 1);
            tryWall(0, mr, ac);
          } else {
            var mc = Math.min(ac, bc);
            tryWall(1, ar - 1, mc);
            tryWall(1, ar, mc);
          }
        }
        walls.sort(function (x, y) { return y.net - x.net; });
        for (var w = 0; w < walls.length; w++) moves.push(walls[w]);
      }
    }
    return moves;
  }

  function negamax(s, depth, alpha, beta, ply) {
    if (useDeadline && ((++nodes) & 63) === 0 && Date.now() > deadline) throw TIMEOUT;
    var w = Q.winner(s);
    if (w >= 0) return w === s.turn ? WIN - ply : -(WIN - ply);
    if (depth === 0) return evaluate(s);

    var moves = genMoves(s);
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var u = Q.apply(s, m);
      var v = -negamax(s, depth - 1, -beta, -alpha, ply + 1);
      Q.undo(s, m, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  function searchRoot(s, depth, tol, recent) {
    var moves = genMoves(s);
    var results = [];
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var alphaRoot = best === -Infinity ? -Infinity : best - tol;
      var u = Q.apply(s, m);
      var v = -negamax(s, depth - 1, -Infinity, -alphaRoot, 1);
      Q.undo(s, m, u);
      // Discourage shuffling back to a square we were on recently
      if (m.t === 'p' && recent && recent.indexOf(m.r * 9 + m.c) !== -1) v -= 3;
      results.push({ m: m, v: v });
      if (v > best) best = v;
    }
    var cands;
    if (best > WIN / 2) {
      cands = results.filter(function (x) { return x.v === best; }); // fastest win only
    } else {
      cands = results.filter(function (x) { return x.v === best || x.v > best - tol; });
    }
    return { cands: cands, best: best };
  }

  function strip(m) {
    return m.t === 'p' ? { t: 'p', r: m.r, c: m.c } : { t: 'w', o: m.o, r: m.r, c: m.c };
  }

  /* state: engine state whose .turn is the AI's side.  Returns a move. */
  function choose(state, elo, recent) {
    var root0 = Q.cloneState(state);
    var moves = genMoves(root0);
    if (!moves.length) return null;

    // Beginners just blunder sometimes
    if (elo <= 500 && Math.random() < 0.4) {
      return strip(moves[Math.floor(Math.random() * moves.length)]);
    }

    var maxDepth = elo < 1000 ? 1 : elo < 3000 ? 2 : elo < 6000 ? 3 : elo < 9000 ? 4 : 6;
    var budget = 250 + (elo / 10000) * 2250; // ms
    var tol = Math.max(0, (8000 - elo) / 8000) * 10; // random slack among near-best moves

    deadline = Date.now() + budget;
    nodes = 0;
    var result = null;

    for (var d = 1; d <= maxDepth; d++) {
      useDeadline = d > 1; // depth 1 always completes
      try {
        result = searchRoot(Q.cloneState(state), d, tol, recent);
      } catch (e) {
        if (e !== TIMEOUT) throw e;
        break;
      }
      if (result.best > WIN / 2) break;
    }
    useDeadline = false;

    if (!result || !result.cands.length) return strip(moves[0]);
    var pick = result.cands[Math.floor(Math.random() * result.cands.length)];
    return strip(pick.m);
  }

  root.QuoridorAI = { choose: choose };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

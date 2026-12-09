/* Quoridor AI: timed iterative deepening with route-aware wall search. */
(function (root) {
  'use strict';

  var Q = root.Quoridor;
  var WIN = 100000;
  var INF = 1000000;
  var TIMEOUT = {};
  var deadline = 0;
  var table;

  function checkTime() {
    if (Date.now() >= deadline) throw TIMEOUT;
  }

  function bfsDistances(s, starts) {
    var distances = new Int8Array(81);
    distances.fill(-1);
    var queue = new Uint8Array(81);
    var head = 0, tail = 0;

    starts.forEach(function (cell) {
      if (distances[cell] !== -1) return;
      distances[cell] = 0;
      queue[tail++] = cell;
    });

    while (head < tail) {
      var cell = queue[head++];
      var r = (cell / 9) | 0, c = cell % 9;
      var next = [cell - 9, cell + 9, cell - 1, cell + 1];
      for (var i = 0; i < 4; i++) {
        var nr = (next[i] / 9) | 0, nc = next[i] % 9;
        if ((i === 0 && r === 0) || (i === 1 && r === 8) ||
            (i === 2 && c === 0) || (i === 3 && c === 8)) continue;
        var nextCell = next[i];
        if (distances[nextCell] !== -1 ||
            Q.blocked(s, r, c, nr, nc)) continue;
        distances[nextCell] = distances[cell] + 1;
        queue[tail++] = nextCell;
      }
    }
    return distances;
  }

  function routeInfo(s, player) {
    var start = s.r[player] * 9 + s.c[player];
    var goalRow = Q.GOAL[player];
    var goals = [];
    for (var c = 0; c < 9; c++) goals.push(goalRow * 9 + c);

    var from = bfsDistances(s, [start]);
    var to = bfsDistances(s, goals);
    var distance = INF;
    for (var i = 0; i < goals.length; i++) {
      var goalDistance = from[goals[i]];
      if (goalDistance >= 0 && goalDistance < distance) distance = goalDistance;
    }
    if (distance === INF) return { distance: INF, ways: 0, from: from, to: to };

    var ways = new Uint8Array(81);
    ways[start] = 1;
    for (var step = 0; step < distance; step++) {
      for (var cell = 0; cell < 81; cell++) {
        if (from[cell] !== step || !ways[cell]) continue;
        var r = (cell / 9) | 0, c = cell % 9;
        var next = [cell - 9, cell + 9, cell - 1, cell + 1];
        for (var d = 0; d < 4; d++) {
          var nr = (next[d] / 9) | 0, nc = next[d] % 9;
          if ((d === 0 && r === 0) || (d === 1 && r === 8) ||
              (d === 2 && c === 0) || (d === 3 && c === 8)) continue;
          var nextCell = next[d];
          if (from[nextCell] !== step + 1 ||
              to[nextCell] < 0 ||
              from[nextCell] + to[nextCell] !== distance ||
              Q.blocked(s, r, c, nr, nc)) continue;
          ways[nextCell] = Math.min(64, ways[nextCell] + ways[cell]);
        }
      }
    }

    var totalWays = 0;
    for (var g = 0; g < goals.length; g++) {
      if (from[goals[g]] === distance) totalWays = Math.min(64, totalWays + ways[goals[g]]);
    }
    return { distance: distance, ways: totalWays, from: from, to: to };
  }

  function evaluate(s) {
    var winner = Q.winner(s);
    if (winner >= 0) return winner === s.turn ? WIN - 1 : -WIN + 1;
    var me = s.turn, op = 1 - me;
    var mine = routeInfo(s, me);
    var theirs = routeInfo(s, op);
    if (mine.distance >= INF) return -WIN / 2;
    if (theirs.distance >= INF) return WIN / 2;

    var score = (theirs.distance - mine.distance) * 100;
    score += (s.walls[me] - s.walls[op]) * 13;
    score += (Math.log2(mine.ways + 1) - Math.log2(theirs.ways + 1)) * 7;

    var moves = Q.pawnMoves(s, me);
    for (var i = 0; i < moves.length; i++) {
      if ((me === 0 && moves[i].r === 0) || (me === 1 && moves[i].r === 8)) {
        return WIN / 2;
      }
    }
    return score;
  }

  function stateKey(s) {
    var key = String.fromCharCode(
      s.r[0], s.c[0], s.r[1], s.c[1], s.walls[0], s.walls[1], s.turn
    );
    for (var i = 0; i < 64; i++) key += String.fromCharCode(s.h[i], s.v[i]);
    return key;
  }

  function sameMove(a, b) {
    return a && b && a.t === b.t && a.r === b.r && a.c === b.c &&
      (a.t === 'p' || a.o === b.o);
  }

  function routeWallCandidates(s, route) {
    var candidates = new Set();
    for (var cell = 0; cell < 81; cell++) {
      var step = route.from[cell];
      if (step < 0 || step >= route.distance) continue;
      var r = (cell / 9) | 0, c = cell % 9;
      var next = [cell - 9, cell + 9, cell - 1, cell + 1];
      for (var d = 0; d < 4; d++) {
        var nr = (next[d] / 9) | 0, nc = next[d] % 9;
        if ((d === 0 && r === 0) || (d === 1 && r === 8) ||
            (d === 2 && c === 0) || (d === 3 && c === 8)) continue;
        var nextCell = next[d];
        if (route.from[nextCell] !== step + 1 ||
            route.to[nextCell] < 0 ||
            route.from[nextCell] + route.to[nextCell] !== route.distance ||
            Q.blocked(s, r, c, nr, nc)) continue;

        if (r !== nr) {
          var wallRow = Math.min(r, nr);
          if (c > 0) candidates.add(wallRow * 8 + c - 1);
          if (c < 8) candidates.add(wallRow * 8 + c);
        } else {
          var wallCol = Math.min(c, nc);
          if (r > 0) candidates.add(64 + (r - 1) * 8 + wallCol);
          if (r < 8) candidates.add(64 + r * 8 + wallCol);
        }
      }
    }
    return candidates;
  }

  function genMoves(s, preferredMove, wallLimit) {
    var player = s.turn, opponent = 1 - player;
    var mine = routeInfo(s, player);
    var theirs = routeInfo(s, opponent);
    var moves = Q.pawnMoves(s, player).map(function (move) {
      var nextDistance = INF;
      if (player === 0 && move.r === 0 || player === 1 && move.r === 8) {
        nextDistance = -100;
      } else {
        var oldR = s.r[player], oldC = s.c[player];
        s.r[player] = move.r;
        s.c[player] = move.c;
        nextDistance = Q.dist(s, player);
        s.r[player] = oldR;
        s.c[player] = oldC;
      }
      return { t: 'p', r: move.r, c: move.c, order: 500 - nextDistance };
    });

    if (s.walls[player] > 0 && theirs.distance > 0) {
      var wallSet = routeWallCandidates(s, theirs);
      var walls = [];
      var ownLogWays = Math.log2(mine.ways + 1);
      var opponentLogWays = Math.log2(theirs.ways + 1);

      wallSet.forEach(function (encoded) {
        checkTime();
        var orientation = encoded >= 64 ? 1 : 0;
        var index = encoded % 64;
        var row = (index / 8) | 0, col = index % 8;
        if (!Q.wallFits(s, orientation, row, col)) return;

        Q.setWall(s, orientation, row, col, 1);
        var nextMine = routeInfo(s, player);
        var nextTheirs = routeInfo(s, opponent);
        Q.setWall(s, orientation, row, col, 0);
        if (nextMine.distance >= INF || nextTheirs.distance >= INF) return;

        var opponentGain = nextTheirs.distance - theirs.distance;
        var ownCost = nextMine.distance - mine.distance;
        var pathGain = opponentLogWays - Math.log2(nextTheirs.ways + 1);
        var ownPathCost = ownLogWays - Math.log2(nextMine.ways + 1);
        var order = opponentGain * 150 - ownCost * 145 +
          pathGain * 14 - ownPathCost * 14 - 8;

        if (opponentGain > 0 || pathGain > 0.01) {
          walls.push({
            t: 'w', o: orientation, r: row, c: col,
            order: order
          });
        }
      });

      walls.sort(function (a, b) { return b.order - a.order; });
      moves.push.apply(moves, walls.slice(0, wallLimit));
    }

    moves.sort(function (a, b) {
      if (sameMove(a, preferredMove)) return -1;
      if (sameMove(b, preferredMove)) return 1;
      return b.order - a.order;
    });
    return moves;
  }

  function toTableScore(score, ply) {
    if (score > WIN - 1000) return score + ply;
    if (score < -WIN + 1000) return score - ply;
    return score;
  }

  function fromTableScore(score, ply) {
    if (score > WIN - 1000) return score - ply;
    if (score < -WIN + 1000) return score + ply;
    return score;
  }

  function negamax(s, depth, alpha, beta, ply, wallLimit) {
    if ((ply & 1) === 0) checkTime();
    var winner = Q.winner(s);
    if (winner >= 0) return winner === s.turn ? WIN - ply : -WIN + ply;
    if (depth <= 0) return evaluate(s);

    var originalAlpha = alpha;
    var originalBeta = beta;
    var key = stateKey(s);
    var cached = table.get(key);
    var preferred = cached && cached.move;
    if (cached && cached.depth >= depth) {
      var cachedScore = fromTableScore(cached.score, ply);
      if (cached.flag === 0) return cachedScore;
      if (cached.flag === 1) alpha = Math.max(alpha, cachedScore);
      else if (cached.flag === -1) beta = Math.min(beta, cachedScore);
      if (alpha >= beta) return cachedScore;
    }

    var moves = genMoves(s, preferred, wallLimit);
    if (!moves.length) return evaluate(s);
    var bestScore = -INF;
    var bestMove = null;

    for (var i = 0; i < moves.length; i++) {
      var move = moves[i];
      var undo = Q.apply(s, move);
      var score = -negamax(s, depth - 1, -beta, -alpha, ply + 1, wallLimit);
      Q.undo(s, move, undo);

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }

    var flag = bestScore <= originalAlpha ? -1 : bestScore >= originalBeta ? 1 : 0;
    table.set(key, {
      depth: depth,
      score: toTableScore(bestScore, ply),
      flag: flag,
      move: bestMove
    });
    return bestScore;
  }

  function searchRoot(s, depth, preferredMove, recent, wallLimit) {
    var moves = genMoves(s, preferredMove, wallLimit);
    var results = [];
    var bestScore = -INF;

    for (var i = 0; i < moves.length; i++) {
      checkTime();
      var move = moves[i];
      var undo = Q.apply(s, move);
      var score = -negamax(s, depth - 1, -INF, INF, 1, wallLimit);
      Q.undo(s, move, undo);

      if (move.t === 'p' && recent) {
        var repeats = recent.reduce(function (count, cell) {
          return count + (cell === move.r * 9 + move.c ? 1 : 0);
        }, 0);
        score -= Math.min(360, repeats * 180);
      }
      results.push({ move: move, score: score });
      if (score > bestScore) bestScore = score;
    }
    return { results: results, bestScore: bestScore };
  }

  function strip(move) {
    return move.t === 'p'
      ? { t: 'p', r: move.r, c: move.c }
      : { t: 'w', o: move.o, r: move.r, c: move.c };
  }

  function choose(state, elo, recent) {
    var level = Number.isFinite(Number(elo)) ? Number(elo) : 5000;
    level = Math.max(250, Math.min(10000, level));
    var fallbackMoves = Q.pawnMoves(state, state.turn);
    if (!fallbackMoves.length) return null;
    var fallback = strip({ t: 'p', r: fallbackMoves[0].r, c: fallbackMoves[0].c });
    var winningMove = fallbackMoves.find(function (move) {
      return state.turn === 0 ? move.r === 0 : move.r === 8;
    });
    if (winningMove) return strip({ t: 'p', r: winningMove.r, c: winningMove.c });
    var maxDepth = level < 1000 ? 2 : level < 3000 ? 3 :
      level < 5000 ? 4 : level < 7000 ? 5 : level < 9000 ? 6 : 8;
    var budget = 500 + level * 0.2;
    var wallLimit = level < 3000 ? 8 : level < 7000 ? 11 : 14;
    var tolerance = ((10000 - level) / 10000) * 12;

    deadline = Date.now() + budget;
    table = new Map();
    var bestMove = fallback;
    var preferredMove = null;
    var completed = null;

    for (var depth = 1; depth <= maxDepth; depth++) {
      try {
        var result = searchRoot(
          Q.cloneState(state), depth, preferredMove, recent, wallLimit
        );
        if (!result.results.length) break;
        completed = result;
        var best = result.results.reduce(function (current, candidate) {
          return candidate.score > current.score ? candidate : current;
        });
        preferredMove = best.move;
        bestMove = strip(best.move);
      } catch (error) {
        if (error !== TIMEOUT) throw error;
        break;
      }
    }

    if (completed && tolerance > 0) {
      var threshold = completed.bestScore - tolerance;
      var alternatives = completed.results.filter(function (candidate) {
        return candidate.score >= threshold;
      });
      if (alternatives.length > 1) {
        bestMove = strip(alternatives[Math.floor(Math.random() * alternatives.length)].move);
      }
    }
    return bestMove;
  }

  root.QuoridorAI = { choose: choose };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

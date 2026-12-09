/* Quoridor rules engine.
 * Shared by the page (ui.js) and the AI Web Worker (worker.js).
 *
 * Coordinates: r (row) 0..8 top->bottom, c (column) 0..8 left->right.
 * Player 0 = blue, starts bottom (row 8), goal is row 0.
 * Player 1 = red,  starts top    (row 0), goal is row 8.
 *
 * Walls live on an 8x8 grid of intersections:
 *   h[r*8+c] : horizontal wall below row r, covering columns c and c+1
 *   v[r*8+c] : vertical wall right of column c, covering rows r and r+1
 */
(function (root) {
  'use strict';

  var GOAL = [0, 8];
  var DR = [-1, 1, 0, 0];
  var DC = [0, 0, -1, 1];

  function createState(first) {
    return {
      r: [8, 0],
      c: [4, 4],
      walls: [10, 10],
      h: new Uint8Array(64),
      v: new Uint8Array(64),
      turn: first === 1 ? 1 : 0
    };
  }

  function cloneState(s) {
    return {
      r: s.r.slice(),
      c: s.c.slice(),
      walls: s.walls.slice(),
      h: new Uint8Array(s.h),
      v: new Uint8Array(s.v),
      turn: s.turn
    };
  }

  /* Is there a wall between two orthogonally adjacent, in-bounds cells? */
  function blocked(s, r1, c1, r2, c2) {
    if (r1 === r2) {
      var mc = c1 < c2 ? c1 : c2;
      return !!((r1 < 8 && s.v[r1 * 8 + mc]) || (r1 > 0 && s.v[(r1 - 1) * 8 + mc]));
    }
    var mr = r1 < r2 ? r1 : r2;
    return !!((c1 < 8 && s.h[mr * 8 + c1]) || (c1 > 0 && s.h[mr * 8 + c1 - 1]));
  }

  function inBounds(r, c) {
    return r >= 0 && r < 9 && c >= 0 && c < 9;
  }

  /* All legal pawn destinations for player p (including jumps). */
  function pawnMoves(s, p) {
    var out = [];
    var r = s.r[p], c = s.c[p];
    var o = 1 - p, or = s.r[o], oc = s.c[o];
    for (var d = 0; d < 4; d++) {
      var nr = r + DR[d], nc = c + DC[d];
      if (!inBounds(nr, nc) || blocked(s, r, c, nr, nc)) continue;
      if (nr === or && nc === oc) {
        var jr = nr + DR[d], jc = nc + DC[d];
        if (inBounds(jr, jc) && !blocked(s, nr, nc, jr, jc)) {
          out.push({ r: jr, c: jc });
        } else {
          // Straight jump impossible -> diagonal jumps to either side
          var sides = DR[d] !== 0 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
          for (var k = 0; k < 2; k++) {
            var ar = nr + sides[k][0], ac = nc + sides[k][1];
            if (inBounds(ar, ac) && !blocked(s, nr, nc, ar, ac)) out.push({ r: ar, c: ac });
          }
        }
      } else {
        out.push({ r: nr, c: nc });
      }
    }
    return out;
  }

  /* Breadth-first search with preallocated buffers (fast, no GC). */
  var queue = new Uint8Array(81);
  var dd = new Uint8Array(81);
  var vis = new Uint32Array(81);
  var par = new Int16Array(81);
  var stamp = 0;

  function bfs(s, p) {
    stamp++;
    var goal = GOAL[p];
    var start = s.r[p] * 9 + s.c[p];
    var head = 0, tail = 0;
    queue[tail++] = start;
    vis[start] = stamp;
    dd[start] = 0;
    par[start] = -1;
    while (head < tail) {
      var cur = queue[head++];
      var r = (cur / 9) | 0, c = cur - r * 9;
      if (r === goal) return cur;
      for (var d = 0; d < 4; d++) {
        var nr = r + DR[d], nc = c + DC[d];
        if (nr < 0 || nr > 8 || nc < 0 || nc > 8) continue;
        var n = nr * 9 + nc;
        if (vis[n] === stamp) continue;
        if (blocked(s, r, c, nr, nc)) continue;
        vis[n] = stamp;
        dd[n] = dd[cur] + 1;
        par[n] = cur;
        queue[tail++] = n;
      }
    }
    return -1;
  }

  /* Shortest number of steps to goal (pawns ignored), or -1 if cut off. */
  function dist(s, p) {
    var g = bfs(s, p);
    return g < 0 ? -1 : dd[g];
  }

  /* Cell indices (r*9+c) from the pawn's cell to the goal, or null. */
  function shortestPath(s, p) {
    var g = bfs(s, p);
    if (g < 0) return null;
    var path = [];
    for (var n = g; n !== -1; n = par[n]) path.push(n);
    path.reverse();
    return path;
  }

  function setWall(s, o, r, c, val) {
    (o === 0 ? s.h : s.v)[r * 8 + c] = val;
  }

  /* Geometry only: in range, not overlapping, not crossing. */
  function wallFits(s, o, r, c) {
    if (r < 0 || r > 7 || c < 0 || c > 7) return false;
    var i = r * 8 + c;
    if (o === 0) {
      if (s.h[i] || s.v[i]) return false;
      if (c > 0 && s.h[i - 1]) return false;
      if (c < 7 && s.h[i + 1]) return false;
    } else {
      if (s.v[i] || s.h[i]) return false;
      if (r > 0 && s.v[i - 8]) return false;
      if (r < 7 && s.v[i + 8]) return false;
    }
    return true;
  }

  /* Full legality for the player whose turn it is. */
  function canPlaceWall(s, o, r, c) {
    if (s.walls[s.turn] <= 0 || !wallFits(s, o, r, c)) return false;
    setWall(s, o, r, c, 1);
    var ok = dist(s, 0) >= 0 && dist(s, 1) >= 0;
    setWall(s, o, r, c, 0);
    return ok;
  }

  /* m = {t:'p', r, c}  or  {t:'w', o, r, c}. Returns undo info. */
  function apply(s, m) {
    var p = s.turn, u = null;
    if (m.t === 'p') {
      u = { r: s.r[p], c: s.c[p] };
      s.r[p] = m.r;
      s.c[p] = m.c;
    } else {
      setWall(s, m.o, m.r, m.c, 1);
      s.walls[p]--;
    }
    s.turn = 1 - p;
    return u;
  }

  function undo(s, m, u) {
    s.turn = 1 - s.turn;
    var p = s.turn;
    if (m.t === 'p') {
      s.r[p] = u.r;
      s.c[p] = u.c;
    } else {
      setWall(s, m.o, m.r, m.c, 0);
      s.walls[p]++;
    }
  }

  function winner(s) {
    if (s.r[0] === 0) return 0;
    if (s.r[1] === 8) return 1;
    return -1;
  }

  root.Quoridor = {
    GOAL: GOAL,
    createState: createState,
    cloneState: cloneState,
    blocked: blocked,
    pawnMoves: pawnMoves,
    wallFits: wallFits,
    canPlaceWall: canPlaceWall,
    setWall: setWall,
    dist: dist,
    shortestPath: shortestPath,
    apply: apply,
    undo: undo,
    winner: winner
  };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

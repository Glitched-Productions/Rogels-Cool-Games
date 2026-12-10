/* ==========================================================================
   game.js — the engine: state, fixed-timestep movement, food, scoring, death.
   Pure logic, no drawing. Talks to the rest of the app through S.bus events:
     status, reset, eat, rot, die, win, god, setting
   ========================================================================== */
(function (S) {
    'use strict';

    const C = S.config, U = S.util, bus = S.bus;

    const G = {
        tiles: 15,
        snake: [],          // [{x,y}] head first
        prev: [],           // positions before the last step (for smooth interpolation)
        dir: { x: 0, y: -1 },
        queue: [],          // buffered turns
        foods: [],          // {x,y,golden,age,pop}
        ghosts: [],         // apples eaten on the last step (shrink into the head)
        status: 'ready',    // ready | running | paused | dead | won
        score: 0,
        apples: 0,
        gold: 0,
        pending: 0,         // fractional growth still owed
        acc: 0,             // ms accumulated towards the next step
        progress: 1,        // 0..1 interpolation between prev and current positions
        moves: 0,
        god: false,
        diedAt: 0,
        newBest: false
    };
    S.game = G;

    /* ---------- food ---------- */

    function freeCells() {
        const n = G.tiles, occ = new Uint8Array(n * n), out = [];
        G.snake.forEach(s => { occ[s.y * n + s.x] = 1; });
        G.foods.forEach(f => { occ[f.y * n + f.x] = 1; });
        for (let i = 0; i < occ.length; i++) if (!occ[i]) out.push(i);
        return out;
    }

    function spawnFood() {
        const free = freeCells();
        if (!free.length) return false;
        const idx = free[Math.floor(Math.random() * free.length)];
        G.foods.push({
            x: idx % G.tiles,
            y: Math.floor(idx / G.tiles),
            golden: Math.random() * 100 < S.settings.goldChance,
            age: 0,     // ms of running time (drives rot)
            pop: 0      // 0..1 spawn animation
        });
        return true;
    }

    function fillFoods() {
        const want = S.settings.apples;
        while (G.foods.length > want) G.foods.pop();
        while (G.foods.length < want && spawnFood()) { /* keep going */ }
    }

    /* ---------- lifecycle ---------- */

    G.reset = function () {
        const n = G.tiles = S.settings.board;
        const mid = Math.floor(n / 2);
        G.snake = [];
        for (let i = 0; i < C.startLength; i++) G.snake.push({ x: mid, y: mid + i });
        G.prev = G.snake.map(s => ({ x: s.x, y: s.y }));
        G.dir = { x: 0, y: -1 };
        G.queue = [];
        G.foods = [];
        G.ghosts = [];
        G.score = 0; G.apples = 0; G.gold = 0;
        G.pending = 0; G.acc = 0; G.progress = 1; G.moves = 0;
        G.newBest = false;
        G.xpGained = 0; G.levelUps = 0; G.levelGold = 0; G.newAch = [];
        G.status = 'ready';
        fillFoods();
        bus.emit('reset');
        bus.emit('status', G.status);
    };

    G.start = function () {
        if (G.status === 'ready') { G.acc = 0; G.status = 'running'; S.audio.play('start'); }
        else if (G.status === 'paused') G.status = 'running';
        else return;
        bus.emit('status', G.status);
    };

    G.pause = function () {
        if (G.status !== 'running') return;
        G.status = 'paused';
        bus.emit('status', G.status);
    };

    G.restart = function () { G.reset(); G.start(); };

    G.toggle = function () {
        if (G.status === 'running') G.pause();
        else if (G.status === 'dead' || G.status === 'won') G.restart();
        else G.start();
    };

    G.setGod = function (on) {
        G.god = !!on;
        bus.emit('god', G.god);
    };

    /* ---------- input ---------- */

    G.turn = function (x, y) {
        if (G.status === 'dead' || G.status === 'won') {
            if (performance.now() - G.diedAt < C.restartDelay) return;   // avoid skipping the game-over screen by accident
            G.restart();
        } else if (G.status === 'ready' || G.status === 'paused') {
            G.start();
        }
        // compare with the last *queued* turn so two quick presses can't reverse into yourself
        const last = G.queue.length ? G.queue[G.queue.length - 1] : G.dir;
        if (x === last.x && y === last.y) return;
        if (x === -last.x && y === -last.y) return;
        if (G.queue.length < 3) G.queue.push({ x: x, y: y });
    };

    /* ---------- simulation ---------- */

    function finish(kind) {
        G.status = kind;                 // 'dead' | 'won'
        G.progress = 1;                  // freeze the snake exactly where it stopped
        G.diedAt = performance.now();
        if (kind === 'won') S.state.wins++;
        S.state.bestLength = Math.max(S.state.bestLength, G.snake.length);
        const bonus = Math.floor(G.apples / C.runGoldPerApples);
        if (bonus > 0) { G.gold += bonus; S.wallet.add(bonus); }
        G.newBest = G.score > S.state.highScore;
        if (G.newBest) S.state.highScore = G.score;
        S.state.runs++;
        S.storage.save();
        S.audio.play(kind === 'won' ? 'win' : 'die');
        bus.emit(kind === 'won' ? 'win' : 'die');
        bus.emit('status', G.status);
    }

    // Harder settings pay more. Everything at default = ×1.00, so new players are unaffected.
    G.difficulty = function () {
        const s = S.settings;
        let d = Math.pow(120 / s.speed, 0.7) * Math.pow(15 / s.board, 0.4) * Math.pow(s.growth, 0.4) * Math.pow(s.apples, -0.25);
        return Math.round(U.clamp(d, 0.4, 4) * 100) / 100;
    };

    function onEat(f) {
        const s = S.settings;
        const bonus = S.progress.bonus();
        // apples lose value the longer they sit (rot); golden apples never do: 100% fresh → minFresh when about to spoil
        const fresh = (s.rotTime && !f.golden) ? Math.max(C.minFresh, 1 - (1 - C.minFresh) * f.age / s.rotTime) : 1;
        let pts = Math.max(1, Math.round(C.basePoints * s.mult * G.difficulty() * bonus.score * fresh));
        let gold = 0;
        if (f.golden) {
            pts *= C.goldenScoreFactor;
            gold = Math.round(C.goldenGold * s.goldMulti * bonus.gold);
            G.gold += gold;
            S.wallet.add(gold);
        }
        G.score += pts;
        G.apples++;
        S.state.totalApples++;
        if (f.golden) S.state.totalGolden++;
        G.ghosts.push({ x: f.x, y: f.y, golden: f.golden });
        S.audio.play(f.golden ? 'gold' : 'eat');
        bus.emit('eat', { x: f.x, y: f.y, golden: f.golden, pts: pts, gold: gold });
    }

    function step() {
        if (G.queue.length) G.dir = G.queue.shift();

        const head = G.snake[0], n = G.tiles;
        let nx = head.x + G.dir.x, ny = head.y + G.dir.y;

        if (nx < 0 || nx >= n || ny < 0 || ny >= n) {
            if (G.god) { nx = (nx + n) % n; ny = (ny + n) % n; }   // god mode wraps around the edges
            else return finish('dead');
        }

        const fi = G.foods.findIndex(f => f.x === nx && f.y === ny);
        const eaten = fi >= 0 ? G.foods[fi] : null;

        // Will the tail move out of the way this step? (only if we are NOT growing)
        const growing = G.pending + (eaten ? S.settings.growth : 0) >= 1 - 1e-9;
        if (!G.god) {
            const limit = growing ? G.snake.length : G.snake.length - 1;
            for (let i = 0; i < limit; i++) {
                if (G.snake[i].x === nx && G.snake[i].y === ny) return finish('dead');
            }
        }

        G.prev = G.snake.map(s => ({ x: s.x, y: s.y }));
        G.ghosts.length = 0;
        G.snake.unshift({ x: nx, y: ny });
        G.moves++;

        if (eaten) {
            G.foods.splice(fi, 1);
            G.pending += S.settings.growth;
            onEat(eaten);
        }
        if (G.pending >= 1 - 1e-9) G.pending = Math.round((G.pending - 1) * 1e6) / 1e6;
        else G.snake.pop();

        if (eaten) fillFoods();    // after the head moved so nothing spawns under it

        if (G.snake.length >= n * n) finish('won');
    }

    G.update = function (dt) {
        if (G.status !== 'running') return;
        const iv = S.settings.speed;
        G.acc += dt;

        let guard = 0;
        while (G.acc >= iv && G.status === 'running' && guard++ < 6) {
            G.acc -= iv;
            step();
        }
        if (G.status !== 'running') return;
        if (G.acc > iv) G.acc = iv;
        G.progress = G.acc / iv;

        // Rot: apples age only while the game is actually running
        const rot = S.settings.rotTime;
        for (let i = G.foods.length - 1; i >= 0; i--) {
            const f = G.foods[i];
            f.age += dt;
            if (rot && !f.golden && f.age >= rot) {
                G.foods.splice(i, 1);
                S.audio.play('rot');
                bus.emit('rot', f);
            }
        }
        if (G.foods.length < S.settings.apples) fillFoods();
    };

    /* ---------- reacting to shop changes ---------- */

    let lastBoardNotice = 0;
    bus.on('setting', function (id) {
        if (id === 'board') {
            if (G.status === 'ready') G.reset();
            else if ((G.status === 'running' || G.status === 'paused') && performance.now() - lastBoardNotice > 2500) {
                lastBoardNotice = performance.now();
                if (S.ui) S.ui.toast('Board size applies on your next run.');
            }
        } else if (id === 'apples') {
            if (G.status !== 'dead' && G.status !== 'won') fillFoods();
        }
    });

})(window.Slither);

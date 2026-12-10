/* ==========================================================================
   render.js — canvas drawing: board, apples, the smooth snake, particles, radar
   ========================================================================== */
(function (S) {
    'use strict';

    const G = S.game, U = S.util, bus = S.bus;
    const TAU = U.TAU;

    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d', { alpha: false });
    const mini = document.getElementById('minimap');
    const mctx = mini.getContext('2d');
    const MINI = 160;

    let size = 400, dpr = 1, cell = 20;
    let bg = null, bgKey = '';
    let lut = [], lutSkin = '';
    let flash = 0;

    const particles = [];
    const floaters = [];
    const pts = [];

    /* ---------- sizing ---------- */

    function resize(cssSize) {
        size = Math.max(120, Math.floor(cssSize));
        dpr = Math.min(window.devicePixelRatio || 1, 3);
        canvas.width = canvas.height = Math.round(size * dpr);
        mini.width = mini.height = Math.round(MINI * dpr);
        bgKey = '';
    }

    /* ---------- board background (cached) ---------- */

    function buildBg(n) {
        bg = document.createElement('canvas');
        bg.width = bg.height = canvas.width;
        const b = bg.getContext('2d');
        b.scale(dpr, dpr);
        b.fillStyle = '#080b0e';
        b.fillRect(0, 0, size, size);
        b.fillStyle = 'rgba(255,255,255,0.028)';
        for (let y = 0; y < n; y++) {
            for (let x = 0; x < n; x++) {
                if ((x + y) & 1) b.fillRect(x * cell, y * cell, cell, cell);
            }
        }
        const g = b.createRadialGradient(size / 2, size / 2, size * 0.35, size / 2, size / 2, size * 0.78);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.38)');
        b.fillStyle = g;
        b.fillRect(0, 0, size, size);
    }

    /* ---------- apples ---------- */

    function drawApple(cx, cy, r, golden, tint, alpha, now) {
        if (r < 0.6) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        const ROT = '#6b4a2b';
        const base = golden ? '#f1c40f' : '#e74c3c';
        const hi = golden ? '#fff6b0' : '#ff9d8f';
        const lo = golden ? '#b8860b' : '#9e1f14';

        ctx.shadowColor = golden ? 'rgba(243,156,18,0.9)' : 'rgba(231,76,60,0.75)';
        ctx.shadowBlur = r * 1.1 * dpr;
        const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
        g.addColorStop(0, tint ? U.mix(hi, ROT, tint) : hi);
        g.addColorStop(0.45, tint ? U.mix(base, ROT, tint) : base);
        g.addColorStop(1, tint ? U.mix(lo, ROT, tint) : lo);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;

        if (golden) {
            // inner ring + twinkling sparkle
            ctx.strokeStyle = 'rgba(184,134,11,0.55)';
            ctx.lineWidth = Math.max(1, r * 0.12);
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.62, 0, TAU);
            ctx.stroke();
            const s = r * (0.3 + 0.12 * Math.sin(now / 160));
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            const sx = cx + r * 0.42, sy = cy - r * 0.42;
            ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.25, sy - s * 0.25); ctx.lineTo(sx + s, sy);
            ctx.lineTo(sx + s * 0.25, sy + s * 0.25); ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s * 0.25, sy + s * 0.25);
            ctx.lineTo(sx - s, sy); ctx.lineTo(sx - s * 0.25, sy - s * 0.25); ctx.closePath();
            ctx.fill();
        } else {
            // stem + leaf
            ctx.strokeStyle = '#6d4c2f';
            ctx.lineWidth = Math.max(1, r * 0.18);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy - r * 0.8);
            ctx.quadraticCurveTo(cx + r * 0.08, cy - r * 1.2, cx + r * 0.28, cy - r * 1.32);
            ctx.stroke();
            ctx.fillStyle = tint ? U.mix('#2ecc71', ROT, tint) : '#2ecc71';
            ctx.beginPath();
            ctx.ellipse(cx + r * 0.5, cy - r * 1.05, r * 0.34, r * 0.16, -0.55, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawFoods(dt, now) {
        for (let i = 0; i < G.foods.length; i++) {
            const f = G.foods[i];
            const rot = f.golden ? 0 : S.settings.rotTime;   // golden apples never rot
            f.pop = Math.min(1, f.pop + dt / 240);
            let sc = U.easeOutBack(f.pop), tint = 0, alpha = 1;
            if (rot) {
                const life = f.age / rot;
                if (life > 0.5) {
                    const k = Math.min(1, (life - 0.5) / 0.5);
                    sc *= Math.max(0.35, 1 - k * 0.65);
                    tint = k;
                }
                if (rot - f.age < 500 && Math.floor(f.age / 60) % 2 === 0) alpha = 0.45;
            }
            drawApple((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * 0.4 * sc, f.golden, tint, alpha, now);
            if (rot) {   // countdown ring: drains and turns from green to red as the apple spoils
                const left = Math.max(0, 1 - f.age / rot);
                ctx.save();
                ctx.globalAlpha = 0.85 * alpha;
                ctx.lineWidth = Math.max(2, cell * 0.08);
                ctx.lineCap = 'round';
                ctx.strokeStyle = 'hsl(' + Math.round(left * 120) + ' 85% 55%)';
                ctx.beginPath();
                ctx.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * 0.47, -Math.PI / 2, -Math.PI / 2 + TAU * left);
                ctx.stroke();
                ctx.restore();
            }
        }
        // apples eaten on the last step shrink into the approaching head
        for (let i = 0; i < G.ghosts.length; i++) {
            const gh = G.ghosts[i];
            const sc = 1 - G.progress;
            drawApple((gh.x + 0.5) * cell, (gh.y + 0.5) * cell, cell * 0.4 * sc, gh.golden, 0, 1, now);
        }
    }

    /* ---------- snake ---------- */

    function ensureLut(skin) {
        if (lutSkin === skin) return;
        lutSkin = skin;
        lut = [];
        for (let k = 0; k < 16; k++) lut.push(U.shade(skin, -0.38 * k / 15));
    }

    function drawHead(x, y, ang, skin, now) {
        const r = cell * 0.46;
        const dead = G.status === 'dead';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);

        // tongue flick
        const tp = now % 2600;
        if (!dead && tp < 380) {
            const ext = Math.sin(tp / 380 * Math.PI);
            const L = cell * (0.26 + 0.3 * ext), tx = r * 1.05;
            ctx.strokeStyle = '#ff4757';
            ctx.lineWidth = Math.max(1.5, cell * 0.07);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tx, 0); ctx.lineTo(tx + L, 0);
            ctx.moveTo(tx + L, 0); ctx.lineTo(tx + L + cell * 0.1, -cell * 0.08);
            ctx.moveTo(tx + L, 0); ctx.lineTo(tx + L + cell * 0.1, cell * 0.08);
            ctx.stroke();
        }

        ctx.fillStyle = G.god ? 'hsl(' + ((now / 6) % 360) + ' 90% 60%)' : U.shade(skin, 0.1);
        ctx.beginPath();
        ctx.ellipse(cell * 0.04, 0, r * 1.1, r, 0, 0, TAU);
        ctx.fill();

        const ex = cell * 0.13, ey = cell * 0.2;
        if (dead) {
            ctx.strokeStyle = '#10161a';
            ctx.lineWidth = Math.max(1.5, cell * 0.06);
            ctx.lineCap = 'round';
            const d = cell * 0.07;
            ctx.beginPath();
            [-1, 1].forEach(function (s) {
                ctx.moveTo(ex - d, s * ey - d); ctx.lineTo(ex + d, s * ey + d);
                ctx.moveTo(ex - d, s * ey + d); ctx.lineTo(ex + d, s * ey - d);
            });
            ctx.stroke();
        } else {
            [-1, 1].forEach(function (s) {
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(ex, s * ey, cell * 0.13, 0, TAU); ctx.fill();
                ctx.fillStyle = '#0b1114';
                ctx.beginPath(); ctx.arc(ex + cell * 0.035, s * ey, cell * 0.07, 0, TAU); ctx.fill();
            });
        }
        ctx.restore();
    }

    function drawSnake(now) {
        const snake = G.snake, prev = G.prev, n = snake.length;
        if (!n) return;
        const t = G.progress, skin = S.settings.skin, god = G.god;
        ensureLut(skin);

        // interpolated centre points (pts[i].brk = "line between i and i-1 wraps the board, don't draw it")
        while (pts.length < n) pts.push({ x: 0, y: 0, brk: false });
        for (let i = 0; i < n; i++) {
            const c = snake[i], o = prev[i] || c, p = pts[i];
            const wrapped = Math.abs(c.x - o.x) > 1.5 || Math.abs(c.y - o.y) > 1.5;
            p.x = ((wrapped ? c.x : o.x + (c.x - o.x) * t) + 0.5) * cell;
            p.y = ((wrapped ? c.y : o.y + (c.y - o.y) * t) + 0.5) * cell;
            p.brk = false;
        }
        const lim = cell * 1.6;
        for (let i = 1; i < n; i++) {
            const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
            if (dx * dx + dy * dy > lim * lim) pts[i].brk = true;
        }

        const wBase = cell * 0.78;
        const K = Math.min(7, Math.max(0, n - 2));
        const widthAt = function (i) { return (K > 0 && i > n - 1 - K) ? wBase * (1 - 0.5 * ((i - (n - 1 - K)) / K)) : wBase; };
        const trace = function () {
            ctx.beginPath();
            ctx.moveTo(pts[n - 1].x, pts[n - 1].y);
            for (let i = n - 2; i >= 0; i--) {
                if (pts[i + 1].brk) ctx.moveTo(pts[i].x, pts[i].y);
                else ctx.lineTo(pts[i].x, pts[i].y);
            }
        };

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // soft glow (one blurred pass for the whole body; skipped for very long snakes)
        if (n < 300) {
            ctx.save();
            ctx.shadowColor = god ? 'hsl(' + ((now / 6) % 360) + ' 100% 55%)' : skin;
            ctx.shadowBlur = cell * 0.9 * dpr;
            ctx.strokeStyle = skin;
            ctx.lineWidth = wBase * 0.9;
            trace();
            ctx.stroke();
            ctx.restore();
        }

        // body, tail → head, darkening and tapering towards the tail
        for (let i = n - 1; i >= 1; i--) {
            const a = pts[i], b = pts[i - 1];
            if (a.brk) continue;
            ctx.strokeStyle = god
                ? 'hsl(' + ((now / 6 + i * 14) % 360) + ' 90% 55%)'
                : lut[Math.min(15, (15 * i / Math.max(1, n - 1)) | 0)];
            ctx.lineWidth = widthAt(i);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }

        // light catching the top-left of the body
        ctx.save();
        ctx.translate(-cell * 0.1, -cell * 0.13);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = cell * 0.2;
        trace();
        ctx.stroke();
        ctx.restore();

        // subtle pattern
        ctx.fillStyle = 'rgba(0,0,0,0.13)';
        for (let i = 2; i < n - 1; i += 2) {
            if (pts[i].brk) continue;
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, cell * 0.13, 0, TAU);
            ctx.fill();
        }

        // head — rotates smoothly through turns because it follows the neck vector
        const hp = pts[0];
        let ang = Math.atan2(G.dir.y, G.dir.x);
        if (n > 1 && !pts[1].brk) {
            const dx = hp.x - pts[1].x, dy = hp.y - pts[1].y;
            if (dx * dx + dy * dy > 1) ang = Math.atan2(dy, dx);
        }
        drawHead(hp.x, hp.y, ang, skin, now);
    }

    /* ---------- particles & floating text ---------- */

    function burst(x, y, color, count, speed, life) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * TAU, s = speed * (0.4 + Math.random() * 0.8);
            particles.push({
                x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                life: life * (0.6 + Math.random() * 0.5), max: life,
                size: 0.07 + Math.random() * 0.08, color: color
            });
        }
        if (particles.length > 700) particles.splice(0, particles.length - 700);
    }

    function drawFx(dt) {
        const k = dt / 1000, drag = Math.pow(0.04, k);
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dt;
            if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
            p.x += p.vx * k; p.y += p.vy * k;
            p.vx *= drag; p.vy *= drag;
            const a = p.life / p.max;
            ctx.globalAlpha = Math.min(1, a * 1.5);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x * cell, p.y * cell, Math.max(0.6, p.size * cell * (0.4 + a * 0.6)), 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (floaters.length) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '800 ' + Math.max(12, cell * 0.62) + 'px system-ui, sans-serif';
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            for (let i = floaters.length - 1; i >= 0; i--) {
                const f = floaters[i];
                f.life -= dt;
                if (f.life <= 0) { floaters.splice(i, 1); continue; }
                const t = 1 - f.life / f.max;
                ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
                const px = Math.min(size - 26, Math.max(26, f.x * cell));
                const py = (f.y - t * 1.3) * cell;
                ctx.strokeStyle = 'rgba(0,0,0,0.65)';
                ctx.strokeText(f.text, px, py);
                ctx.fillStyle = f.color;
                ctx.fillText(f.text, px, py);
            }
            ctx.globalAlpha = 1;
        }
    }

    bus.on('eat', function (e) {
        burst(e.x + 0.5, e.y + 0.5, e.golden ? '#ffd32a' : '#ff6b5b', e.golden ? 18 : 10, e.golden ? 4.5 : 3.2, 520);
        floaters.push({ x: e.x + 0.5, y: e.y + 0.5, text: '+' + e.pts, color: e.golden ? '#ffe066' : '#7bed9f', life: 900, max: 900 });
        if (e.gold) floaters.push({ x: e.x + 0.5, y: e.y - 0.4, text: '+' + e.gold + ' 🪙', color: '#f1c40f', life: 1150, max: 1150 });
    });
    bus.on('rot', function (f) {
        burst(f.x + 0.5, f.y + 0.5, '#6b4a2b', 12, 2.6, 600);
        floaters.push({ x: f.x + 0.5, y: f.y + 0.5, text: 'Rotten!', color: '#c9a36b', life: 900, max: 900 });
    });
    bus.on('die', function () {
        flash = 1;
        const skin = S.settings.skin, n = G.snake.length, stepN = Math.max(1, Math.floor(n / 45));
        for (let i = 0; i < n; i += stepN) burst(G.snake[i].x + 0.5, G.snake[i].y + 0.5, U.shade(skin, -0.05 * (i % 4)), 2, 4.6, 800);
    });
    bus.on('win', function () {
        const cols = ['#ffd32a', '#2ed573', '#ff6b81', '#1e90ff', '#a55eea'];
        for (let i = 0; i < 40; i++) burst(Math.random() * G.tiles, Math.random() * G.tiles, cols[i % cols.length], 5, 5, 1200);
    });
    bus.on('reset', function () { particles.length = 0; floaters.length = 0; flash = 0; });

    /* ---------- radar ---------- */

    function drawMinimap() {
        if (mini.offsetParent === null) return;   // hidden on small screens
        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mctx.fillStyle = '#050709';
        mctx.fillRect(0, 0, MINI, MINI);
        if (!G.snake.length) return;
        const g = MINI / G.tiles;
        G.foods.forEach(function (f) {
            mctx.fillStyle = f.golden ? '#f1c40f' : '#e74c3c';
            mctx.fillRect(f.x * g, f.y * g, g, g);
        });
        mctx.globalAlpha = 0.55;
        mctx.fillStyle = S.settings.skin;
        for (let i = 1; i < G.snake.length; i++) mctx.fillRect(G.snake[i].x * g, G.snake[i].y * g, g, g);
        mctx.globalAlpha = 1;
        mctx.fillStyle = '#fff';
        mctx.fillRect(G.snake[0].x * g, G.snake[0].y * g, g, g);
    }

    /* ---------- frame ---------- */

    function draw(dt, now) {
        const n = G.tiles;
        cell = size / n;
        const key = canvas.width + '|' + n;
        if (key !== bgKey) { buildBg(n); bgKey = key; }

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(bg, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        drawFoods(dt, now);
        drawSnake(now);
        drawFx(G.status === 'paused' ? 0 : dt);

        if (flash > 0) {
            ctx.fillStyle = 'rgba(255,60,60,' + (flash * 0.32).toFixed(3) + ')';
            ctx.fillRect(0, 0, size, size);
            flash = Math.max(0, flash - dt / 320);
        }
        drawMinimap();
    }

    S.render = { resize: resize, draw: draw, burst: burst };

})(window.Slither);

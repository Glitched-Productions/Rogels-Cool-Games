/* ==========================================================================
   config.js — every tunable number lives here.
   Edit this file to rebalance the game; nothing else needs to change.
   ========================================================================== */
(function (S) {
    'use strict';

    S.config = {
        version: 2,
        storageKey: 'slither-snake:v2',
        legacyKey: 'snake_smooth_v1',   // old single-file version: saves are migrated automatically


        startingGold: 10,
        basePoints: 10,                 // points per apple (before the score multiplier)
        goldenScoreFactor: 5,           // golden apples are worth this many times more
        startLength: 3,
        costGrowth: 1.12,               // each "Expand" makes the next one 12% pricier. Set to 1 for flat prices like the old version.
        minFresh: 0.25,                 // an apple's score value decays linearly from 100% to this as it rots
        goldenGold: 2,                  // gold per golden apple (× Gold Multiplier)
        runGoldPerApples: 5,            // end-of-run bonus: 1 gold per this many apples eaten, so unlucky runs still pay
        compactBreakpoint: 1050,        // px — must match the media query in style.css
        restartDelay: 450,              // ms before a key press can restart after dying

        // Progression: every run earns XP (score/2 + 2 per apple, +100 for a perfect board).
        // Each level costs xpBase + xpStep*level more than the last and pays gold.
        xpBase: 80, xpStep: 40,
        levelGold: (level) => level < 10 ? 2 + level : 12 + 3 * (level - 10),

        // Permanent multipliers granted when you reach a level. Fractions add up: 0.25 = +25%.
        levelBuffs: {
            5:  { xp: 0.10 },
            10: { score: 0.25 },
            15: { gold: 0.25 },
            20: { score: 0.50, xp: 0.25 },
            25: { gold: 0.50 },
            30: { score: 1.00, gold: 0.50, xp: 0.50 },
            40: { score: 2.00 },
            50: { score: 3.00, gold: 1.00, xp: 1.00 }
        },

        // Masteries: long-term goals with tiers. Reaching a tier pays gold and a PERMANENT multiplier;
        // tier n gives base × n, so totals ramp up (3 tiers = base × 6, 6 tiers = base × 21).
        //   tiers = thresholds for tier I, II, III …   buff = 'score' | 'gold' | 'xp'
        //   stat(state, run, S) = the number the thresholds are compared against
        masteryGold: (tierIndex) => 2 * Math.pow(2, tierIndex),   // 2, 4, 8, 16, 32, 64 …
        /*
         * Masteries: every tier must be earned from scratch (progress resets to 0 after each tier).
         *   kind 'count' = events add up toward the *next tier only*, then the counter restarts
         *   kind 'best'  = reach the target inside one single run
         * `tiers` is the amount needed for each tier on its own, not a running total.
         */
        masteries: [
            { id: 'apples',    icon: '🍎', name: 'Apple Mastery',   buff: 'score', base: 0.03, kind: 'count', track: 'apple',  tiers: [15, 40, 100, 250, 500, 1000],       desc: (n) => 'Eat ' + n + ' apples' },
            { id: 'golden',    icon: '🌟', name: 'Golden Mastery',  buff: 'gold',  base: 0.05, kind: 'count', track: 'golden', tiers: [5, 15, 40, 80, 150],                desc: (n) => 'Eat ' + n + ' golden apples' },
            { id: 'score',     icon: '🏆', name: 'Score Mastery',   buff: 'score', base: 0.05, kind: 'best',  track: 'score',  tiers: [100, 300, 800, 2000, 5000, 12000],  desc: (n) => 'Score ' + n + ' in one run' },
            { id: 'length',    icon: '📏', name: 'Length Mastery',  buff: 'xp',    base: 0.05, kind: 'best',  track: 'length', tiers: [10, 20, 40, 70, 120],               desc: (n) => 'Reach length ' + n + ' in one run' },
            { id: 'runs',      icon: '🎮', name: 'Veteran Mastery', buff: 'xp',    base: 0.05, kind: 'count', track: 'run',    tiers: [5, 15, 30, 60, 100],                desc: (n) => 'Play ' + n + ' runs' },
            { id: 'collector', icon: '🛒', name: 'Shopper',         buff: 'score', base: 0.10, kind: 'count', track: 'buy',    tiers: [5, 12, 25],                         desc: (n) => 'Buy ' + n + ' shop upgrades' },
            { id: 'perfect',   icon: '👑', name: 'Perfect Mastery', buff: 'gold',  base: 0.25, kind: 'count', track: 'win',    tiers: [1, 2, 4],                           desc: (n) => 'Fill the whole board ' + n + '×' }
        ],

        categories: [
            { id: 'Gameplay', icon: '🕹️' },
            { id: 'Apples',   icon: '🍎' },
            { id: 'Snake',    icon: '🐍' },
            { id: 'Gold',     icon: '🪙' }
        ],

        skinPresets: ['#2ed573', '#1e90ff', '#ff6b81', '#ffa502', '#a55eea', '#00d2d3', '#eceff4', '#ff4757'],

        /*
         * type      'num' (slider + number box) or 'color'
         * def       default value (also what you get while the upgrade is locked)
         * min/max   starting slider range;  hardMin/hardMax = limits Expand can never pass
         * expand    'both' widens min and max by `step`;  'max' only widens max
         */
        upgrades: [
            { id: 'board', reqLevel: 1, category: 'Gameplay', name: 'Board Size', type: 'num',
              desc: 'Tiles per side. Smaller boards are harder and score more. Applies next run.',
              def: 15, min: 10, max: 40, step: 1, hardMin: 10, hardMax: 80,
              unlockCost: 10, upgradeCost: 10, expand: 'both',
              fmt: v => v + ' × ' + v },

            { id: 'mult', reqLevel: 3, category: 'Gameplay', name: 'Score Multiplier', type: 'num',
              desc: 'Multiplies the points from every apple.',
              def: 1.0, min: 1.0, max: 2.0, step: 0.1, hardMin: 1.0, hardMax: 6,
              unlockCost: 30, upgradeCost: 20, expand: 'max',
              fmt: v => '× ' + v.toFixed(1) },

            { id: 'apples', reqLevel: 3, category: 'Apples', name: 'Max Apples', type: 'num',
              desc: 'Apples on the board at once. More apples is easier, so each is worth fewer points.',
              def: 1, min: 1, max: 5, step: 1, hardMin: 1, hardMax: 12,
              unlockCost: 15, upgradeCost: 15, expand: 'max',
              fmt: v => String(v) },

            { id: 'rotTime', reqLevel: 3, category: 'Apples', name: 'Rot Time', type: 'num',
              desc: 'Apples lose score value as they age and spoil after this long. Longer = more points per apple.',
              def: 6000, min: 6000, max: 12000, step: 1000, hardMin: 6000, hardMax: 60000,
              unlockCost: 15, upgradeCost: 15, expand: 'max',
              fmt: v => (v / 1000).toFixed(0) + ' s' },

            { id: 'speed', reqLevel: 1, category: 'Snake', name: 'Speed (ms delay)', type: 'num',
              desc: 'Time between moves. Lower is faster, and faster scores more.',
              def: 120, min: 80, max: 150, step: 5, hardMin: 30, hardMax: 300,
              unlockCost: 10, upgradeCost: 15, expand: 'both',
              fmt: v => v + ' ms' },

            { id: 'growth', reqLevel: 5, category: 'Snake', name: 'Growth Rate', type: 'num',
              desc: 'Segments gained per apple. Longer growth is harder and scores more.',
              def: 1.0, min: 0.5, max: 2.0, step: 0.1, hardMin: 0.1, hardMax: 10,
              unlockCost: 20, upgradeCost: 25, expand: 'both',
              fmt: v => '× ' + v.toFixed(1) },

            { id: 'skin', reqLevel: 1, category: 'Snake', name: 'Skin Color', type: 'color',
              desc: 'Pick a preset or any colour you like.',
              def: '#2ed573', unlockCost: 5 },

            { id: 'goldChance', reqLevel: 2, category: 'Gold', name: 'Golden Chance %', type: 'num',
              desc: 'Chance that a new apple is golden (5× points + gold).',
              def: 10, min: 5, max: 30, step: 1, hardMin: 5, hardMax: 40,
              unlockCost: 15, upgradeCost: 30, expand: 'max',
              fmt: v => v + '%' },

            { id: 'goldMulti', reqLevel: 6, category: 'Gold', name: 'Gold Multiplier', type: 'num',
              desc: 'Multiplies the gold from each golden apple.',
              def: 1, min: 1, max: 3, step: 1, hardMin: 1, hardMax: 8,
              unlockCost: 25, upgradeCost: 30, expand: 'max',
              fmt: v => '× ' + v }
        ]
    };

    // Live, derived values the engine reads (filled in by shop.js).
    S.settings = {};

})(window.Slither = window.Slither || {});

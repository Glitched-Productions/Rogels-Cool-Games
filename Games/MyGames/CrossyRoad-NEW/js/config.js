/* Game-wide settings. Tweak numbers here to change how the game feels. */
window.CR = window.CR || {};

CR.CONFIG = {
  title: 'Road Crossing',
  saveKey: 'crossyData',       // same key as the original game, so old progress carries over
  adminPassword: '999',        // visible to anyone who reads the source: fine for cheats, not security

  tile: 2,                     // size of one hop
  cols: 7,                     // playable columns each side of centre
  lanesAhead: 30,
  lanesBehind: 18,

  hopTime: 0.13,               // seconds per hop
  powerTime: 12,               // seconds a power-up lasts
  magnetRadius: 7.5,

  eagleWarn: 10,               // seconds without progress before the warning
  eagleStrike: 15,             // seconds without progress before the eagle grabs you
  eagleBackLimit: 8,           // lanes you may retreat before the eagle grabs you

  viewHalfHeight: 14 / 0.9,    // landscape zoom (0.9x, as in the original)
  viewHalfWidthPortrait: 11    // phone zoom
};

CR.SKINS = [
  { id: 'white',   name: 'Standard',       cost: 0 },
  { id: 'gold',    name: 'Gold Chick',     cost: 15 },
  { id: 'neon',    name: 'Cyber Neon',     cost: 30 },
  { id: 'frog',    name: 'Pond Hopper',    cost: 40 },
  { id: 'zombie',  name: 'Plague Walker',  cost: 50 },
  { id: 'ghost',   name: 'Phantom',        cost: 75 },
  { id: 'ninja',   name: 'Shadow Shinobi', cost: 100 },
  { id: 'penguin', name: 'Ice Waddler',    cost: 125 },
  { id: 'lava',    name: 'Magma Core',     cost: 150 },
  { id: 'robot',   name: 'Scrap Bot',      cost: 200 }
];

CR.POWERS = {
  'MAGNET':      { label: 'Magnet',      color: '#ef4d5a' },
  'SLOW MOTION': { label: 'Slow motion', color: '#b784ff' },
  'WATER WALK':  { label: 'Water walk',  color: '#4fc3ff' },
  'SHIELD':      { label: 'Shield',      color: '#4be08a' }
};

/* Missions: three are active at once. "run" missions reset every run. */
CR.MISSIONS = [
  { id: 'coins10',  text: 'Collect 10 coins',          stat: 'coin',  goal: 10,  reward: 8 },
  { id: 'coins30',  text: 'Collect 30 coins',          stat: 'coin',  goal: 30,  reward: 20 },
  { id: 'hops100',  text: 'Hop 100 times',             stat: 'hop',   goal: 100, reward: 10 },
  { id: 'logs10',   text: 'Land on 10 logs',           stat: 'log',   goal: 10,  reward: 10 },
  { id: 'rails5',   text: 'Cross 5 train tracks',      stat: 'rail',  goal: 5,   reward: 12 },
  { id: 'powers3',  text: 'Grab 3 power-ups',          stat: 'power', goal: 3,   reward: 12 },
  { id: 'run30',    text: 'Score 30 in one run',       stat: 'score', goal: 30,  reward: 10, run: true },
  { id: 'run60',    text: 'Score 60 in one run',       stat: 'score', goal: 60,  reward: 25, run: true },
  { id: 'run100',   text: 'Score 100 in one run',      stat: 'score', goal: 100, reward: 50, run: true }
];

// Balance and look of Emberfall. Every number the game tunes lives here.
export const WORLD = { width: 2200, height: 2200, islandRadius: 940 };

export const DAY = {
  length: 210,          // seconds for a whole day, dawn to dawn
  nightStart: 0.58,     // fraction of the day when dusk begins
  dawnStart: 0.90,      // fraction when the sun returns
};

export const PLAYER = {
  radius: 13,
  speed: 172,
  hp: 100,
  hunger: 100,
  warmth: 100,
  hungerDrain: 100 / 150,   // per second
  warmthDrain: 100 / 95,    // per second, night and away from fire
  reach: 58,                // gathering reach in pixels
  attackReach: 62,
  attackCooldown: 0.45,
  torchFuel: 80,
};

export const WOLF = {
  radius: 14,
  speed: 128,
  hp: 30,
  damage: 12,
  attackEvery: 0.9,
  fearRadius: 170,       // campfire light a wolf will not enter
  spawnEvery: 9,
  maxAlive: 5,
};

export const CAMPFIRE = { fuel: 150, light: 250, feedFuel: 60 };

/** Nights to outlast before the island lets you go. */
export const WIN_NIGHTS = 3;


export const ITEMS = {
  wood:    { name: 'Wood',    color: '#b07a48', glyph: 'wood' },
  stone:   { name: 'Stone',   color: '#9aa4ad', glyph: 'stone' },
  fiber:   { name: 'Fiber',   color: '#c9c37a', glyph: 'fiber' },
  berries: { name: 'Berries', color: '#d2495b', glyph: 'berry' },
  meat:    { name: 'Meat',    color: '#e0788a', glyph: 'meat' },
  torch:   { name: 'Torch',   color: '#ffb347', glyph: 'torch' },
};

// id, label, cost, what it leaves in the player's hands
export const RECIPES = [
  { id: 'torch',   label: 'Torch',    cost: { wood: 1, fiber: 1 },              tool: false },
  { id: 'axe',     label: 'Stone axe', cost: { wood: 2, stone: 2 },             tool: true },
  { id: 'spear',   label: 'Spear',    cost: { wood: 3, stone: 1, fiber: 1 },    tool: true },
  { id: 'campfire', label: 'Campfire', cost: { wood: 4, stone: 3 },             build: 'campfire' },
  { id: 'shelter', label: 'Shelter',  cost: { wood: 10, fiber: 6 },             build: 'shelter' },
];

export const PALETTE = {
  grass: ['#2f4a35', '#35523a', '#3b5b40'],
  sand: '#6d5f45',
  water: ['#162c38', '#1a3442', '#204050'],
  night: '#080d16',
  ember: '#ffb347',
};

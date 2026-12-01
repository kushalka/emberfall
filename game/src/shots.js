// Screenshot scenes: the same rules, wound forward to a moment worth a picture. Each name in
// ?shot= builds a real state, then the normal renderer draws it; no frame is pasted or edited.
import { DAY, PLAYER, CAMPFIRE, WIN_NIGHTS } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { phaseAt } from './director.js';
import { makeRng } from './rng.js';

function place(world, x, y) {
  const player = createPlayer(world);
  player.x = x;
  player.y = y;
  return player;
}

function baseState(seed, clock, dayIndex) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  return { world, player, clock, dayIndex };
}

/** The four published frames. */
export function applyShot(state, name, opts = {}) {
  const player = state.player;
  const world = state.world;
  const rng = makeRng(4242);

  if (name === 'cover') {
    // second dusk: the fire is up, the pack is full, and a wolf has found the light
    state.time = DAY.length * 1 + DAY.length * (opts.clock ?? 0.6);
    const fire = { type: 'campfire', x: player.x + 120, y: player.y - 40, fuel: CAMPFIRE.fuel, flicker: 1.2 };
    const shelter = { type: 'shelter', x: player.x - 150, y: player.y - 60, fuel: 0, flicker: 0 };
    state.structures.push(fire, shelter);
    player.inventory = { wood: 7, stone: 4, fiber: 5, berries: 3, meat: 1, torch: 1 };
    player.tools = { axe: true, spear: true };
    player.torchOn = true;
    player.torchFuel = PLAYER.torchFuel * 0.6;
    player.hp = 74;
    player.hunger = 58;
    player.warmth = 81;
    player.facing = -0.5;
    player.x += 20;
    player.y += 30;
    state.wolves.push({
      x: player.x + 210, y: player.y + 60, hp: 30, r: 14, attack: 0, hurt: 0, knock: 0,
      knockAngle: 0, phase: rng() * 6.28, dead: false, facing: Math.PI,
    });
    state.wolves.push({
      x: player.x - 250, y: player.y + 140, hp: 30, r: 14, attack: 0, hurt: 0, knock: 0,
      knockAngle: 0, phase: rng() * 6.28, dead: false, facing: -2.2,
    });
    // a chopped tree and a picked bush at the edge of the clearing, so the world reads as worked
    for (const obj of world.objects) {
      if (obj.kind === 'tree' && Math.hypot(obj.x - (player.x + 300), obj.y - (player.y - 160)) < 120) {
        obj.dead = true;
      }
      if (obj.kind === 'bush' && Math.hypot(obj.x - (player.x - 260), obj.y - (player.y + 40)) < 90) {
        obj.dead = true;
      }
    }
    state.say('Night two. The fire is low.');
  } else if (name === 'gather') {
    // first morning: the axe bites a trunk, chips flying, pack half full
    state.time = DAY.length * 0.18;
    player.inventory = { wood: 6, stone: 2, fiber: 3, berries: 2, meat: 0, torch: 0 };
    player.tools = { axe: true, spear: false };
    player.hp = 96;
    player.hunger = 84;
    player.warmth = 100;
    let tree = null;
    let best = 1e9;
    for (const obj of world.objects) {
      if (obj.kind !== 'tree') continue;
      const d = Math.hypot(obj.x - player.x, obj.y - player.y);
      if (d > 130 && d < best) {
        best = d;
        tree = obj;
      }
    }
    if (tree) {
      player.x = tree.x - 46;
      player.y = tree.y + 16;
      player.facing = 0;
      player.gatherTarget = tree;
      player.gatherTimer = 0.34;
      tree.hp = 1;
      for (let i = 0; i < 18; i += 1) {
        state.particles.push({
          x: tree.x - 12 + rng() * 24, y: tree.y - 26 + rng() * 12,
          vx: (rng() - 0.5) * 130, vy: -40 - rng() * 60, life: 0.45 + rng() * 0.4,
          color: i % 3 === 0 ? '#e8cba0' : '#b07a48', size: 3 + rng() * 2,
        });
      }
    }
    state.say('Morning. Good wood in this grove.');
  } else if (name === 'craft') {
    // noon at the camp, the crafting list open with enough stock to choose from
    state.time = DAY.length * 0.34;
    player.inventory = { wood: 9, stone: 6, fiber: 7, berries: 4, meat: 1, torch: 1 };
    player.tools = { axe: true, spear: false };
    player.hp = 88;
    player.hunger = 64;
    player.warmth = 92;
    player.facing = -Math.PI / 2;
    state.structures.push({ type: 'campfire', x: player.x + 90, y: player.y + 20, fuel: 0, flicker: 0 });
    state.showCraft = true;
    state.say('What the pack can make.');
  } else if (name === 'night') {
    // the third night, two wolves at the edge of the light, spear raised
    state.time = DAY.length * 2 + DAY.length * 0.74;
    player.inventory = { wood: 3, stone: 2, fiber: 2, berries: 1, meat: 2, torch: 1 };
    player.tools = { axe: true, spear: true };
    player.hp = 46;
    player.hunger = 31;
    player.warmth = 44;
    player.torchOn = true;
    player.torchFuel = PLAYER.torchFuel * 0.35;
    player.facing = 0.2;
    player.swing = 0.7;
    state.structures.push({ type: 'campfire', x: player.x - 110, y: player.y + 40, fuel: 40, flicker: 2.4 });
    state.wolves.push({
      x: player.x + 96, y: player.y + 10, hp: 22, r: 14, attack: 0, hurt: 0.2, knock: 0,
      knockAngle: 0, phase: 1.1, dead: false, facing: Math.PI,
    });
    state.wolves.push({
      x: player.x + 52, y: player.y - 86, hp: 30, r: 14, attack: 0, hurt: 0, knock: 0,
      knockAngle: 0, phase: 3.4, dead: false, facing: 2.4,
    });
    for (let i = 0; i < 10; i += 1) {
      state.particles.push({
        x: player.x + 70 + rng() * 30, y: player.y - 10 + rng() * 30,
        vx: (rng() - 0.5) * 90, vy: (rng() - 0.5) * 90, life: 0.35, color: '#ffd9a0', size: 2,
      });
    }
    state.say('They are circling. Strike true.');
  }
  state.clock = (state.time % DAY.length) / DAY.length;
  state.dayCount = 1 + Math.floor(state.time / DAY.length);
  state.phase = phaseAt(state.clock);
  return state;
}

/** The starting state for the page: title screen, or the scene named in ?shot=. */
export function makeState(seed) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  return {
    seed,
    world,
    player,
    time: 0,
    clock: 0,
    dayCount: 1,
    phase: { night: 0, label: 'Day' },
    structures: [],
    wolves: [],
    particles: [],
    floats: [],
    messages: [],
    weather: { rain: 0, fog: 0, offset: seed * 0.37 },
    shake: 0,
    wolfTimer: 6,
    showCraft: false,
    mode: 'title',
    outcome: null,
    stats: { wood: 0, stone: 0, kills: 0, crafted: 0 },
    rng: makeRng(seed + 99),
    say(text) {
      this.messages.unshift({ text, life: 3.2 });
      if (this.messages.length > 3) this.messages.pop();
    },
    sound() {},
    endRun() {},
    dayLength: DAY.length,
    nights: WIN_NIGHTS,
  };
}

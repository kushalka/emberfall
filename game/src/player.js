// The wanderer: moving, breathing, gathering, eating, striking. All of the player's own numbers.
import { PLAYER } from './config.js';
import { isLand, nearestObject, damageObject, lootOf } from './world.js';

export function createPlayer(world) {
  return {
    x: world.cx,
    y: world.cy + 40,
    vx: 0,
    vy: 0,
    facing: -Math.PI / 2,
    moving: 0,
    hp: PLAYER.hp,
    hunger: PLAYER.hunger,
    warmth: PLAYER.warmth,
    inventory: { wood: 0, stone: 0, fiber: 0, berries: 0, meat: 0, torch: 0 },
    tools: { axe: false, spear: false },
    torchFuel: 0,
    torchOn: false,
    attackTimer: 0,
    swing: 0,
    gatherTimer: 0,
    gatherTarget: null,
    gatherHit: 0,
    hurt: 0,
    bite: 0,
    step: 0,
  };
}

export function addItem(player, item, count) {
  player.inventory[item] = (player.inventory[item] || 0) + count;
}

export function hasItems(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inventory[item] || 0) >= n);
}

export function takeItems(player, cost) {
  if (!hasItems(player, cost)) return false;
  for (const [item, n] of Object.entries(cost)) player.inventory[item] -= n;
  return true;
}

function moveAxis(player, world, dx, dy) {
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (isLand(world, nx, player.y)) player.x = nx;
  if (isLand(world, player.x, ny)) player.y = ny;
}

/** The nearest campfire that is still burning, or null. */
export function litFireNear(state, radius) {
  let best = null;
  let bestDist = radius;
  for (const s of state.structures) {
    if (s.type !== 'campfire' || s.fuel <= 0) continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function updatePlayer(state, dt, input) {
  const player = state.player;
  const world = state.world;

  // ---- walking
  let ax = 0;
  let ay = 0;
  if (input.isDown('a') || input.isDown('arrowleft')) ax -= 1;
  if (input.isDown('d') || input.isDown('arrowright')) ax += 1;
  if (input.isDown('w') || input.isDown('arrowup')) ay -= 1;
  if (input.isDown('s') || input.isDown('arrowdown')) ay += 1;
  const len = Math.hypot(ax, ay) || 1;
  const speed = PLAYER.speed * (player.hunger <= 0 ? 0.62 : 1);
  player.vx = (ax / len) * speed;
  player.vy = (ay / len) * speed;
  const moving = ax !== 0 || ay !== 0;
  player.moving = moving ? 1 : Math.max(0, player.moving - dt * 6);
  if (moving) player.facing = Math.atan2(ay, ax);
  player.step += Math.hypot(player.vx, player.vy) * dt * 0.06;
  moveAxis(player, world, player.vx * dt, 0);
  moveAxis(player, world, 0, player.vy * dt);

  // ---- body: hunger always falls; warmth falls only in the dark, away from fire
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  const fire = litFireNear(state, 210);
  const cold = state.phase.night > 0.05 && fire === null;
  if (cold) player.warmth = Math.max(0, player.warmth - PLAYER.warmthDrain * state.phase.night * dt);
  else player.warmth = Math.min(PLAYER.warmth, player.warmth + 9 * dt);
  if (player.hunger <= 0) player.hp -= 2.2 * dt;
  if (player.warmth <= 0) player.hp -= 3.4 * dt;
  if (player.hunger > 55 && player.warmth > 40) player.hp = Math.min(PLAYER.hp, player.hp + 1.3 * dt);

  // ---- torch: a small circle of light that costs fuel
  if (player.torchOn) {
    player.torchFuel = Math.max(0, player.torchFuel - dt);
    if (player.torchFuel <= 0) player.torchOn = false;
  }
  if (input.wasPressed('t') && player.inventory.torch > 0) {
    if (player.torchOn) player.torchOn = false;
    else if (player.torchFuel > 0) player.torchOn = true;
    else {
      player.inventory.torch -= 1;
      player.torchFuel = PLAYER.torchFuel;
      player.torchOn = true;
      state.say('You light a torch.');
    }
  }

  // ---- eating
  if (input.wasPressed('q') && player.inventory.berries > 0) {
    player.inventory.berries -= 1;
    player.hunger = Math.min(PLAYER.hunger, player.hunger + 20);
    state.floats.push({ x: player.x, y: player.y - 30, text: '+20', color: '#ffd166', life: 1.1 });
    state.sound('eat');
  }
  if (input.wasPressed('r') && player.inventory.meat > 0) {
    player.inventory.meat -= 1;
    player.hunger = Math.min(PLAYER.hunger, player.hunger + 42);
    player.hp = Math.min(PLAYER.hp, player.hp + 8);
    state.floats.push({ x: player.x, y: player.y - 30, text: '+42', color: '#ff9f9f', life: 1.1 });
    state.sound('eat');
  }

  // ---- gathering: hold E beside a tree, rock, bush or tuft
  const target = nearestObject(world, player.x, player.y, PLAYER.reach);
  if (target) {
    player.gatherTarget = target;
    if (input.isDown('e')) {
      player.gatherTimer += dt;
      const swingEvery = 0.46;
      if (player.gatherTimer >= swingEvery) {
        player.gatherTimer = 0;
        const power = target.kind === 'tree' && !player.tools.axe ? 0.5 : 1;
        state.sound('chop');
        state.particles.push(...chips(target.x, target.y, target.kind, 6));
        if (damageObject(target, power)) {
          for (const [item, n] of lootOf(target)) addItem(player, item, n);
          const [item, n] = lootOf(target)[0];
          state.floats.push({ x: target.x, y: target.y - 18, text: `+${n} ${item}`, color: '#e9f5c9', life: 1.2 });
          state.sound('break');
          player.gatherTarget = null;
        }
      }
    } else {
      player.gatherTimer = 0;
    }
  } else {
    player.gatherTarget = null;
    player.gatherTimer = 0;
  }

  // ---- striking: space or a left click swings the spear at what stands in front
  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.swing = Math.max(0, player.swing - dt * 3.2);
  if ((input.wasPressed(' ') || input.mouse.clicked) && player.attackTimer <= 0) {
    player.attackTimer = PLAYER.attackCooldown;
    player.swing = 1;
    const reach = PLAYER.attackReach + (player.tools.spear ? 26 : 0);
    const damage = player.tools.spear ? 14 : 5;
    let hit = 0;
    for (const wolf of state.wolves) {
      if (wolf.dead) continue;
      const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
      const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      let diff = Math.abs(angle - player.facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (d <= reach + wolf.r && diff < 1.5) {
        wolf.hp -= damage;
        wolf.hurt = 0.25;
        wolf.knock = 90;
        wolf.knockAngle = angle;
        hit += 1;
        state.floats.push({ x: wolf.x, y: wolf.y - 24, text: `-${damage}`, color: '#ffb3a7', life: 0.8 });
        state.particles.push(...sparks(wolf.x, wolf.y, 7));
        if (wolf.hp <= 0) {
          wolf.dead = true;
          addItem(player, 'meat', 1);
          state.sound('wolfDie');
          state.say('The wolf falls. Meat gathered.');
        }
      }
    }
    state.sound(hit > 0 ? 'hit' : 'swing');
  }

  player.hurt = Math.max(0, player.hurt - dt * 2.4);
  player.bite = Math.max(0, player.bite - dt * 3);
  if (player.hp <= 0) state.endRun('dead');
}

export function hurtPlayer(state, damage) {
  const player = state.player;
  player.hp = Math.max(0, player.hp - damage);
  player.hurt = 1;
  player.bite = 1;
  state.sound('hurt');
  state.shake = Math.min(14, state.shake + 7);
}

function chips(x, y, kind, count) {
  const color = kind === 'tree' ? '#b07a48' : kind === 'rock' ? '#9aa4ad' : '#c9c37a';
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * 6.28;
    out.push({ x, y, vx: Math.cos(angle) * 60, vy: Math.sin(angle) * 60 - 30, life: 0.5, color, size: 2 + Math.random() * 2 });
  }
  return out;
}

function sparks(x, y, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * 6.28;
    out.push({ x, y, vx: Math.cos(angle) * 90, vy: Math.sin(angle) * 90, life: 0.4, color: '#ffd9a0', size: 1.5 });
  }
  return out;
}

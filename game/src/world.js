// The island: coast, ground cover and the things worth gathering. Nothing here moves; the
// player, the wolves and the fire do.
import { WORLD } from './config.js';
import { makeRng, range } from './rng.js';

const TREE = { r: 26, hp: 3 };
const ROCK = { r: 22, hp: 4 };
const BUSH = { r: 17, hp: 1 };
const FIBER = { r: 12, hp: 1 };

/** Coast radius at a given angle: a circle pushed in and out so the island has bays, not a rim. */
export function coastRadius(world, angle) {
  const s = world.seed;
  return WORLD.islandRadius * (0.90 +
    0.05 * Math.sin(angle * 3 + s * 0.7) +
    0.03 * Math.sin(angle * 7 + s * 1.3) +
    0.02 * Math.sin(angle * 13 + s * 2.1));
}

export function isLand(world, x, y) {
  const dx = x - world.cx;
  const dy = y - world.cy;
  const d = Math.hypot(dx, dy);
  return d < coastRadius(world, Math.atan2(dy, dx)) - 26;
}

function scatter(rng, world, kind, count, rngRadius, shape) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 60) {
    guard += 1;
    const x = range(rng, 90, WORLD.width - 90);
    const y = range(rng, 90, WORLD.height - 90);
    if (!isLand(world, x, y)) continue;
    if (Math.hypot(x - world.cx, y - world.cy) < 110) continue; // keep the landing clearing open
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 54)) continue;
    out.push({ kind, x, y, r: rngRadius, hp: shape.hp, maxHp: shape.hp, dead: false, respawn: 0, tint: rng() });
  }
  return out;
}

export function createWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const world = {
    seed,
    width: WORLD.width,
    height: WORLD.height,
    cx: WORLD.width / 2,
    cy: WORLD.height / 2,
    objects: [],
    decor: [],
  };
  world.water = [];
  for (let i = 0; i < 260; i += 1) {
    const angle = rng() * Math.PI * 2;
    const radius = coastRadius(world, angle) + range(rng, -30, 240);
    world.water.push({
      x: world.cx + Math.cos(angle) * radius,
      y: world.cy + Math.sin(angle) * radius,
      r: range(rng, 30, 110),
      phase: rng() * 6.28,
    });
  }
  world.objects.push(
    ...scatter(rng, world, 'tree', 190, range(rng, 22, 30), TREE),
    ...scatter(rng, world, 'rock', 85, range(rng, 16, 24), ROCK),
    ...scatter(rng, world, 'bush', 70, range(rng, 14, 19), BUSH),
    ...scatter(rng, world, 'fiber', 120, range(rng, 9, 14), FIBER),
  );
  for (let i = 0; i < 520; i += 1) {
    const x = range(rng, 60, WORLD.width - 60);
    const y = range(rng, 60, WORLD.height - 60);
    if (!isLand(world, x, y)) continue;
    const roll = rng();
    world.decor.push({
      x, y,
      kind: roll < 0.72 ? 'tuft' : roll < 0.9 ? 'flower' : 'pebble',
      size: range(rng, 0.7, 1.5),
      hue: rng(),
      phase: rng() * 6.28,
    });
  }
  return world;
}

/** The closest living thing worth gathering within reach, or null. */
export function nearestObject(world, x, y, reach) {
  let best = null;
  let bestDist = reach;
  for (const obj of world.objects) {
    if (obj.dead) continue;
    const d = Math.hypot(obj.x - x, obj.y - y) - obj.r;
    if (d < bestDist) {
      bestDist = d;
      best = obj;
    }
  }
  return best;
}

/** Strike a thing: returns true when the blow broke it, so the caller can hand out its loot. */
export function damageObject(obj, amount) {
  obj.hp -= amount;
  if (obj.hp <= 0) {
    obj.dead = true;
    obj.hp = 0;
    return true;
  }
  return false;
}

/** What a broken thing leaves behind. */
export function lootOf(obj) {
  if (obj.kind === 'tree') return [['wood', 3]];
  if (obj.kind === 'rock') return [['stone', 2]];
  if (obj.kind === 'bush') return [['berries', 3]];
  return [['fiber', 2]];
}

export const RESPAWN = { tree: 90, rock: 110, bush: 55, fiber: 40 };

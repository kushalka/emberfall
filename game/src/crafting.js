// Crafting and building: every recipe in one list, and what a built thing does.
import { RECIPES, CAMPFIRE, PLAYER } from './config.js';
import { hasItems, takeItems, addItem } from './player.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id) || null;
}

export function canCraft(player, recipe) {
  return hasItems(player, recipe.cost);
}

/** Make one recipe; returns true when it was made. */
export function craft(state, id) {
  const recipe = recipeById(id);
  const player = state.player;
  if (!recipe) return false;
  if (!takeItems(player, recipe.cost)) {
    state.say(`Not enough for a ${recipe.label.toLowerCase()}.`);
    state.sound('deny');
    return false;
  }
  if (recipe.build) {
    place(state, recipe.build);
    state.say(`${recipe.label} built. Keep it fed.`);
  } else if (recipe.tool) {
    player.tools[id] = true;
    state.say(`${recipe.label} in hand.`);
  } else if (id === 'torch') {
    addItem(player, 'torch', 1);
    state.say('Torch in your pack (T to light).');
  }
  state.sound('craft');
  return true;
}

function place(state, type) {
  const player = state.player;
  const x = player.x + Math.cos(player.facing) * 34;
  const y = player.y + Math.sin(player.facing) * 34;
  if (type === 'campfire') {
    state.structures.push({ type, x, y, fuel: CAMPFIRE.fuel, flicker: state.rng() * 6.28 });
  } else {
    state.structures.push({ type, x, y, fuel: 0, flicker: 0 });
  }
}

/** Feed the closest fire a piece of wood: it burns for another minute. */
export function feedFire(state) {
  const player = state.player;
  let fire = null;
  let best = 90;
  for (const s of state.structures) {
    if (s.type !== 'campfire') continue;
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < best) {
      best = d;
      fire = s;
    }
  }
  if (!fire) return false;
  if (player.inventory.wood < 1) {
    state.say('No wood to feed the fire.');
    return false;
  }
  player.inventory.wood -= 1;
  fire.fuel = Math.min(CAMPFIRE.fuel + 90, fire.fuel + CAMPFIRE.feedFuel);
  state.floats.push({ x: fire.x, y: fire.y - 26, text: '+fuel', color: '#ffcf7a', life: 1 });
  state.sound('feed');
  return true;
}

export function updateStructures(state, dt) {
  for (const s of state.structures) {
    if (s.type === 'campfire') s.fuel = Math.max(0, s.fuel - dt);
  }
}

/** The sleeping shelter: standing at it at nightfall mends a little of the body. */
export function shelterRest(state) {
  const player = state.player;
  const shelter = state.structures.find((s) => s.type === 'shelter' && Math.hypot(s.x - player.x, s.y - player.y) < 70);
  if (!shelter || player.hunger < 20) return;
  if (state.phase.night > 0.3) {
    player.hp = Math.min(PLAYER.hp, player.hp + 6 * (1 / 60));
    player.warmth = Math.min(PLAYER.warmth, player.warmth + 14 * (1 / 60));
  }
}

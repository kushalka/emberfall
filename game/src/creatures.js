// Wolves: they come out at night, hunt by scent and will not step into firelight.
import { WOLF } from './config.js';
import { hurtPlayer } from './player.js';

export function spawnWolf(state) {
  const player = state.player;
  const angle = state.rng() * Math.PI * 2;
  const dist = 520 + state.rng() * 160;
  let x = player.x + Math.cos(angle) * dist;
  let y = player.y + Math.sin(angle) * dist;
  x = Math.min(state.world.width - 40, Math.max(40, x));
  y = Math.min(state.world.height - 40, Math.max(40, y));
  state.wolves.push({
    x, y, hp: WOLF.hp, r: WOLF.radius,
    attack: 0, hurt: 0, knock: 0, knockAngle: 0,
    phase: state.rng() * 6.28, dead: false, wander: 0,
  });
}

function fireNear(state, x, y) {
  for (const s of state.structures) {
    if (s.type !== 'campfire' || s.fuel <= 0) continue;
    if (Math.hypot(s.x - x, s.y - y) < WOLF.fearRadius) return s;
  }
  return null;
}

export function updateWolves(state, dt) {
  const player = state.player;
  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    wolf.hurt = Math.max(0, wolf.hurt - dt * 3);
    wolf.attack = Math.max(0, wolf.attack - dt);
    wolf.phase += dt * 2.4;

    let dx = player.x - wolf.x;
    let dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fear = fireNear(state, wolf.x, wolf.y);
    const playerFire = fireNear(state, player.x, player.y);

    if (fear || playerFire) {
      // circle outside the light, or back away when the fire sits between them
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x) + Math.sin(wolf.phase) * 0.5;
      const target = fear ? 240 : 200;
      const radial = dist < target ? 1 : -1;
      dx = Math.cos(away) * radial;
      dy = Math.sin(away) * radial;
    }

    const speed = WOLF.speed * (fear ? 0.8 : 1);
    let vx = (dx / (Math.hypot(dx, dy) || 1)) * speed;
    let vy = (dy / (Math.hypot(dx, dy) || 1)) * speed;
    vx += Math.cos(wolf.phase) * 10;
    vy += Math.sin(wolf.phase * 1.3) * 10;
    if (wolf.knock > 0) {
      vx += Math.cos(wolf.knockAngle) * wolf.knock * 3;
      vy += Math.sin(wolf.knockAngle) * wolf.knock * 3;
      wolf.knock = Math.max(0, wolf.knock - dt * 260);
    }
    wolf.x += vx * dt;
    wolf.y += vy * dt;
    wolf.facing = Math.atan2(player.y - wolf.y, player.x - wolf.x);

    const touching = Math.hypot(player.x - wolf.x, player.y - wolf.y) < player.r + wolf.r + 4;
    if (touching && wolf.attack <= 0 && !fear) {
      wolf.attack = WOLF.attackEvery;
      hurtPlayer(state, WOLF.damage);
      state.say('A wolf bites!');
    }
  }
  state.wolves = state.wolves.filter((w) => !w.dead || (w.fade ?? 1) > 0);
  for (const wolf of state.wolves) if (wolf.dead) wolf.fade = Math.max(0, (wolf.fade ?? 1) - dt * 1.5);
}

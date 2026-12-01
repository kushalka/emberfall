// The sun, the dark, the rain and the wolves' clock. Everything that changes with the hour.
import { DAY, WOLF, WIN_NIGHTS } from './config.js';
import { spawnWolf } from './creatures.js';

export function phaseAt(day) {
  // day is the fraction of the whole day, 0 at sunrise
  let night = 0;
  if (day >= DAY.nightStart && day < DAY.dawnStart) {
    const span = DAY.dawnStart - DAY.nightStart;
    const within = (day - DAY.nightStart) / span;
    night = Math.min(1, Math.sin(within * Math.PI) * 1.6);
  }
  return {
    night,
    label: night > 0.55 ? 'Night' : night > 0.05 ? 'Dusk' : day > 0.5 ? 'Evening' : 'Day',
  };
}

export function updateClock(state, dt) {
  state.time += dt;
  const frac = (state.time % DAY.length) / DAY.length;
  state.phase = phaseAt(frac);
  state.dayCount = 1 + Math.floor(state.time / DAY.length);
  state.clock = frac;

  // rain: long quiet spells with a shower now and then, drawn from the seed
  state.weather.rain = Math.max(0, Math.sin(state.time * 0.021 + state.weather.offset) * 2 - 1.2);
  state.weather.fog = Math.max(0, Math.sin(state.time * 0.013 + state.weather.offset * 2) * 1.6 - 1.1);

  // dusk falls: the wolves come out, and the fire starts to matter
  if (state.phase.night > 0.25) {
    state.wolfTimer -= dt;
    const alive = state.wolves.filter((w) => !w.dead).length;
    if (state.wolfTimer <= 0 && alive < WOLF.maxAlive) {
      state.wolfTimer = WOLF.spawnEvery;
      spawnWolf(state);
      if (alive === 0) state.say('Something howls beyond the firelight.');
    }
  } else {
    state.wolfTimer = Math.min(state.wolfTimer, 1.5);
  }

  // survive until the third sunrise
  if (state.dayCount > WIN_NIGHTS && state.phase.night < 0.02) state.endRun('win');
}

// The frame loop and the glue: build a state, wire the input to it, ask the renderer to draw.
import { PLAYER, WIN_NIGHTS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { updatePlayer } from './player.js';
import { updateWolves } from './creatures.js';
import { updateClock } from './director.js';
import { craft, feedFire, updateStructures, shelterRest, recipeById } from './crafting.js';
import { cameraFor, drawWorld } from './render.js';
import { drawBarPanel, drawDayDial, drawPack, drawHints, drawCrafting, drawMessages, drawTitle, drawEnd } from './hud.js';
import { applyShot, makeState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261201) || 20261201;

let state = makeState(seed);
state.sound = (name) => audio.play(name);

function resize() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener('resize', resize);
resize();

state.endRun = (outcome) => {
  if (state.mode === 'play') {
    state.mode = 'end';
    state.outcome = outcome;
    state.sound(outcome === 'win' ? 'craft' : 'hurt');
  }
};

function startRun() {
  audio.resume();
  state = makeState(seed);
  state.sound = (name) => audio.play(name);
  state.mode = 'play';
  state.endRun = (outcome) => {
    if (state.mode !== 'play') return;
    state.mode = 'end';
    state.outcome = outcome;
  };
  state.say('You wake on the shore. Three nights to outlast.');
}

function fixedStep(dt) {
  // ---- keys that open panels and spend wood
  if (input.wasPressed('c')) state.showCraft = !state.showCraft;
  if (input.wasPressed('f')) feedFire(state);
  if (state.showCraft) {
    for (let i = 0; i < 5; i += 1) {
      if (!input.wasPressed(String(i + 1))) continue;
      const recipe = recipeById(['torch', 'axe', 'spear', 'campfire', 'shelter'][i]);
      if (recipe) {
        if (recipe.tool && state.player.tools[recipe.id]) {
          state.say('You already carry that.');
        } else if (craft(state, recipe.id)) {
          state.stats.crafted += 1;
          state.stats.wood += 0;
        }
      }
    }
  }

  updateClock(state, dt);
  updateStructures(state, dt);
  updateWolves(state, dt);
  shelterRest(state);
  updatePlayer(state, dt, input);

  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) f.life -= dt;
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const m of state.messages) m.life -= dt;
  state.messages = state.messages.filter((m) => m.life > 0);
  state.shake = Math.max(0, state.shake - dt * 24);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const view = { width: window.innerWidth, height: window.innerHeight, x: 0, y: 0 };

  if (state.mode === 'play') fixedStep(dt);

  const camera = cameraFor(state, view.width, view.height);
  view.x = camera.x;
  view.y = camera.y;

  ctx.clearRect(0, 0, view.width, view.height);
  drawWorld(ctx, state, view);

  if (state.mode === 'title') {
    drawTitle(ctx, state, view);
  } else if (state.mode === 'end') {
    drawEnd(ctx, state, view);
  } else {
    drawBarPanel(ctx, state);
    drawDayDial(ctx, state, view);
    drawPack(ctx, state, view);
    drawHints(ctx, state, view);
    drawCrafting(ctx, state, view);
    drawMessages(ctx, state, view);
  }

  if (input.wasPressed('enter')) {
    if (state.mode !== 'play') startRun();
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

// A screenshot frame: build the named scene, run the normal drawing once, and stop; the page
// stays still so a headless browser captures exactly the frame the game drew.
if (shot) {
  state = applyShot(state, shot, params.has('clock') ? { clock: Number(params.get('clock')) } : {});
  state.mode = 'play';
  const view = { width: window.innerWidth, height: window.innerHeight, x: 0, y: 0 };
  const camera = cameraFor(state, view.width, view.height);
  view.x = camera.x;
  view.y = camera.y;
  for (const s of state.messages) s.life = 3;
  ctx.clearRect(0, 0, view.width, view.height);
  drawWorld(ctx, state, view);
  drawBarPanel(ctx, state);
  drawDayDial(ctx, state, view);
  drawPack(ctx, state, view);
  drawHints(ctx, state, view);
  drawCrafting(ctx, state, view);
  drawMessages(ctx, state, view);
} else {
  requestAnimationFrame(frame);
}

window.__emberfall = { state, PLAYER, WIN_NIGHTS };

// Everything you see: the island, its creatures, the fire and the dark that closes in at night.
import { PALETTE } from './config.js';
import { coastRadius } from './world.js';

let dark = null;

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export function cameraFor(state, width, height) {
  const player = state.player;
  let x = player.x - width / 2;
  let y = player.y - height / 2;
  x = Math.min(state.world.width - width, Math.max(0, x));
  y = Math.min(state.world.height - height, Math.max(0, y));
  if (state.world.width < width) x = (state.world.width - width) / 2;
  if (state.world.height < height) y = (state.world.height - height) / 2;
  return { x, y };
}

function islandPath(ctx, world) {
  ctx.beginPath();
  for (let i = 0; i <= 96; i += 1) {
    const angle = (i / 96) * Math.PI * 2;
    const r = coastRadius(world, angle);
    const x = world.cx + Math.cos(angle) * r;
    const y = world.cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawWater(ctx, state, view) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.height);
  grad.addColorStop(0, '#132530');
  grad.addColorStop(1, '#0e1b24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.width, view.height);
  const t = state.time;
  for (const wave of state.world.water) {
    const x = wave.x - view.x;
    const y = wave.y - view.y;
    if (x < -140 || y < -140 || x > view.width + 140 || y > view.height + 140) continue;
    ctx.strokeStyle = 'rgba(120,170,190,0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, wave.r, wave.phase + t * 0.5, wave.phase + t * 0.5 + 2.1);
    ctx.stroke();
  }
}

function drawGround(ctx, state, view) {
  const world = state.world;
  ctx.save();
  ctx.translate(-view.x, -view.y);
  islandPath(ctx, world);
  const ground = ctx.createRadialGradient(world.cx, world.cy, 120, world.cx, world.cy, 1000);
  ground.addColorStop(0, '#3c5d40');
  ground.addColorStop(0.55, '#33513a');
  ground.addColorStop(1, '#2a4232');
  ctx.fillStyle = ground;
  ctx.fill();
  ctx.lineWidth = 46;
  ctx.strokeStyle = '#6a5c43';
  islandPath(ctx, world);
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(140,126,92,0.55)';
  islandPath(ctx, world);
  ctx.stroke();

  // paths worn between the landing and the tree line: a warm scar through the grass
  ctx.strokeStyle = 'rgba(120,101,72,0.30)';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  for (const decor of world.decor) {
    if (decor.kind !== 'pebble') continue;
    ctx.beginPath();
    ctx.moveTo(decor.x, decor.y);
    ctx.lineTo(decor.x + Math.sin(decor.phase) * 40, decor.y + Math.cos(decor.phase) * 26);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDecor(ctx, state, view) {
  for (const decor of state.world.decor) {
    const x = decor.x - view.x;
    const y = decor.y - view.y;
    if (x < -30 || y < -30 || x > view.width + 30 || y > view.height + 30) continue;
    const sway = Math.sin(state.time * 1.6 + decor.phase) * 2;
    if (decor.kind === 'tuft') {
      ctx.strokeStyle = decor.hue > 0.5 ? '#3f6444' : '#44694a';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 2, y);
        ctx.quadraticCurveTo(x + i * 3 + sway, y - 6 * decor.size, x + i * 5 + sway, y - 11 * decor.size);
        ctx.stroke();
      }
    } else if (decor.kind === 'flower') {
      ctx.fillStyle = decor.hue > 0.6 ? '#d8bd6a' : decor.hue > 0.3 ? '#c48fb1' : '#e6e2cf';
      ctx.beginPath();
      ctx.arc(x, y - 3, 1.9 * decor.size, 0, 6.28);
      ctx.fill();
    } else {
      ctx.fillStyle = '#5c584e';
      ctx.beginPath();
      ctx.ellipse(x, y, 3.4 * decor.size, 2.2 * decor.size, decor.phase, 0, 6.28);
      ctx.fill();
    }
  }
}

function drawObjects(ctx, state, view) {
  const t = state.time;
  for (const obj of state.world.objects) {
    const x = obj.x - view.x;
    const y = obj.y - view.y;
    const margin = 90;
    if (x < -margin || y < -margin || x > view.width + margin || y > view.height + margin) continue;
    ctx.save();
    ctx.translate(x, y);
    if (obj.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(6, 10, obj.r * 1.15, obj.r * 0.5, 0, 0, 6.28);
      ctx.fill();
      if (obj.dead) {
        ctx.fillStyle = '#6b4f33';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 7, 0, 0, 6.28);
        ctx.fill();
      } else {
        const sway = Math.sin(t * 0.9 + obj.x * 0.01) * 2.4;
        ctx.fillStyle = '#5d4630';
        ctx.fillRect(-5, -6, 10, 20);
        const canopy = [shade('#2f5d3a', Math.floor(obj.tint * 18)), '#356b41', '#3e7a48'];
        ctx.fillStyle = canopy[0];
        ctx.beginPath();
        ctx.arc(sway - 12, -34, 22, 0, 6.28);
        ctx.fill();
        ctx.fillStyle = canopy[1];
        ctx.beginPath();
        ctx.arc(sway + 10, -40, 24, 0, 6.28);
        ctx.fill();
        ctx.fillStyle = canopy[2];
        ctx.beginPath();
        ctx.arc(sway - 2, -54, 19, 0, 6.28);
        ctx.fill();
        ctx.fillStyle = 'rgba(180,220,160,0.18)';
        ctx.beginPath();
        ctx.arc(sway - 8, -58, 9, 0, 6.28);
        ctx.fill();
      }
    } else if (obj.kind === 'rock') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(4, 6, obj.r, obj.r * 0.45, 0, 0, 6.28);
      ctx.fill();
      ctx.fillStyle = obj.dead ? '#4a4f56' : '#7c8792';
      ctx.beginPath();
      ctx.moveTo(-obj.r, 0);
      ctx.lineTo(-obj.r * 0.5, -obj.r * 0.8);
      ctx.lineTo(obj.r * 0.35, -obj.r * 0.9);
      ctx.lineTo(obj.r, -obj.r * 0.1);
      ctx.lineTo(obj.r * 0.5, obj.r * 0.55);
      ctx.lineTo(-obj.r * 0.6, obj.r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(220,235,245,0.28)';
      ctx.beginPath();
      ctx.moveTo(-obj.r * 0.5, -obj.r * 0.8);
      ctx.lineTo(obj.r * 0.35, -obj.r * 0.9);
      ctx.lineTo(0, -obj.r * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (obj.kind === 'bush') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(3, 4, obj.r, obj.r * 0.5, 0, 0, 6.28);
      ctx.fill();
      ctx.fillStyle = obj.dead ? '#3a4a36' : '#3d6a44';
      for (const [ox, oy, r] of [[-8, 0, 12], [6, -2, 13], [0, -9, 11]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, 6.28);
        ctx.fill();
      }
      if (!obj.dead) {
        ctx.fillStyle = '#cf3d4f';
        for (let i = 0; i < 5; i += 1) {
          const a = i * 1.4 + obj.tint * 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 8, Math.sin(a) * 5 - 3, 2.2, 0, 6.28);
          ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = obj.dead ? '#5c5a3c' : '#c9c37a';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 3, 6);
        ctx.quadraticCurveTo(i * 6, -8, i * 10, -18);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawCampfire(ctx, fire, time, view) {
  const x = fire.x - view.x;
  const y = fire.y - view.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 34, 12, 0, 0, 6.28);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.strokeStyle = '#5d4630';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 9 + 4);
    ctx.lineTo(Math.cos(a + 2.4) * 20, Math.sin(a + 2.4) * 9 + 4);
    ctx.stroke();
  }
  if (fire.fuel > 0) {
    const flick = Math.sin(time * 9 + fire.flicker) * 4;
    const flame = ctx.createRadialGradient(0, -6 - flick, 2, 0, -6 - flick, 30);
    flame.addColorStop(0, '#fff2c0');
    flame.addColorStop(0.4, '#ffb347');
    flame.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.arc(0, -8 - flick * 0.4, 30, 0, 6.28);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,230,150,0.95)';
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.quadraticCurveTo(-2, -22 - flick, 0, -30 - flick);
    ctx.quadraticCurveTo(4, -18, 7, 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.arc(0, -2, 12, 0, 6.28);
    ctx.fill();
  }
  ctx.restore();
}

function drawShelter(ctx, shelter, view) {
  const x = shelter.x - view.x;
  const y = shelter.y - view.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(6, 8, 52, 18, 0, 0, 6.28);
  ctx.fill();
  ctx.strokeStyle = '#7c5b39';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-26, 6);
  ctx.lineTo(0, -44);
  ctx.lineTo(26, 6);
  ctx.stroke();
  ctx.fillStyle = '#6a5138';
  ctx.beginPath();
  ctx.moveTo(-30, 10);
  ctx.quadraticCurveTo(0, -52, 30, 10);
  ctx.quadraticCurveTo(0, -20, -30, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,205,160,0.22)';
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.quadraticCurveTo(0, -38, 10, -8);
  ctx.quadraticCurveTo(0, -22, -12, -8);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state, view) {
  const player = state.player;
  const x = player.x - view.x;
  const y = player.y - view.y;
  const walk = Math.sin(player.step * 3) * (player.moving > 0.2 ? 1 : 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 15, 6, 0, 0, 6.28);
  ctx.fill();
  ctx.rotate(0);
  // legs
  ctx.strokeStyle = '#2b2f36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-4 + walk * 3, 12);
  ctx.moveTo(4, 2);
  ctx.lineTo(4 - walk * 3, 12);
  ctx.stroke();
  // cloak
  const facing = player.facing;
  ctx.save();
  ctx.rotate(facing + Math.PI / 2);
  ctx.fillStyle = player.hurt > 0.3 ? '#7a2f2f' : '#8a5a3b';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(-15, 4, -11, 13);
  ctx.quadraticCurveTo(0, 8, 11, 13);
  ctx.quadraticCurveTo(15, 4, 0, -13);
  ctx.fill();
  ctx.fillStyle = '#6d4630';
  ctx.beginPath();
  ctx.arc(0, -10, 7.5, 0, 6.28);
  ctx.fill();
  // hood
  ctx.fillStyle = '#a06c45';
  ctx.beginPath();
  ctx.arc(0, -13, 6.2, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f0d9b5';
  ctx.beginPath();
  ctx.arc(0, -11.4, 3.4, 0, 6.28);
  ctx.fill();
  ctx.restore();
  // held tool
  if (player.tools.spear) {
    ctx.save();
    ctx.rotate(facing);
    const swing = player.swing > 0 ? (1 - player.swing) * 0.9 - 0.45 : 0;
    ctx.rotate(swing);
    ctx.strokeStyle = '#c8a06a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(34, -2);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dc';
    ctx.beginPath();
    ctx.moveTo(34, -6);
    ctx.lineTo(44, -2);
    ctx.lineTo(34, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (player.torchOn) {
    const flick = Math.sin(state.time * 12) * 2;
    ctx.fillStyle = 'rgba(255,210,120,0.95)';
    ctx.beginPath();
    ctx.arc(Math.cos(facing) * 16 + 6, Math.sin(facing) * 16 - 8 - flick, 4.5, 0, 6.28);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,140,60,0.5)';
    ctx.beginPath();
    ctx.arc(Math.cos(facing) * 16 + 6, Math.sin(facing) * 16 - 8 - flick, 9, 0, 6.28);
    ctx.fill();
  }
  ctx.restore();
}

function drawGatherProgress(ctx, state, view) {
  const target = state.player.gatherTarget;
  const timer = state.player.gatherTimer;
  if (!target || timer <= 0) return;
  const x = target.x - view.x;
  const y = target.y - view.y - target.r - 26;
  const done = Math.min(1, timer / 0.46);
  ctx.strokeStyle = 'rgba(20,24,30,0.7)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, 6.28);
  ctx.stroke();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + 6.28 * done);
  ctx.stroke();
}

function drawWolves(ctx, state, view) {
  for (const wolf of state.wolves) {
    const x = wolf.x - view.x;
    const y = wolf.y - view.y;
    if (x < -60 || y < -60 || x > view.width + 60 || y > view.height + 60) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = wolf.dead ? Math.max(0, wolf.fade ?? 1) : 1;
    if (wolf.dead) ctx.rotate(0.5);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 17, 6, 0, 0, 6.28);
    ctx.fill();
    ctx.save();
    ctx.rotate(wolf.facing ?? 0);
    const hurt = wolf.hurt > 0;
    ctx.fillStyle = hurt ? '#b06a6a' : '#3c4450';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 10, 0, 0, 6.28);
    ctx.fill();
    ctx.fillStyle = hurt ? '#b06a6a' : '#46505d';
    ctx.beginPath();
    ctx.arc(15, -2, 8, 0, 6.28);
    ctx.fill();
    ctx.fillStyle = '#2f353e';
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(13, -17);
    ctx.lineTo(17, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(17, -7);
    ctx.lineTo(21, -16);
    ctx.lineTo(23, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2f353e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-24, 8, -26, -2);
    ctx.stroke();
    ctx.fillStyle = wolf.hurt > 0 ? '#ffe9a8' : '#ffd166';
    ctx.beginPath();
    ctx.arc(18, -4, 1.8, 0, 6.28);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(21, -1, 1.5, 0, 6.28);
    ctx.fill();
    ctx.strokeStyle = '#2f353e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 7);
    ctx.lineTo(-9, 15);
    ctx.moveTo(8, 7);
    ctx.lineTo(9, 15);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
}

function drawFireflies(ctx, state, view) {
  if (state.phase.night < 0.05) return;
  for (let i = 0; i < 26; i += 1) {
    const seedX = ((i * 733) % 1200) - 600 + state.player.x;
    const seedY = ((i * 419) % 900) - 450 + state.player.y;
    const x = seedX - view.x + Math.sin(state.time * 0.8 + i) * 20;
    const y = seedY - view.y + Math.cos(state.time * 0.6 + i * 2) * 14;
    if (x < -10 || y < -10 || x > view.width + 10 || y > view.height + 10) continue;
    const glow = 0.35 + 0.35 * Math.sin(state.time * 3 + i);
    ctx.fillStyle = `rgba(255,235,150,${glow * state.phase.night})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, 6.28);
    ctx.fill();
  }
}

function drawNight(ctx, state, view) {
  const night = state.phase.night;
  if (night <= 0.01) return;
  if (!dark || dark.width !== view.width || dark.height !== view.height) {
    dark = document.createElement('canvas');
    dark.width = view.width;
    dark.height = view.height;
  }
  const d = dark.getContext('2d');
  d.clearRect(0, 0, view.width, view.height);
  const alpha = 0.82 * night;
  d.fillStyle = `rgba(6,10,22,${alpha})`;
  d.fillRect(0, 0, view.width, view.height);
  d.globalCompositeOperation = 'destination-out';
  const punch = (x, y, radius, strength) => {
    if (x < -radius || y < -radius || x > view.width + radius || y > view.height + radius) return;
    const grad = d.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, `rgba(0,0,0,${strength})`);
    grad.addColorStop(0.6, `rgba(0,0,0,${strength * 0.65})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = grad;
    d.beginPath();
    d.arc(x, y, radius, 0, 6.28);
    d.fill();
  };
  const player = state.player;
  punch(player.x - view.x, player.y - view.y, player.torchOn ? 190 : 110, player.torchOn ? 1 : 0.72);
  for (const s of state.structures) {
    if (s.type === 'campfire' && s.fuel > 0) {
      const flick = 1 + Math.sin(state.time * 8 + s.flicker) * 0.05;
      punch(s.x - view.x, s.y - view.y, 300 * flick, 1);
    }
    if (s.type === 'shelter') punch(s.x - view.x, s.y - view.y, 90, 0.5);
  }
  for (const wolf of state.wolves) {
    if (!wolf.dead) punch(wolf.x - view.x, wolf.y - view.y, 46, 0.45);
  }
  d.globalCompositeOperation = 'source-over';
  ctx.drawImage(dark, 0, 0);
  // moonlit tint over the light, so night reads blue, not black
  ctx.fillStyle = `rgba(60,96,150,${0.10 * night})`;
  ctx.fillRect(0, 0, view.width, view.height);
}

function drawRain(ctx, state, view) {
  const rain = state.weather.rain;
  if (rain <= 0.02) return;
  ctx.strokeStyle = `rgba(170,200,220,${0.20 * rain})`;
  ctx.lineWidth = 1.3;
  const t = state.time;
  for (let i = 0; i < 140 * rain; i += 1) {
    const x = (i * 137 + t * 500) % view.width;
    const y = (i * 271 + t * 900) % view.height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

function drawVignette(ctx, view) {
  const grad = ctx.createRadialGradient(view.width / 2, view.height / 2, view.height * 0.35, view.width / 2, view.height / 2, view.height * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.width, view.height);
}

function drawDamage(ctx, state, view) {
  if (state.player.bite <= 0) return;
  ctx.fillStyle = `rgba(140,20,20,${0.35 * state.player.bite})`;
  ctx.fillRect(0, 0, view.width, view.height);
}

export function drawWorld(ctx, state, view) {
  const shake = state.shake > 0 ? (Math.sin(state.time * 60) * state.shake) : 0;
  const shakeY = state.shake > 0 ? (Math.cos(state.time * 57) * state.shake * 0.6) : 0;
  const camera = view;
  ctx.save();
  ctx.translate(shake, shakeY);
  drawWater(ctx, state, camera);
  drawGround(ctx, state, camera);
  drawDecor(ctx, state, camera);
  drawObjects(ctx, state, camera);
  drawGatherProgress(ctx, state, camera);
  for (const s of state.structures) {
    if (s.type === 'campfire') drawCampfire(ctx, s, state.time, camera);
    else drawShelter(ctx, s, camera);
  }
  drawWolves(ctx, state, camera);
  drawPlayer(ctx, state, camera);
  drawFireflies(ctx, state, camera);
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillRect(p.x - camera.x, p.y - camera.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawNight(ctx, state, camera);
  drawRain(ctx, state, camera);
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = '600 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y - (1.2 - f.life) * 26);
  }
  ctx.globalAlpha = 1;
  drawVignette(ctx, camera);
  drawDamage(ctx, state, camera);
  ctx.restore();
}

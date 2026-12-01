// The readouts over the world: body bars, the day dial, the pack and the crafting list.
import { ITEMS, RECIPES, PLAYER, WIN_NIGHTS } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(14,18,24,${alpha})`;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226,196,140,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, value, max, color, glow) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const pct = Math.max(0, Math.min(1, value / max));
  if (pct > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, glow);
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, Math.max(h, w * pct), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x, y - s * 0.1, x - s * 0.62, y - s * 0.05, x - s * 0.62, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.62, y + s * 0.75, x, y + s, x, y + s * 1.1);
  ctx.bezierCurveTo(x, y + s, x + s * 0.62, y + s * 0.75, x + s * 0.62, y + s * 0.35);
  ctx.bezierCurveTo(x + s * 0.62, y - s * 0.05, x, y - s * 0.1, x, y + s * 0.35);
  ctx.fill();
}

function drumstick(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x - s * 0.3, y - s * 0.2, s * 0.55, 0, 6.28);
  ctx.fill();
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = s * 0.4;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.1);
  ctx.lineTo(x + s * 0.7, y + s * 0.7);
  ctx.stroke();
}

function flameIcon(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.75, y - s * 0.2, x + s * 0.4, y + s * 0.6);
  ctx.quadraticCurveTo(x, y + s * 0.9, x - s * 0.4, y + s * 0.6);
  ctx.quadraticCurveTo(x - s * 0.7, y - s * 0.15, x, y - s);
  ctx.fill();
}

export function drawBarPanel(ctx, state) {
  const player = state.player;
  const x = 18;
  const y = 18;
  panel(ctx, x, y, 236, 104);
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  const rows = [
    ['HEALTH', player.hp, PLAYER.hp, '#e0533f', '#ff9d78', 'heart'],
    ['HUNGER', player.hunger, PLAYER.hunger, '#d99a3a', '#ffd27a', 'food'],
    ['WARMTH', player.warmth, PLAYER.warmth, '#4f9ad0', '#9fe0ff', 'warm'],
  ];
  rows.forEach(([label, value, max, color, glow, icon], i) => {
    const ry = y + 20 + i * 27;
    ctx.fillStyle = 'rgba(240,232,210,0.72)';
    ctx.fillText(label, x + 34, ry + 8);
    ctx.save();
    ctx.fillStyle = glow;
    if (icon === 'heart') heart(ctx, x + 22, ry - 4, 7);
    else if (icon === 'food') drumstick(ctx, x + 22, ry - 5, 8);
    else flameIcon(ctx, x + 22, ry, 8);
    ctx.restore();
    bar(ctx, x + 90, ry - 3, 126, 9, value, max, color, glow);
  });
}

export function drawDayDial(ctx, state, view) {
  const w = 196;
  const x = view.width - w - 18;
  const y = 18;
  panel(ctx, x, y, w, 92);
  const cx = x + 52;
  const cy = y + 46;
  ctx.fillStyle = 'rgba(10,14,20,0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, 6.28);
  ctx.fill();
  const arcColor = state.phase.night > 0.4 ? '#7fb0e0' : '#ffd27a';
  ctx.strokeStyle = arcColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, state.clock), false);
  ctx.stroke();
  const angle = -Math.PI / 2 + Math.PI * 2 * state.clock;
  ctx.fillStyle = arcColor;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(angle) * 28, cy + Math.sin(angle) * 28, 5, 0, 6.28);
  ctx.fill();
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2e8cf';
  ctx.fillText(`DAY ${Math.min(state.dayCount, WIN_NIGHTS)} / ${WIN_NIGHTS}`, x + 92, y + 30);
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.7)';
  ctx.fillText(state.phase.label, x + 92, y + 50);
  const toNight = (1 - state.clock) * 210;
  ctx.fillText(state.phase.night > 0.05 ? `dawn in ${Math.ceil(toNight)}s` : `dark in ${Math.ceil((0.58 - state.clock) * 210)}s`, x + 92, y + 70);
}

function drawGlyph(ctx, item, x, y, dim) {
  ctx.save();
  ctx.globalAlpha = dim ? 0.25 : 1;
  if (item === 'wood') {
    ctx.fillStyle = '#b07a48';
    roundRect(ctx, x - 11, y - 4, 22, 8, 3);
    ctx.fill();
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x - 8, y, 3.4, 0, 6.28);
    ctx.stroke();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa4ad';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 5);
    ctx.lineTo(x - 5, y - 7);
    ctx.lineTo(x + 6, y - 8);
    ctx.lineTo(x + 11, y + 2);
    ctx.lineTo(x + 2, y + 7);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'fiber') {
    ctx.strokeStyle = '#c9c37a';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 4 - 2, y + 7);
      ctx.quadraticCurveTo(x + i * 6, y - 2, x + i * 9, y - 8);
      ctx.stroke();
    }
  } else if (item === 'berries') {
    ctx.fillStyle = '#cf3d4f';
    for (const [ox, oy] of [[-5, -2], [4, -4], [0, 4]]) {
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, 4, 0, 6.28);
      ctx.fill();
    }
  } else if (item === 'meat') {
    ctx.fillStyle = '#e0788a';
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 6, -0.4, 0, 6.28);
    ctx.fill();
    ctx.strokeStyle = '#f0e2d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 4);
    ctx.lineTo(x + 11, y + 9);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 9);
    ctx.lineTo(x + 4, y - 7);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(x + 5, y - 9, 4.4, 0, 6.28);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,0.6)';
    ctx.beginPath();
    ctx.arc(x + 5, y - 9, 8, 0, 6.28);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPack(ctx, state, view) {
  const items = ['wood', 'stone', 'fiber', 'berries', 'meat', 'torch'];
  const slot = 54;
  const gap = 8;
  const total = items.length * slot + (items.length - 1) * gap;
  const x = (view.width - total) / 2;
  const y = view.height - slot - 18;
  panel(ctx, x - 10, y - 8, total + 20, slot + 16, 0.55);
  items.forEach((item, i) => {
    const sx = x + i * (slot + gap);
    const count = state.player.inventory[item] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(30,36,44,0.85)' : 'rgba(20,24,30,0.6)';
    roundRect(ctx, sx, y, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? 'rgba(226,196,140,0.34)' : 'rgba(255,255,255,0.06)';
    ctx.stroke();
    drawGlyph(ctx, item, sx + slot / 2, y + slot / 2 - 2, count === 0);
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = count > 0 ? '#f2e8cf' : 'rgba(242,232,207,0.25)';
    ctx.fillText(count, sx + slot - 6, y + slot - 6);
    ctx.font = `500 9px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(240,232,210,0.45)';
    ctx.fillText(ITEMS[item].name.toUpperCase(), sx + 5, y + slot + 6);
  });
}

export function drawHints(ctx, state, view) {
  const hints = 'WASD move · E gather · C craft · F feed fire · T torch · Q eat · SPACE strike';
  ctx.font = `500 12px ${FONT}`;
  ctx.textAlign = 'left';
  const w = ctx.measureText(hints).width + 24;
  panel(ctx, 18, view.height - 44, w, 28, 0.5);
  ctx.fillStyle = 'rgba(240,232,210,0.72)';
  ctx.fillText(hints, 30, view.height - 25);
}

export function drawCrafting(ctx, state, view) {
  if (!state.showCraft) return;
  const w = 330;
  const h = 58 + RECIPES.length * 42;
  const x = view.width - w - 18;
  const y = view.height - h - 70;
  panel(ctx, x, y, w, h, 0.86);
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2e8cf';
  ctx.fillText('CRAFTING', x + 16, y + 26);
  ctx.font = `500 11px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.5)';
  ctx.fillText('press 1-5', x + w - 74, y + 26);
  RECIPES.forEach((recipe, i) => {
    const ry = y + 44 + i * 42;
    const known = Object.entries(recipe.cost).every(([item, n]) => (state.player.inventory[item] || 0) >= n);
    const done = recipe.tool && state.player.tools[recipe.id];
    ctx.fillStyle = known && !done ? 'rgba(226,196,140,0.12)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, x + 12, ry, w - 24, 34, 8);
    ctx.fill();
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = done ? 'rgba(240,232,210,0.35)' : known ? '#f6e9c8' : 'rgba(240,232,210,0.55)';
    ctx.fillText(`${i + 1}  ${recipe.label}`, x + 22, ry + 16);
    ctx.font = `500 11px ${FONT}`;
    ctx.fillStyle = 'rgba(240,232,210,0.45)';
    const cost = Object.entries(recipe.cost).map(([item, n]) => `${n} ${item}`).join(' · ');
    ctx.fillText(done ? 'made' : cost, x + 22, ry + 30);
  });
}

export function drawMessages(ctx, state, view) {
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    const alpha = Math.min(1, m.life);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = `rgba(255,226,170,${alpha})`;
    ctx.fillText(m.text, view.width / 2, 48 + i * 24);
    ctx.font = `500 11px ${FONT}`;
    ctx.fillStyle = `rgba(240,232,210,${alpha * 0.5})`;
    ctx.fillText('', view.width / 2, 66 + i * 24);
  });
}

function titleBanner(ctx, view) {
  const g = ctx.createRadialGradient(view.width / 2, view.height / 2, 40, view.width / 2, view.height / 2, view.height * 0.7);
  g.addColorStop(0, 'rgba(8,10,16,0.35)');
  g.addColorStop(1, 'rgba(8,10,16,0.88)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.width, view.height);
}

export function drawTitle(ctx, state, view) {
  titleBanner(ctx, view);
  ctx.textAlign = 'center';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillStyle = '#f6e2b8';
  ctx.fillText('EMBERFALL', view.width / 2, view.height / 2 - 40);
  ctx.font = `500 18px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.75)';
  ctx.fillText('Gather. Craft. Keep the fire alive until the third dawn.', view.width / 2, view.height / 2 + 2);
  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = '#ffcf7a';
  ctx.fillText('Press ENTER to land on the shore', view.width / 2, view.height / 2 + 52);
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.5)';
  ctx.fillText('WASD to move · E to gather · C to craft · SPACE to strike · wolves hunt after dusk', view.width / 2, view.height / 2 + 86);
}

export function drawEnd(ctx, state, view) {
  titleBanner(ctx, view);
  ctx.textAlign = 'center';
  const won = state.outcome === 'win';
  ctx.font = `800 52px ${FONT}`;
  ctx.fillStyle = won ? '#ffe1a3' : '#e08a7a';
  ctx.fillText(won ? 'THE FIRE HELD' : 'THE DARK TOOK YOU', view.width / 2, view.height / 2 - 46);
  ctx.font = `500 16px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.8)';
  ctx.fillText(won ? 'Three nights survived.' : `You lasted ${Math.max(1, state.dayCount)} day(s) on the island.`, view.width / 2, view.height / 2 - 8);
  ctx.font = `500 14px ${FONT}`;
  ctx.fillStyle = 'rgba(240,232,210,0.6)';
  ctx.fillText(`${state.stats.wood} wood · ${state.stats.stone} stone · ${state.stats.kills} wolves · ${state.stats.crafted} crafts`, view.width / 2, view.height / 2 + 24);
  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = '#ffcf7a';
  ctx.fillText('Press ENTER to land again', view.width / 2, view.height / 2 + 64);
}

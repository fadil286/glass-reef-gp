// The HUD: lap counter, position, held item, minimap with every kart on it,
// live standings, countdown, race messages and the finish results board.

import { VIEW_W, VIEW_H } from './render.js';
import { ITEMS } from './items.js';
import { LAPS } from './track.js';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(6,45,62,0.78)';
  ctx.strokeStyle = 'rgba(140,240,230,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'center', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

const PLACE_WORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

function drawItemIcon(ctx, id, cx, cy, r, time) {
  const item = ITEMS[id];
  const bob = Math.sin(time * 4) * 3;
  cy += bob;
  ctx.strokeStyle = item.ring;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
  if (id === 'pearl') {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 2, cx, cy, r * 0.8);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f7a8c4');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, 6.29); ctx.fill();
    text(ctx, '?', cx, cy + 1, r * 0.95, '#c2185b');
  } else if (id === 'bubble') {
    ctx.fillStyle = 'rgba(140,225,255,0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.35, r * 0.2, 0, 6.29); ctx.fill();
  } else if (id === 'ink') {
    ctx.fillStyle = '#2b2d5c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.15, r * 0.72, r * 0.55, 0, 0, 6.29);
    ctx.fill();
    ctx.beginPath(); ctx.arc(cx - r * 0.45, cy - r * 0.35, r * 0.22, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.5, cy - r * 0.2, r * 0.16, 0, 6.29); ctx.fill();
  } else if (id === 'comet') {
    ctx.strokeStyle = '#ff8c42';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.75, cy + i * r * 0.34 + r * 0.3);
      ctx.lineTo(cx - r * 0.1, cy + i * r * 0.2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx + r * 0.3, cy, r * 0.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(cx + r * 0.18, cy - r * 0.14, r * 0.2, 0, 6.29); ctx.fill();
  } else if (id === 'tide') {
    ctx.strokeStyle = '#2ec4b6';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let row = -1; row <= 1; row++) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const px = cx - r * 0.75 + (i / 20) * r * 1.5;
        const py = cy + row * r * 0.42 + Math.sin(i * 0.9 + time * 5) * r * 0.13;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
}

export function drawHud(ctx, world) {
  const { player, racers, order } = world;

  // Title ribbon, always readable on the cover frame.
  panel(ctx, VIEW_W / 2 - 252, 14, 504, 58, 20);
  text(ctx, 'GLASS REEF GP', VIEW_W / 2, 37, 36, '#ffffff');
  text(ctx, 'kart racing on a coral-glass lagoon', VIEW_W / 2, 60, 15, '#a7fff2', 'center', 700);

  // Lap counter + race clock, top left.
  panel(ctx, 18, 14, 218, 92);
  text(ctx, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 127, 44, 38, player.lap >= LAPS ? '#ffd166' : '#ffffff');
  text(ctx, formatTime(world.raceTime), 127, 82, 22, '#a7fff2', 'center', 800);

  // Position, top right — big enough to read shrunk.
  panel(ctx, VIEW_W - 196, 14, 178, 92);
  text(ctx, PLACE_WORD[player.place - 1], VIEW_W - 107, 50, 52, player.place === 1 ? '#ffd166' : '#ffffff');
  text(ctx, `of ${racers.length} karts`, VIEW_W - 107, 88, 17, '#a7fff2', 'center', 700);

  // Held item slot under the lap counter.
  panel(ctx, 18, 118, 218, 108);
  if (player.item) {
    drawItemIcon(ctx, player.item, 72, 172, 34, world.time);
    text(ctx, ITEMS[player.item].label, 108, 152, 19, '#ffffff', 'left');
    text(ctx, 'SPACE / click x2', 108, 178, 15, '#a7fff2', 'left', 700);
    text(ctx, 'to use it', 108, 198, 15, '#a7fff2', 'left', 700);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(72, 172, 32, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'NO ITEM', 108, 158, 19, 'rgba(255,255,255,0.75)', 'left');
    text(ctx, 'grab a pearl ?', 108, 184, 15, '#a7fff2', 'left', 700);
  }

  // Live standings, right side.
  panel(ctx, VIEW_W - 196, 118, 178, 8 * 27 + 14);
  order.forEach((r, i) => {
    const y = 140 + i * 27;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255,209,102,0.28)';
      ctx.beginPath(); ctx.roundRect(VIEW_W - 188, y - 12, 162, 24, 8); ctx.fill();
    }
    text(ctx, `${i + 1}`, VIEW_W - 172, y, 17, '#a7fff2', 'left');
    ctx.fillStyle = r.body;
    ctx.beginPath(); ctx.arc(VIEW_W - 146, y, 7, 0, 6.29); ctx.fill();
    text(ctx, r.name, VIEW_W - 132, y, 17, r.isPlayer ? '#ffd166' : '#ffffff', 'left', 800);
    if (r.finished) text(ctx, 'FIN', VIEW_W - 34, y, 14, '#7bf1a8', 'right');
  });

  // Minimap, bottom right: the whole reef loop with every kart on it.
  const mapX = VIEW_W - 212, mapY = VIEW_H - 196, mapW = 194, mapH = 178;
  panel(ctx, mapX, mapY, mapW, mapH);
  text(ctx, 'REEF CIRCUIT', mapX + mapW / 2, mapY + 18, 14, '#a7fff2');
  const pts = world.outline;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = mapX + 18 + p.x * (mapW - 36);
    const py = mapY + 34 + p.y * (mapH - 52);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#2ec4b6';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  for (const r of racers) {
    const frac = (((r.z % world.track.length) + world.track.length) % world.track.length) / world.track.length;
    const p = pts[Math.floor(frac * pts.length) % pts.length];
    const px = mapX + 18 + p.x * (mapW - 36);
    const py = mapY + 34 + p.y * (mapH - 52);
    ctx.fillStyle = r.body;
    ctx.strokeStyle = r.isPlayer ? '#ffffff' : 'rgba(6,45,62,0.8)';
    ctx.lineWidth = r.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(px, py, r.isPlayer ? 7 : 5, 0, 6.29); ctx.fill(); ctx.stroke();
  }

  // Speed, bottom left.
  const kmh = Math.round((player.speed / world.maxSpeed) * 118);
  panel(ctx, 18, VIEW_H - 104, 196, 86);
  text(ctx, `${kmh}`, 86, VIEW_H - 66, 46, player.boost > 0 ? '#ffd166' : '#ffffff');
  text(ctx, 'km/h', 162, VIEW_H - 58, 18, '#a7fff2', 'left', 800);
  if (player.drift !== 0) {
    text(ctx, player.driftCharge > 0.85 ? 'DRIFT GOLD!' : 'DRIFTING…', 116, VIEW_H - 30, 16,
      player.driftCharge > 0.85 ? '#ffd166' : '#7dd7ff');
  } else if (player.boost > 0) {
    text(ctx, 'BOOST!', 116, VIEW_H - 30, 17, '#ffd166');
  } else if (world.offroad) {
    text(ctx, 'CORAL SAND — SLOW', 116, VIEW_H - 30, 15, '#ffb3a0');
  }

  // Controls footer.
  panel(ctx, VIEW_W / 2 - 330, VIEW_H - 44, 660, 34, 14);
  text(ctx, 'WASD / arrows drive · SHIFT drift (release = boost) · SPACE item · P pause · R restart',
    VIEW_W / 2, VIEW_H - 27, 16, '#dffbff', 'center', 700);

  // Race message banner.
  if (world.message && world.time < world.messageUntil) {
    const w = Math.max(300, world.message.length * 21);
    panel(ctx, VIEW_W / 2 - w / 2, 196, w, 56, 18);
    text(ctx, world.message, VIEW_W / 2, 225, 32, '#ffd166');
  }

  if (world.phase === 'countdown') {
    const n = Math.ceil(world.countdown);
    const label = world.countdown > 0.15 ? String(Math.max(1, n)) : 'GO!';
    ctx.fillStyle = 'rgba(6,45,62,0.35)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 286, 74, 0, 6.29); ctx.fill();
    ctx.strokeStyle = label === 'GO!' ? '#7bf1a8' : '#ffd166';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 286, 74, 0, 6.29); ctx.stroke();
    text(ctx, label, VIEW_W / 2, 288, label === 'GO!' ? 58 : 82, label === 'GO!' ? '#7bf1a8' : '#ffffff');
    text(ctx, '8 karts · 3 laps · first across the arch wins', VIEW_W / 2, 436, 24, '#ffffff');
    text(ctx, 'hold W, grab a pearl, drift the bends', VIEW_W / 2, 468, 19, '#dffbff', 'center', 700);
  }

  if (world.phase === 'paused') {
    ctx.fillStyle = 'rgba(4,32,46,0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', VIEW_W / 2, 300, 72, '#ffffff');
    text(ctx, 'P to resume · R to restart the race', VIEW_W / 2, 364, 24, '#a7fff2', 'center', 700);
  }

  if (world.phase === 'finished') {
    ctx.fillStyle = 'rgba(4,32,46,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 300, 92, 600, 500, 24);
    const won = player.place === 1;
    text(ctx, won ? 'YOU WIN THE REEF CUP!' : `YOU FINISH ${PLACE_WORD[player.place - 1].toUpperCase()}`,
      VIEW_W / 2, 142, 40, won ? '#ffd166' : '#ffffff');
    text(ctx, `your time ${formatTime(player.finished || world.raceTime)} · best lap ${formatTime(world.bestLap || 0)}`,
      VIEW_W / 2, 182, 20, '#a7fff2', 'center', 700);
    order.forEach((r, i) => {
      const y = 232 + i * 40;
      if (r.isPlayer) {
        ctx.fillStyle = 'rgba(255,209,102,0.30)';
        ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 272, y - 18, 544, 37, 10); ctx.fill();
      }
      text(ctx, `${i + 1}`, VIEW_W / 2 - 238, y, 24, i === 0 ? '#ffd166' : '#a7fff2');
      ctx.fillStyle = r.body;
      ctx.beginPath(); ctx.arc(VIEW_W / 2 - 198, y, 12, 0, 6.29); ctx.fill();
      text(ctx, r.name, VIEW_W / 2 - 172, y, 24, '#ffffff', 'left');
      text(ctx, r.finished ? formatTime(r.finished) : 'racing…', VIEW_W / 2 + 238, y, 21, '#dffbff', 'right', 800);
    });
    text(ctx, 'press R or SPACE to race again', VIEW_W / 2, 562, 21, '#ffd166', 'center', 800);
  }
}

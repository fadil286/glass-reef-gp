// Rendering the reef: sunset sky, lagoon, the glass ribbon in pseudo-3D,
// coral scenery, pearl items, boost pads and eight hand-drawn vector karts.
// Everything is canvas paths — no image files, so the dossier is all code.

import { SEG_LEN, ROAD_W } from './track.js';
import { ITEMS } from './items.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CAMERA_H = 1180;
export const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;
const DRAW_DIST = 110;

const PALETTE = {
  roadA: '#3ecfc2', roadB: '#33b8b4',
  glassA: 'rgba(255,255,255,0.20)', glassB: 'rgba(255,255,255,0.05)',
  rumbleA: '#ff5d8f', rumbleB: '#fff6ec',
  lagoonA: '#19a7b8', lagoonB: '#148fa5',
  sandA: '#f2d492', sandB: '#eac67e',
  lane: 'rgba(255,255,255,0.75)',
  fog: 'rgba(255,183,140,',
};

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + (p.screen.scale * p.camera.x * VIEW_W) / 2);
  p.screen.y = Math.round(VIEW_H / 2 - (p.screen.scale * p.camera.y * VIEW_H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * VIEW_W) / 2);
}

export function makeFx() {
  const parts = [];
  return {
    parts,
    burst(racer, color) {
      for (let i = 0; i < 22; i++) {
        parts.push({
          racer, color, life: 0.55 + Math.random() * 0.4, age: 0,
          dx: (Math.random() - 0.5) * 1.6, dy: -Math.random() * 1.4,
          size: 4 + Math.random() * 9,
        });
      }
    },
    spray(racer, color, n = 2) {
      for (let i = 0; i < n; i++) {
        parts.push({
          racer, color, life: 0.4 + Math.random() * 0.3, age: 0,
          dx: (Math.random() - 0.5) * 0.9, dy: -Math.random() * 0.5,
          size: 5 + Math.random() * 10,
        });
      }
    },
    tick(dt) {
      for (const p of parts) { p.age += dt; p.dy += dt * 1.8; }
      for (let i = parts.length - 1; i >= 0; i--) {
        if (parts[i].age > parts[i].life) parts.splice(i, 1);
      }
    },
  };
}

// ---------- sky and lagoon backdrop ----------
function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  g.addColorStop(0, '#2b6ea8');
  g.addColorStop(0.42, '#7ec8d8');
  g.addColorStop(0.72, '#ffc98a');
  g.addColorStop(1, '#ff9e7a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun with a halo, drifting slowly against the steering.
  const sunX = VIEW_W * 0.68 - world.skyOffset * 18;
  const sunY = VIEW_H * 0.40;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255,240,190,0.95)');
  halo.addColorStop(0.25, 'rgba(255,205,130,0.55)');
  halo.addColorStop(1, 'rgba(255,180,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, 6.29); ctx.fill();

  // Cloud bands.
  ctx.fillStyle = 'rgba(255,244,230,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 340 - world.skyOffset * 26 - world.time * 4) % 1600 + 1600) % 1600 - 160;
    const cy = 46 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 17, 0, 0, 6.29);
    ctx.ellipse(cx + 70, cy + 8, 84, 13, 0, 0, 6.29);
    ctx.fill();
  }

  // A giant manta ray glides over the lagoon — the reef's mascot.
  const mx = ((world.time * 26) % 1700) - 220;
  const my = 118 + Math.sin(world.time * 0.7) * 16;
  const flap = Math.sin(world.time * 2.4) * 20;
  ctx.fillStyle = 'rgba(18,58,84,0.82)';
  ctx.beginPath();
  ctx.moveTo(mx - 130, my + flap);
  ctx.quadraticCurveTo(mx - 40, my - 26, mx, my - 8);
  ctx.quadraticCurveTo(mx + 40, my - 26, mx + 130, my + flap);
  ctx.quadraticCurveTo(mx + 40, my + 20, mx, my + 16);
  ctx.quadraticCurveTo(mx - 40, my + 20, mx - 130, my + flap);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,58,84,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mx, my + 14);
  ctx.quadraticCurveTo(mx - 24, my + 58, mx - 58, my + 88);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [dx, dy] of [[-46, 2], [-18, 8], [22, 6], [52, 0], [0, -2]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, 4.5, 0, 6.29); ctx.fill();
  }

  // Distant coral islands on the horizon, parallaxed by the bends.
  ctx.fillStyle = 'rgba(23,92,105,0.85)';
  for (let i = 0; i < 5; i++) {
    const ix = ((i * 430 - world.skyOffset * 44) % 1900 + 1900) % 1900 - 300;
    const base = VIEW_H * 0.545;
    ctx.beginPath();
    ctx.moveTo(ix - 190, base);
    ctx.quadraticCurveTo(ix - 90, base - 74 - (i % 3) * 22, ix, base - 40);
    ctx.quadraticCurveTo(ix + 90, base - 92 - (i % 2) * 26, ix + 190, base);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,150,130,0.9)';
  for (let i = 0; i < 5; i++) {
    const ix = ((i * 430 - world.skyOffset * 44) % 1900 + 1900) % 1900 - 300;
    ctx.beginPath();
    ctx.arc(ix - 40, VIEW_H * 0.545 - 66 - (i % 3) * 18, 15, 0, 6.29);
    ctx.arc(ix + 52, VIEW_H * 0.545 - 52 - (i % 2) * 20, 11, 0, 6.29);
    ctx.fill();
  }
}

// ---------- scenery sprites (drawn, never loaded) ----------
function drawScenery(ctx, kind, x, y, unit, time) {
  const s = unit;
  if (s < 3) return;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'coralPink' || kind === 'coralGold' || kind === 'coralViolet') {
    const main = kind === 'coralPink' ? '#ff6b9d' : kind === 'coralGold' ? '#ffb703' : '#9b6dd6';
    const dark = kind === 'coralPink' ? '#d13d72' : kind === 'coralGold' ? '#dd8a00' : '#7448b8';
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(2, s * 0.10);
    ctx.lineCap = 'round';
    const branches = [[0, -1.0], [-0.42, -0.72], [0.42, -0.78], [-0.2, -0.5], [0.24, -0.44]];
    for (const [bx, by] of branches) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(bx * s * 0.4, by * s * 0.6, bx * s, by * s);
      ctx.stroke();
      ctx.fillStyle = main;
      ctx.beginPath(); ctx.arc(bx * s, by * s, Math.max(2, s * 0.13), 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(bx * s - s * 0.04, by * s - s * 0.04, Math.max(1, s * 0.045), 0, 6.29); ctx.fill();
    }
  } else if (kind === 'shell' || kind === 'shellGiant') {
    ctx.fillStyle = '#ffd9c9';
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, 0);
    ctx.quadraticCurveTo(-s * 0.6, -s * 0.85, 0, -s * 0.95);
    ctx.quadraticCurveTo(s * 0.6, -s * 0.85, s * 0.55, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f0917a';
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.12, 0);
      ctx.quadraticCurveTo(i * s * 0.24, -s * 0.5, i * s * 0.2, -s * 0.88);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff7ee';
    ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.15, 0, 6.29); ctx.fill();
  } else if (kind === 'lantern' || kind === 'channelPost') {
    const glow = kind === 'channelPost' ? '#37f2d4' : '#ffd166';
    ctx.strokeStyle = '#5b3a29';
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.92); ctx.stroke();
    const pulse = 0.75 + Math.sin(time * 4 + x * 0.01) * 0.25;
    const halo = ctx.createRadialGradient(0, -s * 1.02, 2, 0, -s * 1.02, s * 0.5 * pulse);
    halo.addColorStop(0, glow);
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, -s * 1.02, s * 0.5 * pulse, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(0, -s * 1.02, s * 0.16, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = Math.max(1.5, s * 0.04);
    ctx.strokeRect(-s * 0.17, -s * 1.2, s * 0.34, s * 0.36);
  } else if (kind === 'kelp') {
    ctx.strokeStyle = '#1d9e75';
    ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const sway = Math.sin(time * 1.6 + i * 2 + x * 0.02) * s * 0.14;
      ctx.beginPath();
      ctx.moveTo(i * s * 0.22, 0);
      ctx.quadraticCurveTo(i * s * 0.3 + sway, -s * 0.55, i * s * 0.18 + sway * 1.6, -s * 1.05);
      ctx.stroke();
    }
  } else if (kind === 'starfish') {
    ctx.fillStyle = '#ff9f45';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? s * 0.5 : s * 0.22;
      const px = Math.cos(ang) * rad;
      const py = -s * 0.32 + Math.sin(ang) * rad * 0.8;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe3b3';
    ctx.beginPath(); ctx.arc(0, -s * 0.32, s * 0.09, 0, 6.29); ctx.fill();
  } else if (kind === 'archCoral') {
    ctx.strokeStyle = '#e85d8a';
    ctx.lineWidth = Math.max(3, s * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, 0);
    ctx.quadraticCurveTo(-s * 0.55, -s * 1.25, 0, -s * 1.4);
    ctx.quadraticCurveTo(s * 0.55, -s * 1.25, s * 0.5, 0);
    ctx.stroke();
    ctx.fillStyle = '#ffb3cd';
    for (const t of [0.15, 0.38, 0.62, 0.85]) {
      const ax = Math.sin((t - 0.5) * Math.PI) * s * 0.52;
      const ay = -Math.sin(t * Math.PI) * s * 1.38;
      ctx.beginPath(); ctx.arc(ax, ay, s * 0.11, 0, 6.29); ctx.fill();
    }
  } else if (kind === 'shortcutSign') {
    ctx.fillStyle = '#5b3a29';
    ctx.fillRect(-s * 0.05, -s * 0.85, s * 0.1, s * 0.85);
    ctx.fillStyle = '#0b7a8c';
    ctx.strokeStyle = '#37f2d4';
    ctx.lineWidth = Math.max(2, s * 0.05);
    const bw = s * 1.9, bh = s * 0.52;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -s * 1.42, bw, bh, s * 0.1);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(9, s * 0.3)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SHORTCUT', 0, -s * 1.24);
    ctx.font = `900 ${Math.max(9, s * 0.26)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillStyle = '#a7fff2';
    ctx.fillText('<--  CHANNEL', 0, -s * 1.0);
  }
  ctx.restore();
}

// ---------- a kart, seen from behind ----------
export function drawKart(ctx, racer, x, y, w, time) {
  const h = w * 0.72;
  ctx.save();
  ctx.translate(x, y);
  // Shadow on the glass.
  ctx.fillStyle = 'rgba(4,60,70,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.13, 0, 0, 6.29); ctx.fill();
  if (racer.spin > 0) ctx.rotate((1.15 - racer.spin) * 5.46);
  ctx.rotate((racer.steer || 0) * 0.05 + (racer.drift || 0) * 0.16);
  const bounce = Math.sin(time * 22 + racer.id * 3) * h * 0.012 * Math.min(1, racer.speed / 6000);
  ctx.translate(0, bounce);

  // Boost flames first, behind everything.
  if (racer.boost > 0) {
    for (const side of [-1, 1]) {
      const fl = h * (0.55 + Math.sin(time * 40 + side) * 0.16);
      const grad = ctx.createLinearGradient(0, -h * 0.18, 0, -h * 0.18 + fl);
      grad.addColorStop(0, '#fff3c4');
      grad.addColorStop(0.4, '#ffb703');
      grad.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.20 - w * 0.07, -h * 0.20);
      ctx.lineTo(side * w * 0.20 + w * 0.07, -h * 0.20);
      ctx.lineTo(side * w * 0.20, -h * 0.20 + fl);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear wheels.
  ctx.fillStyle = '#1c2430';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side * w * 0.50 - w * 0.13, -h * 0.42, w * 0.26, h * 0.42, w * 0.07);
    ctx.fill();
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath(); ctx.arc(side * w * 0.50, -h * 0.20, w * 0.075, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1c2430';
  }
  // Body shell.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.75, 0, 0);
  bodyGrad.addColorStop(0, racer.accent);
  bodyGrad.addColorStop(0.35, racer.body);
  bodyGrad.addColorStop(1, racer.body);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, -h * 0.06);
  ctx.quadraticCurveTo(-w * 0.50, -h * 0.52, -w * 0.30, -h * 0.62);
  ctx.lineTo(w * 0.30, -h * 0.62);
  ctx.quadraticCurveTo(w * 0.50, -h * 0.52, w * 0.46, -h * 0.06);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,55,0.45)';
  ctx.lineWidth = Math.max(1.5, w * 0.016);
  ctx.stroke();
  // Racing stripe and number plate.
  ctx.fillStyle = racer.accent;
  ctx.fillRect(-w * 0.07, -h * 0.62, w * 0.14, h * 0.56);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, -h * 0.30, w * 0.13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#123a4d';
  ctx.font = `900 ${Math.max(8, w * 0.17)}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(racer.id + 1), 0, -h * 0.29);
  // Exhausts.
  ctx.fillStyle = '#9fb3c4';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * w * 0.20, -h * 0.16, w * 0.055, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#31424f';
    ctx.beginPath(); ctx.arc(side * w * 0.20, -h * 0.16, w * 0.032, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#9fb3c4';
  }
  // Seat, driver torso, arms to the wheel.
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.roundRect(-w * 0.24, -h * 0.98, w * 0.48, h * 0.52, w * 0.10);
  ctx.fill();
  ctx.fillStyle = racer.helmet;
  ctx.beginPath();
  ctx.roundRect(-w * 0.19, -h * 0.92, w * 0.38, h * 0.44, w * 0.12);
  ctx.fill();
  ctx.strokeStyle = racer.helmet;
  ctx.lineWidth = Math.max(2, w * 0.075);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.18, -h * 0.82);
    ctx.quadraticCurveTo(side * w * 0.34, -h * 0.74, side * w * 0.26, -h * 0.60);
    ctx.stroke();
  }
  // Helmet with a reef stripe.
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(0, -h * 1.08, w * 0.21, 0, 6.29); ctx.fill();
  ctx.fillStyle = racer.accent;
  ctx.beginPath();
  ctx.ellipse(0, -h * 1.10, w * 0.075, w * 0.20, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(-w * 0.08, -h * 1.16, w * 0.05, 0, 6.29); ctx.fill();
  // Spoiler wing on two struts.
  ctx.fillStyle = '#22303c';
  ctx.fillRect(-w * 0.30, -h * 0.78, w * 0.06, h * 0.22);
  ctx.fillRect(w * 0.24, -h * 0.78, w * 0.06, h * 0.22);
  ctx.fillStyle = racer.body;
  ctx.beginPath();
  ctx.roundRect(-w * 0.44, -h * 0.90, w * 0.88, h * 0.12, w * 0.05);
  ctx.fill();
  ctx.fillStyle = racer.accent;
  ctx.fillRect(-w * 0.44, -h * 0.90, w * 0.88, h * 0.04);
  // Bubble shield.
  if (racer.shield > 0) {
    ctx.strokeStyle = 'rgba(140,225,255,0.9)';
    ctx.fillStyle = 'rgba(140,225,255,0.16)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.arc(0, -h * 0.62, w * 0.66, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(-w * 0.30, -h * 1.05, w * 0.07, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  // Name pill for rivals close enough to read.
  if (!racer.isPlayer && w > 78) {
    ctx.save();
    ctx.font = `800 ${Math.max(11, w * 0.13)}px "Trebuchet MS", Verdana, sans-serif`;
    const tw = ctx.measureText(racer.name).width + 18;
    ctx.fillStyle = 'rgba(6,45,62,0.72)';
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - h * 1.62, tw, Math.max(18, w * 0.19), 9);
    ctx.fill();
    ctx.fillStyle = racer.body;
    ctx.beginPath(); ctx.arc(x - tw / 2 + 12, y - h * 1.62 + Math.max(18, w * 0.19) / 2, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(racer.name, x + 6, y - h * 1.62 + Math.max(18, w * 0.19) / 2 + 1);
    ctx.restore();
  }
}

// ---------- one road segment ----------
function drawSegment(ctx, seg, world) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const band = seg.color;
  // Lagoon (or shortcut sand) fills the whole width first.
  const inShortcut = seg.index >= world.track.shortcut.from && seg.index <= world.track.shortcut.to;
  ctx.fillStyle = inShortcut ? (band ? PALETTE.sandA : PALETTE.sandB) : (band ? PALETTE.lagoonA : PALETTE.lagoonB);
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  // Lagoon sparkle flecks, deterministic per segment.
  if (!inShortcut && p1.y - p2.y > 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    const seed = seg.index * 7919;
    for (let i = 0; i < 3; i++) {
      const fx = ((seed >> (i * 5)) % 1280 + 1280) % 1280;
      ctx.fillRect(fx, p2.y + ((seed >> i) % Math.max(2, p1.y - p2.y)), 26, 2);
    }
  }
  const r1 = p1.w * 1.16, r2 = p2.w * 1.16;
  polygon(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y, p2.x + r2, p2.y, p2.x - r2, p2.y,
    band ? PALETTE.rumbleA : PALETTE.rumbleB);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    band ? PALETTE.roadA : PALETTE.roadB);
  // Glass sheen down the middle of the ribbon.
  polygon(ctx, p1.x - p1.w * 0.55, p1.y, p1.x + p1.w * 0.1, p1.y,
    p2.x + p2.w * 0.1, p2.y, p2.x - p2.w * 0.55, p2.y,
    band ? PALETTE.glassA : PALETTE.glassB);
  // Lane dashes.
  if (band) {
    for (const lane of [-0.34, 0.34]) {
      const lw1 = Math.max(1, p1.w * 0.022), lw2 = Math.max(1, p2.w * 0.022);
      polygon(ctx,
        p1.x + lane * p1.w - lw1, p1.y, p1.x + lane * p1.w + lw1, p1.y,
        p2.x + lane * p2.w + lw2, p2.y, p2.x + lane * p2.w - lw2, p2.y, PALETTE.lane);
    }
  }
  // Start / finish checkerboard across the ribbon.
  if (seg.index < 2) {
    const cells = 10;
    for (let i = 0; i < cells; i++) {
      const a = -1 + (i / cells) * 2;
      const b = -1 + ((i + 1) / cells) * 2;
      polygon(ctx,
        p1.x + a * p1.w, p1.y, p1.x + b * p1.w, p1.y,
        p2.x + b * p2.w, p2.y, p2.x + a * p2.w, p2.y,
        (i + seg.index) % 2 ? '#16222c' : '#ffffff');
    }
  }
  // Boost pads: glowing chevrons pointing up-track.
  for (const pad of seg.pads) {
    const cx1 = p1.x + pad.offset * p1.w;
    const cx2 = p2.x + pad.offset * p2.w;
    const w1 = p1.w * 0.34, w2 = p2.w * 0.34;
    const pulse = 0.65 + Math.sin(world.time * 6 + seg.index) * 0.35;
    ctx.fillStyle = `rgba(55,242,212,${0.35 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(cx1 - w1, p1.y);
    ctx.lineTo(cx1, p1.y - (p1.y - p2.y) * 1.6);
    ctx.lineTo(cx1 + w1, p1.y);
    ctx.lineTo(cx1 + w1 * 0.55, p1.y);
    ctx.lineTo(cx2, p2.y + (p1.y - p2.y) * 0.4);
    ctx.lineTo(cx1 - w1 * 0.55, p1.y);
    ctx.closePath(); ctx.fill();
    void w2;
  }
  // Ink slicks.
  for (const slick of seg.slicks) {
    const cx = p1.x + slick.offset * p1.w;
    ctx.fillStyle = 'rgba(30,32,84,0.88)';
    ctx.beginPath();
    ctx.ellipse(cx, p1.y, p1.w * 0.30, Math.max(2, (p1.y - p2.y) * 0.9), 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(139,92,246,0.8)';
    ctx.beginPath();
    ctx.ellipse(cx - p1.w * 0.08, p1.y - 1, p1.w * 0.12, Math.max(1, (p1.y - p2.y) * 0.4), 0, 0, 6.29);
    ctx.fill();
  }
  if (seg.fog > 0.01) {
    ctx.fillStyle = `${PALETTE.fog}${(seg.fog * 0.85).toFixed(3)})`;
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  }
}

function drawPearl(ctx, x, y, unit, time, spin) {
  const bob = Math.sin(time * 3 + spin) * unit * 0.08;
  const cy = y - unit * 0.62 + bob;
  const r = Math.max(3, unit * 0.30);
  ctx.save();
  ctx.translate(x, cy);
  ctx.rotate(Math.sin(time * 2 + spin) * 0.25);
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
  halo.addColorStop(0, 'rgba(255,214,230,0.85)');
  halo.addColorStop(1, 'rgba(255,143,181,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, 6.29); ctx.fill();
  // The pearl in its bubble ring, with a question sparkle: an item you read
  // before you reach it.
  ctx.strokeStyle = '#ff8fb5';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, 6.29); ctx.stroke();
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#ffe3ef');
  grad.addColorStop(1, '#f7a8c4');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c2185b';
  ctx.font = `900 ${Math.max(9, r * 1.15)}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, r * 0.06);
  ctx.restore();
}

function drawFinishArch(ctx, seg, time) {
  const p = seg.p1.screen;
  if (p.w < 26) return;
  const topY = p.y - p.w * 1.28;
  for (const side of [-1, 1]) {
    const px = p.x + side * p.w * 1.14;
    // Coral pillar with banding.
    ctx.fillStyle = '#e85d8a';
    ctx.beginPath();
    ctx.roundRect(px - p.w * 0.09, topY, p.w * 0.18, p.y - topY, p.w * 0.05);
    ctx.fill();
    ctx.fillStyle = '#ffb3cd';
    for (let i = 1; i < 5; i++) {
      ctx.fillRect(px - p.w * 0.09, topY + ((p.y - topY) / 5) * i, p.w * 0.18, Math.max(2, p.w * 0.03));
    }
    ctx.fillStyle = '#ff8fb5';
    ctx.beginPath(); ctx.arc(px, topY - p.w * 0.05, p.w * 0.13, 0, 6.29); ctx.fill();
    // Checkered flag on each pillar.
    const fw = p.w * 0.34, fh = p.w * 0.20;
    const wave = Math.sin(time * 6 + side) * p.w * 0.02;
    for (let cx = 0; cx < 4; cx++) {
      for (let cy = 0; cy < 2; cy++) {
        ctx.fillStyle = (cx + cy) % 2 ? '#16222c' : '#ffffff';
        ctx.fillRect(px + side * cx * (fw / 4), topY - fh + cy * (fh / 2) + wave * cx * 0.3, fw / 4, fh / 2);
      }
    }
  }
  // Banner.
  const bw = p.w * 2.46;
  const bh = Math.max(20, p.w * 0.34);
  ctx.fillStyle = '#0b4a63';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = Math.max(2, p.w * 0.025);
  ctx.beginPath();
  ctx.roundRect(p.x - bw / 2, topY - bh * 0.35, bw, bh, bh * 0.28);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${bh * 0.52}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GLASS REEF GP', p.x, topY + bh * 0.17);
}

// ---------- the whole frame ----------
export function renderFrame(ctx, world) {
  const { track, player, racers, position } = world;
  drawSky(ctx, world);
  const segs = track.segments;
  const base = world.segmentAt(position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = world.segmentAt(position + PLAYER_Z);
  const playerPct = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;

  let maxY = VIEW_H;
  let x = 0;
  let dx = -(base.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segs[(base.index + n) % segs.length];
    seg.looped = seg.index < base.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.2);
    seg.clip = maxY;
    const camZ = position - (seg.looped ? track.length : 0);
    project(seg.p1, player.offset * ROAD_W - x, CAMERA_H + playerY, camZ);
    project(seg.p2, player.offset * ROAD_W - x - dx, CAMERA_H + playerY, camZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      continue;
    }
    drawSegment(ctx, seg, world);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Sprites, pearls and rival karts, far to near, clipped by the hills.
  const racersBySeg = new Map();
  for (const r of racers) {
    if (r.isPlayer) continue;
    const idx = Math.floor(((r.z % track.length) + track.length) % track.length / SEG_LEN);
    if (!racersBySeg.has(idx)) racersBySeg.set(idx, []);
    racersBySeg.get(idx).push(r);
  }
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const p = seg.p1.screen;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, seg.clip);
    ctx.clip();
    for (const spr of seg.sprites) {
      const sx = p.x + spr.offset * p.w;
      drawScenery(ctx, spr.kind, sx, p.y, p.w * 0.40 * spr.scale, world.time);
    }
    for (const pearl of seg.pearls) {
      if (!pearl.taken) drawPearl(ctx, p.x + pearl.offset * p.w, p.y, p.w * 0.27, world.time, pearl.spin);
    }
    if (seg.index === 2) drawFinishArch(ctx, seg, world.time);
    const here = racersBySeg.get(seg.index) || [];
    for (const r of here) {
      const frac = ((r.z % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
      const kx = p.x + (seg.p2.screen.x - p.x) * frac + r.offset * (p.w + (seg.p2.screen.w - p.w) * frac);
      const ky = p.y + (seg.p2.screen.y - p.y) * frac;
      const kw = Math.max(6, (p.w + (seg.p2.screen.w - p.w) * frac) * 0.33);
      r._screen = { x: kx, y: ky, w: kw };
      drawKart(ctx, r, kx, ky, kw, world.time);
    }
    ctx.restore();
  }

  // Comets in flight: a glowing shell arcing to its target.
  for (const comet of world.comets) {
    const t = comet.age / comet.dur;
    const from = comet.from._screen || { x: VIEW_W / 2, y: VIEW_H - 170, w: 240 };
    const to = comet.to._screen || { x: VIEW_W / 2, y: VIEW_H * 0.45, w: 90 };
    const cx = from.x + (to.x - from.x) * t;
    const cy = from.y - from.w * 0.6 + (to.y - to.w * 0.7 - (from.y - from.w * 0.6)) * t - Math.sin(t * Math.PI) * 90;
    const r = 20 - t * 8;
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.4);
    halo.addColorStop(0, 'rgba(255,209,102,0.95)');
    halo.addColorStop(1, 'rgba(255,140,66,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, r * 2.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, 6.29); ctx.fill();
  }

  // Particles around their kart's last screen spot.
  for (const part of world.fx.parts) {
    const anchor = part.racer.isPlayer
      ? { x: VIEW_W / 2 + player.offset * 40, y: VIEW_H - 96, w: 290 }
      : part.racer._screen;
    if (!anchor) continue;
    const age = part.age / part.life;
    const px = anchor.x + part.dx * anchor.w * 0.55 * age;
    const py = anchor.y - anchor.w * 0.25 + part.dy * anchor.w * 0.4 * age;
    ctx.globalAlpha = Math.max(0, 1 - age) * 0.85;
    ctx.fillStyle = part.color;
    ctx.beginPath();
    ctx.arc(px, py, part.size * (0.6 + age) * (anchor.w / 240), 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The player's kart, big in the foreground.
  const speedRatio = player.speed / world.maxSpeed;
  const shake = world.offroad && player.speed > 2000 ? Math.sin(world.time * 47) * 3 : 0;
  const kartW = 238 + speedRatio * 20;
  const kartX = VIEW_W / 2 + (player.steer || 0) * 26 + shake;
  const kartY = VIEW_H - 34 + shake * 0.5;
  player._screen = { x: kartX, y: kartY, w: kartW };
  drawKart(ctx, player, kartX, kartY, kartW, world.time);

  // Drift sparks at the rear wheels, blue then gold as the charge builds.
  if (player.drift !== 0 && player.speed > 3000) {
    const gold = player.driftCharge > 0.85;
    ctx.fillStyle = gold ? '#ffd166' : '#7dd7ff';
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? -1 : 1;
      const sx = kartX + side * kartW * 0.5 + (Math.random() - 0.5) * 44 - player.drift * Math.random() * 60;
      const sy = kartY - Math.random() * 26;
      ctx.beginPath(); ctx.arc(sx, sy, 2.5 + Math.random() * 4, 0, 6.29); ctx.fill();
    }
  }
  // Speed streaks while boosting.
  if (player.boost > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const sx = Math.random() * VIEW_W;
      const sy = Math.random() * VIEW_H * 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (sx - VIEW_W / 2) * 0.08, sy + 46 + Math.random() * 60);
      ctx.stroke();
    }
  }
  // Item icon helper is re-exported for the HUD.
  void ITEMS;
}

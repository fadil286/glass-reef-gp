// Glass Reef GP — race director. Owns the world state, steps physics for the
// player and seven rivals, resolves pearls, pads, ink, comets and laps, and
// hands each frame to the renderer and HUD. Shot presets (?shot=cover etc.)
// stage deterministic moments of this same race for the screenshots.

import { buildTrack, findSegment, wrapZ, trackOutline, SEG_LEN, LAPS } from './track.js';
import { makeRacers, rankRacers, driveRival, progressOf } from './karts.js';
import { rollItem, useItem, strike } from './items.js';
import { renderFrame, makeFx, PLAYER_Z, VIEW_W, VIEW_H } from './render.js';
import { drawHud } from './hud.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';

const MAX_SPEED = 8200;
const ACCEL = MAX_SPEED / 4.2;
const BRAKE = MAX_SPEED * 0.9;
const DECEL = MAX_SPEED / 6;
const OFFROAD_LIMIT = MAX_SPEED * 0.34;
const CENTRIFUGAL = 0.31;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const AUTO = params.get('auto') === '1';

let world = null;

function newWorld() {
  const track = buildTrack();
  const racers = makeRacers(track);
  const player = racers[0];
  player.z -= 800; // last on the grid: the whole field ahead in frame
  const w = {
    track,
    racers,
    player,
    order: [...racers],
    outline: trackOutline(track),
    position: wrapZ(track, player.z - PLAYER_Z),
    phase: 'countdown',
    countdown: 3.6,
    lastBeep: 4,
    raceTime: 0,
    time: 0,
    skyOffset: 0,
    message: '',
    messageUntil: 0,
    comets: [],
    fx: makeFx(),
    audio,
    maxSpeed: MAX_SPEED,
    offroad: false,
    bestLap: 0,
    lapStart: 0,
    finishedAt: 0,
    segmentAt(z) { return findSegment(track, wrapZ(track, z)); },
    inShortcut(racer) {
      const idx = Math.floor(wrapZ(track, racer.z) / SEG_LEN);
      return idx >= track.shortcut.from && idx <= track.shortcut.to && racer.offset < -1.02;
    },
    say(msg) {
      if (!msg) return;
      w.message = msg;
      w.messageUntil = w.time + 2.1;
    },
    dropInk(racer) {
      const seg = w.segmentAt(racer.z - SEG_LEN * 2);
      seg.slicks.push({ offset: racer.offset, life: 14 });
    },
    racerAhead(racer) {
      let best = null;
      let bestGap = Infinity;
      for (const r of racers) {
        if (r === racer || r.finished) continue;
        const gap = progressOf(r, track) - progressOf(racer, track);
        if (gap > 0 && gap < bestGap) { bestGap = gap; best = r; }
      }
      return best;
    },
    launchComet(from, to) {
      w.comets.push({ from, to, age: 0, dur: 0.85 });
    },
    tideWave(racer) {
      for (const r of racers) {
        if (r === racer || r.finished) continue;
        const gap = progressOf(r, track) - progressOf(racer, track);
        if (gap > 0 && gap < 26000) {
          r.speed *= 0.55;
          w.fx.burst(r, '#2ec4b6');
        }
      }
    },
  };
  rankRacers(racers, track);
  w.order = rankRacers(racers, track);
  return w;
}

function resetRace() {
  world = newWorld();
  if (SHOT) stageShot(SHOT);
}

function overlaps(x1, w1, x2, w2) {
  return Math.abs(x1 - x2) < (w1 + w2) / 2;
}

function stepPlayer(dt) {
  const p = world.player;
  const seg = world.segmentAt(p.z + PLAYER_Z);
  const speedRatio = p.speed / MAX_SPEED;
  const steerPower = dt * 2.1 * Math.min(1, speedRatio * 1.6 + 0.12);

  let steer = 0;
  if (AUTO) {
    const ahead = world.segmentAt(p.z + 2200);
    const target = -ahead.curve * 0.07;
    steer = Math.max(-1, Math.min(1, (target - p.offset) * 2.4));
    p.offset += steer * steerPower;
    input.up = true;
  } else {
    input.poll();
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    if (input.mouseSteer) steer += input.mouseSteer * 1.4;
    steer = Math.max(-1, Math.min(1, steer));
    p.offset += steer * steerPower * (p.drift !== 0 ? 1.25 : 1);
  }
  p.steer = steer;

  // Centrifugal push on the bends; drifting holds the line and charges boost.
  const wantsDrift = (input.drift || (AUTO && Math.abs(seg.curve) > 3.4)) &&
    steer !== 0 && p.speed > MAX_SPEED * 0.42 && p.spin <= 0;
  if (wantsDrift) {
    if (p.drift === 0) p.drift = Math.sign(steer);
    p.driftCharge += dt;
    p.offset -= seg.curve * CENTRIFUGAL * speedRatio * dt * 0.35;
    if (Math.random() < 0.5) world.fx.spray(p, p.driftCharge > 0.85 ? '#ffd166' : '#bfe9ff', 1);
  } else {
    if (p.drift !== 0 && p.driftCharge > 0.35) {
      p.boost = Math.max(p.boost, p.driftCharge > 0.85 ? 1.5 : 0.8);
      world.say(p.driftCharge > 0.85 ? 'GOLD DRIFT BOOST!' : 'DRIFT BOOST!');
      audio.driftBoost(p.driftCharge > 0.85);
      world.fx.burst(p, '#ffd166');
    }
    p.drift = 0;
    p.driftCharge = 0;
    p.offset -= seg.curve * CENTRIFUGAL * speedRatio * dt;
  }
  p.offset = Math.max(-2.3, Math.min(2.3, p.offset));

  const inChannel = world.inShortcut(p);
  world.offroad = Math.abs(p.offset) > 1.04 && !inChannel;

  let top = MAX_SPEED;
  if (p.boost > 0) top = MAX_SPEED * 1.45;
  if (world.offroad) top = Math.min(top, OFFROAD_LIMIT);
  if (p.spin > 0) top = MAX_SPEED * 0.1;

  if (world.phase === 'race' && p.spin <= 0) {
    if (input.up || AUTO) p.speed += ACCEL * dt * (p.boost > 0 ? 1.5 : 1);
    else p.speed -= DECEL * dt;
    if (input.down) p.speed -= BRAKE * dt;
  } else {
    p.speed -= DECEL * dt;
  }
  if (inChannel && p.speed > MAX_SPEED * 0.5) {
    p.boost = Math.max(p.boost, 0.35);
    if (Math.random() < 0.3) world.fx.spray(p, '#37f2d4', 1);
  }
  p.speed = Math.max(0, Math.min(p.speed, top + (p.speed > top ? -MAX_SPEED * dt * 0.7 : 0)));
  if (p.speed > top) p.speed = Math.max(top, p.speed - MAX_SPEED * 0.85 * dt);

  moveRacer(p, dt);
}

function moveRacer(r, dt) {
  const before = wrapZ(world.track, r.z);
  r.z += r.speed * dt;
  const after = wrapZ(world.track, r.z);
  // Crossing the arch (wrap from the last segments to the first).
  if (world.phase === 'race' && before > world.track.length - SEG_LEN * 30 && after < SEG_LEN * 30) {
    if (!r.started) {
      // First crossing is the start line itself, not a completed lap.
      r.started = true;
      if (r.isPlayer) world.lapStart = world.raceTime;
      return;
    }
    r.lap += 1;
    if (r.isPlayer) {
      const lapTime = world.raceTime - world.lapStart;
      if (world.lapStart > 0 && (world.bestLap === 0 || lapTime < world.bestLap)) world.bestLap = lapTime;
      world.lapStart = world.raceTime;
      if (r.lap === LAPS) { world.say('FINAL LAP!'); audio.lap(false); }
      else if (r.lap < LAPS) { world.say(`LAP ${r.lap} OF ${LAPS}`); audio.lap(false); }
    }
    if (r.lap > LAPS && !r.finished) {
      r.finished = world.raceTime;
      if (r.isPlayer) {
        world.phase = 'finished';
        world.finishedAt = world.time;
        audio.fanfare();
        for (let i = 0; i < 5; i++) world.fx.burst(r, ['#ffd166', '#ff8fb5', '#37f2d4', '#fff3c4', '#8b5cf6'][i]);
      }
    }
  }
}

function stepWorld(dt) {
  const w = world;
  w.time += dt;
  w.fx.tick(dt);
  for (const r of w.racers) {
    r.boost = Math.max(0, r.boost - dt);
    r.spin = Math.max(0, r.spin - dt);
    r.shield = Math.max(0, r.shield - dt);
  }
  // Pearl respawns and ink lifetimes tick on the segments near the action.
  for (const seg of w.track.segments) {
    for (const pearl of seg.pearls) {
      if (pearl.taken) {
        pearl.respawn -= dt;
        if (pearl.respawn <= 0) pearl.taken = false;
      }
    }
    for (let i = seg.slicks.length - 1; i >= 0; i--) {
      seg.slicks[i].life -= dt;
      if (seg.slicks[i].life <= 0) seg.slicks.splice(i, 1);
    }
  }
  // Comets land.
  for (let i = w.comets.length - 1; i >= 0; i--) {
    const comet = w.comets[i];
    comet.age += dt;
    if (comet.age >= comet.dur) {
      strike(comet.to, w, 'comet');
      w.comets.splice(i, 1);
    }
  }

  if (w.phase === 'countdown') {
    w.countdown -= dt;
    const beepAt = Math.ceil(w.countdown);
    if (beepAt !== w.lastBeep && beepAt >= 0 && beepAt <= 3) {
      w.lastBeep = beepAt;
      audio.beep(beepAt === 0);
    }
    if (w.countdown <= -0.55) {
      w.phase = 'race';
      w.lapStart = 0;
      w.say('GO! FIRST ACROSS THE ARCH WINS');
    }
    return;
  }
  if (w.phase !== 'race' && w.phase !== 'finished') return;
  if (w.phase === 'race') w.raceTime += dt;

  stepPlayer(dt);
  for (const r of w.racers) {
    if (r.isPlayer) continue;
    driveRival(r, dt, w);
    moveRacer(r, dt);
    // Rivals fire items on their own clock.
    r.itemTimer -= dt;
    if (r.item && r.itemTimer <= 0 && r.spin <= 0) {
      useItem(r, w);
      r.itemTimer = 3 + Math.random() * 5;
    }
  }

  // Pickups, pads, ink and kart-to-kart bumps for everyone.
  for (const r of w.racers) {
    const seg = w.segmentAt(r.z);
    for (const pearl of seg.pearls) {
      if (!pearl.taken && !r.item && overlaps(r.offset, 0.42, pearl.offset, 0.4)) {
        pearl.taken = true;
        pearl.respawn = 7;
        r.item = rollItem(r.place);
        r.itemTimer = 2.5 + Math.random() * 4;
        if (r.isPlayer) {
          audio.pickup();
          w.say(`GOT: ${r.item === 'pearl' ? 'PEARL BOOST' : r.item === 'bubble' ? 'BUBBLE SHIELD' : r.item === 'ink' ? 'INK SLICK' : r.item === 'comet' ? 'REEF COMET' : 'TIDE WAVE'} — SPACE!`);
          w.fx.burst(r, '#ffd6e6');
        }
      }
    }
    for (const pad of seg.pads) {
      if (overlaps(r.offset, 0.5, pad.offset, 0.62) && r.boost < 0.4) {
        r.boost = 1.1;
        if (r.isPlayer) { audio.pad(); w.say('BOOST PAD!'); }
        w.fx.burst(r, '#37f2d4');
      }
    }
    for (let i = seg.slicks.length - 1; i >= 0; i--) {
      if (overlaps(r.offset, 0.4, seg.slicks[i].offset, 0.55)) {
        if (strike(r, w, 'ink')) seg.slicks.splice(i, 1);
      }
    }
  }
  // Bumps: overlapping karts trade a little speed and elbow room.
  for (let i = 0; i < w.racers.length; i++) {
    for (let j = i + 1; j < w.racers.length; j++) {
      const a = w.racers[i];
      const b = w.racers[j];
      const dz = progressOf(a, w.track) - progressOf(b, w.track);
      if (Math.abs(dz) < 620 && Math.abs(a.offset - b.offset) < 0.42) {
        const push = (a.offset < b.offset ? -1 : 1) * dt * 1.5;
        a.offset += push;
        b.offset -= push;
        const faster = dz > 0 ? b : a;
        faster.speed = Math.min(faster.speed, Math.max(a.speed, b.speed) * 0.96);
        if ((a.isPlayer || b.isPlayer) && Math.random() < 0.2) audio.bump();
      }
    }
  }

  w.order = rankRacers(w.racers, w.track);
  w.position = wrapZ(w.track, w.player.z - PLAYER_Z);
  const playerSeg = w.segmentAt(w.player.z + PLAYER_Z);
  w.skyOffset += playerSeg.curve * (w.player.speed / MAX_SPEED) * dt * 0.55;
}

// Deterministic screenshot staging: real race states, posed for the camera.
function stageShot(name) {
  const w = world;
  const p = w.player;
  if (name === 'cover') {
    w.phase = 'countdown';
    w.countdown = 3.0;
    w.time = 12.4;
    p.item = null;
  } else if (name === 'drift') {
    w.phase = 'race';
    w.raceTime = 24.61;
    w.time = 30.2;
    // Mid-race on the pearl drop, drifting with gold charge, comet in hand.
    const base = 318 * SEG_LEN;
    p.z = base; p.lap = 2; p.offset = -0.28; p.speed = MAX_SPEED * 0.94;
    p.steer = 1; p.drift = 1; p.driftCharge = 1.05; p.boost = 0.9;
    p.item = 'comet';
    w.racers.forEach((r, i) => {
      if (r.isPlayer) return;
      r.lap = 2;
      r.z = base + [4200, 2400, 6100, -3200, 8200, 1300, 10400][i - 1];
      r.offset = [-0.5, 0.45, 0.1, -0.7, 0.62, -0.15, 0.3][i - 1];
      r.speed = MAX_SPEED * 0.9;
      r.steer = 0.6;
      if (i === 2) r.shield = 5;
      if (i === 4) r.boost = 1;
    });
    w.say('GOLD DRIFT — RELEASE FOR BOOST!');
  } else if (name === 'final') {
    w.phase = 'race';
    w.raceTime = 58.37;
    w.time = 44.8;
    // Final lap, shortcut channel on the left, tide wave ready, arch ahead.
    const base = w.track.length - 26 * SEG_LEN;
    p.z = base; p.lap = 3; p.offset = 0.18; p.speed = MAX_SPEED * 0.97;
    p.steer = -0.4; p.boost = 1.2;
    p.item = 'tide';
    w.racers.forEach((r, i) => {
      if (r.isPlayer) return;
      r.lap = 3;
      r.z = base + [3300, 5400, -3800, 1900, 7600, -1500, 9300][i - 1];
      r.offset = [0.5, -0.45, 0.65, -0.2, 0.15, -0.65, 0.4][i - 1];
      r.speed = MAX_SPEED * 0.92;
      if (i === 1) r.shield = 6;
    });
    w.say('FINAL LAP — ARCH IN SIGHT!');
  } else if (name === 'finish') {
    w.phase = 'finished';
    w.raceTime = 72.46;
    w.time = 58.1;
    w.bestLap = 23.14;
    const base = 30 * SEG_LEN;
    p.z = base; p.lap = 4; p.offset = 0; p.speed = MAX_SPEED * 0.4;
    p.finished = 72.46;
    p.boost = 0.8;
    const times = [73.88, 75.02, 76.41, 77.95, 79.20, 80.66, 82.31];
    w.racers.forEach((r, i) => {
      if (r.isPlayer) return;
      r.lap = 4;
      r.z = base - i * 1500;
      r.offset = [-0.55, 0.5, -0.25, 0.7, -0.7, 0.2, 0][i - 1];
      r.speed = MAX_SPEED * 0.35;
      r.finished = times[i - 1];
    });
    for (let i = 0; i < 4; i++) w.fx.burst(p, ['#ffd166', '#ff8fb5', '#37f2d4', '#fff3c4'][i]);
  }
  w.order = rankRacers(w.racers, w.track);
  w.position = wrapZ(w.track, p.z - PLAYER_Z);
  // One frozen step so particles and screens settle for the camera.
  w.fx.tick(0.12);
}

resetRace();

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 0.1);
  const pressed = input.consume();
  if (input.anyKey) audio.unlock();
  if (pressed.restart || (world.phase === 'finished' && pressed.item && world.time - world.finishedAt > 1)) {
    resetRace();
    return;
  }
  if (pressed.pause && !SHOT) {
    if (world.phase === 'race') world.phase = 'paused';
    else if (world.phase === 'paused') world.phase = 'race';
  }
  if (pressed.item && world.phase === 'race' && !SHOT) useItem(world.player, world);

  if (SHOT) {
    // Hold the staged moment; only the clock that animates water advances.
    world.time += dt * 0.35;
  } else if (world.phase !== 'paused') {
    acc += dt;
    const step = 1 / 120;
    let guard = 0;
    while (acc >= step && guard < 24) {
      stepWorld(step);
      acc -= step;
      guard += 1;
    }
    if (guard >= 24) acc = 0;
  }
  audio.engine(world.player.speed / MAX_SPEED, world.player.drift !== 0, world.phase === 'race');
  audio.music(dt, world.phase === 'race' && !SHOT);
  renderFrame(ctx, world);
  drawHud(ctx, world);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing in the console and screenshot tooling.
window.__reef = {
  get world() { return world; },
  restart: resetRace,
  size: [VIEW_W, VIEW_H],
};

// The Glass Reef circuit: a translucent coral-glass ribbon laid over a lagoon.
// Segments carry curve, height, scenery, pearl item boxes and boost pads.

export const SEG_LEN = 200;          // world units per segment
export const ROAD_W = 2100;          // half-width of the glass ribbon
export const RUMBLE = 3;             // segments per colour band
export const LAPS = 3;

const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y);

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    pearls: [],        // item boxes: {offset, taken, respawn}
    pads: [],          // boost pads: {offset}
    slicks: [],        // dropped ink: {offset, life}
    color: Math.floor(n / RUMBLE) % 2,
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = lastY(segs);
  const endY = startY + dy * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segs, curve * (n / enter), startY + (endY - startY) * (n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segs, curve, startY + (endY - startY) * ((enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segs, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
  }
}

// Deterministic scenery scatter so every visit sees the same reef.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SCENERY = ['coralPink', 'coralGold', 'shell', 'lantern', 'kelp', 'starfish', 'coralViolet'];

export function buildTrack() {
  const segs = [];
  // Start straight under the finish arch, then a tour of the reef:
  // lagoon sweeps, a climb over the shell bank, the shortcut channel bend,
  // a tight coral chicane and the home straight.
  addRoad(segs, 25, 25, 25, 0, 0);        // start / finish straight
  addRoad(segs, 30, 30, 30, 2.2, 6);      // sunrise sweep right, climbing
  addRoad(segs, 25, 25, 25, -3.4, -4);    // manta bay left
  addRoad(segs, 20, 20, 20, 0, 14);       // shell bank climb
  addRoad(segs, 28, 28, 28, 4.6, -10);    // pearl drop: fast right downhill
  addRoad(segs, 22, 22, 22, -2.0, 0);     // shortcut channel bend (inside left)
  addRoad(segs, 18, 18, 18, 5.2, 4);      // coral chicane right
  addRoad(segs, 18, 18, 18, -5.2, -4);    // coral chicane left
  addRoad(segs, 30, 30, 30, 1.6, 8);      // lantern rise
  addRoad(segs, 26, 26, 26, -1.8, -14);   // tide fall home
  addRoad(segs, 20, 20, 20, 0, 0);        // run to the arch

  const rand = seeded(20261222);
  const total = segs.length;
  for (let n = 0; n < total; n++) {
    const seg = segs[n];
    // Reef scenery hugs both edges; lanterns mark the racing line at bends.
    if (n % 2 === 0) {
      seg.sprites.push({ kind: SCENERY[Math.floor(rand() * SCENERY.length)], offset: -1.95 - rand() * 1.7, scale: 0.8 + rand() * 0.9 });
    }
    if (n % 2 === 1) {
      seg.sprites.push({ kind: SCENERY[Math.floor(rand() * SCENERY.length)], offset: 1.95 + rand() * 1.7, scale: 0.8 + rand() * 0.9 });
    }
    if (Math.abs(seg.curve) > 3.5 && n % 6 === 0) {
      seg.sprites.push({ kind: 'lantern', offset: seg.curve > 0 ? -1.28 : 1.28, scale: 1.15 });
    }
    if (n % 37 === 12) seg.sprites.push({ kind: 'archCoral', offset: -2.4, scale: 1.5 });
    if (n % 53 === 30) seg.sprites.push({ kind: 'shellGiant', offset: 2.6, scale: 1.6 });
  }

  // Pearl item boxes in rows across the ribbon, first row just past the arch
  // so the cover shot shows them waiting on the grid straight.
  const pearlRows = [total - 14, 60, 150, 240, 330, 420, 505, 590, 680];
  for (const at of pearlRows) {
    for (const offset of [-0.62, 0, 0.62]) {
      segs[at % total].pearls.push({ offset, taken: false, respawn: 0, spin: rand() * 6.28 });
    }
  }
  // Boost pads on the exits of the big bends, plus the shortcut channel.
  const padRows = [118, 218, 318, 452, 560];
  for (const at of padRows) {
    segs[at % total].pads.push({ offset: at % 2 ? -0.35 : 0.35 });
  }
  // The shortcut: a glowing channel inside the left bend (segments 384-450).
  // Riding it (offset < -1.05 there) skips the slow coral sand and boosts.
  const shortcut = { from: 396, to: 442, side: -1 };
  for (let n = shortcut.from; n <= shortcut.to; n += 8) {
    segs[n % total].sprites.push({ kind: 'channelPost', offset: -1.18, scale: 1.0 });
  }
  segs[shortcut.from].sprites.push({ kind: 'shortcutSign', offset: -1.7, scale: 1.25 });

  return { segments: segs, length: total * SEG_LEN, shortcut };
}

export function findSegment(track, z) {
  const segs = track.segments;
  return segs[Math.floor(z / SEG_LEN) % segs.length];
}

export function wrapZ(track, z) {
  const len = track.length;
  return ((z % len) + len) % len;
}

// Minimap outline: a hand-shaped reef loop (sweeps, chicane, home straight)
// sampled evenly, so a kart's progress fraction lands on the right bend.
export function trackOutline(track) {
  const control = [
    [0.50, 0.94], [0.78, 0.90], [0.94, 0.72], [0.88, 0.48], [0.66, 0.40],
    [0.72, 0.18], [0.50, 0.06], [0.26, 0.12], [0.30, 0.34], [0.12, 0.46],
    [0.10, 0.70], [0.26, 0.88],
  ];
  const pts = [];
  const samples = 160;
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * control.length;
    const i0 = Math.floor(t) % control.length;
    const i1 = (i0 + 1) % control.length;
    const i2 = (i0 + 2) % control.length;
    const im = (i0 + control.length - 1) % control.length;
    const f = t - Math.floor(t);
    const catmull = (p0, p1, p2, p3) =>
      0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
        (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
    pts.push({
      x: catmull(control[im][0], control[i0][0], control[i1][0], control[i2][0]),
      y: catmull(control[im][1], control[i0][1], control[i1][1], control[i2][1]),
      index: Math.floor((i / samples) * track.segments.length),
    });
  }
  return pts;
}

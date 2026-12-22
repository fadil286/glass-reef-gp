// The eight racers of the Glass Reef GP: you plus seven rivals with names,
// colours and temperaments. Rivals follow the ribbon, hunt pearls, drift the
// big bends and use their items — a spin costs exactly one full turn.

export const RACERS = [
  { name: 'YOU',      body: '#ffcf3f', helmet: '#e63b2e', accent: '#fff3c4', skill: 1.0 },
  { name: 'MIRA',     body: '#ff5d8f', helmet: '#7a1e4f', accent: '#ffd6e6', skill: 0.985 },
  { name: 'BRINE',    body: '#2ec4b6', helmet: '#0b5563', accent: '#d8fff8', skill: 0.975 },
  { name: 'SOLO',     body: '#ff8c42', helmet: '#8a3b12', accent: '#ffe8d1', skill: 0.99 },
  { name: 'VIOLET',   body: '#8b5cf6', helmet: '#3b1d7a', accent: '#e9e2ff', skill: 0.965 },
  { name: 'KESTREL',  body: '#3fa7ff', helmet: '#123a6b', accent: '#dceeff', skill: 0.98 },
  { name: 'POPPY',    body: '#7bd747', helmet: '#2c5e14', accent: '#eefbd8', skill: 0.955 },
  { name: 'ONYX',     body: '#39424e', helmet: '#ffb703', accent: '#cfd8e3', skill: 0.995 },
];

export function makeRacers(track) {
  // Grid: two columns behind the arch, player last so the whole field is in
  // frame at the countdown. z is absolute progress (laps included).
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -0.42 : 0.42;
    const gridZ = track.length - (4 - row) * 1500 - 900;
    return {
      ...r,
      id: i,
      isPlayer: i === 0,
      offset: col,
      z: gridZ - (i === 0 ? 0 : 0),
      lap: 1,
      speed: 0,
      steer: 0,
      drift: 0,          // -1 / 0 / 1 while sliding
      driftCharge: 0,    // seconds of held drift, buys the release boost
      boost: 0,          // seconds of boost left
      spin: 0,           // seconds of spin-out left (one full turn)
      shield: 0,         // seconds of bubble shield left
      item: null,        // held item id
      itemTimer: 2 + i,  // rivals decide when to fire
      wobble: i * 1.7,   // personal racing-line phase
      finished: 0,       // finish time, 0 while racing
      started: false,    // crossed the arch to begin lap 1
      place: i + 1,
      bump: 0,
    };
  });
}

export function progressOf(racer, track) {
  return (racer.lap - 1) * track.length + racer.z;
}

// Rank by total progress; finished racers keep their finish order on top.
export function rankRacers(racers, track) {
  const order = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finished - b.finished;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return progressOf(b, track) - progressOf(a, track);
  });
  order.forEach((r, i) => { r.place = i + 1; });
  return order;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// One rival brain tick: aim for a point ahead on the ribbon, swing wide for
// pearls, lift for the chicane, and rubber-band gently so comebacks happen.
export function driveRival(racer, dt, world) {
  const { track, player, time } = world;
  const seg = world.segmentAt(racer.z + 1400);
  const curve = seg ? seg.curve : 0;

  let target = Math.sin(time * 0.35 + racer.wobble) * 0.45 - curve * 0.09;
  // Hunt the nearest pearl row ahead if empty-handed.
  if (!racer.item) {
    for (let ahead = 0; ahead < 26; ahead++) {
      const s = world.segmentAt(racer.z + ahead * 200);
      const pearl = s.pearls.find((p) => !p.taken);
      if (pearl) { target = pearl.offset; break; }
    }
  }
  // The shortcut tempts the two boldest rivals once per lap.
  const idx = Math.floor(racer.z / 200) % track.segments.length;
  if ((racer.name === 'ONYX' || racer.name === 'SOLO') &&
      idx > track.shortcut.from - 30 && idx < track.shortcut.to) {
    target = -1.45;
  }
  target = clamp(target, -1.55, 1.55);

  const steerRate = 1.9 * dt;
  racer.offset += clamp(target - racer.offset, -steerRate, steerRate);
  racer.steer = clamp((target - racer.offset) * 2.2, -1, 1);
  racer.drift = Math.abs(curve) > 3.6 && racer.speed > world.maxSpeed * 0.55
    ? Math.sign(curve) : 0;

  const gap = progressOf(player, track) - progressOf(racer, track);
  const rubber = clamp(gap / 90000, -0.035, 0.05); // behind = a little faster
  const bendLift = 1 - Math.min(0.34, Math.abs(curve) * 0.045);
  let top = world.maxSpeed * racer.skill * bendLift * (1 + rubber);
  if (racer.boost > 0) top = world.maxSpeed * 1.42;
  if (Math.abs(racer.offset) > 1.05 && !world.inShortcut(racer)) top *= 0.45;
  if (racer.spin > 0) top = world.maxSpeed * 0.12;

  const accel = racer.speed < top ? world.maxSpeed * 0.34 : world.maxSpeed * 0.8;
  racer.speed += clamp(top - racer.speed, -accel * dt, accel * dt);
}

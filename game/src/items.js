// Pearl items: what you pick up, what it does, and the comeback table that
// deals stronger help to racers further back. Every item reads at a glance:
// a pearl, a bubble, an ink blot, a comet and a tide wave.

export const ITEMS = {
  pearl:  { label: 'PEARL BOOST',  color: '#fff1f6', ring: '#ff8fb5', hint: 'SPACE: burst of speed' },
  bubble: { label: 'BUBBLE SHIELD', color: '#b8f1ff', ring: '#3fa7ff', hint: 'SPACE: shield that eats one hit' },
  ink:    { label: 'INK SLICK',    color: '#2b2d5c', ring: '#8b5cf6', hint: 'SPACE: drop ink behind you' },
  comet:  { label: 'REEF COMET',   color: '#ffd166', ring: '#ff8c42', hint: 'SPACE: comet spins the kart ahead' },
  tide:   { label: 'TIDE WAVE',    color: '#2ec4b6', ring: '#0b7a8c', hint: 'SPACE: wave boosts you, slows the pack ahead' },
};

// Weighted by place: the leader mostly gets defence, last place gets rockets.
export function rollItem(place, rand = Math.random) {
  const table = place <= 2
    ? [['ink', 4], ['bubble', 4], ['pearl', 2]]
    : place <= 5
      ? [['pearl', 4], ['comet', 3], ['bubble', 2], ['ink', 2]]
      : [['comet', 4], ['tide', 3], ['pearl', 3], ['bubble', 1]];
  let total = 0;
  for (const [, w] of table) total += w;
  let pick = rand() * total;
  for (const [id, w] of table) {
    pick -= w;
    if (pick <= 0) return id;
  }
  return 'pearl';
}

// Fire the held item. Effects land through callbacks the race owns, so this
// file stays a pure rules table: boost, shield, drop, strike, wave.
export function useItem(racer, world) {
  const id = racer.item;
  if (!id || racer.spin > 0) return null;
  racer.item = null;
  if (id === 'pearl') {
    racer.boost = Math.max(racer.boost, 1.6);
    world.fx.burst(racer, '#ffd6e6');
    world.say(racer.isPlayer ? 'PEARL BOOST!' : '', racer);
  } else if (id === 'bubble') {
    racer.shield = 9;
    world.fx.burst(racer, '#b8f1ff');
    world.say(racer.isPlayer ? 'BUBBLE SHIELD UP' : '', racer);
  } else if (id === 'ink') {
    world.dropInk(racer);
    world.say(racer.isPlayer ? 'INK SLICK DROPPED' : '', racer);
  } else if (id === 'comet') {
    const target = world.racerAhead(racer);
    if (target) {
      world.launchComet(racer, target);
      world.say(racer.isPlayer ? `COMET AWAY — ${target.name}!` : '', racer);
    } else {
      racer.boost = Math.max(racer.boost, 1.2);
    }
  } else if (id === 'tide') {
    racer.boost = Math.max(racer.boost, 2.4);
    world.tideWave(racer);
    world.say(racer.isPlayer ? 'TIDE WAVE!' : '', racer);
  }
  world.audio.item(id);
  return id;
}

// A hit spins the kart exactly once — unless the bubble eats it.
export function strike(racer, world, cause) {
  if (racer.spin > 0 || racer.finished) return false;
  if (racer.shield > 0) {
    racer.shield = 0;
    world.fx.burst(racer, '#b8f1ff');
    world.say(racer.isPlayer ? 'SHIELD ATE THE HIT!' : '', racer);
    world.audio.shieldPop();
    return false;
  }
  racer.spin = 1.15;
  racer.boost = 0;
  racer.drift = 0;
  racer.driftCharge = 0;
  world.fx.burst(racer, cause === 'ink' ? '#3b3f8f' : '#ffd166');
  world.say(racer.isPlayer ? (cause === 'ink' ? 'INK! YOU SPIN!' : 'COMET HIT — YOU SPIN!') : '', racer);
  world.audio.spin();
  return true;
}

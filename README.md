# Glass Reef GP

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/fadil286/glass-reef-gp/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/fadil286/glass-reef-gp/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

Kart racing on a translucent coral-glass ribbon laid over a sunset lagoon.
Eight karts, three laps, one finish arch — and a giant manta ray gliding
overhead while you race.

![Glass Reef GP cover](screenshots/1-cover.jpg)

## The race

- **Grid start** under the coral finish arch, last place, the whole field
  ahead of you. First across the arch after three laps wins the Reef Cup.
- **Pearl items** float in rows across the ribbon. Grab one and fire it with
  SPACE: Pearl Boost, Bubble Shield, Ink Slick, Reef Comet (spins the kart
  ahead exactly once) and the Tide Wave. Racers further back are dealt
  stronger help, so comebacks are real.
- **Drift** with SHIFT through the bends: blue sparks, then gold. Release
  for a boost that reads across the whole lagoon.
- **Boost pads** glow on bend exits, and a signed **shortcut channel** cuts
  the inside of the lantern bend — ride the glowing posts or eat coral sand.
- Seven named rivals hunt pearls, drift the chicane, drop ink and fire
  comets of their own. The HUD keeps the lap counter, your place, live
  standings and a reef-circuit minimap with every kart on it.

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | accelerate |
| S / ↓ | brake |
| A D / ← → (or hold mouse) | steer |
| SHIFT / Z | drift — release for boost |
| SPACE / X / double-click | use held item |
| P / Esc | pause |
| R | restart |

## Run it

Static files, no build step, no network: open `game/index.html` in desktop
Chrome, or serve it:

```sh
node serve.ts        # http://localhost:8080
```

Screenshot moments are staged race states: `?shot=cover`, `?shot=drift`,
`?shot=final`, `?shot=finish`. `?auto=1` lets the kart drive itself.

## Layout

- `game/src/track.js` — the reef circuit, scenery, pearls, pads, shortcut
- `game/src/karts.js` — the eight racers and the rival brains
- `game/src/items.js` — pearl items and the comeback table
- `game/src/render.js` — sunset, lagoon, pseudo-3D ribbon, vector karts
- `game/src/hud.js` — lap counter, standings, minimap, results board
- `game/src/audio.js` — synthesised engine, chimes and lagoon marimba
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/main.js` — race director: physics, laps, hits, finishes
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`

All art and sound are generated in code; there are no image or audio files.
MIT licensed.

# VOIDLIGHT EXPEDITION

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/inikangai14-sys/voidlight-expedition/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/inikangai14-sys/voidlight-expedition/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game: pilot the survey ship **Kestrel** through the
Veil Reach, a sector of six uncharted worlds. Survey each world, mine its
signature resource, dodge drifting asteroids, outrun solar flares, and bring
the full discovery log home to Lantern Station.

## The worlds

| World | Kind | Resource |
|---|---|---|
| CINDER | Volcanic world | Ferrite |
| GLACE | Ice world | Water ice |
| VERDANCE | Jungle world | Biomass |
| HOLLOW | Hollow asteroid | Titanium |
| ZEPHYR | Gas giant moon | Helium-3 |
| UMBRA | Rogue planet | Xenocrystal |

## How to play

- **WASD / arrow keys** — fly (W thrust, S brake, A/D steer)
- **Click the map** — set an autopilot waypoint
- **Hold E** near a world — survey it and bank its resource
- **Hold SPACE** in orbit of a charted world — mine more of its resource
- **Dock at Lantern Station** — refuel and repair your hull
- **P** pause, **M** mute, **R** restart

Win by charting all six worlds and docking home at Lantern Station.
Lose your hull to asteroids or a solar flare — or run out of fuel adrift —
and the expedition ends.

## Run it

The game is plain static files under `game/` and runs offline in a desktop
browser with no network request:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kang-ai&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

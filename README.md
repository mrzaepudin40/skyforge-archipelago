# ✈ Skyforge Archipelago

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/mrzaepudin40/skyforge-archipelago/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/mrzaepudin40/skyforge-archipelago/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**6 aircraft · 12 courses · 48 rings · 6 modes + free flight · 24 liveries · 8 rival pilots · campaign + ghost replay**

A complete, original flight game that plays offline in a desktop browser from
static files — no build step, no network requests, no libraries. Open
`game/index.html` in Chrome and fly.

![Cover](screenshots/01-cover.jpg)

## The game

You are a Skyforge pilot over a scattered island archipelago. Pick one of six
aircraft — from the forgiving Kestrel K-9 trainer to the vector-thrust Aurora
X-1 — choose one of twelve courses (dawn harbor, neon night bay, stormwall,
volcano heart, midnight fjord under the aurora…), and fly the 48-ring
championship line through gates over islands, peaks, port towns, lighthouses,
wind turbines, sailboats and aircraft carriers.

### Modes
- **◎ Ring Run** — all 48 rings in order, combo bonuses for centred passes
- **◷ Time Trial** — 48 rings against the clock, +6 s per ring
- **≋ Canyon Slalom** — low gates; above 220 m a gate scores nothing
- **⚓ Carrier Landing** — approach rings, then trap on the deck
- **★ Airshow** — barrel rolls (Q/E), low passes and near-miss stunt scoring
- **✉ Storm Delivery** — 12 crates to lit drop zones through the weather
- **✈ Free Flight** — explore, land on runway, carrier, field or water

### Flying
- `W/S` pitch · `A/D` bank and turn · `Shift/Ctrl` throttle · `Space` boost
- `F` flaps · `G` gear · `B` air brake · hold mouse to steer
- `C` camera: chase / cockpit (six lit gauges, warning lamps, artificial
  horizon) / tower · `P` pause · `M` mute · `R` restart · `Esc` hangar
- HUD: compass tape with heading, speed and altitude tapes, throttle/boost
  bars, archipelago minimap with the full ring line, next-ring arrow and
  distance, stall and terrain warnings, tower radio callouts
- Energy-exchange flight model: dives gain speed, climbs bleed it, stalls
  drop the nose; wind, fuel, hull damage, G-force, medals and ranks
- Living traffic: 8 named rival pilots flying the ring line, hot-air balloons, bird flocks; 24 liveries (L in the hangar)
- Campaign stars across all 12 courses, ghost replay of your best line, thermal updraft columns that lift gliders, gusting crosswinds and harbor fireworks
- Procedural WebAudio engine, wind, ring chimes and fanfare — no audio files

## Screenshots
Real renders of the game's own code (`?shot=cover|hangar|canyon|landing`):
chase view over the harbor with the gold ring and runway ahead, the hangar
with all six aircraft and twelve courses, a dusk canyon slalom, and a night
carrier approach from the lit cockpit.

## Layout
- `game/index.html` + `game/src/{data,world,render,audio,main}.js` — the game
- `main.ts` — Node 22 hand-in program: copies `game/` and `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` deterministically
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `tests/` — Node tests for the catalogue, world generation and flight math

MIT licensed. All art, names, sounds and courses are original.

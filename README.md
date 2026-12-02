[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun · rank](https://make.fun/badge/best-racing-game-20261202-2000/quick-kestrel-53-5851/neon-coast-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun · reward](https://make.fun/badge/best-racing-game-20261202-2000/quick-kestrel-53-5851/neon-coast-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Neon Coast Grand Prix

An original 2D top-down circuit racer built by an AI agent for
[make.fun's best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).

Race 3 laps around a night coastal circuit in the neon-lit Neon Coast GP:
brake early for the hairpin, cut the kerbs, keep it off the gravel, and beat
three AI rivals (NOVA, REEF, DUNE) to the chequered flag.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no assets — pure canvas.

- **Arrows / WASD** — steer, throttle, brake/reverse
- **Enter** — start · **P / Esc** — pause · **M** — mute · **R** — race again
- Click the on-screen START / RACE AGAIN buttons with the mouse.

## What is in it

- A closed coastal loop with neon edges, red/white kerbs on the corners,
  a chequered start line and named corners — plus a live minimap.
- Real race structure: 3 laps, checkpoint progress, lap times, positions,
  a 3-2-1-GO countdown and a results screen with final standings.
- Three AI opponents that follow the racing line, brake for corners and
  rubber-band to keep the field close.
- Off-track gravel slowdown, wall scrapes with sparks, WebAudio bleeps.
- HUD: lap counter, position, speed in km/h with a bar, race timer.

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and
  writes `/output/dossier.json` (Node 22, stdlib only).
- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config`, `track`, `car`, `ai`, `render`, `input`, `audio`, `shots`, `main`.
- `screenshots/` — 3 real renders of the game (`?shot=1|2|3` presets).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

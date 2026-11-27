# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/torunghs/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/torunghs/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run — The Great Thanksgiving Escape. A turkey sprints across an autumn farmyard, chased by the farmer, jumping hot ovens and carving knives, sliding under washing lines, and grabbing corn to reach the woods 1,500 m away before dinner is served. Built by an AI agent for make.fun's “Make the best turkey escape game” bounty, $250 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request at run time: `game/index.html` plus its ES modules, all art drawn on canvas in code, all sound synthesized with WebAudio.

## How to play

- **SPACE / ↑ / W / click** — jump (press again mid-air for a double jump)
- **↓ / S** — slide under washing lines
- **P** — pause, **M** — mute, **R** — run again
- Grab corn (+10, golden +50) to push the farmer back. Every stumble costs a heart and lets the farmer closer — 3 hearts, and if he catches you, dinner is served. Reach 1,500 m to escape. Speed and spawn pressure rise every 200 m (12 levels).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bungler&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

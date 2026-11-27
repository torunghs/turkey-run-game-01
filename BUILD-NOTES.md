# BUILD NOTES — TURKEY RUN (turkey-run-game-01)

## Concept

An original side-scrolling runner built from scratch in one session on
27 Nov 2026: a turkey escapes Thanksgiving dinner by sprinting 1,500 m
across an autumn farmyard to the woods, chased the whole way by the
farmer with his pitchfork. The idea is the chase itself — the farmer is
always on screen, closing in on every stumble and creeping closer over
time, so the run has a visible deadline as well as a distance goal. All
art is canvas shapes drawn in code (`game/src/render.js`); all sound is
synthesized with WebAudio (`game/src/audio.js`). No images, no audio
files, no libraries, no network request at run time.

## How it plays

1. Title screen: the turkey idles on the grass, the farmer lurks at the
   left edge. SPACE or the START button begins the run.
2. The run: the turkey auto-runs; SPACE jumps (twice for a double jump),
   ↓ slides. Speed starts at 380 px/s and rises a level every 200 m.
3. Obstacles: hot ovens (jump), carving knives stabbed in the dirt
   (jump), hay bales (jump), fences (jump), washing lines with pots and
   a shirt at head height (SLIDE — jumping into them hurts).
4. Corn arcs (+10, golden +50) push the farmer back; each level gained
   pushes him back too. A stumble costs a heart, closes the gap by 70 px
   and smashes the obstacle apart.
5. HUD: score, best, distance progress bar to the woods, 3 hearts,
   level, speed, and a FARMER proximity meter. Pause (P), mute (M).
6. End: reach 1,500 m and the turkey escapes to the woods; lose all 3
   hearts or let the farmer close the gap and it is CAUGHT. R or the
   button runs again. Best score persists in localStorage.

## What was tested (headless Chrome, 27 Nov 2026)

- **Syntax:** `node --check` passes on all 8 game sources, main.ts,
  serve.ts, shot.mjs and playtest.mjs.
- **Headless simulation (`sim.mjs`, since removed):** the autopilot in
  `game/src/shots.js` survived 20–100 s across 12 seeds (best: 872 m).
  Bugs found and fixed by it: a `CORN.cornPushback` typo that made the
  farmer gap NaN; the pilot skipping obstacles whose right edge had
  passed its front (it then stopped sliding under washing lines); a
  too-eager double jump that carried the turkey onto the next obstacle;
  and a knockback-on-hit that shoved obstacles into the next spawn.
- **Full playtest (`playtest.mjs`, real CDP keyboard input):** title →
  Space starts the run, autopilot plays 30 s — score 355, 230 m,
  level 2, zero console errors. PLAYTEST PASS.
- **Screenshots:** 4 staged scenes via `?shot=cover|play|chase|end`
  (`game/src/shots.js`, each a real world state played forward with the
  autopilot), captured at 1280x720 JPEG in headless Chrome and visually
  inspected; layout bugs found in the first pass (farmer invisible at
  large gaps, turkey clipped by the HUD at double-jump apex, hearts
  rendering hollow, a broken turkey emoji) were fixed and the shots
  retaken.
- **Entry program:** `MAKEFUN_OUTPUT_DIR=out node main.ts` writes
  `game/`, `screenshots/` and `dossier.json` (409 KB); run twice, the
  outputs are byte-identical.
- **Limits:** 4 screenshots, 58–72 KB each (cap 256 KiB), 1280x720
  (long side ≤ 1280, short side ≥ 480); `game/` is 10 files, ~62 KB
  (caps 993 files / 48 MiB); no file under `game/` references anything
  outside `game/` and no network call exists in the game.

## Deliverables

- `main.ts` (Node 22, stdlib only) — copies `game/` + `screenshots/` and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged,
  sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`)
- `game/` — `index.html` + 8 ES modules under `game/src/`
- `screenshots/` — `1-cover.jpg` (title screen, turkey + farmer),
  `2-play.jpg` (mid-run: washing line, oven, corn, farmer at the edge),
  `3-chase.jpg` (farmer right behind the turkey, 268 m, level 2),
  `4-end.jpg` (YOU ESCAPED! end screen, 1,500 m, level 8)
- `LICENSE` (MIT, from the kit starter)

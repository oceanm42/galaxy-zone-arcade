# Sal's Galaxy Zone: Four Locations

```
   ____________________________________________________
  |     SAL'S  GALAXY  ZONE  ·  EST. 1978, PORTLAND    |
  |````````````````````````````````````````````````````|
  |   [No.1]       [No.2]       [No.3]       [No.4]    |
  |  AUG 2025     MAR 2026     JUL 2026     DEC 2026   |
  |  ________     ________     ________     ________   |
  | |  OPEN  |   |  OPEN  |   |  OPEN  |   |  OPEN  |  |
  | |________|   |________|   |________|   |________|  |
  |____________________________________________________|
```

One landing page, four complete arcades: every era of the Galaxy Zone,
still running.

**🕹️ Play it live: [galaxyzonearcade.com](https://galaxyzonearcade.com/)**

| Location | Era | Built with | Where |
|---|---|---|---|
| No. 1 — The Original | Aug 2025 | Claude (model lost to the register tape) | `arcades/2025-08/` |
| No. 2 — The Second Location | Mar 2026 | Claude Opus 4.6 | `arcades/2026-03/` |
| No. 3 — The Remodel | Jul 2026 | Claude Fable | `arcades/2026-07/` |
| No. 4: Next Level ★ flagship | Dec 2026 | Claude Opus 5.6 | `arcades/2026-12/` |

## Run it

Open `index.html`. Everything works straight from the file system, all four
locations. (Location No. 2 was built in the ES-modules era; its copy here was
converted to classic scripts so it runs from `file://` like the others.)
Prefer a local server? `./start.sh` serves it all on http://localhost:8080.

## What's in each arcade

- **No. 1 (2025)** — the original 15 games, one afternoon of vibe coding.
  Preserved exactly as the master branch shipped it.
- **No. 2 (2026-03)** — 15 rebuilt games plus something locked in the back
  room, on an early shared engine. Preserved as built.
- **No. 3 (2026-07)** — the full remodel: 16 cabinets on one engine
  (`engine/gz-*.js`), delta-time physics, touch controls, synthesized audio,
  achievements, the story of Sal "Pixel" Martinez — and a crate that arrived
  on a rainy Tuesday. See `arcades/2026-07/README.md` for details.
- **No. 4 (2026-12)** is every cabinet rebuilt again on a new engine: a WebGL
  picture tube, music that reacts to danger, gamepads, and Classic, Remix and
  Daily modes with medals and top-ten boards. See `arcades/2026-12/README.md`.

— Sal 'Pixel' Martinez, Keeper of the High Score

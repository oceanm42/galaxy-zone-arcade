# Sal's Galaxy Zone — The Franchise (galaxy3)

Root `index.html` is a landing page with FOUR arcade "locations", each a
complete, self-contained era of the site (never cross-link assets between them):

- `arcades/2025-08/` — the Aug 2025 original (master branch snapshot; classic
  scripts, works from file://). Museum piece — do not modify.
- `arcades/2026-03/` — the Mar 2026 build (imported from ~/Projects/galaxy2,
  Claude Opus 4.6 era). Originally ES modules; this copy was mechanically
  converted to classic scripts (IIFE-wrapped, lib exports on window, ordered
  script tags) so it runs from file:// — the untouched original stays in
  ~/Projects/galaxy2. Otherwise a museum piece — do not modify gameplay.
- `arcades/2026-07/` — **the July 2026 Remodel** (Claude Fable era): 16
  HTML5 canvas games on a shared engine, wrapped in the fiction of Sal "Pixel"
  Martinez (Portland arcade owner, 1978–1995, vibe-coded his arcade back in
  2025, remodeled 2026). Preserve this location as shipped.
- `arcades/2026-12/` — **After Hours, the active flagship**. Read its README
  before editing. One classic-script host runs all cabinets and the floor via
  hash routes. Keep saves under `gza.v3`. Run all three December test scripts.
  Keep the delivery and midnight surprises out of public documentation.
  Keep the file-URL, game isolation and release rules below.

## Archived July development notes

The following architecture, paths and release history describe Location No. 3.

Complete rebuild of github.com/oceanm42/galaxy-zone-arcade, developed on
branch `remodel-2026`.

## Ground rules

- **Everything must work by double-clicking `index.html`** (pure `file://`).
  Classic scripts only — no ES modules, no `import`/`export`, no `fetch()` of
  local files, no build step, no dependencies. Only external origin: the Google
  Fonts "Press Start 2P" stylesheet link.
- **Game 16 is a secret.** The sixteenth cabinet is a surprise revealed by the
  crate animation on the homepage. Never name it or its arcade inspiration in
  conversation, commit messages, README, CLAUDE.md, or any narrative page.
  (`js/games-manifest.js`, its folder, and its cover necessarily name it —
  that's accepted; keep it out of everything else.)
- Chrome caches JS on `file://` pages — after changing engine or game code,
  tell the user to **hard refresh (Cmd+Shift+R)** or fixes appear to do nothing.
- The sibling folders `../galaxy2` and `../aiarcade` are older rebuild attempts
  and are explicitly out of scope. The original repo is the only reference.
- Rudy play-tests personally and reports game-feel bugs. Authenticity matters:
  mechanics should behave like the arcade originals (see docs/ specs).

## Architecture

- `engine/gz-*.js` — single global `GZ`, fixed load order (see any game page):
  core (sub-stepped variable-timestep loop capped at 1/60s per step; state
  machine ready/playing/paused/gameover), audio (one shared AudioContext, 20
  synth presets), input (keyboard + touch layouts incl. `lr-ab`/`lr-ud-ab`
  B-button variants), fx (pooled particles/shake/flash/float-text), scores
  (localStorage keys `gza.v2.scores|settings|player` — games never touch
  storage), shell (builds ALL page chrome, overlays, touch DOM, DPR scaling).
- **`docs/ENGINE.md` is the contract.** Games are one IIFE ending in a single
  `GZ.boot({...})` call: no `document`/`window`/`localStorage`/`AudioContext`/
  `addEventListener`/`requestAnimationFrame`/`setTimeout`/`console` in
  `games/*/game.js`; all motion × `dt`; canvas text via `g.draw.text`.
- `js/games-manifest.js` — single source of truth for all 16 games (slug,
  title, accent, touchLayout, blurb, `isNew`). Homepage cards render from it.
- `docs/DESIGN.md` (tokens, in-canvas style, cover SVG spec),
  `docs/STORY-TEMPLATE.md` (Sal's voice + canon), `docs/GAME-PAGE-TEMPLATE.html`
  (game pages differ only in `<title>` and `data-gz-slug`).
- Each game: `games/<slug>/{index.html, game.js, how-i-did-it.html}` +
  `assets/covers/<slug>.svg` (400×300 viewBox, #0a0a14 bg, neon frame).
- Story pages: `about-sal.html` (ASCII portrait, timeline), `how-it-was-done.html`.

## Verify changes

```bash
node --check arcades/2026-07/games/<slug>/game.js
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
  --disable-gpu --dump-dom --virtual-time-budget=3000 --enable-logging=stderr \
  "file://$PWD/arcades/2026-07/games/<slug>/index.html" > /tmp/qa.html 2>/tmp/qa-err.log
# expect: gz-marquee-title + "PRESS SPACE" in qa.html, no CONSOLE/Uncaught in the log
grep -nE "document\.|window\.|localStorage|AudioContext|addEventListener|requestAnimationFrame|setTimeout|setInterval|console\." arcades/2026-07/games/<slug>/game.js  # must be empty
```
Gameplay logic can be exercised headlessly by driving `game.js` in Node with a
stubbed `GZ` (capture the `GZ.boot` config, stub g/input/audio/fx/draw, call
`init` then `update(g, 1/60)` in a loop). `./start.sh` serves on :8080 if needed.

## Release state (as of 2026-07-04)

Branch `remodel-2026` is complete and clean: full rebuild + QA sweep + two
rounds of Rudy's play-test fixes. **Deliberately NOT tagged and NOT pushed** —
Rudy tags the release (`git tag v2.0.0`) and pushes when he's ready. Don't do
either without being asked.

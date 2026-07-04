# ENGINE.md — the GZ engine contract

This is the complete API surface for building a game against Sal's Galaxy
Zone Arcade engine. Read this before writing `game.js`. The reference
implementation is `games/retro-tennis/game.js` — when in doubt, look at how
it does something.

**Everything here works from `file://` with zero build step.** Classic
`<script>` tags only. No ES modules, no `import`/`export`, no `fetch()` of
local files.

## 1. Script load order (identical in every game page)

```html
<script src="../../js/games-manifest.js"></script>
<script src="../../engine/gz-core.js"></script>
<script src="../../engine/gz-audio.js"></script>
<script src="../../engine/gz-input.js"></script>
<script src="../../engine/gz-fx.js"></script>
<script src="../../engine/gz-scores.js"></script>
<script src="../../engine/gz-shell.js"></script>
<script src="game.js"></script>
```

Copy `docs/GAME-PAGE-TEMPLATE.html` verbatim for every `games/<slug>/index.html`
and change only the `<title>` and `<body data-gz-slug="...">`. That
`data-gz-slug` attribute is the canonical slug the engine reads at boot —
`GZ.boot({slug: '...'})`'s `slug` is a required, self-documenting fallback
used only if the attribute is somehow missing. In practice, always set both
to the same value.

## 2. A game is exactly one call

```js
(function () {
  // local helpers/classes only — no globals, nothing touches document/window
  GZ.boot({
    slug: 'retro-tennis',               // must match the folder + manifest entry
    touchLayout: 'lr-ud-a',             // dpad-a | lr-a | lr-ud-a | swipe | aim-tap
    hud: ['score'],                     // which chips the shell shows; SCORE + HI always show
    controlsHelp: [['↑/↓ or W/S', 'Move paddle'], ['SPACE', 'Serve']],
    state: {},                          // mutable state bag — put ALL your game's data on g.state
    init(g) {},                         // called on every start AND every restart
    update(g, dt) {},                   // fixed dt = 1/60s, only called while phase === 'playing'
    render(g, ctx) {}                   // called every frame, in every phase
  });
})();
```

`hud` may include `'lives'` and/or `'level'` to show those chips; omit them
if your game doesn't use `g.setLives`/`g.setLevel`. `score` and `high` (HI)
always show regardless of what you pass.

## 3. The `g` handle — the ONLY runtime surface a game touches

| Member | Meaning |
|---|---|
| `g.state` | Your mutable state bag (the same object you passed as `state:`). Put everything here, not in closures — makes save/reset trivial and is what `init()` re-populates. |
| `g.width`, `g.height` | Always `800`, `600` (logical pixels — the shell handles all DPR/CSS scaling). |
| `g.time` | Seconds elapsed in the current play (resets to 0 every start/restart, freezes while paused/gameover). |
| `g.phase` | Read-only: `'ready' \| 'playing' \| 'paused' \| 'gameover'`. The engine owns all transitions. |
| `g.score`, `g.addScore(n)` | Persisted/high-scored number. Design it to be meaningful beyond a simple level counter (see retro-tennis: `points*100 + rally bonus`). |
| `g.lives`, `g.setLives(n)` | Optional; only shown if `'lives'` is in `hud`. |
| `g.level`, `g.setLevel(n)` | Optional; only shown if `'level'` is in `hud`. |
| `g.gameOver()` | Call this when the run ends. The engine submits the score, checks achievements, plays the sting, and shows the overlay — never touch storage yourself. |
| `g.input` | = `GZ.Input`. See §5. |
| `g.audio` | = `GZ.Audio`. See §6. |
| `g.fx` | = `GZ.FX`. See §7. |
| `g.draw` | = `GZ.Draw`. See §7. |

## 4. State machine (owned entirely by the engine)

```
ready → playing ⇄ paused → gameover → ready
```

- **SPACE / ENTER / canvas click / tap** — start from `ready`, resume from
  `paused`, or restart from `gameover`.
- **P or ESC** while `playing` — pause.
- **R** while `paused` — restart immediately (this is in addition to the
  literal spec text; it's what powers the paused overlay's "Restart" hint).
- **ESC** from `ready`, `paused`, or `gameover` — navigate to
  `../../index.html`.
- Tab hidden (`visibilitychange`) while `playing` — auto-pause.
- **M**, anywhere — toggle mute (persisted via `GZ.Scores`).
- `update()` only ever runs while `phase === 'playing'`. `render()` runs
  every frame in every phase — the shell dims the canvas and draws the
  overlay on top, so your `render()` can just always draw the world as-is.
- Note: `Enter` only counts as the `'a'` action while an overlay is showing
  (`ready`/`paused`/`gameover`). During `playing`, only `Space`/`KeyZ` map to
  `'a'` — this stops "press Enter to start" from also firing your game's
  primary action on the very first frame of play.

## 5. `GZ.Input` (`g.input`)

Actions: `'left' 'right' 'up' 'down' 'a' 'b'`.

- Keyboard: Arrow keys + WASD → directions. `Space`/`KeyZ` → `'a'`.
  `Shift`/`KeyX` → `'b'`.
- `g.input.isDown(action)` — true while held.
- `g.input.pressed(action)` — edge-triggered, true for exactly one `update()`
  step per physical press, regardless of frame rate.
- `g.input.pointer` → `{x, y, down, pressed}` in logical canvas coordinates
  (0-800, 0-600), mouse + touch unified. `pressed` is edge-triggered the
  same way.
- Touch layouts (`dpad-a`, `lr-a`, `lr-ud-a`, `swipe`, `aim-tap`) are
  rendered by the shell as DOM buttons, ≥48px targets, only visible under
  `@media (pointer: coarse)`, positioned below/flanking the canvas — never
  covering it. They drive the exact same action state as the keyboard, so
  `isDown`/`pressed` work identically regardless of input device.
  - `swipe`: no buttons; a swipe gesture on the canvas fires one
    edge-triggered direction action (`pressed()` sees it once).
  - `aim-tap`: no buttons; a tap is just a normal `pointer.pressed`.
- Default scrolling/zoom is already prevented on every key/touch the engine
  claims — you don't need to do anything.

## 6. `GZ.Audio` (`g.audio`)

One lazily-created shared `AudioContext`, unlocked automatically on the
first user gesture. Muting is global and persisted.

- `g.audio.play(name)` — synth presets: `shoot, laser, hit, explode,
  bigExplode, bounce, pickup, powerup, jump, move, die, levelup, warp,
  start, pause, resume, gameover, highscore, coin, click`.
- `g.audio.tone({freq, endFreq, dur, type, vol})` — bespoke one-off tone for
  anything the presets don't cover.
- Mute is engine-owned (`M` key / nav bar button) — games never call
  `toggleMuted()` themselves.

## 7. `GZ.FX` (`g.fx`) and `GZ.Draw` (`g.draw`)

FX runs AFTER your `render()` automatically (particles/text/flash draw on
top; shake is applied as a canvas transform around your whole render). All
four pools are fixed-size — no per-frame allocation in steady state — so
call these as often as you like.

- `g.fx.burst(x, y, {color, count=12, speed=140, life=0.5, size=3})`
- `g.fx.shake(magnitude=6, dur=0.3)`
- `g.fx.flash(color='#fff', dur=0.12)`
- `g.fx.text(x, y, str, {color, size=10})` — floating/rising score text
- `prefers-reduced-motion` automatically disables shake/flash and shrinks
  particle counts — you don't need to branch on it yourself.

- `g.draw.text(ctx, str, x, y, {size=16, color='#eaf6ff', align='left', glow=false})`
  — ALWAYS use this for canvas text, never raw `ctx.fillText`, so every
  game shares the Press Start 2P treatment and fallback.
- `g.draw.glow(ctx, color, blur, fn)` — sets shadow, calls `fn()`, restores.

## 8. `GZ.Scores` / `GZ.Player`

Games never touch `localStorage` directly — the engine calls these for you
around `g.gameOver()`.

- `GZ.Scores.high(slug)`, `GZ.Scores.submit(slug, score) → {high, isNew}`,
  `GZ.Scores.all()`.
- `GZ.Player.recordPlay(slug)` — called once per start/restart.
- `GZ.Player.get()` → `{plays, achievements}`.
- Achievements (v1, granted automatically): `'first-play'` (this player's
  very first play of anything), `'played-all-16'` (every manifest slug has
  `plays >= 1`), `'score-10k'` (any single run scores ≥ 10000),
  `'new-record'` (this run's `GZ.Scores.submit` returned `isNew`).
- Storage keys: `gza.v2.scores`, `gza.v2.settings`, `gza.v2.player` — all
  reads/writes wrapped in `try/catch` (private-mode safe; a throwing
  `localStorage` degrades to "nothing persists," never a crash).

## 9. `GZ.Shell`

Builds 100% of the page chrome inside `#gz-root`: nav bar (back link, game
title, "How I Did It" link, mute button), cabinet frame + glowing marquee,
canvas stage with the `.gz-crt` scanline/vignette overlay, HUD chip strip,
controls-hint footer (from your `controlsHelp`), and touch controls for
your `touchLayout`. It sets `--gz-accent` from the manifest. You never call
anything on `GZ.Shell` yourself — `GZ.boot()` does it all.

## 10. Hard rules for game code (enforced in retro-tennis; enforce in yours)

Your `game.js` IIFE must never reference `document`, `window`,
`localStorage`, `AudioContext`, `addEventListener`, or
`requestAnimationFrame`. The only surface you touch is the `GZ.boot` config
object and the `g` handle passed into `init`/`update`/`render`. All motion
must be scaled by `dt` — no fixed per-frame pixel steps. No `console.*`
calls anywhere.

Verify with (run from the repo root):

```sh
node --check games/<slug>/game.js
grep -nE "document\.|window\.|localStorage|AudioContext|addEventListener|requestAnimationFrame" games/<slug>/game.js
```

The `grep` should print nothing.

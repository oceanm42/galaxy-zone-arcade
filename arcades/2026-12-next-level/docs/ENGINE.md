# ENGINE.md: the v4 contract

What a game may use, and what the engine does for it. `games/galaxy-raiders/game.js`
is the reference. Classic scripts only, opens from `file://`, no build step.

## A game is one call

```js
(function () {
  'use strict';
  GZ.boot({
    slug: 'galaxy-raiders',          // = folder, manifest entry, <body data-gz-slug>
    hud: ['lives', 'level'],         // extra chips; SCORE and HI are always there
    levelName: 'STAGE',              // optional label for the level chip
    controlsHelp: [[['left', 'right'], 'Move'], ['a', 'Fire'], ['b', 'Nova', 'remix']],
    sounds: {}, music: {},           // data, see below
    init(g) {},                      // every start, restart and demo. g.state is a fresh {}
    update(g, dt) {},                // dt <= 1/60, varies. Scale all motion by it
    render(g, ctx) {},               // every frame, every phase, 800x600 space
    autopilot(g, out) {}             // required: set out.left/right/up/down/a/b/pointer
  });
})();
```

Load order is fixed: copy `docs/GAME-PAGE-TEMPLATE.html`.

**Never in game.js:** `document`, `window`, `localStorage`, `AudioContext`,
`addEventListener`, `requestAnimationFrame`, `setTimeout`, `console`.

## The `g` handle

| Member | Meaning |
|---|---|
| `state` | Your data. Emptied before every `init`. |
| `rules` | `'classic'` or `'remix'`. Branch on this. Daily runs report `'remix'`. |
| `mode` | `'classic'`, `'remix'`, `'daily'`. Rarely needed. |
| `demo` | True while the autopilot plays behind the menu. |
| `phase`, `time` | `ready/playing/paused/gameover`; seconds into this run. |
| `score`, `addScore(n)` | Also `lives`/`setLives`, `level`/`setLevel`. |
| `rng(label)` | Named random stream, see Daily. |
| `medal(id)` | Award a manifest medal. Safe to call repeatedly. |
| `gameOver()` | Ends the run. The engine does scores, initials and restart. |

## Daily

Everyone gets the same seed for a calendar day. Two players draw numbers at
different moments, so **anything that should match must come from its own
label**: `g.rng('stage' + g.level)` when building a stage, not one shared stream.
Use `Math.random()` only for decoration.

## Input: `g.input`

`isDown(action)`, `pressed(action)` (one step per press), `pointer`
`{x, y, down, pressed}`. Actions: `left right up down a b`. Keyboard (remappable),
gamepad, touch and autopilot all arrive the same way.

`isDown2(action)` is a second player: I/J/K/L with O and U, or a second gamepad.

Touch layouts, set in the manifest: `lr-a`, `lr-ab`, `lr-ud-a`, `lr-ud-ab`, `ud-a`,
`dpad`, `dpad-a`, `dpad-ab`, `swipe`, `aim-tap`; or `{classic, remix}` if they differ.

Menus: the shell makes every panel work by arrows/WASD, gamepad, mouse and
touch. Anything new on a menu must be reachable all four ways.

## Sound and music

- `g.audio.play(name, {x, rate, vol})`. Pass `x` (0-800) for stereo placement.
  Built in: `shoot laser hit bounce explode bigExplode pickup powerup jump move
  die levelup warp start pause resume gameover highscore medal coin click alarm`.
- `sounds` adds or replaces them. Notes are `[wave, freq, toFreq, start, dur, vol]`
  or `['noise', filterFreq, filterType, start, dur, vol]`. Waves: `pulse square
  triangle sawtooth sine`.
- `music: {stage: {bpm, layers}}`; `g.music.play('stage')`, `g.music.stop()`.
  A layer is `{wave, vol, notes, min, echo}` or `{drums, vol, min}`. One token per
  sixteenth: `A2`, `.` rest, `-` hold; drums are `k s h .`.
- `g.music.danger(0..1)` every update. It raises tempo and unmutes layers whose
  `min` it has passed.

## Effects and drawing

- `g.fx`: `explode(x, y, {color, scale})`, `burst`, `ring`, `text`, `shake`,
  `flash`, `hitstop(sec)`. Reduced motion and demos are handled for you.
- `g.sprites.define(name, {pal, frames, scale, mirror})` once, then
  `g.sprites.draw(ctx, name, x, y, {frame, rot, scale, alpha, hot})`. Rows are
  strings, one character per pixel; `mirror` means you typed the left half.
- `g.draw.text`, `g.draw.halo(ctx, x, y, r, color, alpha)` (use instead of
  `shadowBlur`), `g.draw.layer(name, w, h, paint)` (paint once, reuse).
- Bloom comes from brightness: bright pixels glow by themselves. The game must
  still read with PICTURE set to PLAIN.

## Storage

`gza.v4.scores`, `gza.v4.player`, `gza.v4.settings`. Games never touch them.

## Checks

`tools/shoot.js` photographs a game in real Chrome while the autopilot plays, and
prints console errors. `tools/pixels.js` turns sprite rows into SVG for covers.

```sh
node --check games/<slug>/game.js
node tools/autoplay.js <slug> 10             # deep levels, both modes, 30/60/144fps
node tools/autoplay.js <slug> 10 --mortal    # real games, real deaths
grep -nE "document\.|window\.|localStorage|AudioContext|addEventListener|requestAnimationFrame|setTimeout|setInterval|console\." games/<slug>/game.js   # empty
```

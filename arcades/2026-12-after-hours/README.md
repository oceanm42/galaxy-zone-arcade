# Galaxy Zone IV • After Hours

Open [the arcade](index.html) directly in a browser. Choose a cabinet or
use the directory. The floor runs silent demonstrations of the games.
Space, Enter, a tap on the screen or controller A starts a run.

**After Hours** is the first selection. Complete the objective above the
service slip to punch your card. You keep a stamp even if you lose the run.
Visit the repair bench after eight stamps and return after all sixteen.
**Classic** plays by the July rules. December fixes a permanently blocked
home bay and adds a way through a sealed brick fortress in both modes.

## Playing

- Use arrows or WASD for movement. Space or Z is A. Shift or X is B.
  The service slip explains the actions for each machine.
- Press P to pause, R to retry, M to mute or Escape to pause and then leave.
  Touch controls reflect the cabinet layout. Swipe to turn in Neon Cycles.
- Standard controllers use the stick or D-pad, A/B, Start and Back.
  Select a mode with left/right before starting. Use Settings for dead zone,
  letter keys, accessibility, sound, cabinet colors and CRT glass.
- The punch card shows trophies, stamps and collected service slips.
  Best scores are recorded at game over, separately for each mode.

Progress lives in this browser under `gza.v3`. Export a JSON card from
Settings before changing device, browser or site address. A local server
and a file URL may have separate storage. If storage is unavailable,
keep the page open and export before closing or reloading. Imports replace
this edition's card, settings and scores after confirmation.

## Soundtrack

Choose **♪ Play** to hear the entrance theme, or interact with the arcade to
start sound. The entrance leads into a repeating floor theme. Each cabinet
has its own 24-second loop in both modes. The first hit on a boss switches
to the battle theme. Pausing preserves the current position.

Use the ♪ button to toggle music alone, or M for all sound. Settings stores
separate levels for music, effects and rain. Existing December cards start
with music at 35%.

The instrumental cues were generated with Sound and edited for the game.
Each file in `music/` wraps one MP3 in a local script so the Web Audio
mixer can decode it on demand even when running from disk.

## Engine notes

The single HTML host loads the manifest and engine, then registers each
game through `GZ.boot`. Hash routes such as `#brick-breaker` select the
active cabinet. No build, package install, external service or AI is needed.
Astra 6.3 is part of Sal's story.

Use a fresh session state per run. Simulation steps are 1/60 second on an
800 × 600 logical canvas. Use `g.mode` (after or classic), `g.night`,
`g.sprite(ctx,x,y,scale)`, `g.progress(absoluteCount)` and `g.count`.
For level objectives the engine counts completed stages on level changes.
Demo sessions never submit scores or award stamps. Keep browser APIs in
the host and engine. A route change detaches input and clears effects.

## Checks

From the project root run the following with modern Node.

```sh
node arcades/2026-12/tests/check.cjs
node arcades/2026-12/tests/browser.cjs
node arcades/2026-12/tests/music.cjs
```

The first suite runs seeded simulations and targeted gameplay and persistence
checks. The second uses temporary local Chrome profiles to exercise the UI,
all mode switches and both reward paths with simulated cards. The music test checks all cues in a muted Chrome profile, including pause, resume and transitions. Set `CHROME`
to the browser executable outside the default macOS location.

For playtesting, hard refresh with Cmd+Shift+R. Check fresh profiles and
saved cards separately. Test real controllers, touch, audio and sustained
gameplay on target devices before release.

# Sal's Galaxy Zone Arcade v2 — Build Decisions Log

> This document tracks every major architectural and creative decision made during the rebuild.
> It will power a hidden "how it was built" easter egg page on the site.

---

## Architecture Decisions

### 1. Vanilla JS with ES Modules (no frameworks, no build tools)
**Why**: The original site was vanilla HTML/CSS/JS. Keeping it framework-free means zero build step, instant GitHub Pages deployment, and stays true to the arcade spirit — simple, fast, no bloat. ES Modules give us proper code organization without webpack/vite overhead. Every game imports only what it needs.

### 2. Shared library architecture (js/lib/*.js)
**Why**: The original 15 games each had 200-643 lines with massive code duplication — every game reimplemented its own game loop, input handling, collision detection, and sound. The shared libs eliminate ~100 lines of boilerplate per game and ensure consistent behavior (delta-time, touch controls, audio) everywhere.

**Modules built**:
- `utils.js` — math, vectors, easing, RNG, color helpers
- `collision.js` — AABB, circle, line intersections (pure functions, no allocations)
- `input.js` — unified keyboard/touch/gamepad with abstract actions
- `audio.js` — Web Audio synthesis (zero audio files — everything is procedural)
- `particles.js` — object-pooled particle system with presets
- `sprites.js` — pixel-art from compact data arrays, cached to offscreen canvases
- `screen-effects.js` — shake, flash, slow-mo, CRT overlay
- `engine.js` — base game class with state machine, scaling, pause, delta-time loop
- `achievements.js` — per-game + cross-game achievements with toast notifications
- `transitions.js` — scene transition effects

### 3. All sounds synthesized via Web Audio API
**Why**: No audio file dependencies = no loading, no 404s, no CORS issues, no bandwidth. Every sound is generated on the fly from oscillators, noise, and filters. Keeps the total site size tiny. Also: it's more impressive and more in the spirit of original arcade hardware, which synthesized all audio.

### 4. Object pooling for particles
**Why**: Arcade games can spawn hundreds of particles per second. Creating/destroying objects causes GC pauses that manifest as frame drops. Pre-allocating a pool of 500 particles and recycling dead ones keeps memory stable and GC happy. Noticeable difference on mobile.

### 5. CSS-only CRT effects (no WebGL)
**Why**: WebGL would be overkill and create a second rendering pipeline. CSS scanlines, vignette, and chromatic aberration via pseudo-elements and box-shadows are "good enough" and toggle-able without touching the game canvas at all. Performance cost is near-zero since they're composited by the browser.

### 6. 4x4 grid with secret 16th game
**Why**: The original had 15 games in an uneven grid. Adding a 16th makes a perfect 4x4, and the "OUT OF ORDER" card creates a mystery that rewards curious players. Three unlock methods (Konami code, rapid clicks, cross-game achievement) ensure different types of players can discover it.

### 7. Touch controls as HTML overlay, not canvas-drawn
**Why**: HTML elements get native touch event handling, are styleable via CSS, auto-hide on desktop via media queries, and don't interfere with game rendering. The D-pad uses angle-from-center detection on a single touch zone rather than four separate buttons — more natural, like a real joystick.

---

## Creative Decisions

### The 16th Game
Robotron: 2084 — the quintessential golden-age twin-stick shooter. WASD moves, arrows shoot. Chosen because: it's visually chaotic and impressive, it demonstrates the engine's particle system at full power, and twin-stick gameplay is a natural fit for keyboard controls. The "Cursed Cabinet" narrative ties into Sal's story perfectly.

### Sal's Character
Sal "Pixel" Martinez — fictional arcade owner. The entire site is framed as Sal's personal project to preserve his arcade digitally. This gives the site personality and a reason to exist beyond "here are some games." The "how it was done" pages are written in Sal's voice.

### Visual Philosophy
Neon-on-dark, always. The palette (cyan, magenta, hot pink, electric blue, neon green) evokes '80s arcade aesthetics. Every interactive element glows. The CRT effect is optional because some users find scanlines annoying, but it defaults to on for atmosphere.

---

## Technical Notes

### Delta-Time Everything
All movement is `velocity * dt`, never `velocity * 1`. This means games run at the same speed regardless of frame rate. The original games were frame-locked and would speed up/slow down with the monitor.

### Sprite Data Format
Sprites are stored as flat arrays of palette indices:
```js
{ width: 8, height: 8, pixels: [0,0,1,1,1,1,0,0, ...], palette: ['transparent', '#ff0', '#f00'] }
```
This is more compact than image files for small pixel art and requires no async loading.

### Achievement Persistence
localStorage with JSON serialization. Each game has its own key. Cross-game achievements check all game keys. No server needed.

---

*This log is updated as decisions are made. It will be rendered as a hidden page accessible via a secret link in the site footer.*

# Sal's Galaxy Zone Arcade v2

## Project Overview
A 16-game arcade website with neon aesthetic, built with vanilla HTML5/CSS3/JS and ES Modules. No frameworks, no build tools, static deployment.

## Architecture
- **Shared libraries** in `js/lib/` — all games extend `GameEngine` from `engine.js`
- **ES Modules** throughout — games import only what they need
- **All audio synthesized** via Web Audio API — zero audio files
- **CSS-only CRT effects** — no WebGL

## Project Structure
```
galaxy2/
├── index.html              # 4x4 grid homepage with starfield
├── how-it-was-done.html    # Sal's narrative (About page)
├── how-it-really-works.html # Hidden technical deep-dive (easter egg)
├── achievements.html       # Achievement showcase
├── decisions.md            # Build decisions log (update as decisions are made)
├── css/
│   ├── styles.css          # Main site styles
│   ├── game-common.css     # Shared game page styles
│   ├── crt-effects.css     # CRT scanline/vignette effects
│   └── story-common.css    # Shared story page styles
├── js/
│   ├── main.js             # Homepage (starfield, cards, secret discovery)
│   └── lib/
│       ├── engine.js       # Base GameEngine class
│       ├── audio.js        # Web Audio synthesis
│       ├── particles.js    # Object-pooled particle system
│       ├── collision.js    # AABB, circle, line collision
│       ├── input.js        # Keyboard + touch + gamepad
│       ├── sprites.js      # Pixel-art from compact arrays
│       ├── screen-effects.js # Shake, flash, slow-mo, CRT
│       ├── achievements.js # Per-game + cross-game achievements
│       ├── transitions.js  # Scene transition effects
│       └── utils.js        # Math, vectors, easing, RNG
└── games/
    └── [16 game folders]/  # Each: index.html + game.js + how-i-did-it.html
```

## Running Locally
```bash
python -m http.server 8000
# or
npx serve .
```
Open http://localhost:8000

## Key Conventions
- All games extend `GameEngine` and override `init()`, `update(dt)`, `render(ctx)`
- Game imports use relative paths: `import GameEngine from '../../js/lib/engine.js'`
- High scores and achievements stored in localStorage
- Each game defines 5 achievements via `AchievementManager`
- Delta-time based movement everywhere (never frame-locked)
- Touch controls auto-show on touch devices

## The Secret (16th) Game
Robotron — hidden behind "OUT OF ORDER" card on homepage. Unlocks via:
1. Konami code (↑↑↓↓←→←→BA)
2. Rapid-clicking the card 10 times in 3 seconds
3. Scoring 5000+ in 5 different games

## Testing Checklist
- [ ] Each game loads, plays, scores, returns to arcade
- [ ] Touch controls work on mobile
- [ ] All 3 secret unlock methods work
- [ ] Achievements persist across page reloads
- [ ] High scores display on homepage cards
- [ ] CRT effects toggle works
- [ ] 60fps on mid-range devices

# Sal's Galaxy Zone Arcade

```
                      ,-.___,-.
                     /  _   _  \
                    |  (O)-(O)  |
                    |     <     |
                     \   ___   /
                      '-._|_.-'
                        |||||
                    .==.|||||.==.
                   /:::::::::::::\
                  |::::::::::::::::|
               ___|::::::::::::::::|___
              /   |::::::::::::::::|   \
             /    \:::::::::::::::/    \
            |      '============='      |
            |           |||||           |
            |           |||||           |
            |           |||||           |
            |      .============.       |
             \    /   ARCADE   \       /
              \  |    OWNER     |     /
               \ |    SINCE     |    /
                \|    '1978'    |   /
                 |              |  /
                 |              | /
                 |              |/
                 |              |
                 |    ______    |
                /    /      \    \
               /    /        \    \
              |    |          |    |
              |    |          |    |
              |    |          |    |
               \    \        /    /
                \____\______/____/
```

> *"The arcade never really died — it just learned to code. Twice."*
> — Sal Martinez, Keeper of the High Score

## The story, in brief

Sal opened Galaxy Zone Arcade on SE Foster Rd in Portland, Oregon in 1978.
Sixteen cabinets, a golden year in 1982, and a closing day in 1995 when he
put every machine into a storage unit rather than sell them for parts. In
2025, at 73, he "vibe-coded" the arcade back to life with Claude Code — one
robot, fifteen working games, an afternoon. In 2026, at 74, he did it again,
properly: a shared engine, a crew of builders working to one spec, and
sixteen cabinets that finally feel like they belong in the same building.

The full stories live on the site itself:
[`about-sal.html`](about-sal.html) and [`how-it-was-done.html`](how-it-was-done.html).

## How to run it

This is a static site. No build step, no server required.

- **Just open `index.html`** in a browser. It works straight off disk,
  `file://` and all.
- Or, if your browser is picky about local files, run a tiny local server:

  ```bash
  ./start.sh          # serves the site at http://localhost:8080
  ./start.sh 3000      # or pick your own port
  ```

## The sixteen cabinets

1. Pac-Chase — *inspired by Pac-Man (1980)*
2. Space Defenders — *inspired by Space Invaders (1978)*
3. Asteroid Blaster — *inspired by Asteroids (1979)*
4. Barrel Jump — *inspired by Donkey Kong (1981)*
5. Road Hopper — *inspired by Frogger (1981)*
6. Galaxy Raiders — *inspired by Galaga (1981)*
7. Brick Breaker — *inspired by Breakout (1976)*
8. Retro Tennis — *inspired by Pong (1972)*
9. Bug Shooter — *inspired by Centipede (1980)*
10. City Defense — *inspired by Missile Command (1980)*
11. Tunnel Hero — *inspired by Dig Dug (1982)*
12. Cube Hopper — *inspired by Q\*bert (1982)*
13. Knight Flyer — *inspired by Joust (1982)*
14. Star Guardian — *inspired by Defender (1981)*
15. Neon Cycles — *inspired by Tron (1982)*
16. ??? — new delivery, see for yourself

## Tech notes

- **Vanilla JavaScript, classic scripts.** No build tools, no bundlers, no
  npm dependencies, no ES modules — every script tag is a plain `<script
  src="...">` so the site runs identically from `file://` or any static
  host.
- **One shared engine** (`engine/`) every game is built against: a
  fixed-timestep game loop, shared input handling (keyboard + touch), shared
  visual chrome, and shared high-score/player persistence — see
  `docs/ENGINE.md` and `docs/DESIGN.md` for the full contract.
- **Synthesized audio.** `engine/gz-audio.js` generates every sound effect
  with oscillators and a noise buffer on one lazily-created `AudioContext`.
  No audio files, ever.
- **`localStorage` high scores and player stats.** Scores, play counts, and
  achievements persist locally in your browser — nothing leaves your
  machine.
- **One design system** (`css/arcade.css`) drives the homepage, every game
  cabinet, and the story pages from a single set of tokens.

## File map

```
/
├── index.html                # the arcade floor (homepage)
├── about-sal.html             # Sal's story
├── how-it-was-done.html       # the 2026 remodel story
├── js/
│   ├── main.js                 # homepage behavior
│   └── games-manifest.js       # the game catalog — single source of truth
├── css/
│   └── arcade.css              # the one design system, every page
├── engine/
│   ├── gz-core.js              # fixed-timestep game loop
│   ├── gz-input.js             # keyboard + touch input
│   ├── gz-audio.js             # synthesized sound, one AudioContext
│   ├── gz-scores.js            # high scores + player achievements
│   ├── gz-shell.js             # shared cabinet chrome for game pages
│   └── gz-fx.js                # shared "juice" — shake, flashes, particles
├── games/
│   └── <slug>/
│       ├── index.html          # the cabinet
│       ├── game.js              # the game itself
│       └── how-i-did-it.html    # Sal's per-game story
├── assets/covers/               # SVG cover art, one per game
├── docs/                        # design + engine contracts for contributors
└── start.sh                     # optional local server
```

## Credits

Built by Sal "Pixel" Martinez with a crew of robots · 2026

— Keeper of the High Score

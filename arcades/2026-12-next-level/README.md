# Location No. 4: Sal's Next Level

Open `index.html`, or `games/<slug>/index.html` for one machine. No server needed.

- `engine/`: scores, input, video (WebGL tube), fx/sprites, audio/music, shell, core
- `js/games-manifest.js`: every machine, its modes, medals and touch layout
- `games/<slug>/`: `index.html`, `game.js`, `how-i-did-it.html`
- `docs/ENGINE.md`: the contract every game follows
- `tools/`: `autoplay.js` soak-tests a game, `shoot.js` photographs it, `pixels.js` makes covers

The lobby is a plain grid for now. Still planned: a walkable floor, Sal's next
chapter, and a prize counter for medals.

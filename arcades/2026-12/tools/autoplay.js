#!/usr/bin/env node
/*
 * tools/autoplay.js: soak-test a game with its own autopilot, no browser.
 *
 *   node tools/autoplay.js <slug> [minutes=10] [--mortal]
 *
 * Runs Classic and Remix at several frame rates, with lives topped up so play
 * reaches deep levels (--mortal leaves them alone). Fails on exceptions, NaN
 * in game state, a level that never ends, unknown medals, or runaway lists.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), slug = process.argv[2], minutes = +process.argv[3] || 10;
const mortal = process.argv.includes('--mortal');
if (!slug) { console.error('usage: autoplay.js <slug> [minutes] [--mortal]'); process.exit(2); }

const box = { console, Math };
box.window = box;
let config;
box.GZ = { boot(c) { config = c; } };
vm.createContext(box);
for (const f of ['js/games-manifest.js', `games/${slug}/game.js`]) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const info = box.GZ_MANIFEST.find((m) => m.slug === slug);

// A canvas context that accepts anything but rejects NaN coordinates.
const ctx = new Proxy({}, {
  get: (t, k) => (k in t ? t[k] : (...a) => {
    if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) throw new Error('non-finite argument to ctx.' + String(k));
    return { addColorStop() {} };
  }),
  set: (t, k, v) => { t[k] = v; return true; }
});
const nothing = new Proxy({}, { get: () => () => {} });

function badNumber(o, trail, depth) {
  if (typeof o === 'number') return Number.isNaN(o) ? trail : '';
  if (!o || typeof o !== 'object' || depth > 4) return '';
  if (Array.isArray(o) && o.length > 3000) return trail + ' has ' + o.length + ' items';
  for (const k in o) { const b = badNumber(o[k], trail + '.' + k, depth + 1); if (b) return b; }
  return '';
}

let failed = false;
for (const rules of ['classic', 'remix']) for (const fps of [30, 60, 144]) {
  let bot = {}, prev = {}, over = false, runs = 1, stuck = 0, atLevel = 1, top = 1, best = 0;
  const medals = new Set(), streams = {};
  const g = {
    width: 800, height: 600, state: {}, time: 0, phase: 'playing', demo: false, rules, mode: rules, score: 0, lives: 0, level: 1,
    addScore(n) { if (!Number.isFinite(n)) throw new Error('addScore(' + n + ')'); g.score += n; },
    setLives(n) { g.lives = n; }, setLevel(n) { g.level = n; },
    rng: (l) => streams[l] || (streams[l] = Math.random),
    medal(id) { if (!info.medals.some((m) => m.id === id)) throw new Error('unknown medal ' + id); medals.add(id); },
    gameOver() { over = true; },
    input: { isDown: (a) => !!bot[a], pressed: (a) => !!bot[a] && !prev[a], isDown2: () => false, get pointer() { const p = Object.assign({ x: 400, y: 300, down: false }, bot.pointer); p.pressed = p.down && !(prev.pointer && prev.pointer.down); return p; } },
    audio: nothing, music: nothing, fx: nothing, sprites: nothing,
    draw: { text() {}, halo() {}, layer(n, w, h, paint) { paint(ctx); return {}; } }
  };
  const begin = () => { g.state = {}; g.score = 0; g.time = 0; g.level = 1; over = false; atLevel = 1; stuck = 0; config.init(g); };
  try {
    begin();
    const steps = fps < 60 ? 2 : 1, dt = 1 / (fps * steps), total = minutes * 60 * fps * steps;
    for (let i = 0; i < total; i++) {
      prev = bot; bot = {}; config.autopilot(g, bot);
      config.update(g, dt); g.time += dt; stuck += dt;
      if (!mortal && g.lives < 3) g.setLives(3);
      if (i % 30 === 0) { config.render(g, ctx); const b = badNumber(g.state, 'state', 0); if (b) throw new Error('bad state: ' + b); }
      if (g.level !== atLevel) { atLevel = g.level; stuck = 0; top = Math.max(top, atLevel); }
      if (stuck > 300) throw new Error('level ' + g.level + ' has not ended after 5 minutes');
      best = Math.max(best, g.score);
      if (over) { runs++; begin(); }
    }
    console.log(`ok   ${rules} @${fps}fps: ${minutes} min, ${runs} run(s), level ${top}, best ${best}, medals: ${[...medals].join(' ') || 'none'}`);
  } catch (e) {
    failed = true;
    console.log(`FAIL ${rules} @${fps}fps at ${g.time.toFixed(1)}s, level ${g.level}: ${e.stack.split('\n').slice(0, 4).join('\n     ')}`);
  }
}
process.exit(failed ? 1 : 0);

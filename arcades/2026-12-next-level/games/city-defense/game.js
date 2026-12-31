/*!
 * games/city-defense/game.js
 * City Defense, Location No. 4. After Missile Command (1980).
 *
 * Classic: three batteries of ten, the middle one twice as quick. Blasts grow,
 * hold and shrink, and whatever they catch blows up too. Missiles that split,
 * bombers, satellites, smart bombs that steer around your fire. No wave ever
 * aims at more than three cities, and the game only ends when a wave does.
 * Remix: an upgrade after every wave, chain scoring, armoured warheads, darts,
 * fuel balloons, and the big one every fifth wave.
 *
 * Aim with a mouse or finger, or fly the crosshair with the arrows and press A.
 * Each wave is planned up front from g.rng('wave' + n), so a Daily run sends
 * everyone the same sky. Math.random() is for decoration only.
 */
(function () {
  'use strict';

  const W = 800, H = 600, GROUND = 546, MUZZLE = 512, CEIL = 496; // CEIL: lowest point you may aim at
  const RED = '#ff3355', CYAN = '#00f0ff', GOLD = '#ffe600', WHITE = '#eaf6ff', LIME = '#39ff6a', ORANGE = '#ff8a00', PINK = '#ff5ad0', VIOLET = '#a98bff';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const slot = (i) => 46 + i * 88.5; // battery, three cities, battery, three cities, battery
  const dist = (a, b, c, d) => Math.hypot(a - c, b - d);

  // ---- colours: a new scheme every two waves, like the original ------------------
  const SCHEMES = [
    { top: '#04050f', mid: '#0d1030', low: '#3a1638', land: '#1c1226', rim: '#ff3355', foe: '#ff4a5f', own: '#4ad8ff' },
    { top: '#020a10', mid: '#06202e', low: '#0f4a4a', land: '#0b1f22', rim: '#2fe0c0', foe: '#ffd23a', own: '#39ff9a' },
    { top: '#0a0414', mid: '#22093c', low: '#5a1a5e', land: '#1c0c2c', rim: '#c86bff', foe: '#7dff5a', own: '#ff8ae0' },
    { top: '#0c0606', mid: '#2c0f0a', low: '#6b2c10', land: '#22100a', rim: '#ff9a3a', foe: '#5ad8ff', own: '#ffe08a' },
    { top: '#03060f', mid: '#0a1a44', low: '#2a4a90', land: '#0c1530', rim: '#7aa8ff', foe: '#ff7ac8', own: '#c8f0ff' },
    { top: '#0a0a0c', mid: '#1a1a22', low: '#44303a', land: '#17141a', rim: '#ff5a5a', foe: '#ffffff', own: '#ff5a5a' }
  ];
  const scheme = (g) => SCHEMES[Math.floor((g.level - 1) / 2) % SCHEMES.length];

  // ---- pixel art: typed small, smoothed to double size, lit from above --------------
  const ART = {
    bomber: [
      ['xx..............', 'xxx......xx.....', '.xxxxxxxxxxxxx..', '.xxxxxxxxxxexxx.', '....xxxxaxx.xx..', '...xxxx.........', '..aaa...........'],
      ['xx..............', 'xxx......xx.....', '.xxxxxxxxxxxxx..', '.xxxxxxxxxxexxx.', '....xxxxoxx.xx..', '...xxxx.........', '..ooo...........']],
    satellite: [
      ['.....yy.....', 'aa...xx...aa', 'aaa.xxxx.aaa', 'aaaxxeexxaaa', 'aaaxxeexxaaa', 'aaa.xxxx.aaa', 'aa...xx...aa', '....x..x....'],
      ['.....xx.....', 'aa...xx...aa', 'aaa.xxxx.aaa', 'aaaxxyyxxaaa', 'aaaxxyyxxaaa', 'aaa.xxxx.aaa', 'aa...xx...aa', '...x....x...']],
    smart: [['...x...', '..xyx..', '.xyyyx.', 'xyywyyx', '.xyyyx.', '..xyx..', '...x...'], ['x..x..x', '..xyx..', '.xywyx.', 'xywwwyx', '.xywyx.', '..xyx..', 'x..x..x']],
    balloon: [
      ['...xxxx...', '..xxxxxx..', '.xxsxxxxx.', '.xssxxxxx.', '.xsxxxxxx.', '.xxxxxxxx.', '..xxxxxx..', '...xxxx...', '...a..a...', '....aa....', '...oooo...', '...oaao...']],
    heavy: [['..aaaa..', '.aaaaaa.', '.aaaaaa.', 'yyyyyyyy', '.aaaaaa.', '.aaaaaa.', '..aaaa..', '...aa...'], ['..aaaa..', '.aaaaaa.', '.aaaaaa.', 'kkkkkkkk', '.aaaaaa.', '.aaaaaa.', '..aaaa..', '...aa...']]
  };
  function mix(hex, to, k) {
    const c = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = c(hex), b = c(to);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  function refine(rows) {
    const at = (r, x, y) => (r[y] && r[y][x]) || '.', big = [];
    rows.forEach((row, y) => {
      let a = '', b = '';
      for (let x = 0; x < row.length; x++) {
        const p = row[x], u = at(rows, x, y - 1), d = at(rows, x, y + 1), l = at(rows, x - 1, y), r = at(rows, x + 1, y);
        a += l === u && l !== d && u !== r ? u : p; a += u === r && u !== l && r !== d ? r : p;
        b += d === l && d !== r && l !== u ? l : p; b += r === d && r !== u && d !== l ? d : p;
      }
      big.push(a, b);
    });
    return big.map((row, y) => row.split('').map((p, x) => {
      const top = at(big, x, y - 1) === '.', low = at(big, x, y + 1) === '.';
      return p === 'x' ? (top ? 'X' : low ? 'z' : p) : p === 'a' ? (top ? 'A' : low ? 'q' : p) : p;
    }).join(''));
  }
  function defineSprites(S) {
    const def = (n, c, a, scale) => S.define(n, { frames: ART[n].map(refine), scale: scale, pal: { x: c, X: mix(c, '#ffffff', 0.55), z: mix(c, '#0a0420', 0.45), a: a, A: mix(a, '#ffffff', 0.5), q: mix(a, '#0a0420', 0.45), e: '#0c0a1c', y: GOLD, w: '#ffffff', o: ORANGE, s: '#ffffff', k: '#2a1a10' } });
    def('bomber', '#b8c6e0', '#5a6a90', 1.6); def('satellite', '#e0d8ff', '#3f7ad8', 1.6); def('smart', '#ff9a3a', GOLD, 1.3);
    def('balloon', PINK, '#8a93b0', 1.8); def('heavy', '#8a93b0', '#8a93b0', 1.3);
  }

  // ---- waves ----------------------------------------------------------------------
  const COUNT = [12, 15, 18, 12, 16, 14, 17, 10, 13, 16, 19, 12, 14, 16, 18, 14, 17, 19, 22];
  const mult = (g) => Math.min(6, 1 + Math.floor((g.level - 1) / 2));
  const speed = (g) => Math.min(300, 56 + (g.level - 1) * 17);

  /** Write the whole wave down before it starts: who, from where, at what, when. */
  function plan(g, S) {
    const r = g.rng('wave' + g.level), n = g.level, remix = g.rules === 'remix';
    const alive = S.cities.filter((c) => c.up), marks = [];
    while (alive.length && marks.length < 3) marks.push(alive.splice(Math.floor(r() * alive.length), 1)[0].x); // three cities at most
    S.batteries.forEach((b) => marks.push(b.x));
    const total = COUNT[Math.min(n - 1, COUNT.length - 1)] + (remix ? 2 : 0) + Math.min(8, Math.max(0, n - 8));
    S.plan = []; let t = 0.2;
    for (let i = 0; i < total;) {
      const salvo = Math.min(total - i, 2 + Math.floor(r() * 3)); // they come in twos, threes and fours
      for (let j = 0; j < salvo; j++, i++) {
        const q = r(), p = { t: t + j * 0.25, k: 'plain', x: 30 + r() * 740, tx: pick(marks, r) + (r() - 0.5) * 16, split: r() < Math.min(0.42, 0.08 + n * 0.03) ? 170 + r() * 120 : 0, n: 2 + Math.floor(r() * 2), to: [pick(marks, r), pick(marks, r), pick(marks, r)] };
        if (n >= (remix ? 4 : 6) && q < Math.min(0.24, 0.06 + n * 0.014)) p.k = 'smart';
        else if (remix && n > 1 && q > 0.9) p.k = 'heavy';
        else if (remix && n > 2 && q > 0.78) p.k = 'dart';
        if (p.k !== 'plain') p.split = 0;
        S.plan.push(p);
      }
      t += Math.max(1.05, 4.6 - n * 0.27);
    }
    if (n > 1) for (let i = 0; i < Math.min(4, 1 + Math.floor(n / 3)); i++) S.plan.push({ t: 2 + r() * t * 0.8, k: r() < 0.4 ? 'satellite' : 'bomber', s: r() < 0.5 ? 1 : -1, y: 90 + r() * 90, to: [pick(marks, r), pick(marks, r), pick(marks, r), pick(marks, r)] });
    if (remix && n > 1) for (let i = 0; i < 1 + (n > 6 ? 1 : 0); i++) S.plan.push({ t: 1 + r() * t * 0.6, k: 'balloon', x: 120 + r() * 560, to: [pick(marks, r), pick(marks, r), pick(marks, r)] });
    S.plan.sort((a, b) => a.t - b.t);
  }

  function startWave(g) {
    const S = g.state;
    S.mode = 'intro'; S.t = 1.7; S.foes = []; S.shots = []; S.blasts = []; S.flyers = []; S.warns = []; S.plan = []; S.big = null; S.waveT = 0; S.lostT = 0; S.kills = 0; S.zapT = 2;
    S.batteries.forEach((b) => { b.up = true; b.ammo = 10 + 2 * lv(S, 'ammo'); b.low = false; });
    S.cities.forEach((c) => { c.dome = lv(S, 'dome'); });
    if (g.rules === 'remix' && g.level % 5 === 0) {
      const n = g.level / 5, hp = 2 + Math.min(3, n);
      S.big = { n: n, x: 400, y: -150, t: 0, k: 3, phase: 0, hot: 0, dying: 0, open: 0, clamps: [[-72, -44], [72, -44], [-72, 48], [72, 48]].map((o) => ({ ox: o[0], oy: o[1], hp: hp, hot: 0, seen: [] })), bays: [-46, 46].map((o) => ({ ox: o, oy: 6, hp: hp + 1, hot: 0, seen: [] })), core: { ox: 0, oy: 4, hp: 8 + 3 * n, max: 8 + 3 * n, hot: 0, seen: [] } };
      S.big.total = weight(S.big);
      S.banner = { t: 2.4, a: 'THE BIG ONE', b: 'BREAK THE CLAMPS. KEEP IT OFF THE GROUND.' };
      g.audio.play('alarm'); g.music.play('boss');
    } else {
      plan(g, S);
      S.banner = { t: 1.7, a: 'WAVE ' + g.level, b: mult(g) > 1 ? mult(g) + ' X POINTS' : 'DEFEND CITIES' };
      g.audio.play('siren'); g.music.play('stage');
    }
  }

  // ---- things that fall -------------------------------------------------------------
  function foe(S, k, x, y, tx, v, extra) {
    const d = dist(x, y, tx, GROUND);
    const e = Object.assign({ k: k, x0: x, y0: y, x: x, y: y, tx: tx, v: v, vx: (tx - x) / d * v, vy: (GROUND - y) / d * v, split: 0, n: 0, hp: k === 'heavy' ? 2 : 1, hot: 0, seen: [], t: 0, dead: false }, extra);
    S.foes.push(e); return e;
  }
  function launch(g, S, p) {
    const v = speed(g);
    if (p.k === 'bomber' || p.k === 'satellite') S.flyers.push({ k: p.k, x: p.s > 0 ? -30 : W + 30, y: p.y, vx: p.s * (p.k === 'satellite' ? 105 : 80), t: 0, drop: 1.4, to: p.to.slice(), dead: false });
    else if (p.k === 'balloon') S.flyers.push({ k: 'balloon', x: p.x, y: -30, vx: 0, t: 0, to: p.to.slice(), drop: 99, dead: false });
    else if (p.k === 'dart') { S.warns.push({ x: p.x, tx: p.tx, t: 1.1 }); g.audio.play('ping', { x: p.x }); } else foe(S, p.k, p.x, -4, p.tx, p.k === 'heavy' ? v * 0.75 : p.k === 'smart' ? v * 0.85 : v * (0.9 + (p.n - 2) * 0.15), { split: p.split, n: p.n, to: p.to });
  }

  function updateFoes(g, S, dt) {
    const out = !S.big && S.plan.length === 0 && S.shots.length === 0 && S.blasts.length === 0 && S.batteries.every((b) => !b.up || b.ammo <= 0);
    const rush = out || !S.cities.some((c) => c.up) ? 3 : 1; // nothing left to decide, so get on with it
    S.waveT += dt * rush;
    while (S.plan.length && S.plan[0].t <= S.waveT && S.foes.length < 14) launch(g, S, S.plan.shift());
    if (!S.foes.length && !S.flyers.length && !S.warns.length && S.plan.length && S.plan[0].t > S.waveT + 0.8) S.waveT = S.plan[0].t - 0.8;
    S.warns = S.warns.filter((w) => {
      w.t -= dt;
      if (w.t > 0) return true;
      foe(S, 'dart', w.x, -4, w.tx, Math.min(420, speed(g) * 2.4 + 90)); g.audio.play('dart', { x: w.x });
      return false;
    });
    for (const e of S.foes) {
      e.t += dt; e.hot = Math.max(0, e.hot - dt);
      if (e.k === 'smart') steer(S, e, dt);
      e.x += e.vx * dt * rush; e.y += e.vy * dt * rush;
      if (e.split && e.y >= e.split) {
        const n = e.n; e.split = 0; g.audio.play('split', { x: e.x }); g.fx.burst(e.x, e.y, { color: WHITE, count: 8, speed: 90, life: 0.3 });
        for (let i = 0; i < n; i++) foe(S, 'plain', e.x, e.y, e.to[i] + (i - 1) * 9, e.v);
      }
      if (e.y >= GROUND - 12) { e.dead = true; impact(g, S, e.x); }
    }
    for (const f of S.flyers) {
      f.t += dt;
      if (f.k === 'balloon') {
        f.y += 34 * dt * rush; f.x += Math.sin(f.t * 1.3) * 26 * dt;
        if (f.y > 330) { f.dead = true; f.to.forEach((x) => foe(S, 'plain', f.x, f.y, x, speed(g))); g.audio.play('split', { x: f.x }); }
      } else {
        f.x += f.vx * dt * rush; f.drop -= dt * rush;
        if (f.drop <= 0 && f.to.length && f.x > 40 && f.x < 760) { f.drop = Math.max(1, 2.2 - g.level * 0.06); foe(S, 'plain', f.x, f.y + 8, f.to.shift(), speed(g)); }
        if (f.x < -50 || f.x > W + 50) f.dead = true;
      }
    }
    S.foes = S.foes.filter((e) => !e.dead); S.flyers = S.flyers.filter((e) => !e.dead);
  }
  /** Smart bombs head home but lean away from fire. Put one right on the nose. */
  function steer(S, e, dt) {
    const d = dist(e.x, e.y, e.tx, GROUND) || 1;
    let ax = (e.tx - e.x) / d, ay = (GROUND - e.y) / d;
    for (const b of S.blasts) {
      const q = dist(e.x, e.y, b.x, b.y), near = radius(b) + 62;
      if (q < near && q > 0.1) { const f = 3.4 * (1 - q / near) + 0.6; ax += (e.x - b.x) / q * f; ay += (e.y - b.y) / q * f * 0.8; }
    }
    const l = Math.hypot(ax, ay) || 1, k = Math.min(1, dt * 9), v = e.v * (l > 1.2 ? 1.5 : 1);
    e.vx += (ax / l * v - e.vx) * k; e.vy += (Math.max(ay / l, -0.35) * v - e.vy) * k;
    e.x = clamp(e.x, 10, W - 10);
  }

  function impact(g, S, x) {
    const c = S.cities.find((q) => Math.abs(q.x - x) < 40), b = S.batteries.find((q) => Math.abs(q.x - x) < 40);
    boom(S, x, GROUND - 6, 34, null, true);
    if (c && c.up && c.dome > 0) {
      c.dome--; g.audio.play('shield', { x: x }); g.fx.ring(c.x, GROUND - 10, { color: CYAN, r: 70 }); return;
    }
    g.audio.play(c && c.up ? 'cityLost' : 'explode', { x: x });
    g.fx.burst(x, GROUND - 8, { color: [ORANGE, GOLD, RED], count: 18, speed: 230, life: 0.6, angle: -Math.PI / 2, spread: 2.2, gravity: 260 });
    if (c && c.up) {
      c.up = false; c.fire = 1; g.fx.explode(c.x, GROUND - 24, { color: ORANGE, scale: 2.2 }); g.fx.shake(13, 0.5); g.fx.hitstop(0.06); g.fx.flash(RED, 0.15);
      g.fx.text(c.x, GROUND - 70, 'CITY LOST', { color: RED, size: 9, life: 1.4 });
    } else if (b && b.up) { b.up = false; b.ammo = 0; g.fx.explode(b.x, GROUND - 14, { color: CYAN, scale: 1.7 }); g.fx.shake(8, 0.3); } else g.fx.shake(4, 0.2);
  }

  // ---- blasts ------------------------------------------------------------------------
  const GROW = 0.32, FADE = 0.46;
  function boom(S, x, y, R, root, foul) { S.blasts.push({ x: x, y: y, R: R, t: 0, hold: 0.12 * (foul ? 1 : 1 + 0.9 * lv(S, 'burn')), root: root || { n: 0 }, foul: !!foul }); }
  function radius(b) {
    if (b.t < GROW) { const k = b.t / GROW; return b.R * k * (2 - k); }
    const s = b.t - GROW - b.hold;
    return s < 0 ? b.R : b.R * Math.max(0, 1 - s / FADE);
  }
  function points(g, S, n, x, y, root) {
    root.n++;
    const k = mult(g) * (g.rules === 'remix' ? root.n : 1); // Remix: each one in a chain is worth more than the last
    g.addScore(n * k);
    g.fx.text(x, y - 12, n * k, { size: root.n > 2 || n > 25 ? 11 : 8, color: root.n > 2 ? CYAN : GOLD });
    if (root.n === 5) { g.medal('chain'); g.audio.play('coin'); g.fx.text(x, y - 30, 'FIVE!', { color: CYAN, size: 14, life: 1.3 }); }
    if (g.rules === 'remix' && lv(S, 'salvage') && ++S.kills % (7 - 2 * lv(S, 'salvage')) === 0) {
      const b = S.batteries.filter((q) => q.up).sort((a, c) => a.ammo - c.ammo)[0];
      if (b) { b.ammo++; g.fx.text(b.x, GROUND - 50, '+1', { color: LIME, size: 10 }); }
    }
  }
  const blastSize = (S) => 54 * (1 + 0.14 * lv(S, 'blast'));

  function updateBlasts(g, S, dt) {
    for (const b of S.blasts.slice()) {
      b.t += dt;
      const r = radius(b);
      for (const e of S.foes) {
        if (e.dead || e.seen.indexOf(b) >= 0 || dist(e.x, e.y, b.x, b.y) > r + 3) continue;
        e.seen.push(b);
        if (--e.hp > 0) { e.hot = 0.12; g.audio.play('clang', { x: e.x }); g.fx.burst(e.x, e.y, { color: '#8a93b0', count: 10, speed: 140, life: 0.4, gravity: 200 }); continue; }
        e.dead = true;
        points(g, S, e.k === 'smart' ? 125 : e.k === 'heavy' ? 75 : e.k === 'dart' ? 60 : 25, e.x, e.y, b.root);
        if (e.k === 'smart') g.medal('smart');
        boom(S, e.x, e.y, blastSize(S) * 0.62, b.root);
        g.fx.burst(e.x, e.y, { color: [scheme(g).foe, WHITE], count: 12, speed: 190, life: 0.4, streak: true });
        g.audio.play('explode', { x: e.x, rate: 1 + b.root.n * 0.08, vol: 0.7 });
      }
      for (const f of S.flyers) {
        if (f.dead || dist(f.x, f.y, b.x, b.y) > r + (f.k === 'balloon' ? 18 : 12)) continue;
        f.dead = true; points(g, S, f.k === 'balloon' ? 50 : 100, f.x, f.y, b.root);
        if (f.k === 'balloon') { boom(S, f.x, f.y, 128, b.root); g.fx.shake(7, 0.35); g.fx.text(f.x, f.y - 34, 'FUEL!', { color: PINK, size: 12 }); }
        else boom(S, f.x, f.y, blastSize(S) * 0.8, b.root);
        g.fx.explode(f.x, f.y, { color: f.k === 'balloon' ? PINK : GOLD, scale: 1.4 }); g.audio.play('bigExplode', { x: f.x, vol: 0.7 });
      }
      if (S.big && !b.foul) hitBig(g, S, b, r);
    }
    S.blasts = S.blasts.filter((b) => b.t < GROW + b.hold + FADE);
    S.foes = S.foes.filter((e) => !e.dead); S.flyers = S.flyers.filter((e) => !e.dead);
  }

  // ---- your side ------------------------------------------------------------------------
  function fire(g, S) {
    let b = null;
    for (const q of S.batteries) if (q.up && q.ammo > 0 && (!b || Math.abs(q.x - S.cx) < Math.abs(b.x - S.cx))) b = q;
    if (!b) { g.audio.play('empty', { x: S.cx }); return; }
    b.ammo--; b.kick = 1;
    if (b.ammo === 3 && !b.low) { b.low = true; g.audio.play('low', { x: b.x }); }
    const d = Math.max(1, dist(b.x, MUZZLE, S.cx, S.cy)), v = (b.mid ? 760 : 430) * (1 + 0.22 * lv(S, 'speed'));
    S.shots.push({ x0: b.x, y0: MUZZLE, x: b.x, y: MUZZLE, tx: S.cx, ty: S.cy, vx: (S.cx - b.x) / d * v, vy: (S.cy - MUZZLE) / d * v, left: d / v });
    g.audio.play('launch', { x: b.x, rate: b.mid ? 1.2 : 0.95 });
  }
  function updateAim(g, S, dt) {
    const i = g.input, p = i.pointer;
    if (p.pressed || dist(p.x, p.y, S.px, S.py) > 0.5) { if (S.px > -900 || p.pressed) { S.cx = p.x; S.cy = p.y; S.keys = false; } S.px = p.x; S.py = p.y; }
    const dx = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), dy = (i.isDown('down') ? 1 : 0) - (i.isDown('up') ? 1 : 0);
    if (dx || dy) { // a tap nudges, a held key flies
      S.keys = true; S.push = Math.min(1, S.push + dt * 5);
      const v = (260 + 620 * S.push) * dt / (dx && dy ? 1.3 : 1); S.cx += dx * v; S.cy += dy * v;
    } else S.push = 0;
    S.cx = clamp(S.cx, 6, W - 6); S.cy = clamp(S.cy, 12, CEIL);
    if (S.mode === 'active' && (p.pressed || i.pressed('a'))) fire(g, S);
  }
  function updateShots(g, S, dt) {
    S.batteries.forEach((b) => { b.kick = Math.max(0, b.kick - dt * 6); });
    S.shots = S.shots.filter((s) => {
      s.left -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.left > 0) return true;
      boom(S, s.tx, s.ty, blastSize(S)); g.audio.play('burst', { x: s.tx, rate: 0.9 + Math.random() * 0.2 });
      return false;
    });
    const n = lv(S, 'zap');
    if (n && S.mode === 'active' && (S.zapT -= dt) <= 0) { // the rooftop gun picks its own targets
      const e = S.foes.filter((q) => q.y > 190 && q.y < 480 && q.k !== 'heavy').sort((a, b) => b.y - a.y)[0];
      if (e) { S.zapT = 5.4 - 1.3 * n; S.zaps.push({ x: e.x, y: e.y, t: 0.22 }); boom(S, e.x, e.y, 26); g.audio.play('laser', { x: e.x, rate: 1.5 }); }
    }
    S.zaps = S.zaps.filter((z) => (z.t -= dt) > 0);
  }

  // ---- upgrades ---------------------------------------------------------------------------
  const UPS = {
    blast: ['WIDER BLAST', 'EVERY SHOT BURNS', '14 PERCENT WIDER', 4, ORANGE], ammo: ['MORE MISSILES', 'TWO EXTRA IN', 'EVERY BATTERY', 4, CYAN],
    speed: ['HOTTER FUEL', 'MISSILES FLY', '22 PERCENT FASTER', 3, GOLD], burn: ['LONG BURN', 'BLASTS HANG IN', 'THE AIR LONGER', 3, RED],
    dome: ['GLASS DOMES', 'EACH CITY SHRUGS', 'OFF ONE HIT A WAVE', 2, VIOLET], zap: ['ROOFTOP GUN', 'SHOOTS ONE DOWN', 'EVERY FEW SECONDS', 3, LIME],
    salvage: ['SALVAGE', 'KILLS PAY BACK', 'SPARE MISSILES', 2, PINK], city: ['REBUILD', 'ONE LOST CITY', 'COMES BACK TODAY', 99, WHITE]
  };
  const lv = (S, k) => S.up[k] || 0;
  function openShop(g, S) {
    const r = g.rng('shop' + g.level), all = Object.keys(UPS).filter((k) => k !== 'city' && lv(S, k) < UPS[k][3]);
    S.offer = [];
    while (S.offer.length < 3 && all.length) S.offer.push(all.splice(Math.floor(r() * all.length), 1)[0]);
    if (S.cities.some((c) => !c.up)) S.offer[2] = 'city';
    S.mode = 'shop'; S.t = 0; S.at = 1; S.taken = -1; S.banner.t = 0;
  }
  const cardX = (i) => 172 + i * 228;
  function updateShop(g, S, dt) {
    const i = g.input, p = i.pointer, n = S.offer.length;
    S.t += dt;
    if (S.taken >= 0) { if ((S.takeT -= dt) <= 0) { g.setLevel(g.level + 1); startWave(g); } return; }
    if (i.pressed('left')) { S.at = (S.at + n - 1) % n; g.audio.play('click'); }
    if (i.pressed('right')) { S.at = (S.at + 1) % n; g.audio.play('click'); }
    const over = S.offer.findIndex((_, k) => Math.abs(p.x - cardX(k)) < 102 && p.y > 170 && p.y < 420), moved = dist(p.x, p.y, S.px, S.py) > 0.5;
    if (over >= 0 && over !== S.at && (moved || p.pressed)) { S.at = over; g.audio.play('click'); }
    S.px = p.x; S.py = p.y;
    if (S.t < 0.45) return; // a moment, so nobody buys by accident
    if (i.pressed('a') || (p.pressed && over >= 0) || S.t > 15) {
      const k = S.offer[S.at];
      if (k === 'city') { const c = S.cities.filter((q) => !q.up); if (c.length) raise(g, pick(c, g.rng('raise' + g.level))); } else S.up[k] = lv(S, k) + 1;
      S.taken = S.at; S.takeT = 0.7; g.audio.play('powerup', { x: cardX(S.at) }); g.fx.ring(cardX(S.at), 295, { color: UPS[k][4], r: 170, life: 0.5, width: 5 });
    }
  }
  function raise(g, c) { c.up = true; c.fire = 0; c.rise = 0; g.audio.play('rebuild', { x: c.x }); g.fx.ring(c.x, GROUND - 20, { color: LIME, r: 80, life: 0.6 }); g.fx.text(c.x, GROUND - 74, 'REBUILT', { color: LIME, size: 9, life: 1.4 }); }

  // ---- end of a wave: count what is left ---------------------------------------------------
  function updateTally(g, S, dt) {
    if ((S.t -= dt) > 0) return;
    const b = S.batteries.find((q) => q.up && q.ammo > 0);
    if (b) { b.ammo--; S.sumA++; g.addScore(5 * mult(g)); g.audio.play('tick', { x: b.x, rate: 1 + S.sumA * 0.012 }); S.t = 0.045; return; }
    const c = S.cities.find((q) => q.up && !q.paid);
    if (c) { c.paid = true; S.sumC++; g.addScore(100 * mult(g)); g.audio.play('coin', { x: c.x, rate: 0.8 + S.sumC * 0.07 }); g.fx.ring(c.x, GROUND - 20, { color: GOLD, r: 50 }); S.t = 0.26; return; }
    if (!S.rested) { S.rested = true; S.t = 0.8; return; }
    const lost = S.cities.filter((q) => !q.up);
    if (lost.length && g.lives > 0) { g.setLives(g.lives - 1); raise(g, pick(lost, g.rng('raise' + g.level))); S.t = 0.7; return; }
    S.cities.forEach((q) => { q.paid = false; });
    if (lost.length === 6) { theEnd(g, S); return; }
    if (g.level >= 5 && S.sumC === 6) g.medal('six');
    if (g.rules === 'remix') openShop(g, S); else { g.setLevel(g.level + 1); startWave(g); }
  }
  function theEnd(g, S) { S.mode = 'end'; S.t = 0; g.audio.play('theEnd'); g.music.stop(); g.fx.shake(18, 1.4); }

  // ---- the big one --------------------------------------------------------------------------
  const weight = (b) => b.clamps.concat(b.bays).reduce((a, q) => a + Math.max(0, q.hp), 0) + Math.max(0, b.core.hp);
  function soft(b) { return b.phase === 0 ? b.clamps.filter((q) => q.hp > 0) : b.phase === 1 ? b.bays.filter((q) => q.hp > 0 && b.open > 0.6) : [b.core]; }
  function hitBig(g, S, blast, r) {
    const b = S.big;
    if (b.dying > 0 || b.y < 40) return;
    for (const q of soft(b)) {
      const x = b.x + q.ox, y = b.y + q.oy;
      if (q.seen.indexOf(blast) >= 0 || dist(x, y, blast.x, blast.y) > r * 0.9 + (b.phase === 2 ? 20 : 12)) continue;
      q.seen.push(blast); q.seen = q.seen.slice(-12); q.hp--; q.hot = 0.14; b.y = Math.max(132, b.y - 7); // every hit shoves it back up
      g.audio.play('clang', { x: x }); g.audio.play('hit', { x: x }); g.addScore(50 * mult(g)); g.fx.shake(4, 0.15);
      g.fx.burst(x, y, { color: [GOLD, WHITE], count: 9, speed: 190, life: 0.35, streak: true });
      if (q.hp > 0) continue;
      g.fx.explode(x, y, { color: ORANGE, scale: 2 }); g.audio.play('bigExplode', { x: x }); g.fx.hitstop(0.07); g.fx.shake(9, 0.35);
      if (b.phase === 0 && b.clamps.every((c) => c.hp <= 0)) { b.phase = 1; b.k = 1.4; S.banner = { t: 1.6, a: 'THE DOORS OPEN', b: 'HIT THEM WHILE THEY GLOW' }; } else if (b.phase === 1 && b.bays.every((c) => c.hp <= 0)) { b.phase = 2; b.k = 1.6; S.banner = { t: 1.6, a: 'IT IS FALLING', b: 'HIT THE FUSE. PUSH IT BACK.' }; g.audio.play('alarm'); } else if (b.phase === 2) {
        b.dying = 2.4; S.foes.forEach((e) => { e.dead = true; boom(S, e.x, e.y, 30); }); S.warns = []; g.music.stop(); g.fx.hitstop(0.15);
      }
    }
  }
  function updateBig(g, S, dt) {
    const b = S.big, r = g.rng('big' + g.level), v = Math.min(170, 74 + g.level * 5), marks = () => pick(S.cities.concat(S.batteries), r).x;
    b.t += dt; b.clamps.concat(b.bays, b.core).forEach((q) => { q.hot = Math.max(0, q.hot - dt); });
    if (b.dying > 0) {
      const was = Math.floor(b.dying * 8);
      b.dying -= dt; b.y -= 10 * dt;
      if (Math.floor(b.dying * 8) !== was) { const x = b.x + (Math.random() - 0.5) * 170, y = b.y + (Math.random() - 0.5) * 170; g.fx.explode(x, y, { color: pick([ORANGE, RED, GOLD], Math.random), scale: 1.5 }); g.audio.play('explode', { x: x, rate: 0.6 + Math.random() * 0.5 }); }
      if (b.dying <= 0) {
        g.fx.explode(b.x, b.y, { color: ORANGE, scale: 5 }); g.fx.ring(b.x, b.y, { color: WHITE, r: 520, life: 1.2, width: 10 }); g.fx.flash('#ffffff', 0.5); g.fx.shake(20, 1); g.audio.play('theEnd', { rate: 1.6 });
        const n = 3000 * b.n; g.addScore(n); g.fx.text(b.x, b.y, n, { size: 22, life: 1.8 }); g.medal('boss');
        S.big = null; S.banner = { t: 1.8, a: 'NOT TODAY', b: '' };
      }
      return;
    }
    if (b.y < 132) { b.y = Math.min(132, b.y + 85 * dt); return; }
    b.x = 400 + Math.sin(b.t * 0.42) * 120;
    b.y += (b.phase === 2 ? 11 : 4.6) * (1 + 0.12 * (b.n - 1)) * dt;
    // It would not be fair with ten missiles, so the crews keep loading.
    S.reload -= dt;
    if (S.reload <= 0) { S.reload = 0.75; S.batteries.forEach((q) => { if (!q.up && (q.fix = (q.fix || 0) + 1) > 8) { q.up = true; q.fix = 0; } if (q.up) q.ammo = Math.min(10 + 2 * lv(S, 'ammo'), q.ammo + 1); }); }
    b.k -= dt;
    if (b.phase === 1) { // the doors glow, open, let go, and close
      const c = b.t % 5.2; b.open = clamp(Math.min(c / 0.5, (3.4 - c) / 0.4), 0, 1);
      if (c > 1.1 && b.k <= 0) { b.k = 5.2 - c + 1.1; b.bays.forEach((q) => { if (q.hp > 0) for (let i = 0; i < 2; i++) foe(S, 'plain', b.x + q.ox, b.y + 30, marks(), v); }); g.audio.play('split', { x: b.x }); }
    } else if (b.k <= 0 && S.foes.length < 6) {
      b.k = b.phase === 2 ? 1.9 : 2.3;
      if (b.phase === 2 && r() < 0.5) { const x = marks(); S.warns.push({ x: x + (r() - 0.5) * 200, tx: x, t: 1.1 }); g.audio.play('ping', { x: x }); } else foe(S, r() < 0.25 ? 'heavy' : 'plain', b.x, b.y + 84, marks(), v, r() < 0.3 ? { split: b.y + 150, n: 2, to: [marks(), marks()] } : {});
    }
    if (b.y > 420) { // it landed. That is that.
      S.big = null; S.warns = []; S.foes = []; g.fx.flash('#ffffff', 0.8); g.fx.shake(22, 1.2); g.audio.play('theEnd');
      S.cities.forEach((c) => { c.up = false; c.fire = 1; g.fx.explode(c.x, GROUND - 20, { color: ORANGE, scale: 2 }); });
      S.batteries.forEach((q) => { q.up = false; q.ammo = 0; });
      S.banner = { t: 1.8, a: 'IT LANDED', b: '' };
    }
  }

  // ---- autopilot ----------------------------------------------------------------------------
  /** Where a missile fired now from the right battery would meet a falling thing. */
  function meet(S, x, y, vx, vy) {
    for (let t = 0.25; t < 3; t += 0.07) {
      const px = x + vx * t, py = y + vy * t;
      if (py > CEIL) return null;
      let b = null;
      for (const q of S.batteries) if (q.up && q.ammo > 0 && (!b || Math.abs(q.x - px) < Math.abs(b.x - px))) b = q;
      if (!b) return null;
      if (dist(b.x, MUZZLE, px, py) / ((b.mid ? 760 : 430) * (1 + 0.22 * lv(S, 'speed'))) + 0.17 <= t) return { x: clamp(px, 8, 792), y: py, t: t };
    }
    return null;
  }
  function autopilot(g, out) {
    const S = g.state, m = S.bot;
    out.pointer = { x: m.x, y: m.y, down: false };
    if (S.mode === 'shop') { // rebuild if it must, otherwise whatever it has least of
      const want = S.offer.indexOf('city') >= 0 ? S.offer.indexOf('city') : S.offer.reduce((a, k, i) => (lv(S, k) < lv(S, S.offer[a]) ? i : a), 0);
      if (S.t > 1.2 && Math.floor(S.t * 5) % 2) { if (want === S.at) out.a = true; else out.right = true; }
      return;
    }
    if (S.mode !== 'active' || g.time < m.next) return;
    const c = [];
    const add = (o, x, y, vx, vy, worth) => {
      if ((o.claim || 0) > g.time || y < 40) return;
      const p = meet(S, x, y, vx, vy);
      if (p) c.push({ o: o, p: p, w: worth });
    };
    const spare = S.batteries.reduce((a, b) => a + b.ammo, 0) - S.foes.length - S.plan.length * 1.1;
    for (const e of S.foes) {
      if (e.y < (spare > 4 ? 90 : 170)) continue;
      const home = S.cities.some((q) => q.up && Math.abs(q.x - e.tx) < 42) || S.batteries.some((q) => q.up && Math.abs(q.x - e.tx) < 42);
      add(e, e.x, e.y, e.vx, e.vy, (home || e.split ? 40 : spare > 0 ? 4 : -30) + e.y * 0.12 + (e.k === 'dart' ? 40 : 0));
    }
    for (const f of S.flyers) if (f.x > 30 && f.x < 770) add(f, f.x, f.y, f.k === 'balloon' ? 0 : f.vx, f.k === 'balloon' ? 34 : 0, spare > 2 ? 30 : 6);
    if (S.big && S.big.dying <= 0 && S.big.y > 60) for (const q of soft(S.big)) add(q, S.big.x + q.ox, S.big.y + q.oy, 0, 0, 34);
    c.sort((a, b) => b.w - a.w);
    if (!c.length || c[0].w < 0) return;
    const best = c[0], near = c.filter((q) => dist(q.p.x, q.p.y, best.p.x, best.p.y) < 40 && Math.abs(q.p.t - best.p.t) < 0.3);
    near.forEach((q) => { q.o.claim = g.time + q.p.t + 0.35; });
    // Hands are not perfect, not even these.
    m.x = clamp(near.reduce((a, q) => a + q.p.x, 0) / near.length + (Math.random() - 0.5) * 44, 8, 792);
    m.y = clamp(near.reduce((a, q) => a + q.p.y, 0) / near.length + (Math.random() - 0.5) * 44, 20, CEIL);
    m.next = g.time + 0.34;
    out.pointer = { x: m.x, y: m.y, down: false }; out.a = true;
  }

  // ---- drawing ---------------------------------------------------------------------------------
  function seeded(n) { let a = n * 7919 + 17; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
  /** One of six skylines, windows and all. Ruins use the same plot, minus most of it. */
  function skyline(g, i, ruin) {
    return g.draw.layer('cd-' + (ruin ? 'ruin' : 'city') + i, 172, 140, (c) => {
      const r = seeded(i + 3); c.scale(2, 2);
      for (let layer = 0; layer < 2; layer++) {
        let x = layer ? 3 : 7;
        while (x < (layer ? 80 : 74)) {
          const w = 7 + Math.floor(r() * 7), mid = 1 - Math.abs(x + w / 2 - 43) / 46, tall = Math.floor((layer ? 10 : 20) + mid * (layer ? 24 : 34) * (0.5 + r() * 0.6)), kind = r();
          const h = ruin ? Math.max(3, Math.floor(tall * (0.2 + r() * 0.4))) : tall, y = 68 - h;
          c.fillStyle = ruin ? (layer ? '#2a2028' : '#1c161e') : layer ? '#27355c' : '#18213f';
          c.fillRect(x, y, w, h);
          if (ruin) { c.clearRect(x + 1 + r() * (w - 4), y - 1, 2 + r() * 3, 3 + r() * 3); x += w + 1; continue; }
          c.fillStyle = layer ? '#6f88c8' : '#3b4c82'; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h);
          if (kind < 0.25) { c.fillRect(x + w / 2 - 0.5, y - 8, 1, 8); c.fillStyle = RED; c.fillRect(x + w / 2 - 1, y - 9, 2, 2); } else if (kind < 0.45) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 2, y - 6); c.lineTo(x + w, y); c.fill(); } else if (kind < 0.6) { c.beginPath(); c.arc(x + w / 2, y, w / 2 - 1, Math.PI, 0); c.fill(); }
          for (let wy = y + 3; wy < 65; wy += 3) for (let wx = x + 2; wx < x + w - 2; wx += 3) {
            const q = r(); c.fillStyle = q < 0.5 ? '#ffd97a' : q < 0.6 ? '#8ff0ff' : q < 0.66 ? '#ff9ad8' : '#101a36'; c.fillRect(wx, wy, 1.6, 1.6);
          }
          x += w + (layer ? Math.floor(r() * 3) : 0);
        }
      }
    });
  }
  function backdrop(g) {
    const n = SCHEMES.indexOf(scheme(g)), q = SCHEMES[n];
    return g.draw.layer('cd-sky' + n, W, H, (c) => {
      const s = c.createLinearGradient(0, 0, 0, GROUND), R = Math.random;
      s.addColorStop(0, q.top); s.addColorStop(0.55, q.mid); s.addColorStop(1, q.low); c.fillStyle = s; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 150; i++) { c.globalAlpha = 0.08 + R() * 0.4; c.fillStyle = WHITE; const k = R() < 0.1 ? 2 : 1; c.fillRect(R() * W, R() * 420, k, k); }
      for (let i = 0; i < 7; i++) { // haze low on the horizon
        const x = R() * W, y = 430 + R() * 90, r = 90 + R() * 130, z = c.createRadialGradient(x, y, 0, x, y, r);
        z.addColorStop(0, q.low); z.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.35; c.fillStyle = z; c.fillRect(0, 300, W, 300);
      }
      c.globalAlpha = 1; c.fillStyle = mix(q.land, q.low, 0.45); // far mountains
      const p = R() * 9; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, 512 - 26 * Math.abs(Math.sin(x * 0.011 + p)) - 12 * Math.abs(Math.sin(x * 0.037 + p))); c.lineTo(W, H); c.fill();
      const top = (x) => { let y = GROUND; [0, 4, 8].forEach((b) => { const d = Math.abs(x - slot(b)); y = Math.min(y, d < 22 ? 522 : d < 48 ? 522 + (d - 22) * (GROUND - 522) / 26 : GROUND); }); return y; };
      const l = c.createLinearGradient(0, 520, 0, H); l.addColorStop(0, mix(q.land, q.rim, 0.16)); l.addColorStop(1, '#050408');
      c.fillStyle = l; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 2) c.lineTo(x, top(x)); c.lineTo(W, H); c.fill();
      c.strokeStyle = q.rim; c.globalAlpha = 0.75; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 2) c.lineTo(x, top(x)); c.stroke();
      c.globalAlpha = 0.3; c.fillStyle = '#000'; for (let i = 0; i < 160; i++) c.fillRect(R() * W, 556 + R() * 44, 2 + R() * 8, 1);
      c.globalAlpha = 1;
    });
  }
  function bigShell(g) {
    return g.draw.layer('cd-big', 260, 340, (c) => {
      c.translate(130, 180);
      c.fillStyle = '#3a4058'; [[-1, 1], [1, 1]].forEach((s) => { c.beginPath(); c.moveTo(s[0] * 40, -80); c.lineTo(s[0] * 104, -160); c.lineTo(s[0] * 104, -96); c.lineTo(s[0] * 70, -50); c.fill(); }); // fins
      c.fillStyle = '#50587a'; c.fillRect(-26, -168, 52, 90); c.fillStyle = '#2a3048'; c.fillRect(-26, -150, 52, 8); c.fillRect(-26, -124, 52, 8);
      const m = c.createRadialGradient(-34, -40, 10, 0, 0, 108); m.addColorStop(0, '#9aa6c8'); m.addColorStop(0.45, '#4d5878'); m.addColorStop(1, '#161a2c');
      c.fillStyle = m; c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.clip();
      c.fillStyle = '#d8a01c'; c.fillRect(-100, -84, 200, 18); c.fillStyle = '#17130a'; for (let x = -120; x < 120; x += 28) { c.beginPath(); c.moveTo(x, -66); c.lineTo(x + 14, -66); c.lineTo(x + 28, -84); c.lineTo(x + 14, -84); c.fill(); }
      c.strokeStyle = 'rgba(10,12,24,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-100, 0); c.lineTo(100, 0); c.moveTo(0, -66); c.lineTo(0, 100); c.stroke();
      c.beginPath(); c.ellipse(0, 0, 62, 100, 0, 0, TAU); c.stroke();
      c.fillStyle = '#c4d0f0'; c.globalAlpha = 0.6; for (let a = 0; a < 24; a++) { c.beginPath(); c.arc(Math.cos(a * TAU / 24) * 92, Math.sin(a * TAU / 24) * 92, 2.4, 0, TAU); c.fill(); }
      c.restore(); c.strokeStyle = '#b8c6ea'; c.lineWidth = 2; c.globalAlpha = 0.7; c.beginPath(); c.arc(0, 0, 99, 2.7, 5.2); c.stroke();
    });
  }
  const glowDot = (g, ctx, x, y, r, c, k) => { g.draw.halo(ctx, x, y, r * 4, c, k); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, TAU); ctx.fill(); };
  function drawBig(g, ctx, S) {
    const b = S.big, jit = b.dying > 0 ? (Math.random() - 0.5) * 9 : 0, x = b.x + jit;
    g.draw.halo(ctx, b.x, b.y - 150, 60 + Math.random() * 14, ORANGE, 0.9); g.draw.halo(ctx, b.x, b.y, 170, b.phase === 2 ? RED : '#5a6aa8', 0.35);
    ctx.drawImage(bigShell(g), x - 130, b.y - 180);
    b.clamps.forEach((q) => {
      const cx = x + q.ox, cy = b.y + q.oy;
      if (q.hp <= 0) { ctx.fillStyle = '#0a0810'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.fill(); return; }
      ctx.fillStyle = '#12142a'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, TAU); ctx.fill(); glowDot(g, ctx, cx, cy, 11 + Math.sin(S.clock * 7) * 1.2, q.hot > 0 ? '#ffffff' : ORANGE, 0.7);
    });
    b.bays.forEach((q) => {
      const cx = x + q.ox, cy = b.y + q.oy, o = b.phase === 1 ? b.open : b.phase === 2 ? 1 : 0;
      if (b.phase < 1) return;
      ctx.fillStyle = '#08060c'; ctx.fillRect(cx - 17, cy - 26, 34, 52);
      if (q.hp > 0 && o > 0) { g.draw.halo(ctx, cx, cy, 52 * o, RED, 0.9); ctx.fillStyle = q.hot > 0 ? '#fff' : RED; ctx.fillRect(cx - 9 * o, cy - 18, 18 * o, 36); ctx.fillStyle = '#ffd0c0'; ctx.fillRect(cx - 3 * o, cy - 14, 6 * o, 28); }
      if (q.hp > 0) { ctx.fillStyle = '#7f8cb4'; ctx.fillRect(cx - 17, cy - 26, 17 * (1 - o), 52); ctx.fillRect(cx + 17 * o, cy - 26, 17 * (1 - o), 52); if (b.t % 5.2 > 4.4) g.draw.halo(ctx, cx, cy, 40, RED, 0.4 + 0.4 * Math.sin(S.clock * 30)); }
    });
    if (b.phase === 2) { ctx.fillStyle = '#08060c'; ctx.beginPath(); ctx.arc(x, b.y + 4, 30, 0, TAU); ctx.fill(); glowDot(g, ctx, x, b.y + 4, 19 + Math.sin(S.clock * 12) * 2, b.core.hot > 0 ? '#ffffff' : RED, 0.8); }
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 18, 300, 7); ctx.fillStyle = ORANGE; ctx.fillRect(250, 18, 300 * clamp(weight(b) / b.total, 0, 1), 7);
    if (b.y > 290 && b.dying <= 0 && Math.floor(S.clock * 5) % 2) g.draw.text(ctx, 'TOO LOW', 400, 48, { size: 12, color: RED, align: 'center' });
  }

  function drawCity(g, ctx, S, c, i) {
    const y = GROUND - 66;
    if (c.up) {
      g.draw.halo(ctx, c.x, GROUND - 18, 54, '#ffb84a', S.mode === 'tally' && c.paid ? 0.8 : 0.3);
      const k = Math.min(1, c.rise); ctx.save(); ctx.beginPath(); ctx.rect(c.x - 43, y - 4, 86, 70); ctx.clip();
      ctx.drawImage(skyline(g, i), c.x - 43, y + (1 - k) * 66, 86, 70); ctx.restore();
      for (let n = 0; n < 3; n++) { const s = Math.sin(S.clock * (0.7 + n * 0.3) + i * 2 + n * 4); if (s > 0.4) g.draw.halo(ctx, c.x - 22 + n * 20, GROUND - 14 - n * 7 % 18, 5, '#fff2b0', s); }
      if (c.dome > 0) { ctx.strokeStyle = VIOLET; ctx.lineWidth = c.dome * 1.5; ctx.globalAlpha = 0.5 + 0.15 * Math.sin(S.clock * 4 + i); ctx.beginPath(); ctx.ellipse(c.x, GROUND, 43, 58, 0, Math.PI, TAU); ctx.stroke(); ctx.globalAlpha = 0.07; ctx.fillStyle = VIOLET; ctx.fill(); ctx.globalAlpha = 1; }
    } else {
      ctx.drawImage(skyline(g, i, true), c.x - 43, y, 86, 70);
      const f = 0.35 + 0.65 * c.fire;
      for (let n = 0; n < 4; n++) {
        const a = S.clock * (5 + n) + n * 2 + i, x = c.x - 24 + n * 16 + Math.sin(a) * 2, h = (21 + Math.sin(a * 1.7) * 7) * f;
        g.draw.halo(ctx, x, GROUND - 6 - h / 2, h * 1.5, ORANGE, 0.6);
        ctx.fillStyle = ORANGE; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(x - 6 * f, GROUND - 3); ctx.quadraticCurveTo(x - 6 * f, GROUND - h * 0.6, x + Math.sin(a) * 2, GROUND - 3 - h); ctx.quadraticCurveTo(x + 6 * f, GROUND - h * 0.6, x + 6 * f, GROUND - 3); ctx.fill();
        ctx.fillStyle = GOLD; ctx.fillRect(x - 1.2, GROUND - 3 - h * 0.45, 2.4, h * 0.45);
        const s = (S.clock * 0.35 + n * 0.27) % 1; ctx.fillStyle = '#2c2630'; ctx.globalAlpha = 0.4 * (1 - s); ctx.beginPath(); ctx.arc(x + s * 14, GROUND - 18 - s * 62, 5 + s * 11, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
  }
  function drawBattery(g, ctx, S, b) {
    const own = scheme(g).own;
    if (!b.up) { ctx.fillStyle = '#0a0810'; ctx.beginPath(); ctx.ellipse(b.x, 526, 24, 7, 0, 0, TAU); ctx.fill(); g.draw.halo(ctx, b.x, 522, 24 + Math.random() * 6, ORANGE, 0.4); g.draw.text(ctx, 'OUT', b.x, 566, { size: 8, color: RED, align: 'center' }); return; }
    const a = clamp(Math.atan2(S.cy - 516, S.cx - b.x), -Math.PI + 0.15, -0.15);
    ctx.save(); ctx.translate(b.x, 516); ctx.rotate(a); ctx.fillStyle = mix(own, '#0a0a20', 0.35); ctx.fillRect(4 - b.kick * 5, -4, 20, 8); ctx.fillStyle = own; ctx.fillRect(4 - b.kick * 5, -4, 20, 2.5); ctx.restore();
    g.draw.halo(ctx, b.x, 516, 26, own, 0.35 + b.kick * 0.5);
    ctx.fillStyle = mix(own, '#0a0a20', 0.55); ctx.beginPath(); ctx.arc(b.x, 522, 13, Math.PI, 0); ctx.fill(); ctx.strokeStyle = own; ctx.lineWidth = 1.5; ctx.stroke();
    let n = b.ammo; // the stack: one, two, three, four, as it always was
    for (let row = 1; n > 0 && row < 7; row++) for (let i = 0; i < row && n > 0; i++, n--) { const x = b.x + (i - (row - 1) / 2) * 9, y = 528 + row * 10; ctx.fillStyle = own; ctx.fillRect(x - 1.5, y, 3, 6); ctx.fillStyle = '#fff'; ctx.fillRect(x - 0.5, y - 2, 1, 4); ctx.fillStyle = RED; ctx.fillRect(x - 2.5, y + 5, 5, 1.5); }
    if (b.ammo <= 3 && S.mode === 'active' && Math.floor(S.clock * 4) % 2) g.draw.text(ctx, b.ammo ? 'LOW' : 'EMPTY', b.x, 594, { size: 7, color: RED, align: 'center' });
  }

  function drawShop(g, ctx, S) {
    ctx.fillStyle = 'rgba(4,4,12,.72)'; ctx.fillRect(0, 0, W, H);
    g.draw.text(ctx, 'PICK ONE', 400, 112, { size: 22, color: GOLD, align: 'center', glow: true });
    g.draw.text(ctx, 'THE CREW CAN BUILD ONE THING BEFORE WAVE ' + (g.level + 1), 400, 140, { size: 8, color: WHITE, align: 'center' });
    S.offer.forEach((k, i) => {
      const u = UPS[k], on = S.at === i, x = cardX(i), gone = S.taken >= 0 && S.taken !== i;
      ctx.globalAlpha = gone ? 0.25 : 1;
      if (on) g.draw.halo(ctx, x, 295, 190, u[4], 0.4 + 0.1 * Math.sin(S.clock * 6));
      ctx.fillStyle = on ? '#171a30' : '#0c0d18'; ctx.fillRect(x - 100, 170, 200, 250); ctx.strokeStyle = on ? u[4] : '#3a3f58'; ctx.lineWidth = on ? 4 : 2; ctx.strokeRect(x - 100, 170, 200, 250);
      icon(g, ctx, k, x, 238, u[4], S.clock);
      g.draw.text(ctx, u[0], x, 318, { size: 11, color: on ? '#fff' : u[4], align: 'center' });
      g.draw.text(ctx, u[1], x, 346, { size: 8, color: '#b8c6e0', align: 'center' }); g.draw.text(ctx, u[2], x, 362, { size: 8, color: '#b8c6e0', align: 'center' });
      if (k !== 'city') for (let n = 0; n < u[3]; n++) { ctx.fillStyle = n < lv(S, k) ? u[4] : n === lv(S, k) && on && Math.floor(S.clock * 4) % 2 ? '#fff' : '#2a2f48'; ctx.fillRect(x - u[3] * 9 + n * 18 + 2, 388, 14, 8); }
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(300, 446, 200, 4); ctx.fillStyle = GOLD; ctx.fillRect(300, 446, 200 * clamp(1 - S.t / 15, 0, 1), 4);
    g.draw.text(ctx, 'LEFT / RIGHT AND FIRE, OR TAP A CARD', 400, 474, { size: 8, color: '#8a93b0', align: 'center' });
  }
  function icon(g, ctx, k, x, y, c, t) {
    ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 3;
    const arc = (r, a, b) => { ctx.beginPath(); ctx.arc(x, y, r, a || 0, b == null ? TAU : b); ctx.stroke(); }, rocket = (px, py, s) => { ctx.beginPath(); ctx.moveTo(px, py - 20 * s); ctx.quadraticCurveTo(px + 9 * s, py - 8 * s, px + 7 * s, py + 12 * s); ctx.lineTo(px - 7 * s, py + 12 * s); ctx.quadraticCurveTo(px - 9 * s, py - 8 * s, px, py - 20 * s); ctx.fill(); ctx.fillRect(px - 12 * s, py + 6 * s, 24 * s, 6 * s); };
    if (k === 'blast') { g.draw.halo(ctx, x, y, 48, c, 0.8); arc(18 + Math.sin(t * 5) * 3); arc(34); } else if (k === 'ammo') { rocket(x - 24, y + 4, 0.9); rocket(x, y - 4, 1.2); rocket(x + 24, y + 4, 0.9); } else if (k === 'speed') { rocket(x, y - 10, 1.3); g.draw.halo(ctx, x, y + 20, 26 + Math.random() * 6, ORANGE, 1); ctx.fillRect(x - 2, y + 12, 4, 22); ctx.fillRect(x - 10, y + 12, 3, 12); ctx.fillRect(x + 7, y + 12, 3, 12); } else if (k === 'burn') { g.draw.halo(ctx, x, y, 44, c, 0.7); arc(28); ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y); ctx.lineTo(x + 12, y + 8); ctx.stroke(); } else if (k === 'dome') { ctx.beginPath(); ctx.arc(x, y + 20, 40, Math.PI, 0); ctx.stroke(); ctx.globalAlpha *= 0.25; ctx.fill(); ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 4); ctx.fillStyle = '#8fa2d8'; [[-18, 16], [-6, 28], [8, 20]].forEach((q) => ctx.fillRect(x + q[0], y + 20 - q[1], 10, q[1])); } else if (k === 'zap') { ctx.fillRect(x - 26, y + 14, 34, 16); ctx.save(); ctx.translate(x - 8, y + 12); ctx.rotate(-0.7); ctx.fillRect(0, -5, 34, 10); ctx.restore(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 20, y - 12); ctx.lineTo(x + 38, y - 28); ctx.stroke(); g.draw.halo(ctx, x + 38, y - 28, 20, c, 1); } else if (k === 'salvage') { rocket(x, y, 1.1); ctx.beginPath(); ctx.arc(x, y, 34, 0.4, 5.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 8, y - 34); ctx.lineTo(x + 26, y - 32); ctx.lineTo(x + 16, y - 18); ctx.fill(); } else ctx.drawImage(skyline(g, 2), x - 56, y - 46, 112, 91);
  }

  // ---- boot ----------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'city-defense',
    hud: ['level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right', 'up', 'down'], 'Aim, or use the mouse'], ['a', 'Fire, or click']],
    sounds: {
      siren: [['triangle', 260, 620, 0, 0.8, 0.14], ['triangle', 620, 260, 0.8, 0.8, 0.14]],
      launch: [['noise', 1400, 'bandpass', 0, 0.3, 0.16], ['sawtooth', 160, 620, 0, 0.26, 0.07]],
      burst: [['noise', 900, 'lowpass', 0, 0.5, 0.3], ['sine', 130, 45, 0, 0.45, 0.26]],
      split: [['square', 520, 1040, 0, 0.08, 0.07], ['square', 660, 1320, 0.06, 0.08, 0.07]],
      cityLost: [['noise', 600, 'lowpass', 0, 1.1, 0.5], ['sine', 80, 24, 0, 1, 0.45], ['sawtooth', 300, 60, 0, 0.7, 0.12]],
      shield: [['sine', 900, 1500, 0, 0.3, 0.16], ['triangle', 1350, 700, 0.05, 0.3, 0.12]],
      empty: [['square', 170, 140, 0, 0.07, 0.1]], low: [['square', 740, 740, 0, 0.07, 0.09], ['square', 740, 740, 0.12, 0.07, 0.09], ['square', 740, 740, 0.24, 0.07, 0.09]],
      tick: [['square', 900, 900, 0, 0.025, 0.07]], ping: [['sine', 1600, 1600, 0, 0.12, 0.12], ['sine', 1600, 1600, 0.2, 0.12, 0.12]],
      dart: [['sawtooth', 1800, 200, 0, 0.5, 0.07]], clang: [['square', 1250, 1050, 0, 0.05, 0.06], ['triangle', 1900, 1700, 0, 0.12, 0.1]],
      rebuild: [['triangle', 262, 262, 0, 0.12, 0.18], ['triangle', 330, 330, 0.1, 0.12, 0.18], ['triangle', 392, 392, 0.2, 0.12, 0.18], ['triangle', 523, 523, 0.3, 0.3, 0.2]],
      theEnd: [['noise', 500, 'lowpass', 0, 2.4, 0.6], ['noise', 180, 'lowpass', 0.1, 2.6, 0.6], ['sine', 70, 20, 0, 2.4, 0.5], ['sawtooth', 180, 30, 0, 2, 0.12]]
    },
    music: {
      // C minor, slow and watchful; the busy parts wait for a busy sky.
      stage: { bpm: 96, layers: [
        { wave: 'triangle', vol: 0.2, hold: 0.8, notes: 'C2 - - . . . C2 . Eb2 - - . . . D2 . Ab2 - - . . . Ab2 . G2 - - . . . B2 .' },
        { drums: 'k.....h.s.....h.', vol: 0.7 },
        { wave: 'sine', vol: 0.05, echo: true, hold: 1, notes: 'G4 - - - - - - - F4 - Eb4 - D4 - - - Eb4 - - - - - - - D4 - - - B3 - - - C4 - - - - - - - Eb4 - - - G4 - - - Ab4 - - - - - G4 - F4 - D4 - - - - -' },
        { wave: 'pulse', vol: 0.022, min: 0.25, notes: 'C5 . G4 . Eb5 . G4 . C5 . G4 . Eb5 . D5 . C5 . Ab4 . Eb5 . Ab4 . B4 . G4 . D5 . F5 .' },
        { drums: 'h.h.h.hhh.h.hhhh', vol: 0.7, min: 0.45 }] },
      boss: { bpm: 130, layers: [
        { wave: 'sawtooth', vol: 0.08, hold: 0.7, notes: 'F2 . F2 F2 . . F2 . F2 . F2 F2 . Gb2 . E2 F2 . F2 F2 . . F2 . Db2 . Db2 Db2 . C2 . C2' },
        { drums: 'k..kk...s..kk.s.', vol: 1 },
        { wave: 'square', vol: 0.024, echo: true, notes: 'F4 - - - - - Ab4 - C5 - - - B4 - - - C5 - - - - - Db5 - C5 - Ab4 - F4 - - - Db5 - - - - - C5 - Ab4 - - - G4 - - - Ab4 - G4 - E4 - G4 - F4 - - - . . . .' },
        { drums: 'h.h.h.h.h.h.h.hh', vol: 0.8 },
        { wave: 'pulse', vol: 0.02, min: 0.45, notes: 'F5 C5 Ab4 C5 F5 C5 Ab4 C5 Gb5 C5 A4 C5 E5 C5 G4 C5' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, {
        cx: 400, cy: 280, px: -999, py: -999, push: 0, keys: false, up: {}, offer: [], at: 1, clock: 0, zaps: [], zapT: 2, reload: 0, kills: 0, sumA: 0, sumC: 0, rested: false,
        cities: [1, 2, 3, 5, 6, 7].map((i) => ({ x: slot(i), up: true, fire: 0, rise: 1, dome: 0, paid: false })),
        batteries: [0, 4, 8].map((i) => ({ x: slot(i), mid: i === 4, up: true, ammo: 10, kick: 0, low: false })),
        nextCity: g.rules === 'classic' ? 10000 : 20000, bot: { x: 400, y: 280, next: 0 }
      });
      g.setLives(0); // "lives" are spare cities, earned by points and spent after a wave
      g.setLevel(1); startWave(g);
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      S.cities.forEach((c) => { c.rise = Math.min(1, c.rise + dt * 1.6); if (!c.up) c.fire = Math.max(0, c.fire - dt * 0.05); });
      if (S.mode === 'end') { S.t += dt; if (S.t > 3) g.gameOver(); return; }
      if (S.mode === 'shop') { updateShop(g, S, dt); g.music.danger(0); return; }
      updateAim(g, S, dt);
      if (S.mode === 'intro') { if ((S.t -= dt) <= 0) S.mode = 'active'; }
      if (S.mode === 'active') { updateFoes(g, S, dt); if (S.big) updateBig(g, S, dt); }
      updateShots(g, S, dt); updateBlasts(g, S, dt);
      if (S.mode === 'tally') updateTally(g, S, dt);
      if (S.mode === 'active' && !S.plan.length && !S.foes.length && !S.flyers.length && !S.warns.length && !S.big && !S.shots.length && !S.blasts.length) {
        S.mode = 'tally'; S.t = 0.7; S.sumA = S.sumC = 0; S.rested = false;
      }
      if (g.score >= S.nextCity) {
        S.nextCity += g.rules === 'classic' ? 10000 : 20000; g.setLives(g.lives + 1); g.audio.play('levelup');
        g.fx.text(400, 230, 'BONUS CITY', { color: LIME, size: 14, life: 1.6 });
      }
      const lost = S.cities.filter((c) => !c.up).length;
      g.music.danger(S.foes.length * 0.055 + lost * 0.06 + (S.big ? 0.2 + S.big.phase * 0.2 : 0));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, q = scheme(g), blink = Math.floor(S.clock * 16) % 2;
      ctx.drawImage(backdrop(g), 0, 0);
      if (S.big) drawBig(g, ctx, S);
      S.cities.forEach((c, i) => drawCity(g, ctx, S, c, i));
      S.batteries.forEach((b) => drawBattery(g, ctx, S, b));
      if (lv(S, 'zap')) { const x = 445, y = GROUND - 4; ctx.fillStyle = '#1d3a2a'; ctx.fillRect(x - 4, y - 26, 8, 26); ctx.fillStyle = LIME; ctx.fillRect(x - 6, y - 30, 12, 6); g.draw.halo(ctx, x, y - 28, 16, LIME, S.zapT < 0.5 ? 0.9 : 0.35); }

      for (const w of S.warns) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = blink ? 0.65 : 0.2; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(w.x, 0); ctx.lineTo(w.tx, GROUND); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; g.draw.halo(ctx, w.x, 8, 34, RED, 0.9); }
      ctx.lineCap = 'round';
      for (const e of S.foes) { // the whole trail stays up until the missile is gone, same as 1980
        const c = e.k === 'smart' ? GOLD : e.k === 'dart' ? RED : e.k === 'heavy' ? '#b8c6e0' : q.foe;
        if (e.k !== 'smart') { [[e.k === 'heavy' ? 7 : 5, 0.16], [e.k === 'heavy' ? 3 : 2, 0.8]].forEach((l) => { ctx.strokeStyle = c; ctx.lineWidth = l[0]; ctx.globalAlpha = l[1]; ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x, e.y); ctx.stroke(); }); ctx.globalAlpha = 1; }
        if (e.k === 'heavy' && e.hp > 1) { g.draw.halo(ctx, e.x, e.y, 24, WHITE, 0.4); sp.draw(ctx, 'heavy', e.x, e.y, { frame: blink, hot: e.hot > 0, rot: Math.atan2(e.vy, e.vx) - Math.PI / 2 }); } else if (e.k === 'smart') { g.draw.halo(ctx, e.x, e.y, 26, GOLD, 0.7); sp.draw(ctx, 'smart', e.x, e.y, { frame: Math.floor(e.t * 10), rot: e.t * 2 }); } else glowDot(g, ctx, e.x, e.y, blink ? 3.6 : 2.6, c, 0.9);
        if (e.split && e.split - e.y < 40) g.draw.halo(ctx, e.x, e.y, 26, WHITE, blink ? 0.9 : 0.3);
      }
      for (const s of S.shots) {
        [[5, 0.16], [2, 0.75]].forEach((l) => { ctx.strokeStyle = q.own; ctx.lineWidth = l[0]; ctx.globalAlpha = l[1]; ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x, s.y); ctx.stroke(); }); ctx.globalAlpha = 1;
        glowDot(g, ctx, s.x, s.y, 3, q.own, 0.9);
        ctx.strokeStyle = blink ? '#fff' : q.own; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.tx - 5, s.ty - 5); ctx.lineTo(s.tx + 5, s.ty + 5); ctx.moveTo(s.tx + 5, s.ty - 5); ctx.lineTo(s.tx - 5, s.ty + 5); ctx.stroke();
      }
      ctx.lineCap = 'butt';
      for (const f of S.flyers) {
        g.draw.halo(ctx, f.x, f.y, f.k === 'balloon' ? 44 : 34, f.k === 'balloon' ? PINK : WHITE, 0.4);
        ctx.save(); ctx.translate(f.x, f.y); if (f.k === 'bomber' && f.vx < 0) ctx.scale(-1, 1);
        sp.draw(ctx, f.k, 0, 0, { frame: Math.floor(f.t * 6), rot: f.k === 'balloon' ? Math.sin(f.t * 1.3) * 0.12 : 0 }); ctx.restore();
      }
      // Blasts cycle through hot colours; the outline is the real edge.
      for (const b of S.blasts) {
        const r = Math.max(0.5, radius(b)), hue = b.foul ? [RED, ORANGE] : [WHITE, GOLD, q.own, PINK], c = hue[Math.floor(S.clock * 18 + b.x) % hue.length];
        g.draw.halo(ctx, b.x, b.y, r * 1.6, b.foul ? ORANGE : q.own, 0.55);
        ctx.globalAlpha = 0.72; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.stroke();
      }
      for (const z of S.zaps) { ctx.strokeStyle = LIME; ctx.globalAlpha = z.t * 4; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(445, GROUND - 32); ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }

      if (S.mode === 'active' || S.mode === 'intro') { // crosshair
        g.draw.halo(ctx, S.cx, S.cy, 26, WHITE, 0.35);
        [['#0a0a14', 6, 15], ['#ffffff', 2.5, 13]].forEach((l) => { ctx.strokeStyle = l[0]; ctx.lineWidth = l[1]; ctx.beginPath(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => { ctx.moveTo(S.cx + d[0] * 5, S.cy + d[1] * 5); ctx.lineTo(S.cx + d[0] * l[2], S.cy + d[1] * l[2]); }); ctx.stroke(); });
      }
      if (g.lives > 0) { g.draw.text(ctx, 'SPARE CITIES ' + g.lives, 20, 30, { size: 8, color: LIME }); }
      if (S.mode === 'tally') {
        g.draw.text(ctx, 'BONUS POINTS', 400, 220, { size: 18, color: GOLD, align: 'center', glow: true });
        g.draw.text(ctx, 'MISSILES  ' + S.sumA * 5 * mult(g), 400, 262, { size: 11, color: q.own, align: 'center' }); g.draw.text(ctx, 'CITIES  ' + S.sumC * 100 * mult(g), 400, 290, { size: 11, color: WHITE, align: 'center' });
      }
      if (S.mode === 'shop') drawShop(g, ctx, S);
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, S.big ? 330 : 250, { size: 24, color: S.big ? ORANGE : q.foe, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, S.big ? 360 : 282, { size: 10, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
      if (S.mode === 'end') { // one last blast, eight-sided, with the only two words left
        const k = Math.min(1, S.t / 0.9), r = 250 * (k * (2 - k));
        g.draw.halo(ctx, 400, 290, r * 1.7, RED, 0.8);
        [[1, RED], [0.86, ORANGE], [0.72, '#3a0610']].forEach((l) => { ctx.fillStyle = l[1]; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; ctx.lineTo(400 + Math.cos(a) * r * l[0], 290 + Math.sin(a) * r * l[0]); } ctx.fill(); });
        if (S.t > 0.7) g.draw.text(ctx, 'THE END', 404, 308, { size: 40, color: '#fff', align: 'center' });
      }
    },

    autopilot: autopilot
  });
})();

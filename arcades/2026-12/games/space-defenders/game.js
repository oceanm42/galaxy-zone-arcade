/*!
 * games/space-defenders/game.js
 * Space Defenders, Location No. 4. After Space Invaders (1978).
 *
 * Classic keeps the odd machinery of the original: only ONE invader moves at a
 * time, sixty a second, so the rack ripples and speeds up as it thins out. The
 * bass marches with it, bunkers lose the exact pixels that were hit, the saucer
 * pays by counting your shots, and invaders on the bottom row cannot bomb you.
 * Remix: weapon capsules, an accuracy streak, a charged beam, four new
 * invaders, five ways to march, and a walking fortress every fifth wave.
 *
 * Racks, carriers and saucers come from g.rng('stage' + n), so a Daily run
 * deals everyone the same waves. Math.random() is for decoration only.
 */
(function () {
  'use strict';

  const W = 800, H = 600, PY = 552, GROUND = 574;
  const LIME = '#39ff6a', CYAN = '#00f0ff', PINK = '#ff5ad0', GOLD = '#ffe600', RED = '#ff3355', WHITE = '#eaf6ff', VIOLET = '#a98bff', ORANGE = '#ff8a00';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- pixel art --------------------------------------------------------------
  // Typed at 1978 resolution, then smoothed to double size and shaded by rule.
  // x = body, a = armour, e = eye, w/y = lights, k = dark.
  const ART = {
    squid: [
      ['...xx...', '..xxxx..', '.xxxxxx.', 'xxexxexx', 'xxxxxxxx', '..x..x..', '.x.xx.x.', 'x.x..x.x'],
      ['...xx...', '..xxxx..', '.xxxxxx.', 'xxexxexx', 'xxxxxxxx', '.x.xx.x.', 'x......x', '.x....x.']],
    crab: [
      ['..x.....x..', '...x...x...', '..xxxxxxx..', '.xxexxxexx.', 'xxxxxxxxxxx', 'x.xxxxxxx.x', 'x.x.....x.x', '...xx.xx...'],
      ['..x.....x..', 'x..x...x..x', 'x.xxxxxxx.x', 'xxxexxxexxx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '..x.....x..', '.x.......x.']],
    octo: [
      ['....xxxx....', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxxeexxeexxx', 'xxxxxxxxxxxx', '...xx..xx...', '..xx.xx.xx..', 'xx........xx'],
      ['....xxxx....', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxxeexxeexxx', 'xxxxxxxxxxxx', '..xxx..xxx..', '.xx..xx..xx.', '..xx....xx..']],
    beetle: [
      ['....aaaa....', '..aaakkaaa..', '.aaaakkaaaa.', 'aaaaakkaaaaa', 'aaaaakkaaaaa', '.xxexxxxexx.', '..xxxxxxxx..', '.x..x..x..x.'],
      ['....aaaa....', '..aaakkaaa..', '.aaaakkaaaa.', 'aaaaakkaaaaa', 'aaaaakkaaaaa', '.xxexxxxexx.', '..xxxxxxxx..', 'x..x....x..x']],
    bare: [
      ['............', '....x..x....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', '.xxexxxxexx.', '..xxxxxxxx..', '.x..x..x..x.'],
      ['............', '...x....x...', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', '.xxexxxxexx.', '..xxxxxxxx..', 'x..x....x..x']],
    twin: [
      ['..xx....xx..', '.xxxx..xxxx.', 'xxexxxxxxexx', 'xxxxxxxxxxxx', 'xxyyxxxxyyxx', '.xxxxxxxxxx.', '.x.xx..xx.x.', 'x..x....x..x'],
      ['..xx....xx..', '.xxxx..xxxx.', 'xxexxxxxxexx', 'xxxxxxxxxxxx', 'xxyyxxxxyyxx', '.xxxxxxxxxx.', '..xx.xx.xx..', '.x..x..x..x.']],
    mite: [
      ['..xx..', '.xxxx.', 'xexxex', 'xxxxxx', '.x..x.', 'x....x'],
      ['..xx..', '.xxxx.', 'xexxex', 'xxxxxx', 'x....x', '.x..x.']],
    bat: [
      ['x..........x', 'xx..x..x..xx', 'xxx.xxxx.xxx', 'xxxxxxxxxxxx', '.xxxyxxyxxx.', '...xxxxxx...', '....wxxw....', '.....xx.....'],
      ['....x..x....', '....xxxx....', '..xxxxxxxx..', '.xxxyxxyxxx.', 'xxxxxxxxxxxx', 'xx.xxxxxx.xx', 'x...wxxw...x', '.....xx.....']],
    saucer: [
      ['.....aaaaaa.....', '...aaaaaaaaaa...', '..xxxxxxxxxxxx..', '.xxyxxexxyxxexx.', 'xxxxxxxxxxxxxxxx', '..xxx..xx..xxx..', '...x........x...'],
      ['.....aaaaaa.....', '...aaaaaaaaaa...', '..xxxxxxxxxxxx..', '.xxexxyxxexxyxx.', 'xxxxxxxxxxxxxxxx', '..xxx..xx..xxx..', '...x........x...']],
    cannon: [['......w......', '.....xxx.....', '.....xxx.....', '.xxxxxxxxxxx.', 'xxxxxaaaxxxxx', 'xxxxxaaaxxxxx', 'xxxxxxxxxxxxx', 'kxkxkxkxkxkxk']],
    gun: [
      ['..aaaa..', '.aaaaaa.', 'aayyyyaa', 'aaywwyaa', 'aayyyyaa', '.aaaaaa.', '..aaaa..', '..kaak..', '..kaak..']]
  };
  const BODY = { squid: PINK, crab: CYAN, octo: VIOLET, beetle: ORANGE, bare: ORANGE, twin: LIME, mite: LIME, bat: RED, saucer: RED, cannon: LIME, gun: ORANGE };

  function mix(hex, to, k) {
    const c = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = c(hex), b = c(to);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  /** Double a sprite, rounding its corners (the EPX rule), then light it from above. */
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
      const top = at(big, x, y - 1) === '.', low = at(big, x, y + 1) === '.', left = at(big, x - 1, y);
      if (p === 'e') return at(big, x, y - 1) !== 'e' && left !== 'e' ? 'w' : 'k';
      if (p === 'x') return top ? 'X' : low || y > big.length * 0.72 ? 'z' : 'x';
      if (p === 'a') return top || at(big, x, y - 1) === 'A' && left === '.' ? 'A' : low ? 'q' : 'a';
      return p;
    }).join(''));
  }
  /** The fortress: a keep with battlements, shaded by rule. Left half only. */
  function keepArt() {
    const prof = [9, 9, 9, 10, 14, 14, 17, 21, 24, 25, 25, 24, 22, 19, 14, 8];
    return [0, 1].map((f) => prof.map((n, y) => {
      let row = '';
      for (let i = 25; i >= 0; i--) {
        const top = y ? prof[y - 1] : 0;
        row += i >= n || (y === 0 && i % 4 > 1) || (y === 4 && i > 10 && i % 3 === 0) ? '.' :
          y === 2 && i % 4 === 1 ? ((i + f * 4) % 8 === 1 ? 'y' : 'k') : y === 8 && i > 6 && i % 4 === (f ? 0 : 2) ? 'y' :
            i >= top || i === n - 1 ? 'X' : y === 6 || (i % 7 === 6 && y > 6) ? 'k' : y > 11 ? 'z' : (y * 3 + i) % 7 === 0 ? 'h' : 'x';
      }
      return row;
    }));
  }
  const BOMB = [ // rolling, plunger, squiggly
    [['.x.', '.x.', 'xx.', '.xx', '.x.', '.x.', '.x.'], ['.x.', '.x.', '.x.', '.x.', '.x.', '.x.', '.x.'], ['.x.', '.x.', '.xx', 'xx.', '.x.', '.x.', '.x.']],
    [['xxx', '.x.', '.x.', '.x.', '.x.', '.x.', '.x.'], ['.x.', '.x.', 'xxx', '.x.', '.x.', '.x.', '.x.'], ['.x.', '.x.', '.x.', '.x.', 'xxx', '.x.', '.x.'], ['.x.', '.x.', '.x.', '.x.', '.x.', '.x.', 'xxx']],
    [['.x.', 'x..', '.x.', '..x', '.x.', 'x..', '.x.'], ['x..', '.x.', '..x', '.x.', 'x..', '.x.', '..x'], ['.x.', '..x', '.x.', 'x..', '.x.', '..x', '.x.'], ['..x', '.x.', 'x..', '.x.', '..x', '.x.', 'x..']]
  ];
  const BOMB_COLOR = [RED, GOLD, ORANGE];

  function defineSprites(S) {
    Object.keys(ART).forEach((k) => {
      const c = BODY[k];
      S.define(k, { scale: 1.5, frames: ART[k].map(refine), pal: { x: c, X: mix(c, '#ffffff', 0.55), z: mix(c, '#12062a', 0.45), a: k === 'cannon' ? '#0f6b38' : '#8b9cc4', A: '#eaf6ff', q: '#46527a', w: '#ffffff', k: '#0c0a1c', y: GOLD } });
    });
    S.define('keep', { scale: 5, mirror: true, frames: keepArt(), pal: { x: '#3c5f7d', h: '#4d789b', X: '#bfe6ff', z: '#233a55', k: '#0b1424', y: GOLD } });
    BOMB.forEach((f, i) => S.define('bomb' + i, { scale: 3.1, frames: f, pal: { x: mix(BOMB_COLOR[i], '#ffffff', 0.35) } }));
  }

  // ---- the rack -----------------------------------------------------------------
  const KIND = {
    squid: { pts: 30, hp: 1, w: 12 }, crab: { pts: 20, hp: 1, w: 16 }, octo: { pts: 10, hp: 1, w: 18 },
    beetle: { pts: 60, hp: 2, w: 18 }, twin: { pts: 40, hp: 1, w: 18 }, mite: { pts: 50, hp: 1, w: 9 }, bat: { pts: 50, hp: 1, w: 18 }
  };
  const SX = 46, SY = 36, DROP = 18;
  // How far down each wave begins: lower and lower, then around again.
  const START = [0, 42, 66, 84, 84, 84, 98, 98, 98];
  // The bass pace at each head count, in sixtieths of a second.
  const PACE = [[50, 52], [43, 46], [36, 39], [28, 34], [22, 28], [17, 24], [13, 21], [10, 19], [8, 16], [7, 14], [6, 13], [5, 12], [4, 11], [3, 9], [2, 7], [0, 6]];
  // The saucer pays by your shot count. 300 comes on shot 23, then every 15th.
  const SAUCER = [100, 50, 50, 100, 150, 100, 100, 50, 300, 100, 100, 100, 50, 150, 100];
  // Two of the three bombs walk these columns; the third looks for you.
  const COLS = [1, 7, 1, 1, 1, 4, 11, 1, 6, 3, 1, 1, 11, 9, 2, 8, 2, 11, 4, 7, 10];

  // Remix racks: 11x5 stencils, bottom row last.
  const SHAPES = [
    ['###########', '###########', '###########', '###########', '###########'],
    ['....###....', '..#######..', '###########', '####...####', '##.......##'],
    ['#.#.#.#.#.#', '###########', '.#.#.#.#.#.', '###########', '#.#.#.#.#.#'],
    ['###.....###', '####...####', '.#########.', '..#######..', '....###....'],
    ['.####.####.', '###########', '##.#####.##', '.#########.', '...##.##...'],
    ['###########', '#.........#', '#..#####..#', '#.........#', '###########']
  ];
  const MARCH = ['block', 'halves', 'rows', 'wave'];

  function invader(kind, row, col, x, y) {
    return { k: kind, row: row, col: col, x: x, y: y, px: x, py: y, hp: KIND[kind].hp, f: 0, hot: 0, drop: '', st: 'march', t: 0, vx: 0, born: 0, dead: false };
  }

  function buildRack(g, S) {
    const r = g.rng('stage' + g.level), remix = g.rules === 'remix', n = g.level;
    const low = START[n <= 1 ? 0 : 1 + (n - 2) % 8] * (remix ? 0.7 : 1), shape = !remix || n === 1 ? SHAPES[0] : pick(SHAPES, r);
    S.march = !remix || n === 1 ? 'block' : n < 5 ? MARCH[n - 1] : pick(MARCH, r);
    const list = [];
    for (let row = 4; row >= 0; row--) for (let c = 0; c < 11; c++) {
      if (shape[row][c] !== '#') continue;
      let k = row === 0 ? 'squid' : row < 3 ? 'crab' : 'octo';
      if (remix && n > 1) {
        const q = r(), odds = Math.min(0.5, 0.1 + n * 0.035);
        if (q < odds) k = n === 2 ? 'beetle' : n === 3 ? pick(['beetle', 'twin'], r) : pick(['beetle', 'twin', 'bat'], r);
      }
      const spread = S.march === 'halves' ? (c < 5 ? -46 : c > 5 ? 46 : 0) : 0;
      list.push(invader(k, row, c, 400 + (c - 5) * SX + spread, 96 + low + row * SY));
    }
    if (remix) {
      if (n > 3 && !list.some((e) => e.k === 'bat')) pick(list, r).k = 'bat';
      const kinds = ['spread', 'rapid', 'pierce', 'blast', 'shield', 'repair'];
      for (let i = 0; i < 3; i++) pick(list, r).drop = n === 1 && i === 0 ? 'spread' : pick(kinds, r);
    }
    list.forEach((e, i) => { e.born = i * 0.016; });
    S.inv = list; S.full = list.length;
    const group = (l, lo, hi) => ({ l: l, lo: lo, hi: hi, i: 0, dir: 1, drop: false, acc: 0 });
    if (S.march === 'halves') {
      S.groups = [group(list.filter((e) => e.col <= 5), 38, 420), group(list.filter((e) => e.col > 5), 380, 762)];
      S.groups[1].dir = -1;
    } else if (S.march === 'rows') {
      S.groups = [4, 3, 2, 1, 0].map((row) => { const q = group(list.filter((e) => e.row === row), 38, 762); q.dir = row % 2 ? -1 : 1; return q; }).filter((q) => q.l.length);
    } else S.groups = [group(list, 38, 762)];
    S.type = 'rack'; S.dive = 5;
  }

  const live = (S) => S.inv.filter((e) => !e.dead);
  /** Seconds one invader waits for the next to move. */
  function tick(g, S) { return g.rules === 'classic' ? 1 / 60 : 55 / S.full / 60 * S.groups.length * Math.pow(0.97, g.level - 1); }

  /** Move the next invader in line. Only one ever moves: that is the ripple. */
  function step(g, S, q) {
    while (q.i < q.l.length && q.l[q.i].dead) q.i++;
    if (q.i >= q.l.length) { // the whole group has moved: look at the walls
      q.i = 0;
      const l = q.l.filter((e) => !e.dead);
      if (!l.length) return;
      const wall = q.dir > 0 ? l.some((e) => e.x + 24 >= q.hi) : l.some((e) => e.x - 24 <= q.lo);
      q.drop = q.due || false; q.due = false;
      if (wall) {
        q.dir = -q.dir; q.drop = true;
        if (S.march === 'rows') { // rows bounce alone, but only the lowest calls the drop
          const lowest = Math.max.apply(null, S.inv.filter((e) => !e.dead).map((e) => e.y));
          q.drop = l[0].y >= lowest - 1;
          if (q.drop) S.groups.forEach((o) => { if (o !== q) o.due = true; });
        }
      }
      while (q.i < q.l.length && q.l[q.i].dead) q.i++;
    }
    const e = q.l[q.i++], alone = S.left === 1 && g.rules === 'classic';
    e.x += q.dir * (alone ? (q.dir > 0 ? 9 : 6) : 8); // the last one runs faster to the right, as it always did
    if (q.drop) e.y += DROP;
    e.f ^= 1;
  }

  function updateRack(g, S, dt) {
    const all = live(S), r = g.rng('bombs' + g.level);
    S.left = all.length;
    if (!all.length) return;
    if (S.freeze > 0) S.freeze -= dt; else {
      const wait = tick(g, S);
      for (const q of S.groups) {
        q.acc += dt;
        while (q.acc >= wait) { q.acc -= wait; step(g, S, q); }
      }
      S.beat -= dt;
      if (S.beat <= 0) {
        const n = all.length * 55 / S.full;
        S.beat = PACE.find((p) => n >= p[0])[1] / 60;
        g.audio.play('march' + S.note, { vol: 0.9 }); S.note = (S.note + 1) % 4; S.thump = 1;
      }
    }
    let low = 0;
    for (const e of all) {
      e.hot = Math.max(0, e.hot - dt);
      const hy = e.y + (S.march === 'wave' ? Math.sin(e.x / 70 + S.clock * 1.6) * 15 : 0);
      if (e.st === 'march') { e.px = e.x; e.py = hy; low = Math.max(low, e.y); } else moveBat(g, S, e, hy, dt);
      if (e.k !== 'mite') for (const b of S.bunkers) crush(b, e.px, e.py, KIND[e.k].w);
      if (e.st !== 'march' && Math.abs(e.px - S.x) < KIND[e.k].w + 13 && Math.abs(e.py - PY) < 20) { hurt(g, S); destroy(g, S, e, true); }
    }
    S.low = low;
    if (low + 12 >= PY - 14) return invaded(g, S);
    if (S.down > 0) return;
    // Bombs: one of each kind in the air, spaced out by a delay that shrinks as you score.
    S.bombWait -= dt;
    const cap = g.rules === 'classic' ? 3 : Math.min(6, 3 + Math.floor(g.level / 3));
    if (S.bombWait <= 0 && S.bombs.length < cap) {
      const kind = S.bombKind = (S.bombKind + 1) % 3;
      if (!(kind === 1 && all.length === 1) && !(g.rules === 'classic' && S.bombs.some((b) => b.kind === kind))) {
        const bottom = {};
        all.forEach((e) => { if (e.st === 'march' && (!bottom[e.col] || e.y > bottom[e.col].y)) bottom[e.col] = e; });
        const l = Object.keys(bottom).map((k) => bottom[k]);
        let e = null;
        if (kind === 0) e = l.reduce((a, b) => (!a || Math.abs(b.px - S.x) < Math.abs(a.px - S.x) ? b : a), null);
        else if (g.rules === 'classic') { const c = COLS[S.colAt[kind]++ % (kind === 1 ? 16 : 21)] - 1; e = bottom[c]; } else e = l.length ? pick(l, r) : null;
        // An invader right on top of you drops its bomb behind you. Always did.
        if (e && e.py < PY - 62) bomb(g, S, e.px, e.py + 14, kind);
      }
      const s = g.score, slow = s < 200 ? 0.8 : s < 1000 ? 0.62 : s < 2000 ? 0.5 : s < 3000 ? 0.42 : 0.36;
      S.bombWait = g.rules === 'classic' ? slow : Math.max(0.3, 0.75 - g.level * 0.03);
    }
    // Bats leave the rack, after a warning.
    S.dive -= dt;
    if (S.dive <= 0) {
      const b = all.filter((e) => e.k === 'bat' && e.st === 'march');
      S.dive = Math.max(1.5, 4.2 - g.level * 0.2) * (0.7 + r() * 0.6);
      if (b.length) { const e = pick(b, r); e.st = 'warn'; e.t = 0; g.audio.play('screech', { x: e.px }); }
    }
  }

  function moveBat(g, S, e, hy, dt) {
    e.t += dt;
    if (e.st === 'fall') { // the two halves of a twin drift down
      e.px += e.vx * dt; e.vx *= Math.exp(-1.2 * dt); e.py += (70 + e.t * 60) * dt; e.px += Math.sin(e.t * 6) * 60 * dt;
      e.f = Math.floor(e.t * 8) % 2;
      if (e.py > GROUND - 6) { e.dead = true; g.fx.burst(e.px, GROUND - 4, { color: LIME, count: 6, speed: 90, life: 0.3 }); }
    } else if (e.st === 'warn') {
      e.px = e.x + Math.sin(e.t * 60) * 3; e.py = hy - e.t * 10; e.f = Math.floor(e.t * 16) % 2;
      if (e.t > 0.8) { e.st = 'dive'; e.t = 0; e.vx = 0; }
    } else if (e.st === 'dive') {
      const want = clamp((S.x - e.px) * 1.8, -170, 170);
      e.vx += (want - e.vx) * Math.min(1, dt * (e.py < 420 ? 3 : 0.6));
      e.px += (e.vx + Math.sin(e.t * 5) * 110) * dt; e.py += Math.min(330, 150 + e.t * 170) * dt;
      e.px = clamp(e.px, 20, 780); e.f = Math.floor(e.t * 10) % 2;
      if (e.py > H + 30) { e.st = 'home'; e.py = -30; e.px = e.x; }
    } else { // back to its seat, which kept marching without it
      const dx = e.x - e.px, dy = hy - e.py, d = Math.hypot(dx, dy), m = 260 * dt;
      if (d <= m + 2) e.st = 'march'; else { e.px += dx / d * m; e.py += dy / d * m; }
    }
  }

  function invaded(g, S) {
    if (g.rules === 'classic' || g.lives <= 1) {
      if (S.down <= 0) { g.fx.explode(S.x, PY, { color: LIME, scale: 2 }); g.audio.play('die'); g.fx.shake(14, 0.7); }
      g.setLives(0); S.down = 1.6; S.lost = true;
      S.banner = { t: 3, a: 'THEY LANDED', b: '' };
      return;
    }
    // Remix: it costs a life and pushes the rack back up.
    const up = Math.max(DROP, Math.floor(S.low - 260));
    S.inv.forEach((e) => { e.y -= up; });
    S.shield = false; S.safe = 0; hurt(g, S);
    S.banner = { t: 1.6, a: 'THEY LANDED', b: 'THE LINE HOLDS, BARELY' };
  }

  // ---- bunkers --------------------------------------------------------------------
  const BC = 22, BR = 16, CELL = 3, BY = 440;
  function bunker(cx) {
    const c = [];
    for (let y = 0; y < BR; y++) for (let x = 0; x < BC; x++) {
      const side = Math.min(x, BC - 1 - x), arch = y < 12 ? 11 : y === 12 ? 9 : y === 13 ? 8 : 7;
      c.push(side >= 4 - y && side < arch ? 1 : 0);
    }
    return { x: cx - BC * CELL / 2, c: c, full: c.reduce((a, b) => a + b, 0) };
  }
  const whole = (b) => b.c.reduce((a, v) => a + v, 0) / b.full;
  // The bites shots and bombs take out, ragged edges and all.
  const BITE = {
    shot: ['x...x..x', '..x...x.', '.xxxxxx.', 'xxxxxxxx', 'xxxxxxxx', '.xxxxxx.', '..x..x..', 'x..x...x'],
    bomb: ['..x...', 'x...x.', '..xx.x', '.xxxx.', 'x.xxx.', '.xxxxx', 'x.xxx.', '.x.x.x']
  };
  /** Follow a shot from y0 to y1 and bite the first solid pixel it meets. */
  function strikeBunker(g, S, x, y0, y1, bite) {
    if (Math.max(y0, y1) < BY || Math.min(y0, y1) > BY + BR * CELL) return false;
    for (const b of S.bunkers) {
      const cx = Math.floor((x - b.x) / CELL);
      if (cx < 0 || cx >= BC) continue;
      const a = clamp(Math.floor((y0 - BY) / CELL), 0, BR - 1), z = clamp(Math.floor((y1 - BY) / CELL), 0, BR - 1), s = z >= a ? 1 : -1;
      for (let r = a; r !== z + s; r += s) {
        if (!b.c[r * BC + cx]) continue;
        const m = BITE[bite], w = m[0].length;
        for (let j = 0; j < 8; j++) for (let i = 0; i < w; i++) {
          const q = cx + i - w / 2, p = r + j - (s > 0 ? 2 : 5);
          if (m[j][i] === 'x' && q >= 0 && q < BC && p >= 0 && p < BR) b.c[p * BC + q] = 0;
        }
        g.fx.burst(x, BY + r * CELL, { color: ['#2bd65a', WHITE], count: 6, speed: 90, life: 0.35, size: 3, gravity: 160 });
        g.audio.play('crumble', { x: x });
        return true;
      }
    }
    return false;
  }
  function crush(b, x, y, w) {
    if (y + 12 < BY || y - 12 > BY + BR * CELL || x + w < b.x || x - w > b.x + BC * CELL) return;
    for (let r = Math.max(0, Math.floor((y - 12 - BY) / CELL)); r < BR && BY + r * CELL < y + 12; r++) {
      for (let c = Math.max(0, Math.floor((x - w - b.x) / CELL)); c < BC && b.x + c * CELL < x + w; c++) b.c[r * BC + c] = 0;
    }
  }

  // ---- stages -----------------------------------------------------------------------
  function startStage(g) {
    const S = g.state;
    S.inv = []; S.groups = []; S.shots = []; S.bombs = []; S.saucer = null; S.boss = null; S.clear = 0; S.left = 0; S.low = 0;
    S.freeze = 0; S.beat = 0; S.note = 0; S.bombWait = 1.6; S.intro = 1.15; S.missed = false; S.type = '';
    S.colAt = [0, 0, 6]; S.saucerT = g.rules === 'classic' ? 25.6 : 15;
    S.bunkers = [145, 315, 485, 655].map(bunker); // fresh shields for every wave, same as in 1978
    if (g.rules === 'remix' && g.level % 5 === 0) {
      buildBoss(g, S);
      S.banner = { t: 2, a: 'WARNING', b: 'IT WALKS. MIND THE FEET.' };
      g.audio.play('alarm'); g.music.play('boss');
    } else {
      buildRack(g, S);
      const tips = { 2: 'STEEL BACKS TAKE TWO', 3: 'GREEN TWINS SPLIT', 4: 'RED WINGS DIVE' };
      S.banner = { t: 1.4, a: 'WAVE ' + g.level, b: (g.rules === 'remix' && tips[g.level]) || '' };
      g.music.play(g.rules === 'classic' ? 'stage' : 'remix');
    }
  }

  function updateStage(g, S, dt) {
    if (S.clear > 0) {
      S.clear -= dt;
      if (S.clear <= 0) { g.setLevel(g.level + 1); startStage(g); }
      return;
    }
    if (live(S).length || S.boss || S.down > 0 || S.type === '') return;
    S.bombs = []; S.clear = 1.7; S.saucer = null;
    g.audio.play('levelup');
    const kept = S.bunkers.filter((b) => whole(b) > 0.5).length;
    if (S.type === 'rack') {
      if (kept === 4) g.medal('bunkers');
      if (g.rules === 'remix') { g.addScore(kept * 100); S.banner = { t: 1.6, a: 'WAVE CLEAR', b: 'BUNKERS ' + kept + ' X 100' }; }
    }
  }

  // ---- player --------------------------------------------------------------------------
  const DROPS = { spread: ['S', ORANGE], rapid: ['R', GOLD], pierce: ['P', PINK], blast: ['B', RED], shield: ['O', CYAN], repair: ['+', LIME] };
  const mult = (S) => Math.min(5, 1 + Math.floor(S.streak / 6));

  function shoot(g, S) {
    const remix = g.rules === 'remix', cap = !remix ? 1 : S.weapon === 'rapid' ? 5 : 2;
    if (S.volleys >= cap) return;
    const v = { left: 0, hit: false }, add = (vx) => { v.left++; S.shots.push({ x: S.x, y: PY - 14, vx: vx, vy: remix ? -640 : -560, kind: S.weapon, v: v, seen: [] }); };
    add(0); if (S.weapon === 'spread') { add(-115); add(115); }
    S.volleys++; S.fired++; S.recoil = 1;
    g.audio.play(S.weapon === 'pierce' ? 'laser' : 'fire', { x: S.x, rate: 0.97 + Math.random() * 0.06 });
    if (S.left === 1 && S.aloneShot === 0) S.aloneShot = S.fired;
  }
  function spend(g, S, s) {
    s.gone = true;
    if (--s.v.left > 0) return;
    S.volleys--;
    if (g.rules === 'remix' && !s.v.hit && S.streak > 0) { S.streak = Math.max(0, S.streak - 6); g.audio.play('miss'); }
  }

  function updatePlayer(g, S, dt) {
    S.safe = Math.max(0, S.safe - dt); S.recoil = Math.max(0, S.recoil - dt * 8);
    if (S.down > 0) {
      S.down -= dt;
      if (S.down <= 0) {
        if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; }
        S.safe = 2; S.bombs = [];
      }
      return;
    }
    const i = g.input, dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0);
    S.x = clamp(S.x + dir * (g.rules === 'classic' ? 270 : 300) * dt, 30, 770);
    if (S.intro > 0.5) return;
    S.trigger -= dt;
    if (i.pressed('a') || (g.rules === 'remix' && i.isDown('a') && S.trigger <= 0)) { shoot(g, S); S.trigger = S.weapon === 'rapid' ? 0.11 : 0.22; }
    if (g.rules !== 'remix') return;
    if (S.weapon && (S.weaponT -= dt) <= 0) S.weapon = '';
    if (i.pressed('b') && S.charge >= 1 && S.beam <= 0) { S.charge = 0; S.beam = 1.4; S.beamT = 0; g.audio.play('beam'); g.fx.shake(8, 0.5); }
    if (S.beam > 0) {
      S.beam -= dt; S.beamT -= dt;
      S.bombs = S.bombs.filter((b) => Math.abs(b.x - S.x) > 36);
      if (S.beamT <= 0) {
        S.beamT = 0.09;
        live(S).forEach((e) => { if (Math.abs(e.px - S.x) < 24 + KIND[e.k].w && e.py < PY) wound(g, S, e, 2); });
        if (S.boss) for (let y = 480; y > 60; y -= 24) if (strikeBoss(g, S, S.x, y, 2, 22)) break;
        if (S.saucer && Math.abs(S.saucer.x - S.x) < 46) popSaucer(g, S);
      }
    }
  }

  function hurt(g, S) {
    if (S.safe > 0 || S.down > 0) return;
    if (S.shield) {
      S.shield = false; S.safe = 1.1;
      g.audio.play('hit', { x: S.x }); g.fx.ring(S.x, PY, { color: CYAN, r: 70 }); g.fx.shake(5, 0.2);
      return;
    }
    g.setLives(g.lives - 1);
    S.down = 1.7; S.weapon = ''; S.streak = 0; S.beam = 0;
    g.audio.play('die', { x: S.x }); g.fx.explode(S.x, PY, { color: LIME, scale: 1.8 });
    g.fx.shake(12, 0.5); g.fx.hitstop(0.1); g.fx.flash('#ffffff', 0.1);
  }

  // ---- hits and scoring ----------------------------------------------------------------
  function points(g, S, n, x, y, loud) {
    const k = g.rules === 'remix' ? mult(S) : 1;
    g.addScore(n * k);
    if (loud || k > 1) g.fx.text(x, y - 14, n * k, { size: loud ? 14 : 8, color: loud ? GOLD : CYAN });
  }
  function landed(g, S, s) {
    if (s) { if (s.v.hit) return; s.v.hit = true; }
    if (g.rules !== 'remix') return;
    const was = mult(S);
    S.streak = Math.min(29, S.streak + 1);
    if (mult(S) > was) g.audio.play('coin');
  }
  function wound(g, S, e, dmg) {
    if (e.dead) return;
    e.hp -= dmg; e.hot = 0.09;
    if (e.hp > 0) { g.audio.play('clang', { x: e.px }); g.fx.burst(e.px, e.py, { color: ['#8b9cc4', WHITE], count: 12, speed: 170, life: 0.4, size: 4, gravity: 260 }); return; }
    destroy(g, S, e);
  }
  function destroy(g, S, e, quiet) {
    const c = BODY[e.k];
    e.dead = true;
    if (!quiet) {
      points(g, S, KIND[e.k].pts * (e.st === 'dive' ? 3 : 1), e.px, e.py, e.st === 'dive');
      S.charge = Math.min(1, S.charge + 1 / 30);
    }
    g.fx.burst(e.px, e.py, { color: [c, '#fff'], count: 14, speed: 210, life: 0.38, size: 3, streak: true });
    g.fx.burst(e.px, e.py, { color: c, count: 9, speed: 90, life: 0.55, size: 4, gravity: 120 });
    g.fx.ring(e.px, e.py, { color: c, r: 26, life: 0.22 });
    g.audio.play('squish', { x: e.px, rate: 0.85 + Math.random() * 0.3 });
    if (g.rules === 'classic') S.freeze = 0.2; // the rack holds its breath while one pops
    if (e.k === 'twin') [-1, 1].forEach((s) => {
      const m = invader('mite', e.row, e.col, e.px, e.py); m.px = e.px + s * 10; m.vx = s * 190; m.st = 'fall'; S.inv.push(m);
    });
    if (e.drop) S.caps.push({ x: e.px, y: e.py, kind: e.drop, t: 0 });
    const n = S.left = live(S).length;
    if (n === 1) S.aloneShot = 0;
    if (n === 0 && S.type === 'rack' && !quiet) {
      if (S.aloneShot > 0 && S.aloneShot === S.fired) { g.medal('last'); g.fx.text(e.px, e.py - 32, 'FIRST TRY!', { color: LIME, size: 11, life: 1.3 }); }
      g.fx.hitstop(0.08); g.fx.shake(6, 0.25);
    }
  }
  function popSaucer(g, S) {
    const u = S.saucer, n = SAUCER[S.fired % 15];
    S.saucer = null; S.saucerT = g.rules === 'classic' ? 25.6 : 16;
    points(g, S, n, u.x, u.y + 26, true);
    if (n === 300) { g.medal('saucer'); g.audio.play('highscore'); } else g.audio.play('powerup', { x: u.x });
    g.fx.explode(u.x, u.y, { color: RED, scale: 1.5 }); g.fx.shake(4, 0.2);
    if (g.rules === 'remix') S.caps.push({ x: u.x, y: u.y, kind: pick(['spread', 'rapid', 'pierce', 'blast', 'shield', 'repair'], g.rng('saucer' + g.level)), t: 0 });
  }

  function updateShots(g, S, dt) {
    for (const s of S.shots) {
      const y0 = s.y;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y < 14 || s.x < 0 || s.x > W) { g.fx.burst(s.x, Math.max(16, s.y), { color: RED, count: 5, speed: 70, life: 0.25 }); spend(g, S, s); continue; }
      if (strikeBunker(g, S, s.x, y0, s.y - 8, 'shot')) { if (s.kind !== 'pierce' || s.seen.length) { s.v.hit = s.v.hit || g.rules === 'classic'; spend(g, S, s); } continue; }
      let hit = null;
      for (const e of S.inv) {
        if (e.dead || s.seen.indexOf(e) >= 0 || e.born > 0 && S.intro > 0) continue;
        if (Math.abs(e.px - s.x) < KIND[e.k].w + 2 && s.y - 9 < e.py + 12 && y0 + 9 > e.py - 12 && (!hit || e.py > hit.py)) hit = e;
      }
      if (hit) {
        landed(g, S, s);
        if (s.kind === 'pierce') { s.seen.push(hit); wound(g, S, hit, 2); continue; }
        if (s.kind === 'blast') {
          g.fx.explode(hit.px, hit.py, { color: RED, scale: 1.5 }); g.audio.play('explode', { x: hit.px });
          S.inv.slice().forEach((e) => { if (!e.dead && Math.hypot(e.px - hit.px, e.py - hit.py) < 58) wound(g, S, e, 2); });
        } else wound(g, S, hit, 1);
        spend(g, S, s); continue;
      }
      if (S.saucer && Math.abs(S.saucer.x - s.x) < 27 && s.y - 8 < S.saucer.y + 12) { landed(g, S, s); popSaucer(g, S); spend(g, S, s); continue; }
      if (S.boss && strikeBoss(g, S, s.x, s.y, s.kind === 'pierce' || s.kind === 'blast' ? 2 : 1, 4)) { landed(g, S, s); spend(g, S, s); continue; }
      const b = S.bombs.find((q) => Math.abs(q.x - s.x) < 8 && Math.abs(q.y - s.y) < 16);
      if (b) { // shot meets bomb: the squiggly one sometimes shrugs it off
        g.fx.burst(b.x, b.y, { color: WHITE, count: 8, speed: 120, life: 0.25 }); g.audio.play('hit', { x: b.x, rate: 1.6 });
        if (b.kind !== 2 || Math.random() < 0.5) b.y = 9999;
        s.v.hit = true; if (s.kind !== 'pierce') spend(g, S, s);
      }
    }
    S.shots = S.shots.filter((s) => !s.gone);
    S.inv = S.inv.filter((e) => !e.dead || e.k !== 'mite');
  }

  function bomb(g, S, x, y, kind, vy) {
    S.bombs.push({ x: x, y: y, kind: kind, vy: vy || 0, t: Math.random() });
    g.audio.play('drop', { x: x, vol: 0.6 });
  }
  function updateBombs(g, S, dt) {
    const base = (S.left > 0 && S.left <= 8 ? 235 : 190) + (g.rules === 'remix' ? Math.min(80, g.level * 8) : 0);
    S.bombs = S.bombs.filter((b) => {
      const y0 = b.y;
      b.t += dt; b.y += (b.vy || base) * dt;
      if (b.y > 5000) return false;
      if (strikeBunker(g, S, b.x, y0 + 8, b.y + 9, 'bomb')) return false;
      if (S.down <= 0 && S.safe <= 0 && Math.abs(b.x - S.x) < 17 && b.y + 7 > PY - 4 && b.y - 7 < PY + 12) { hurt(g, S); return false; }
      if (b.y > GROUND - 6) {
        g.fx.burst(b.x, GROUND, { color: BOMB_COLOR[b.kind], count: 7, speed: 100, life: 0.3, angle: -Math.PI / 2, spread: 2 });
        return false;
      }
      return true;
    });
    S.caps = S.caps.filter((c) => {
      c.t += dt; c.y = Math.min(PY + 2, c.y + 110 * dt);
      if (S.down <= 0 && Math.abs(c.x - S.x) < 32 && c.y > PY - 28) {
        const q = DROPS[c.kind];
        if (c.kind === 'shield') S.shield = true;
        else if (c.kind === 'repair') S.bunkers = [145, 315, 485, 655].map(bunker);
        else { S.weapon = c.kind; S.weaponT = 13; }
        g.addScore(200); g.audio.play('powerup', { x: c.x }); g.fx.ring(S.x, PY, { color: q[1], r: 60 });
        g.fx.text(S.x, PY - 34, c.kind.toUpperCase(), { color: q[1], size: 11 });
        return false;
      }
      return c.t < 10;
    });
  }

  function updateSaucer(g, S, dt) {
    const u = S.saucer;
    if (u) {
      u.x += u.dir * 135 * dt; u.t += dt; u.hum -= dt;
      if (u.hum <= 0) { u.hum = 0.17; g.audio.play('saucer', { x: u.x }); }
      if (u.x < -40 || u.x > W + 40) { S.saucer = null; S.saucerT = g.rules === 'classic' ? 25.6 : 16; }
      return;
    }
    S.saucerT -= dt;
    if (S.saucerT > 0 || (S.type === 'rack' && S.left < 8) || S.clear > 0) return;
    // It comes from the side your shot count says. Odd one way, even the other.
    const dir = S.fired % 2 ? 1 : -1;
    S.saucer = { x: dir > 0 ? -36 : W + 36, y: S.boss ? 52 : 46, dir: dir, t: 0, hum: 0 };
  }

  // ---- the walking fortress ------------------------------------------------------------
  function buildBoss(g, S) {
    const n = Math.floor(g.level / 5);
    S.type = 'boss'; S.full = 1;
    S.boss = {
      n: n, x: 400, y: -150, phase: 0, t: 0, k: 1.2, act: '', turn: 0, vx: 80, hot: 0, clang: 0, dying: 0, gate: 0, beamX: 400, gaps: [],
      legs: [-250, -120, 120, 250].map((o) => ({ o: o, fx: 400 + o, fy: GROUND, tx: 400 + o, hp: 6 + 2 * n, st: 'plant', t: 0, hot: 0, kx: 0, ky: 0 })), next: 1.4, last: -1,
      guns: [-1, 1].map((s) => ({ s: s, hp: 13 + 4 * n, hot: 0, glow: 0 })), hp: 38 + 14 * n, max: 38 + 14 * n
    };
  }
  function bossHealth(b) {
    const n = b.n, sum = (l) => l.reduce((a, q) => a + Math.max(0, q.hp), 0);
    return (sum(b.legs) + sum(b.guns) + Math.max(0, b.hp)) / (4 * (6 + 2 * n) + 2 * (13 + 4 * n) + b.max);
  }
  const hip = (b, l) => [b.x + l.o * 0.3, b.y + 22];

  function updateBoss(g, S, dt) {
    const b = S.boss, r = g.rng('boss' + g.level);
    b.t += dt; b.hot = Math.max(0, b.hot - dt); b.clang = Math.max(0, b.clang - dt);
    b.guns.forEach((q) => { q.hot = Math.max(0, q.hot - dt); q.glow = Math.max(0, q.glow - dt); });
    if (b.dying > 0) {
      const was = Math.floor(b.dying * 7);
      b.dying -= dt; b.y += 26 * dt;
      if (Math.floor(b.dying * 7) !== was) {
        const x = b.x + (Math.random() - 0.5) * 210, y = b.y + (Math.random() - 0.5) * 70;
        g.fx.explode(x, y, { color: pick([ORANGE, CYAN, RED], Math.random), scale: 1.4 }); g.audio.play('explode', { x: x, rate: 0.7 + Math.random() * 0.4 });
      }
      if (b.dying <= 0) {
        g.fx.explode(b.x, b.y, { color: ORANGE, scale: 4 }); g.fx.ring(b.x, b.y, { color: WHITE, r: 420, life: 1, width: 8 });
        g.fx.flash('#ffffff', 0.4); g.fx.shake(18, 0.9); g.audio.play('bigExplode');
        points(g, S, 2000 * b.n, b.x, b.y, true); g.medal('boss');
        S.caps.push({ x: clamp(b.x, 60, 740), y: b.y, kind: 'shield', t: 0 });
        S.boss = null; S.bombs = [];
        S.banner = { t: 1.8, a: 'FORTRESS DOWN', b: 'NOBODY SIGNED A LEASE FOR THAT' };
      }
      return;
    }
    const legs = b.legs.filter((l) => l.hp > 0), rage = 1 + (4 - legs.length) * 0.16 + (b.n - 1) * 0.12;
    b.legs.forEach((l) => {
      const h = hip(b, l), s = l.o < 0 ? -1 : 1;
      l.hot = Math.max(0, l.hot - dt);
      l.kx = (h[0] + l.fx) / 2 + s * 34; l.ky = b.y + 92 + (l.fy - GROUND) * 0.35;
    });
    if (b.phase === 0) {
      b.y += (138 - b.y) * Math.min(1, dt * 2.4);
      if (b.y < 100) return;
      if (S.down > 0) return;
      const mean = legs.reduce((a, l) => a + l.fx - l.o, 0) / legs.length;
      b.x += (clamp(mean, 150, 650) - b.x) * Math.min(1, dt * 2.5);
      b.next -= dt * rage;
      if (b.next <= 0) { // choose the foot that can get nearest to the cannon, never the same one twice
        const o = legs.filter((l) => l.st === 'plant' && (legs.length === 1 || l.o !== b.last));
        if (o.length) {
          const body = clamp(b.x + clamp(S.x - b.x, -80, 80), 170, 630), goal = (l) => clamp(S.x, body + l.o - 75, body + l.o + 75);
          const l = r() < 0.65 ? o.reduce((a, q) => (Math.abs(goal(q) - S.x) < Math.abs(goal(a) - S.x) ? q : a)) : pick(o, r);
          l.st = 'lift'; l.t = 0; l.from = l.fx; l.tx = clamp(goal(l), 24, 776); b.last = l.o;
          g.audio.play('servo', { x: l.fx });
        }
        b.next = 1.25;
      }
      for (const l of legs) {
        l.t += dt;
        if (l.st === 'lift') {
          const k = Math.min(1, l.t / 0.55), q = k * k * (3 - 2 * k);
          l.fx = l.from + (l.tx - l.from) * q; l.fy = GROUND - 150 * q;
          if (l.t > 1 / Math.min(1.25, rage)) { l.st = 'slam'; l.t = 0; }
        } else if (l.st === 'slam') {
          l.fy = Math.min(GROUND, l.fy + 1500 * dt);
          if (l.fy >= GROUND) {
            l.st = 'plant'; l.t = 0;
            g.audio.play('stomp', { x: l.fx }); g.fx.shake(8, 0.25);
            g.fx.burst(l.fx, GROUND, { color: ['#8b9cc4', WHITE], count: 18, speed: 240, life: 0.45, angle: -Math.PI / 2, spread: 2.6, gravity: 300 });
            for (const u of S.bunkers) crush(u, l.fx, BY + 24, 17), crush(u, l.fx, BY + 44, 17);
            if (Math.abs(l.fx - S.x) < 36) hurt(g, S);
          }
        }
      }
      b.k -= dt * rage;
      if (b.k <= 0) { b.k = 1.15; bomb(g, S, b.x + (r() - 0.5) * 150, b.y + 44, Math.floor(r() * 3), 210); }
      return;
    }
    if (S.down > 0) return;
    // Legless, it hovers. First the guns, then the core.
    b.y += (150 + Math.sin(b.t * 1.7) * 12 - b.y) * Math.min(1, dt * 2);
    const fury = 1 + (b.n - 1) * 0.12 + (b.phase === 2 && b.hp < b.max / 2 ? 0.3 : 0);
    if (!(b.act === 'beam' && b.k < 1.9)) b.x += b.vx * fury * dt;
    if (b.x < 150) b.vx = Math.abs(b.vx); if (b.x > 650) b.vx = -Math.abs(b.vx);
    b.gate += ((b.phase === 2 ? 1 : 0) - b.gate) * Math.min(1, dt * 3);
    b.k -= dt * fury;
    if (b.phase === 1) {
      if (b.act === 'aim') {
        if (b.k <= 0) {
          b.guns.forEach((q) => {
            if (q.hp <= 0) return;
            const x = b.x + q.s * 96, y = b.y + 44, a = Math.atan2(PY - y, S.x - x);
            [-0.26, 0, 0.26].forEach((o) => S.balls.push({ x: x, y: y, vx: Math.cos(a + o) * 235, vy: Math.sin(a + o) * 235, t: 0 }));
            g.audio.play('drop', { x: x, rate: 1.7 });
          });
          b.act = ''; b.k = 1.25;
        }
      } else if (b.k <= 0) {
        if (++b.turn % 3 === 0 && live(S).length < 4) {
          const e = invader('bat', 9, 0, b.x, b.y); e.st = 'warn'; e.x = b.x; e.y = b.y + 64; e.solo = true; S.inv.push(e); g.audio.play('screech', { x: b.x }); b.k = 1;
        } else { b.act = 'aim'; b.k = 0.65; b.guns.forEach((q) => { q.glow = 0.65; }); g.audio.play('click'); }
      }
      return;
    }
    if (b.act === 'rain') { // ports light up first; the dark ones stay shut
      if (b.k <= 0) {
        for (let i = 0; i < 16; i++) if (b.gaps.indexOf(i) < 0) S.balls.push({ x: 25 + i * 50, y: 96, vx: 0, vy: 215, t: 0 });
        g.audio.play('drop', { rate: 0.7 }); b.act = ''; b.k = 2;
      }
    } else if (b.act === 'beam') {
      if (b.k > 1.9) b.beamX = b.x; else {
        if (!b.on) { b.on = true; g.audio.play('beam', { rate: 0.6 }); g.fx.shake(6, 0.5); }
        b.x += clamp(S.x - b.x, -1, 1) * 70 * fury * dt; b.beamX = b.x;
        if (Math.random() < dt * 25) strikeBunker(g, S, b.x + (Math.random() - 0.5) * 44, BY, BY + 47, 'bomb'); // it burns through cover
        if (Math.abs(S.x - b.x) < 36) hurt(g, S);
      }
      if (b.k <= 0) { b.act = ''; b.k = 1.4; b.on = false; }
    } else if (b.k <= 0) {
      if (b.turn++ % 2) { b.act = 'beam'; b.k = 3; b.on = false; g.audio.play('alarm'); } else {
        const c = clamp(Math.round((S.x - 25) / 50) + Math.floor(r() * 7) - 3, 1, 13);
        b.gaps = [c, c + 1, (c + 7) % 15, (c + 8) % 15]; b.act = 'rain'; b.k = 1; g.audio.play('servo', { x: b.x });
      }
    }
  }
  /** True if something at (x, y) struck the fortress. half = how wide the shot is. */
  function strikeBoss(g, S, x, y, dmg, half) {
    const b = S.boss;
    if (!b || b.dying > 0 || b.y < 90) return false;
    if (b.phase === 0) for (const l of b.legs) {
      if (l.hp <= 0 || Math.abs(x - l.kx) > 17 + half || Math.abs(y - l.ky) > 18) continue;
      l.hp -= dmg; l.hot = 0.08; g.audio.play('hit', { x: x, rate: 1.3 });
      g.fx.burst(x, l.ky + 10, { color: ORANGE, count: 5, speed: 160, life: 0.3, streak: true });
      if (l.hp <= 0) {
        g.fx.explode(l.kx, l.ky, { color: ORANGE, scale: 1.7 }); g.fx.explode(l.fx, l.fy - 20, { color: '#8b9cc4', scale: 1 });
        g.fx.shake(8, 0.3); g.fx.hitstop(0.06); g.audio.play('bigExplode', { x: x }); points(g, S, 500, l.kx, l.ky, true);
        if (b.legs.every((q) => q.hp <= 0)) { b.phase = 1; b.k = 1.8; b.act = ''; S.banner = { t: 1.4, a: 'NO LEGS', b: 'NOW IT IS JUST ANGRY' }; }
      }
      return true;
    }
    if (b.phase === 1) for (const q of b.guns) {
      if (q.hp <= 0 || Math.abs(x - b.x - q.s * 96) > 19 + half || Math.abs(y - b.y - 26) > 22) continue;
      q.hp -= dmg; q.hot = 0.08; g.audio.play('hit', { x: x, rate: 1.2 });
      if (q.hp <= 0) {
        g.fx.explode(b.x + q.s * 96, b.y + 26, { color: ORANGE, scale: 1.8 }); g.fx.shake(8, 0.3); g.audio.play('bigExplode', { x: x }); points(g, S, 1000, x, b.y, true);
        if (b.guns.every((o) => o.hp <= 0)) { b.phase = 2; b.k = 1.6; b.act = ''; b.turn = 0; S.banner = { t: 1.4, a: 'THE DOOR IS OPEN', b: 'HIT THE FURNACE' }; }
      }
      return true;
    }
    if (b.phase === 2 && b.gate > 0.6 && Math.abs(x - b.x) < 26 + half && Math.abs(y - b.y - 14) < 24) {
      b.hp -= dmg; b.hot = 0.07; g.addScore(10 * mult(S)); g.audio.play('hit', { x: x, rate: 1.25 });
      g.fx.burst(x, b.y + 28, { color: ORANGE, count: 5, speed: 170, life: 0.3, streak: true });
      if (b.hp <= 0) { b.dying = 2.3; b.act = ''; S.bombs = []; S.balls = []; live(S).forEach((e) => destroy(g, S, e)); g.fx.hitstop(0.15); g.music.stop(); }
      return true;
    }
    if (Math.abs(x - b.x) < 120 && y < b.y + 30 - Math.abs(x - b.x) * 0.14 && y > b.y - 30) {
      if (b.clang <= 0) { b.clang = 0.1; g.audio.play('clang', { x: x }); }
      g.fx.burst(x, y, { color: WHITE, count: 3, speed: 100, life: 0.2, size: 2 });
      return true;
    }
    return false;
  }
  function updateBalls(g, S, dt) {
    S.balls = S.balls.filter((b) => {
      const y0 = b.y;
      b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (S.beam > 0 && Math.abs(b.x - S.x) < 34) return false;
      if (strikeBunker(g, S, b.x, y0, b.y + 5, 'bomb')) return false;
      if (S.down <= 0 && S.safe <= 0 && Math.abs(b.x - S.x) < 18 && Math.abs(b.y - PY - 2) < 12) { hurt(g, S); return false; }
      return b.y < GROUND && b.x > -20 && b.x < W + 20;
    });
  }

  // ---- autopilot -------------------------------------------------------------------------
  function covered(S, x) {
    for (const b of S.bunkers) {
      const c = Math.floor((x - b.x) / CELL);
      if (c < 0 || c >= BC) continue;
      for (let r = 0; r < BR; r++) if (b.c[r * BC + c]) return true;
    }
    return false;
  }
  /** Where an invader will be by the time a shot gets there. */
  function lead(g, S, e) {
    const t = Math.max(0, PY - 14 - e.py) / (g.rules === 'classic' ? 560 : 640);
    if (e.st === 'dive') return e.px + e.vx * t * 0.8;
    const q = S.groups.find((o) => o.l.indexOf(e) >= 0);
    if (!q || e.st !== 'march') return e.px;
    const l = q.l.filter((o) => !o.dead), hop = S.left === 1 && g.rules === 'classic' ? 7.5 : 8;
    let v = q.dir * hop / (l.length * tick(g, S)), x = e.px + v * Math.max(0, t - S.freeze);
    const lo = q.lo + 18 + e.px - Math.min.apply(null, l.map((o) => o.x)), hi = q.hi - 18 - Math.max.apply(null, l.map((o) => o.x)) + e.px;
    if (x > hi) x = 2 * hi - x; else if (x < lo) x = 2 * lo - x;
    return x;
  }
  function autopilot(g, out) {
    const S = g.state;
    if (S.down > 0) return;
    const all = live(S).filter((e) => e.py < PY - 40), aims = all.map((e) => ({ x: lead(g, S, e), y: e.py, w: KIND[e.k].w, gain: Math.max(0, e.py - 300) * 0.3 + (e.drop ? 10 : 0) + (e.st === 'dive' ? 25 : 0) }));
    const b = S.boss;
    if (S.saucer && S.saucer.x > 60 && S.saucer.x < 740) aims.push({ x: S.saucer.x + S.saucer.dir * 135 * 0.85, w: 20, gain: 60 });
    if (b && b.dying <= 0) {
      if (b.phase === 0) b.legs.forEach((l) => { if (l.hp > 0) aims.push({ x: l.kx, w: 15, gain: 0 }); });
      else if (b.phase === 1) b.guns.forEach((q) => { if (q.hp > 0) aims.push({ x: b.x + q.s * 96 + b.vx * 0.6, w: 16, gain: 0 }); });
      else aims.push({ x: b.x + b.vx * 0.5, w: 22, gain: 0 });
    }
    let best = S.x, low = Infinity;
    for (let x = 30; x <= 770; x += 10) {
      const d = Math.abs(x - S.x), roof = covered(S, x);
      if (d > 330) continue;
      let c = d * 0.02 + (roof ? 2.5 : 0);
      for (const q of S.bombs) {
        const t = (PY - q.y) / (q.vy || 200);
        if (t < -0.1 || t > 1 || (roof && q.y < BY)) continue;
        if (Math.abs(q.x - x) < 27) c += 16 * (1.2 - t);
        if ((q.x - x) * (q.x - S.x) < 0 && t < 0.35) c += 12; // do not run through it
      }
      for (const q of S.balls) {
        const t = (PY - q.y) / q.vy;
        if (t > 0 && t < 1.4 && Math.abs(q.x + q.vx * t - x) < 30) c += 16 * (1.6 - t);
      }
      for (const e of S.inv) if (!e.dead && e.st !== 'march' && e.st !== 'home' && e.py > 260 && Math.abs(e.px + e.vx * 0.25 - x) < 50) c += 14 * e.py / PY;
      if (b && b.phase === 0) b.legs.forEach((l) => { if (l.hp > 0 && l.st !== 'plant' && Math.abs(l.tx - x) < 58) c += 24; });
      if (b && b.act === 'beam' && Math.abs(b.x - x) < 78) c += 26;
      for (const p of S.caps) if (Math.abs(p.x - x) < 16) c -= 3 + p.y * 0.006;
      let aim = 40;
      for (const a of aims) aim = Math.min(aim, Math.abs(a.x - x) * 0.1 - a.gain * 0.06);
      c += aim;
      if (c < low) { low = c; best = x; }
    }
    if (best - S.x > 5) out.right = true; else if (S.x - best > 5) out.left = true;
    const lined = aims.some((a) => Math.abs(a.x - S.x) < a.w * 0.75);
    out.a = lined && !(covered(S, S.x) && S.weapon !== 'pierce') && Math.floor(g.time * 15) % 2 === 0;
    out.b = S.charge >= 1 && ((b && b.phase === 2 && Math.abs(b.x - S.x) < 24) || all.filter((e) => Math.abs(e.px - S.x) < 40).length > 3 || S.bombs.length > 4);
  }

  // ---- drawing -----------------------------------------------------------------------------
  const SCENES = [
    { sky: ['#04050f', '#0b1230', '#1c1a44'], rim: '#3a4470', land: '#0b0e1e', disc: ['#5d6788', 610, 150, 92] },
    { sky: ['#0a0410', '#2a0b1c', '#53201c'], rim: '#8a3a2a', land: '#160808', disc: ['#8a5040', 170, 130, 54] },
    { sky: ['#030812', '#07202e', '#0d3a44'], rim: '#1f6a70', land: '#061418', disc: ['#5a8a90', 640, 110, 40] },
    { sky: ['#060616', '#101a44', '#2a3f86'], rim: '#6b8ad0', land: '#0a1026', disc: ['#7a90c4', 150, 170, 110] },
    { sky: ['#08040e', '#1a0b2c', '#3a1040'], rim: '#6b2f7a', land: '#0e0716', disc: ['#6a3f7a', 400, 210, 150] }
  ];
  /** Sky, moon and ground, painted once per scene. */
  function scene(g, n) {
    return g.draw.layer('sd-scene' + n, W, H, (c) => {
      const q = SCENES[n], sky = c.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, q.sky[0]); sky.addColorStop(0.65, q.sky[1]); sky.addColorStop(1, q.sky[2]);
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 150; i++) { c.globalAlpha = 0.1 + Math.random() * 0.45; c.fillStyle = WHITE; const s = Math.random() < 0.1 ? 2 : 1; c.fillRect(Math.random() * W, Math.random() * 480, s, s); }
      c.globalAlpha = 0.34; // the moon stays dim: invaders march across it
      const d = q.disc;
      c.save(); c.beginPath(); c.arc(d[1], d[2], d[3], 0, TAU); c.clip();
      const m = c.createRadialGradient(d[1] - d[3] * 0.5, d[2] - d[3] * 0.5, d[3] * 0.1, d[1], d[2], d[3] * 1.15);
      m.addColorStop(0, d[0]); m.addColorStop(1, '#04050f');
      c.fillStyle = m; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * d[3], s = d[3] * (0.04 + Math.random() * 0.14);
        c.globalAlpha = 0.16; c.fillStyle = '#000'; c.beginPath(); c.arc(d[1] + Math.cos(a) * r, d[2] + Math.sin(a) * r, s, 0, TAU); c.fill();
        c.strokeStyle = '#fff'; c.globalAlpha = 0.07; c.stroke();
      }
      c.restore();
      // Two ridges, and on the third scene a bridge, because Portland.
      [[70, 0.5, 0.013], [34, 1, 0.021]].forEach((l, j) => {
        c.globalAlpha = 1; c.fillStyle = j ? q.land : mix(q.land, q.sky[2], 0.45);
        const p = Math.random() * 9; c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) c.lineTo(x, GROUND - l[0] * (0.55 + 0.3 * Math.sin(x * l[2] + p) + 0.15 * Math.sin(x * l[2] * 3.1 + p * 2)));
        c.lineTo(W, H); c.fill();
      });
      if (n === 2) {
        c.strokeStyle = '#17454c'; c.lineWidth = 3;
        [250, 550].forEach((x) => { c.beginPath(); c.moveTo(x - 9, GROUND); c.lineTo(x - 5, 330); c.lineTo(x + 5, 330); c.lineTo(x + 9, GROUND); c.moveTo(x - 7, 400); c.lineTo(x + 7, 400); c.moveTo(x, 330); c.lineTo(x, 306); c.stroke(); });
        c.lineWidth = 2; c.beginPath(); c.moveTo(0, 500); c.lineTo(W, 500); c.moveTo(0, 480); c.quadraticCurveTo(130, 460, 250, 335); c.quadraticCurveTo(400, 640, 550, 335); c.quadraticCurveTo(670, 460, 800, 480); c.stroke();
        c.lineWidth = 1; c.globalAlpha = 0.6; c.beginPath();
        for (let x = 262; x < 545; x += 14) { const k = Math.abs(x - 400) / 150; c.moveTo(x, 500); c.lineTo(x, 488 - 150 * k * k); }
        c.stroke();
      }
      c.globalAlpha = 1; c.fillStyle = q.land; c.fillRect(0, GROUND, W, H - GROUND);
      c.fillStyle = q.rim; c.fillRect(0, GROUND, W, 2);
    });
  }

  function drawBunkers(ctx, S) {
    for (const b of S.bunkers) {
      for (let r = 0; r < BR; r++) for (let c = 0; c < BC;) {
        if (!b.c[r * BC + c]) { c++; continue; }
        let n = 1; const open = r === 0 || !b.c[(r - 1) * BC + c];
        while (c + n < BC && b.c[r * BC + c + n] && (r === 0 || !b.c[(r - 1) * BC + c + n]) === open) n++;
        ctx.fillStyle = open ? '#a5ffc0' : r % 4 === 3 ? '#1c9c42' : '#2bd65a';
        ctx.fillRect(b.x + c * CELL, BY + r * CELL, n * CELL, CELL);
        c += n;
      }
    }
  }

  function limb(ctx, x0, y0, x1, y1, w, c) {
    [[w + 5, '#081220'], [w, c], [w * 0.3, mix(c, '#ffffff', 0.5)]].forEach((l) => { ctx.strokeStyle = l[1]; ctx.lineWidth = l[0]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
  }
  function drawBoss(g, ctx, S) {
    const b = S.boss, sp = g.sprites, jit = b.dying > 0 ? (Math.random() - 0.5) * 7 : 0, x = b.x + jit;
    if (b.act === 'rain') for (let i = 0; i < 16; i++) {
      const shut = b.gaps.indexOf(i) >= 0;
      if (!shut) { ctx.globalAlpha = 0.1; ctx.fillStyle = RED; ctx.fillRect(9 + i * 50, 96, 32, GROUND - 96); ctx.globalAlpha = 1; g.draw.halo(ctx, 25 + i * 50, 90, 22, RED, 0.5 + 0.4 * Math.sin(S.clock * 26)); }
    }
    if (b.act === 'beam') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (b.k > 1.9) { ctx.globalAlpha = 0.25 + 0.35 * (Math.floor(b.k * 14) % 2); ctx.fillStyle = ORANGE; ctx.fillRect(x - 28, b.y + 30, 2, GROUND - b.y - 30); ctx.fillRect(x + 26, b.y + 30, 2, GROUND - b.y - 30); } else {
        [[28, 0.3, RED], [18, 0.55, ORANGE], [8, 1, '#ffffff']].forEach((l) => { const w = l[0] + Math.sin(S.clock * 50) * 2; ctx.globalAlpha = l[1]; ctx.fillStyle = l[2]; ctx.fillRect(x - w, b.y + 26, w * 2, GROUND - b.y - 26); });
        g.draw.halo(ctx, x, GROUND, 90, ORANGE, 0.8);
      }
      ctx.restore();
    }
    ctx.lineCap = 'round';
    for (const l of b.legs) {
      if (l.hp <= 0) continue;
      const h = hip(b, l), c = l.hot > 0 ? '#ffffff' : '#4d789b';
      if (l.st !== 'plant') { // where the foot will land
        const k = 0.5 + 0.5 * Math.sin(S.clock * 24);
        ctx.globalAlpha = 0.12 + 0.12 * k; ctx.fillStyle = RED; ctx.fillRect(l.tx - 30, 430, 60, GROUND - 430);
        ctx.globalAlpha = 1; ctx.fillStyle = k > 0.5 ? RED : '#ffffff'; ctx.fillRect(l.tx - 30, GROUND - 2, 60, 5);
      }
      limb(ctx, h[0], h[1], l.kx, l.ky, 11, c); limb(ctx, l.kx, l.ky, l.fx, l.fy - 12, 8, c);
      ctx.fillStyle = '#081220'; ctx.fillRect(l.fx - 25, l.fy - 15, 50, 16); ctx.fillStyle = c; ctx.fillRect(l.fx - 22, l.fy - 13, 44, 12);
      ctx.fillStyle = '#bfe6ff'; ctx.fillRect(l.fx - 22, l.fy - 13, 44, 3);
      g.draw.halo(ctx, l.kx, l.ky, 34, ORANGE, 0.75);
      ctx.fillStyle = '#081220'; ctx.beginPath(); ctx.arc(l.kx, l.ky, 16, 0, TAU); ctx.fill();
      ctx.fillStyle = l.hot > 0 ? '#fff' : ORANGE; ctx.beginPath(); ctx.arc(l.kx, l.ky, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(l.kx, l.ky, 4 + 5 * l.hp / (6 + 2 * b.n), 0, TAU); ctx.fill();
    }
    ctx.lineCap = 'butt';
    if (b.phase > 0) [-70, 70].forEach((o) => g.draw.halo(ctx, x + o, b.y + 36, 30 + Math.random() * 10, CYAN, 0.8));
    g.draw.halo(ctx, x, b.y, 170, '#3c5f7d', 0.4);
    sp.draw(ctx, 'keep', x, b.y, { frame: Math.floor(S.clock * 3) });
    b.guns.forEach((q) => { if (q.hp <= 0) return; const gx = x + q.s * 96; if (q.glow > 0) g.draw.halo(ctx, gx, b.y + 30, 46, RED, 0.9); sp.draw(ctx, 'gun', gx, b.y + 26, { hot: q.hot > 0, scale: 1.7 }); });
    // The furnace behind its doors.
    ctx.fillStyle = '#0b0608'; ctx.fillRect(x - 28, b.y - 6, 56, 38);
    if (b.gate > 0.05) {
      g.draw.halo(ctx, x, b.y + 13, 62 * b.gate, ORANGE, 0.9);
      ctx.fillStyle = b.hot > 0 ? '#fff' : ORANGE; ctx.beginPath(); ctx.arc(x, b.y + 13, 15 * b.gate + Math.sin(S.clock * 10) * 1.5 + 1.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, b.y + 13, 7 * b.gate, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#7f98ad'; const d = 28 * (1 - b.gate);
    ctx.fillRect(x - 28, b.y - 6, d, 38); ctx.fillRect(x + 28 - d, b.y - 6, d, 38);
    ctx.fillStyle = '#0b1424'; if (b.gate < 0.9) for (let i = 0; i < 3; i++) { ctx.fillRect(x - 28, b.y + 2 + i * 11, d - 2, 2); ctx.fillRect(x + 30 - d, b.y + 2 + i * 11, d - 2, 2); }
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 22, 300, 7);
    ctx.fillStyle = ORANGE; ctx.fillRect(250, 22, 300 * clamp(bossHealth(b), 0, 1), 7);
  }

  // ---- boot ------------------------------------------------------------------------------------
  const march = (f) => [['triangle', f, f * 0.96, 0, 0.15, 0.4], ['square', f * 2, f * 1.9, 0, 0.09, 0.05], ['sine', 120, 40, 0, 0.1, 0.32]];
  let drawn = false;
  GZ.boot({
    slug: 'space-defenders',
    hud: ['lives', 'level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right'], 'Move'], ['a', 'Fire'], ['b', 'Beam, when charged', 'remix']],
    sounds: {
      // The march: four notes going down, one per beat of the rack.
      march0: march(98), march1: march(87.3), march2: march(77.8), march3: march(73.4),
      fire: [['pulse', 1400, 300, 0, 0.16, 0.11], ['noise', 3200, 'highpass', 0, 0.07, 0.05]],
      squish: [['square', 700, 120, 0, 0.13, 0.12], ['noise', 1500, 'bandpass', 0, 0.16, 0.22]],
      crumble: [['noise', 900, 'lowpass', 0, 0.1, 0.16]],
      drop: [['triangle', 700, 240, 0, 0.22, 0.05]],
      saucer: [['square', 620, 900, 0, 0.09, 0.035], ['square', 900, 620, 0.09, 0.08, 0.035]],
      screech: [['sawtooth', 500, 1500, 0, 0.3, 0.07], ['sawtooth', 1500, 420, 0.3, 0.5, 0.07]],
      clang: [['square', 1250, 1050, 0, 0.05, 0.06], ['triangle', 1900, 1700, 0, 0.1, 0.09]],
      miss: [['triangle', 240, 170, 0, 0.08, 0.06]],
      servo: [['sawtooth', 90, 230, 0, 0.45, 0.07]],
      stomp: [['sine', 110, 28, 0, 0.4, 0.5], ['noise', 420, 'lowpass', 0, 0.3, 0.4]],
      beam: [['sawtooth', 160, 90, 0, 1.3, 0.14], ['sine', 80, 60, 0, 1.3, 0.3], ['noise', 2400, 'bandpass', 0, 1.2, 0.12]]
    },
    music: {
      // No drums and no bass here on purpose: the rack itself is the rhythm section.
      stage: { bpm: 84, layers: [
        { wave: 'sine', vol: 0.05, echo: true, hold: 1, notes: 'G3 - - - - - - - - - - - - - - - F3 - - - - - - - - - - - - - - - Eb3 - - - - - - - - - - - - - - - D3 - - - - - - - - - - - - - - -' },
        { wave: 'triangle', vol: 0.045, echo: true, min: 0.2, notes: '. . D5 - . . . . Bb4 - . . . . . . . . C5 - . . . . A4 - . . . . . . . . Bb4 - . . . . G4 - . . . . . . . . A4 - . . Bb4 - F#4 - - - . . . .' },
        { wave: 'pulse', vol: 0.02, min: 0.45, notes: 'G4 Bb4 D5 Bb4 G4 Bb4 D5 Bb4 G4 Bb4 D5 Bb4 G4 Bb4 D5 Bb4 F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4 Eb4 G4 Bb4 G4 Eb4 G4 Bb4 G4 Eb4 G4 Bb4 G4 Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 C5' }] },
      remix: { bpm: 104, layers: [
        { wave: 'sine', vol: 0.045, echo: true, hold: 1, notes: 'G3 - - - - - - - Bb3 - - - - - - - F3 - - - - - - - A3 - - - - - - - Eb3 - - - - - - - G3 - - - - - - - D3 - - - - - - - F#3 - - - - - - -' },
        { wave: 'pulse', vol: 0.028, echo: true, notes: 'G4 . . D5 . . Bb4 . . . C5 . Bb4 . A4 . F4 . . C5 . . A4 . . . Bb4 . A4 . F4 . Eb4 . . Bb4 . . G4 . . . A4 . G4 . Eb4 . D4 . . A4 . . F#4 . A4 . C5 . D5 - - .' },
        { drums: '..h...h...h..hh.', vol: 0.6, min: 0.15 },
        { wave: 'pulse', vol: 0.02, min: 0.4, notes: 'G5 . D5 . G5 . D5 . G5 . D5 . G5 . D5 . F5 . C5 . F5 . C5 . F5 . C5 . F5 . C5 . Eb5 . Bb4 . Eb5 . Bb4 . Eb5 . Bb4 . Eb5 . Bb4 . D5 . A4 . D5 . A4 . D5 . A4 . D5 . A4 .' }] },
      boss: { bpm: 92, layers: [
        { wave: 'sawtooth', vol: 0.085, notes: 'G2 - . . G2 . . Ab2 - . G2 . . . F2 . G2 - . . G2 . . Bb2 - . Ab2 . . . F#2 .' },
        { drums: 'k...s..kk...s.h.', vol: 1 },
        { wave: 'square', vol: 0.024, echo: true, notes: 'G4 - - - - . Ab4 - G4 - - - - . . . D5 - - - - . C5 - Ab4 - - - F#4 - - - G4 - - - - . Bb4 - Db5 - - - - . . . C5 - - - Ab4 - - - G4 - - - . . . .' },
        { drums: 'h.hhh.hhh.hhhhhh', vol: 0.8, min: 0.3 },
        { wave: 'pulse', vol: 0.022, min: 0.5, notes: 'G5 . Ab5 . G5 . F#5 . G5 . D5 . Db5 . D5 .' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      Object.assign(g.state, {
        x: 400, safe: 0, down: 0, recoil: 0, trigger: 0, volleys: 0, fired: 0, aloneShot: 0, weapon: '', weaponT: 0, shield: false,
        streak: 0, charge: 0, beam: 0, beamT: 0, caps: [], balls: [], bombKind: 0, clock: 0, thump: 0, lost: false, nextLife: g.rules === 'classic' ? 1500 : 8000,
        stars: new Array(26).fill(0).map(() => ({ x: Math.random() * W, y: Math.random() * 420, s: 1 + Math.random() * 3 }))
      });
      g.setLives(3); g.setLevel(1);
      startStage(g);
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.thump = Math.max(0, S.thump - dt * 6);
      S.banner.t = Math.max(0, S.banner.t - dt); S.intro = Math.max(0, S.intro - dt);
      updatePlayer(g, S, dt);
      updateShots(g, S, dt);
      if (S.intro <= 0 && S.down <= 0) { updateRack(g, S, dt); updateSaucer(g, S, dt); }
      if (S.boss) updateBoss(g, S, dt);
      if (S.down <= 0) { updateBombs(g, S, dt); updateBalls(g, S, dt); }
      updateStage(g, S, dt);
      if (g.score >= S.nextLife && !S.lost) {
        S.nextLife = g.rules === 'classic' ? Infinity : S.nextLife + 25000; // the original gave exactly one
        g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(S.x, PY - 50, 'EXTRA CANNON', { color: LIME, size: 12, life: 1.5 });
      }
      const thin = S.type === 'rack' && S.full ? 1 - S.left / S.full : 0;
      g.music.danger(thin * 0.6 + clamp((S.low - 300) / 200, 0, 0.5) + (S.boss ? 0.15 + 0.25 * S.boss.phase : 0) + (g.lives <= 1 ? 0.1 : 0));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites;
      ctx.drawImage(scene(g, S.type === 'boss' ? 4 : g.rules === 'classic' ? 0 : (g.level - 1) % 4), 0, 0);
      ctx.fillStyle = WHITE;
      for (const s of S.stars) { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(S.clock * s.s + s.x); ctx.fillRect(s.x, s.y, 2, 2); }
      ctx.globalAlpha = 0.1 + S.thump * 0.25; ctx.fillStyle = LIME; ctx.fillRect(0, GROUND, W, 2); ctx.globalAlpha = 1;
      if (S.boss) drawBoss(g, ctx, S);
      drawBunkers(ctx, S);

      const shown = 1.15 - S.intro;
      for (const e of S.inv) {
        if (e.dead || (S.intro > 0 && e.born > shown)) continue;
        if (e.st === 'warn') g.draw.halo(ctx, e.px, e.py, 40, RED, 0.5 + 0.5 * Math.sin(S.clock * 40));
        else if (e.drop) g.draw.halo(ctx, e.px, e.py, 34 + Math.sin(S.clock * 9) * 5, DROPS[e.drop][1], 0.85);
        else g.draw.halo(ctx, e.px, e.py, 25, BODY[e.k], 0.22);
        sp.draw(ctx, e.k === 'beetle' && e.hp < 2 ? 'bare' : e.k, e.px, e.py, { frame: e.f, hot: e.hot > 0 || (S.intro > 0 && shown - e.born < 0.06) });
      }
      if (S.saucer) {
        const u = S.saucer;
        g.draw.halo(ctx, u.x, u.y, 44, RED, 0.6);
        sp.draw(ctx, 'saucer', u.x, u.y, { frame: Math.floor(u.t * 8) });
      }

      for (const s of S.shots) {
        const c = s.kind ? DROPS[s.kind][1] : WHITE, h = s.kind === 'pierce' ? 26 : 13;
        g.draw.halo(ctx, s.x, s.y, 14, s.kind ? c : LIME, 0.8);
        ctx.fillStyle = c; ctx.fillRect(s.x - 2, s.y - h / 2, 4, h);
        ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 1, s.y - h / 2, 2, h);
      }
      for (const b of S.bombs) { g.draw.halo(ctx, b.x, b.y, 15, BOMB_COLOR[b.kind], 0.6); sp.draw(ctx, 'bomb' + b.kind, b.x, b.y, { frame: Math.floor(b.t * 12) }); }
      for (const b of S.balls) {
        g.draw.halo(ctx, b.x, b.y, 18, RED, 0.8);
        ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(b.x, b.y, 6 + Math.sin(b.t * 24), 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, TAU); ctx.fill();
      }
      for (const c of S.caps) {
        const q = DROPS[c.kind];
        if (c.t > 8 && Math.floor(c.t * 10) % 2) continue;
        g.draw.halo(ctx, c.x, c.y, 30, q[1], 0.6);
        ctx.fillStyle = '#0a0a14'; ctx.fillRect(c.x - 15, c.y - 10, 30, 20);
        ctx.fillStyle = q[1]; ctx.fillRect(c.x - 15, c.y - 10, 5, 20); ctx.fillRect(c.x + 10, c.y - 10, 5, 20); ctx.fillRect(c.x - 10, c.y - 10, 20, 2); ctx.fillRect(c.x - 10, c.y + 8, 20, 2);
        g.draw.text(ctx, q[0], c.x + 1, c.y + 6, { size: 11, color: '#fff', align: 'center' });
      }

      if (S.beam > 0 && S.down <= 0) {
        const k = Math.min(1, S.beam * 5, (1.4 - S.beam) * 10);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        [[26, 0.22, LIME], [16, 0.45, LIME], [6, 1, '#ffffff']].forEach((l) => { const w = (l[0] + Math.sin(S.clock * 60) * 2) * k; ctx.globalAlpha = l[1]; ctx.fillStyle = l[2]; ctx.fillRect(S.x - w, 0, w * 2, PY - 14); });
        ctx.restore(); g.draw.halo(ctx, S.x, PY - 14, 60, LIME, 0.9);
      }
      if (S.down > 0) { // the wreck burns for a moment
        if (S.down > 0.5) { g.draw.halo(ctx, S.x + (Math.random() - 0.5) * 20, PY, 30 + Math.random() * 16, ORANGE, 0.8); sp.draw(ctx, 'cannon', S.x, PY + 5, { alpha: 0.5, scale: 0.9, rot: (Math.random() - 0.5) * 0.3 }); }
      } else if (S.safe <= 0 || Math.floor(S.safe * 12) % 2 === 0) {
        g.draw.halo(ctx, S.x, PY, 36, LIME, 0.3);
        sp.draw(ctx, 'cannon', S.x, PY + S.recoil * 3);
        if (S.shield) { ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(S.clock * 8) * 0.25; ctx.beginPath(); ctx.arc(S.x, PY, 30, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      }

      for (let i = 0; i < Math.min(6, g.lives - 1); i++) sp.draw(ctx, 'cannon', 40 + i * 32, 588, { scale: 0.6 });
      if (g.rules === 'remix') {
        const full = S.charge >= 1;
        g.draw.text(ctx, 'BEAM', 632, 592, { size: 8, color: full && Math.floor(S.clock * 5) % 2 ? '#fff' : LIME });
        ctx.fillStyle = 'rgba(234,246,255,.18)'; ctx.fillRect(672, 584, 96, 8);
        ctx.fillStyle = LIME; ctx.fillRect(672, 584, 96 * S.charge, 8);
        if (mult(S) > 1) {
          g.draw.text(ctx, 'x' + mult(S), 772, 40, { size: 20, color: CYAN, align: 'right' });
          ctx.fillStyle = CYAN; ctx.fillRect(732, 47, 40 * (mult(S) === 5 ? 1 : (S.streak % 6) / 6), 3);
        }
        if (S.weapon) g.draw.text(ctx, S.weapon.toUpperCase() + ' ' + Math.ceil(S.weaponT), 400, 592, { size: 8, color: DROPS[S.weapon][1], align: 'center' });
      }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, 370, { size: 24, color: S.banner.a === 'WARNING' || S.lost ? RED : LIME, align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 400, { size: 10, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

/*!
 * games/brick-breaker/game.js
 * Brick Breaker, Location No. 4. After Breakout (1976).
 *
 * Classic: eight rows of fourteen, four colours, one ball. The ball speeds up
 * after 4 and 12 paddle hits and again on the orange and red rows. Reach the
 * ceiling and the paddle is cut in half.
 * Remix: twelve designed walls, bricks with habits, capsules, masons who undo
 * your work, a run multiplier, and the Foreman every fifth wall.
 *
 * Walls, drops and visitors come from g.rng(... + level) so a Daily matches.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const COLS = 14, L = 22, R = 778, TOP = 22;            // inside faces of the pipework
  const CW = 54, CH = 21, BW = 51, BH = 18, BY = 74;     // brick pitch, size, first row
  const PY = 552, PH = 14, WIDE = 104, BR = 7;
  const PINK = '#ff2ec4', CYAN = '#00f0ff', GOLD = '#ffe600', WHITE = '#eaf6ff', RED = '#ff3355', LIME = '#39ff6a', VIOLET = '#a94dff', ORANGE = '#ff8a00';
  const MAX_ANGLE = Math.PI * 0.30;  // 54 degrees from vertical: flatter shots crawl forever
  const MIN_VERT = 0.45, MIN_HORIZ = 0.08;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- bricks -----------------------------------------------------------------
  const KIND = {
    r: { c: '#ff4058', pts: 70 }, o: { c: '#ff9320', pts: 50 }, g: { c: '#35d968', pts: 30 }, y: { c: '#f2d52b', pts: 10 },
    b: { c: '#27b8f2', pts: 30 }, v: { c: '#9a5cf5', pts: 40 }, p: { c: '#f24fc0', pts: 40 }, w: { c: '#d5e4f2', pts: 50 },
    H: { c: '#9fb2c4', pts: 100, hp: 2 },   // hard: cracks, then goes
    '#': { c: '#5f7288', pts: 150, hp: 99 }, // steel: only a blast moves it
    X: { c: '#ff5a1f', pts: 80 },            // goes off
    R: { c: '#3ff0c0', pts: 50 },            // grows back, twice
    D: { c: '#7fae3a', pts: 60 }             // leaks
  };

  // Classic walls: which of the 8x14 seats are filled. All get faster.
  const CUTS = [
    () => true,
    (r, c) => c % 7 !== 3,
    (r, c) => (r + c) % 2 === 0 || r > 5,
    (r, c) => Math.abs(c - 6.5) <= 7.5 - Math.abs(r - 3.5) * 1.2,
    (r, c) => r === 0 || r === 7 || c < 2 || c > 11 || (r > 1 && r < 6 && c > 3 && c < 10),
    (r, c) => (c + (r >> 1)) % 4 !== 0,
    (r, c) => Math.floor(c / 2) % 2 === Math.floor(r / 2) % 2 || r === 3,
    (r, c) => c >= Math.abs(r - 3.5) - 0.5 && c <= 13.5 - Math.abs(r - 3.5) && !(r > 2 && r < 5 && c > 5 && c < 8)
  ];
  const CLASSIC_ROW = 'rrooggyy';

  // Remix walls. slide: {row: [reach in px, speed]}; those rows keep their ends empty.
  const WALLS = [
    { name: 'FRONT DOOR', hue: ['#40163c', '#10284a'], map: ['.....rrrr.....', '...rrrrrrrr...', '.rrrrrrrrrrrr.', 'oooooooooooooo', 'oobboXooXobboo', 'oobboo..oobboo', 'yyyyyy..yyyyyy', 'yyyyyy..yyyyyy'] },
    { name: 'JOYSTICK', hue: ['#3b1a10', '#2a1140'], map: ['.o..........o.', '.oo........oo.', '.opo......opo.', '.oooooooooooo.', 'ooggooooooggoo', 'ooHgooooooHgoo', '.oooooppooooo.', '..owwwHHwwwo..', '...oowwwwoo...'] },
    { name: 'LOOSE CHANGE', hue: ['#40330a', '#0f3330'], map: ['....yyyyyy....', '..yyywwwwyyy..', '.yywyyyyyywyy.', 'yywyyyRRyyywyy', 'yywyyRXXRyywyy', 'yywyyyRRyyywyy', '.yywyyyyyywyy.', '..yyywwwwyyy..', '....yyyyyy....'] },
    { name: 'CONVEYOR', hue: ['#0a3440', '#331040'], slide: { 1: [104, 70], 3: [104, -95], 5: [104, 120] }, map: ['bbbbbbbbbbbbbb', '..vvvvXvvvvv..', '..............', '..ppHpppppHp..', '..............', '..rrrrrXrrrr..', '..............', 'gg.gg.gg.gg.gg'] },
    { name: 'DEMOLITION DAY', hue: ['#431508', '#3a0d28'], map: ['r.r.r.rr.r.r.r', 'XooooXooXooooX', 'oooooooooooooo', 'o#Xo#oXXo#oX#o', 'yyyyyyyyyyyyyy', 'yXy#yyXXyy#yXy', '.yyyyyyyyyyyy.', '..y.X.yy.X.y..'] },
    { name: 'OLD FRIEND', hue: ['#0b3a1c', '#101a4a'], slide: { 0: [104, 50], 9: [104, -80] }, map: ['..H.H.HH.H.H..', '...gg....gg...', '....gg..gg....', '...gggggggg...', '..ggRggggRgg..', '.gggggXXggggg.', '.g.gggggggg.g.', '.g.gg....gg.g.', '....gg..gg....', '..v.v.vv.v.v..'] },
    { name: 'HEARTBREAK', hue: ['#460b22', '#23104a'], map: ['..rrr....rrr..', '.rrprr..rrrrr.', 'rrpprrrrrrrrrr', 'rrprrrXXrrrrrr', 'rrrrrRRRRrrrrr', '.rrrrrXXrrrrr.', '..rrrrrrrrrr..', '...rrrrrrrr...', '#...rrrrrr...#', '##....rr....##'] },
    { name: 'LEAKY PIPES', hue: ['#1c360d', '#0c2c40'], map: ['##D########D##', 'bbbbbbbbbbbbbb', 'bDbbb.bb.bbbDb', 'gggggDggDggggg', '.ggg.gggg.ggg.', 'vvDvvvvvvvvDvv', '.vvv.vXXv.vvv.', '..H...HH...H..'] },
    { name: 'THE VAULT', hue: ['#2a2f3c', '#3f2c08'], map: ['yyy.yyyyyy.yyy', '.##HXH##HXH##.', '.#XyyyyyyyyX#.', '.HyywwRRwwyyH.', '.HywwXyyXwwyH.', '.#yyywwwwyyy#.', '.##XHH..HHX##.', '..............', 'oo.oo.oo.oo.oo'] },
    { name: 'NIGHT SHIFT', hue: ['#0d1452', '#062f33'], map: ['w......RR....w', '..RR..bbbb.RR.', '.bbbb.bbbb.bbb', 'RbXbbRbXbbRbXb', '.vvvvvvvvvvvv.', '..R..vvvv..R..', 'pppppppppppppp', 'pRppXppppXppRp', '.p.pp.pp.pp.p.'] },
    { name: 'TWO TOWERS', hue: ['#3a2407', '#0e2146'], slide: { 3: [160, 85], 6: [160, -110] }, map: ['.rrrr....rrrr.', '.rXHr....rHXr.', '.oooo....oooo.', '.....HRRH.....', '.oHoo....ooHo.', '.yyyy....yyyy.', '.....RXXR.....', '.yHyy....yyHy.', '.gggg....gggg.', 'gggggg..gggggg', '##.gg.##.gg.##'] },
    { name: 'LAST CALL', hue: ['#36363e', '#4a0d1c'], map: ['...wwwwwwww...', '..wwwwwwwwww..', '.wwwwwwwwwwww.', '.wHrrHwwHrrHw.', '.wHXrHwwHrXHw.', '.wwHHw##wHHww.', '..wwwX##Xwww..', '...wDwDDwDw...', '...w.w..w.w...', '#..wwwwwwww..#', '##..RRRRRR..##'] }
  ];
  const SCAFFOLD = ['gg..bb..bb..gg', '..vv..vv..vv..'];

  // ---- pixel art (left half; the engine mirrors it) -------------------------------
  const PAL = { y: '#ffd400', Y: '#fff3a0', s: '#ffc79a', k: '#20121c', o: '#ff7a1f', O: '#c4500c', w: '#ffffff', b: '#3f7bff', B: '#2347a8', c: '#00f0ff', C: '#b8fbff', m: '#b9c6d6' };
  const ART = {
    mason: [
      ['...yyyy', '..yYYyy', '..yyyyy', '.yyyyyy', '..ssssk', '..sskss', '...ssss', '..oOOOw', '.soooow', 's.oOOow', 's..bbbb', '...bb.b', '...BB..', '..kkk..'],
      ['.......', '...yyyy', '..yYYyy', '..yyyyy', '.yyyyyy', '..sskss', '..sskss', '...sskk', '.soOOow', 's.oooow', '..oOOow', '...bbbb', '..bbb.b', '..kkk..']],
    spark: [
      ['......C', '......c', '..c...c', '...c..c', '....cCC', '.....Cw', 'CccccwC', '.....Cw', '....cCC', '...c..c', '..c...c', '......c', '......C'],
      ['.......', '.c.....', '..c...c', '...C..c', '....CCC', '....Cwk', '..ccCww', '....Cwk', '....CCC', '...C..c', '..c...c', '.c.....', '.......']]
  };

  // ---- capsules ---------------------------------------------------------------------
  const CAPS = {
    E: ['WIDE', LIME, 15], L: ['LASER', RED, 11], C: ['CATCH', VIOLET, 15], F: ['FIREBALL', ORANGE, 8],
    S: ['SLOW', CYAN, 10], M: ['MULTIBALL', GOLD, 0], N: ['NET', WHITE, 0], '+': ['EXTRA BALL', PINK, 0]
  };
  const CAP_BAG = 'EEELLLCCFFSSMMMMNN';

  // ---- building walls -----------------------------------------------------------------
  function makeBrick(k, row, col, y0) {
    return { k: k, row: row, col: col, bx: L + col * CW + 1.5, x: L + col * CW + 1.5, y: y0 + row * CH, w: BW, h: BH, hp: KIND[k].hp || 1, on: true, back: 0, lives: k === 'R' ? 2 : 0, hot: 0, cap: '', drip: 0, slide: null };
  }
  function buildWall(g, S) {
    const r = g.rng('stage' + g.level), remix = g.rules === 'remix';
    S.bricks = []; S.closed = false; S.wall = null; S.boss = null;
    if (!remix) {
      const cut = CUTS[(g.level - 1) % CUTS.length];
      for (let row = 0; row < 8; row++) for (let c = 0; c < COLS; c++) if (cut(row, c)) S.bricks.push(makeBrick(CLASSIC_ROW[row], row, c, BY));
      S.closed = g.level % CUTS.length === 1;
      S.title = ''; S.hue = [['#3a1036', '#0c1f40'], ['#0c3040', '#2a0f44'], ['#3a2208', '#0c2c3c'], ['#0e3318', '#2b0f38']][(g.level - 1) % 4];
      return;
    }
    if (g.level % 5 === 0) { buildBoss(g, S); return; }
    const n = g.level - 1 - Math.floor(g.level / 5), def = WALLS[n % WALLS.length], lap = Math.floor(n / WALLS.length);
    S.wall = def; S.title = def.name; S.hue = def.hue;
    def.map.forEach((line, row) => {
      if (line.indexOf('.') < 0) S.closed = true;
      for (let c = 0; c < COLS; c++) {
        let k = line[lap % 2 ? COLS - 1 - c : c];
        if (k === '.') continue;
        if (lap && KIND[k].pts < 80 && r() < 0.12 * lap) k = r() < 0.7 ? 'H' : 'R'; // later laps are built tougher
        const b = makeBrick(k, row, c, BY - 12);
        if (def.slide && def.slide[row]) b.slide = def.slide[row];
        if (k === 'D') b.drip = 3 + r() * 4;
        S.bricks.push(b);
      }
    });
    // Capsules are hidden when the wall is built, so everybody's wall hides the same ones.
    const soft = S.bricks.filter((b) => b.k !== '#'), want = Math.round(soft.length / 9);
    for (let i = 0; i < want; i++) pick(soft, r).cap = i === 0 ? 'M' : pick(CAP_BAG, r);
    if (g.level % 3 === 0) pick(soft, r).cap = '+';
  }

  function startWall(g) {
    const S = g.state, remix = g.rules === 'remix';
    buildWall(g, S);
    S.intro = 0; S.wallT = 0; S.clear = 0; S.clean = true; S.mercy = 0; S.lasers = 0;
    S.caps = []; S.bolts = []; S.bugs = []; S.drips = []; S.rocks = []; S.blasts = []; S.pops = [];
    S.bugT = 9; S.laid = 0; S.net = false;
    S.modal = ''; S.modalT = 0; S.fire = 0; S.slow = 0; S.dent = 0; S.gum = 0; S.jam = 0;
    S.banner = { t: 1.9, a: 'WALL ' + g.level, b: S.title };
    rack(g, S);
    if (S.boss) { S.banner = { t: 2.6, a: 'THE FOREMAN', b: 'HE WOULD LIKE A WORD ABOUT HIS WALLS' }; g.audio.play('alarm'); g.music.play('boss'); } else g.music.play(remix ? 'yard' : 'stage');
  }

  // ---- ball and paddle -------------------------------------------------------------------
  function newBall(S) { return { x: S.px, y: PY - BR - 1, dx: 0, dy: -1, held: true, off: 6, holdT: 0, run: 0, idle: 0, trail: [], lost: false }; }
  /** Put a fresh ball on the paddle and forget the old one's speed. */
  function rack(g, S) { S.balls = [newBall(S)]; S.hits = 0; S.sawOrange = S.sawRed = S.shrunk = false; }

  function ballSpeed(g, S) {
    const lv = Math.min(1.26, 1 + (g.level - 1) * 0.03);
    if (g.rules === 'classic') {
      const step = (S.hits >= 4 ? 1 : 0) + (S.hits >= 12 ? 1 : 0) + (S.sawOrange ? 1 : 0) + (S.sawRed ? 1 : 0);
      return [315, 370, 430, 485, 540][step] * lv;
    }
    return Math.min(560, (335 + Math.min(S.hits, 24) * 6) * lv) * (S.slow > 0 ? 0.62 : 1);
  }
  function paddleHalf(S) {
    let w = WIDE;
    if (S.shrunk) w *= 0.5;
    if (S.modal === 'E') w *= 1.6;
    if (S.dent > 0) w *= 0.66;
    return w / 2;
  }
  function launch(g, S, b) {
    const a = clamp(b.off / S.half, -1, 1) * MAX_ANGLE;
    b.held = false; b.dx = Math.sin(a); b.dy = -Math.cos(a); b.idle = 0;
    g.audio.play('tock', { x: b.x });
  }
  /** Never too flat (it crawls), never dead vertical (it locks). */
  function tidy(b) {
    const n = Math.hypot(b.dx, b.dy) || 1;
    b.dx /= n; b.dy /= n;
    if (Math.abs(b.dy) < MIN_VERT) { b.dy = (b.dy > 0 ? 1 : -1) * MIN_VERT; b.dx = (b.dx < 0 ? -1 : 1) * Math.sqrt(1 - MIN_VERT * MIN_VERT); }
    else if (Math.abs(b.dx) < MIN_HORIZ) { b.dx = (b.dx < 0 ? -1 : 1) * MIN_HORIZ; b.dy = (b.dy > 0 ? 1 : -1) * Math.sqrt(1 - MIN_HORIZ * MIN_HORIZ); }
  }

  const hit = { t: 0, ax: 'y', sign: 1, inside: false };
  /** Swept circle against a box. Fills `hit`; true if touched within this move. */
  function sweep(x, y, dx, dy, b) {
    const x0 = b.x - BR, x1 = b.x + b.w + BR, y0 = b.y - BR, y1 = b.y + b.h + BR;
    if (Math.max(x, x + dx) < x0 || Math.min(x, x + dx) > x1 || Math.max(y, y + dy) < y0 || Math.min(y, y + dy) > y1) return false;
    if (x > x0 && x < x1 && y > y0 && y < y1) {
      const nx = clamp(x, b.x, b.x + b.w), ny = clamp(y, b.y, b.y + b.h);
      if ((x - nx) * (x - nx) + (y - ny) * (y - ny) >= BR * BR) return false;
      const dl = x - x0, dr = x1 - x, dt = y - y0, db = y1 - y, m = Math.min(dl, dr, dt, db);
      hit.ax = m === dl || m === dr ? 'x' : 'y'; hit.sign = m === dl || m === dt ? -1 : 1;
      if ((hit.ax === 'x' ? dx : dy) * hit.sign > 0) return false; // already leaving
      hit.t = 0; hit.inside = true;
      return true;
    }
    const tx0 = dx ? ((dx > 0 ? x0 : x1) - x) / dx : -Infinity, tx1 = dx ? ((dx > 0 ? x1 : x0) - x) / dx : Infinity;
    const ty0 = dy ? ((dy > 0 ? y0 : y1) - y) / dy : -Infinity, ty1 = dy ? ((dy > 0 ? y1 : y0) - y) / dy : Infinity;
    const t = Math.max(tx0, ty0);
    if (t < 0 || t > 1 || t >= Math.min(tx1, ty1)) return false;
    const cx = x + dx * t, cy = y + dy * t, kx = cx < b.x ? b.x : cx > b.x + b.w ? b.x + b.w : null, ky = cy < b.y ? b.y : cy > b.y + b.h ? b.y + b.h : null;
    if (kx !== null && ky !== null && Math.abs((kx - x) * dy - (ky - y) * dx) > BR * Math.hypot(dx, dy)) return false; // slips past the corner
    hit.t = t; hit.ax = tx0 > ty0 ? 'x' : 'y'; hit.sign = (hit.ax === 'x' ? dx : dy) > 0 ? -1 : 1; hit.inside = false;
    return true;
  }

  function offPaddle(g, S, b) {
    const rel = clamp((b.x - S.px) / S.half, -1, 1);
    b.y = PY - BR - 0.5; b.idle = 0; S.squash = 1;
    if (b.run >= 8) g.fx.text(b.x, PY - 26, 'RUN OF ' + b.run, { color: CYAN, size: 9 });
    b.run = 0;
    if (S.modal === 'C') { b.held = true; b.holdT = 4; b.off = b.x - S.px; g.audio.play('catch', { x: b.x }); return; }
    const a = rel * MAX_ANGLE;
    b.dx = Math.sin(a); b.dy = -Math.cos(a);
    S.hits++;
    if (g.rules === 'classic' && (S.hits === 4 || S.hits === 12)) g.fx.text(S.px, PY - 24, 'FASTER', { color: GOLD, size: 8 });
    g.audio.play('tock', { x: b.x });
    g.fx.burst(b.x, PY, { color: [PINK, WHITE], count: 7, speed: 150, life: 0.3, size: 2.5, angle: -Math.PI / 2, spread: 2 });
  }

  function moveBall(g, S, b, dt) {
    let left = 1;
    for (let guard = 0; guard < 8 && left > 1e-4; guard++) {
      tidy(b);
      const v = ballSpeed(g, S) * dt * left, dx = b.dx * v, dy = b.dy * v;
      let best = 1, what = '', brick = null, ax = '', sign = 0, inside = false;
      const plane = (t, name) => { if (t >= 0 && t < best) { best = t; what = name; } };
      if (dx < 0) plane(Math.max(0, (L + BR - b.x) / dx), 'left'); else plane(Math.max(0, (R - BR - b.x) / dx), 'right');
      if (dy < 0) plane(Math.max(0, (TOP + BR - b.y) / dy), 'top');
      else {
        if (b.y <= PY - BR + 0.01) { const t = (PY - BR - b.y) / dy; if (t <= best && Math.abs(b.x + dx * t - S.px) < S.half + BR + 1) plane(t, 'paddle'); }
        else if (b.y < PY + PH && Math.abs(b.x - S.px) < S.half + BR) plane(0, 'paddle'); // a late save still counts
        if (S.net && b.y <= 588) plane((588 - b.y) / dy, 'net');
      }
      const solids = S.boss ? S.bricks.concat(S.boss.parts) : S.bricks;
      for (const q of solids) {
        if (!q.on || !sweep(b.x, b.y, dx, dy, q)) continue;
        if (hit.t < best || (hit.t === best && what !== 'brick')) { best = hit.t; what = 'brick'; brick = q; ax = hit.ax; sign = hit.sign; inside = hit.inside; }
      }
      b.x += dx * best; b.y += dy * best; left *= 1 - best;
      if (what === 'left' || what === 'right') { b.dx = Math.abs(b.dx) * (what === 'left' ? 1 : -1); g.audio.play('wall', { x: b.x }); g.fx.burst(b.x, b.y, { color: WHITE, count: 3, speed: 80, life: 0.2, size: 2 }); }
      else if (what === 'top') ceiling(g, S, b);
      else if (what === 'paddle') { offPaddle(g, S, b); if (b.held) return; }
      else if (what === 'net') { b.dy = -Math.abs(b.dy); S.net = false; b.run = 0; g.audio.play('powerup'); g.fx.ring(b.x, 588, { color: WHITE, r: 160 }); }
      else if (what === 'brick') {
        const through = S.fire > 0 && !brick.part && brick.k !== '#';
        if (!through) {
          if (ax === 'x') b.dx = Math.abs(b.dx) * sign; else b.dy = Math.abs(b.dy) * sign;
          if (inside) { if (ax === 'x') b.x = sign < 0 ? brick.x - BR - 0.1 : brick.x + brick.w + BR + 0.1; else b.y = sign < 0 ? brick.y - BR - 0.1 : brick.y + brick.h + BR + 0.1; }
          b.x = clamp(b.x, L + BR, R - BR); b.y = Math.max(b.y, TOP + BR);
        }
        if (brick.part) strikeBoss(g, S, brick, S.fire > 0 ? 2 : 1, b); else strike(g, S, brick, S.fire > 0 ? 3 : 1, b);
      }
    }
    // A ball that has been rattling around up there for ages gets a nudge.
    b.idle += dt;
    if (b.idle > 11) { b.idle = 7; const a = Math.atan2(b.dy, b.dx) + (Math.random() - 0.5) * 0.9; b.dx = Math.cos(a); b.dy = Math.sin(a); b.tired = true; }
    if (b.y > H + 16) b.lost = true;
  }

  function ceiling(g, S, b) {
    b.dy = Math.abs(b.dy);
    g.audio.play('wall', { x: b.x, rate: 1.3 });
    if (S.closed && !S.boss) g.medal('through');
    if (g.rules === 'classic' && !S.shrunk) {
      S.shrunk = true;
      g.audio.play('shrink'); g.fx.shake(5, 0.25); g.fx.text(S.px, PY - 26, 'HALF A PADDLE', { color: RED, size: 9 });
      g.fx.burst(S.px - S.half * 0.75, PY + 6, { color: PINK, count: 10, speed: 130 }); g.fx.burst(S.px + S.half * 0.75, PY + 6, { color: PINK, count: 10, speed: 130 });
    }
  }

  // ---- breaking things ---------------------------------------------------------------------
  const multOf = (run) => Math.min(8, 1 + Math.floor(run / 4));
  function score(g, S, n, x, y, b, quiet) {
    const k = g.rules === 'remix' && b ? multOf(b.run) : 1;
    g.addScore(n * k);
    if (!quiet || k > 1) g.fx.text(x, y, n * k, { size: k > 3 ? 11 : 8, color: k > 3 ? CYAN : k > 1 ? GOLD : WHITE, life: 0.6 });
  }

  function strike(g, S, q, dmg, b) {
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    q.hot = 0.09;
    if (q.k === '#' && dmg < 9 && !(b && b.tired)) {
      g.audio.play('clang', { x: cx }); g.fx.burst(b ? b.x : cx, b ? b.y : q.y + q.h, { color: WHITE, count: 4, speed: 120, life: 0.25, size: 2 });
      return;
    }
    if (b) { b.idle = 0; b.tired = false; b.run++; }
    q.hp -= q.k === '#' ? 99 : dmg;
    if (q.hp > 0) { g.audio.play('crack', { x: cx }); g.fx.burst(cx, cy, { color: KIND[q.k].c, count: 6, speed: 100, life: 0.3, size: 2.5 }); return; }
    q.on = false;
    S.pops.push({ x: q.x, y: q.y, k: q.k, t: 0 });
    if (g.rules === 'classic') {
      if (q.k === 'o' && !S.sawOrange) { S.sawOrange = true; g.fx.text(S.px, PY - 24, 'FASTER', { color: GOLD, size: 8 }); }
      if (q.k === 'r' && !S.sawRed) { S.sawRed = true; g.fx.text(S.px, PY - 24, 'FASTER', { color: RED, size: 8 }); }
    }
    score(g, S, KIND[q.k].pts, cx, cy, b, true);
    // Higher rows ring higher, and a long run climbs on top of that.
    g.audio.play('brick', { x: cx, rate: (1.5 - q.row * 0.07) * (1 + (b ? Math.min(b.run, 16) * 0.035 : 0)) });
    g.fx.burst(cx, cy, { color: [KIND[q.k].c, KIND[q.k].c, WHITE], count: 11, speed: 170, life: 0.5, size: 4, gravity: 260 });
    if (q.k === 'X') S.blasts.push({ x: cx, y: cy, t: 0.09 });
    if (q.k === 'R' && q.lives > 0) { q.lives--; q.back = 8; }
    if (q.cap) { S.caps.push({ x: cx, y: cy, k: q.cap, t: 0 }); q.cap = ''; }
  }

  function blast(g, S, e) {
    g.fx.explode(e.x, e.y, { color: ORANGE, scale: 1.7 }); g.fx.shake(6, 0.25); g.fx.hitstop(0.025);
    g.audio.play('explode', { x: e.x, rate: 0.9 + Math.random() * 0.3 });
    for (const q of S.bricks) if (q.on && Math.abs(q.x + q.w / 2 - e.x) < CW * 1.5 && Math.abs(q.y + q.h / 2 - e.y) < CH * 1.5) strike(g, S, q, 9, null);
    for (const m of S.bugs) if (!m.dead && Math.hypot(m.x - e.x, m.y - e.y) < 95) squash(g, S, m, null);
  }

  // ---- capsules, bolts --------------------------------------------------------------------------
  function takeCap(g, S, k) {
    const c = CAPS[k];
    g.audio.play('powerup', { x: S.px }); g.fx.ring(S.px, PY, { color: c[1], r: 80 });
    g.fx.text(S.px, PY - 26, c[0], { color: c[1], size: 11, life: 1.2 });
    g.addScore(100);
    if (k === '+') { g.setLives(g.lives + 1); return; }
    if (k === 'N') { S.net = true; return; }
    if (k === 'F') { S.fire = c[2]; return; }
    if (k === 'S') { S.slow = c[2]; return; }
    if (k === 'M') {
      const from = S.balls.find((b) => !b.held) || S.balls[0];
      [-1, 1].forEach((s) => {
        if (S.balls.length >= 9) return;
        const a = Math.atan2(from.dy, from.dx) + s * 0.45, b = newBall(S);
        b.x = from.x; b.y = from.y; b.held = false; b.dx = Math.cos(a); b.dy = from.held ? -Math.abs(Math.sin(a)) : Math.sin(a);
        S.balls.push(b);
      });
      if (S.balls.length >= 5) g.medal('multi');
      return;
    }
    if (S.modal === 'C' && k !== 'C') S.balls.forEach((b) => { if (b.held && b.holdT > 0) launch(g, S, b); });
    S.modal = k; S.modalT = c[2];
  }

  function updateBolts(g, S, dt) {
    S.gunT = Math.max(0, S.gunT - dt);
    if (S.modal === 'L' && g.input.isDown('a') && S.gunT <= 0 && S.down <= 0 && S.clear <= 0) {
      S.gunT = 0.2;
      [-1, 1].forEach((s) => S.bolts.push({ x: S.px + s * (S.half - 7), y: PY - 6 }));
      g.audio.play('laser', { x: S.px, vol: 0.7 });
    }
    S.bolts = S.bolts.filter((l) => {
      l.y -= 700 * dt;
      if (l.y < TOP) return false;
      for (const m of S.bugs) if (!m.dead && Math.abs(m.x - l.x) < 18 && Math.abs(m.y - l.y) < 18) { squash(g, S, m, null); return false; }
      for (const q of S.bricks) if (q.on && l.x > q.x - 2 && l.x < q.x + q.w + 2 && l.y > q.y && l.y < q.y + q.h + 12) { strike(g, S, q, 1, null); return false; }
      if (S.boss) for (const p of S.boss.parts) if (p.on && l.x > p.x && l.x < p.x + p.w && l.y > p.y && l.y < p.y + p.h) { strikeBoss(g, S, p, 0.34, null); return false; }
      return true;
    });
  }

  // ---- visitors: masons undo your work, sparks go for the paddle ------------------------------------
  function visit(g, S, r, kind) {
    const x = r() < 0.5 ? 120 : 680;
    S.bugs.push({ kind: kind, x: x, y: TOP + 6, t: 0, px: x, goal: null, lay: 0, dead: false, r: 15 });
    g.audio.play('hatch', { x: x });
  }
  function squash(g, S, m, b) {
    m.dead = true;
    if (b) { b.run++; b.idle = 0; }
    score(g, S, m.kind === 'mason' ? 300 : 200, m.x, m.y - 14, b);
    g.fx.explode(m.x, m.y, { color: m.kind === 'mason' ? '#ffd400' : CYAN, scale: 0.9 });
    g.audio.play('squash', { x: m.x });
  }
  function updateBugs(g, S, dt) {
    if (!S.boss && S.left > 10 && S.laid < 8 && S.balls.some((b) => !b.held)) S.bugT -= dt; // the last few bricks are yours alone
    if (S.bugT <= 0 && S.bugs.length < 1 + Math.floor(g.level / 4)) {
      const r = g.rng('bugs' + g.level);
      S.bugT = Math.max(6, 13 - g.level * 0.5) + r() * 4;
      visit(g, S, r, g.level > 1 && r() < 0.5 ? 'spark' : 'mason');
    }
    for (const m of S.bugs) {
      if (m.dead) continue;
      m.t += dt;
      if (m.kind === 'mason') {
        if (m.goal && m.goal.on) m.goal = null;
        if (!m.goal) { m.lay = 0; const gaps = S.boss || (S.left > 10 && S.laid < 8) ? S.bricks.filter((q) => !q.on && q.back <= 0 && !q.slide) : []; if (gaps.length) m.goal = gaps[Math.floor(g.rng('mason' + g.level)() * gaps.length)]; }
        if (m.goal) {
          const tx = m.goal.x + BW / 2, ty = m.goal.y - 9, d = Math.hypot(tx - m.x, ty - m.y), st = 85 * dt;
          if (d > st) { m.x += (tx - m.x) / d * st; m.y += (ty - m.y) / d * st; } else {
            m.x = tx; m.y = ty; m.lay += dt;
            if (m.lay > 1.5) { const q = m.goal; q.on = true; q.k = q.k === 'X' || q.k === '#' ? 'w' : q.k; q.hp = 1; q.hot = 0.2; m.goal = null; S.laid++; g.audio.play('lay', { x: m.x }); }
          }
        } else m.x = clamp(m.x + Math.sin(m.t * 1.2) * 60 * dt, L + 20, R - 20);
      } else {
        m.y += (62 + g.level * 2) * dt; m.x = clamp(m.px + Math.sin(m.t * 1.7) * 95 + (S.px - m.px) * clamp((m.y - 200) / 500, 0, 0.7), L + 14, R - 14);
        if (m.y > PY - 12 && m.y < PY + 16 && Math.abs(m.x - S.px) < S.half + 10 && S.down <= 0) {
          m.dead = true; S.jam = 1.1; g.audio.play('zap', { x: m.x }); g.fx.shake(5, 0.3); g.fx.text(S.px, PY - 26, 'JAMMED', { color: CYAN, size: 10 });
          g.fx.burst(m.x, m.y, { color: [CYAN, WHITE], count: 18, speed: 200, life: 0.4, streak: true });
        } else if (m.y > H + 20) m.dead = true;
      }
      if (!m.dead) for (const b of S.balls) {
        if (b.held || Math.hypot(b.x - m.x, b.y - m.y) > m.r + BR) continue;
        squash(g, S, m, b);
        if (m.kind === 'mason' && S.fire <= 0) b.dy = -b.dy;
        break;
      }
    }
    S.bugs = S.bugs.filter((m) => !m.dead);
  }

  function dent(g, S, x) {
    S.dent = 6; g.audio.play('shrink', { x: x }); g.fx.shake(7, 0.3); g.fx.text(S.px, PY - 26, 'DENTED', { color: RED, size: 10 });
    g.fx.burst(x, PY, { color: ['#c4513a', PINK], count: 16, speed: 190, life: 0.5, gravity: 300 });
  }
  function updateHazards(g, S, dt) {
    const r = g.rng('drip' + g.level), live = S.down <= 0 && S.clear <= 0;
    for (const q of S.bricks) {
      q.hot = Math.max(0, q.hot - dt);
      if (q.slide) { // back and forth at a steady pace
        const span = q.slide[0], p = ((S.wallT * q.slide[1] + span) % (span * 4) + span * 4) % (span * 4);
        q.x = q.bx + (p < span * 2 ? p - span : span * 3 - p);
      }
      if (q.back > 0) {
        q.back -= dt;
        if (q.back <= 0) {
          const inWay = S.balls.some((b) => b.x > q.x - 12 && b.x < q.x + q.w + 12 && b.y > q.y - 12 && b.y < q.y + q.h + 12);
          if (inWay) q.back = 0.1; else { q.on = true; q.hp = 1; q.hot = 0.15; g.audio.play('lay', { x: q.x }); }
        }
      }
      if (q.on && q.k === 'D' && live) {
        q.drip -= dt;
        if (q.drip <= 0) { q.drip = 5 + r() * 5; S.drips.push({ x: q.x + q.w / 2, y: q.y + q.h + 6, v: 60 }); g.audio.play('drip', { x: q.x }); }
      }
    }
    S.drips = S.drips.filter((d) => {
      d.v = Math.min(270, d.v + 260 * dt); d.y += d.v * dt;
      if (live && d.y > PY - 6 && d.y < PY + 14 && Math.abs(d.x - S.px) < S.half + 4) {
        S.gum = 3; g.audio.play('splat', { x: d.x }); g.fx.text(S.px, PY - 26, 'STICKY', { color: '#b7f04a', size: 10 });
        g.fx.burst(d.x, PY, { color: '#a6e03a', count: 12, speed: 120, life: 0.5, gravity: 300 });
        return false;
      }
      return d.y < H + 10;
    });
    S.rocks = S.rocks.filter((k) => {
      if (k.wait > 0) { k.wait -= dt; if (Math.random() < dt * 24) g.fx.burst(k.x + (Math.random() - 0.5) * 24, TOP + 4, { color: '#b58a70', count: 1, speed: 30, life: 0.6, gravity: 300, size: 2 }); return true; }
      k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.spin * dt;
      if (k.x < L + 14 || k.x > R - 14) { k.vx = -k.vx; k.x = clamp(k.x, L + 14, R - 14); }
      for (const b of S.balls) if (!b.held && Math.hypot(b.x - k.x, b.y - k.y) < 20) {
        b.run++; b.idle = 0; score(g, S, 100, k.x, k.y, b); g.audio.play('brick', { x: k.x }); g.fx.burst(k.x, k.y, { color: '#c4513a', count: 14, speed: 180, gravity: 260 });
        if (k.cap) S.caps.push({ x: k.x, y: k.y, k: k.cap, t: 0 });
        return false;
      }
      if (live && k.y > PY - 12 && k.y < PY + 16 && Math.abs(k.x - S.px) < S.half + 11) { dent(g, S, k.x); return false; }
      return k.y < H + 24;
    });
    const due = [];
    S.blasts = S.blasts.filter((e) => { e.t -= dt; if (e.t <= 0) due.push(e); return e.t > 0; });
    due.forEach((e) => blast(g, S, e)); // each may light more fuses
  }

  // ---- the Foreman -------------------------------------------------------------------------------
  const FW = 252, FH = 136, FY = 62;
  function part(side, w, hp) { return { part: true, on: true, side: side, x: 0, y: 0, w: w, h: FH, hp: hp, max: hp, hot: 0, open: 0, cool: 0 }; }
  function buildBoss(g, S) {
    const n = Math.floor(g.level / 5);
    S.title = 'THE FOREMAN'; S.hue = ['#4a1408', '#2a0d35'];
    S.boss = { n: n, x: 400, y: -170, parts: [part(0, FW, 18 + 5 * n)], phase: 0, act: '', t: 1.5, turn: 0, sway: 0, down: 0, gap: 0, split: 0, dying: 0, rise: 0, fired: 0 };
    place(S.boss);
    SCAFFOLD.forEach((line, row) => { for (let c = 0; c < COLS; c++) if (line[c] !== '.') { const b = makeBrick(line[c], row, c, 262); if (c % 5 === 0) b.cap = 'M'; else if (c % 6 === 1) b.cap = 'E'; S.bricks.push(b); } });
  }
  function place(B) {
    B.parts.forEach((p) => {
      p.y = B.y + (p.dy || 0);
      p.x = p.side === 0 ? B.x - FW / 2 : p.side < 0 ? B.x - B.gap - p.w : B.x + B.gap;
    });
  }
  function rock(S, x, y, vx, vy, cap) { S.rocks.push({ x: x, y: y, vx: vx, vy: vy, rot: 0, spin: (vx > 0 ? 1 : -1) * 4, wait: 0, cap: cap || '' }); }

  function updateBoss(g, S, dt) {
    const B = S.boss, r = g.rng('boss' + g.level);
    B.parts.forEach((p) => { p.hot = Math.max(0, p.hot - dt); p.cool = Math.max(0, p.cool - dt); });
    if (B.dying > 0) {
      const was = Math.floor(B.dying * 8);
      B.dying -= dt;
      if (Math.floor(B.dying * 8) !== was) { const x = B.x + (Math.random() - 0.5) * 300, y = B.y + Math.random() * FH; g.fx.explode(x, y, { color: pick(['#ff6a3a', GOLD, PINK], Math.random), scale: 1.5 }); g.audio.play('explode', { x: x, rate: 0.6 + Math.random() * 0.4 }); }
      if (B.dying <= 0) {
        g.fx.ring(B.x, B.y + 60, { color: WHITE, r: 460, life: 1, width: 9 }); g.fx.flash('#ffffff', 0.4); g.fx.shake(16, 0.9); g.audio.play('bigExplode');
        g.addScore(5000 * B.n); g.fx.text(400, 250, (5000 * B.n).toLocaleString('en-US'), { size: 24, color: GOLD, life: 2 });
        g.medal('boss'); S.boss = null;
        S.bricks.forEach((q) => { q.on = false; q.back = 0; }); S.rocks = []; S.bugs = [];
      }
      return;
    }
    if (B.y < FY && B.phase === 0) { B.y = Math.min(FY, B.y + 130 * dt); if (B.y >= FY) { B.phase = 1; g.fx.shake(10, 0.4); g.audio.play('slam'); } place(B); return; }
    if (B.split > 0) { // cracking in two, with plenty of warning
      B.split -= dt; B.gap = Math.max(0, 1 - B.split) * 26;
      if (Math.random() < dt * 20) g.fx.burst(B.x, B.y + Math.random() * FH, { color: [ORANGE, GOLD], count: 4, speed: 160, life: 0.4 });
      if (B.split <= 0) { B.act = ''; B.t = 1; B.phase = 3; }
      place(B); return;
    }
    if (B.phase === 1 && B.parts[0].hp <= B.parts[0].max * 0.5) {
      B.phase = 2; B.act = ''; B.t = 1; g.fx.shake(8, 0.4); g.audio.play('roar'); g.fx.text(B.x, B.y + FH + 24, 'NOW HE IS ANGRY', { color: RED, size: 12, life: 1.4 });
      S.caps.push({ x: B.x, y: B.y + FH, k: 'L', t: 0 });
    }
    const rage = B.phase === 1 ? 1 : B.phase === 2 ? 1.25 : B.parts.every((p) => p.on) ? 1.2 : 1.55, busy = B.act === 'slam' || B.act === 'clap';
    if (!busy) { B.sway += dt * rage * (B.phase === 1 ? 0.45 : 0.6); B.x += (400 + Math.sin(B.sway) * (B.phase === 3 ? 90 : 215) - B.x) * Math.min(1, dt * 2.2); }
    if (B.phase === 3) {
      if (B.act !== 'clap') B.gap += (70 + Math.sin(S.clock * 0.9) * 40 - B.gap) * Math.min(1, dt * 2);
      B.parts.forEach((p) => { p.dy = Math.sin(S.clock * 1.6 + p.side) * 14; });
    }
    const mouths = B.parts.filter((p) => p.on);
    const talker = mouths[B.turn % mouths.length];
    B.t -= dt * rage;
    if (!B.act) {
      mouths.forEach((p) => { p.open = Math.max(0, p.open - dt * 4); });
      if (B.t <= 0) {
        const list = B.phase === 1 ? ['spit', 'spit', 'call'] : B.phase === 2 ? ['slam', 'spit', 'call', 'spit'] : ['spit', 'clap', 'spit', 'call'];
        B.act = list[B.turn++ % list.length]; B.fired = 0; B.t = B.act === 'call' ? 0.8 : B.act === 'spit' ? 2.1 : 2.6; B.down = 0;
        if (B.act === 'slam' || B.act === 'clap') g.audio.play('alarm');
        if (B.act === 'clap' && mouths.length < 2) B.act = 'slam';
      }
    } else if (B.act === 'spit') {
      talker.open = Math.min(1, talker.open + dt * 1.7);
      const shots = B.phase === 1 ? 2 : 3;
      if (B.t < 1.25 - B.fired * 0.34 && B.fired < shots) {
        const x = talker.x + talker.w / 2, y = talker.y + 108, a = Math.atan2(PY - y, S.px - x + (r() - 0.5) * 150), v = 190 + 14 * B.n;
        rock(S, x, y, Math.cos(a) * v, Math.sin(a) * v, B.fired === 0 && r() < 0.4 ? pick('EMFSLN', r) : '');
        B.fired++; g.audio.play('spit', { x: x }); g.fx.burst(x, y, { color: [ORANGE, GOLD], count: 8, speed: 120, life: 0.3 });
      }
    } else if (B.act === 'call') {
      if (!B.fired) { B.fired = 1; if (S.bugs.length < 3) visit(g, S, r, B.phase === 1 || r() < 0.5 ? 'mason' : 'spark'); g.audio.play('roar'); }
    } else if (B.act === 'slam') {
      B.down += dt; // shake, drop, sit, climb back
      const k = B.down;
      B.y = k < 0.95 ? FY : k < 1.12 ? FY + 262 * ((k - 0.95) / 0.17) : k < 1.6 ? FY + 262 : Math.max(FY, FY + 262 * (1 - (k - 1.6) / 1.1));
      if (k >= 1.12 && !B.fired) {
        B.fired = 1; g.fx.shake(13, 0.45); g.audio.play('slam');
        for (let i = 0; i < 3 + Math.min(3, B.n); i++) S.rocks.push({ x: L + 40 + r() * 676, y: TOP - 14, vx: 0, vy: 250, rot: 0, spin: 3, wait: 0.7 + i * 0.28, cap: '' });
      }
      B.t = Math.max(0.1, k < 2.7 ? 1 : 0); if (k >= 2.7) B.t = 0;
    } else if (B.act === 'clap') {
      B.down += dt;
      const k = B.down, wide = 158;
      B.x += (400 - B.x) * Math.min(1, dt * 5);
      B.gap = k < 1.1 ? B.gap + (wide - B.gap) * Math.min(1, dt * 5) : k < 1.3 ? wide - (wide - 16) * ((k - 1.1) / 0.2) : 16;
      if (k >= 1.3 && !B.fired) {
        B.fired = 1; g.fx.shake(12, 0.4); g.audio.play('slam');
        [-1.6, -0.55, 0.55, 1.6].forEach((q) => rock(S, 400, B.y + FH, q * 80, 180, ''));
      }
      B.t = k < 2.1 ? 1 : 0;
    }
    if (B.act && B.t <= 0) { B.act = ''; B.t = 1.5; }
    place(B);
  }

  function strikeBoss(g, S, p, dmg, b) {
    const B = S.boss;
    if (!B || B.dying > 0 || B.phase === 0 || B.split > 0) { g.audio.play('clang'); return; }
    if (b) { b.run++; b.idle = 0; }
    if (p.cool > 0 && dmg >= 1) return;
    p.cool = 0.1; p.hp -= dmg; p.hot = 0.1;
    const x = b ? b.x : p.x + p.w / 2, y = b ? b.y : p.y + p.h;
    if (dmg >= 1) { score(g, S, 100, x, y + 16, b); g.fx.shake(3, 0.12); }
    g.audio.play('thud', { x: x, rate: 1.3 - 0.4 * p.hp / p.max }); g.fx.burst(x, y, { color: ['#d8603f', ORANGE, WHITE], count: 10, speed: 190, life: 0.45, gravity: 240 });
    if (p.hp > 0) return;
    if (p.side === 0) { // whole face: it splits
      B.parts = [part(-1, FW / 2, 5 + B.n * 2), part(1, FW / 2, 5 + B.n * 2)];
      B.split = 1.4; B.act = ''; B.gap = 0; B.y = Math.min(B.y, FY + 262); B.phase = 2.5;
      g.fx.hitstop(0.12); g.fx.flash(ORANGE, 0.3); g.fx.shake(14, 0.6); g.audio.play('bigExplode'); g.audio.play('roar');
      g.fx.text(B.x, B.y + FH + 26, 'NOW THERE ARE TWO', { color: ORANGE, size: 12, life: 1.6 });
      S.caps.push({ x: B.x, y: B.y + FH, k: 'M', t: 0 }); B.y = FY; place(B);
      return;
    }
    p.on = false;
    g.fx.explode(p.x + p.w / 2, p.y + p.h / 2, { color: '#ff6a3a', scale: 2.6 }); g.fx.shake(12, 0.5); g.audio.play('bigExplode', { x: p.x }); g.addScore(1500);
    if (B.act === 'clap') { B.act = ''; B.t = 1; }
    if (B.parts.every((q) => !q.on)) { B.dying = 1.8; S.rocks = []; g.music.stop(); g.fx.hitstop(0.15); }
  }

  // ---- flow -------------------------------------------------------------------------------------------
  function updatePaddle(g, S, dt) {
    const i = g.input, dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), x = i.pointer.x;
    if (S.mouseX === null) S.mouseX = x;
    if (Math.abs(x - S.mouseX) > 0.5) { S.mouseX = x; S.mouse = true; }
    if (dir) S.mouse = false;
    const limit = S.jam > 0 ? 90 : S.gum > 0 ? 250 : Infinity, was = S.px;
    if (S.mouse) S.px += clamp(S.mouseX - S.px, -limit * dt, limit * dt);
    else {
      S.keyT = dir ? S.keyT + dt : 0; // a tap nudges, a hold runs
      S.px += dir * Math.min(limit, S.keyT < 0.05 ? 330 : 580) * dt;
    }
    S.half += (paddleHalf(S) - S.half) * Math.min(1, dt * 14);
    S.px = clamp(S.px, L + S.half, R - S.half);
    S.lean += ((S.px - was) / Math.max(dt, 1e-4) / 600 - S.lean) * Math.min(1, dt * 10);
    ['jam', 'gum', 'dent', 'fire', 'slow'].forEach((k) => { S[k] = Math.max(0, S[k] - dt); });
    if (S.modal && (S.modalT -= dt) <= 0) {
      if (S.modal === 'C') S.balls.forEach((b) => { if (b.held && b.holdT > 0) launch(g, S, b); });
      S.modal = ''; g.audio.play('pause');
    }
  }

  function loseBall(g, S) {
    g.setLives(g.lives - 1); S.clean = false; S.down = 1.15;
    S.modal = ''; S.fire = S.slow = S.dent = S.gum = S.jam = 0; S.bolts = []; S.caps = []; S.rocks = S.rocks.filter((k) => k.wait <= 0 && k.y < 300);
    g.audio.play('die', { x: S.px }); g.fx.shake(10, 0.4); g.fx.flash(RED, 0.15); g.fx.hitstop(0.06);
    g.fx.burst(S.px, PY + 6, { color: [PINK, WHITE], count: 26, speed: 230, life: 0.7, gravity: 200 });
  }

  function updateBalls(g, S, dt) {
    const go = (g.input.pressed('a') || g.input.pointer.pressed) && S.intro > 0.5;
    for (const b of S.balls) {
      if (b.held) {
        b.off = clamp(b.off, -S.half, S.half); b.x = S.px + b.off; b.y = PY - BR - 1;
        if (b.holdT > 0) b.holdT -= dt;
        if (go || b.holdT < 0) { b.holdT = 0; launch(g, S, b); }
      } else moveBall(g, S, b, dt);
      b.trail.push(b.x, b.y, S.clock);
      while (b.trail.length && b.trail[2] < S.clock - 0.13) b.trail.splice(0, 3);
    }
    S.balls = S.balls.filter((b) => !b.lost);
    if (!S.balls.length) loseBall(g, S);
  }

  function checkClear(g, S, dt) {
    if (S.boss) return;
    const left = S.bricks.filter((q) => q.on && q.k !== '#').length;
    S.left = left;
    if (!left && !S.blasts.length) {
      S.clear = 1.7; S.caps = []; S.bolts = []; S.drips = []; S.rocks = []; S.bugs = [];
      const n = S.clean ? 1000 : 500;
      g.addScore(n); if (S.clean) g.medal('clear');
      S.banner = { t: 1.7, a: S.clean ? 'SWEPT CLEAN' : 'WALL DOWN', b: 'BONUS ' + n.toLocaleString('en-US') };
      S.balls.forEach((b) => g.fx.explode(b.x, b.y, { color: CYAN, scale: 0.7 }));
      g.fx.flash('#ffffff', 0.2); g.audio.play('levelup');
      return;
    }
    // Remix only: nobody should chase one last brick all afternoon. A few lasers, then it falls by itself.
    if (g.rules === 'remix' && (left <= 8 || S.wallT > 140) && (S.mercy += dt) > 15) {
      S.mercy = 0;
      if (left <= 8 && ++S.lasers > 3) { S.bricks.forEach((q) => { if (q.on && q.k !== '#') { q.lives = 0; strike(g, S, q, 9, null); } }); g.fx.text(400, 330, 'THE REST FELL DOWN', { color: GOLD, size: 12, life: 1.6 }); g.fx.shake(6, 0.3); } else S.caps.push({ x: S.px, y: 200, k: 'L', t: 0 });
    }
  }

  // ---- autopilot ----------------------------------------------------------------------------------------
  /** Where and when a falling ball reaches the paddle, folding in the side walls. */
  function landing(g, S, b) {
    const t = (PY - BR - b.y) / Math.max(0.01, b.dy) / ballSpeed(g, S), span = R - L - BR * 2;
    let x = (b.x + b.dx * ballSpeed(g, S) * t - L - BR) % (span * 2);
    if (x < 0) x += span * 2;
    return { t: t, x: L + BR + (x > span ? span * 2 - x : x) };
  }
  function autopilot(g, out) {
    const S = g.state;
    if (S.down > 0 || S.clear > 0) return;
    let first = null, f = null;
    for (const b of S.balls) if (!b.held && b.dy > 0 && b.y < PY) { const q = landing(g, S, b); if (!f || q.t < f.t) { f = q; first = b; } }
    let to = S.px;
    if (first) {
      if (S.botBall !== first || S.botHits !== S.hits) { // pick something worth aiming at, once per volley
        S.botBall = first; S.botHits = S.hits;
        const goals = S.boss ? S.boss.parts.filter((p) => p.on) : S.bricks.filter((q) => q.on && q.k !== '#');
        S.botRel = Math.random() * 1.2 - 0.6;
        for (let i = 0; i < 12 && goals.length; i++) {
          const q = pick(goals, Math.random), side = pick([0, 0, 1, 2], Math.random), cx = q.x + q.w * Math.random(), tx = side === 0 ? cx : side === 1 ? 2 * L - cx : 2 * R - cx;
          const a = Math.atan2(tx - f.x, PY - q.y - q.h);
          if (Math.abs(a) < MAX_ANGLE * 0.9) { S.botRel = a / MAX_ANGLE; break; }
        }
      }
      to = f.x - S.botRel * S.half * 0.96;
    } else if (S.balls.length) to = S.balls[0].held ? 400 + Math.sin(S.clock) * 120 : S.balls[0].x;
    if (!first || f.t > 0.9) {
      const c = S.caps.find((q) => q.y > 260);
      if (c) to = c.x;
      const bad = S.rocks.concat(S.drips).find((k) => k.y > 400 && k.y < PY && Math.abs(k.x - to) < S.half + 24);
      if (bad) to = bad.x + (bad.x < 400 ? 1 : -1) * (S.half + 34);
    }
    if (to - S.px > 4) out.right = true; else if (S.px - to > 4) out.left = true;
    out.a = Math.floor(g.time * 5) % 2 === 0;
  }

  // ---- drawing ---------------------------------------------------------------------------------------------
  function shade(hex, k) { // k < 0 darker, > 0 lighter
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')';
  }
  function brickArt(g, k, worn) {
    return g.draw.layer('brick' + k + (worn ? 'w' : ''), BW, BH, (c) => {
      const base = KIND[k].c;
      c.fillStyle = shade(base, -0.55); c.fillRect(0, 0, BW, BH);
      c.fillStyle = base; c.fillRect(1, 1, BW - 3, BH - 4);
      c.fillStyle = shade(base, 0.5); c.fillRect(1, 1, BW - 3, 2); c.fillRect(1, 1, 2, BH - 4);
      c.fillStyle = shade(base, -0.25); c.fillRect(3, BH - 7, BW - 5, 4);
      if ('rogybvpw'.indexOf(k) >= 0) { c.fillStyle = shade(base, 0.2); c.fillRect(7, 6, 10, 2); c.fillRect(30, 9, 13, 2); c.fillStyle = shade(base, -0.18); c.fillRect(21, 5, 6, 2); c.fillRect(11, 10, 8, 2); }
      const dark = '#10131d';
      if (k === '#' || k === 'H') {
        c.fillStyle = shade(base, -0.5); [[5, 5], [BW - 9, 5], [5, BH - 9], [BW - 9, BH - 9]].forEach((q) => c.fillRect(q[0], q[1], 3, 3));
        c.fillStyle = shade(base, 0.35);
        if (k === '#') for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(14 + i * 7, 13); c.lineTo(18 + i * 7, 4); c.lineTo(20 + i * 7, 4); c.lineTo(16 + i * 7, 13); c.fill(); } else c.fillRect(13, 7, 25, 2);
      }
      if (k === 'X') { c.fillStyle = dark; c.fillRect(14, 4, 23, 9); c.fillStyle = GOLD; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(16 + i * 7, 13); c.lineTo(20 + i * 7, 4); c.lineTo(23 + i * 7, 4); c.lineTo(19 + i * 7, 13); c.fill(); } }
      if (k === 'R') { c.fillStyle = dark; c.fillRect(23, 4, 4, 9); c.fillRect(20, 7, 10, 3); c.fillStyle = WHITE; c.fillRect(24, 5, 2, 7); c.fillRect(21, 8, 8, 1); }
      if (k === 'D') { c.fillStyle = dark; c.fillRect(17, 5, 16, 9); c.fillStyle = '#c8ff4a'; c.fillRect(19, 7, 12, 7); c.fillRect(22, 13, 5, 5); }
      if (worn) { c.strokeStyle = '#0a0a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 0); c.lineTo(25, 6); c.lineTo(19, 10); c.lineTo(27, BH); c.moveTo(25, 6); c.lineTo(38, 9); c.lineTo(44, 4); c.stroke(); }
    });
  }

  /** The back of the building: unlit masonry with two pools of coloured light. */
  function backdrop(g, S) {
    const h = S.hue;
    return g.draw.layer('yard' + h.join(''), W, H, (c) => {
      c.fillStyle = '#07070d'; c.fillRect(0, 0, W, H);
      for (let y = 0, r = 0; y < H; y += 24, r++) for (let x = -(r % 2) * 32; x < W; x += 64) { const v = 11 + Math.random() * 7; c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 7) + ')'; c.fillRect(x + 1, y + 1, 62, 22); }
      c.globalCompositeOperation = 'lighter';
      [[190, 170, 400, h[0]], [640, 430, 420, h[1]], [420, 40, 330, h[1]]].forEach((q) => { const f = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); f.addColorStop(0, q[3]); f.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.95; c.fillStyle = f; c.fillRect(0, 0, W, H); });
    });
  }
  function pipes(g) {
    return g.draw.layer('pipes', W, H, (c) => {
      const tube = (x, y, w, h) => { const v = w > h, f = v ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0); [[0, '#151a26'], [0.3, '#8b9bb0'], [0.45, '#4b586c'], [1, '#0d111a']].forEach((s) => f.addColorStop(s[0], s[1])); c.fillStyle = f; c.fillRect(x, y, w, h); };
      tube(3, 3, 16, H); tube(781, 3, 16, H); tube(3, 3, 794, 16);
      c.fillStyle = PINK; c.globalAlpha = 0.8; c.fillRect(L - 3, TOP - 3, 2, H); c.fillRect(R + 1, TOP - 3, 2, H); c.fillRect(L - 3, TOP - 3, R - L + 6, 2); c.globalAlpha = 1;
      for (let i = 0; i < 5; i++) [[1, 60 + i * 130, 20, 12], [779, 60 + i * 130, 20, 12]].forEach((q) => { c.fillStyle = '#2b3446'; c.fillRect(q[0], q[1], q[2], q[3]); c.fillStyle = '#a9b8ca'; c.fillRect(q[0], q[1], q[2], 2); c.fillStyle = '#0a0d14'; c.fillRect(q[0] + 3, q[1] + 5, 3, 3); c.fillRect(q[0] + q[2] - 6, q[1] + 5, 3, 3); });
      [120, 680].forEach((x) => { c.fillStyle = '#1b2130'; c.fillRect(x - 26, 2, 52, 19); c.fillStyle = GOLD; for (let i = 0; i < 5; i++) c.fillRect(x - 24 + i * 11, 16, 6, 4); });
    });
  }

  function drawPaddle(g, ctx, S) {
    const x = S.px + (S.jam > 0 ? (Math.random() - 0.5) * 5 : 0), h = S.half, y = PY + S.squash * 3;
    const col = S.modal ? CAPS[S.modal][1] : PINK, pulse = 0.75 + 0.25 * Math.sin(S.clock * 6);
    g.draw.halo(ctx, x - h * 0.5, y + 7, h * 0.9 + 10, col, 0.35); g.draw.halo(ctx, x + h * 0.5, y + 7, h * 0.9 + 10, col, 0.35);
    ctx.fillStyle = '#1a2030'; ctx.fillRect(x - h + 3, y, h * 2 - 6, PH);
    ctx.fillStyle = '#c9d6e6'; ctx.fillRect(x - h + 3, y, h * 2 - 6, 3); ctx.fillStyle = '#66748a'; ctx.fillRect(x - h + 3, y + 3, h * 2 - 6, 3);
    ctx.fillStyle = col; ctx.globalAlpha = pulse; ctx.fillRect(x - h + 15, y + 6, h * 2 - 30, 4); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 5 + S.lean * 8, y + 6, 10, 4);
    [-1, 1].forEach((s) => { // end caps
      const q = x + s * (h - 6);
      ctx.fillStyle = col; ctx.fillRect(q - 6, y - 1, 12, PH + 2); ctx.fillStyle = shade(col, 0.55); ctx.fillRect(q - 6, y - 1, 12, 3); ctx.fillStyle = shade(col, -0.45); ctx.fillRect(q - 6, y + PH - 3, 12, 4);
      if (S.modal === 'L') { ctx.fillStyle = '#c9d6e6'; ctx.fillRect(q - 3, y - 10, 6, 10); ctx.fillStyle = RED; ctx.fillRect(q - 1.5, y - 12, 3, 5); }
    });
    if (S.gum > 0) { ctx.fillStyle = '#a6e03a'; for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * h * 0.27 - 4, y + PH - 2, 8, 5 + Math.sin(i * 2 + S.clock * 3) * 3); }
    if (S.dent > 0) { ctx.fillStyle = '#07070d'; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x, y + 6); ctx.lineTo(x + 8, y); ctx.fill(); }
    if (S.jam > 0) { ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(x - h + i * h / 4, y + 5 + (Math.random() - 0.5) * 22); ctx.stroke(); }
    if (S.modal === 'C') { ctx.strokeStyle = VIOLET; ctx.globalAlpha = pulse; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - h, y - 4); ctx.quadraticCurveTo(x, y - 11, x + h, y - 4); ctx.stroke(); ctx.globalAlpha = 1; }
  }

  function drawBall(g, ctx, S, b) {
    const fire = S.fire > 0, k = g.rules === 'remix' ? multOf(b.run) : 1, col = fire ? ORANGE : k > 3 ? CYAN : k > 1 ? GOLD : '#9fd0ff';
    for (let i = 0; i < b.trail.length; i += 3) {
      const a = 1 - (S.clock - b.trail[i + 2]) / 0.14;
      if (a > 0) g.draw.halo(ctx, b.trail[i], b.trail[i + 1], (fire ? 15 : 9) * a + 2, col, a * 0.35);
    }
    g.draw.halo(ctx, b.x, b.y, fire ? 28 : 22, col, 0.8);
    ctx.fillStyle = fire ? '#ffd9a0' : '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, TAU); ctx.fill();
    ctx.fillStyle = fire ? ORANGE : '#b7cfe8'; ctx.beginPath(); ctx.arc(b.x + 1.5, b.y + 2, 3.4, 0, TAU); ctx.fill();
  }

  /** The Foreman's hide: courses of real brick, with chips taken out of the edge. */
  function hide(g) {
    return g.draw.layer('foreman', FW, FH, (c) => {
      c.fillStyle = '#4b2a24'; c.fillRect(0, 0, FW, FH);
      for (let y = 0, r = 0; y < FH; y += 17, r++) for (let x = -(r % 2) * 21; x < FW; x += 42) {
        const m = pick(['#b8452f', '#a53a28', '#c65238', '#98331f'], Math.random);
        c.fillStyle = m; c.fillRect(x + 1.5, y + 1.5, 39, 14); c.fillStyle = shade(m, 0.25); c.fillRect(x + 1.5, y + 1.5, 39, 2); c.fillStyle = shade(m, -0.3); c.fillRect(x + 1.5, y + 13, 39, 2.5);
      }
      c.globalCompositeOperation = 'destination-out';
      [[0, 0, 12, 7], [0, 7, 5, 6], [FW - 9, 0, 9, 9], [FW - 16, 0, 7, 4], [0, FH - 9, 8, 9], [FW - 14, FH - 6, 14, 6], [FW - 5, FH - 14, 5, 8], [92, 0, 11, 4], [170, FH - 5, 13, 5]].forEach((q) => c.fillRect(q[0], q[1], q[2], q[3]));
    });
  }
  function drawBoss(g, ctx, S) {
    const B = S.boss, look = S.balls.find((b) => !b.held) || { x: S.px, y: PY };
    const angry = B.phase >= 2 ? 1 : 0, shaking = (B.act === 'slam' && B.down < 0.95) || (B.act === 'clap' && B.down < 1.1 && B.down > 0.6) || B.split > 0 || B.dying > 0;
    if (B.act === 'slam' && B.down < 1.12) { // the shadow says where
      const w = FW * (B.parts[0].side ? 0.5 : 1), p = B.parts.find((q) => q.on) || B.parts[0];
      ctx.fillStyle = RED; ctx.globalAlpha = 0.1 + 0.12 * (Math.floor(B.down * 12) % 2); ctx.fillRect(p.x, p.y + FH, w, 262); ctx.globalAlpha = 1;
    }
    for (const p of B.parts) {
      if (!p.on) continue;
      const jx = shaking ? (Math.random() - 0.5) * 7 : 0, hot = p.hot > 0, half = p.side !== 0;
      g.draw.halo(ctx, p.x + p.w / 2, p.y + FH / 2, half ? 130 : 200, '#ff5a2a', 0.22 + angry * 0.12);
      ctx.save();
      ctx.translate(p.x + jx, p.y);
      ctx.drawImage(hide(g), p.side > 0 ? FW / 2 : 0, 0, p.w, FH, 0, 0, p.w, FH);
      if (p.side > 0) ctx.translate(-FW / 2, 0); // both halves share the whole face's layout
      const eyes = p.side === 0 ? [76, 176] : p.side < 0 ? [68] : [184];
      for (const ex of eyes) {
        const wx = p.x + ex - (p.side > 0 ? FW / 2 : 0), a = Math.atan2(look.y - p.y - 48, look.x - wx), left = ex < FW / 2;
        ctx.fillStyle = '#1c0d10'; ctx.fillRect(ex - 23, 27, 46, 42);
        ctx.fillStyle = angry ? '#ffe9a8' : '#f3f7ff'; ctx.fillRect(ex - 19, 31, 38, 34);
        ctx.fillStyle = '#c4cbe0'; ctx.fillRect(ex - 19, 59, 38, 6);
        ctx.fillStyle = angry ? RED : '#1b57c9'; ctx.fillRect(ex - 9 + Math.cos(a) * 9, 39 + Math.sin(a) * 7, 18, 18);
        ctx.fillStyle = '#05050a'; ctx.fillRect(ex - 5 + Math.cos(a) * 11, 43 + Math.sin(a) * 8, 10, 10); ctx.fillStyle = '#fff'; ctx.fillRect(ex - 6 + Math.cos(a) * 9, 41 + Math.sin(a) * 7, 4, 4);
        ctx.fillStyle = '#2a1210'; // brow leans in as he loses his temper
        const lo = 24 + angry * 14, hi = 20 - angry * 8;
        ctx.beginPath(); ctx.moveTo(ex - 27, left ? hi : lo); ctx.lineTo(ex + 27, left ? lo : hi); ctx.lineTo(ex + 27, (left ? lo : hi) + 12); ctx.lineTo(ex - 27, (left ? hi : lo) + 12); ctx.fill();
      }
      const open = p.open * 26, mx = p.side === 0 ? 66 : p.side < 0 ? 40 : 132, mw = p.side === 0 ? 120 : 80;
      ctx.fillStyle = '#1c0d10'; ctx.fillRect(mx, 86, mw, 18 + open);
      if (open > 3) { ctx.fillStyle = '#ff7a1f'; ctx.globalAlpha = p.open * 0.9; ctx.fillRect(mx + 12, 94, mw - 24, open); ctx.fillStyle = GOLD; ctx.fillRect(mx + 26, 97, mw - 52, Math.max(1, open - 7)); ctx.globalAlpha = 1; }
      ctx.fillStyle = '#e9e2d0';
      for (let i = 0; i < mw / 16 - 0.5; i++) { ctx.fillRect(mx + 3 + i * 16, 86, 12, 8); if (i % 2) ctx.fillRect(mx + 3 + i * 16, 97 + open, 12, 7); }
      const hurt = p.side === 0 ? 1 - p.hp / p.max : 0.7 + 0.3 * (1 - p.hp / p.max);
      ctx.strokeStyle = '#14080a'; ctx.lineWidth = 3;
      [[[126, 0], [118, 20], [132, 34], [122, 60], [130, 84]], [[20, 136], [34, 112], [26, 96], [44, 80]], [[236, 20], [214, 26], [218, 8]], [[214, 136], [206, 116], [222, 100], [212, 78]]].forEach((k, i) => { if (hurt > 0.15 + i * 0.2) { ctx.beginPath(); k.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.stroke(); } });
      if (half) { ctx.fillStyle = ORANGE; for (let y = 0; y < FH; y += 8) ctx.fillRect(FW / 2 + (p.side < 0 ? -4 - (y % 24) / 4 : (y % 24) / 4), y, 4, 8); }
      if (hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffb090'; ctx.fillRect(p.side > 0 ? FW / 2 : 0, 0, p.w, FH); }
      ctx.restore();
    }
    const total = B.parts[0].side === 0 ? B.parts[0].hp / B.parts[0].max * 0.62 + 0.38 : B.parts.reduce((n, p) => n + Math.max(0, p.hp) / p.max, 0) * 0.19;
    ctx.fillStyle = 'rgba(234,246,255,.16)'; ctx.fillRect(250, 30, 300, 7); ctx.fillStyle = total < 0.38 ? RED : ORANGE; ctx.fillRect(250, 30, 300 * clamp(total, 0, 1), 7);
    ctx.fillStyle = '#fff'; ctx.fillRect(250 + 300 * 0.38, 28, 2, 11); ctx.fillRect(250 + 300 * 0.69, 28, 2, 11);
  }

  function render(g, ctx) {
    const S = g.state, sp = g.sprites;
    ctx.drawImage(backdrop(g, S), 0, 0);
    if (S.boss) drawBoss(g, ctx, S);
    for (const q of S.bricks) {
      if (!q.on) {
        if (q.back > 0 && q.back < 3) { ctx.strokeStyle = KIND.R.c; ctx.globalAlpha = 0.25 + (3 - q.back) * 0.22; ctx.lineWidth = 1.5; ctx.strokeRect(q.x + 1, q.y + 1, BW - 2, BH - 2); ctx.fillStyle = KIND.R.c; ctx.globalAlpha *= 0.4; const h = BH * (1 - q.back / 3); ctx.fillRect(q.x, q.y + BH - h, BW, h); ctx.globalAlpha = 1; }
        continue;
      }
      const drop = clamp(S.intro * 2.6 - (9 - q.row) * 0.07 - q.col * 0.02, 0, 1), y = q.y - (1 - drop) * (1 - drop) * 330;
      ctx.drawImage(brickArt(g, q.k, q.k === 'H' && q.hp < 2), q.x, y);
      if (q.k === 'X') g.draw.halo(ctx, q.x + BW / 2, y + 9, 24 + Math.sin(S.clock * 7 + q.col) * 5, ORANGE, 0.5);
      if (q.k === 'D' && q.drip < 1) { const s = (1 - q.drip) * 9; ctx.fillStyle = '#c8ff4a'; ctx.beginPath(); ctx.arc(q.x + BW / 2, y + BH + s * 0.6, s * 0.7, 0, TAU); ctx.fill(); }
      if (q.hot > 0) { ctx.globalAlpha = q.hot * 7 > 1 ? 1 : q.hot * 7; ctx.fillStyle = '#fff'; ctx.fillRect(q.x, y, BW, BH); ctx.globalAlpha = 1; }
    }
    for (const p of S.pops) { // the brick jumps, whitens and is gone
      const k = p.t / 0.16, s = 1 + k * 0.35;
      ctx.globalAlpha = 1 - k; ctx.fillStyle = k < 0.35 ? '#fff' : KIND[p.k].c;
      ctx.fillRect(p.x + BW / 2 * (1 - s), p.y + BH / 2 * (1 - s), BW * s, BH * s); ctx.globalAlpha = 1;
    }
    for (const m of S.bugs) {
      if (m.kind === 'mason') {
        if (m.lay > 0 && m.goal) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.5 * (Math.floor(m.t * 8) % 2); ctx.strokeRect(m.goal.x, m.goal.y, BW, BH); ctx.globalAlpha = 0.5; ctx.fillStyle = GOLD; ctx.fillRect(m.goal.x, m.goal.y, BW * m.lay / 1.5, BH); ctx.globalAlpha = 1; }
        g.draw.halo(ctx, m.x, m.y + 13, 14 + Math.random() * 5, ORANGE, m.lay > 0 ? 0 : 0.8);
      }
      g.draw.halo(ctx, m.x, m.y, 30, m.kind === 'mason' ? '#ffd400' : CYAN, 0.45);
      sp.draw(ctx, m.kind, m.x, m.y, { frame: Math.floor(m.t * (m.lay > 0 ? 7 : 11)), rot: m.kind === 'spark' ? m.t * 2 : 0 });
    }
    for (const d of S.drips) { g.draw.halo(ctx, d.x, d.y, 15, '#a6e03a', 0.7); ctx.fillStyle = '#c8ff4a'; ctx.beginPath(); ctx.arc(d.x, d.y, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(d.x - 4.5, d.y - 1); ctx.lineTo(d.x, d.y - 13); ctx.lineTo(d.x + 4.5, d.y - 1); ctx.fill(); }
    for (const k of S.rocks) {
      if (k.wait > 0) { ctx.fillStyle = RED; ctx.globalAlpha = 0.35 + 0.35 * (Math.floor(S.clock * 10) % 2); ctx.beginPath(); ctx.moveTo(k.x - 9, TOP + 4); ctx.lineTo(k.x + 9, TOP + 4); ctx.lineTo(k.x, TOP + 18); ctx.fill(); ctx.globalAlpha = 1; continue; }
      g.draw.halo(ctx, k.x, k.y, 24, k.cap ? GOLD : '#ff5a2a', 0.6);
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot);
      ctx.fillStyle = '#5b1d12'; ctx.fillRect(-14, -9, 28, 18); ctx.fillStyle = k.cap ? '#e8a52f' : '#e0603c'; ctx.fillRect(-13, -8, 25, 14); ctx.fillStyle = '#ffb090'; ctx.fillRect(-13, -8, 25, 3); ctx.fillStyle = '#5b1d12'; ctx.fillRect(-3, -8, 2, 7); ctx.fillRect(4, -1, 2, 7);
      ctx.restore();
    }
    for (const c of S.caps) {
      const q = CAPS[c.k], w = 19;
      g.draw.halo(ctx, c.x, c.y, 28, q[1], 0.55);
      ctx.fillStyle = shade(q[1], -0.5); ctx.beginPath(); ctx.arc(c.x - w + 9, c.y, 11, Math.PI / 2, Math.PI * 1.5); ctx.arc(c.x + w - 9, c.y, 11, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.fillStyle = q[1]; ctx.beginPath(); ctx.arc(c.x - w + 9, c.y, 9, Math.PI / 2, Math.PI * 1.5); ctx.arc(c.x + w - 9, c.y, 9, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(c.x - 12, c.y - 7, 24, 2);
      ctx.fillStyle = '#0a0a14'; ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, TAU); ctx.fill();
      g.draw.text(ctx, c.k, c.x + 0.5, c.y + 5, { size: 9, color: q[1], align: 'center' });
    }
    for (const l of S.bolts) { g.draw.halo(ctx, l.x, l.y, 14, RED, 0.8); ctx.fillStyle = RED; ctx.fillRect(l.x - 2, l.y - 10, 4, 18); ctx.fillStyle = '#fff'; ctx.fillRect(l.x - 1, l.y - 8, 2, 13); }
    ctx.drawImage(pipes(g), 0, 0);
    if (S.net) { ctx.strokeStyle = WHITE; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(S.clock * 5); ctx.beginPath(); for (let x = L; x <= R; x += 14) ctx.lineTo(x, 588 + ((x - L) / 14 % 2 ? 4 : 0)); ctx.stroke(); ctx.globalAlpha = 1; }
    if (S.down <= 0) drawPaddle(g, ctx, S);
    for (const b of S.balls) drawBall(g, ctx, S, b);

    for (let i = 0; i < Math.min(6, g.lives - 1); i++) { ctx.fillStyle = '#c9d6e6'; ctx.fillRect(34 + i * 32, 584, 24, 3); ctx.fillStyle = PINK; ctx.fillRect(34 + i * 32, 587, 24, 3); }
    let x = 766;
    [[S.modal, S.modalT], [S.fire > 0 ? 'F' : '', S.fire], [S.slow > 0 ? 'S' : '', S.slow]].forEach((q) => {
      if (!q[0]) return;
      const c = CAPS[q[0]];
      g.draw.text(ctx, c[0], x, 586, { size: 8, color: c[1], align: 'right' }); ctx.fillStyle = c[1]; ctx.fillRect(x - 72 * clamp(q[1] / c[2], 0, 1), 590, 72 * clamp(q[1] / c[2], 0, 1), 3); x -= 88;
    });
    if (g.rules === 'remix') {
      const k = S.balls.reduce((n, b) => Math.max(n, multOf(b.run)), 1);
      if (k > 1) g.draw.text(ctx, 'x' + k, 764, 540, { size: 14 + k, color: k > 3 ? CYAN : GOLD, align: 'right', glow: true });
    }
    if (S.banner.t > 0) {
      ctx.globalAlpha = Math.min(1, S.banner.t * 3);
      g.draw.text(ctx, S.banner.a, 400, 370, { size: 24, color: S.boss ? RED : CYAN, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, 400, { size: 10, color: WHITE, align: 'center' });
      ctx.globalAlpha = 1;
    } else if (S.down <= 0 && S.balls.some((b) => b.held && b.holdT <= 0) && Math.floor(S.clock * 2) % 2) g.draw.text(ctx, 'SERVE', 400, 380, { size: 12, color: GOLD, align: 'center' });
  }

  // ---- boot ----------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'brick-breaker',
    hud: ['lives', 'level'], levelName: 'WALL',
    controlsHelp: [[['left', 'right'], 'Move, or use the mouse'], ['a', 'Serve'], ['a', 'Laser, let go of a caught ball', 'remix']],
    sounds: {
      tock: [['square', 245, 245, 0, 0.06, 0.13], ['triangle', 490, 490, 0, 0.09, 0.12]],
      wall: [['square', 160, 160, 0, 0.035, 0.07]],
      brick: [['square', 520, 520, 0, 0.045, 0.1], ['pulse', 780, 780, 0.03, 0.09, 0.07], ['noise', 3400, 'highpass', 0, 0.04, 0.07]],
      crack: [['noise', 2600, 'bandpass', 0, 0.09, 0.2], ['square', 300, 210, 0, 0.06, 0.08]],
      clang: [['triangle', 1980, 1900, 0, 0.12, 0.09], ['square', 1330, 1300, 0, 0.05, 0.04]],
      shrink: [['sawtooth', 520, 120, 0, 0.3, 0.14], ['square', 260, 60, 0, 0.3, 0.08]],
      catch: [['sine', 340, 220, 0, 0.12, 0.2]],
      lay: [['noise', 700, 'lowpass', 0, 0.08, 0.2], ['triangle', 330, 440, 0.05, 0.08, 0.12]],
      hatch: [['square', 110, 160, 0, 0.18, 0.08], ['noise', 900, 'lowpass', 0.05, 0.15, 0.1]],
      squash: [['pulse', 900, 180, 0, 0.18, 0.14], ['noise', 1500, 'lowpass', 0, 0.15, 0.15]],
      zap: [['sawtooth', 90, 1400, 0, 0.09, 0.12], ['sawtooth', 1200, 70, 0.09, 0.25, 0.12], ['noise', 5000, 'highpass', 0, 0.3, 0.12]],
      drip: [['sine', 900, 420, 0, 0.09, 0.09]], splat: [['noise', 500, 'lowpass', 0, 0.16, 0.25], ['sine', 200, 80, 0, 0.14, 0.15]],
      spit: [['sawtooth', 160, 60, 0, 0.18, 0.16], ['noise', 900, 'lowpass', 0, 0.14, 0.2]],
      thud: [['square', 130, 62, 0, 0.14, 0.2], ['noise', 1200, 'lowpass', 0, 0.12, 0.25]],
      slam: [['sine', 92, 30, 0, 0.5, 0.42], ['noise', 420, 'lowpass', 0, 0.4, 0.4]],
      roar: [['sawtooth', 74, 118, 0, 0.35, 0.16], ['sawtooth', 121, 58, 0.3, 0.5, 0.18], ['noise', 460, 'lowpass', 0, 0.8, 0.18]]
    },
    music: {
      // Classic is nearly bare: the ball is the lead instrument.
      stage: { bpm: 104, layers: [
        { wave: 'triangle', vol: 0.17, notes: 'D2 . . D2 . . F2 . G2 . . G2 . . A2 . D2 . . D2 . . C3 . Bb2 . . A2 . G2 F2 .' },
        { drums: 'k.....h.s.....h.', vol: 0.55 },
        { wave: 'pulse', vol: 0.022, min: 0.3, echo: true, notes: 'D4 . A4 . . . F4 . . . G4 . . . . . D4 . A4 . . . C5 . . . A4 . . . . .' },
        { drums: '..h...h.k.h...h.', vol: 0.6, min: 0.5 }] },
      yard: { bpm: 116, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'G2 . G2 . . Bb2 . G2 . . C3 . C#3 C3 Bb2 . G2 . G2 . . F2 . G2 . . D3 . C3 Bb2 F2 .' },
        { drums: 'k..h..k.s..hk.h.', vol: 0.8 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'G4 - . Bb4 - . D5 - - . C5 . Bb4 . G4 . . . F4 . G4 - - - . . . . . . . . G4 - . Bb4 - . F5 - - . D5 . C5 . Bb4 . . . C5 . G4 - - - . . D4 . F4 . G4 .' },
        { wave: 'square', vol: 0.014, min: 0.35, notes: 'G5 . D5 . Bb5 . G5 . C6 . G5 . Bb5 . F5 .' },
        { drums: 'hhhhhhhhhhhhhhhh', vol: 0.45, min: 0.55 }] },
      boss: { bpm: 96, layers: [
        { wave: 'sawtooth', vol: 0.09, notes: 'C2 - C2 . C2 . D#2 . C2 - C2 . F#2 . F2 . C2 - C2 . C2 . D#2 . G#2 - G2 . F#2 - F2 .' },
        { drums: 'k.k.s..kk.k.s.ss', vol: 0.95 },
        { wave: 'square', vol: 0.028, echo: true, notes: 'C4 - - - - - D#4 - F#4 - - - F4 - D#4 - C4 - - - - - - - . . . . . . . . G#4 - - - - - G4 - F#4 - - - D#4 - F4 - C4 - - - B3 - - - . . . . . . . .' },
        { wave: 'pulse', vol: 0.02, min: 0.4, notes: 'C5 D#5 F#5 D#5 C5 D#5 F#5 A5 G#5 G5 F#5 D#5 C5 B4 C5 .' }] }
    },

    init(g) {
      if (!drawn) { Object.keys(ART).forEach((k) => g.sprites.define(k, { pal: PAL, frames: ART[k], mirror: true, scale: 2 })); drawn = true; }
      const S = g.state;
      Object.assign(S, { px: 400, half: WIDE / 2, mouseX: null, mouse: false, keyT: 0, lean: 0, squash: 0, clock: 0, down: 0, gunT: 0, nextLife: g.rules === 'classic' ? 10000 : 30000, botBall: null, botHits: -1, botRel: 0, left: 0 });
      g.setLives(3); g.setLevel(1);
      startWall(g);
      if (g.demo) S.banner.t = 0.6;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.wallT += dt; S.intro += dt;
      S.banner.t = Math.max(0, S.banner.t - dt); S.squash = Math.max(0, S.squash - dt * 8);
      S.pops = S.pops.filter((p) => (p.t += dt) < 0.16);
      if (S.clear > 0) {
        S.clear -= dt; updatePaddle(g, S, dt);
        if (S.clear <= 0) { g.setLevel(g.level + 1); startWall(g); }
        return;
      }
      if (S.down > 0) {
        S.down -= dt;
        if (S.down <= 0) { if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; } rack(g, S); }
      } else { updatePaddle(g, S, dt); updateBalls(g, S, dt); }
      if (S.boss) updateBoss(g, S, dt);
      updateBolts(g, S, dt);
      updateHazards(g, S, dt);
      if (g.rules === 'remix') updateBugs(g, S, dt);
      S.caps = S.caps.filter((c) => {
        c.t += dt; c.y += 118 * dt;
        if (S.down <= 0 && c.y > PY - 14 && c.y < PY + 22 && Math.abs(c.x - S.px) < S.half + 18) { takeCap(g, S, c.k); return false; }
        return c.y < H + 16;
      });
      if (S.down <= 0) checkClear(g, S, dt);
      if (g.score >= S.nextLife) {
        S.nextLife += g.rules === 'classic' ? 20000 : 50000;
        g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(S.px, PY - 44, 'EXTRA BALL', { color: LIME, size: 12, life: 1.5 });
      }
      const low = S.balls.some((b) => !b.held && b.dy > 0 && b.y > 380) ? 0.12 : 0;
      g.music.danger((ballSpeed(g, S) - 315) / 420 + low + (S.boss && S.boss.phase >= 2 ? 0.3 : 0) + (g.lives <= 1 ? 0.15 : 0) + (S.balls.length > 2 ? 0.15 : 0));
    },

    render: render,
    autopilot: autopilot
  });
})();

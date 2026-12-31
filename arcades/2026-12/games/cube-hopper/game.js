/*!
 * games/cube-hopper/game.js
 * Cube Hopper, Location No. 4. After Q*bert (1982).
 *
 * Classic: twenty-eight cubes, four rounds to a level, colour rules that get
 * meaner every level, balls, the egg that hatches a snake with a grudge, the
 * green ball that stops time, two walkers who think the wall is the floor, two
 * green pests who undo your work, discs, and strong language.
 * Remix: four more shapes, ice, crumbling cubes, storm clouds, bombs, pickups,
 * a combo for never wasting a hop, a paint splash on A, and a serpent.
 *
 * The board is a lattice of (row, col). A cube at (r, c) touches (r-1, c-1),
 * (r-1, c), (r+1, c) and (r+1, c+1), so the four arrows are the four diagonals.
 * Shapes, spawns and pickups come from g.rng streams named after the round.
 */
(function () {
  'use strict';

  const W = 76, RH = 38, SH = 38, DY = 57, CX = 400, TAU = Math.PI * 2;
  const VIO = '#a94dff', YEL = '#ffe600', CYAN = '#00f0ff', PINK = '#ff2ec4', RED = '#ff3355', WHITE = '#eaf6ff', LIME = '#39ff6a', ORANGE = '#ff8a00';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // up = up-right, left = up-left, right = down-right, down = down-left (the mapping from No. 3)
  const NAMES = ['up', 'left', 'right', 'down'], MOVE = [[-1, 0], [-1, -1], [1, 1], [1, 0]], SX = [1, -1, 1, -1];
  const key = (r, c) => r * 32 + c + 8;
  const X = (r, c) => CX + (c - r / 2) * W;

  // ---- art -------------------------------------------------------------------------
  const PAL = { o: '#ff8a1f', O: '#c4560a', w: '#ffffff', k: '#14081f', n: '#ffc07a', N: '#e08a3a', f: '#d9460a', v: '#a94dff', V: '#6a22c0', p: '#b45cff', P: '#7426c4', q: '#ff5ab8', Q: '#b8246f', r: '#ff3355', g: '#39e06a', G: '#14923c', y: '#ffe600', c: '#7de8ff', C: '#2f9ad0', d: '#4a5878', D: '#2a3450', s: '#8fa0c4', b: '#2f6bff', m: '#7a1030' };
  const ART = {
    front: [['.....oooooo.....', '...oooooooooo...', '..oooooooooooo..', '..ooowwwoowww...', '.oooowwwoowwwo..', '.ooOowkkoowkko..', '.ooOowkkoowkko..', '.oOOooooooooooo.', '.oOOoooooooonnn.', '..OOOooooonnnnnn', '..OOOOoooonnnkkn', '...vvvvvvvvnnnN.', '....VVvvvvvv....', '.....ff..ff.....', '.....ff..ff.....', '....fff.fff.....'],
      ['................', '....oooooooo....', '..oooooooooooo..', '.ooowwwoowwwoo..', '.ooowkkoowkkooo.', '.oOowkkoowkkooo.', '.oOOooooooooonn.', '.OOOooooooonnnnn', '..vvvvvvvvvnnkkn', '...VVvvvvvvnnN..', '....ff....ff....', '...fff...fff....']],
    back: [['.....oooooo.....', '...oooooooooo...', '..oooooooooooo..', '..oooooooooonn..', '.ooooooooooonnn.', '.ooOoooooooonnnn', '.ooOooooooooonn.', '.oOOoooooooooo..', '.oOOOooooooooo..', '..OOOOooooooo...', '..OOOOOoooooo...', '...vvvvvvvvvv...', '..vvVVvvvvvv....', '.vv..ff..ff.....', '.....ff..ff.....', '.....fff.fff....'],
      ['................', '....oooooooo....', '..oooooooooonn..', '.ooooooooooonnn.', '.ooOoooooooonnn.', '.oOOoooooooooo..', '.oOOOooooooooo..', '..OOOOoooooooo..', '..vvvvvvvvvvv...', '.vvVVvvvvvvv....', '....ff....ff....', '....fff...fff...']],
    snake: [['.......pppp.....', '......pppppp....', '......pwwpwwp...', '......pwkpwkp...', '......ppppppp...', '.......pppprr...', '........PPP..r..', '.......ppPP.....', '....ppppppPP....', '...pppppppppP...', '...yPPyPPyPPP...', '..pppppppppppP..', '..pppppppppppP..', '..PyPPyPPyPPPP..', '.ppppppppppppPP.', '.pppppppppppPPP.', '..PPPPPPPPPPPP..'],
      ['........pppp....', '.......pppppp...', '.......pwwpwwp..', '.......pwkpwkp..', '.......ppppppp..', '........pppprr..', '........pPP...r.', '.......ppPP.....', '......ppPP......', '.....ypPP.......', '.....ppPP.......', '......ypPP......', '.......ppPP.....', '.......ypPP.....', '......ppPPP.....', '....pppppPPP....', '...ppppppppPP...', '...yPPyPPyPPP...', '..pppppppppppP..', '..PPPPPPPPPPPP..']],
    smudge: [['.....gggg.....', '...gggggggg...', '..gggggggggg..', '.kkkkkkkkkkkk.', '..gkkkkgkkkk..', '..gkwkkgkwkk..', '..ggggggggng..', '..Gggggggnnn..', '..GGgwwwwwgg..', '...GGgggggg...', '....GGgggg....', '...gg.GG.gg...', '...gg....gg...', '..ggg...ggg...'],
      ['.....gggg.....', '...gggggggg...', '..gggggggggg..', '.kkkkkkkkkkkk.', '..gkkkkgkkkk..', '..gkwkkgkwkk..', '..ggggggggng..', '..Gggggggnnn..', '..GGggwwwggg..', '...GGgggggg...', '....GGgggg....', '....ggGGgg....', '....gg..gg....', '...ggg..ggg...']],
    side: [['..q........q..', '..qq......qq..', '...qqqqqqqq...', '..qqqqqqqqqq..', '.qqqwwwwwwqqq.', '.qqqwwkkwwqqq.', '.qqqwwkkwwqqq.', '.QqqqwwwwqqqQ.', '.QQqqqqqqqqQQ.', '.QQqkwkwkwqQQ.', '..QQqqqqqqQQ..', '...qq....qq...', '..qqq....qqq..'],
      ['.q..........q.', '..qq......qq..', '...qqqqqqqq...', '..qqqqqqqqqq..', '.qqqwwwwwwqqq.', '.qqqwkkwwwqqq.', '.qqqwkkwwwqqq.', '.QqqqwwwwqqqQ.', '.QQqqqqqqqqQQ.', '.QQqwkwkwkqQQ.', '..QQqqqqqqQQ..', '....qq..qq....', '....qqq.qqq...']],
    cloud: [['......dddd.........', '....ddddddd.dddd...', '...dddddddddddddd..', '.dddddddddddddddd..', 'ddddwwdddddwwdddddd', 'dddwwkddddwwkdddddd', 'ddDddddddddddddddDd', '.DDDdddkkkkdddddDD.', '..DDDDDDDDDDDDDDD..']],
    shield: [['.cccccccc.', 'ccwwcccccC', 'cwwccccccC', 'cwccccyccC', 'cccccyyccC', '.ccccyccC.', '.ccccccCC.', '..ccccCC..', '...ccCC...', '....CC....']],
    clock: [['....yy....', '...wwww...', '.wwwkwwww.', '.wwwkwwww.', 'wwwwkwwwws', 'wwwwkkkkws', 'wwwwwwwwws', '.wwwwwwws.', '.swwwwwss.', '..ssssss..', '.yy....yy.']],
    brush: [['.......yyy', '......yyyO', '.....yyyO.', '....yyyO..', '...sssO...', '..sssss...', '.qqqss....', '.qqqqq....', 'qqwqq.....', 'qqqq......', 'qq........']],
    gem: [['...ccc...', '..cwwcc..', '.cwwcccC.', 'ccwccccCC', '.cccccCC.', '..cccCC..', '...cCC...', '....C....']]
  };
  function ballArt(cols) { // three greys of one colour, lit from above
    const rows = [];
    for (let y = 0; y < 13; y++) { let r = ''; for (let x = 0; x < 13; x++) { const dx = x - 6, dy = y - 6, d = Math.hypot(dx, dy); r += d > 6.4 ? '.' : Math.hypot(dx + 2, dy + 2.5) < 1.5 ? 'w' : dx + dy > 4 || d > 5.6 && dy > 0 ? 's' : dx + dy < -3 ? 'h' : 'b'; } rows.push(r); }
    return { pal: { w: '#fff', h: cols[0], b: cols[1], s: cols[2] }, frames: [rows], scale: 2.1 };
  }
  function headArt() { // frames: shut, open, seeing stars
    return [0, 1, 2].map((f) => {
      const rows = [];
      for (let y = 0; y < 26; y++) {
        let r = '';
        for (let x = 0; x < 34; x++) {
          const skull = Math.hypot((x - 12) / 12, (y - 12) / 10.5) < 1, gape = f === 1 ? (x - 11) * 0.36 : (x - 14) * 0.03;
          const up = Math.hypot((x - 21) / 12, (y - 11) / 7) < 1 && y < 15.5 - (f === 1 ? gape * 0.4 : 0), low = Math.hypot((x - 19) / 11, (y - (f === 1 ? 19.5 : 15.5)) / 5) < 1 && y > 15 + (f === 1 ? gape * 0.35 : 0);
          let k = skull || up || low ? ((x + (y % 4 < 2 ? 0 : 2)) % 5 === 0 && x < 20 ? 's' : y < 6 ? 'h' : y > 17 ? 't' : 'b') : '.';
          if (f === 1 && x > 11 && y > 15 - gape * 0.4 && y < 16.5 + gape * 0.35 && (skull || x < 30)) k = 'm';
          if (f !== 1 && x > 14 && x < 31 && y === 15) k = 'k';
          if (f === 1 && ((x > 26 && x < 29 && y > 10 && y < 17) || (x > 21 && x < 23 && y > 12 && y < 16) || (x > 23 && x < 26 && y > 16 && y < 20))) k = 'w';
          if (Math.hypot(x - 17, y - 8) < 3.6) k = f === 2 ? (Math.abs(Math.abs(x - 17) - Math.abs(y - 8)) < 0.8 ? 'k' : 'w') : Math.abs(x - 18) < 0.8 ? 'k' : 'y';
          if (x > 12 && x < 22 && Math.abs(y - (3 + (x - 12) * 0.25)) < 1 && f !== 2) k = 's';
          if ((x === 30 || x === 31) && y === 10) k = 'k';
          r += k;
        }
        rows.push(r);
      }
      return rows;
    });
  }
  function coilArt() {
    const rows = [];
    for (let y = 0; y < 17; y++) { let r = ''; for (let x = 0; x < 17; x++) { const dx = x - 8, dy = y - 8, d = Math.hypot(dx, dy); r += d > 8.3 ? '.' : d > 7.4 ? 'd' : (Math.abs(dx) + Math.abs(dy + 3)) < 3 ? 'y' : dy > 4 ? 's' : (x + y * 2) % 6 === 0 ? 's' : dy < -4 ? 'h' : 'b'; } rows.push(r); }
    return rows;
  }
  const SERPENT = { h: '#8fffc8', b: '#1fae78', s: '#0f6a50', t: '#d8f0a0', d: '#073a30', y: '#ffd23a', k: '#04140f', w: '#ffffff', m: '#7a1030' };
  /** One dark pixel all round, so nobody melts into a bright cube. */
  function inked(d) {
    d.pal = Object.assign({ '#': '#0b0416' }, d.pal);
    d.frames = d.frames.map((rows) => {
      const w = rows[0].length + 2, get = (x, y) => (rows[y - 1] || '')[x - 1] || '.', out = [];
      for (let y = 0; y < rows.length + 2; y++) { let r = ''; for (let x = 0; x < w; x++) { const c = get(x, y); r += c !== '.' ? c : get(x - 1, y) !== '.' || get(x + 1, y) !== '.' || get(x, y - 1) !== '.' || get(x, y + 1) !== '.' ? '#' : '.'; } out.push(r); }
      return out;
    });
    return d;
  }
  function defineSprites(S) {
    Object.keys(ART).forEach((k) => S.define(k, inked({ pal: PAL, frames: ART[k], scale: 2.6 })));
    S.define('red', inked(ballArt(['#ff9aa8', '#ff3355', '#a0142f']))); S.define('egg', inked(ballArt(['#dcb0ff', '#9a3df0', '#5a1aa0']))); S.define('jade', inked(ballArt(['#b8ffc8', '#2fe06a', '#128a3a']))); S.define('bomb', inked(ballArt(['#8a94b0', '#3a4360', '#1a2036'])));
    S.define('head', { pal: SERPENT, frames: headArt(), scale: 3.4 });
    S.define('coil', { pal: SERPENT, frames: [coilArt()], scale: 3 });
  }
  /** Draw standing on (x, y), flipped when s < 0, squashed by k. */
  function stand(g, ctx, name, h, x, y, s, o, sx, sy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (sx || 1), sy || 1);
    g.sprites.draw(ctx, name, 0, -h / 2, o); ctx.restore();
  }

  // ---- looks -------------------------------------------------------------------------
  // [start, halfway, done] tops, then side faces (left lit, right dark) and sky tints
  // Kept a shade darker than the cast, so whoever is standing on a cube reads first.
  const LOOK = [
    { tops: ['#2a3676', '#a0407a', '#c4921c'], l: '#3f4b8c', r: '#1a2148', sky: ['#1a1250', '#0c2a4a'] },
    { tops: ['#6a2c1e', '#a8946a', '#1f9088'], l: '#7a4632', r: '#331a13', sky: ['#3a1420', '#132a3a'] },
    { tops: ['#3a3a4c', '#2f66b8', '#b83440'], l: '#5a5a70', r: '#22222e', sky: ['#101a3a', '#3a1030'] },
    { tops: ['#164a38', '#ab8a3a', '#7a3fc0'], l: '#2f6a56', r: '#0d2a22', sky: ['#0a2c2a', '#26104a'] }
  ];
  const REMIX = [
    { name: 'THE PYRAMID', tops: ['#38246a', '#b04a38', '#1f98b0'], l: '#523c88', r: '#1e1340', sky: ['#2a1060', '#0c2448'] },
    { name: 'TWO PEAKS', tops: ['#5a3616', '#a8843c', '#3f9a38'], l: '#75502c', r: '#2f1b0b', sky: ['#4a1f0c', '#14304a'] },
    { name: 'THE ICEHOUSE', tops: ['#23456c', '#5f6ab0', '#b0457e'], l: '#3c5f82', r: '#142841', sky: ['#0a2a50', '#123a4a'] },
    { name: 'THE RUIN', tops: ['#45452c', '#4a7a60', '#b87416'], l: '#5c5c3c', r: '#262617', sky: ['#2a2a10', '#3a1a10'] },
    { name: 'THE NEST', tops: ['#451a38', '#7a48b0', '#b8931e'], l: '#5f2f50', r: '#270d20', sky: ['#06302a', '#30081c'] }
  ];
  const lvl = (n) => Math.floor((n - 1) / 4) + 1;
  const look = (g) => (g.rules === 'classic' ? LOOK[(g.level - 1) % 4] : REMIX[(g.level - 1) % 5]);
  /** steps: hops to finish a cube. after: what a hop does to a finished one. */
  function ruleFor(g) {
    const n = g.rules === 'classic' ? lvl(g.level) : g.level;
    // Remix has enough going on: only every fifth board, the icehouse, takes your work back.
    if (g.rules === 'remix') return n % 5 === 0 ? { steps: 1, after: 'stay' } : n % 5 === 3 ? { steps: 1, after: 'back' } : { steps: n === 1 || n === 4 ? 1 : 2, after: 'stay' };
    return [{ steps: 1, after: 'stay' }, { steps: 2, after: 'stay' }, { steps: 1, after: 'back' }, { steps: 2, after: 'back' }][Math.min(3, n - 1)];
  }

  // ---- shapes ----------------------------------------------------------------------------
  const peak = (r0, c0, n) => { const a = []; for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) a.push([r0 + i, c0 + j]); return a; };
  const SHAPES = {
    pyramid: { cells: peak(0, 0, 7), tops: [[0, 0]], y: 118 },
    twin: { cells: peak(0, -2, 5).concat(peak(0, 2, 5)), tops: [[0, -2], [0, 2]], y: 176 },
    diamond: { cells: peak(0, 0, 5).concat([[5, 1], [5, 2], [5, 3], [5, 4], [6, 2], [6, 3], [6, 4]]), tops: [[0, 0]], y: 118 },
    ring: { cells: peak(0, 0, 7).filter((q) => !(q[0] === 3 && (q[1] === 1 || q[1] === 2)) && !(q[0] === 4 && q[1] === 2)), tops: [[0, 0]], y: 118 },
    nest: { cells: peak(0, 0, 6), tops: [[0, 0]], y: 128 }
  };

  // ---- round setup ---------------------------------------------------------------------------
  const isBoss = (g) => g.rules === 'remix' && g.level % 5 === 0;
  function startRound(g) {
    const S = g.state, n = g.level, r = g.rng('round' + n), remix = g.rules === 'remix';
    const sh = S.shape = SHAPES[remix ? ['pyramid', 'twin', 'diamond', 'ring', 'nest'][(n - 1) % 5] : 'pyramid'];
    S.top = sh.y; S.rule = ruleFor(g); S.look = look(g); S.cubes = {}; S.list = [];
    sh.cells.forEach((q) => { const k = key(q[0], q[1]); if (S.cubes[k]) return; const cube = { r: q[0], c: q[1], stage: 0, kind: '', gone: 0, crack: 0, bump: 0, glow: 0 }; S.cubes[k] = cube; S.list.push(cube); });
    S.cols = S.list.length;
    const apex = (q) => sh.tops.some((t) => t[0] === q.r && t[1] === q.c);
    const special = (kind, count) => { const pool = S.list.filter((q) => !q.kind && !apex(q) && q.r > 1); for (let i = 0; i < count && pool.length; i++) pool.splice(Math.floor(r() * pool.length), 1)[0].kind = kind; };
    if (remix && !isBoss(g)) { const m = (n - 1) % 5; if (m === 2) special('ice', 6); else if (n > 5) special('ice', 3); if (m === 3) special('crumble', 7); else if (n > 6 || m === 1) special('crumble', 3); }
    // discs hang off the upper edges: left ones reached by LEFT, right ones by UP
    const left = [], right = [];
    S.list.forEach((q) => { if (q.r < 2) return; if (!S.cubes[key(q.r - 1, q.c - 1)] && X(q.r - 1, q.c - 1) < CX - 60) left.push([q.r, q.c, 1]); if (!S.cubes[key(q.r - 1, q.c)] && X(q.r - 1, q.c) > CX + 60) right.push([q.r, q.c, 0]); });
    S.discs = [];
    const want = isBoss(g) ? 1 : n < 9 ? 1 : 2;
    [left, right].forEach((pool) => { for (let i = 0; i < want && pool.length; i++) { const q = pool.splice(Math.floor(r() * pool.length), 1)[0]; S.discs.push({ r: q[0], c: q[1], d: q[2], used: false }); } });
    Object.assign(S, { foes: [], clouds: [], drops: [], t: 0, phase: 'enter', timer: 1.25, freeze: 0, clock0: 0, clean: true, chain: 0, boss: null });
    timers(g, S);
    S.h = { r: sh.tops[0][0], c: sh.tops[0][1], mode: 'stand', t: 0, d: 2, buf: -1, still: 0, shield: false, safe: 1, squash: 0, held: 0 };
    if (isBoss(g)) { const hp = 6 + 2 * (n / 5 - 1); S.boss = { hp: hp, max: hp, act: 'watch', t: 2.4, side: 1, x: 700, y: 210, n: 0, marks: [], rest: null, hot: 0, dying: 0, row: -1, sweep: 0, from: null }; g.audio.play('alarm'); g.music.play('boss'); } else g.music.play(remix ? 'remix' : 'stage');
    g.audio.play('assemble');
  }
  function timers(g, S) { S.next = { ball: 1.6, egg: 4.5, jade: 11, smudge: 9, side: 7, bomb: 6, cloud: 8, drop: 6 }; }

  // ---- score --------------------------------------------------------------------------------------
  const mult = (S) => Math.min(5, 1 + Math.floor(S.chain / 6));
  function award(g, n, x, y, o) {
    const S = g.state;
    g.addScore(n);
    if (x != null) g.fx.text(x, y, n, Object.assign({ size: n >= 500 ? 13 : 9, color: YEL }, o));
    if (g.score >= S.nextLife) { S.nextLife += g.rules === 'classic' ? 14000 : 30000; g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(CX, 80, 'EXTRA HOPPER', { color: LIME, size: 14, life: 1.6 }); }
  }
  const Y = (S, r) => S.top + r * DY;
  const cubeAt = (S, r, c) => { const q = S.cubes[key(r, c)]; return q && !q.gone ? q : null; };
  const done = (S, q) => q.stage >= S.rule.steps;

  function paint(g, S, q, free, slid) {
    const x = X(q.r, q.c), y = Y(S, q.r), was = done(S, q);
    q.bump = 1;
    if (!was) {
      q.stage++; q.glow = 1;
      if (g.rules === 'remix' && !free) { const m = mult(S); S.chain++; S.paint = Math.min(1, S.paint + 1 / 16); if (mult(S) > m) g.audio.play('coin', { x: x }); }
      award(g, (done(S, q) ? 25 : 15) * (g.rules === 'remix' ? mult(S) : 1), x, y - 34, { size: 8, color: S.look.tops[done(S, q) ? 2 : 1] });
      if (done(S, q)) g.fx.burst(x, y - 4, { color: S.look.tops[2], count: 7, speed: 100, life: 0.35 });
    } else if (!free) {
      if (S.chain >= 6) g.fx.text(x, y - 30, 'COMBO LOST', { size: 8, color: '#8a94b0' });
      S.chain = 0;
      if (S.rule.after === 'back' && !slid && q.kind !== 'ice') { q.stage--; g.audio.play('undo', { x: x }); }
    }
    if (S.list.every((o) => done(S, o))) {
      if (S.boss) { // a finished nest is a lightning rod
        hurtBoss(g, S, 2); g.fx.flash('#fff', 0.2); g.audio.play('zap'); g.fx.text(CX, 90, 'ALL OF THEM AT ONCE', { color: YEL, size: 13, life: 1.4 }); S.list.forEach((o) => { o.stage = 0; o.glow = 1; });
      } else clear(g, S);
    }
  }
  function clear(g, S) {
    S.phase = 'clear'; S.timer = 1.9; S.foes = []; S.clouds = []; S.h.buf = -1;
    const n = Math.min(5000, 1000 + 250 * (g.level - 1)), left = S.discs.filter((d) => !d.used).length;
    award(g, n + left * 50); g.fx.text(CX, 74, 'BONUS ' + (n + left * 50), { color: YEL, size: 16, life: 1.7 });
    g.audio.play('clear'); if (S.clean) g.medal('clean');
  }

  // ---- the hero --------------------------------------------------------------------------------------
  function heroXY(S) {
    const h = S.h, x0 = X(h.r, h.c), y0 = Y(S, h.r);
    if (h.mode === 'hop') { const m = MOVE[h.d], k = h.t, x1 = X(h.r + m[0], h.c + m[1]), y1 = Y(S, h.r + m[0]); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 30]; }
    if (h.mode === 'fall') return [h.x, h.y];
    if (h.mode === 'disc') return [h.x, h.y];
    return [x0, y0];
  }
  function hop(g, S, d) {
    const h = S.h, m = MOVE[d], r = h.r + m[0], c = h.c + m[1];
    h.d = d; h.buf = -1; h.t = 0; h.held = 0;
    const p = heroXY(S);
    if (cubeAt(S, r, c)) { h.mode = 'hop'; g.audio.play('hop', { x: p[0], rate: 1 + (6 - r) * 0.09 }); return; }
    const disc = S.discs.find((q) => !q.used && q.r === h.r && q.c === h.c && q.d === d);
    if (disc) {
      disc.used = true; disc.back = S.boss ? 14 : 0;
      const top = S.shape.tops.length > 1 ? S.shape.tops.reduce((a, q) => (Math.abs(X(q[0], q[1]) - p[0]) > Math.abs(X(a[0], a[1]) - p[0]) ? q : a)) : S.shape.tops[0];
      Object.assign(h, { mode: 'disc', x: p[0], y: p[1], x0: p[0], y0: p[1], dx: X(r, c), dy: Y(S, r), to: top, t: 0 });
      S.lure = { r: h.r, c: h.c, d: d, t: 2.1 };
      g.audio.play('disc', { x: p[0] }); return;
    }
    Object.assign(h, { mode: 'fall', x: p[0], y: p[1], vx: SX[d] * 95, vy: -190, behind: m[0] < 0, t: 0 });
    g.audio.play('whistle', { x: p[0] });
  }
  function land(g, S, slid) {
    const h = S.h, q = cubeAt(S, h.r, h.c);
    h.mode = 'stand'; h.still = 0; h.squash = 1;
    if (!q) { Object.assign(h, { mode: 'fall', x: X(h.r, h.c), y: Y(S, h.r), vx: 0, vy: 0, behind: false }); g.audio.play('whistle'); return; }
    if (bonk(g, S)) return;
    paint(g, S, q, false, slid > 0 && slid < 9); // sliding over your own work is not held against you
    if (S.phase !== 'play') return;
    if (q.kind === 'crumble' && !q.crack) { q.crack = 1.3; g.audio.play('crack', { x: X(q.r, q.c) }); }
    const drop = S.drops.find((o) => o.r === h.r && o.c === h.c);
    if (drop) collect(g, S, drop);
    if (q.kind === 'ice') { // one more in the same direction, if there is somewhere to go
      const m = MOVE[h.d]; if (cubeAt(S, h.r + m[0], h.c + m[1]) && slid < 4) { h.mode = 'hop'; h.t = 0; h.slide = (slid || 0) + 1; g.audio.play('slide', { x: X(h.r, h.c) }); return; }
    }
    h.slide = 0;
  }
  function moveHero(g, S, dt) {
    const h = S.h, i = g.input;
    h.safe = Math.max(0, h.safe - dt); h.squash = Math.max(0, h.squash - dt * 6);
    let press = -1;
    for (let d = 0; d < 4; d++) if (i.pressed(NAMES[d])) press = d;
    if (press >= 0) h.buf = press;
    if (g.rules === 'remix' && i.pressed('a')) splash(g, S);
    if (h.mode === 'fall') {
      h.t += dt; h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.buf = -1;
      if (h.y > 660) lose(g, S, true);
      return;
    }
    if (h.mode === 'disc') { // ride up and over, then step off at the top
      h.t += dt / 1.25; h.buf = -1;
      const k = h.t, x1 = X(h.to[0], h.to[1]), y1 = Y(S, h.to[0]) - 34;
      if (k < 0.18) { h.x = h.x0 + (h.dx - h.x0) * k / 0.18; h.y = h.y0 + (h.dy - h.y0) * k / 0.18 - Math.sin(k / 0.18 * Math.PI) * 24; } else { const q = clamp((k - 0.18) / 0.72, 0, 1), e = q * q * (3 - 2 * q), side = h.dx < CX ? -1 : 1; h.x = h.dx + (x1 - h.dx) * e + side * Math.sin(e * Math.PI) * 60; h.y = h.dy + (y1 - h.dy) * e; }
      if (k >= 1) { h.r = h.to[0]; h.c = h.to[1]; h.safe = 0.7; h.d = 2; land(g, S, 9); }
      return;
    }
    if (h.mode === 'hop') {
      h.t += dt / (h.slide ? 0.15 : 0.23);
      if (h.t < 1) return;
      const m = MOVE[h.d]; h.r += m[0]; h.c += m[1]; h.t = 0;
      land(g, S, h.slide || 0);
      if (h.mode !== 'stand' || S.phase !== 'play') return;
    }
    if (!cubeAt(S, h.r, h.c)) { land(g, S, 9); return; }
    h.still += dt;
    if (h.buf >= 0) { hop(g, S, h.buf); return; }
    // Holding a direction keeps hopping, but only after a beat, so a slow
    // thumb near an edge does not turn one hop into two.
    for (let d = 0; d < 4; d++) if (i.isDown(NAMES[d])) { h.held = h.still; if (h.still > 0.13) hop(g, S, d); return; }
  }
  function splash(g, S) {
    const h = S.h; if (S.paint < 1 || h.mode !== 'stand') return;
    S.paint = 0; const x = X(h.r, h.c), y = Y(S, h.r);
    g.audio.play('splash', { x: x }); g.fx.ring(x, y, { color: S.look.tops[2], r: 130, width: 8, life: 0.5 }); g.fx.shake(5, 0.25);
    g.fx.burst(x, y, { color: S.look.tops, count: 40, speed: 260, life: 0.6, size: 6, gravity: 300 });
    S.foes.slice().forEach((e) => { const p = foeXY(S, e); if (Math.hypot(p[0] - x, p[1] - y) < 125 && e.mode !== 'fall') squish(g, S, e, 200); });
    [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, 0], [1, 1]].forEach((m) => { const q = cubeAt(S, h.r + m[0], h.c + m[1]); if (q && !done(S, q) && S.phase === 'play') paint(g, S, q, true); });
  }
  function collect(g, S, d) {
    const x = X(d.r, d.c), y = Y(S, d.r); S.drops.splice(S.drops.indexOf(d), 1);
    if (d.kind === 'shield') S.h.shield = true; else if (d.kind === 'clock') S.freeze = 5; else if (d.kind === 'brush') S.paint = 1; else award(g, 500 * mult(S), x, y - 40);
    if (d.kind !== 'gem') { award(g, 100, x, y - 40); g.fx.text(x, y - 56, { shield: 'BUBBLE', clock: 'HOLD IT', brush: 'PAINT READY' }[d.kind], { size: 9, color: CYAN }); }
    g.audio.play('powerup', { x: x }); g.fx.ring(x, y - 16, { color: CYAN, r: 60 });
  }
  function lose(g, S, fell) {
    if (S.phase !== 'play') return;
    const h = S.h;
    if (h.shield && !fell) { h.shield = false; h.safe = 1.6; g.audio.play('pop', { x: heroXY(S)[0] }); g.fx.ring(heroXY(S)[0], heroXY(S)[1] - 18, { color: CYAN, r: 80 }); S.foes = S.foes.filter((e) => e.kind === 'snake'); return; }
    S.clean = false; S.chain = 0;
    S.phase = 'dying'; S.timer = fell ? 1.1 : 1.7; S.fell = fell; g.setLives(g.lives - 1);
    if (fell) { g.audio.play('splat', { x: h.x }); g.fx.shake(9, 0.3); } else { g.audio.play('swear' + Math.floor(Math.random() * 3), { x: heroXY(S)[0] }); g.fx.shake(6, 0.25); g.fx.hitstop(0.08); }
  }

  // ---- everyone else ------------------------------------------------------------------------------------
  function foeXY(S, e) {
    const x0 = X(e.r, e.c), y0 = Y(S, e.r);
    if (e.mode === 'drop') return [x0, y0 - (1 - e.t) * (1 - e.t) * 330];
    if (e.mode === 'fall') return [e.x, e.y];
    if (e.mode === 'hop') { const x1 = X(e.r + e.m[0], e.c + e.m[1]), y1 = Y(S, e.r + e.m[0]); if (e.kind === 'side') return [x0 + (x1 - x0) * e.t, y0 + (y1 - y0) * e.t + Math.sin(e.t * Math.PI) * -4]; return [x0 + (x1 - x0) * e.t, y0 + (y1 - y0) * e.t - Math.sin(e.t * Math.PI) * 26]; }
    return [x0, y0];
  }
  function reach(S, r, c) { // hops from every cube to (r, c)
    const d = {}, q = [[r, c]]; d[key(r, c)] = 0;
    for (let i = 0; i < q.length; i++) for (const m of MOVE) { const a = q[i][0] + m[0], b = q[i][1] + m[1]; if (cubeAt(S, a, b) && d[key(a, b)] === undefined) { d[key(a, b)] = d[key(q[i][0], q[i][1])] + 1; q.push([a, b]); } }
    return d;
  }
  function pace(g) { const n = g.rules === 'classic' ? g.level : g.level * 1.6; return Math.max(0.62, 1 - (n - 1) * 0.022); }
  function spawn(g, S, kind) {
    const r = g.rng('spawn' + g.level), e = { kind: kind, mode: 'drop', t: 0, wait: 0, s: 1, hops: 0, age: 0, fuse: 0 };
    if (kind === 'side') { // up the right-hand walls from the bottom right, or the mirror image
      const low = Math.max.apply(null, S.list.map((q) => q.r)), row = S.list.filter((q) => q.r === low), right = r() < 0.5, q = row[right ? row.length - 1 : 0];
      Object.assign(e, { r: q.r, c: q.c, s: right ? 1 : -1, mode: 'wait', wait: 0.9 });
      if (!right) { const f = row.reduce((a, o) => (o.c < a.c ? o : a)); e.r = f.r; e.c = f.c; } else { const f = row.reduce((a, o) => (o.c > a.c ? o : a)); e.r = f.r; e.c = f.c; }
    } else {
      const spots = []; S.shape.tops.forEach((t) => [2, 3].forEach((d) => { const q = cubeAt(S, t[0] + MOVE[d][0], t[1] + MOVE[d][1]); if (q) spots.push(q); }));
      if (!spots.length) return;
      const q = spots[Math.floor(r() * spots.length)]; e.r = q.r; e.c = q.c;
    }
    S.foes.push(e);
  }
  function schedule(g, S, dt) {
    const n = g.rules === 'classic' ? g.level : g.level * 2, r = g.rng('spawn' + g.level), N = S.next, remix = g.rules === 'remix', has = (k) => S.foes.filter((e) => e.kind === k).length;
    const tick = (k, ok, make, gap) => { if ((N[k] -= dt) > 0) return; N[k] = gap * (0.8 + r() * 0.4) * pace(g); if (ok) make(); };
    const small = S.boss ? 0.6 : 1;
    tick('ball', has('red') < 2 + Math.floor(n / 6), () => spawn(g, S, 'red'), 3.4 / small);
    tick('egg', !has('egg') && has('snake') < (remix && g.level > 6 ? 2 : 1), () => spawn(g, S, 'egg'), 6 / small);
    tick('jade', n > 1 && !has('jade'), () => spawn(g, S, 'jade'), 16);
    tick('smudge', n > 3 && has('smudge') < 1 && !S.boss, () => spawn(g, S, 'smudge'), 11);
    tick('side', n > 2 && has('side') < (n > 8 ? 2 : 1) && !S.boss && S.shape !== SHAPES.twin, () => spawn(g, S, 'side'), 8);
    if (!remix) return;
    tick('bomb', g.level > 1 && has('bomb') < 1 && !S.boss, () => spawn(g, S, 'bomb'), 9);
    tick('cloud', g.level > 2 && !S.clouds.length && !S.boss, () => { S.clouds.push({ x: r() < 0.5 ? -80 : 880, r: S.h.r, c: S.h.c, t: 0, act: 'fly' }); }, 9);
    tick('drop', S.drops.length < 2, () => { const pool = S.list.filter((q) => !q.gone && !(q.r === S.h.r && q.c === S.h.c)), q = pool[Math.floor(r() * pool.length)], kind = ['gem', 'shield', 'clock', 'brush', 'gem'][Math.floor(r() * 5)]; if (q && !S.drops.some((o) => o.r === q.r && o.c === q.c)) { S.drops.push({ r: q.r, c: q.c, kind: kind, t: 9 }); g.audio.play('coin', { x: X(q.r, q.c), vol: 0.5 }); } }, 7);
  }
  function step(g, S, e, m) {
    e.m = m; e.t = 0; if (m[1] === m[0] && m[0] !== 0) e.s = m[0] > 0 ? 1 : -1; else if (m[0] !== 0) e.s = m[0] > 0 ? -1 : 1;
    if (cubeAt(S, e.r + m[0], e.c + m[1])) { e.mode = 'hop'; return true; }
    const p = foeXY(S, e); Object.assign(e, { x: p[0], y: p[1], vx: e.s * 85, vy: -170, behind: m[0] < 0, mode: 'fall' });
    return false;
  }
  function squish(g, S, e, n) {
    const p = foeXY(S, e); S.foes.splice(S.foes.indexOf(e), 1);
    award(g, n * (g.rules === 'remix' ? mult(S) : 1), p[0], p[1] - 40, { color: CYAN });
    g.fx.explode(p[0], p[1] - 14, { color: { red: RED, egg: VIO, snake: VIO, jade: LIME, smudge: LIME, side: PINK, bomb: ORANGE }[e.kind] }); g.audio.play('pop', { x: p[0] });
  }
  function moveFoe(g, S, e, dt) {
    const r = g.rng('foe' + g.level), k = pace(g);
    e.age += dt;
    if (e.mode === 'fall') { e.vy += 900 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.y > 670) { e.mode = 'gone'; if (e.lured) { award(g, 500, clamp(e.x, 60, 740), 540, { size: 16, color: PINK }); g.medal('disc'); g.audio.play('explode', { x: e.x }); g.fx.shake(8, 0.3); S.foes.forEach((o) => { if (o !== e && o.mode !== 'fall') { const p = foeXY(S, o); g.fx.burst(p[0], p[1] - 12, { color: WHITE, count: 10 }); o.mode = 'gone'; } }); } } return; }
    if (e.mode === 'drop') { e.t += dt / 0.55; if (e.t >= 1) { e.mode = 'wait'; e.wait = 0.25 * k; g.audio.play(e.kind === 'jade' ? 'tink' : 'thud', { x: X(e.r, e.c), vol: 0.7 }); } return; }
    if (e.mode === 'hop') {
      e.t += dt / ((e.kind === 'snake' ? 0.3 : e.kind === 'side' ? 0.36 : 0.36) * k);
      if (e.t < 1) return;
      e.r += e.m[0]; e.c += e.m[1]; e.mode = 'wait'; e.hops++;
      e.wait = (e.kind === 'snake' ? 0.3 : e.kind === 'side' ? 0.42 : e.kind === 'smudge' ? 0.4 : 0.24) * k;
      const q = cubeAt(S, e.r, e.c); if (q) q.bump = Math.max(q.bump, 0.5);
      g.audio.play(e.kind === 'snake' ? 'slither' : e.kind === 'smudge' ? 'tink' : 'thud', { x: X(e.r, e.c), vol: 0.45 });
      if (e.kind === 'smudge' && q && q.stage > 0) { q.stage--; q.glow = 0.5; g.audio.play('undo', { x: X(e.r, e.c), vol: 0.6 }); }
      return;
    }
    if (!cubeAt(S, e.r, e.c)) { e.m = [1, 0]; const p = foeXY(S, e); Object.assign(e, { mode: 'fall', x: p[0], y: p[1], vx: 0, vy: 0 }); return; }
    if ((e.wait -= dt) > 0) return;
    if (e.kind === 'side') { step(g, S, e, e.s > 0 ? (r() < 0.5 ? [0, -1] : [-1, -1]) : (r() < 0.5 ? [0, 1] : [-1, 0])); e.s = e.m[1] < 0 || (e.m[0] < 0 && e.m[1] === -1) ? 1 : -1; if (e.mode === 'fall') { e.vx = -e.s * 60; } return; }
    if (e.kind === 'snake') {
      const h = S.h, L = S.lure;
      if (L && e.r === L.r && e.c === L.c) { e.lured = true; step(g, S, e, MOVE[L.d]); g.audio.play('whistle', { x: X(e.r, e.c), rate: 0.7 }); return; }
      const to = L ? [L.r, L.c] : h.mode === 'hop' ? [h.r + MOVE[h.d][0], h.c + MOVE[h.d][1]] : [h.r, h.c], d = reach(S, to[0], to[1]);
      let best = null, low = 1e9; MOVE.forEach((m) => { const q = cubeAt(S, e.r + m[0], e.c + m[1]); if (!q) return; const v = (d[key(q.r, q.c)] === undefined ? 50 : d[key(q.r, q.c)]) + r() * 0.5; if (v < low) { low = v; best = m; } });
      if (best) step(g, S, e, best); else e.wait = 0.3;
      return;
    }
    if (e.kind === 'bomb' && (e.hops >= 3 || e.fuse > 0)) { // sits, hisses, goes off: neighbours lose a coat
      if (!e.fuse) { e.fuse = 1.5; g.audio.play('fuse', { x: X(e.r, e.c) }); }
      e.fuse -= dt; e.wait = 0; if (e.fuse > 0) return;
      const x = X(e.r, e.c), y = Y(S, e.r); e.mode = 'gone'; g.fx.explode(x, y - 10, { color: ORANGE, scale: 2 }); g.fx.shake(8, 0.3); g.audio.play('explode', { x: x });
      S.list.forEach((q) => { if (Math.hypot(X(q.r, q.c) - x, Y(S, q.r) - y) < 80) { q.stage = Math.max(0, q.stage - 1); q.glow = 0.6; q.bump = 1; } });
      const p = heroXY(S); if (S.h.safe <= 0 && S.h.mode !== 'disc' && Math.hypot(p[0] - x, p[1] - y) < 74) lose(g, S);
      return;
    }
    const ways = [[1, 0], [1, 1]].filter((m) => cubeAt(S, e.r + m[0], e.c + m[1]));
    if (!ways.length && e.kind === 'egg') { e.kind = 'snake'; e.wait = 0.8; g.audio.play('hatch', { x: X(e.r, e.c) }); g.fx.burst(X(e.r, e.c), Y(S, e.r) - 14, { color: ['#dcb0ff', '#fff'], count: 16, speed: 130 }); return; }
    step(g, S, e, ways.length ? ways[Math.floor(r() * ways.length)] : (r() < 0.5 ? [1, 0] : [1, 1]));
  }
  function moveCloud(g, S, q, dt) {
    q.t += dt; const x = X(q.r, q.c), y = Y(S, q.r);
    if (q.act === 'fly') { const s = Math.sign(x - q.x); q.x += s * 210 * dt; if (Math.abs(x - q.x) < 6) { q.act = 'aim'; q.t = 0; g.audio.play('rumble', { x: x }); } } else if (q.act === 'aim' && q.t > 1.3) {
      q.act = 'zap'; q.t = 0; g.audio.play('zap', { x: x }); g.fx.flash('#cfe8ff', 0.12); g.fx.shake(6, 0.2); g.fx.burst(x, y, { color: [YEL, WHITE], count: 20, speed: 200, streak: true });
      const p = heroXY(S); if (S.h.safe <= 0 && S.h.mode !== 'disc' && Math.hypot(p[0] - x, p[1] - y) < 34) lose(g, S);
      S.foes.slice().forEach((e) => { const f = foeXY(S, e); if (Math.hypot(f[0] - x, f[1] - y) < 34) squish(g, S, e, 300); });
    } else if (q.act === 'zap' && q.t > 0.35) { q.act = 'gone'; q.x0 = q.x; }
  }

  // ---- the serpent ----------------------------------------------------------------------------------------
  const mood = (b) => (b.hp > b.max * 2 / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3);
  function hurtBoss(g, S, n) {
    const b = S.boss; if (!b || b.dying > 0) return;
    const was = mood(b); b.hp -= n; b.hot = 0.4; award(g, 1500 * n, clamp(b.x, 80, 720), b.y - 50, { size: 15, color: CYAN });
    g.fx.hitstop(0.1); g.fx.shake(10, 0.4); g.audio.play('roar', { x: b.x });
    if (b.hp <= 0) { b.dying = 2.6; b.act = 'dead'; b.marks = []; b.rest = null; b.row = -1; S.foes = []; g.music.stop(); } else { b.act = 'back'; b.t = 0.9; b.marks = []; b.rest = null; if (mood(b) !== was) g.fx.text(CX, 90, mood(b) === 2 ? 'IT SHED A LAYER' : 'NOW IT IS JUST ANGRY', { color: PINK, size: 13, life: 1.6 }); }
  }
  /** Landing on the head while it lies there seeing stars. */
  function bonk(g, S) {
    const b = S.boss, h = S.h;
    if (!b || b.act !== 'dizzy' || !b.rest || b.rest[0] !== h.r || b.rest[1] !== h.c) return false;
    const x = X(h.r, h.c), y = Y(S, h.r); g.fx.explode(x, y - 10, { color: YEL, scale: 1.6 }); g.audio.play('bonk', { x: x }); h.safe = 1.4;
    hurtBoss(g, S, 1); return true;
  }
  /** The cubes a strike passes over, from the bottom edge up to the target. */
  function strikeLine(S, r, c, slant) {
    const m = slant ? [1, 1] : [1, 0], out = []; let a = r, b = c;
    while (S.cubes[key(a, b)]) { out.unshift([a, b]); a += m[0]; b += m[1]; }
    return { cells: out, from: [X(a, b), Y(S, a) + 30], side: slant ? 1 : -1 };
  }
  function moveBoss(g, S, dt) {
    const b = S.boss, h = S.h, r = g.rng('boss' + g.level), m = mood(b), p = heroXY(S);
    b.hot = Math.max(0, b.hot - dt);
    const glide = (x, y, v) => { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, v * dt); b.x += dx / d * s; b.y += dy / d * s; return d - s; };
    if (b.dying > 0) {
      const n = Math.ceil(b.dying * 6); b.dying -= dt; b.y += 30 * dt;
      if (Math.ceil(b.dying * 6) !== n) { const a = Math.random() * TAU, x = CX + Math.cos(a) * 335, y = 480 + Math.sin(a) * 56; g.fx.explode(x, y, { color: n % 2 ? LIME : YEL, scale: 1.5 }); g.fx.explode(b.x + Math.random() * 60 - 30, b.y, { color: LIME }); g.audio.play('explode', { x: x, rate: 0.7 + Math.random() * 0.5 }); }
      if (b.dying <= 0) { g.fx.explode(clamp(b.x, 80, 720), b.y, { color: LIME, scale: 4 }); g.fx.flash('#fff', 0.35); g.fx.shake(16, 0.7); g.audio.play('bigExplode'); award(g, 8000 * g.level / 5, CX, 100, { size: 20 }); g.medal('boss'); S.boss = null; clear(g, S); }
      return;
    }
    S.discs.forEach((d) => { if (d.used && (d.back -= dt) <= 0) d.used = false; });
    b.t -= dt;
    if (b.act === 'watch' || b.act === 'back') {
      glide(CX + b.side * 305, 200 + Math.sin(S.clock * 1.8) * 26, b.act === 'back' ? 520 : 300);
      if (b.t > 0) return;
      if (b.act === 'back') { b.act = 'watch'; b.t = 1.7 - m * 0.3; return; }
      const plan = m === 1 ? ['strike', 'strike', 'egg'] : m === 2 ? ['strike', 'sweep', 'strike', 'egg'] : ['strike', 'sweep', 'strike', 'strike', 'egg'], a = plan[b.n++ % plan.length];
      const at = h.mode === 'hop' ? [h.r + MOVE[h.d][0], h.c + MOVE[h.d][1]] : [h.r, h.c];
      if (a === 'strike') {
        const l = strikeLine(S, at[0], at[1], r() < 0.5); b.line = l; b.side = l.side; b.marks = l.cells.slice(); b.act = 'aim'; b.t = 1.4 - m * 0.12; b.tt = b.t;
        if (m === 3) b.marks2 = strikeLine(S, at[0], at[1], l.side < 0).cells; // the tail takes the other diagonal
        g.audio.play('hiss', { x: CX + b.side * 300 });
      } else if (a === 'sweep') { b.row = clamp(at[0], 1, 5); b.act = 'sweepAim'; b.t = b.tt = 1.3; b.sdir = r() < 0.5 ? 1 : -1; g.audio.play('rattle', { x: CX - b.sdir * 300 }); } else { b.act = 'spit'; b.t = 0.9; b.spat = false; g.audio.play('hiss', { x: b.x, rate: 1.4 }); }
    } else if (b.act === 'aim') {
      glide(CX + b.side * 325, 330 + Math.sin(S.clock * 30) * 3, 420);
      if (b.t <= 0) { b.act = 'strike'; b.t = 0.16; b.x0 = b.x; b.y0 = b.y; g.audio.play('lash', { x: b.x }); }
    } else if (b.act === 'strike') {
      const e = b.line.cells[0], k = 1 - clamp(b.t / 0.16, 0, 1), tx = X(e[0], e[1]), ty = Y(S, e[0]) - 16; b.x = b.x0 + (tx - b.x0) * k; b.y = b.y0 + (ty - b.y0) * k;
      if (b.t <= 0) {
        const on = (l) => l && l.some((q) => Math.hypot(X(q[0], q[1]) - p[0], Y(S, q[0]) - p[1]) < 30);
        g.fx.shake(9, 0.3); g.fx.ring(tx, ty, { color: LIME, r: 90, width: 5 }); g.audio.play('thud', { x: tx, rate: 0.6 });
        if (h.safe <= 0 && h.mode !== 'disc' && (on(b.marks) || on(b.marks2))) { lose(g, S); b.act = 'back'; b.t = 0.8; } else { b.act = 'dizzy'; b.t = 3.1 - m * 0.35; b.rest = e; }
        b.marks = []; b.marks2 = null;
      }
    } else if (b.act === 'dizzy') { if (b.t <= 0) { b.act = 'back'; b.t = 0.8; b.rest = null; } else if (h.mode === 'stand' && h.r === b.rest[0] && h.c === b.rest[1] && h.still > 0.05) bonk(g, S); } else if (b.act === 'sweepAim') {
      glide(CX + b.side * 305, 190, 300); if (b.t <= 0) { b.act = 'sweep'; b.t = 0.8; b.sx = CX - b.sdir * 360; g.audio.play('lash', { x: CX - b.sdir * 300, rate: 0.7 }); }
    } else if (b.act === 'sweep') {
      b.sx = CX + b.sdir * (1 - 2 * clamp(b.t / 0.8, 0, 1)) * 360;
      if (h.safe <= 0 && h.mode !== 'disc' && Math.abs(p[1] - Y(S, b.row)) < 22 && Math.abs(p[0] - b.sx) < 40) lose(g, S);
      if (b.t <= 0) { b.act = 'back'; b.t = 0.6; b.row = -1; }
    } else if (b.act === 'spit') {
      glide(CX + b.side * 250, 130, 380);
      if (b.t < 0.4 && !b.spat) { b.spat = true; spawn(g, S, 'red'); if (m > 1) spawn(g, S, 'bomb'); if (!S.foes.some((e) => e.kind === 'snake' || e.kind === 'egg')) spawn(g, S, 'egg'); }
      if (b.t <= 0) { b.act = 'back'; b.t = 0.6; b.side = -b.side; }
    }
  }

  // ---- play ---------------------------------------------------------------------------------------------------
  function play(g, S, dt) {
    S.t += dt;
    if (g.rules === 'remix' && S.rule.after === 'back' && S.t > 90) { S.rule = { steps: S.rule.steps, after: 'stay' }; g.fx.text(CX, 90, 'ALL RIGHT. THEY STICK NOW', { color: LIME, size: 12, life: 2 }); g.audio.play('coin'); }
    moveHero(g, S, dt);
    if (S.phase !== 'play') return;
    if (S.lure && (S.lure.t -= dt) <= 0) S.lure = null;
    S.list.forEach((q) => {
      if (q.crack > 0 && (q.crack -= dt) <= 0) { q.crack = 0; q.gone = 5; g.audio.play('crack', { x: X(q.r, q.c), rate: 0.6 }); g.fx.burst(X(q.r, q.c), Y(S, q.r) + 14, { color: [S.look.l, S.look.r], count: 18, speed: 130, gravity: 500, life: 0.8, size: 6 }); } else if (q.gone > 0 && (q.gone -= dt) <= 0) { q.gone = 0; q.bump = 1; }
    });
    S.drops = S.drops.filter((d) => (d.t -= dt) > 0 && cubeAt(S, d.r, d.c));
    if (S.freeze > 0) { S.freeze -= dt; if (S.freeze <= 0) g.audio.play('resume'); S.foes.forEach((e) => { if (e.mode === 'fall') moveFoe(g, S, e, dt); }); } else {
      schedule(g, S, dt);
      S.foes.slice().forEach((e) => moveFoe(g, S, e, dt)); S.clouds.forEach((q) => moveCloud(g, S, q, dt));
    }
    S.clouds.forEach((q) => { if (q.act === 'gone') q.x += (q.x < CX ? -1 : 1) * 260 * dt; }); S.clouds = S.clouds.filter((q) => q.act !== 'gone' || (q.x > -90 && q.x < 890));
    if (S.boss) moveBoss(g, S, dt);
    S.foes = S.foes.filter((e) => e.mode !== 'gone');
    if (S.phase !== 'play') return;
    const h = S.h, p = heroXY(S);
    if (h.mode !== 'fall' && h.mode !== 'disc') for (const e of S.foes) {
      if (e.mode === 'fall' || (e.mode === 'drop' && e.t < 0.85)) continue;
      const f = foeXY(S, e); if (Math.hypot(f[0] - p[0], f[1] - p[1]) > 24) continue;
      if (e.kind === 'jade') { S.foes.splice(S.foes.indexOf(e), 1); S.freeze = 4.5; award(g, 100, p[0], p[1] - 40); g.audio.play('freeze'); g.fx.flash('#7dffb0', 0.2); g.fx.ring(p[0], p[1], { color: LIME, r: 260, life: 0.7 }); caught(g, S); break; }
      if (e.kind === 'smudge') { squish(g, S, e, 300); caught(g, S); break; }
      if (h.safe <= 0 && S.freeze <= 0) { lose(g, S); return; }
      if (S.freeze > 0 && h.safe <= 0 && g.rules === 'remix') { squish(g, S, e, 200); break; }
    }
    const near = S.foes.reduce((a, e) => { if (e.kind !== 'snake') return a; const f = foeXY(S, e); return Math.min(a, Math.hypot(f[0] - p[0], f[1] - p[1])); }, 999);
    g.music.danger(S.boss ? 0.28 * mood(S.boss) : Math.min(0.4, S.foes.length * 0.07) + (near < 130 ? 0.4 : near < 250 ? 0.2 : 0) + (g.lives <= 1 ? 0.1 : 0));
  }
  function caught(g, S) { S.greens++; if (S.greens >= 5) g.medal('green'); }

  // ---- autopilot ------------------------------------------------------------------------------------------------
  function think(g, S) {
    const h = S.h, risk = {}, b = S.boss, add = (r, c, v) => { const k = key(r, c); risk[k] = (risk[k] || 0) + v; };
    if (S.freeze <= 0.4) S.foes.forEach((e) => {
      if (e.mode === 'fall' || e.kind === 'jade' || e.kind === 'smudge') return;
      const hop = e.mode === 'hop', r = e.r + (hop ? e.m[0] : 0), c = e.c + (hop ? e.m[1] : 0);
      add(r, c, 30); if (hop && e.t < 0.6) add(e.r, e.c, 14);
      if (e.kind === 'side') { const s = e.s > 0 ? -1 : 1; add(r, c + s, 12); add(r - 1, s < 0 ? c - 1 : c, 12); } else if (e.kind === 'snake') MOVE.forEach((m) => { add(r + m[0], c + m[1], 16); MOVE.forEach((n) => add(r + m[0] + n[0], c + m[1] + n[1], 2)); });
      else if (e.kind === 'bomb') { if (e.hops >= 2) [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, 0], [1, 1]].forEach((m) => add(r + m[0], c + m[1], 14)); else { add(r + 1, c, 14); add(r + 1, c + 1, 14); } } else { add(r + 1, c, 14); add(r + 1, c + 1, 14); add(r + 2, c + 1, 2); }
    });
    if (S.freeze <= 0) S.clouds.forEach((q) => { if (q.act !== 'gone') add(q.r, q.c, 25); });
    S.shape.tops.forEach((t) => { if (S.next.ball < 0.6 || S.next.egg < 0.6) { add(t[0] + 1, t[1], 3); add(t[0] + 1, t[1] + 1, 3); } });
    if (b) { b.marks.concat(b.marks2 || []).forEach((q) => add(q[0], q[1], 40)); if (b.row >= 0) S.list.forEach((q) => { if (q.r === b.row) add(q.r, q.c, 40); }); }
    S.list.forEach((q) => { if (q.crack > 0) add(q.r, q.c, 20); });
    const cost = {}, first = {}, open = [[h.r, h.c]], start = key(h.r, h.c); cost[start] = 0; first[start] = -1;
    const prize = {}, hunter = S.foes.find((e) => e.kind === 'snake' && e.mode !== 'fall'); let best = -1, top = -1e9, goal = -1;
    while (open.length) {
      let i = 0; for (let j = 1; j < open.length; j++) if (cost[key(open[j][0], open[j][1])] < cost[key(open[i][0], open[i][1])]) i = j;
      const q = open.splice(i, 1)[0], k = key(q[0], q[1]);
      MOVE.forEach((m, d) => {
        let n = cubeAt(S, q[0] + m[0], q[1] + m[1]); if (!n) return;
        for (let j = 0; j < 4 && n.kind === 'ice'; j++) { const o = cubeAt(S, n.r + m[0], n.c + m[1]); if (!o) break; if (!done(S, n)) prize[key(o.r, o.c)] = 8; n = o; }
        const a = key(n.r, n.c), v = cost[k] + 1 + (risk[a] || 0) * (k === start ? 1 : 0.45) + (done(S, n) && S.rule.after === 'back' ? 1.1 : 0);
        if (cost[a] === undefined || v < cost[a] - 1e-6) { cost[a] = v; first[a] = k === start ? d : first[k]; open.push([n.r, n.c]); }
      });
      if (k === start) continue;
      const cube = S.cubes[k]; let val = (done(S, cube) ? 0 : 10) + (prize[k] || 0);
      if (S.drops.some((o) => o.r === q[0] && o.c === q[1])) val += 14;
      if (b && b.act === 'dizzy' && b.rest[0] === q[0] && b.rest[1] === q[1]) val += 200;
      if (S.foes.some((e) => (e.kind === 'jade' || e.kind === 'smudge') && e.mode !== 'fall' && e.r === q[0] && e.c === q[1])) val += 12;
      // A disc is worth walking to when there is a snake to take along.
      if (hunter && S.discs.some((o) => !o.used && o.r === q[0] && o.c === q[1])) val += 26;
      if (k === S.botGoal) val *= 1.6; // finish one errand before starting another
      const w = val ? val / (cost[k] + 0.6) : -cost[k]; if (w > top) { top = w; best = first[k]; goal = k; }
    }
    S.botGoal = goal;
    const here = risk[start] || 0, disc = S.discs.find((q) => !q.used && q.r === h.r && q.c === h.c);
    if (disc && hunter && S.freeze <= 0) {
      const gap = reach(S, h.r, h.c)[key(hunter.r, hunter.c)];
      if (gap <= 3) return disc.d;
      if (here < 12) return -1; // let it come closer
    }
    if (best >= 0) { const m = MOVE[best], next = risk[key(h.r + m[0], h.c + m[1])] || 0; if (next > 11 && next >= here) { let low = here, alt = -2; MOVE.forEach((n, d) => { if (!cubeAt(S, h.r + n[0], h.c + n[1])) return; const v = risk[key(h.r + n[0], h.c + n[1])] || 0; if (v < low) { low = v; alt = d; } }); return alt; } }
    return best;
  }
  function autopilot(g, out) {
    const S = g.state, h = S.h;
    if (S.phase !== 'play' || h.mode !== 'stand') return;
    if (h.still < 0.05) return;
    if (S.clock < S.botT) return;
    S.botT = S.clock + 0.05;
    const d = think(g, S);
    if (d >= 0) out[NAMES[d]] = true;
    const near = S.foes.some((e) => { const f = foeXY(S, e), p = heroXY(S); return e.kind !== 'jade' && Math.hypot(f[0] - p[0], f[1] - p[1]) < 100; });
    if (g.rules === 'remix' && S.paint >= 1 && (near || S.boss)) { out.a = !S.botA; } S.botA = !!out.a;
  }

  // ---- drawing ----------------------------------------------------------------------------------------------------
  function cubeImage(g, top, l, r, kind) {
    return g.draw.layer('ch-' + [top, l, r, kind].join(''), 176, 176, (c) => {
      c.scale(2, 2); c.translate(44, 24);
      const h = W / 2, q = RH / 2, face = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); };
      face([[-h, 0], [0, q], [0, q + SH], [-h, SH]], l); face([[h, 0], [0, q], [0, q + SH], [h, SH]], r); face([[0, -q], [h, 0], [0, q], [-h, 0]], top);
      // light rolls off each face, then edges catch a little
      let s = c.createLinearGradient(0, 0, 0, q + SH); s.addColorStop(0, 'rgba(255,255,255,.08)'); s.addColorStop(1, 'rgba(0,0,0,.5)'); face([[-h, 0], [0, q], [0, q + SH], [-h, SH]], s); face([[h, 0], [0, q], [0, q + SH], [h, SH]], s);
      s = c.createLinearGradient(-h, -q, h, q); s.addColorStop(0, 'rgba(255,255,255,.16)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.25)'); face([[0, -q], [h, 0], [0, q], [-h, 0]], s);
      c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-h, 0); c.lineTo(0, -q); c.lineTo(h, 0); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-h, 0); c.lineTo(0, q); c.lineTo(h, 0); c.moveTo(0, q); c.lineTo(0, q + SH); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -q + 7); c.lineTo(h - 14, 0); c.lineTo(0, q - 7); c.lineTo(-h + 14, 0); c.closePath(); c.stroke();
      if (kind === 'ice') { face([[0, -q], [h, 0], [0, q], [-h, 0]], 'rgba(120,200,235,.3)'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, 1); c.lineTo(2, -9); c.moveTo(-6, 5); c.lineTo(16, -6); c.stroke(); for (let i = -3; i < 4; i++) face([[i * 10 - 4, 15 - Math.abs(i) * 5], [i * 10 + 4, 15 - Math.abs(i) * 5], [i * 10, 32 - Math.abs(i) * 5]], 'rgba(170,225,245,.6)'); }
      if (kind === 'crumble') { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.8; [[[-20, 1], [-8, 3], [-2, -4], [9, 1], [20, -2]], [[0, 19], [4, 31], [-3, 40], [1, 52]], [[-30, 12], [-20, 22], [-22, 34], [-12, 42]], [[26, 14], [20, 26], [28, 34]]].forEach((a) => { c.beginPath(); a.forEach((p) => c.lineTo(p[0], p[1])); c.stroke(); }); }
    });
  }
  function drawCube(g, ctx, S, q, i) {
    const x = X(q.r, q.c); let y = Y(S, q.r) + q.bump * 4, a = 1;
    if (S.phase === 'enter') { const k = clamp((1.25 - S.timer) * 2.2 - i * 0.04, 0, 1); y += (1 - k) * (1 - k) * 420; a = k; if (k <= 0) return; }
    if (q.gone > 0.8) return;
    if (q.gone > 0) a = (0.8 - q.gone) / 0.8;
    const L = S.look, st = Math.min(2, S.rule.steps === 1 && q.stage ? 2 : q.stage);
    let top = L.tops[st];
    if (S.phase === 'clear') top = L.tops[(Math.floor(S.timer * 9) + q.r) % 3];
    const jx = q.crack > 0 ? Math.sin(S.clock * 55 + i) * (1.4 - q.crack) * 2.5 : 0;
    ctx.globalAlpha = a; ctx.drawImage(cubeImage(g, top, L.l, L.r, q.kind), x - 44 + jx, y - 24, 88, 88); ctx.globalAlpha = 1;
    if (q.glow > 0) { ctx.save(); ctx.globalAlpha = q.glow * 0.7; ctx.fillStyle = '#fff'; diamond(ctx, x + jx, y, 1); ctx.fill(); ctx.restore(); }
  }
  function diamond(ctx, x, y, k) { ctx.beginPath(); ctx.moveTo(x, y - RH / 2 * k); ctx.lineTo(x + W / 2 * k, y); ctx.lineTo(x, y + RH / 2 * k); ctx.lineTo(x - W / 2 * k, y); ctx.closePath(); }

  function backdrop(g, L) {
    return g.draw.layer('ch-sky-' + L.tops[0] + L.sky[0], 1600, 1200, (c) => {
      const R = Math.random; c.scale(2, 2); c.fillStyle = '#05050d'; c.fillRect(0, 0, 800, 600); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const x = R() * 800, y = R() * 600, r = 140 + R() * 240, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, L.sky[i % 2]); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.45; c.fillStyle = q; c.fillRect(0, 0, 800, 600); }
      for (let i = 0; i < 130; i++) { c.globalAlpha = 0.2 + R() * 0.6; c.fillStyle = i % 5 ? WHITE : L.tops[2]; const s = R() < 0.85 ? 1.3 : 2.4; c.fillRect(R() * 800, R() * 600, s, s); }
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 26; i++) { // far-off blocks, the ones that did not make the pyramid
        const x = R() * 800, y = R() * 600, k = 5 + R() * 13; if (Math.abs(x - 400) < 240 && y > 60) continue; c.globalAlpha = 0.16 + R() * 0.14;
        [[L.tops[0], [[0, -0.5], [1, 0], [0, 0.5], [-1, 0]]], [L.l, [[-1, 0], [0, 0.5], [0, 1.5], [-1, 1]]], [L.r, [[1, 0], [0, 0.5], [0, 1.5], [1, 1]]]].forEach((f) => { c.fillStyle = f[0]; c.beginPath(); f[1].forEach((p) => c.lineTo(x + p[0] * k, y + p[1] * k)); c.fill(); });
      }
      c.globalAlpha = 1;
    });
  }
  function drawDisc(g, ctx, S, x, y, big) {
    const t = S.clock * 9, k = big || 1;
    g.draw.halo(ctx, x, y, 46 * k, CYAN, 0.45);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 5, 25 * k, 11 * k, 0, 0, TAU); ctx.fill();
    ['#ff3355', '#ffe600', '#39ff6a', '#2f9aff', '#ff2ec4', '#ff8a00'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y); for (let a = 0; a <= 4; a++) { const q = t + (i + a / 4) * TAU / 6; ctx.lineTo(x + Math.cos(q) * 25 * k, y + Math.sin(q) * 11 * k); } ctx.fill(); });
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 25 * k, 11 * k, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, 0, 0, TAU); ctx.fill();
  }
  const shadow = (ctx, x, y, k) => { ctx.fillStyle = 'rgba(0,0,0,' + 0.35 * k + ')'; ctx.beginPath(); ctx.ellipse(x, y, 16 * k, 7 * k, 0, 0, TAU); ctx.fill(); };

  function drawFoe(g, ctx, S, e) {
    const p = foeXY(S, e), x = p[0], y = p[1], ground = Y(S, e.r), frozen = S.freeze > 0, f = Math.floor((frozen ? 0 : S.clock) * 5) % 2;
    const jig = frozen && S.freeze < 1 ? Math.sin(S.clock * 60) * 1.5 : 0, air = e.mode === 'hop' ? Math.sin(e.t * Math.PI) : 0, col = { red: RED, egg: VIO, snake: VIO, jade: LIME, smudge: LIME, side: PINK, bomb: ORANGE }[e.kind];
    if (e.mode === 'drop') shadow(ctx, X(e.r, e.c), ground, 0.4 + e.t * 0.6); else if (e.mode !== 'fall' && e.kind !== 'side') shadow(ctx, x, y + air * 26, 1 - air * 0.4);
    g.draw.halo(ctx, x, y - 16, 30, frozen ? CYAN : col, 0.45);
    if (e.kind === 'side') { // gravity points into the wall for these two
      const s = e.s, wx = x + s * (W / 4 + 13), wy = y + 26; ctx.save(); ctx.translate(wx + jig, wy); ctx.rotate(s * 1.25); g.sprites.draw(ctx, 'side', 0, -4 - air * 10, { frame: f }); ctx.restore(); return;
    }
    if (e.kind === 'snake') { const up = e.mode === 'hop' || (e.wait < 0.12 && !frozen); stand(g, ctx, 'snake', (up ? 22 : 19) * 2.6, x + jig, y + 5, e.s, { frame: up ? 1 : 0 }); return; }
    if (e.kind === 'smudge') { stand(g, ctx, 'smudge', 16 * 2.6, x + jig, y + 4, e.s, { frame: f }); return; }
    const sq = e.mode === 'wait' ? 1 + clamp(e.wait * 1.2, 0, 0.22) : 1;
    stand(g, ctx, e.kind, 15 * 2.1, x + jig, y + 4, 1, { hot: e.kind === 'bomb' && e.fuse > 0 && Math.floor(e.fuse * 12) % 2 }, sq, 2 - sq);
    if (e.kind === 'egg' || e.kind === 'jade') { ctx.fillStyle = '#fff'; const a = S.clock * 5; ctx.fillRect(x + Math.cos(a) * 20, y - 14 + Math.sin(a) * 9, 3, 3); }
    if (e.kind === 'bomb') { ctx.strokeStyle = '#c8b080'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + 3, y - 23); ctx.quadraticCurveTo(x + 6, y - 32, x + 12, y - 31); ctx.stroke(); g.draw.halo(ctx, x + 12, y - 31, 9 + Math.random() * 5, YEL, 1); if (e.fuse > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(x, y, 82, 50, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  }

  function drawHero(g, ctx, S) {
    const h = S.h, p = heroXY(S), x = p[0]; let y = p[1];
    if (S.phase === 'enter') { const k = clamp((1.25 - S.timer) / 1.1, 0, 1); y -= (1 - k) * (1 - k) * 400; if (S.timer > 0.9) return; }
    const air = h.mode === 'hop' || h.mode === 'fall', a = h.mode === 'hop' && !h.slide ? Math.sin(h.t * Math.PI) : 0;
    if (h.mode === 'disc') drawDisc(g, ctx, S, x, y + 4, 1); else if (h.mode !== 'fall') shadow(ctx, x, y + a * 30, 1.1 - a * 0.4);
    if (h.safe > 0 && S.phase === 'play' && Math.floor(S.clock * 14) % 2) return;
    g.draw.halo(ctx, x, y - 20, 38, ORANGE, 0.4);
    const back = h.d < 2 && h.mode !== 'disc', s = h.mode === 'disc' ? 1 : SX[h.d], low = !air && h.squash > 0.35 && h.mode === 'stand', idle = h.mode === 'stand' ? Math.sin(S.clock * 5) * 0.03 : 0;
    ctx.save(); if (h.mode === 'fall') { ctx.translate(x, y - 18); ctx.rotate(h.t * 5 * s); ctx.translate(-x, -y + 18); }
    stand(g, ctx, back ? 'back' : 'front', (low ? 14 : 18) * 2.6, x, y + 6, s, { frame: low ? 1 : 0 }, 1 - a * 0.08 - idle, 1 + a * 0.12 + idle); ctx.restore();
    if (h.shield) { ctx.strokeStyle = CYAN; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.55 + Math.sin(S.clock * 8) * 0.25; ctx.beginPath(); ctx.arc(x, y - 16, 31, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  /** What he says about it. */
  function drawSwearing(g, ctx, S) {
    const p = heroXY(S), k = clamp((1.7 - S.timer) * 7, 0, 1), left = p[0] > 560, w = 172, x = clamp(p[0] + (left ? -w - 24 : 24), 12, 788 - w), y = clamp(p[1] - 120, 14, 460), wob = Math.sin(S.clock * 40) * 1.5;
    ctx.save(); ctx.translate(p[0], p[1] - 40); ctx.scale(k, k); ctx.translate(-p[0], -p[1] + 40);
    ctx.fillStyle = '#150b26'; ctx.strokeStyle = WHITE; ctx.lineWidth = 5; // dark, or the tube glows the words away
    ctx.beginPath();
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 1 : 0.86; ctx.lineTo(x + w / 2 + Math.cos(a) * w * 0.56 * r + wob, y + 32 + Math.sin(a) * 42 * r); } ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(left ? x + w - 46 : x + 46, y + 58); ctx.lineTo(p[0] + (left ? -12 : 12), p[1] - 40); ctx.lineTo(left ? x + w - 22 : x + 22, y + 54); ctx.fill();
    const set = ['@!#?@!', '#$%&!?', '*@#!%*'][Math.floor(g.lives + S.t) % 3];
    set.split('').forEach((c, i) => g.draw.text(ctx, c, x + 27 + i * 24, y + 42 + Math.sin(S.clock * 26 + i * 2) * 3, { size: 19, color: [RED, YEL, WHITE, ORANGE, LIME, PINK][i], align: 'center' }));
    ctx.restore();
  }

  function coil(g, ctx, S, b, front) { // the body lies round the base; half of it is behind the cubes
    const N = 46;
    for (let lap = 0; lap < 2; lap++) for (let i = 0; i < N; i++) {
      const a = i / N * TAU + S.clock * 0.12 + lap * 0.07, y = 478 + lap * 36 + Math.sin(a) * 50; if ((Math.sin(a) > 0) !== front) continue;
      if (lap === 1 && !front) continue;
      g.sprites.draw(ctx, 'coil', CX + Math.cos(a) * (344 - lap * 12), y + Math.sin(S.clock * 2 + i * 0.6) * 2, { scale: 1 + Math.sin(a) * 0.12, hot: b.hot > 0.3 });
    }
  }
  function drawSerpent(g, ctx, S, b) {
    const s = b.side, x0 = CX + s * 338, y0 = 470, c1x = CX + s * 420, c1y = b.y + 60, lie = b.act === 'dizzy' || b.act === 'strike';
    const hx = b.x + (b.dying > 0 ? Math.random() * 8 - 4 : 0), hy = b.y;
    const mx = lie ? (x0 + hx) / 2 : c1x, my = lie ? Math.max(hy, y0) - 40 : c1y;
    for (let i = 0; i <= 15; i++) { const t = i / 15, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * (hx - s * -14), y = u * u * y0 + 2 * u * t * my + t * t * (hy + 8); g.sprites.draw(ctx, 'coil', x, y, { scale: 1.05 - t * 0.2, hot: b.hot > 0.25, rot: s * t }); }
    g.draw.halo(ctx, hx, hy, 80, b.act === 'aim' ? RED : LIME, 0.5);
    const jig = b.act === 'aim' ? Math.sin(S.clock * 60) * 2.5 : 0, open = b.act === 'aim' || b.act === 'strike' || b.act === 'spit';
    ctx.save(); ctx.translate(hx + jig, hy); ctx.scale(-s, 1); if (b.act === 'aim') ctx.rotate(0.2); if (b.act === 'dizzy') ctx.rotate(0.25);
    if (!open && b.act !== 'dizzy' && Math.floor(S.clock * 3) % 2) { ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(48, 12); ctx.lineTo(66, 14); ctx.lineTo(76, 8); ctx.moveTo(66, 14); ctx.lineTo(76, 20); ctx.stroke(); }
    g.sprites.draw(ctx, 'head', 8, 0, { frame: open ? 1 : b.act === 'dizzy' || b.dying > 0 ? 2 : 0, hot: b.hot > 0.25 }); ctx.restore();
    if (b.act === 'dizzy') { for (let i = 0; i < 5; i++) { const a = S.clock * 5 + i * TAU / 5; g.draw.text(ctx, '*', hx + Math.cos(a) * 46, hy - 42 + Math.sin(a) * 10, { size: 16, color: YEL, align: 'center' }); } if (Math.floor(S.clock * 5) % 2) g.draw.text(ctx, 'HOP ON IT', hx, hy - 62, { size: 10, color: WHITE, align: 'center' }); }
    if (b.act === 'sweep') for (let i = 0; i < 9; i++) { const x = b.sx - b.sdir * i * 25, y = Y(S, b.row) - 14 + Math.sin(i * 0.8 + S.clock * 20) * 5; g.sprites.draw(ctx, 'coil', x, y, { scale: 0.4 + i * 0.09 }); if (!i) { ctx.fillStyle = YEL; ctx.fillRect(x + b.sdir * 8 - 5, y - 6, 10, 5); ctx.fillRect(x + b.sdir * 14 - 5, y + 1, 10, 5); } }
  }
  function drawMarks(ctx, S, b) {
    const on = Math.floor(S.clock * 12) % 2, k = 1 - clamp(b.t / (b.tt || 1), 0, 1);
    const cells = b.marks.concat(b.marks2 || []), row = b.act === 'sweepAim' || b.act === 'sweep' ? S.list.filter((q) => q.r === b.row).map((q) => [q.r, q.c]) : [];
    ctx.save(); cells.concat(row).forEach((q, i) => { const x = X(q[0], q[1]), y = Y(S, q[0]); ctx.globalAlpha = 0.35 + 0.4 * on; ctx.fillStyle = RED; diamond(ctx, x, y, 0.35 + 0.6 * k); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = i === 0 && !row.length ? YEL : '#ff8aa0'; ctx.lineWidth = 3; diamond(ctx, x, y, 0.96); ctx.stroke(); }); ctx.restore();
  }

  function panel(g, ctx, S) {
    const L = S.look, remix = g.rules === 'remix', t = (s, x, y, size, color, align) => g.draw.text(ctx, s, x, y, { size: size, color: color || WHITE, align: align || 'left' });
    if (!S.boss) { // CHANGE TO: the only instruction the original ever gave
      t('CHANGE TO', 24, 34, 9, PINK); ctx.drawImage(cubeImage(g, L.tops[2], L.l, L.r, ''), 44, 46, 62, 62);
      const k = Math.floor(S.clock * 4) % 3; for (let i = 0; i < 2; i++) { ctx.fillStyle = i < k ? YEL : 'rgba(255,230,0,.25)'; ctx.beginPath(); ctx.moveTo(24 + i * 9, 58); ctx.lineTo(32 + i * 9, 64); ctx.lineTo(24 + i * 9, 70); ctx.fill(); ctx.beginPath(); ctx.moveTo(126 - i * 9, 58); ctx.lineTo(118 - i * 9, 64); ctx.lineTo(126 - i * 9, 70); ctx.fill(); }
      if (S.rule.steps > 1) { t('VIA', 24, 124, 7, '#9fb0d0'); ctx.drawImage(cubeImage(g, L.tops[1], L.l, L.r, ''), 54, 108, 30, 30); }
      if (S.rule.after === 'back') t('NO REPEATS', 24, S.rule.steps > 1 ? 152 : 126, 8, RED);
    }
    if (!remix) { t('LEVEL ' + lvl(g.level), 776, 34, 10, LIME, 'right'); t('ROUND ' + ((g.level - 1) % 4 + 1), 776, 52, 10, VIO, 'right'); } else {
      if (!S.boss) t(L.name, 776, 34, 9, L.tops[2], 'right');
      const m = mult(S), y = S.boss ? 60 : 62; if (S.chain > 0) { t('x' + m, 776, y + 4, 20, m > 1 ? CYAN : WHITE, 'right'); for (let i = 0; i < 6; i++) { ctx.fillStyle = i < S.chain % 6 || m === 5 ? CYAN : 'rgba(234,246,255,.18)'; ctx.fillRect(696 + i * 14, y + 14, 10, 5); } }
      const full = S.paint >= 1; g.sprites.draw(ctx, 'brush', 706, 574, { scale: 0.85 }); ctx.fillStyle = 'rgba(234,246,255,.18)'; ctx.fillRect(724, 570, 52, 8); ctx.fillStyle = full && Math.floor(S.clock * 6) % 2 ? WHITE : PINK; ctx.fillRect(724, 570, 52 * S.paint, 8);
    }
    for (let i = 0; i < Math.min(6, g.lives - 1); i++) g.sprites.draw(ctx, 'front', 32, 572 - i * 36, { scale: 0.75 });
    if (S.freeze > 0) { t('HOLD IT', CX, 44, 12, LIME, 'center'); ctx.fillStyle = LIME; ctx.fillRect(CX - 50, 52, 100 * clamp(S.freeze / 5, 0, 1), 4); }
    if (S.boss) { ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 18, 300, 9); ctx.fillStyle = mood(S.boss) === 3 ? RED : LIME; ctx.fillRect(250, 18, 300 * clamp(S.boss.hp / S.boss.max, 0, 1), 9); t('THE SERPENT ITSELF', CX, 42, 8, LIME, 'center'); }
  }

  // ---- boot ------------------------------------------------------------------------------------------------------------
  // Swearing is just notes in no particular order, very fast.
  const swear = (seed) => { const a = []; let s = seed; for (let i = 0; i < 9; i++) { s = (s * 73 + 41) % 997; const f = 120 + s % 420; a.push([i % 2 ? 'pulse' : 'sawtooth', f, f * (0.6 + (s % 9) * 0.12), i * 0.085, 0.09, 0.15]); } return a; };
  let drawn = false;
  GZ.boot({
    slug: 'cube-hopper',
    hud: ['lives', 'level'], levelName: 'ROUND',
    controlsHelp: [['up', 'Up-right'], ['left', 'Up-left'], ['right', 'Down-right'], ['down', 'Down-left'], ['a', 'Paint splash, when full', 'remix']],
    sounds: {
      hop: [['square', 250, 420, 0, 0.07, 0.09], ['sine', 330, 560, 0, 0.09, 0.16]], undo: [['square', 420, 200, 0, 0.1, 0.09]], thud: [['sine', 150, 70, 0, 0.09, 0.22]], tink: [['triangle', 1300, 1500, 0, 0.07, 0.1]],
      slither: [['noise', 3000, 'bandpass', 0, 0.12, 0.2], ['pulse', 130, 190, 0, 0.1, 0.1]], hatch: [['noise', 2400, 'highpass', 0, 0.1, 0.2], ['pulse', 160, 520, 0.06, 0.3, 0.12]], whistle: [['sine', 1300, 160, 0, 0.95, 0.17]], splat: [['noise', 700, 'lowpass', 0, 0.3, 0.45], ['sine', 120, 40, 0, 0.25, 0.4]],
      disc: [['sine', 320, 1050, 0, 0.9, 0.13], ['triangle', 480, 1570, 0.05, 0.9, 0.08]], freeze: [['triangle', 1568, 392, 0, 0.5, 0.15], ['triangle', 1175, 294, 0.08, 0.5, 0.12]], clear: [['pulse', 523, 523, 0, 0.1, 0.13], ['pulse', 659, 659, 0.1, 0.1, 0.13], ['pulse', 784, 784, 0.2, 0.1, 0.13], ['pulse', 659, 659, 0.3, 0.1, 0.13], ['pulse', 1046, 1046, 0.4, 0.35, 0.14], ['triangle', 262, 262, 0.4, 0.4, 0.18]],
      assemble: [['triangle', 180, 720, 0, 0.8, 0.1], ['noise', 900, 'bandpass', 0, 0.7, 0.06]], crack: [['noise', 1900, 'bandpass', 0, 0.09, 0.28], ['noise', 1200, 'bandpass', 0.12, 0.12, 0.24]], slide: [['noise', 4200, 'bandpass', 0, 0.18, 0.14], ['sine', 700, 1100, 0, 0.15, 0.07]], splash: [['noise', 1400, 'lowpass', 0, 0.35, 0.36], ['sine', 200, 720, 0, 0.25, 0.2]], pop: [['sine', 640, 140, 0, 0.14, 0.26], ['noise', 2600, 'lowpass', 0, 0.08, 0.2]],
      fuse: [['noise', 5200, 'highpass', 0, 1.2, 0.08]], rumble: [['noise', 200, 'lowpass', 0, 1.1, 0.4]], zap: [['sawtooth', 1900, 90, 0, 0.22, 0.16], ['noise', 5000, 'highpass', 0, 0.2, 0.22]], hiss: [['noise', 5200, 'bandpass', 0, 0.9, 0.24]], rattle: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['noise', 6000, 'highpass', i * 0.09, 0.05, 0.2]), lash: [['noise', 1800, 'bandpass', 0, 0.22, 0.4], ['sawtooth', 500, 70, 0, 0.22, 0.12]], bonk: [['square', 190, 90, 0, 0.12, 0.2], ['sine', 900, 300, 0.02, 0.22, 0.25]], roar: [['sawtooth', 200, 60, 0, 0.7, 0.2], ['noise', 1500, 'lowpass', 0, 0.6, 0.26]],
      swear0: swear(37), swear1: swear(191), swear2: swear(613)
    },
    music: {
      stage: { bpm: 104, layers: [ // mostly bass: the hops are the melody
        { wave: 'triangle', vol: 0.19, notes: 'C3 . . . G2 . . . A2 . . . E2 . . . F2 . . . C3 . . . G2 . . A2 . B2 . .' }, { drums: 'k...h...s...h.h.', vol: 0.55 },
        { wave: 'pulse', vol: 0.026, echo: true, notes: '. . E4 . . . G4 . . . C5 . B4 . . . . . A4 . . . G4 . . . D4 . . F4 E4 .' }, { wave: 'pulse', vol: 0.02, min: 0.3, notes: 'C5 . G4 . E4 . G4 . A4 . E4 . C4 . E4 . F4 . A4 . C5 . A4 . B4 . G4 . D4 . G4 .' }, { drums: '..h...hh..h.s.hh', vol: 0.6, min: 0.55 }] },
      remix: { bpm: 118, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'E2 . . E3 . . E2 . G2 . . G3 . . G2 . C3 . . C3 . G2 . . D3 . . D3 . C3 B2 F#2' }, { drums: 'k..hs..hk.khs..h', vol: 0.75 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'B4 - . G4 . E4 . . D5 - . B4 . G4 . . E5 . D5 C5 . G4 . E4 F#4 - - . A4 - D5 . B4 - . E5 . G5 . . F#5 - . D5 . B4 . . C5 . E5 G5 . E5 . C5 D5 - - - . . . .' }, { wave: 'square', vol: 0.013, min: 0.3, notes: 'E5 B4 G4 B4 E5 B4 G4 B4 G5 D5 B4 D5 G5 D5 B4 D5 G5 E5 C5 E5 G5 E5 C5 E5 F#5 D5 A4 D5 F#5 D5 A4 D5' }, { drums: 'h.hhh.hhh.hhh.hh', vol: 0.7, min: 0.5 }] },
      boss: { bpm: 132, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'F2 . F2 Gb2 . F2 . F2 Ab2 . F2 . Gb2 . Eb2 . F2 . F2 Gb2 . F2 . C3 B2 . Ab2 . Gb2 . E2 .' }, { drums: 'k.hks.h.k.hks.hh', vol: 0.85 },
        { wave: 'triangle', vol: 0.08, echo: true, notes: 'F4 - - Gb4 A4 - Gb4 - F4 - - - C4 - - - Db4 - - F4 Gb4 - A4 - Bb4 - A4 - Gb4 - - -' }, { wave: 'pulse', vol: 0.024, min: 0.3, notes: 'F5 Gb5 A5 Gb5 F5 . C5 . Db5 F5 Gb5 F5 Db5 . C5 .' }, { drums: 'hhh.hhh.hhh.hhhh', vol: 0.6, min: 0.55 }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      Object.assign(g.state, { clock: 0, nextLife: g.rules === 'classic' ? 8000 : 15000, greens: 0, paint: 0, lure: null, botT: 0, botA: false });
      g.setLives(3); g.setLevel(1);
      startRound(g);
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt;
      S.list.forEach((q) => { if (q.bump > 0) q.bump = Math.max(0, q.bump - dt * 7); if (q.glow > 0) q.glow = Math.max(0, q.glow - dt * 4); });
      if (S.phase === 'play') { play(g, S, dt); return; }
      S.timer -= dt;
      if (S.timer > 0) return;
      if (S.phase === 'enter') { S.phase = 'play'; S.h.squash = 1; S.h.safe = 0.6; g.audio.play('thud', { x: CX }); } else if (S.phase === 'dying') {
        if (g.lives <= 0) { S.timer = 1e9; g.gameOver(); return; }
        S.foes = []; S.clouds = []; S.lure = null; S.freeze = 0; timers(g, S);
        if (S.boss && S.boss.dying <= 0) Object.assign(S.boss, { act: 'back', t: 1, marks: [], marks2: null, rest: null, row: -1 });
        const h = S.h; if (S.fell) { h.r = S.shape.tops[0][0]; h.c = S.shape.tops[0][1]; h.d = 2; } else if (h.mode === 'hop' && h.t > 0.5) { h.r += MOVE[h.d][0]; h.c += MOVE[h.d][1]; }
        if (!cubeAt(S, h.r, h.c)) { h.r = S.shape.tops[0][0]; h.c = S.shape.tops[0][1]; }
        Object.assign(h, { mode: 'stand', t: 0, buf: -1, safe: 1.6, slide: 0, still: 0 }); S.phase = 'play';
      } else { g.setLevel(g.level + 1); startRound(g); }
    },

    render(g, ctx) {
      const S = g.state, h = S.h, b = S.boss, behindHero = h.mode === 'fall' && h.behind;
      ctx.drawImage(backdrop(g, S.look), 0, 0, 800, 600);
      g.draw.halo(ctx, CX, 330, 330, S.look.l, 0.22);
      if (b) coil(g, ctx, S, b, false);
      S.foes.forEach((e) => { if (e.mode === 'fall' && e.behind) drawFoe(g, ctx, S, e); });
      if (behindHero && S.phase !== 'dying') drawHero(g, ctx, S);
      S.discs.forEach((d) => { if (!d.used) { const m = MOVE[d.d]; drawDisc(g, ctx, S, X(d.r + m[0], d.c + m[1]), Y(S, d.r + m[0]) + 6 + Math.sin(S.clock * 2.4 + d.r) * 3); } });
      S.list.slice().sort((p, q) => p.r - q.r).forEach((q, i) => drawCube(g, ctx, S, q, i));
      if (b) { coil(g, ctx, S, b, true); drawMarks(ctx, S, b); }
      S.clouds.forEach((q) => { if (q.act === 'aim' || q.act === 'fly') { ctx.save(); ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.globalAlpha = q.act === 'fly' ? 0.35 : 0.5 + 0.5 * (Math.floor(S.clock * 12) % 2); diamond(ctx, X(q.r, q.c), Y(S, q.r), 0.9); ctx.stroke(); ctx.restore(); } });
      S.drops.forEach((d) => { const x = X(d.r, d.c), y = Y(S, d.r); if (d.t < 2 && Math.floor(d.t * 7) % 2) return; shadow(ctx, x, y, 0.8); g.draw.halo(ctx, x, y - 18, 28, CYAN, 0.6); g.sprites.draw(ctx, d.kind, x, y - 18 + Math.sin(S.clock * 4 + d.c) * 3, {}); });
      const boss = b && b.act !== 'dizzy';
      if (b && !boss) drawSerpent(g, ctx, S, b);
      const cast = S.foes.filter((e) => !(e.mode === 'fall' && e.behind)).map((e) => ({ y: foeXY(S, e)[1], e: e }));
      if (!behindHero && !(S.phase === 'dying' && S.fell)) cast.push({ y: heroXY(S)[1] + 0.5, e: null });
      cast.sort((p, q) => p.y - q.y).forEach((q) => (q.e ? drawFoe(g, ctx, S, q.e) : drawHero(g, ctx, S)));
      if (boss) drawSerpent(g, ctx, S, b);
      S.clouds.forEach((q) => {
        const x = q.x, y = Y(S, q.r) - 120 + Math.sin(S.clock * 3) * 4, tx = X(q.r, q.c), ty = Y(S, q.r);
        g.draw.halo(ctx, x, y, 60, '#5a7dff', 0.5); g.sprites.draw(ctx, 'cloud', x + (q.act === 'aim' ? Math.sin(S.clock * 50) * 2 : 0), y, { scale: 1.25, hot: q.act === 'aim' && q.t > 1 && Math.floor(S.clock * 16) % 2 });
        if (q.act === 'zap') { [[10, '#5a7dff', 0.5], [4, '#fff', 1]].forEach((l) => { ctx.strokeStyle = l[1]; ctx.lineWidth = l[0]; ctx.globalAlpha = l[2]; ctx.beginPath(); ctx.moveTo(x, y + 14); for (let i = 1; i < 6; i++) ctx.lineTo(tx + Math.sin(i * 9 + Math.floor(S.clock * 30)) * 14, y + 14 + (ty - y - 14) * i / 6); ctx.lineTo(tx, ty); ctx.stroke(); ctx.globalAlpha = 1; }); g.draw.halo(ctx, tx, ty, 70, '#9fc4ff', 1); }
      });
      if (S.phase === 'dying' && !S.fell) drawSwearing(g, ctx, S);
      panel(g, ctx, S);
      if (S.phase === 'enter' && b) { ctx.fillStyle = 'rgba(4,4,10,.75)'; ctx.fillRect(170, 250, 460, 78); g.draw.text(ctx, 'WARNING', CX, 286, { size: 20, color: RED, align: 'center', glow: true }); g.draw.text(ctx, 'LET IT MISS, THEN HOP ON ITS HEAD', CX, 312, { size: 9, color: WHITE, align: 'center' }); }
    },

    autopilot: autopilot
  });
})();

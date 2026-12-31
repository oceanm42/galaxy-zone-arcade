/*!
 * games/road-hopper/game.js
 * Road Hopper, Location No. 4. After Frogger (1981).
 *
 * Classic: five lanes, five rows of river, five homes, thirty seconds a frog.
 * Diving turtles, crocodiles, the snake, the otter, a fly, a lady to walk home.
 * Remix: long scrolling crossings by night and in bad weather, trains, bikes,
 * lily pads, a heron that hates loiterers, friends to pick up, and every fifth
 * crossing the river has a king.
 *
 * Everything that moves in a lane is a pure function of the level clock. That
 * keeps traffic honest at any frame rate, and lets the autopilot look ahead by
 * simply asking where a truck will be.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const CYAN = '#00f0ff', PINK = '#ff2ec4', GOLD = '#ffe600', WHITE = '#eaf6ff', RED = '#ff3355', LIME = '#39ff6a', ORANGE = '#ff8a00', VIOLET = '#a94dff';
  const RH = 43, HOP = 50, FLOOR = 559, BAYS = [80, 240, 400, 560, 720];
  const HOP_T = 0.11, LEAP_T = 0.2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (v, n) => ((v % n) + n) % n;
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- pixel art --------------------------------------------------------------
  const PAL = {
    g: '#1f9e4a', G: '#39ff6a', l: '#a8ff8a', y: '#ffe600', w: '#ffffff', k: '#0c0a18', d: '#0f6a34', r: '#ff3355', o: '#ff8a00', p: '#ff9ad8', P: '#c22a96',
    C: '#ff3355', c: '#b01838', W: '#7fd8ff', s: '#8b93a8', S: '#c9d2e6', q: '#4a5068', n: '#8a5a2c', N: '#c08a4a', m: '#5a3616', t: '#e8d0a0', b: '#2f6bff', B: '#1c3f9a', x: '#2a2438'
  };
  const fold = (rows) => rows.concat(rows.slice(0, -1).reverse());
  const pad = (rows) => { const n = Math.max.apply(null, rows.map((r) => r.length)); return rows.map((r) => (r + '..............................................................').slice(0, n)); };
  const FROG = [
    ['......ww', '.....wkk', '.l...wkg', '.l...ggG', '.ll.gGGG', '..lgGGGy', '...gGGyG', '...gGGGy', '...gGGyG', '..lgGGGG', '.llgggGG', 'll.llggg', 'l...ll.g', 'll...l..', '.ll.ll..'],
    ['l.....ww', 'l....wkk', '.l...wkg', '.ll..ggG', '..llgGGy', '...lgGGG', '....gGGy', '....gGGG', '....gggG', '...ll.gg', '..ll....', '..l.....', '.ll.....', '.l......', 'll......']
  ];
  const SEDAN = fold(pad(['...kkkk......kkkk', '.CCCCCCCCCCCCCCCCCCC', 'rCCCCCCCCCCCCCCCCCCCy', 'rCccWccccccccWcCCCCyy', 'CCcWWcCCCCCCcWWcCCCCC', 'CCcWWcCCCCCCcWWcCCCCC', 'CCcWWcCCwwCCcWWcCCwwC']));
  const RACER = fold(pad(['.kkkk.........kkk', '.kkkk.........kkk....', '..S............S....C', 'CC.CCCCCCCCCCCCCCC..C', 'CCCCCCkkkCCCCCCCCCCCC', 'CCwCCkSSSkCCwwwwwwwCC']));
  const DOZER = fold(pad(['kykykykykyk......', 'yyyyyyyyyyy....SS', '..oooooooo.....SS', '.oooqqqqoooo..SSS', 'yooqWWWqooooooSSS', 'yooqWWWqooooooSSS', 'yooqWWWqooyyooSSS']));
  const TRUCK = fold(pad(['.kkkk..kkkk...............kkkk', 'SSSSSSSSSSSSSSSSSSSSSSSSS.CCCCCC', 'SssssssssssssssssssssssssSCCCCCCCy', 'rSSSSSSSSSSSSSSSSSSSSSSSSsCcCCWWCy', '.SssssssssssssssssssssssSsCcCCWWC', '.SSSSSSSSSSSSSSSSSSSSSSSSCCcCCWWC', '.SSSCCCCCCCCCCCCCCCCCSSSSCCcCCWWC']));
  const BIKE = fold(pad(['.......S....', '......S.....', 'kkkPPPPPP.kkk', 'rkkPkkkPPykky']));
  const TURTLE = [
    fold(pad(['...gg....gg....', '..gg......gg...', '...rrrrrrr.....', '..rrorrorrr.gg.', '..rorrrrrorgkgg', '.grrrororrrgggg'])),
    fold(pad(['..gg......gg...', '...gg....gg....', '...rrrrrrr.....', '..rrorrorrr.gg.', '..rorrrrrorgkgg', 'ggrrrororrrgggg'])),
    fold(pad(['...............', '...............', '....b.b.b......', '...b.rrr.b.....', '..b.rrrrr.b.b..', '...rrrrrrr.b...']))];
  const CROC = [
    pad(['................................................................', '...dd..dd..dd..dd..dd..dd..dd..dd.......yy......................', '..dggddggddggddggddggddggddggddggdd..yykkgg.....w..w..w..w......', '.gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg.', 'gggGGGGGgggGGGGGgggGGGGGgggGGGGGgggGGGGgggggggggggggggggggggnkg.', 'ggGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGgggggggggggggggg.', '.gggGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG..', '..gggtttttttttttttttttttttttttttttttttttttttgggggggggggggggg....', '.....llgg....llgg........llgg....llgg...........w..w..w..w......', '....ll.g....ll.g........ll.g....ll.g............................']),
    pad(['...................................................gggggggg.....', '...dd..dd..dd..dd..dd..dd..dd..dd.......yy....ggggggggggnkgg....', '..dggddggddggddggddggddggddggddggdd..yykkgggggggggggw.w.w.w.....', '.ggggggggggggggggggggggggggggggggggggggggggggw.wrr..............', 'gggGGGGGgggGGGGGgggGGGGGgggGGGGGgggGGGGggggrrrrrr...............', 'ggGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGgrrrrrpp.w..w..w.....', '.gggGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGgggwggwggwggw.....', '..gggttttttttttttttttttttttttttttttttttttttttttgggggggggggggg...', '.....llgg....llgg........llgg....llgg.................gggggggg..', '....ll.g....ll.g........ll.g....ll.g............................'])];
  const ART = {
    turtle: TURTLE, dozer: [DOZER], croc: CROC,
    snake: [pad(['..PPP......PPP......ww.', '.PpppP....PpppP....PPkP', 'PP...PP..PP...PP..PPPPPrr', 'P.....PPPP.....PPPPPP..', '.......PP.......PP.....']), pad(['P.....PPPP.....PPP..ww.', 'PP...PP..PP...PP.PPPPkP', '.PpppP....PpppP....PPPPrr', '..PPP......PPP......PP.', '.......................'])],
    otter: [pad(['......NNNNNN......NNN..', 'nnn.NNNNNNNNNNNNNNNkNNN', '.nnnnNNNNNNNNNNNNNNNNNkk', '..nnnnnnnnnnnnnNNNNtttt.', '.....nn......nn...ttt..']), pad(['......NNNNNN......NNN..', '....NNNNNNNNNNNNNNNkNNN', 'nnnnnNNNNNNNNNNNNNNNNNkk', 'nn.nnnnnnnnnnnnNNNNtttt.', '....nn........nn..ttt..'])],
    bike: [BIKE], log: [pad(['.nnnnnnnnnnnnn'])]
  };
  const HALF = {
    fly: [['.ww..', 'www.k', 'wwwkk', '..wrk', '...kk', '...ky', '...kk', '....k'], ['.....', '.....', 'wwwkr', 'wwwkk', '.wwkk', '...ky', '...kk', '....k']],
    skull: [['..wwww', '.wwwww', 'wwwwww', 'wwkkww', 'wwkkwk', '.wwwww', '..wkwk', '..wwww']],
    hidden: [['....yy..', '...ykky.', '..gykkyg', '.ggggggg', 'gggGGGGG']],
    grin: [['...yy...', '..ykky..', '..ykkygg', '.ggggggg', 'gggGGGGn', 'gGGGGGGG', 'wgwgwgwg', 'rrrrrrrr', 'wgwgwgwg', 'gggggggg', '.ggggggg']],
    clock: [['...SSS', '..SSSS', '.SSwww', 'SSwwwk', 'SSwwwk', 'SSwwwk', 'SSwwww', '.SSwww', '..SSSS', '...SSS']],
    shell: [['...ooo', '..oyyo', '.oyyoo', 'ooyoyy', 'oyyoyy', 'oooooo', 'oyyoyy', '.oyyoo', '..oooo']],
    spring: [['..GGGG', '.GllGG', 'GGlGGG', '.GGGGG', '...GGG', '....GG', '.....G']],
    heron: [['.......ss.', 's......sss', 'sss....sss', 'ssssss.sss', '.sssssssss', '..ssssssss', '...sssssss', '.....sssss', '.......sss', '........ss', '.........s', '.........y', '.........y']],
    gate: [['bbSbbSbbSb', 'BBqBBqBBqB', 'bbSbbSbbSb', 'BBqBBqBBqB', 'bbSbbSbbSb', 'BBqBBqBBqB', 'bbSbbSbbSb', 'BBqBBqBBqB']]
  };
  const LOCO = fold(pad(['CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC...', 'CccccccccccccccccccccccccccccCCC..', 'CCSSSSCCSSSSCCSSSSCCCCWWWWCCCCCCy', 'CCSqqSCCSqqSCCSqqSCCCCWWWWCCCCCCCy', 'CCSqqSCCSqqSCCSqqSCCCCWWWWCCwwwwCC', 'yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyC']));
  const WAGON = fold(pad(['nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn..', 'nNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNn..', 'nNmmmmNmmmmNmmmmNmmmmNmmmmNmmmNnqq', 'nNmmmmNmmmmNmmmmNmmmmNmmmmNmmmNnqq', 'nNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNn..', 'nNmmmmNmmmmNmmmmNmmmmNmmmmNmmmNnqq']));
  const KING = [
    fold(pad(['..........yyyy', '.........yykkyy', '..dd..dd.gykkyggg', '.dggddggggggggggggggg........w..w..w', 'dgggggggGGGGggggggggggwgwggwgggggggggg', 'ggGGggggGGGGGGgggggggggggggggggggggnngg', 'gGGGGggggGGGGGGGGGGgggggggGGGGGggggnkkgg', 'ggGGggGGggGGGGGGGGGGGGGGGGGGGGGGGGGgnnggg', 'gggGGGGGGGgGGGGGGGGGGGGGGGGGGGGGGGGGGGgggg'])),
    fold(pad(['..............................ggggggg', '..........yyyy...........ggggggggnnggg', '.........yykkyy......gggggggGGGGgnkkgg', '..dd..dd.gykkyggggggggggGGGGGggggggggg', '.dggddgggggggggggGGGGGGGggggggw.gw..w', 'dgggggggGGGGggggGGGGggggggw..w..w', 'ggGGggggGGGGGGggggggwrrw..w', 'gGGGGggggGGGGGGggrrrrrrr', 'gggGGGGGGGgGGGGggrrrrrpppp']))];
  const flip = (frames) => frames.map((f) => f.map((r) => r.split('').reverse().join('')));

  const PAINT = { red: ['#ff3355', '#b01838'], yellow: ['#ffd400', '#b88a00'], cyan: ['#00d8f0', '#0a7a9a'], pink: ['#ff5fcf', '#a82a86'], white: ['#e8f0ff', '#8b93a8'], green: ['#39d86a', '#147a3a'], orange: ['#ff8a00', '#b05000'] };
  function defineSprites(S) {
    const both = (name, frames, scale, pal) => { S.define(name, { pal: Object.assign({}, PAL, pal), frames: frames, scale: scale }); S.define(name + 'L', { pal: Object.assign({}, PAL, pal), frames: flip(frames), scale: scale }); };
    Object.keys(PAINT).forEach((c) => { const pal = { C: PAINT[c][0], c: PAINT[c][1] }; both('sedan-' + c, [SEDAN], 2.3, pal); both('racer-' + c, [RACER], 2.3, pal); both('truck-' + c, [TRUCK], 2.75, pal); });
    Object.keys(ART).forEach((k) => both(k, ART[k], k === 'croc' ? 2.35 : k === 'bike' ? 2.8 : 2.4));
    both('loco', [LOCO], 3.2); both('wagon', [WAGON], 3.2); both('king', KING, 3.1); both('kingMad', KING, 3.1, { g: '#8a1f3a', G: '#e04a5a', d: '#4a0f24' });
    const frogs = { frog: {}, lady: { g: '#b02a8a', G: '#ff7ad8', l: '#ffc0ec', y: '#ffffff' }, pal0: { g: '#1c5fb0', G: '#4ac8ff', l: '#b0f0ff', y: '#ffffff' }, pal1: { g: '#b05a10', G: '#ffb040', l: '#ffe0a0', y: '#ff3355' }, pal2: { g: '#6a2ab0', G: '#c08bff', l: '#e8d0ff', y: '#ffe600' } };
    Object.keys(frogs).forEach((k) => S.define(k, { pal: Object.assign({}, PAL, frogs[k]), frames: FROG, mirror: true, scale: 2.4 }));
    S.define('gold', { pal: Object.assign({}, PAL, { k: '#ff9a00', w: '#fff6b0', r: '#ffffff' }), frames: HALF.fly, mirror: true, scale: 2.6 });
    Object.keys(HALF).forEach((k) => S.define(k, { pal: PAL, frames: HALF[k], mirror: true, scale: k === 'heron' ? 5 : k === 'gate' ? 2.6 : 2.3 }));
  }

  // ---- lanes ------------------------------------------------------------------------
  // A lane is {k, v, span, items}. Item i covers [x, x + len) where
  // x = mod(off + v t, span) - lead. Nothing else is stored, so nothing drifts.
  const at = (L, it, t) => mod(it.off + L.v * t, L.span) - L.lead;

  function fill(kind, v, list) { // list: [kind, len, gap, extra] repeated around the loop
    const L = { k: kind, v: v, items: [], span: 0, lead: 0 };
    let x = 0, longest = 0;
    list.forEach((q) => { L.items.push(Object.assign({ kind: q[0], len: q[1], off: x }, q[3])); x += q[1] + q[2]; longest = Math.max(longest, q[1]); });
    L.lead = longest + 30; L.span = Math.max(x, W + L.lead + 40);
    if (x < L.span) { const add = (L.span - x) / list.length; L.items.forEach((it, i) => { it.off += add * i; }); }
    return L;
  }
  /** n copies, evenly spread, with a little of the stage's own randomness. */
  function spread(kind, v, item, len, n, r, extra) {
    const span = W + len + 90, list = [];
    for (let i = 0; i < n; i++) list.push([item, len, span / n - len, extra ? extra(i) : null]);
    const L = fill(kind, v, list), phase = r() * L.span;
    L.items.forEach((it, i) => { it.off = mod(it.off + phase + (n > 1 ? (r() - 0.5) * Math.min(50, (span / n - len) * 0.3) : 0), L.span); });
    return L;
  }
  const DIVE = 7.4;
  /** 0 up, 1 going down (still safe), 2 under. */
  function dive(it, t) { if (it.dive == null) return 0; const p = mod(t + it.dive, DIVE); return p < 4.6 ? 0 : p < 5.7 ? 1 : p < 7.1 ? 2 : 1; }

  function classicRows(g) {
    const r = g.rng('stage' + g.level), n = g.level, k = Math.min(1.75, 1 + (n - 1) * 0.1), more = Math.min(2, Math.floor((n - 1) / 2));
    const paint = (c) => () => ({ c: c });
    const turtles = (len, v, c) => spread('river', v, 'turtle', len, c, r, (i) => (i === 0 || (n > 3 && i === 2) ? { dive: r() * DIVE } : null));
    const rows = [{ k: 'grass' },
      spread('road', -48 * k, 'sedan', 46, 3 + Math.min(1, more), r, paint('yellow')), spread('road', 44 * k, 'dozer', 40, 3 + Math.min(1, more), r),
      spread('road', -66 * k, 'sedan', 46, 3 + (n > 3 ? 1 : 0), r, paint('pink')), spread('road', 128 * k, 'racer', 48, n < 2 ? 1 : n < 5 ? 2 : 3, r, paint('white')),
      spread('road', -58 * k, 'truck', 92, 2 + (n > 2 ? 1 : 0), r, paint('red')),
      n > 2 ? spread('grass', n % 2 ? 58 : -58, 'snake', 58, 1, r) : { k: 'grass' },
      turtles(138, -54 * k, 3), spread('river', 36 * k, 'log', 128, 3, r), spread('river', 88 * k, 'log', 250, 2, r), turtles(92, -58 * k, 3 + (n < 4 ? 1 : 0)),
      spread('river', 64 * k, 'log', 172, 3, r, (i) => (n > 1 && i === 0 ? { kind: 'croc', len: 150 } : null)), { k: 'home' }];
    if (n > 3) rows[9].items[0].snake = r() * 9;
    return rows;
  }

  // S start, r road, b bikes, m median, t rails, w river, p lily pads, H homes
  const TOURS = [
    { name: 'MAIN STREET, 2 AM', rows: 'SrrrmrbrmwwwmwwH', night: true, song: 'night' },
    { name: 'THE SWITCHYARD', rows: 'StmrrtmtrtmwpwmtwwH', song: 'stage' },
    { name: 'HIGH WATER', rows: 'SrrmpwwpmwwpwmrwwH', storm: true, song: 'night' },
    { name: 'HIGHWAY 26', rows: 'SrrrrmbrrbmrtrrmwwwH', night: true, song: 'stage' },
    { name: 'THE KING', rows: 'SrrmwwwwwwwmH', boss: true, song: 'boss' }
  ];
  function remixRows(g, T) {
    const r = g.rng('stage' + g.level), n = g.level, k = Math.min(1.7, 0.95 + n * 0.055);
    let dir = r() < 0.5 ? 1 : -1, river = 0;
    const colors = Object.keys(PAINT);
    return T.rows.split('').map((c, i) => {
      dir = -dir;
      const v = (a, b) => dir * (a + r() * (b - a)) * k;
      if (c === 'S') return { k: 'grass' };
      if (c === 'H') return { k: 'home' };
      if (c === 'm') return n > 2 && r() < 0.3 && !T.boss ? spread('grass', v(44, 60), 'snake', 58, 1, r) : { k: 'grass' };
      if (c === 't') return { k: 'rail', per: 6.5 + r() * 2.5, off: r() * 8, dir: dir, len: 640 + Math.floor(r() * 3) * 112 };
      if (c === 'b') return spread('road', dir * (290 + r() * 50) * Math.min(1.25, k), 'bike', 34, 1, r, () => ({ far: 1 }));
      if (c === 'p') { // pads drift slowly and sink under anyone who gets comfortable
        const L = spread('river', v(12, 24), 'pad', 44, 7, r); L.pads = true; river++; return L;
      }
      if (c === 'w') {
        river++;
        if (T.boss) return river % 2 ? spread('river', v(34, 48), 'log', 150, 3, r) : spread('river', v(34, 48), 'turtle', 138, 3, r);
        if (river % 3 === 1) return spread('river', v(40, 62), 'turtle', r() < 0.5 ? 138 : 92, 4, r, (q) => (q % 2 === 0 ? { dive: r() * DIVE } : null));
        return spread('river', v(38, 84), 'log', pick([128, 172, 218], r), 3, r, (q) => (n > 1 && q === 0 && r() < 0.6 ? { kind: 'croc', len: 150 } : null));
      }
      const what = pick(['sedan', 'sedan', 'truck', 'dozer', 'racer'], r), paint = () => ({ c: pick(colors, r) });
      if (what === 'truck') return spread('road', v(50, 74), 'truck', 92, 2 + (n > 3 ? 1 : 0), r, paint);
      if (what === 'racer') return spread('road', v(105, 135), 'racer', 48, n < 4 ? 1 : 2, r, paint);
      if (what === 'dozer') return spread('road', v(38, 52), 'dozer', 40, 4, r);
      return spread('road', v(48, 82), 'sedan', 46, 3 + (n > 5 ? 1 : 0), r, paint);
    });
  }

  /** Front and back of a train at time t, or null; warn is true while the bell rings. */
  function train(L, t) {
    const p = mod(t + L.off, L.per), run = p - 1.5;
    if (run < 0) return { warn: true, x0: -9999, x1: -9999 };
    const d = run * 1000; // distance the nose has come
    if (d > W + L.len + 60) return { warn: false, x0: -9999, x1: -9999 };
    return L.dir > 0 ? { warn: true, x0: d - 40 - L.len, x1: d - 40 } : { warn: true, x0: W + 40 - d, x1: W + 40 - d + L.len };
  }

  // ---- what is where: one question for the player, the art and the autopilot ----------
  /** Is anything deadly touching a frog standing at (row, x) at time t? */
  function deadly(S, row, x, t, slack) {
    const L = S.rows[row], e = 12 + slack;
    if (!L) return '';
    if (L.k === 'rail') { const q = train(L, t); return x > q.x0 - e && x < q.x1 + e ? 'train' : ''; }
    if (L.items && L.k !== 'river') for (const it of L.items) { const a = at(L, it, t); if (x > a + 4 - e && x < a + it.len - 4 + e) return it.kind; }
    if (L.k === 'river') {
      for (const it of L.items) {
        if (it.kind === 'croc') { const a = at(L, it, t), head = L.v > 0 ? a + it.len - 46 : a; if (x > head - 4 - slack && x < head + 50 + slack) return 'croc'; }
        if (it.snake != null) { const s = snakeX(L, it, t); if (Math.abs(x - s) < 34 + slack) return 'snake'; }
      }
      const o = S.otter;
      if (o && o.row === row && Math.abs(o.x + o.v * (t - S.t) - x) < 28 + slack) return 'otter';
    }
    for (const m of S.marks) if (Math.abs(m.row - row) < 0.6 && t >= m.at - slack * 0.01 && t < m.at + m.hold && Math.abs(m.x - x) < m.r + slack) return m.kind;
    return '';
  }
  const snakeX = (L, it, t) => at(L, it, t) + 40 + (it.len - 80) * (0.5 + 0.5 * Math.sin(t * 0.9 + it.snake));
  /** The thing holding a frog up at (row, x), or null for open water. */
  function floats(S, row, x, t, slack) {
    const L = S.rows[row];
    for (const it of L.items) {
      const a = at(L, it, t);
      if (x < a - 9 + slack || x > a + it.len + 9 - slack) continue;
      if (dive(it, t) === 2 || (it.sunk > t)) continue;
      return it;
    }
    const b = S.king;
    if (b && b.act === 'dazed' && b.row === row && Math.abs(x - b.x) < 62 - slack && t < S.t + b.k) return b;
    return null;
  }
  function openBay(S, x) { for (const b of S.bays) if (Math.abs(b.x - x) < 28) return b; return null; }

  // ---- building a crossing ---------------------------------------------------------------
  function build(g) {
    const S = g.state, remix = g.rules === 'remix', T = remix ? TOURS[(g.level - 1) % 5] : null, r = g.rng('things' + g.level);
    S.T = T; S.t = 0; S.rows = remix ? remixRows(g, T) : classicRows(g); S.top = S.rows.length - 1;
    S.marks = []; S.otter = null; S.otterT = 6; S.things = []; S.fly = null; S.flyT = 4; S.crocT = 7; S.stormT = 3; S.cam = 0; S.win = 0;
    S.bays = (remix && !T.boss ? [1, 2, 3] : [0, 1, 2, 3, 4]).map((i) => ({ x: BAYS[i], full: false, croc: 0 }));
    if (T && T.boss) S.bays = [1, 2, 3].map((i) => ({ x: BAYS[i], full: false, croc: 0 }));
    S.limit = remix ? (T.boss ? 75 : 45) : 30;
    S.king = T && T.boss ? { hp: 6, max: 6, act: 'lurk', k: 3, x: 400, row: 7, dir: 1, hot: 0, bonked: false, tail: null, roar: 0 } : null;
    S.lady = { t: 5, row: 0, it: null, rel: 0 };
    if (remix) {
      const land = [];
      S.rows.forEach((L, i) => { if (i > 1 && i < S.top && (L.k === 'grass' || L.k === 'road')) land.push(i); });
      const kinds = ['clock', 'shell', 'spring', 'gold', 'gold'];
      const spots = land.slice();
      for (let i = 0; i < 4 && spots.length; i++) { const row = spots.splice(Math.floor(r() * spots.length), 1)[0]; S.things.push({ kind: S.rows[row].k === 'road' ? 'gold' : pick(kinds, r), row: row, x: 75 + Math.floor(r() * 14) * 50, got: false }); }
      const safe = land.filter((i) => S.rows[i].k === 'grass');
      for (let i = 0; i < 2 && safe.length; i++) S.things.push({ kind: 'pal', pal: Math.floor(r() * 3), row: safe[(i * 2 + 1) % safe.length], x: 100 + Math.floor(r() * 13) * 50, got: false });
    }
    S.banner = { t: 2, a: T ? T.name : 'CROSSING ' + g.level, b: T ? (T.boss ? 'WHEN HE MISSES, HOP ON HIS HEAD' : T.storm ? 'WATCH THE SKY' : g.level === 2 ? 'WHEN THE BELL RINGS, WAIT' : 'THREE HOMES. BRING YOUR FRIENDS.') : g.level === 1 ? 'FIVE HOMES. THIRTY SECONDS EACH.' : '' };
    spawn(S);
    g.music.play(T ? T.song : 'stage');
  }
  function spawn(S) {
    S.frog = { row: 0, x: 400, fx: 400, fr: 0, tr: 0, tx: 400, hop: 0, len: 0, face: 0, on: null, stand: 0, best: 0, riders: [], loiter: 0 };
    S.time = S.limit; S.dead = 0; S.queue = null; S.flow = 0; S.flowT = 0; S.safe = 0.6; S.plan = null; S.beep = 0;
  }

  // ---- scoring -----------------------------------------------------------------------------
  function points(g, n, x, y, color, size) { g.addScore(n); g.fx.text(x, y, n, { color: color || GOLD, size: size || (n >= 500 ? 12 : 9) }); }
  const Y = (S, row) => FLOOR - RH / 2 - (row - S.cam) * RH;
  const mult = (S) => 1 + Math.min(4, Math.floor(S.flow / 5));

  // ---- the frog --------------------------------------------------------------------------------
  const DIR = { up: [0, 1, 0], down: [0, -1, Math.PI], left: [-1, 0, -Math.PI / 2], right: [1, 0, Math.PI / 2] };

  function startHop(g, S, d) {
    const f = S.frog, remix = g.rules === 'remix', leap = d === 'leap' && S.leaps >= 1, q = DIR[d === 'leap' ? 'up' : d];
    let row = f.row + q[1] * (leap ? 2 : 1), x = clamp(f.x + q[0] * HOP, 24, W - 24);
    if (row < 0) return;
    row = Math.min(row, S.top);
    f.face = q[2];
    const locked = row === S.top && S.king && S.king.act !== 'gone';
    if (row === S.top && (locked || remix)) { // Remix hedges bounce you back instead of ending you
      const b = openBay(S, x);
      if (locked || !b || b.full || b.croc > 1) { if (S.safe <= 0) g.audio.play('bonk', { x: x }); S.safe = Math.max(S.safe, 0.12); return; }
    }
    if (leap && d === 'leap') { S.leaps--; g.audio.play('leap', { x: f.x }); g.fx.ring(f.x, Y(S, f.row), { color: LIME, r: 34, life: 0.25 }); } else g.audio.play('hop', { x: f.x, rate: 1 + Math.min(0.5, S.flow * 0.02) });
    f.fr = f.row; f.fx = f.x; f.tr = row; f.tx = x; f.hop = f.len = leap ? LEAP_T : HOP_T; f.on = null; f.stand = 0;
    if (row > f.best) {
      g.addScore(10 * (row - f.best) * (remix ? mult(S) : 1)); f.best = row;
      if (remix) { const was = mult(S); S.flow++; S.flowT = 1.3; if (mult(S) > was) { g.audio.play('coin', { x: f.x }); g.fx.text(f.x, Y(S, f.row) - 26, 'FLOW x' + mult(S), { color: CYAN, size: 10 }); } }
    } else if (d === 'down') S.flow = 0;
  }

  function die(g, S, why) {
    const f = S.frog, y = Y(S, f.row);
    if (S.dead > 0 || S.safe > 0 && why !== 'time' && why !== 'water' && why !== 'edge' && why !== 'hedge') return false;
    if (S.shell && why !== 'time' && why !== 'water' && why !== 'edge') {
      S.shell = false; S.safe = 1.3; g.audio.play('hit', { x: f.x }); g.fx.ring(f.x, y, { color: ORANGE, r: 60 }); g.fx.text(f.x, y - 24, 'SHELL SHOCK', { color: ORANGE }); g.fx.shake(5, 0.2);
      return false;
    }
    S.dead = 1.5; S.why = why; S.flow = 0;
    g.setLives(g.lives - 1);
    const wet = why === 'water' || why === 'edge';
    g.audio.play(wet ? 'splash' : 'die', { x: f.x }); if (!wet) g.audio.play('splat', { x: f.x });
    g.fx.burst(f.x, y, { color: wet ? [CYAN, WHITE] : [RED, LIME], count: 22, speed: 180 }); g.fx.ring(f.x, y, { color: wet ? CYAN : RED, r: 50 });
    g.fx.shake(wet ? 4 : 9, 0.3); g.fx.hitstop(0.08);
    if (why === 'time') g.fx.text(f.x, y - 24, 'TIME', { color: RED, size: 13 });
    return true;
  }

  function reachHome(g, S) {
    const f = S.frog, b = openBay(S, f.x), remix = g.rules === 'remix';
    if (!b || b.full || b.croc > 1) { die(g, S, b && b.croc > 1 ? 'croc' : 'hedge'); return; }
    const beats = Math.floor(S.time * 2), y = Y(S, S.top);
    b.full = true; b.croc = 0; S.homes++;
    let n = 50 + beats * 10;
    if (S.fly && S.fly.bay === b) { n += 200; S.fly = null; g.medal('fly'); g.audio.play('gulp', { x: b.x }); g.fx.text(b.x, y + 40, 'FLY 200', { color: GOLD }); }
    if (f.riders.length) {
      n += remix ? 200 * f.riders.length * f.riders.length : 200;
      g.medal('friend'); g.fx.text(b.x, y + 56, f.riders.length > 1 ? 'WHOLE GANG' : 'RIDE ALONG', { color: PINK, size: 11, life: 1.4 });
    }
    if (S.time > S.limit * 0.6) g.medal('quick');
    if (S.king) { // the only way out of the king's river
      g.medal('boss'); n += 5000 * Math.floor(g.level / 5);
    }
    points(g, n, b.x, y + 24, LIME, 13);
    g.audio.play('home', { x: b.x }); g.fx.burst(b.x, y, { color: [LIME, GOLD, WHITE], count: 22, speed: 170 }); g.fx.ring(b.x, y, { color: LIME, r: 70 });
    if (S.king || S.bays.every((q) => q.full)) {
      g.addScore(1000); S.win = 2.4; S.frog.row = -9; S.banner = { t: 2.3, a: S.king ? 'LATER, ALLIGATOR' : 'ALL HOME', b: 'BONUS 1,000' };
      g.audio.play('levelup'); g.fx.flash(LIME, 0.2);
    } else { const keep = S.flow; spawn(S); S.flow = keep; S.flowT = 3; }
  }

  function updateFrog(g, S, dt) {
    const f = S.frog, i = g.input, remix = g.rules === 'remix';
    S.safe = Math.max(0, S.safe - dt);
    for (const d of ['up', 'down', 'left', 'right']) if (i.pressed(d)) S.queue = d;
    if (i.pressed('a')) S.queue = remix ? 'leap' : 'up';
    if (f.hop > 0) {
      f.hop -= dt;
      const k = clamp(1 - f.hop / f.len, 0, 1);
      f.x = f.fx + (f.tx - f.fx) * k; f.row = k < 0.5 || f.len > 0.15 ? f.fr : f.tr; // mid-leap you are above it all
      if (f.hop <= 0) { land(g, S); if (S.dead > 0 || S.win) return; }
    }
    if (f.hop <= 0 && S.queue) { const d = S.queue; S.queue = null; startHop(g, S, d); }
    const L = S.rows[f.row];
    if (f.hop <= 0 && L.k === 'river') {
      const on = floats(S, f.row, f.x, S.t, 0);
      if (!on) { die(g, S, 'water'); return; }
      f.on = on; f.stand += dt;
      if (on !== S.king) f.x += L.v * dt;
      if (on.kind === 'pad' && f.stand > 1.1) { on.sunk = S.t + 3; g.audio.play('splash', { x: f.x, vol: 0.5 }); }
      if (f.x < 4 || f.x > W - 4) { die(g, S, 'edge'); return; }
    }
    if (!(f.len > 0.15 && f.hop > 0)) { const why = deadly(S, f.row, f.x, S.t, -3); if (why && die(g, S, why)) return; }
    // things to pick up
    for (const q of S.things) if (!q.got && q.row === f.row && Math.abs(q.x - f.x) < 30) {
      const y = Y(S, q.row); q.got = true;
      if (q.kind === 'pal') { f.riders.push('pal' + q.pal); g.audio.play('friend', { x: q.x }); g.fx.text(q.x, y - 22, f.riders.length > 1 ? 'ROOM FOR ONE MORE' : 'HOP ON', { color: PINK }); } else {
        g.audio.play('powerup', { x: q.x }); g.fx.ring(q.x, y, { color: GOLD, r: 40 });
        if (q.kind === 'clock') { S.time = Math.min(S.limit, S.time + 12); g.fx.text(q.x, y - 20, '+12 SECONDS', { color: CYAN }); } else if (q.kind === 'shell') { S.shell = true; g.fx.text(q.x, y - 20, 'SHELL', { color: ORANGE }); } else if (q.kind === 'spring') { S.leaps = Math.min(4, S.leaps + 2); g.fx.text(q.x, y - 20, '2 LEAPS', { color: LIME }); } else points(g, 300 * mult(S), q.x, y - 20, GOLD);
      }
    }
    const la = S.lady;
    if (la.it && la.row === f.row && f.hop <= 0 && Math.abs(ladyX(S) - f.x) < 34) { la.it = null; la.t = 14; f.riders.push('lady'); g.audio.play('friend', { x: f.x }); g.fx.text(f.x, Y(S, f.row) - 22, 'WALK ME HOME?', { color: PINK }); }
    S.time -= dt;
    if (S.time <= 0) { die(g, S, 'time'); return; }
    if (S.time < 8 && Math.floor(S.time * 2) !== S.beep) { S.beep = Math.floor(S.time * 2); g.audio.play('tick'); }
    if (remix) {
      if (S.flow && (S.flowT -= dt) <= 0) S.flow = 0;
      S.leaps = Math.min(Math.max(3, S.leaps), S.leaps + dt / 7);
    }
  }
  function land(g, S) {
    const f = S.frog;
    f.row = f.tr; f.x = f.tx; f.hop = 0;
    if (f.fr !== f.tr) f.loiter = 0;
    if (f.row === S.top) { reachHome(g, S); return; }
    const L = S.rows[f.row], b = S.king;
    if (b && b.act === 'dazed' && b.row === f.row && Math.abs(b.x - f.x) < 66 && !b.bonked) bonk(g, S);
    if (L.k === 'river') {
      const on = floats(S, f.row, f.x, S.t, 0);
      if (!on) { die(g, S, 'water'); return; }
      g.audio.play('plop', { x: f.x });
      if (on.len) f.x = clamp(f.x, at(L, on, S.t) + 6, at(L, on, S.t) + on.len - 6); // toes on the edge count
    }
  }
  const ladyX = (S) => { const la = S.lady; return at(S.rows[la.row], la.it, S.t) + la.it.len / 2 + Math.sin(S.t * 1.1) * (la.it.len / 2 - 26); };

  // ---- the river, the sky, the neighbours -----------------------------------------------------------
  function updateWorld(g, S, dt) {
    const f = S.frog, remix = g.rules === 'remix', r = g.rng('home' + g.level), n = g.level;
    // flies and crocodiles in the homes
    const free = S.bays.filter((b) => !b.full && !b.croc && !(S.fly && S.fly.bay === b));
    S.flyT -= dt; S.crocT -= dt;
    if (S.fly && (S.fly.t -= dt) <= 0) S.fly = null;
    if (S.flyT <= 0) { S.flyT = 8 + r() * 4; if (free.length && !S.fly && !S.king) S.fly = { bay: pick(free, r), t: 5 }; }
    for (const b of S.bays) if (b.croc) { b.croc += dt * 0.8; if (b.croc > 4.2) b.croc = 0; }
    if (S.crocT <= 0) { S.crocT = Math.max(5, 11 - n * 0.5) + r() * 3; if (free.length > 1 && n > 1 && !S.king) pick(free, r).croc = 0.01; }
    // the lady waits on a log
    const la = S.lady;
    if (!la.it) {
      if ((la.t -= dt) <= 0 && f.riders.indexOf('lady') < 0) {
        const logs = [];
        S.rows.forEach((L, i) => { if (L.k === 'river') L.items.forEach((it) => { if (it.kind === 'log' && it.len < 200 && it.snake == null && Math.abs(at(L, it, S.t) + (L.v > 0 ? 100 : -W - 40)) < 200) logs.push([i, it]); }); });
        if (logs.length) { const q = pick(logs, r); la.row = q[0]; la.it = q[1]; } else la.t = 0.5;
      }
    } else { const x = at(S.rows[la.row], la.it, S.t), v = S.rows[la.row].v; if (v > 0 ? x > W : x + la.it.len < 0) { la.it = null; la.t = 8 + r() * 5; } }
    // the otter swims up behind a log
    S.otterT -= dt;
    if (!S.otter && S.otterT <= 0 && n > (remix ? 2 : 1) && !S.king) {
      const rows = []; S.rows.forEach((L, i) => { if (L.k === 'river' && !L.pads) rows.push(i); });
      const row = pick(rows, r), v = S.rows[row].v; S.otter = { row: row, x: v > 0 ? -40 : W + 40, v: v * 1.5 + Math.sign(v) * 26 }; S.otterT = 10 + r() * 6;
    }
    if (S.otter) { S.otter.x += S.otter.v * dt; if (S.otter.x < -70 || S.otter.x > W + 70) S.otter = null; }
    // strikes: lightning, the heron, the king's jaws. All of them are announced.
    for (const m of S.marks) {
      if (m.kind === 'heron' && S.t < m.at - 0.55) { m.x += (f.x - m.x) * Math.min(1, dt * 5); m.row = f.row; }
      if (!m.done && S.t >= m.at) {
        m.done = true; const y = Y(S, m.row);
        if (m.kind === 'bolt') { g.audio.play('thunder', { x: m.x }); g.fx.flash(WHITE, 0.25); g.fx.shake(6, 0.25); g.fx.burst(m.x, y, { color: [WHITE, CYAN], count: 16, speed: 200, streak: true }); }
        if (m.kind === 'heron') { g.audio.play('peck', { x: m.x }); g.fx.burst(m.x, y, { color: WHITE, count: 8 }); }
      }
    }
    S.marks = S.marks.filter((m) => S.t < m.at + m.hold + 0.25);
    if (S.T && S.T.storm && f.row > 0) {
      S.stormT -= dt;
      if (S.stormT <= 0) {
        S.stormT = Math.max(0.9, 1.9 - n * 0.05); const q = g.rng('storm' + n);
        S.marks.push({ kind: 'bolt', row: clamp(f.row + Math.floor(q() * 5) - 1, 1, S.top - 1), x: q() < 0.5 ? clamp(f.x + (q() - 0.5) * 220, 40, 760) : 40 + q() * 720, r: 26, at: S.t + 1.15, hold: 0.16 });
      }
    }
    if (remix && f.row > 0 && !(S.king && S.rows[f.row].k === 'river')) {
      f.loiter += dt;
      if (f.loiter > 6 && !S.marks.some((m) => m.kind === 'heron')) { f.loiter = 2; S.marks.push({ kind: 'heron', row: f.row, x: f.x, r: 22, at: S.t + 1.7, hold: 0.2 }); g.audio.play('squawk', { x: f.x }); }
    }
    // the far end of the lane announces trains and bikes before they arrive
    S.rows.forEach((L) => {
      if (L.k === 'rail') { const q = mod(S.t + L.off, L.per); if (q < dt) S.near(L) && g.audio.play('bell'); if (q >= 1.5 && q - dt < 1.5 && S.near(L)) g.audio.play('train'); }
      if (L.items && L.items[0] && L.items[0].kind === 'bike') { const x = at(L, L.items[0], S.t), px = at(L, L.items[0], S.t - dt); if (Math.abs(x - px) > 300 && S.near(L)) g.audio.play('bike', { x: L.v > 0 ? 40 : 760 }); }
    });
  }

  // ---- the king of the river --------------------------------------------------------------------------
  // He lines up, he bites. If he misses he sits there stunned, and his head is
  // the best stepping stone in the river.
  function updateKing(g, S, dt) {
    const b = S.king, f = S.frog, wet = S.rows[f.row] && S.rows[f.row].k === 'river', r = g.rng('king' + g.level), phase = b.hp > 4 ? 0 : b.hp > 2 ? 1 : 2;
    b.hot = Math.max(0, b.hot - dt); b.k -= dt; b.roar = Math.max(0, b.roar - dt);
    if (b.act === 'gone') return;
    if (b.act === 'lurk') {
      const tx = wet ? f.x : 400 + Math.sin(S.t * 0.6) * 260, tr = wet ? f.row : 7;
      b.x += clamp(tx - b.x, -1, 1) * Math.min(Math.abs(tx - b.x), 190 * dt); b.row += clamp(tr - b.row, -3 * dt, 3 * dt); b.dir = tx > b.x + 6 ? 1 : tx < b.x - 6 ? -1 : b.dir;
      if (b.k <= 0 && wet) {
        if (phase > 0 && r() < 0.35) { b.act = 'tail'; b.k = 2.1; b.row = f.row; S.marks.push({ kind: 'tail', row: f.row, x: 400, r: 420, at: S.t + 1.4, hold: 0.45 }); g.audio.play('growl', { x: b.x }); } else {
          b.act = 'aim'; b.k = [1.35, 1.2, 1.05][phase]; b.row = f.row; g.audio.play('growl', { x: b.x });
        }
      }
    } else if (b.act === 'aim') {
      if (b.k > 0.55) { b.row = wet ? f.row : b.row; b.x += clamp(f.x - b.x, -420 * dt, 420 * dt); b.lock = false; } else if (!b.lock) { b.lock = true; b.x = clamp(b.x, 70, 730); S.marks.push({ kind: 'bite', row: b.row, x: b.x, r: 58, at: S.t + b.k, hold: 0.22 }); }
      if (b.k <= 0) { b.act = 'bite'; b.k = 0.3; g.audio.play('chomp', { x: b.x }); g.fx.shake(8, 0.3); g.fx.burst(b.x, Y(S, b.row), { color: [CYAN, WHITE], count: 20, speed: 200 }); }
    } else if (b.act === 'bite') { if (b.k <= 0) { b.act = 'dazed'; b.k = [3.2, 2.8, 2.5][phase]; b.bonked = false; } } else if (b.act === 'dazed') { if (b.k <= 0) { b.act = 'lurk'; b.k = [1.4, 1.1, 0.8][phase]; } } else if (b.act === 'tail' && b.k <= 0) { b.act = 'lurk'; b.k = 0.7; }
    if (b.act === 'tail' && b.k < 0.7 && b.k + dt >= 0.7) { g.audio.play('splash', { x: 400 }); g.fx.shake(7, 0.35); for (let i = 0; i < 9; i++) g.fx.burst(50 + i * 88, Y(S, b.row), { color: [CYAN, WHITE], count: 7, speed: 150 }); }
  }
  function bonk(g, S) {
    const b = S.king, y = Y(S, b.row);
    b.bonked = true; b.hp--; b.hot = 0.18; b.k = 1.5; S.safe = Math.max(S.safe, 0.5);
    points(g, 500 * mult(S), b.x, y - 30, GOLD); g.audio.play('bonk', { x: b.x }); g.audio.play('hit', { x: b.x, rate: 0.7 });
    g.fx.ring(b.x, y, { color: GOLD, r: 80 }); g.fx.shake(7, 0.25); g.fx.hitstop(0.09); S.flow += 2; S.flowT = 3;
    if (b.hp === 4 || b.hp === 2) { b.roar = 1.2; g.audio.play('roar'); S.banner = { t: 1.3, a: b.hp === 4 ? 'NOW HE IS AWAKE' : 'NOW HE IS ANGRY', b: b.hp === 4 ? 'MIND THE TAIL' : '' }; }
    if (b.hp <= 0) {
      b.act = 'gone'; S.marks = []; g.fx.hitstop(0.15); g.fx.flash(GOLD, 0.3); g.fx.explode(b.x, y, { color: LIME, scale: 3 }); g.audio.play('bigExplode'); g.music.stop();
      S.banner = { t: 2.6, a: 'THE GATES ARE OPEN', b: 'GO HOME' }; S.time = Math.max(S.time, 30); S.safe = 1.2;
      const L = S.rows[b.row]; L.items.push({ kind: 'log', len: 150, off: b.x - 75 - L.v * S.t + L.lead }); // something to stand on where his head was
    }
  }

  // ---- autopilot: a search through space and time ----------------------------------------------------------
  function search(S, goal, h, maxT, budget) {
    const f = S.frog, open = [], seen = {}, T0 = S.t;
    const push = (n) => { // binary heap on n.f
      let i = open.push(n) - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (open[p].f <= open[i].f) break; const q = open[p]; open[p] = open[i]; open[i] = q; i = p; }
    };
    const pop = () => {
      const top = open[0], last = open.pop();
      if (open.length) { open[0] = last; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[i].f <= open[c].f) break; const q = open[c]; open[c] = open[i]; open[i] = q; i = c; } }
      return top;
    };
    const start = { row: f.row, x: f.x, t: T0, act: '', from: null, f: 0, wait: f.on && f.on.kind === 'pad' ? f.stand : 0 };
    start.f = h(start); push(start);
    let best = start, bestH = h(start) + 1;
    for (let n = 0; n < budget && open.length; n++) {
      const c = pop(), key = c.row + '|' + Math.round(c.x / 14) + '|' + Math.round((c.t - T0) / 0.09);
      if (seen[key]) continue;
      seen[key] = 1;
      if (goal(c)) { best = c; break; }
      const hc = h(c); if (hc < bestH - 0.01 && c !== start) { bestH = hc; best = c; }
      if (c.t - T0 > maxT) continue;
      const L = S.rows[c.row], v = L.k === 'river' && !(S.king && S.king.act === 'dazed' && S.king.row === c.row && Math.abs(S.king.x - c.x) < 60) ? L.v : 0;
      for (const act of ['wait', 'up', 'left', 'right', 'down']) {
        const w = act === 'wait', q = w ? null : DIR[act], dt = w ? 0.1 : HOP_T + 0.017;
        const row = w ? c.row : c.row + q[1], t = c.t + dt, x = w ? c.x + v * dt : clamp(c.x + q[0] * HOP, 24, W - 24);
        if (row < 0 || row > S.top || x < 16 || x > W - 16) continue;
        if (row === S.top) {
          if (S.king && S.king.act !== 'gone') continue;
          const b = openBay(S, x); if (!b || b.full || Math.abs(b.x - x) > 24 || (b.croc && b.croc + dt * 9 > 0.9)) continue;
        } else {
          if (S.rows[row].k === 'river') { const on = floats(S, row, x, t, 7); if (!on || (on.kind === 'pad' && w && c.wait > 0.7)) continue; }
          if (deadly(S, row, x, t, 7) || (!w && deadly(S, c.row, c.x + v * 0.04, c.t + 0.05, 2)) || (!w && deadly(S, row, x, t - 0.05, 4))) continue;
        }
        const nn = { row: row, x: x, t: t, act: act, from: c, f: 0, wait: w ? c.wait + dt : 0 };
        nn.f = (t - T0) * 1 + h(nn) + (act === 'down' ? 0.12 : 0); push(nn);
      }
    }
    const path = [];
    for (let c = best; c && c.from; c = c.from) path.unshift({ act: c.act, t: c.from.t });
    return path;
  }
  function autopilot(g, out) {
    const S = g.state, f = S.frog;
    if (S.dead > 0 || S.win || f.hop > 0 || S.queue || S.banner.t > 1.5) return;
    if (!S.plan || !S.plan.length || S.t > S.planAt + 0.45 || S.t > S.plan[0].t + 0.05) {
      const b = S.king, fighting = b && b.act !== 'gone';
      let h, goal;
      if (fighting) {
        const mark = b.act === 'dazed' && !b.bonked && b.k > 0.35;
        h = (n) => (mark && n.t < S.t + b.k - 0.15 ? Math.abs(n.row - b.row) * 0.12 + Math.max(0, Math.abs(n.x - b.x) - 44) / 420 : Math.abs(n.row - 7) * 0.12 + Math.abs(n.x - 400) / 2600);
        goal = (n) => (mark ? n.row === b.row && Math.abs(n.x - b.x) < 46 && n.t > S.t : n.t > S.t + 1.6 && S.rows[n.row].k === 'river');
      } else {
        const pals = S.things.filter((q) => q.kind === 'pal' && !q.got && q.row >= f.row && q.row <= f.row + 3 && S.time > 22);
        const aim = pals.length ? pals[0] : null;
        h = (n) => (S.top - n.row) * 0.13 + (n.row > S.top - 6 ? S.bays.reduce((m, q) => (q.full || (q.croc && q.croc < 4) ? m : Math.min(m, Math.abs(q.x - n.x))), 900) / 500 : 0) + (aim && n.row <= aim.row ? 0.6 + Math.abs(aim.x - n.x) / 420 : 0);
        goal = (n) => n.row === S.top || (aim ? n.row === aim.row && Math.abs(n.x - aim.x) < 26 : n.row > f.row + 4 && S.rows[n.row].k === 'grass' && n.row < S.top);
      }
      S.plan = search(S, goal, h, fighting ? 2.6 : 5, fighting ? 700 : 1100); S.planAt = S.t;
    }
    const p = S.plan[0];
    if (!p || S.t < p.t - 0.004) return;
    S.plan.shift();
    if (p.act !== 'wait') out[p.act] = true;
  }

  // ---- drawing ------------------------------------------------------------------------------------------------
  /** One painted strip per kind of lane, reused for every row that needs it. */
  function strip(g, k, v) {
    return g.draw.layer('hop-' + k + v, W * 2, RH * 2, (c) => {
      c.scale(2, 2);
      const dots = (n, cols, s) => { for (let i = 0; i < n; i++) { c.fillStyle = pick(cols, Math.random); c.fillRect(Math.random() * W, Math.random() * RH, s, s); } };
      if (k === 'road') {
        c.fillStyle = '#17151f'; c.fillRect(0, 0, W, RH); dots(420, ['#201e2a', '#100e18', '#2a2734'], 1.6);
        if (v & 1) { c.fillStyle = '#8a7a30'; for (let x = 8; x < W; x += 52) c.fillRect(x, -1, 26, 2.4); } else { c.fillStyle = '#6a6a7a'; c.fillRect(0, 0, W, 2); }
        if (v & 2) { c.fillStyle = '#6a6a7a'; c.fillRect(0, RH - 2, W, 2); } else if (!(v & 4)) { c.fillStyle = '#8a7a30'; for (let x = 8; x < W; x += 52) c.fillRect(x, RH - 1.2, 26, 1.2); }
      } else if (k === 'river') {
        c.fillStyle = ['#08183c', '#091c44', '#07163a'][v % 3]; c.fillRect(0, 0, W, RH);
        for (let i = 0; i < 46; i++) { c.strokeStyle = pick(['#0e2a5e', '#123472', '#0a2150'], Math.random); c.lineWidth = 1.6; const x = Math.random() * W, y = Math.random() * RH, w = 12 + Math.random() * 30; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 3, x + w, y); c.stroke(); }
      } else if (k === 'rail') {
        c.fillStyle = '#1a1620'; c.fillRect(0, 0, W, RH); dots(700, ['#2c2734', '#38323f', '#120f18'], 2.2);
        c.fillStyle = '#4a3222'; for (let x = 6; x < W; x += 22) c.fillRect(x, 5, 9, RH - 10);
        [11, RH - 14].forEach((y) => { c.fillStyle = '#3a3f52'; c.fillRect(0, y, W, 4); c.fillStyle = '#a8b0c8'; c.fillRect(0, y, W, 1.4); });
      } else { // grass, and the hedge behind the homes
        c.fillStyle = k === 'home' ? '#0c3a1c' : ['#10301c', '#12281e'][v % 2]; c.fillRect(0, 0, W, RH);
        dots(500, k === 'home' ? ['#14582a', '#0a2c14', '#1c7038'] : ['#17452a', '#0c2416', '#1d5532'], 2.4);
        if (k === 'home') { for (let i = 0; i < 260; i++) { c.fillStyle = pick(['#1c7038', '#14582a', '#259048'], Math.random); c.beginPath(); c.arc(Math.random() * W, Math.random() * RH, 3 + Math.random() * 4, 0, TAU); c.fill(); } } else {
          c.strokeStyle = '#2a7a44'; c.lineWidth = 1.2; for (let i = 0; i < 90; i++) { const x = Math.random() * W, y = 6 + Math.random() * (RH - 8); c.beginPath(); c.moveTo(x - 2, y - 4); c.lineTo(x, y); c.lineTo(x + 2, y - 5); c.stroke(); }
          for (let i = 0; i < 22; i++) { const x = Math.random() * W, y = 5 + Math.random() * (RH - 10); c.fillStyle = pick(['#a8508a', '#a89040', '#8090b0'], Math.random); c.fillRect(x - 2, y, 5, 1.6); c.fillRect(x - 0.3, y - 1.7, 1.6, 5); }
          c.fillStyle = '#2c4a34'; c.fillRect(0, 0, W, 1.5); c.fillStyle = '#081810'; c.fillRect(0, RH - 2, W, 2);
        }
      }
    });
  }
  function logArt(g, len) {
    return g.draw.layer('hop-log' + len, len * 2, 72, (c) => {
      c.scale(2, 2);
      c.fillStyle = '#4a2c12'; c.beginPath(); c.roundRect(0, 2, len, 32, 12); c.fill();
      c.fillStyle = '#8a5628'; c.beginPath(); c.roundRect(1, 3, len - 3, 27, 11); c.fill();
      c.fillStyle = '#a8703a'; c.beginPath(); c.roundRect(5, 5, len - 16, 8, 4); c.fill();
      c.strokeStyle = '#5e3818'; c.lineWidth = 1.6;
      for (let i = 0; i < len / 9; i++) { const x = 10 + Math.random() * (len - 50), y = 8 + Math.random() * 19; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + Math.random() * 20, y); c.stroke(); }
      c.fillStyle = '#c89a5c'; c.beginPath(); c.ellipse(len - 9, 17, 7.5, 13, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a5a2c'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(len - 9, 17, 4.5, 8, 0, 0, TAU); c.ellipse(len - 9, 17, 1.8, 3.4, 0, 0, TAU); c.stroke();
      c.fillStyle = '#3f8a3a'; for (let i = 0; i < 4; i++) c.fillRect(12 + Math.random() * (len - 50), 4 + Math.random() * 4, 7, 3);
    });
  }
  function padArt(g) {
    return g.draw.layer('hop-pad', 100, 84, (c) => {
      c.scale(2, 2); c.translate(25, 21);
      c.fillStyle = '#0f5a34'; c.beginPath(); c.ellipse(0, 1, 23, 19, 0, 0.35, TAU - 0.1); c.lineTo(0, 0); c.fill();
      c.fillStyle = '#1f9a52'; c.beginPath(); c.ellipse(0, -1, 21, 17, 0, 0.35, TAU - 0.1); c.lineTo(0, 0); c.fill();
      c.strokeStyle = '#46c878'; c.lineWidth = 1.3; for (let a = 0.8; a < 6; a += 0.75) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 18, Math.sin(a) * 14); c.stroke(); }
    });
  }
  /** Headlight cone, painted once and stretched. */
  function beam(g) {
    return g.draw.layer('hop-beam', 160, 60, (c) => {
      const q = c.createLinearGradient(0, 0, 160, 0); q.addColorStop(0, 'rgba(255,240,180,.55)'); q.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = q; c.beginPath(); c.moveTo(0, 24); c.lineTo(160, 0); c.lineTo(160, 60); c.lineTo(0, 36); c.fill();
    });
  }

  function drawItem(g, ctx, S, L, it, y) {
    const x = at(L, it, S.t), cx = x + it.len / 2, side = L.v < 0 ? 'L' : '', sp = g.sprites;
    if (cx < -160 || cx > W + 160) return;
    switch (it.kind) {
      case 'log': ctx.drawImage(logArt(g, it.len), x, y - 17, it.len, 36); if (it.snake != null) sp.draw(ctx, 'snake' + (Math.cos(S.t * 0.9 + it.snake) < 0 ? 'L' : ''), snakeX(L, it, S.t), y - 2, { frame: Math.floor(S.t * 6) }); break;
      case 'pad': { const f = S.frog, low = it.sunk > S.t, k = f.on === it ? clamp((f.stand - 0.35) / 0.75, 0, 1) : 0; ctx.globalAlpha = low ? 0.15 : 1; ctx.drawImage(padArt(g), cx - 25, y - 21 + k * 3 + (k > 0.5 ? Math.sin(S.t * 40) : 0), 50, 42); ctx.globalAlpha = 1; if (k > 0.3) { ctx.strokeStyle = WHITE; ctx.globalAlpha = k * 0.7; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx, y, 26, 21, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } break; }
      case 'turtle': { const d = dive(it, S.t), n = Math.round(it.len / 46), shaky = d === 1 && Math.floor(S.t * 9) % 2; for (let i = 0; i < n; i++) sp.draw(ctx, 'turtle' + side, x + 23 + i * 46, y, { frame: d === 2 ? 2 : shaky ? 2 : Math.floor(S.t * 4 + i) % 2, alpha: d === 2 ? 0.4 : 1 }); break; }
      case 'croc': { const open = mod(S.t + it.off, 2.2) < 1.1; sp.draw(ctx, 'croc' + side, cx, y, { frame: open ? 1 : 0 }); const hx = L.v > 0 ? x + it.len - 22 : x + 22; g.draw.halo(ctx, hx, y, 26, RED, 0.35); break; }
      case 'snake': g.draw.halo(ctx, cx, y, 34, PINK, 0.35); sp.draw(ctx, 'snake' + side, cx, y, { frame: Math.floor(S.t * 7) }); break;
      case 'dozer': case 'bike': sp.draw(ctx, it.kind + side, cx, y + (it.kind === 'dozer' ? Math.sin(S.t * 30) * 0.5 : 0)); break;
      default: sp.draw(ctx, it.kind + '-' + it.c + side, cx, y);
    }
  }
  function drawTrain(g, ctx, L, y, t) {
    const q = train(L, t), side = L.dir < 0 ? 'L' : '', on = Math.floor(t * 5) % 2;
    [14, W - 14].forEach((x, i) => { ctx.fillStyle = '#2a2734'; ctx.fillRect(x - 5, y - 16, 10, 20); ctx.fillStyle = q.warn && on === i ? RED : '#4a1420'; ctx.beginPath(); ctx.arc(x, y - 10, 4.5, 0, TAU); ctx.fill(); if (q.warn && on === i) g.draw.halo(ctx, x, y - 10, 34, RED, 0.9); });
    if (q.warn && q.x1 < -9000) { ctx.globalAlpha = 0.12 + 0.1 * on; ctx.fillStyle = RED; ctx.fillRect(0, y - 20, W, 40); ctx.globalAlpha = 1; }
    if (q.x1 < -9000) return;
    const n = Math.round(q.x1 - q.x0) / 112;
    for (let i = 0; i < n; i++) { const x = L.dir > 0 ? q.x1 - 56 - i * 112 : q.x0 + 56 + i * 112; if (x > -80 && x < W + 80) g.sprites.draw(ctx, (i ? 'wagon' : 'loco') + side, x, y); }
  }
  function drawFrog(g, ctx, S) {
    const f = S.frog, y0 = Y(S, f.hop > 0 ? f.fr + (f.tr - f.fr) * (1 - f.hop / f.len) : f.row), k = f.hop > 0 ? Math.sin((1 - f.hop / f.len) * Math.PI) : 0, big = f.len > 0.15 && f.hop > 0;
    const y = y0 - k * (big ? 16 : 5);
    if (k) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(f.x, y0 + 8, 13, 8, 0, 0, TAU); ctx.fill(); }
    if (S.safe > 0 && Math.floor(S.safe * 14) % 2) return;
    g.draw.halo(ctx, f.x, y, 34, LIME, 0.34);
    if (S.shell) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(S.clock * 7); ctx.beginPath(); ctx.arc(f.x, y, 24, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    g.sprites.draw(ctx, 'frog', f.x, y, { frame: k > 0.2 ? 1 : 0, rot: f.face, scale: 1 + k * (big ? 0.45 : 0.14) });
    f.riders.forEach((q, i) => g.sprites.draw(ctx, q, f.x, y - 5 - i * 7 - k * 3, { frame: 0, rot: f.face, scale: 0.62 }));
  }
  function drawKing(g, ctx, S) {
    const b = S.king, sp = g.sprites, side = b.dir < 0 ? 'L' : '', y = Y(S, b.row), skin = b.hp > 2 ? 'king' : 'kingMad', under = b.act === 'lurk' || b.act === 'tail' || (b.act === 'aim' && b.k > 0.3);
    if (b.act === 'gone') return;
    if (b.act === 'tail') { const k = b.k > 0.7 ? 0 : (0.7 - b.k) / 0.45; ctx.globalAlpha = 0.2 + 0.18 * (Math.floor(S.t * 9) % 2); ctx.fillStyle = RED; ctx.fillRect(0, y - 20, W, 40); ctx.globalAlpha = 1; for (let i = 0; i < 16; i++) g.draw.halo(ctx, i * 54 + Math.sin(S.t * 8 + i) * 12, y + Math.cos(S.t * 9 + i * 2) * 8, 15, WHITE, 0.35); if (k > 0 && k < 1.1) { const x = -60 + k * 900; for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#1f9e4a' : '#39d86a'; ctx.beginPath(); ctx.arc(x - i * 26, y + Math.sin(i * 0.8 + S.t * 20) * 6, 20 - i * 1.4, 0, TAU); ctx.fill(); } } return; }
    if (under) {
      sp.draw(ctx, skin + side, b.x, y, { alpha: 0.28 });
      for (let i = 0; i < 6; i++) { const q = mod(S.t * 1.4 + i * 0.17, 1); ctx.strokeStyle = WHITE; ctx.globalAlpha = (1 - q) * 0.6; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(b.x + Math.sin(i * 5) * 46, y + Math.cos(i * 3) * 14, 2 + q * 6, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = GOLD; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.arc(b.x - b.dir * 28, y + s * 17, 4, 0, TAU); ctx.fill(); });
    } else sp.draw(ctx, skin + side, b.x, y + (b.act === 'dazed' ? Math.sin(S.t * 5) * 2 : 0), { frame: b.act === 'dazed' ? 0 : 1, hot: b.hot > 0 });
    if (b.act === 'aim') { ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(S.t * (b.lock ? 18 : 9)) % 2); const w = 58 + Math.max(0, b.k - 0.5) * 60; ctx.beginPath(); ctx.ellipse(b.x, y, w, 22, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    if (b.act === 'dazed' && !b.bonked) { g.draw.halo(ctx, b.x, y, 80, GOLD, 0.35); for (let i = 0; i < 3; i++) { const a = S.t * 5 + i * TAU / 3; g.draw.text(ctx, '*', b.x - b.dir * 20 + Math.cos(a) * 34, y - 14 + Math.sin(a) * 8, { size: 14, color: GOLD, align: 'center' }); } g.draw.text(ctx, 'HOP ON', b.x, y - 34, { size: 9, color: GOLD, align: 'center' }); }
  }

  // ---- boot ------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'road-hopper',
    hud: ['lives', 'level'], levelName: 'CROSSING',
    controlsHelp: [[['up', 'down', 'left', 'right'], 'Hop'], ['a', 'Hop forward', 'classic'], ['a', 'Leap two rows', 'remix']],
    sounds: {
      hop: [['square', 240, 560, 0, 0.07, 0.06], ['sine', 300, 620, 0, 0.08, 0.13]],
      leap: [['sine', 220, 980, 0, 0.22, 0.2], ['pulse', 330, 1320, 0, 0.18, 0.05]],
      plop: [['sine', 520, 260, 0, 0.06, 0.09]],
      splash: [['noise', 1500, 'lowpass', 0, 0.4, 0.3], ['sine', 420, 90, 0, 0.3, 0.16]],
      splat: [['noise', 700, 'lowpass', 0, 0.14, 0.35], ['square', 160, 50, 0, 0.16, 0.18]],
      bonk: [['triangle', 300, 120, 0, 0.12, 0.25], ['square', 700, 350, 0, 0.05, 0.07]],
      home: [['pulse', 523, 523, 0, 0.09, 0.12], ['pulse', 659, 659, 0.08, 0.09, 0.12], ['pulse', 784, 784, 0.16, 0.09, 0.12], ['pulse', 1046, 1046, 0.24, 0.2, 0.12]],
      gulp: [['sine', 700, 180, 0, 0.12, 0.2], ['sine', 260, 520, 0.12, 0.08, 0.14]],
      friend: [['triangle', 660, 880, 0, 0.09, 0.18], ['triangle', 880, 1100, 0.1, 0.14, 0.18]],
      tick: [['square', 1100, 1100, 0, 0.03, 0.06]],
      bell: [['triangle', 1244, 1244, 0, 0.22, 0.12], ['triangle', 1244, 1244, 0.35, 0.22, 0.12], ['triangle', 1244, 1244, 0.7, 0.22, 0.12], ['triangle', 1244, 1244, 1.05, 0.22, 0.12]],
      train: [['pulse', 311, 311, 0, 0.7, 0.08], ['pulse', 370, 370, 0, 0.7, 0.08], ['noise', 300, 'lowpass', 0, 1.8, 0.3]],
      bike: [['sawtooth', 90, 340, 0, 0.7, 0.07]],
      thunder: [['noise', 380, 'lowpass', 0, 1.1, 0.42], ['noise', 5000, 'highpass', 0, 0.08, 0.2]],
      squawk: [['sawtooth', 900, 500, 0, 0.14, 0.07], ['sawtooth', 940, 420, 0.18, 0.2, 0.07]],
      peck: [['square', 1500, 300, 0, 0.07, 0.12], ['noise', 1800, 'lowpass', 0.02, 0.08, 0.2]],
      growl: [['sawtooth', 70, 48, 0, 0.7, 0.16], ['noise', 260, 'lowpass', 0, 0.6, 0.2]],
      chomp: [['noise', 1300, 'lowpass', 0, 0.16, 0.42], ['square', 140, 40, 0, 0.2, 0.22]],
      roar: [['sawtooth', 160, 44, 0, 0.9, 0.2], ['noise', 520, 'lowpass', 0, 0.8, 0.26]]
    },
    music: {
      stage: { bpm: 138, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'G2 . D3 . G2 . D3 . C3 . G3 . C3 . G3 . D3 . A3 . D3 . A3 . G2 . D3 . B2 . D3 .' },
        { drums: 'k.hhs.h.k.hhs.hh', vol: 0.55 },
        { wave: 'pulse', vol: 0.034, notes: 'D5 . B4 G4 B4 . D5 . E5 . C5 . G4 - . . F#5 . D5 A4 D5 . F#5 . G5 - . D5 B4 . . . D5 . B4 G4 B4 . D5 . G5 . E5 . C5 - . . A5 . F#5 D5 C5 . A4 . G4 - - . . . . .' },
        { wave: 'square', vol: 0.014, min: 0.35, notes: 'G5 . B5 . G5 . B5 . G5 . C6 . G5 . C6 .' },
        { drums: '..h...h...h.h.hh', vol: 0.8, min: 0.5 }] },
      night: { bpm: 104, layers: [
        { wave: 'triangle', vol: 0.22, notes: 'A2 . . E3 G3 . A3 . D3 . . A3 C4 . D4 . F2 . . C3 E3 . F3 . E2 . . B2 D3 . E3 .' },
        { drums: 'k..h..k.s..h.h..', vol: 0.6 },
        { wave: 'sine', vol: 0.075, echo: true, notes: 'E5 - - . C5 . D5 - . . A4 - - . . . F5 - - . E5 . C5 - . . A4 - - . . . A4 - C5 - . . E5 - - . D5 . C5 . . . B4 - - - . . G#4 - - - . . . . . .' },
        { wave: 'pulse', vol: 0.018, min: 0.3, echo: true, notes: 'A4 . . C5 . . E5 . . C5 . . A4 . . .' }, { drums: '.h.hh.h..h.hh.hh', vol: 0.6, min: 0.45 }] },
      boss: { bpm: 126, layers: [
        { wave: 'sawtooth', vol: 0.075, notes: 'F2 . F2 F2 . . Ab2 . F2 . F2 F2 . . B2 . F2 . F2 F2 . . Ab2 . Db3 . C3 . B2 . Bb2 .' },
        { drums: 'k..kk.s.k.k.k.s.', vol: 0.95 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'F4 - - Ab4 - - B4 - - - . . C5 - . . F5 - - Eb5 - - C5 - B4 - - - . . . .' },
        { wave: 'square', vol: 0.016, min: 0.35, notes: 'F5 C5 F5 C5 Ab5 C5 F5 C5' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, { clock: 0, homes: 0, leaps: 2, shell: false, nextLife: 20000, flow: 0, rain: new Array(70).fill(0).map(() => [Math.random() * 900, Math.random() * H, 0.6 + Math.random() * 0.6]), near: (L) => Math.abs(S.rows.indexOf(L) - S.frog.row) < 7 });
      g.setLives(3); g.setLevel(1);
      build(g);
      if (g.demo) S.banner.t = 0.6;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      if (S.win > 0) { S.win -= dt; S.t += dt; if (S.win <= 0) { S.win = 0; g.setLevel(g.level + 1); build(g); } return; }
      S.t += dt;
      if (S.dead > 0) {
        S.dead -= dt;
        if (S.dead <= 0) { if (g.lives <= 0) { S.dead = 0.001; g.gameOver(); return; } const k = S.king; spawn(S); S.marks = []; if (k) { k.act = k.act === 'gone' ? 'gone' : 'lurk'; k.k = 2; k.row = 7; } }
      } else {
        if (S.king) updateKing(g, S, dt);
        updateWorld(g, S, dt);
        updateFrog(g, S, dt);
      }
      const want = clamp(Math.max(S.frog.row, 0) - 4.5, 0, S.top - 12);
      if (S.win <= 0) S.cam += (want - S.cam) * Math.min(1, dt * 5);
      if (g.score >= S.nextLife) { S.nextLife += g.rules === 'classic' ? 60000 : 40000; g.setLives(g.lives + 1); g.audio.play('powerup'); g.fx.text(400, 300, 'EXTRA FROG', { color: LIME, size: 14, life: 1.6 }); }
      g.music.danger((S.time < 10 ? 0.6 : S.time < S.limit * 0.5 ? 0.25 : 0) + (S.king ? (6 - S.king.hp) * 0.12 : 0) + (g.lives <= 1 ? 0.15 : 0) + Math.min(0.3, S.marks.length * 0.1));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, night = S.T && S.T.night, storm = S.T && S.T.storm;
      const lo = Math.max(0, Math.floor(S.cam) - 1), hi = Math.min(S.top, Math.ceil(S.cam) + 13);
      const K = (i) => (S.rows[i] ? S.rows[i].k : '');
      ctx.save(); ctx.imageSmoothingEnabled = true;
      for (let i = lo; i <= hi; i++) {
        const L = S.rows[i], y = Y(S, i) - RH / 2, v = L.k === 'road' ? (K(i + 1) === 'road' ? 1 : 0) + (K(i - 1) === 'road' ? 4 : 2) : L.k === 'river' ? i % 3 : i % 2;
        ctx.drawImage(strip(g, L.k, v), 0, y, W, RH + 0.5);
        if (L.k === 'river') {
          ctx.strokeStyle = '#2a5fb0'; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let n = 0; n < 7; n++) { const x = mod(n * 131 + i * 47 + S.t * L.v * 0.6, W + 60) - 30, wy = y + 8 + (n * 17 + i * 5) % 28; ctx.moveTo(x, wy); ctx.quadraticCurveTo(x + 9, wy - 3, x + 18, wy); } ctx.stroke();
          if (K(i + 1) !== 'river' && K(i + 1) !== 'home') { ctx.fillStyle = '#4a90c8'; ctx.globalAlpha = 0.5; ctx.fillRect(0, y, W, 2); ctx.globalAlpha = 1; }
        }
      }
      // homes
      if (hi === S.top) {
        const y = Y(S, S.top), locked = S.king && S.king.act !== 'gone';
        for (const b of S.bays) {
          ctx.fillStyle = '#061022'; ctx.beginPath(); ctx.roundRect(b.x - 31, y - 20, 62, 44, 9); ctx.fill();
          ctx.strokeStyle = b.full ? LIME : '#2c8a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(b.x - 31, y - 20, 62, 44, 9); ctx.stroke();
          ctx.globalAlpha = 0.8; ctx.drawImage(padArt(g), b.x - 25, y - 19, 50, 42); ctx.globalAlpha = 1;
          if (locked) sp.draw(ctx, 'gate', b.x, y, { scale: 1.05 });
          else if (b.full) { g.draw.halo(ctx, b.x, y, 36, LIME, 0.4); sp.draw(ctx, 'frog', b.x, y, { rot: Math.PI, scale: 0.92 + Math.sin(S.clock * 3 + b.x) * 0.03 }); } else if (b.croc) {
            const k = b.croc < 1 ? b.croc : Math.min(1, (4.2 - b.croc) * 2); g.draw.halo(ctx, b.x, y, 34, RED, 0.4 * k); sp.draw(ctx, b.croc < 1 ? 'hidden' : 'grin', b.x, y + 12 - k * 12, { alpha: 0.4 + 0.6 * k });
          } else if (!S.king) { ctx.globalAlpha = 0.4 + 0.3 * Math.sin(S.clock * 4); g.draw.halo(ctx, b.x, y, 28, LIME, 0.6); ctx.globalAlpha = 1; }
          if (S.fly && S.fly.bay === b) { g.draw.halo(ctx, b.x, y, 24, GOLD, 0.6); sp.draw(ctx, 'fly', b.x + Math.sin(S.clock * 9) * 4, y + Math.cos(S.clock * 7) * 3, { frame: Math.floor(S.clock * 22) }); }
        }
      }
      ctx.imageSmoothingEnabled = true;
      for (let i = lo; i <= hi; i++) { const L = S.rows[i]; if (L.items && L.k !== 'road') { const y = Y(S, i); L.items.forEach((it) => drawItem(g, ctx, S, L, it, y)); } }
      if (S.lady.it) { const x = ladyX(S), y = Y(S, S.lady.row); g.draw.halo(ctx, x, y, 28, PINK, 0.5); sp.draw(ctx, 'lady', x, y - 1, { rot: Math.cos(S.t * 1.1) > 0 ? Math.PI / 2 : -Math.PI / 2, scale: 0.9 }); }
      if (S.otter) { const o = S.otter, L = S.rows[o.row], under = L.items.some((it) => { const a = at(L, it, S.t); return o.x > a + 26 && o.x < a + it.len - 26; }); sp.draw(ctx, 'otter' + (o.v < 0 ? 'L' : ''), o.x, Y(S, o.row), { frame: Math.floor(S.clock * 8), alpha: under ? 0.15 : 1 }); if (!under) g.draw.halo(ctx, o.x, Y(S, o.row), 30, ORANGE, 0.3); }
      ctx.restore();
      for (const q of S.things) if (!q.got) {
        const y = Y(S, q.row) + Math.sin(S.clock * 3 + q.x) * 2;
        if (q.kind === 'pal') { g.draw.halo(ctx, q.x, y, 28, PINK, 0.5); sp.draw(ctx, 'pal' + q.pal, q.x, y, { scale: 0.75, rot: Math.PI }); } else { g.draw.halo(ctx, q.x, y, 24, GOLD, 0.5); sp.draw(ctx, q.kind, q.x, y, { frame: Math.floor(S.clock * 14) }); }
      }
      if (S.king) drawKing(g, ctx, S);
      const f = S.frog, front = f.len > 0.15 && f.hop > 0;
      if (S.dead > 0) { if (S.why === 'water' || S.why === 'edge') { ctx.strokeStyle = WHITE; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const k = mod((1.5 - S.dead) * 1.2 + i * 0.33, 1); ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(f.x, Y(S, f.row), 6 + k * 26, 4 + k * 16, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; } else sp.draw(ctx, 'skull', f.x, Y(S, f.row), { alpha: Math.min(1, S.dead * 2) }); } else if (f.row >= 0 && !front) drawFrog(g, ctx, S);
      for (let i = lo; i <= hi; i++) { const L = S.rows[i], y = Y(S, i); if (L.k === 'road') L.items.forEach((it) => drawItem(g, ctx, S, L, it, y)); if (L.k === 'rail') drawTrain(g, ctx, L, y, S.t); }
      if (front && S.dead <= 0) drawFrog(g, ctx, S);

      if (night || storm) { ctx.fillStyle = night ? 'rgba(4,2,26,.46)' : 'rgba(8,14,34,.34)'; ctx.fillRect(0, 0, W, FLOOR); }
      if (night) { // lamp posts, then headlights
        for (let i = lo; i <= hi; i++) { const L = S.rows[i], y = Y(S, i); if (L.k === 'grass') [130, 400, 670].forEach((x) => { g.draw.halo(ctx, x, y, 80, '#ffb860', 0.3); g.draw.halo(ctx, x, y - 8, 9, '#fff2d0', 1); }); }
        if (S.dead <= 0 && f.row >= 0) g.draw.halo(ctx, f.x, Y(S, f.row), 44, LIME, 0.4);
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = lo; i <= hi; i++) {
        const L = S.rows[i], y = Y(S, i), s = Math.sign(L.v);
        if (L.k === 'road') L.items.forEach((it) => {
          const x = at(L, it, S.t), nose = s > 0 ? x + it.len : x, bike = it.kind === 'bike';
          if (night || bike) { ctx.save(); ctx.translate(nose, y); ctx.scale(s * (bike ? 1.5 : 0.8), bike ? 0.8 : 0.9); ctx.drawImage(beam(g), 0, -30, 160, 60); ctx.restore(); }
          if (night && !bike) { ctx.globalAlpha = 0.7; ctx.fillStyle = RED; ctx.fillRect(s > 0 ? x : x + it.len - 3, y - 11, 3, 5); ctx.fillRect(s > 0 ? x : x + it.len - 3, y + 7, 3, 5); ctx.globalAlpha = 1; }
          if (bike) { const off = s > 0 ? -x : x - W; if (off > 0 && off < 260 && Math.floor(S.t * 10) % 2) { ctx.fillStyle = GOLD; const ex = s > 0 ? 10 : W - 10; ctx.beginPath(); ctx.moveTo(ex, y - 9); ctx.lineTo(ex + s * 14, y); ctx.lineTo(ex, y + 9); ctx.fill(); } }
        });
      }
      ctx.restore();
      for (const m of S.marks) {
        const y = Y(S, m.row), k = clamp(1 - (m.at - S.t) / 1.2, 0, 1), hit = S.t >= m.at;
        if (m.kind === 'bolt') {
          if (!hit) { ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(S.t * 12) % 2); ctx.beginPath(); ctx.ellipse(m.x, y, 60 - k * 34, 34 - k * 18, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(m.x - 6, y); ctx.lineTo(m.x + 6, y); ctx.moveTo(m.x, y - 6); ctx.lineTo(m.x, y + 6); ctx.stroke(); ctx.globalAlpha = 1; } else { ctx.strokeStyle = WHITE; ctx.lineWidth = 4; ctx.beginPath(); let x = m.x + 40, yy = -10; ctx.moveTo(x, yy); while (yy < y) { yy = Math.min(y, yy + 34); x = yy >= y ? m.x : m.x + (Math.random() - 0.5) * 50; ctx.lineTo(x, yy); } ctx.stroke(); g.draw.halo(ctx, m.x, y, 90, CYAN, 1); }
        } else if (m.kind === 'heron') {
          ctx.globalAlpha = hit ? 1 : 0.15 + k * 0.4; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(m.x, y + 6, 30 - k * 8, 18 - k * 5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
          if (k > 0.5) { const d = hit ? 0 : (m.at - S.t) * 260; sp.draw(ctx, 'heron', m.x, y - 34 - d, { alpha: 0.95 }); } if (!hit) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(m.x, y + 6, 24, 15, 0, 0, TAU); ctx.stroke(); }
        }
      }
      if (storm) { ctx.strokeStyle = 'rgba(160,200,255,.3)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (const q of S.rain) { const y = mod(q[1] + S.clock * 620 * q[2], FLOOR), x = mod(q[0] - S.clock * 170 * q[2], 900); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); } ctx.stroke(); }

      // the strip at the bottom: frogs left, clock
      ctx.fillStyle = '#0a0a14'; ctx.fillRect(0, FLOOR, W, H - FLOOR); ctx.fillStyle = '#2c8a4a'; ctx.fillRect(0, FLOOR, W, 2);
      for (let i = 0; i < Math.min(6, g.lives - 1); i++) sp.draw(ctx, 'frog', 26 + i * 27, 581, { scale: 0.62 });
      const k = clamp(S.time / S.limit, 0, 1), hurry = S.time < 8;
      ctx.fillStyle = 'rgba(234,246,255,.12)'; ctx.fillRect(420, 575, 290, 13); ctx.fillStyle = hurry ? (Math.floor(S.clock * 8) % 2 ? RED : '#7a1a2a') : k < 0.6 ? GOLD : LIME; ctx.fillRect(710 - 290 * k, 575, 290 * k, 13);
      ctx.fillStyle = WHITE; ctx.fillRect(710 - 290 * 0.6, 572, 1.5, 19);
      g.draw.text(ctx, 'TIME', 720, 588, { size: 12, color: hurry ? RED : GOLD });
      if (g.rules === 'remix') {
        for (let i = 0; i < Math.max(3, Math.floor(S.leaps)); i++) sp.draw(ctx, 'spring', 212 + i * 26, 581, { alpha: S.leaps >= i + 1 ? 1 : 0.18, scale: 0.85 });
        if (mult(S) > 1) { g.draw.text(ctx, 'x' + mult(S), 336, 590, { size: 17, color: CYAN }); ctx.fillStyle = CYAN; ctx.fillRect(336, 593, 44 * clamp(S.flowT / 1.3, 0, 1), 3); }
        if (S.top > 12) { ctx.fillStyle = 'rgba(234,246,255,.16)'; ctx.fillRect(788, 60, 4, 440); ctx.fillStyle = LIME; ctx.fillRect(785, 496 - 440 * Math.max(0, f.row) / S.top, 10, 5); }
      }
      if (S.king && S.king.act !== 'gone') { const b = S.king; ctx.fillStyle = 'rgba(8,5,20,.7)'; ctx.fillRect(244, 535, 312, 15); for (let i = 0; i < b.max; i++) { ctx.fillStyle = i < b.hp ? (b.hp > 4 ? LIME : b.hp > 2 ? GOLD : RED) : 'rgba(234,246,255,.14)'; ctx.fillRect(248 + i * 51, 538, 48, 9); } }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3); ctx.fillStyle = 'rgba(6,10,16,.78)'; ctx.fillRect(0, 246, W, S.banner.b ? 72 : 48);
        g.draw.text(ctx, S.banner.a, 400, 282, { size: 22, color: S.king ? GOLD : LIME, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, 305, { size: 9, color: WHITE, align: 'center' }); ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

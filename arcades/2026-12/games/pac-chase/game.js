/*!
 * games/pac-chase/game.js
 * Pac-Chase, Location No. 4. After Pac-Man (1980).
 *
 * Classic: the 1980 rule book. Four ghosts with four targets, scatter and
 * chase on the old timetable, the fast red one when dots run low, corners you
 * can cut, fright that gets shorter every board, and the coffee breaks.
 * Remix: five more mazes, a dash that goes through ghosts, odd fruit, three
 * ghosts nobody met in 1980, a chain that survives from one power dot to the
 * next, and at level 5 one ghost the size of a parking space.
 *
 * Positions are in tiles with whole numbers at tile centres. Fruit and layout
 * draws come from g.rng('stage' + n), so Daily players get the same presents.
 */
(function () {
  'use strict';

  const COLS = 28, ROWS = 31, T = 19, OX = 134, OY = 5.5, TAU = Math.PI * 2;
  const YEL = '#ffe600', CYAN = '#00f0ff', PINK = '#ff2ec4', RED = '#ff3355', WHITE = '#eaf6ff', LIME = '#39ff6a', ORANGE = '#ff8a00', VIOLET = '#a94dff';
  const FULL = 9.47;                       // "100 percent" on the 1980 speed table, in tiles a second
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const px = (c) => OX + c * T + T / 2, py = (r) => OY + r * T + T / 2;
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]]; // up, left, down, right: the original's tie-break order
  const NAMES = ['up', 'left', 'down', 'right'];

  // ---- mazes: left half only, mirrored on load --------------------------------
  // # wall, . dot, o power dot, - door, _ ghost house, 1 and 2 portal alcoves
  const HALF = {
    arcade: [
      '##############', '#............#', '#.####.#####.#', '#o####.#####.#', '#.####.#####.#', '#.............',
      '#.####.##.####', '#.####.##.####', '#......##....#', '######.##### #', '######.##### #', '######.##     ',
      '######.## ###-', '######.## #___', '      .   #___', '######.## #___', '######.## ####', '######.##     ',
      '######.##### #', '######.##### #', '#............#', '#.####.#####.#', '#.####.#####.#', '#o..##....... ',
      '###.##.##.####', '###.##.##.####', '#......##....#', '#.##########.#', '#.##########.#', '#.............',
      '##############'],
    carpet: [
      '##############', '#.............', '#.###.####.###', '#o###.####.###', '#.....##......', '###.#.##.#####',
      '###.#.##.#####', '#...#.........', '#.###.#####.##', '#.....#####.##', '####.######.##', '####.####     ',
      '####.#### ###-', '####.#### #___', '    ......#___', '####.#### #___', '####.#### ####', '####.####     ',
      '#....####.####', '#.##..........', '#.##.####.####', '#....####.....', '###.#####.####', '#o........... ',
      '#.##.###.#####', '#.##.###.#####', '#.##.###......', '#.##.#####.###', '#.##.#####.###', '#.............',
      '##############'],
    garden: [
      '##############', '#.....##......', '#.###.##.#####', '#o###.##.#####', '#.............', '#.##.###.#####',
      '#.##.###.#####', '#....###......', '####.###.##.##', '    ........##', '####.######.##', '####.####     ',
      '####.#### ###-', '#....#### #___', '#.##......#___', '#.##.#### #___', '#.##.#### ####', '#....####     ',
      '####.####.####', '#.............', '#.###.#####.##', '#.###.#####.##', '#............ ', '###.##.##.####',
      '###.##.##.####', '   ....##.....', '####.#####.###', '#o...####.....', '#.#######.####', '#.............',
      '##############'],
    ice: [
      '##############', '#............#', '#.##.####.##.#', '#o##.####.##.#', '#....####....#', '#.##.##1#.##.#',
      '#.##..........', '#.#####.######', '#.............', '####.######.##', '####.######.##', '####.####     ',
      '####.#### ###-', '     #### #___', '####......#___', '####.#### #___', '#....#### ####', '#.##.####     ',
      '#.##.####.####', '#.............', '#.####.##2##.#', '#.####.#####.#', '#o.....##....#', '###.##.##.####',
      '###.......... ', '###.######.###', '#....####.....', '#.##.####.####', '#.##.####.####', '#.............',
      '##############'],
    furnace: [
      '##############', '#......##.....', '#.####.##.####', '#.####.##.####', '#o............', '###.##.####.##',
      '###.##.####.##', '   ....##....#', '###.##.##.##.#', '#.........##.#', '#.#1##.#####.#', '#.####.##     ',
      '#.####.## ###-', '#......## #___', '####.#### #___', '####..... #___', '####.#### ####', '#....####     ',
      '#.##.####.####', '#.##..........', '#.#####.######', '#.............', '#.##.#2##.####', '#.##.####.####',
      '#o........... ', '###.##.##.####', '###.##.##.####', '#......##.....', '#.####.##.####', '#.............',
      '##############'],
    crypt: [
      '##############', '#.............', '#.##.####.####', '#o##.####.####', '#.............', '####.##.###.##',
      '####.##.###.##', '#.............', '#.##.####.####', '#.##.####.####', '   ...........', '####.##.###.##',
      '####.##.###.##', '#.............', '#.##.####.####', '#o##.####.####', '#.............', '####.##.###.##',
      '####.##.###.##', '   ...........', '#.##.####.####', '#.##.####.####', '#............ ', '####.##.###.##',
      '####.##.###.##', '#.............', '#.##.####.####', '#o##.####.####', '#.##.####.####', '#.............',
      '##############']
  };
  const THEMES = {
    arcade: { name: 'THE OLD BOARD', line: '#3f62ff', fill: '#05081f', dot: '#ffd9b0', art: '' },
    carpet: { name: 'ARCADE CARPET', line: '#ff2ec4', fill: '#170726', dot: '#ffe6a8', art: 'carpet' },
    garden: { name: 'HEDGE MAZE, AFTER DARK', line: '#2fd46a', fill: '#04170d', dot: '#fff3a0', art: 'leaves' },
    ice: { name: 'WALK-IN FREEZER', line: '#59d8ff', fill: '#06182c', dot: '#ffffff', art: 'ice' },
    furnace: { name: 'BOILER ROOM', line: '#ff7a1f', fill: '#1c0905', dot: '#ffe09a', art: 'bricks' },
    crypt: { name: 'THE BASEMENT', line: '#a06bff', fill: '#0f0720', dot: '#d9ccff', art: 'stones' }
  };
  const TOUR = ['carpet', 'garden', 'ice', 'furnace', 'crypt'];
  const mazes = {};
  function maze(id) {
    if (mazes[id]) return mazes[id];
    const rows = HALF[id].map((r) => r + r.split('').reverse().join(''));
    const m = mazes[id] = { id: id, rows: rows, dots: 0, open: [], tunnel: {}, gates: [], start: 23, house: rows[14].indexOf('_') > 0 };
    rows.forEach((r, y) => {
      if (r[0] !== '#') m.tunnel[y] = true;
      if (r[13] === ' ' && y > 17) m.start = y;
      for (let x = 0; x < COLS; x++) {
        if (r[x] === '.' || r[x] === 'o') m.dots++;
        if (r[x] === '.' || r[x] === 'o' || r[x] === ' ') m.open.push([x, y]);
        if (r[x] === '1' || r[x] === '2') m.gates.push({ x: x, y: y, id: r[x] + (x < 14 ? 'L' : 'R') });
      }
    });
    // Portals link corner to corner: top left with bottom right, and so on.
    m.gates.forEach((q) => { q.to = m.gates.find((o) => o.id === (q.id[0] === '1' ? '2' : '1') + (q.id[1] === 'L' ? 'R' : 'L')); q.color = (q.id === '1L' || q.id === '2R') ? CYAN : ORANGE; });
    m.home = distances(m, 13, 11);
    return m;
  }
  function cell(m, x, y) {
    if (y < 0 || y >= ROWS) return '#';
    if (x < 0 || x >= COLS) return m.tunnel[y] ? ' ' : '#';
    return m.rows[y][x];
  }
  const roam = (m, x, y) => { const c = cell(m, x, y); return c === '.' || c === 'o' || c === ' '; };
  const walk = (m, x, y) => roam(m, x, y) || cell(m, x, y) === '1' || cell(m, x, y) === '2';
  const wrapX = (x) => (x < 0 ? x + COLS : x >= COLS ? x - COLS : x);
  const inTunnel = (m, x, y) => !!m.tunnel[Math.round(y)] && (x < 5.5 || x > 21.5) && cell(m, clamp(Math.round(x), 0, 27), Math.round(y)) === ' ';
  /** Steps from (sx, sy) to every corridor tile. */
  function distances(m, sx, sy, stop) {
    const d = new Int16Array(COLS * ROWS).fill(-1), q = [sy * COLS + sx];
    d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % COLS, y = (q[i] - x) / COLS;
      if (stop && d[q[i]] >= stop) break;
      for (const v of DIRS) {
        const nx = wrapX(x + v[0]), ny = y + v[1];
        if (!roam(m, x + v[0], ny)) continue;
        const k = ny * COLS + nx;
        if (d[k] < 0) { d[k] = d[q[i]] + 1; q.push(k); }
      }
    }
    return d;
  }

  // ---- the 1980 tables -----------------------------------------------------------
  const FRIGHT = [6, 5, 4, 3, 2, 5, 2, 2, 1, 5, 2, 1, 1, 3, 1, 1, 0, 1];
  const ELROY = [20, 30, 40, 40, 40, 50, 50, 50, 60, 60, 60, 80, 80, 80, 100, 100, 100, 100];
  const FRUIT = [['cherry', 100], ['strawberry', 300], ['orange', 500], ['orange', 500], ['apple', 700], ['apple', 700], ['melon', 1000], ['melon', 1000], ['raider', 2000], ['raider', 2000], ['bell', 3000], ['bell', 3000], ['key', 5000]];
  const fruitOf = (n) => FRUIT[Math.min(n, FRUIT.length) - 1];
  function speeds(n) {
    const a = n === 1 ? [0.8, 0.75, 0.4, 0.8, 0.85, 0.9, 0.5] : n < 5 ? [0.9, 0.85, 0.45, 0.9, 0.95, 0.95, 0.55] : [n > 20 ? 0.9 : 1, 0.95, 0.5, 1, 1.05, 1, 0.6];
    return { pac: a[0], ghost: a[1], tunnel: a[2], elroy1: a[3], elroy2: a[4], pacF: a[5], ghostF: a[6], elroy: ELROY[Math.min(n, ELROY.length) - 1] };
  }
  const schedule = (n) => (n === 1 ? [7, 20, 7, 20, 5, 20, 5, 1e9] : n < 5 ? [7, 20, 7, 20, 5, 1033, 0.02, 1e9] : [5, 20, 5, 20, 5, 1037, 0.02, 1e9]);

  // ---- art ---------------------------------------------------------------------------
  const KIND = {
    chaser: { color: '#ff3355', hi: '#ff9aa8', lo: '#a5122f', name: 'CHASER' },
    ambusher: { color: '#ff8fd8', hi: '#ffe0f4', lo: '#b8418f', name: 'AMBUSHER' },
    flanker: { color: '#22dcff', hi: '#c0f8ff', lo: '#0c7fa8', name: 'FLANKER' },
    shy: { color: '#ffa238', hi: '#ffdca8', lo: '#b35a08', name: 'SHY ONE' },
    charger: { color: '#ffe14a', hi: '#fffbd0', lo: '#a87a00', name: 'CHARGER' },
    drifter: { color: '#b98aff', hi: '#e9dcff', lo: '#5f35b0', name: 'DRIFTER' },
    slimer: { color: '#5cf06a', hi: '#d4ffd0', lo: '#1c8a35', name: 'SLIMER' },
    mini: { color: '#d06bff', hi: '#f2d0ff', lo: '#7420a8', name: 'MINI' }
  };
  const BODY = ['.....bb', '...bbbb', '..bbbbb', '.bbbbbb', '.bbbbbb', '.bbbbbb', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb'];
  const FEET = [['bb.bbb.', 'b...bb.'], ['bbbb.bb', '.bb...b']];
  const RAGS = [['b.bb.bb', '..b..b.'], ['bb.bb.b', '.b..b..']];
  const DRIPS = [['bbbbbbb', 'bb.bb.b', '.b..b..'], ['bbbbbbb', 'b.bb.bb', 'b..b..b']];
  const EXTRA = { // painted over the body, full width
    chaser: { 3: '..kk......kk..', 4: '...kkk..kkk...' },
    ambusher: { 0: '..rr..rr......', 1: '..rrrrrr......', 2: '..rr..rr......' },
    flanker: { 1: '......ww......', 2: '......ww......' },
    shy: { 9: '..rr......rr..', 3: '...........ww.' },
    charger: { 0: 'w............w', 1: 'ww..........ww', 2: '.ww........ww.', 3: '..kkk....kkk..' },
    slimer: { 10: '....kkkkkk....' },
    drifter: { 9: '.....kkkk.....', 10: '......kk......' }
  };
  function light(row) { // lit from the left, shaded on the right
    const a = row.split(''), f = a.indexOf('b'), l = a.lastIndexOf('b');
    if (f >= 0) { a[f] = 'h'; if (a[f + 1] === 'b') a[f + 1] = 'h'; a[l] = 's'; if (a[l - 1] === 'b') a[l - 1] = 's'; }
    return a.join('');
  }
  function ghostArt(kind) {
    const legs = kind === 'drifter' ? RAGS : kind === 'slimer' ? DRIPS : FEET;
    return [0, 1].map((f) => BODY.concat(legs[f]).map((half, y) => {
      const row = light(half + half.split('').reverse().join('')).split(''), x = EXTRA[kind] && EXTRA[kind][y];
      if (x) for (let i = 0; i < 14; i++) if (x[i] !== '.') row[i] = x[i];
      return row.join('');
    }));
  }
  function eyeArt() { // frame per direction: up, left, down, right
    return DIRS.map((d) => {
      const g = new Array(14).fill(0).map(() => new Array(14).fill('.'));
      [2, 8].forEach((x0) => {
        const x = x0 + (d[0] > 0 ? 1 : 0) - (d[0] < 0 ? 1 : 0) + (d[0] === 0 ? 0 : 0), y = 4 + d[1];
        for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (!((j === 0 || j === 4) && (i === 0 || i === 3))) g[y + j][x + i] = 'w';
        const qx = x + 1 + (d[0] > 0 ? 1 : d[0] < 0 ? -1 : 0), qy = y + (d[1] < 0 ? 0 : d[1] > 0 ? 3 : 2);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) g[qy + j][qx + i] = 'k';
      });
      return g.map((r) => r.join(''));
    });
  }
  /** The hero is a circle with a wedge missing: rule, not typing. */
  function heroArt(ang, half, eye) {
    const rows = [];
    for (let y = 0; y < 15; y++) {
      let r = '';
      for (let x = 0; x < 15; x++) {
        const dx = x - 7, dy = y - 7, d = Math.hypot(dx, dy);
        let a = Math.atan2(dy, dx) - ang; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        const mx = Math.hypot(dx + Math.cos(ang) * 1.6, dy + Math.sin(ang) * 1.6);
        r += d > 7.25 || (half > 0 && a < half && mx > 1.2) ? '.' : eye && Math.hypot(dx - eye[0], dy - eye[1]) < 1.15 ? 'k' :
          dx + dy < -6 ? 'h' : dx + dy > 6 || d > 6.8 && dy > 1 ? 's' : 'b';
      }
      rows.push(r);
    }
    return rows;
  }
  const FRUITS = {
    cherry: ['.........gg.', '.......gg.g.', '.....gg..g..', '....g...g...', '..rrrr..g...', '.rrrrrr.rrr.', '.rwrrrrrrrrr', '.rwrrrrwrrrr', '.rrrrrdwrrrr', '..rrrdrrrrrd', '.......rrrd.'],
    strawberry: ['.....gg.....', '..gg.gg.gg..', '...gggggg...', '..rrgggrrr..', '.rrwrrrrwrr.', '.rrrrwrrrrd.', '.rwrrrrwrrd.', '..rrrwrrrd..', '..rrrrrwrd..', '...rrrrdd...', '....rrd.....'],
    orange: ['.......gg...', '.....gggg...', '.....bg.....', '...oooooo...', '..oyyooooo..', '.oyyooooooq.', '.oyoooooooq.', '.ooooooooqq.', '.oooooooooq.', '..oooooqqq..', '...ooqqq....'],
    apple: ['......b.....', '.....bgg....', '..rr.b.rrr..', '.rrrrrrrrrr.', 'rrwwrrrrrrrd', 'rrwrrrrrrrrd', 'rrrrrrrrrrrd', 'rrrrrrrrrrdd', '.rrrrrrrrrd.', '.rrrrrrrrdd.', '..rrr.rrdd..'],
    melon: ['.....bb.....', '.....bg.....', '...llgglg...', '..lglllgll..', '.lgllglllgg.', '.llgllllglg.', '.lllglglllg.', '.lgllllgllg.', '..llglllgg..', '..lglllglg..', '...lgggg....'],
    raider: ['.....yy.....', '.....yy.....', 'c...yyyy...c', 'c..yyrryy..c', 'cc.yrrrry.cc', 'ccyyrrrryycc', '.cccrrrrccc.', '..cc.yy.cc..', '...c.yy.c...', '.....yy.....'],
    bell: ['.....yy.....', '....yyyy....', '...ywyyyq...', '...ywyyyq...', '..ywyyyyyq..', '..ywyyyyyq..', '..ywyyyyyq..', '.yywyyyyyqq.', '.yyyyyyyyqq.', 'cccccccccccc', '....wwcc....'],
    key: ['...cccccc...', '..cc....cc..', '..cc....cc..', '...cccccc...', '.....ww.....', '.....ww.....', '.....wwww...', '.....ww.....', '.....wwww...', '.....wwww...', '.....ww.....'],
    freeze: ['.....cc.....', '..c..cc..c..', '..cc.cc.cc..', '...cwccwc...', '....cwwc....', 'cccccwwccccc', 'cccccwwccccc', '....cwwc....', '...cwccwc...', '..cc.cc.cc..', '..c..cc..c..', '.....cc.....'],
    magnet: ['.wwww..wwww.', '.wwww..wwww.', '.rrrd..rrrd.', '.rrrd..rrrd.', '.rrrd..rrrd.', '.rwrd..rrrd.', '.rwrd..rrrd.', '.rrwrrrrrrd.', '..rrwwrrrd..', '...rrrrdd...'],
    double: ['.....yy.....', '.....yy.....', '....yywy....', 'yyyyywwyyyyy', '.yyywwwyyyq.', '..yyyywyyq..', '...yyyyyy...', '..yyyyyyyq..', '..yyyqqyyq..', '.yyq....qyq.', '.yq......qy.']
  };
  const FPAL = { r: '#ff3355', d: '#a5122f', g: '#2fd46a', w: '#ffffff', o: '#ff9a1f', q: '#c06000', y: '#ffe600', b: '#a0622d', l: '#9dffb0', c: '#3fb8ff', k: '#14081f' };
  const SPECIAL = { freeze: [CYAN, 'FREEZE'], magnet: [RED, 'MAGNET'], double: [YEL, 'DOUBLE'] };

  function bigArt(f) { // the parking-space ghost, with a crown it did not earn
    const rows = [], W = 38;
    for (let y = 0; y < 40; y++) {
      let r = '';
      for (let x = 0; x < W; x++) {
        const dx = x - 18.5, top = y - 21, inHead = y < 21 ? Math.hypot(dx, top) < 17.5 : Math.abs(dx) < 17.5;
        const hem = 34 + 4.4 * Math.abs(Math.sin((x + (f ? 4.5 : 0)) * Math.PI / 9));
        let c = '.';
        if (inHead && y < hem) c = dx < -13 || (y < 21 && Math.hypot(dx + 2, top + 2) > 16.4 && dx < 6) ? 'h' : dx > 12 ? 's' : (x * 7 + y * 13) % 29 === 0 ? 'h' : 'b';
        if (y < 7 && Math.abs(dx) < 9) {
          const spike = Math.abs(((x - 10 + 60) % 6) - 2.5);
          c = y > 3 ? (Math.abs(dx) < 1 && y === 5 ? 'r' : 'y') : spike < y + 0.4 ? 'y' : c === '.' ? '.' : c;
        }
        r += c;
      }
      rows.push(r);
    }
    return rows;
  }

  function defineSprites(S) {
    Object.keys(KIND).forEach((k) => S.define(k, { pal: { b: KIND[k].color, h: KIND[k].hi, s: KIND[k].lo, k: '#14081f', w: '#ffffff', r: '#ff3355' }, frames: ghostArt(k), scale: 2 }));
    const face = (pal, mouth) => ({
      pal: pal, scale: 2, frames: ghostArt('').map((fr) => fr.map((r, y) => {
        const o = { 5: '....ee..ee....', 6: '....ee..ee....', 9: mouth[0], 10: mouth[1] }[y];
        return o ? r.split('').map((c, i) => (o[i] !== '.' ? o[i] : c)).join('') : r;
      }))
    });
    const wave = ['..ee..ee..ee..', '.e..ee..ee..e.'];
    S.define('blue', face({ b: '#2438e8', h: '#6f86ff', s: '#141c8a', e: '#ffd9b0' }, wave));
    S.define('white', face({ b: '#f2f6ff', h: '#ffffff', s: '#a8b4d8', e: '#ff3355' }, wave));
    S.define('iced', face({ b: '#8fe9ff', h: '#ffffff', s: '#3f9fd0', e: '#0d3f66' }, ['....eeeeee....', '..............']));
    S.define('eyes', { pal: { w: '#ffffff', k: '#1a2cff' }, frames: eyeArt(), scale: 2 });
    const HP = { b: '#ffe600', h: '#fff9b8', s: '#d98e00', k: '#1a1200' }, hero = [];
    DIRS.forEach((d) => {
      const ang = Math.atan2(d[1], d[0]), eye = d[0] ? [d[0] * 0.5, -3.6] : [-3.6, d[1] * 0.5];
      [0, 0.42, 0.85].forEach((h) => hero.push(heroArt(ang, h, eye)));
    });
    S.define('hero', { pal: HP, frames: hero, scale: 1.9 });
    S.define('fade', { pal: HP, frames: new Array(11).fill(0).map((_, i) => heroArt(-Math.PI / 2, 0.5 + i * 0.27, null)), scale: 1.9 });
    Object.keys(FRUITS).forEach((k) => S.define(k, { pal: FPAL, frames: [FRUITS[k]], scale: 2 }));
    const big = [bigArt(0), bigArt(1)], crown = { y: '#ffd400', r: '#ff3355' };
    S.define('big', { pal: Object.assign({ b: '#7a35d8', h: '#c79bff', s: '#431a86' }, crown), frames: big, scale: 3.3 });
    S.define('bigmad', { pal: Object.assign({ b: '#c02262', h: '#ff8ab0', s: '#6b0f3a' }, crown), frames: big, scale: 3.3 });
    S.define('bigblue', { pal: Object.assign({ b: '#2438e8', h: '#8a9dff', s: '#141c8a' }, crown), frames: big, scale: 3.3 });
  }

  // ---- level setup --------------------------------------------------------------------
  const isBoss = (g) => g.rules === 'remix' && g.level % 5 === 0;
  function castFor(g) {
    if (g.rules === 'classic') return ['chaser', 'ambusher', 'flanker', 'shy'];
    const n = (g.level - 1) % 5, late = g.level > 5;
    return [['chaser', 'ambusher', 'flanker', 'shy'], ['chaser', 'ambusher', 'charger', 'shy'], ['chaser', 'drifter', 'flanker', 'shy'], ['chaser', 'ambusher', 'slimer', 'charger'], []][n]
      .concat(late && n < 4 ? [['charger'], ['slimer'], ['charger'], ['drifter']][n] : []);
  }
  const CORNER = { chaser: [25, -3], ambusher: [2, -3], flanker: [27, 32], shy: [0, 32], charger: [14, 5], slimer: [6, 26], drifter: [14, 8], mini: [14, 15] };

  function startLevel(g) {
    const S = g.state, r = g.rng('stage' + g.level), remix = g.rules === 'remix';
    const m = S.m = maze(remix ? TOUR[(g.level - 1) % 5] : 'arcade');
    S.food = {}; S.left = m.dots; S.eaten = 0;
    m.rows.forEach((row, y) => { for (let x = 0; x < COLS; x++) if (row[x] === '.' || row[x] === 'o') S.food[y * COLS + x] = row[x]; });
    S.sp = speeds(remix ? Math.max(1, g.level - 1) : g.level);
    S.plan = schedule(g.level); S.modeAt = 0; S.modeT = S.plan[0];
    S.fruit = null; S.fruitN = 0; S.gifts = []; S.gift = null; S.slime = []; S.boss = null;
    if (remix) {
      const kinds = ['freeze', 'magnet', 'double'], spots = m.open.filter((c) => c[1] > 1 && c[0] > 1 && c[0] < 26 && cell(m, c[0], c[1]) === '.');
      const first = Math.floor(r() * 3);
      S.gifts = [35, 110, 185].map((at, i) => ({ at: at, kind: kinds[(first + i) % 3], cell: spots[Math.floor(r() * spots.length)] }));
    }
    S.afterDeath = false;
    place(g);
    S.phase = 'ready'; S.t = g.level === 1 ? 2.2 : 1.7;
    if (isBoss(g)) {
      const n = g.level / 5;
      S.boss = { x: 13.5, y: 7, hp: 6 + (n - 1) * 2, max: 6 + (n - 1) * 2, act: 'drift', t: 3.5, size: 1, hot: 0, turn: 0, zones: [], tx: 0, ty: 0, regrow: [], dying: 0, vx: 0, vy: 0, quick: 1 + (n - 1) * 0.12 };
      S.t = 2.6;
      g.audio.play('alarm'); g.music.play('boss');
    } else g.music.play('stage');
  }

  /** Everybody back to their marks: at level start and after a lost life. */
  function place(g) {
    const S = g.state;
    S.p = { x: 13.5, y: S.m.start, dx: -1, dy: 0, want: 1, face: 1, stop: 0, dash: 0, cool: 0, still: true, gate: 0 };
    S.ghosts = castFor(g).map((k, i) => ghost(k, i === 0 ? 13.5 : [13.5, 11.5, 15.5, 12.5][i - 1], i === 0 ? 11 : 14, i === 0 ? 'roam' : 'house'));
    S.houseDots = 0; S.idle = 0; S.gap = 0; S.fright = 0; S.streak = 0; S.freeze = 0; S.hold = 0; S.elroyOff = S.afterDeath;
    S.magnet = 0; S.slime = [];
    if (S.boss) Object.assign(S.boss, { act: 'drift', t: 3, x: 13.5, y: 7, zones: [], size: 1 });
  }
  function ghost(kind, x, y, mode) {
    return { kind: kind, x: x, y: y, dx: mode === 'roam' ? -1 : 0, dy: 0, mode: mode, seat: x, scared: false, t: Math.random() * 6, act: '', actT: 2, nick: 0, daze: 0 };
  }

  // ---- scoring ----------------------------------------------------------------------------
  function award(g, n) {
    const S = g.state;
    g.addScore(S.dbl > 0 ? n * 2 : n);
    if (S.nextLife && g.score >= S.nextLife) {
      S.nextLife = g.rules === 'classic' ? 0 : S.nextLife === 10000 ? 60000 : S.nextLife + 60000;
      g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(400, 330, 'EXTRA LIFE', { color: YEL, size: 14, life: 1.6 });
    }
  }
  function pop(g, x, y, n, color, size) { g.fx.text(px(x), py(y) - 8, g.state.dbl > 0 ? n * 2 : n, { color: color || WHITE, size: size || 10 }); }

  function eat(g, S, x, y, far) {
    const k = y * COLS + x, f = S.food[k];
    if (!f) return;
    delete S.food[k];
    S.eaten++; S.idle = 0; S.houseDots++;
    if (far) S.fly.push({ x: x, y: y, t: 0 });
    if (f === '.') {
      S.left--;
      award(g, 10);
      if (!far && S.p.dash <= 0) S.p.stop = 1 / 60;
      S.waka = !S.waka;
      g.audio.play(S.waka ? 'waka' : 'wakb', { x: px(x), vol: far ? 0.5 : 1 });
    } else {
      S.left--;
      award(g, 50); if (!far) S.p.stop = 3 / 60;
      power(g, S, x, y);
    }
  }
  function power(g, S, x, y) {
    const n = g.rules === 'classic' ? g.level : Math.max(1, Math.min(5, g.level - 1)), sec = S.boss ? 6 : g.rules === 'remix' ? Math.max(3, 6.5 - n * 0.5) : FRIGHT[Math.min(n, FRIGHT.length) - 1];
    S.fright = S.frightMax = sec; S.bites = 0;
    if (g.rules === 'classic') S.streak = 0; else if (S.streak) S.chainT = sec + 5; // Remix: a live chain rides along
    S.ghosts.forEach((e) => {
      if (e.mode === 'eyes' || e.mode === 'enter') return;
      if (sec > 0) e.scared = true;
      e.act = '';
      if (e.mode === 'roam') { e.dx = -e.dx; e.dy = -e.dy; }
    });
    g.audio.play('powerup', { x: px(x) });
    g.fx.ring(px(x), py(y), { color: YEL, r: 80 });
    if (S.boss) { S.boss.regrow.push({ k: y * COLS + x, t: 5 }); if (S.boss.dying <= 0) { S.boss.act = 'flee'; S.boss.t = sec; S.boss.zones = []; } } else if (sec > 0) g.music.play('power');
  }

  function bite(g, S, e) {
    S.streak++; S.bites++;
    const remix = g.rules === 'remix', n = 200 * Math.pow(2, Math.min(S.streak, remix ? 5 : 4) - 1);
    if (S.bites === 4) g.medal('four');
    S.chainT = Math.max(S.chainT, remix ? S.fright + 6 : 0);
    award(g, n); pop(g, e.x, e.y, n, CYAN, 12);
    g.fx.burst(px(e.x), py(e.y), { color: [KIND[e.kind].color, '#6f86ff'], count: 18, speed: 190, life: 0.5 });
    g.audio.play('bite', { x: px(e.x), rate: 1 + S.streak * 0.12 });
    if (e.kind === 'mini') e.mode = 'gone'; else { e.mode = 'eyes'; e.scared = false; e.act = ''; e.x = clamp(e.x, 0, 27); }
    S.hold = remix ? 0.16 : 0.5; S.holdAt = e;
    g.fx.shake(3, 0.12);
  }

  // ---- the hero --------------------------------------------------------------------------------
  function readSticks(g, P) {
    const i = g.input;
    for (let k = 0; k < 4; k++) if (i.pressed(NAMES[k])) { P.want = k; return; }
    if (!i.isDown(NAMES[P.want])) for (let k = 0; k < 4; k++) if (i.isDown(NAMES[k])) { P.want = k; return; }
  }
  function moveHero(g, S, dt) {
    const P = S.p, m = S.m, sp = S.sp;
    readSticks(g, P);
    P.cool = Math.max(0, P.cool - dt); P.dash = Math.max(0, P.dash - dt); P.gate = Math.max(0, P.gate - dt);
    if (g.rules === 'remix' && g.input.pressed('a') && P.cool <= 0) {
      P.dash = 0.26; P.cool = 1.9; P.stop = 0; P.trail = [];
      g.audio.play('dash', { x: px(P.x) }); g.fx.burst(px(P.x), py(P.y), { color: YEL, count: 8, speed: 120, life: 0.3 });
    }
    if (P.stop > 0) { P.stop -= dt; return; }
    let v = FULL * (S.fright > 0 ? sp.pacF : sp.pac);
    if (P.dash > 0) v = 23; else if (S.slime.some((s) => Math.abs(s.x - P.x) < 0.6 && Math.abs(s.y - P.y) < 0.6)) { v *= 0.55; P.goo = 0.2; }
    P.goo = Math.max(0, (P.goo || 0) - dt);
    let left = v * dt;
    while (left > 1e-6) {
      const step = Math.min(left, 0.2);
      left -= step;
      const w = DIRS[P.want], cx = Math.round(P.x), cy = Math.round(P.y);
      if (P.dx === 0 && P.dy === 0 || (w[0] === -P.dx && w[1] === -P.dy)) {
        if (walk(m, cx + w[0], cy + w[1]) || (P.dx !== 0 || P.dy !== 0)) { P.dx = w[0]; P.dy = w[1]; P.face = P.want; }
      } else if (w[0] !== P.dx || w[1] !== P.dy) {
        // Cutting the corner: a turn counts a little before and a little after
        // the centre, and the hero slides diagonally onto the new line.
        const off = P.dx ? Math.abs(P.x - cx) : Math.abs(P.y - cy);
        if (off <= 0.46 && walk(m, cx + w[0], cy + w[1])) { P.dx = w[0]; P.dy = w[1]; P.face = P.want; }
      }
      const ahead = walk(m, cx + P.dx, cy + P.dy);
      const ox = P.x, oy = P.y;
      if (P.dx) {
        P.x += P.dx * step; P.y += clamp(cy - P.y, -step, step);
        if (!ahead && (P.x - cx) * P.dx > 0) P.x = cx;
      } else if (P.dy) {
        P.y += P.dy * step; P.x += clamp(cx - P.x, -step, step);
        if (!ahead && (P.y - cy) * P.dy > 0) P.y = cy;
      }
      P.still = Math.abs(P.x - ox) + Math.abs(P.y - oy) < 1e-5;
      if (P.x < -1) P.x += COLS + 1; else if (P.x > COLS) P.x -= COLS + 1;
      const ex = Math.round(P.x), ey = Math.round(P.y);
      if (ex >= 0 && ex < COLS && Math.abs(P.x - ex) < 0.44 && Math.abs(P.y - ey) < 0.44) {
        eat(g, S, ex, ey);
        const c = cell(m, ex, ey);
        if ((c === '1' || c === '2') && P.gate <= 0 && Math.abs(P.y - ey) < 0.3) return portal(g, S, ex, ey);
      }
      if (P.stop > 0 || P.still) break;
    }
  }
  function portal(g, S, x, y) {
    const P = S.p, q = S.m.gates.find((o) => o.x === x && o.y === y), to = q.to;
    g.fx.ring(px(x), py(y), { color: q.color, r: 44 });
    P.x = to.x; P.y = to.y; P.gate = 0.5;
    const d = DIRS.findIndex((v) => roam(S.m, to.x + v[0], to.y + v[1]));
    P.dx = DIRS[d][0]; P.dy = DIRS[d][1]; P.face = P.want = d;
    g.audio.play('warp', { x: px(to.x) }); g.fx.ring(px(to.x), py(to.y), { color: q.color, r: 60 });
  }

  // ---- ghosts --------------------------------------------------------------------------------------
  const scatter = (S) => S.modeAt % 2 === 0;
  function targetOf(g, S, e) {
    const P = S.p, d = DIRS[P.face], x = Math.round(P.x), y = Math.round(P.y), up = d[1] < 0 ? 1 : 0;
    const elroy = e.kind === 'chaser' && !S.elroyOff && S.left <= S.sp.elroy;
    if (scatter(S) && !elroy && !S.boss) return CORNER[e.kind];
    // Facing up, the 1980 arithmetic spilled over and aimed left as well. Players learned to use it.
    if (e.kind === 'ambusher') return [x + d[0] * 4 - up * 4, y + d[1] * 4];
    if (e.kind === 'flanker') {
      const c = S.ghosts.find((o) => o.kind === 'chaser') || e;
      return [2 * (x + d[0] * 2 - up * 2) - c.x, 2 * (y + d[1] * 2) - c.y];
    }
    if (e.kind === 'shy' || e.kind === 'slimer') return Math.hypot(e.x - x, e.y - y) > (e.kind === 'shy' ? 8 : 5) ? [x, y] : CORNER[e.kind];
    if (e.kind === 'charger') return [x + d[0] * 6, y - d[1] * 6];
    return [x, y];
  }
  function decide(g, S, e) {
    const m = S.m, x = Math.round(e.x), y = Math.round(e.y), r = g.rng('fright' + g.level);
    const ways = DIRS.filter((v) => !(v[0] === -e.dx && v[1] === -e.dy && (e.dx || e.dy)) && roam(m, x + v[0], y + v[1]));
    if (!ways.length) { e.dx = -e.dx; e.dy = -e.dy; if (!roam(m, x + e.dx, y + e.dy)) e.dx = e.dy = 0; return; }
    if (e.act === 'charge') { if (ways.some((v) => v[0] === e.dx && v[1] === e.dy)) return; e.act = 'dazed'; e.actT = 1; e.dx = e.dy = 0; return; }
    let pickd;
    if (ways.length === 1) pickd = ways[0];
    else if (e.scared) pickd = ways[Math.floor(r() * ways.length)];
    else {
      const t = targetOf(g, S, e); let low = Infinity;
      // On four corners of the old board ghosts are not allowed to turn up.
      const noUp = g.rules === 'classic' && (y === 11 || y === 23) && (x === 12 || x === 15);
      for (const v of ways) {
        if (noUp && v[1] < 0) continue;
        const d = (x + v[0] - t[0]) * (x + v[0] - t[0]) + (y + v[1] - t[1]) * (y + v[1] - t[1]);
        if (d < low) { low = d; pickd = v; }
      }
    }
    e.dx = pickd[0]; e.dy = pickd[1];
  }
  /** Walk from centre to centre; `at` runs on every centre crossed. */
  function stroll(e, dist, at) {
    let n = 0;
    while (dist > 1e-6 && n++ < 6 && (e.dx || e.dy)) {
      const p = e.dx ? e.x : e.y, s = e.dx || e.dy, next = s > 0 ? Math.floor(p + 1e-6) + 1 : Math.ceil(p - 1e-6) - 1, d = Math.abs(next - p);
      if (dist < d) { if (e.dx) e.x += s * dist; else e.y += s * dist; return; }
      if (e.dx) e.x = next; else e.y = next;
      dist -= d;
      if (e.x < 0) e.x = COLS; else if (e.x > COLS) e.x = 0;
      at(e);
    }
  }
  function ghostSpeed(S, e) {
    const sp = S.sp;
    if (inTunnel(S.m, e.x, e.y)) return FULL * sp.tunnel;
    if (e.scared) return FULL * sp.ghostF;
    if (e.act === 'charge') return 15;
    if (e.kind === 'chaser' && !S.elroyOff && S.left <= sp.elroy) return FULL * (S.left <= sp.elroy / 2 ? sp.elroy2 : sp.elroy1);
    return FULL * sp.ghost * (e.kind === 'charger' || e.kind === 'slimer' ? 0.85 : e.kind === 'mini' ? 0.8 : 1);
  }
  /** Is there a clear corridor between the charger and the hero? */
  function sees(S, e) {
    const x = Math.round(e.x), y = Math.round(e.y), hx = Math.round(S.p.x), hy = Math.round(S.p.y);
    if ((x !== hx && y !== hy) || (x === hx && y === hy)) return null;
    const d = [Math.sign(hx - x), Math.sign(hy - y)], n = Math.abs(hx - x) + Math.abs(hy - y);
    if (n > 11 || n < 3) return null;
    for (let i = 1; i <= n; i++) if (!roam(S.m, x + d[0] * i, y + d[1] * i)) return null;
    return d;
  }
  function moveGhost(g, S, e, dt) {
    e.t += dt; e.nick = Math.max(0, e.nick - dt);
    if (e.mode === 'eyes') {
      const m = S.m;
      if (!m.house) { e.mode = 'gone'; return; }
      if (e.kind === 'drifter') { // walls never stopped it on the way out either
        const ax = 13.5 - e.x, ay = 11 - e.y, l = Math.hypot(ax, ay), v = 13 * dt;
        if (l <= v) { e.x = 13.5; e.y = 11; e.mode = 'enter'; e.dx = 0; e.dy = 1; } else { e.x += ax / l * v; e.y += ay / l * v; }
        return;
      }
      // Eyes know the way: downhill on the map of steps to the door.
      if (Math.abs(e.y - 11) < 0.01 && Math.abs(e.x - 13.5) <= 0.51) { e.x = 13.5; e.mode = 'enter'; e.dx = 0; e.dy = 1; return; }
      const go = () => {
        const x = clamp(Math.round(e.x), 0, 27), y = Math.round(e.y);
        if (y === 11 && (x === 13 || x === 14)) { e.dx = e.dy = 0; return; }
        let low = 1e9, best = null;
        for (const v of DIRS) { if (!roam(m, x + v[0], y + v[1])) continue; const d = m.home[(y + v[1]) * COLS + wrapX(x + v[0])]; if (d >= 0 && d < low) { low = d; best = v; } }
        e.dx = best ? best[0] : 0; e.dy = best ? best[1] : 0;
      };
      if (!e.homing) { e.homing = true; const f = (e.dx ? e.x : e.y) % 1; if (f === 0 || !(e.dx || e.dy)) { e.x = Math.round(e.x); e.y = Math.round(e.y); go(); } }
      stroll(e, 16 * dt, go);
      if (!e.dx && !e.dy) { e.x = 13.5; e.y = 11; }
      return;
    }
    if (e.mode === 'enter') { e.y += 9 * dt; if (e.y >= 14) { e.y = 14; e.mode = 'exit'; e.homing = false; e.scared = false; } return; }
    if (e.mode === 'house') { e.y = 14 + Math.sin(e.t * 5) * 0.35; return; }
    if (e.mode === 'exit') {
      const v = FULL * 0.45 * dt;
      if (Math.abs(e.x - 13.5) > 0.01) { e.x += clamp(13.5 - e.x, -v, v); e.y += clamp(14 - e.y, -v, v); e.dx = Math.sign(13.5 - e.x); e.dy = 0; return; }
      e.x = 13.5; e.y -= v; e.dx = 0; e.dy = -1;
      if (e.y <= 11) { e.y = 11; e.mode = 'roam'; e.dx = -1; e.dy = 0; if (e.kind === 'shy') S.elroyOff = false; }
      return;
    }
    if (e.mode === 'born') { if ((e.actT -= dt) <= 0) { e.mode = 'roam'; decide(g, S, e); } return; }
    if (e.daze > 0) { e.daze -= dt; return; }
    if (e.kind === 'drifter') { // the one that never understood walls
      const P = S.p, s = e.scared ? -1 : 1, t = scatter(S) && !e.scared ? CORNER.drifter : [P.x, P.y], dx = t[0] - e.x, dy = t[1] - e.y, l = Math.hypot(dx, dy) || 1, v = (e.scared ? 2.6 : 3.1 + g.level * 0.1) * dt;
      e.x = clamp(e.x + s * dx / l * v, 0, 27); e.y = clamp(e.y + s * dy / l * v, 0, 30);
      if (Math.abs(dx) > Math.abs(dy)) { e.dx = Math.sign(dx) * s; e.dy = 0; } else { e.dy = Math.sign(dy) * s; e.dx = 0; }
      return;
    }
    if (e.kind === 'charger' && !e.scared) {
      e.actT -= dt;
      if (e.act === 'aim') { if (e.actT <= 0) { e.act = 'charge'; e.dx = e.aim[0]; e.dy = e.aim[1]; g.audio.play('charge', { x: px(e.x) }); } return; }
      if (e.act === 'dazed') { if (e.actT <= 0) { e.act = ''; e.actT = 3; decide(g, S, e); } return; }
      if (!e.act && e.actT <= 0) {
        const d = sees(S, e);
        if (d) { e.x = Math.round(e.x); e.y = Math.round(e.y); e.act = 'aim'; e.actT = 0.6; e.aim = d; g.audio.play('aim', { x: px(e.x) }); return; }
      }
    }
    if (!e.dx && !e.dy) decide(g, S, e);
    stroll(e, ghostSpeed(S, e) * dt, (o) => {
      if (o.kind === 'slimer' && !o.scared && o.x >= 0 && o.x < COLS) S.slime.push({ x: o.x, y: o.y, t: 4.5 });
      decide(g, S, o);
    });
  }

  function door(g, S, dt) {
    const waiting = S.ghosts.filter((e) => e.mode === 'house');
    S.gap -= dt;
    if (!waiting.length) return;
    S.idle += dt;
    const lim = S.afterDeath ? [7, 17, 32, 45] : g.level === 1 ? [0, 30, 60, 80] : g.level === 2 ? [0, 0, 50, 70] : [0, 0, 0, 0];
    const n = S.ghosts.length - 1 - waiting.length;
    if ((S.houseDots >= lim[n] && S.gap <= 0) || S.idle >= (g.level < 5 ? 4 : 3)) {
      waiting[0].mode = 'exit'; S.idle = 0; S.gap = 0.9;
      if (!S.afterDeath) S.houseDots = 0;
    }
  }

  // ---- the big one ---------------------------------------------------------------------------------
  const BIG_R = 2.5;
  const phaseOf = (b) => (b.hp > b.max * 2 / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3);
  /** Every tile in a straight line of sight from (x, y): what an arm can reach. */
  function lines(m, x, y) {
    const out = [[x, y]];
    DIRS.forEach((d) => { for (let i = 1; i < 14 && roam(m, x + d[0] * i, y + d[1] * i) && x + d[0] * i >= 0 && x + d[0] * i < COLS; i++) out.push([x + d[0] * i, y + d[1] * i]); });
    return out;
  }
  function moveBoss(g, S, dt) {
    const b = S.boss, P = S.p, r = g.rng('boss' + g.level), ph = phaseOf(b);
    b.hot = Math.max(0, b.hot - dt);
    if (b.dying > 0) {
      const was = Math.floor(b.dying * 7);
      b.dying -= dt; b.y += 0.5 * dt;
      if (Math.floor(b.dying * 7) !== was) { const x = px(b.x) + (Math.random() - 0.5) * 110, y = py(b.y) + (Math.random() - 0.5) * 110; g.fx.explode(x, y, { color: Math.random() < 0.5 ? VIOLET : PINK, scale: 1.3 }); g.audio.play('explode', { x: x, rate: 0.7 + Math.random() * 0.5 }); }
      if (b.dying <= 0) {
        g.fx.explode(px(b.x), py(b.y), { color: VIOLET, scale: 4 }); g.fx.flash('#fff', 0.35); g.fx.shake(16, 0.8); g.audio.play('bigExplode');
        award(g, 10000 * g.level / 5); pop(g, b.x, b.y, 10000 * g.level / 5, YEL, 20); g.medal('boss');
        S.boss = null; clear(g, S);
      }
      return;
    }
    b.regrow = b.regrow.filter((q) => { if ((q.t -= dt) > 0) return true; if (!S.food[q.k]) { S.food[q.k] = 'o'; S.left++; const x = q.k % COLS; g.fx.ring(px(x), py((q.k - x) / COLS), { color: YEL, r: 50 }); g.audio.play('coin', { x: px(x), vol: 0.5 }); } return false; });
    if (S.freeze > 0 && b.act !== 'flee') return; // too big to bite cold, but it does hold still
    if (S.left <= 6) { // swept clean: the crumbs come back
      S.m.rows.forEach((row, y) => { for (let x = 0; x < COLS; x++) if (row[x] === '.' && !S.food[y * COLS + x]) { S.food[y * COLS + x] = '.'; S.left++; } });
      g.fx.text(400, 300, 'SECOND HELPING', { color: YEL, size: 12 }); award(g, 1000);
    }
    b.zones = b.zones.filter((z) => (z.t += dt) < z.warn + z.hold);
    b.zones.forEach((z) => { if (z.t >= z.warn && !z.loud) { z.loud = true; g.audio.play('reach', { x: px(z.cells[0][0]) }); g.fx.shake(4, 0.25); } });
    b.t -= dt;
    const dx = P.x - b.x, dy = P.y - b.y, l = Math.hypot(dx, dy) || 1, wantSize = b.act === 'flee' ? 0.62 : b.act === 'aim' ? 1.12 : 1;
    b.size += (wantSize - b.size) * Math.min(1, dt * 5);
    const glide = (tx, ty, v) => { const ax = tx - b.x, ay = ty - b.y, d = Math.hypot(ax, ay) || 1, s = Math.min(d, v * dt); b.x = clamp(b.x + ax / d * s, 3, 24); b.y = clamp(b.y + ay / d * s, 3, 27.5); return d - s; };
    if (b.act === 'flee') {
      glide(b.x - dx / l * 5 + (b.x < 13.5 ? 1 : -1), b.y - dy / l * 5, 3.6);
      if (S.fright <= 0) { b.act = 'drift'; b.t = 1.6; }
    } else if (b.act === 'reel') {
      if (glide(b.tx, b.ty, 17) < 0.2 && b.t <= 0) { b.act = 'drift'; b.t = 2; }
    } else if (b.act === 'drift') {
      glide(P.x, P.y, (2.3 + ph * 0.55) * b.quick);
      if (b.t <= 0) {
        const moves = ph === 1 ? ['slam', 'slam', 'reach'] : ph === 2 ? ['reach', 'slam', 'reach'] : ['brood', 'reach', 'slam', 'reach'], a = moves[b.turn++ % moves.length];
        if (a === 'slam') { b.act = 'aim'; b.t = 0.95; b.tx = clamp(P.x, 3, 24); b.ty = clamp(P.y, 3, 27.5); g.audio.play('alarm', { x: px(b.x) }); }
        else if (a === 'reach') {
          b.act = 'reach'; b.t = 2.3;
          const x = clamp(Math.round(P.x), 0, 27), y = Math.round(P.y);
          b.zones.push({ t: 0, warn: 1.15, hold: 1, cells: lines(S.m, x, y) });
          if (ph === 3) { const c = S.m.open[Math.floor(r() * S.m.open.length)]; b.zones.push({ t: -0.35, warn: 1.15, hold: 1, cells: lines(S.m, c[0], c[1]) }); }
          g.audio.play('omen', { x: px(P.x) });
        } else {
          b.act = 'reach'; b.t = 1.4;
          for (let i = S.ghosts.length; i < 2; i++) {
            let best = null, low = 1e9; const gx = b.x + (i ? 3 : -3);
            S.m.open.forEach((c) => { const d = Math.hypot(c[0] - gx, c[1] - b.y) + r() * 0.1; if (d < low && c[0] > 0 && c[0] < 27) { low = d; best = c; } });
            const e = ghost('mini', best[0], best[1], 'born'); e.actT = 1; S.ghosts.push(e);
            g.fx.ring(px(best[0]), py(best[1]), { color: PINK, r: 60, life: 0.8 });
          }
          g.audio.play('omen', { x: px(b.x), rate: 1.5 });
        }
      }
    } else if (b.act === 'aim') { if (b.t <= 0) { b.act = 'slam'; b.t = 1.6; g.audio.play('charge', { x: px(b.x), rate: 0.6 }); } }
    else if (b.act === 'slam') {
      if (glide(b.tx, b.ty, 26) < 0.05) { b.act = 'rest'; b.t = 1.1; g.fx.shake(9, 0.35); g.fx.ring(px(b.x), py(b.y), { color: PINK, r: 110, width: 6 }); g.audio.play('explode', { x: px(b.x), rate: 0.6 }); }
    } else if (b.t <= 0) { b.act = 'drift'; b.t = 3.2 - ph * 0.6; }
    // touching it
    if (Math.hypot(P.x - b.x, (P.y - b.y)) < BIG_R * b.size + 0.35 && b.act !== 'reel') {
      if (b.act === 'flee') {
        b.hp--; b.hot = 0.25; S.streak++; S.chainT = 8; S.bites++;
        const n = 2000; award(g, n); pop(g, b.x, b.y, n, CYAN, 16);
        g.fx.hitstop(0.12); g.fx.shake(10, 0.4); g.fx.explode(px(P.x), py(P.y), { color: '#6f86ff', scale: 1.6 }); g.audio.play('bite', { rate: 0.6 }); g.audio.play('explode', { rate: 0.8 });
        S.fright = 0; S.ghosts.forEach((e) => { e.scared = false; });
        b.tx = P.x < 13.5 ? 23 : 4; b.ty = P.y < 15 ? 26 : 4; b.act = 'reel'; b.t = 0.9;
        if (b.hp <= 0) { b.dying = 2.3; b.act = 'dead'; b.zones = []; S.ghosts = []; g.music.stop(); g.fx.hitstop(0.15); }
        else if (phaseOf(b) !== ph) { g.fx.text(px(b.x), py(b.y) - 60, phaseOf(b) === 2 ? 'NOW IT IS ANNOYED' : 'NOW IT IS PERSONAL', { color: PINK, size: 11, life: 1.6 }); b.turn = 0; }
      } else if (P.dash <= 0) caught(g, S);
    }
    if (S.phase === 'play' && P.dash <= 0 && b.zones.some((z) => z.t >= z.warn && z.cells.some((c) => Math.abs(c[0] - P.x) < 0.7 && Math.abs(c[1] - P.y) < 0.7))) caught(g, S);
  }

  // ---- rules of play -----------------------------------------------------------------------------------
  function caught(g, S) {
    if (S.phase !== 'play') return;
    S.phase = 'dying'; S.t = 2.1; S.fright = 0; S.streak = 0; S.dbl = 0;
    g.music.stop(); g.audio.play('hit', { x: px(S.p.x) }); g.fx.shake(8, 0.35); g.fx.hitstop(0.1);
  }
  function clear(g, S) {
    S.phase = 'clear'; S.t = 2; S.fright = 0; S.slime = []; S.fruit = S.gift = null;
    g.audio.play('levelup'); g.fx.flash('#ffffff', 0.3);
  }
  function touch(g, S) {
    const P = S.p;
    for (const e of S.ghosts) {
      if (e.mode !== 'roam' || Math.abs(e.x - P.x) > 0.62 || Math.abs(e.y - P.y) > 0.62) continue;
      if (e.scared || S.freeze > 0) { bite(g, S, e); if (S.hold > 0.2) return; } else if (P.dash > 0) {
        if (e.nick <= 0) { e.nick = 1; e.daze = 0.9; e.act = ''; e.actT = 2; award(g, 200); pop(g, e.x, e.y, 200, YEL); g.medal('dash'); g.audio.play('coin', { x: px(e.x) }); P.cool = Math.min(P.cool, 1.1); }
      } else if (e.nick <= 0) { caught(g, S); return; }
    }
    S.ghosts = S.ghosts.filter((e) => e.mode !== 'gone');
  }
  function fruits(g, S, dt) {
    const P = S.p, near = (x, y) => Math.abs(P.x - x) < 0.9 && Math.abs(P.y - y) < 0.7;
    if (!S.boss && S.m.house && S.fruitN < 2 && S.eaten >= [70, 170][S.fruitN]) { S.fruitN++; const f = fruitOf(g.level); S.fruit = { kind: f[0], n: f[1], x: 13.5, y: 17, t: 9.5 }; g.audio.play('fruit'); }
    if (S.gifts.length && S.eaten >= S.gifts[0].at) { const q = S.gifts.shift(); S.gift = { kind: q.kind, x: q.cell[0], y: q.cell[1], t: 11 }; g.audio.play('fruit', { x: px(q.cell[0]) }); g.fx.ring(px(q.cell[0]), py(q.cell[1]), { color: SPECIAL[q.kind][0], r: 70, life: 0.7 }); }
    const f = S.fruit, q = S.gift;
    if (f) {
      if (near(f.x, f.y)) { award(g, f.n); pop(g, f.x, f.y, f.n, PINK, 12); g.audio.play('coin', { x: px(f.x) }); g.fx.burst(px(f.x), py(f.y), { color: [PINK, YEL], count: 14 }); S.fruit = null; ate(g, S, f.kind); } else if ((f.t -= dt) <= 0) S.fruit = null;
    }
    if (q) {
      if (near(q.x, q.y)) {
        const s = SPECIAL[q.kind]; S.gift = null; ate(g, S, q.kind); award(g, 500);
        if (q.kind === 'freeze') { S.freeze = 4; g.fx.flash(CYAN, 0.25); } else if (q.kind === 'magnet') S.magnet = 9; else S.dbl = 10;
        g.audio.play('powerup', { x: px(q.x) }); g.fx.text(px(q.x), py(q.y) - 10, s[1], { color: s[0], size: 12, life: 1.2 }); g.fx.ring(px(q.x), py(q.y), { color: s[0], r: 90 });
      } else if ((q.t -= dt) <= 0) S.gift = null;
    }
  }
  function ate(g, S, kind) { S.basket.push(kind); if (S.basket.length >= 5) g.medal('fruit'); }

  function play(g, S, dt) {
    if (S.hold > 0) { // the bite pause: only eyes keep moving
      S.hold -= dt; S.ghosts.forEach((e) => { if (e.mode === 'eyes' && e !== S.holdAt) moveGhost(g, S, e, dt); });
      return;
    }
    if (S.fright > 0) {
      S.fright -= dt;
      if (S.fright <= 0) { S.ghosts.forEach((e) => { e.scared = false; }); if (g.rules === 'classic') S.streak = 0; if (!S.boss) g.music.play('stage'); }
    } else if (!S.boss) {
      S.modeT -= dt;
      if (S.modeT <= 0) {
        S.modeT = S.plan[++S.modeAt];
        S.ghosts.forEach((e) => { if (e.mode === 'roam' && !e.act) { e.dx = -e.dx; e.dy = -e.dy; } });
      }
    }
    if (g.rules === 'remix' && S.streak) { S.chainT -= dt; if (S.chainT <= 0) S.streak = 0; }
    S.dbl = Math.max(0, S.dbl - dt); S.magnet = Math.max(0, S.magnet - dt);
    moveHero(g, S, dt);
    if (S.magnet > 0) {
      const cx = Math.round(S.p.x), cy = Math.round(S.p.y);
      for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) if (x >= 0 && x < COLS && S.food[y * COLS + x] === '.' && Math.hypot(x - S.p.x, y - S.p.y) < 3.2) eat(g, S, x, y, true);
    }
    S.fly = S.fly.filter((f) => (f.t += dt * 5) < 1);
    S.slime = S.slime.filter((s) => (s.t -= dt) > 0);
    if (S.freeze > 0) S.freeze -= dt;
    else { if (S.m.house) door(g, S, dt); S.ghosts.forEach((e) => moveGhost(g, S, e, dt)); }
    touch(g, S);
    if (S.phase === 'play') fruits(g, S, dt);
    if (S.phase === 'play' && S.boss) moveBoss(g, S, dt);
    else if (S.phase === 'play' && S.left <= 0) clear(g, S);
    let near = 9;
    S.ghosts.forEach((e) => { if (e.mode === 'roam' && !e.scared) near = Math.min(near, Math.hypot(e.x - S.p.x, e.y - S.p.y)); });
    g.music.danger(S.boss ? 0.25 * phaseOf(S.boss) : (1 - S.left / S.m.dots) * 0.6 + (near < 5 ? 0.3 : 0) + (g.lives <= 1 ? 0.1 : 0));
  }

  function nextLevel(g, S) {
    if (g.rules === 'classic' && (g.level === 2 || g.level === 5 || g.level === 9)) { S.phase = 'show'; S.t = 0; S.act = g.level === 2 ? 0 : g.level === 5 ? 1 : 2; g.music.play('show'); return; }
    g.setLevel(g.level + 1); startLevel(g);
  }

  // ---- autopilot -------------------------------------------------------------------------------------------
  /** Flood out from the hero through tiles he can reach before any ghost can,
   *  then walk to whatever is worth the most per second. */
  function plan(g, S) {
    const m = S.m, P = S.p, b = S.boss, v = FULL * S.sp.pac, sx = clamp(Math.round(P.x), 0, 27), sy = Math.round(P.y), N = COLS * ROWS;
    const threat = new Float32Array(N).fill(99);
    S.ghosts.forEach((e) => {
      if (e.mode === 'eyes' || e.mode === 'house' || e.mode === 'enter') return;
      if (e.scared && S.fright > 0.8 || S.freeze > 0.5) return;
      const x = clamp(Math.round(e.x), 0, 27), y = Math.round(e.y), sp = e.act === 'aim' || e.act === 'charge' ? 15 : ghostSpeed(S, e);
      if (e.kind === 'drifter') { for (let k = 0; k < N; k++) threat[k] = Math.min(threat[k], Math.max(0, Math.hypot(k % COLS - e.x, Math.floor(k / COLS) - e.y) - 0.8) / 3.4); return; }
      const d = distances(m, x, e.mode === 'exit' ? 11 : y, 30);
      for (let k = 0; k < N; k++) if (d[k] >= 0) {
        // Ghosts cannot turn round, so the tiles behind one are safer than they look.
        const kx = k % COLS, ky = (k - kx) / COLS, behind = (kx - e.x) * e.dx + (ky - e.y) * e.dy < 0 && d[k] < 8 && (e.dx ? ky === y : kx === x);
        threat[k] = Math.min(threat[k], Math.max(0, d[k] - 0.8) / sp + (behind ? 0.7 : 0) + (e.daze > 0 ? e.daze : 0));
      }
    });
    if (b && b.act !== 'flee' && b.dying <= 0) {
      for (let k = 0; k < N; k++) {
        const x = k % COLS, y = (k - x) / COLS;
        if (b.act !== 'reel') threat[k] = Math.min(threat[k], Math.max(0, Math.hypot(x - b.x, y - b.y) - BIG_R - 1.2) / (b.act === 'rest' ? 2.5 : 4.6));
        if ((b.act === 'aim' || b.act === 'slam') && Math.hypot(x - b.tx, y - b.ty) < BIG_R + 1.3) threat[k] = Math.min(threat[k], b.act === 'aim' ? b.t * 0.9 : 0);
      }
      b.zones.forEach((z) => z.cells.forEach((c) => { const k = c[1] * COLS + c[0]; threat[k] = Math.min(threat[k], Math.max(0, z.warn - z.t - 0.1)); }));
    }
    // The longer it goes without a dot, the braver it gets. Hiding wins nothing.
    if (S.eaten !== S.botAte) { S.botAte = S.eaten; S.botSince = S.clock; }
    const nerve = Math.min(4, Math.max(0, S.clock - S.botSince - 4) * 0.07);
    if (nerve) for (let k = 0; k < N; k++) if (threat[k] > 0.25) threat[k] += nerve;
    const start = sy * COLS + sx, seen = new Int16Array(N).fill(-1), from = new Int8Array(N).fill(-1), q = [start];
    seen[start] = 0;
    let best = null, top = -1e9, safe = null, far = -1e9;
    if (S.food[start] && threat[start] > (nerve ? 0.3 : 0.9)) { // half over a dot: finish the bite first
      const ox = sx - P.x, oy = sy - P.y;
      if (Math.abs(ox) + Math.abs(oy) > 0.1 && Math.abs(ox) < 0.6) return { d: Math.abs(ox) > Math.abs(oy) ? (ox < 0 ? 1 : 3) : (oy < 0 ? 0 : 2), dash: false };
    }
    const danger = threat[start], prey = {};
    S.ghosts.forEach((e) => { if ((e.scared || S.freeze > 0) && e.mode === 'roam') prey[clamp(Math.round(e.y), 0, 30) * COLS + clamp(Math.round(e.x), 0, 27)] = 1; });
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % COLS, y = (k - x) / COLS, tm = seen[k] / v, slack = threat[k] - tm;
      let val = 0; const f = S.food[k];
      if (f === '.') val = 10; else if (f === 'o') val = nerve > 1 ? 30 : b ? (b.act === 'flee' ? 0 : 200) : danger < 2.2 || S.left < 12 ? 60 : -6;
      if (prey[k] && (S.freeze > tm || S.fright > tm + 0.3)) val += 260;
      if (b && b.act === 'flee' && Math.hypot(x - b.x, y - b.y) < 1.6) val += 500;
      if (S.fruit && y === 17 && (x === 13 || x === 14)) val += 90;
      if (S.gift && x === S.gift.x && y === S.gift.y) val += 120;
      if (i) {
        const worth = val > 0 ? val / (tm + 0.25) + Math.min(slack, 3) * 3 : -1e9;
        if (worth > top) { top = worth; best = k; }
        const s = Math.min(slack, 6) * 3 - tm * 0.2; if (s > far) { far = s; safe = k; }
      }
      for (let d = 0; d < 4; d++) {
        if (!roam(m, x + DIRS[d][0], y + DIRS[d][1])) continue;
        const n = (y + DIRS[d][1]) * COLS + wrapX(x + DIRS[d][0]);
        if (seen[n] >= 0 || (seen[k] + 1) / v + (i ? 0.16 : 0.06) > threat[n]) continue;
        seen[n] = seen[k] + 1; from[n] = d; q.push(n);
      }
    }
    let to = top > 0 ? best : safe;
    if (to === null) { // boxed in: whichever way is least bad
      let low = -1, d0 = P.face;
      for (let d = 0; d < 4; d++) if (roam(m, sx + DIRS[d][0], sy + DIRS[d][1])) { const t = threat[(sy + DIRS[d][1]) * COLS + wrapX(sx + DIRS[d][0])]; if (t > low) { low = t; d0 = d; } }
      return { d: d0, dash: danger < 0.35 };
    }
    let d = -1;
    while (to !== start) { d = from[to]; const x = to % COLS, y = (to - x) / COLS; to = (y - DIRS[d][1]) * COLS + wrapX(x - DIRS[d][0]); }
    return { d: d, dash: danger < 0.14 };
  }
  function autopilot(g, out) {
    const S = g.state;
    if (S.phase === 'show') { out.a = S.t > 4 && Math.floor(S.t * 10) % 2 === 0; return; }
    if (S.phase !== 'play') return;
    const k = Math.round(S.p.y * 1.99) * 100 + Math.round(S.p.x * 1.99);
    if (k !== S.botAt || S.clock > S.botT) { S.botAt = k; S.botT = S.clock + 0.1; S.bot = plan(g, S); }
    out[NAMES[S.bot.d]] = true;
    out.a = S.bot.dash && g.rules === 'remix' && S.p.cool <= 0 && !S.botA; S.botA = out.a;
  }

  // ---- drawing ------------------------------------------------------------------------------------------------
  const solid = (m, x, y) => (y < 0 || y >= ROWS ? true : x < 0 || x >= COLS ? !m.tunnel[y] : m.rows[y][x] === '#');
  function trace(c, m, d) { // one continuous outline round every block of wall
    c.beginPath();
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      if (m.rows[r][q] !== '#') continue;
      const x = OX + q * T, y = OY + r * T, top = !solid(m, q, r - 1), bot = !solid(m, q, r + 1), lef = !solid(m, q - 1, r), rig = !solid(m, q + 1, r), k = d + 3.5;
      const x0 = lef ? x + k : x, x1 = rig ? x + T - k : x + T, y0 = top ? y + k : y, y1 = bot ? y + T - k : y + T;
      if (top) { c.moveTo(x0, y + d); c.lineTo(x1, y + d); }
      if (bot) { c.moveTo(x0, y + T - d); c.lineTo(x1, y + T - d); }
      if (lef) { c.moveTo(x + d, y0); c.lineTo(x + d, y1); }
      if (rig) { c.moveTo(x + T - d, y0); c.lineTo(x + T - d, y1); }
      if (top && lef) { c.moveTo(x + d, y + k); c.arc(x + k, y + k, 3.5, Math.PI, Math.PI * 1.5); }
      if (top && rig) { c.moveTo(x + T - k, y + d); c.arc(x + T - k, y + k, 3.5, Math.PI * 1.5, TAU); }
      if (bot && lef) { c.moveTo(x + k, y + T - d); c.arc(x + k, y + T - k, 3.5, Math.PI / 2, Math.PI); }
      if (bot && rig) { c.moveTo(x + T - d, y + T - k); c.arc(x + T - k, y + T - k, 3.5, 0, Math.PI / 2); }
      if (!top && !lef && !solid(m, q - 1, r - 1)) { c.moveTo(x + d, y); c.arc(x, y, d, 0, Math.PI / 2); }
      if (!top && !rig && !solid(m, q + 1, r - 1)) { c.moveTo(x + T, y + d); c.arc(x + T, y, d, Math.PI / 2, Math.PI); }
      if (!bot && !lef && !solid(m, q - 1, r + 1)) { c.moveTo(x, y + T - d); c.arc(x, y + T, d, Math.PI * 1.5, TAU); }
      if (!bot && !rig && !solid(m, q + 1, r + 1)) { c.moveTo(x + T - d, y + T); c.arc(x + T, y + T, d, Math.PI, Math.PI * 1.5); }
    }
  }
  /** Wall texture per theme. Kept darker than anything that moves. */
  function texture(c, art, th) {
    const R = Math.random, spot = () => [OX + R() * COLS * T, OY + R() * ROWS * T];
    if (art === 'carpet') for (let i = 0; i < 520; i++) {
      const p = spot(), s = 3 + R() * 4; c.globalAlpha = 0.4; c.strokeStyle = c.fillStyle = [CYAN, YEL, PINK, LIME, ORANGE][i % 5]; c.lineWidth = 1.4; c.beginPath();
      if (i % 3 === 0) { c.arc(p[0], p[1], s * 0.6, 0, TAU); c.stroke(); } else if (i % 3 === 1) { c.moveTo(p[0], p[1]); c.lineTo(p[0] + s, p[1] + s); c.lineTo(p[0] - s, p[1] + s); c.closePath(); c.fill(); } else { c.moveTo(p[0] - s, p[1]); c.quadraticCurveTo(p[0] - s / 2, p[1] - s, p[0], p[1]); c.quadraticCurveTo(p[0] + s / 2, p[1] + s, p[0] + s, p[1]); c.stroke(); }
    } else if (art === 'leaves') for (let i = 0; i < 2600; i++) {
      const p = spot(); c.globalAlpha = 0.5; c.fillStyle = i % 90 === 0 ? '#ff7ab8' : i % 71 === 0 ? '#ffe98a' : ['#0d3a1d', '#155c2c', '#0a2c18', '#1d7a3a'][i % 4];
      c.beginPath(); c.ellipse(p[0], p[1], 3.4, 1.8, R() * 3, 0, TAU); c.fill();
    } else if (art === 'ice') for (let i = 0; i < 420; i++) {
      const p = spot(), l = 6 + R() * 18; c.globalAlpha = 0.1 + R() * 0.25; c.strokeStyle = i % 4 ? '#7fd8ff' : '#fff'; c.lineWidth = 1 + R(); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + l, p[1] - l); c.stroke();
    } else if (art === 'bricks' || art === 'stones') {
      const h = art === 'bricks' ? 6.33 : 9.5, w = art === 'bricks' ? 15 : 22;
      for (let y = 0; y < ROWS * T / h; y++) for (let x = -1; x < COLS * T / w + 1; x++) {
        c.globalAlpha = 0.25 + R() * 0.45; c.fillStyle = art === 'bricks' ? ['#5a1f10', '#7a2a12', '#431408'][Math.floor(R() * 3)] : ['#2c1a52', '#3a2468', '#20123c'][Math.floor(R() * 3)];
        c.fillRect(OX + x * w + (y % 2 ? w / 2 : 0) + 0.8, OY + y * h + 0.8, w - 1.6, h - 1.6);
      }
    } else for (let y = 0; y < ROWS * 4; y++) { c.globalAlpha = 0.16; c.fillStyle = th.line; c.fillRect(OX, OY + y * T / 4, COLS * T, 0.8); }
    c.globalAlpha = 1;
  }
  function board(g, m, white) {
    const th = THEMES[m.id];
    return g.draw.layer('pac-' + m.id + (white ? '-w' : ''), 1600, 1200, (c) => {
      c.scale(2, 2);
      c.fillStyle = '#020207'; c.fillRect(0, 0, W0, 600);
      // side rooms: dim cabinets' glow so the maze does not float in nothing
      [[0, 0], [800, 0], [0, 600], [800, 600]].forEach((p) => { const q = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 330); q.addColorStop(0, th.line); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.2; c.fillStyle = q; c.fillRect(0, 0, W0, 600); });
      c.globalAlpha = 1; c.fillStyle = '#020207'; c.fillRect(OX, OY, COLS * T, ROWS * T);
      c.save(); c.beginPath();
      m.rows.forEach((row, y) => { for (let x = 0; x < COLS; x++) if (row[x] === '#') { // inset so corridors look wide
        const i = (a, b) => (solid(m, a, b) ? 0 : 5), l = i(x - 1, y), r = i(x + 1, y), t = i(x, y - 1), b = i(x, y + 1);
        c.rect(OX + x * T + l, OY + y * T + t, T - l - r, T - t - b);
      } });
      c.clip(); c.fillStyle = th.fill; c.fillRect(OX, OY, COLS * T, ROWS * T); texture(c, th.art, th);
      c.restore();
      const line = white ? '#ffffff' : th.line;
      c.lineCap = 'round'; c.strokeStyle = line; c.lineWidth = 1.6; c.shadowColor = line; c.shadowBlur = 16;
      trace(c, m, 5); c.stroke(); c.shadowBlur = 0; c.stroke();
      c.globalAlpha = 0.45; c.lineWidth = 1; trace(c, m, 8.2); c.stroke(); c.globalAlpha = 1;
      m.rows.forEach((row, y) => { for (let x = 0; x < COLS; x++) if (row[x] === '-') { c.fillStyle = '#ffb0de'; c.fillRect(OX + x * T, OY + y * T + 8, T, 3.5); } });
    });
  }
  const W0 = 800;

  function drawGhost(g, ctx, S, e) {
    const sp = g.sprites, x = px(e.x), f = Math.floor(e.t * 8), face = Math.max(0, DIRS.findIndex((d) => d[0] === e.dx && d[1] === e.dy));
    let y = py(e.y);
    if (S.hold > 0 && S.holdAt === e) return;
    if (e.mode === 'eyes' || e.mode === 'enter') { sp.draw(ctx, 'eyes', x, y, { frame: face }); return; }
    if (e.mode === 'born') { g.draw.halo(ctx, x, y, 30, PINK, 0.8); sp.draw(ctx, 'mini', x, y, { frame: f, alpha: 0.35 + 0.4 * (f % 2), scale: 1 - e.actT * 0.6 }); return; }
    const frozen = S.freeze > 0 && e.mode === 'roam', blink = e.scared && S.fright < 2 && Math.floor(S.fright * 5) % 2 === 1;
    let name = frozen ? 'iced' : e.scared ? (blink ? 'white' : 'blue') : e.kind, dx = 0;
    if (e.act === 'aim') { dx = Math.sin(e.t * 70) * 2; name = Math.floor(e.t * 16) % 2 ? 'white' : e.kind; }
    if (frozen && S.freeze < 1) dx = Math.sin(S.clock * 60) * 1.5;
    if (e.kind === 'drifter') y += Math.sin(e.t * 3) * 3;
    g.draw.halo(ctx, x, y, 25, e.scared ? '#3a50ff' : KIND[e.kind].color, 0.34);
    sp.draw(ctx, name, x + dx, y, { frame: f, alpha: e.kind === 'drifter' && !e.scared ? 0.82 : 1, scale: e.kind === 'mini' ? 0.85 : 1 });
    if (!e.scared && !frozen) sp.draw(ctx, 'eyes', x + dx, y, { frame: e.act === 'aim' ? DIRS.indexOf(e.aim) < 0 ? face : DIRS.indexOf(e.aim) : face, scale: e.kind === 'mini' ? 0.85 : 1 });
    if (e.act === 'aim') {
      ctx.save(); ctx.globalAlpha = 0.3 + 0.3 * (Math.floor(e.t * 16) % 2); ctx.fillStyle = YEL;
      for (let i = 1; i < 14 && roam(S.m, Math.round(e.x) + e.aim[0] * i, Math.round(e.y) + e.aim[1] * i); i++) ctx.fillRect(px(e.x + e.aim[0] * i) - 3, py(e.y + e.aim[1] * i) - 3, 6, 6);
      ctx.restore(); g.draw.text(ctx, '!', x, y - 18, { size: 14, color: YEL, align: 'center' });
    }
    if (e.act === 'dazed' || e.daze > 0) for (let i = 0; i < 3; i++) { const a = e.t * 6 + i * 2.1; ctx.fillStyle = YEL; ctx.fillRect(x + Math.cos(a) * 13 - 1.5, y - 15 + Math.sin(a) * 3, 3, 3); }
  }

  function drawBoss(g, ctx, S) {
    const b = S.boss, x = px(b.x) + (b.dying > 0 ? (Math.random() - 0.5) * 6 : 0), y = py(b.y) + Math.sin(S.clock * 2) * 4, k = b.size, ph = phaseOf(b);
    if (b.act === 'aim' || b.act === 'slam') {
      const w = b.act === 'aim' ? 1 - b.t / 0.95 : 1, R = (BIG_R + 0.5) * T;
      ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.globalAlpha = 0.9; ctx.setLineDash([10, 7]); ctx.lineDashOffset = S.clock * 60;
      ctx.beginPath(); ctx.arc(px(b.tx), py(b.ty), R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.25; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(px(b.tx), py(b.ty), R * w, 0, TAU); ctx.fill(); ctx.restore();
    }
    const col = b.act === 'flee' ? '#3a50ff' : ph === 3 ? '#ff2e7a' : VIOLET;
    g.draw.halo(ctx, x, y, 110 * k, col, 0.55);
    const jig = b.act === 'aim' ? Math.sin(S.clock * 60) * 3 : 0;
    g.sprites.draw(ctx, b.act === 'flee' && !(S.fright < 2 && Math.floor(S.fright * 5) % 2) ? 'bigblue' : ph === 3 ? 'bigmad' : 'big', x + jig, y, { frame: Math.floor(S.clock * 5), scale: k, hot: b.hot > 0, alpha: 0.93 });
    ctx.save(); ctx.translate(x + jig, y); ctx.scale(k, k);
    if (b.act === 'flee') {
      ctx.fillStyle = '#ffd9b0'; ctx.fillRect(-24, -14, 12, 12); ctx.fillRect(12, -14, 12, 12);
      ctx.strokeStyle = '#ffd9b0'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-33 + i * 11, i % 2 ? 14 : 23); ctx.stroke();
    } else {
      const a = Math.atan2(S.p.y - b.y, S.p.x - b.x);
      [-20, 20].forEach((ex) => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -12, 13, 16, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = ph === 3 ? '#c00030' : '#1a2cff'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 6, -12 + Math.sin(a) * 8, 6.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(ex + Math.cos(a) * 6 - 3, -16 + Math.sin(a) * 8, 3, 3);
        if (ph > 1) { ctx.strokeStyle = '#1a0620'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ex + (ex < 0 ? -14 : 14), -34); ctx.lineTo(ex + (ex < 0 ? 12 : -12), -25); ctx.stroke(); }
      });
      const open = b.act === 'aim' || b.act === 'slam' || b.act === 'reach' ? 18 : 7;
      ctx.fillStyle = '#1a0620'; ctx.beginPath(); ctx.ellipse(0, 20, 24, open, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 13 - 5, 21 - open); ctx.lineTo(i * 13 + 5, 21 - open); ctx.lineTo(i * 13, 21 - open + 9); ctx.fill(); }
    }
    ctx.restore();
  }

  function drawZones(g, ctx, S) {
    S.boss.zones.forEach((z) => {
      if (z.t < 0) return;
      const on = z.t >= z.warn, k = on ? 1 : z.t / z.warn;
      ctx.save();
      z.cells.forEach((c, i) => {
        const x = px(c[0]), y = py(c[1]);
        if (on) {
          const w = 8.5 + Math.sin(S.clock * 14 + c[0] * 1.3 + c[1] * 1.7) * 1.5;
          ctx.globalAlpha = 0.95; ctx.fillStyle = '#8a3ff0'; ctx.fillRect(x - T / 2, y - T / 2, T, T);
          ctx.fillStyle = '#d9a8ff'; ctx.beginPath(); ctx.arc(x, y, w * 0.6, 0, TAU); ctx.fill();
          if (i === 0) g.draw.halo(ctx, x, y, 60, VIOLET, 0.8);
        } else { ctx.globalAlpha = 0.18 + 0.5 * k * (Math.floor(S.clock * 12) % 2); ctx.fillStyle = PINK; ctx.fillRect(x - T / 2 + 2, y - T / 2 + 2, T - 4, T - 4); }
      });
      ctx.restore();
    });
  }

  function drawHero(g, ctx, S) {
    const P = S.p, x = px(P.x), y = py(P.y);
    if (S.phase === 'dying') {
      if (S.t > 1.5) { g.sprites.draw(ctx, 'hero', x, y, { frame: P.face * 3 + 1 }); return; }
      const f = Math.floor((1.5 - S.t) / 1.1 * 11);
      if (f < 11) g.sprites.draw(ctx, 'fade', x, y, { frame: f });
      return;
    }
    if (S.hold > 0 && S.holdAt) return;
    if (P.dash > 0) for (let i = 4; i > 0; i--) g.sprites.draw(ctx, 'hero', x - P.dx * i * 11, y - P.dy * i * 11, { frame: P.face * 3 + 1, alpha: 0.16 * (5 - i) });
    g.draw.halo(ctx, x, y, P.dash > 0 ? 46 : 28, P.dash > 0 ? CYAN : YEL, 0.45);
    const m = S.phase !== 'play' ? 0 : P.still ? 1 : [0, 1, 2, 1][Math.floor(S.clock * 16) % 4];
    g.sprites.draw(ctx, 'hero', x, y, { frame: P.face * 3 + m });
    if (P.goo > 0) { ctx.fillStyle = LIME; ctx.fillRect(x - 9, y + 9, 5, 5); ctx.fillRect(x + 3, y + 10, 6, 4); }
    if (S.magnet > 0) { ctx.strokeStyle = RED; ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 3.2 * T * (1 - (S.clock * 1.5 % 1)), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }

  function side(g, ctx, S) {
    const txt = (s, x, y, c, size) => g.draw.text(ctx, s, x, y, { size: size || 8, color: c || WHITE, align: 'center' }), remix = g.rules === 'remix';
    for (let i = 0; i < Math.min(5, g.lives - 1); i++) g.sprites.draw(ctx, 'hero', 67, 566 - i * 32, { frame: 4, scale: 0.9 });
    // this board's fruit at the bottom, the last few above it, like the old marquee strip
    if (!remix) for (let n = g.level, i = 0; n > 0 && i < 7; n--, i++) g.sprites.draw(ctx, fruitOf(n)[0], 733, 566 - i * 32, {});
    else {
      S.basket.slice(-6).forEach((k, i) => g.sprites.draw(ctx, k, 733, 566 - i * 32, {}));
      const P = S.p, full = P.cool <= 0;
      txt('DASH', 67, 30, full ? CYAN : '#5a7088');
      ctx.fillStyle = 'rgba(234,246,255,.18)'; ctx.fillRect(27, 38, 80, 7); ctx.fillStyle = full ? CYAN : '#4a7f9a'; ctx.fillRect(27, 38, 80 * (1 - P.cool / 1.9), 7);
      let y = 84;
      [['freeze', S.freeze, 4], ['magnet', S.magnet, 9], ['double', S.dbl, 10]].forEach((q) => {
        if (q[1] <= 0) return;
        g.sprites.draw(ctx, q[0], 36, y, {}); ctx.fillStyle = SPECIAL[q[0]][0]; ctx.fillRect(56, y - 3, 52 * q[1] / q[2], 6); y += 34;
      });
      if (S.streak > 0) {
        txt('CHAIN', 733, 30, CYAN); txt('x' + S.streak, 733, 58, S.streak >= 5 ? PINK : CYAN, 20);
        ctx.fillStyle = CYAN; ctx.fillRect(698, 68, 70 * clamp(S.chainT / 11, 0, 1), 4);
        txt('NEXT ' + 200 * Math.pow(2, Math.min(S.streak + 1, 5) - 1), 733, 88, WHITE);
      }
    }
    if (S.fright > 0) { txt('FRIGHT', 733, 120, '#8a9dff'); ctx.fillStyle = '#6f86ff'; ctx.fillRect(698, 128, 70 * clamp(S.fright / S.frightMax, 0, 1), 5); }
    if (S.boss) {
      const b = S.boss; txt('THE BIG', 733, 160, VIOLET); txt('ONE', 733, 176, VIOLET);
      for (let i = 0; i < b.max; i++) { ctx.fillStyle = i < b.hp ? (phaseOf(b) === 3 ? RED : PINK) : 'rgba(234,246,255,.15)'; ctx.fillRect(701, 188 + i * 15, 64, 10); }
    }
  }

  /** Coffee breaks, wordless: chased one way, and then not. */
  function show(g, ctx, S) {
    const t = S.t, sp = g.sprites, f = Math.floor(t * 12);
    ctx.fillStyle = '#020207'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#1c2a80'; ctx.fillRect(0, 336, 800, 3);
    if (S.act === 1) { // the cloth gets caught on a nail
      const snag = clamp((t - 2) * 60, 0, 34), gx = t < 2 ? 860 - t * 220 : 420 - Math.min(20, snag * 0.6);
      sp.draw(ctx, 'hero', 780 - t * 230, 316, { frame: 3 + [0, 1, 2, 1][f % 4], scale: 1.3 });
      ctx.fillStyle = WHITE; ctx.fillRect(436, 322, 4, 14);
      if (t > 1.95) { ctx.fillStyle = KIND.chaser.color; ctx.beginPath(); ctx.moveTo(gx + 14, 334); ctx.lineTo(438, 326); ctx.lineTo(438, 334); ctx.fill(); }
      sp.draw(ctx, 'chaser', gx, 316, { frame: t < 2 ? f : 0, scale: 1.3 }); sp.draw(ctx, 'eyes', gx, 316, { frame: t < 3 ? 1 : 3, scale: 1.3 });
      if (t > 3.2) g.draw.text(ctx, '...', gx, 280, { size: 14, color: WHITE, align: 'center' });
    } else {
      if (t < 2.7) {
        const x = 830 - t * 330;
        sp.draw(ctx, 'hero', x, 316, { frame: 3 + [0, 1, 2, 1][f % 4], scale: 1.3 });
        sp.draw(ctx, 'chaser', x + 70, 316, { frame: f, scale: 1.3 }); sp.draw(ctx, 'eyes', x + 70, 316, { frame: 1, scale: 1.3 });
      } else {
        const x = -60 + (t - 2.7) * 330;
        sp.draw(ctx, 'blue', x + 60, 316, { frame: f, scale: 1.3 });
        g.draw.halo(ctx, x - 80, 280, 110, YEL, 0.4);
        if (S.act) { sp.draw(ctx, 'raider', x - 80, 316, { scale: 3 }); } else sp.draw(ctx, 'hero', x - 80, 282, { frame: 9 + [0, 1, 2, 1][f % 4], scale: 4 });
      }
    }
  }

  // ---- boot -------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'pac-chase',
    hud: ['lives', 'level'], levelName: 'BOARD',
    controlsHelp: [[['left', 'right', 'up', 'down'], 'Move. Press early, it remembers'], ['a', 'Dash through ghosts', 'remix']],
    sounds: {
      waka: [['triangle', 330, 620, 0, 0.055, 0.17]],
      wakb: [['triangle', 620, 330, 0, 0.055, 0.17]],
      bite: [['pulse', 180, 1150, 0, 0.22, 0.15], ['square', 90, 420, 0.04, 0.18, 0.08]],
      dash: [['noise', 3200, 'bandpass', 0, 0.2, 0.22], ['sawtooth', 240, 980, 0, 0.18, 0.07]],
      fruit: [['sine', 880, 1180, 0, 0.1, 0.13], ['sine', 1180, 1560, 0.1, 0.14, 0.13]],
      aim: [['square', 700, 700, 0, 0.08, 0.1], ['square', 700, 700, 0.16, 0.08, 0.1], ['square', 940, 940, 0.32, 0.16, 0.1]],
      charge: [['sawtooth', 110, 540, 0, 0.4, 0.16], ['noise', 900, 'lowpass', 0, 0.35, 0.14]],
      omen: [['sine', 130, 390, 0, 1, 0.2], ['triangle', 134, 402, 0, 1, 0.12]],
      reach: [['sawtooth', 300, 70, 0, 0.6, 0.16], ['noise', 700, 'lowpass', 0, 0.5, 0.26]],
      fold: [['pulse', 780, 90, 0, 1.05, 0.15], ['triangle', 390, 45, 0, 1.05, 0.16], ['pulse', 160, 60, 1.1, 0.12, 0.14], ['pulse', 160, 60, 1.25, 0.12, 0.14]]
    },
    music: {
      stage: { bpm: 112, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'Bb2 . . F3 . . D3 . Bb2 . . F3 . F2 G2 A2 Eb3 . . Bb3 . . G3 . F2 . . C3 . F3 E3 Eb3' },
        { drums: 'k..h..h.s..h..hk k..h..h.s..hs.h.', vol: 0.6 },
        { wave: 'pulse', vol: 0.03, echo: true, notes: 'D4 . F4 . . Bb4 . . A4 . G4 F4 . . . . G4 . Bb4 . . Eb5 . . D5 . C5 A4 . . . . D5 . . Bb4 . . F4 . G4 . Ab4 A4 . . Bb4 . C5 . . Bb4 . . G4 . F4 - - . A4 . C5 .' },
        { wave: 'pulse', vol: 0.02, min: 0.35, notes: 'F5 . D5 . Bb4 . D5 . F5 . D5 . Bb4 . D5 . G5 . Eb5 . Bb4 . Eb5 . F5 . C5 . A4 . C5 .' },
        { drums: '..h...h...h.h.hh', vol: 0.7, min: 0.6 }] },
      power: { bpm: 168, layers: [
        { wave: 'square', vol: 0.05, notes: 'G2 . D3 . G2 . D3 . Ab2 . Eb3 . Ab2 . Eb3 .' },
        { wave: 'pulse', vol: 0.03, notes: 'G4 Bb4 D5 G5 D5 Bb4 G4 . Ab4 C5 Eb5 Ab5 Eb5 C5 Ab4 .' },
        { drums: 'k.h.k.h.k.h.k.hh', vol: 0.6 }] },
      show: { bpm: 150, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'Bb2 . F3 . Bb2 . F3 . Eb3 . Bb3 . F3 . C3 .' },
        { wave: 'pulse', vol: 0.045, notes: 'Bb4 . D5 F5 . D5 Bb4 . G4 . Bb4 Eb5 . D5 C5 . Bb4 . F4 G4 . A4 Bb4 . . . . . . . . .' },
        { drums: 'k..hs..hk..hs.hh', vol: 0.6 }] },
      boss: { bpm: 92, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'C2 - C2 . C2 . Eb2 . C2 - C2 . F#2 - F2 . C2 - C2 . C2 . Eb2 . Ab2 - G2 - F#2 - F2 .' },
        { drums: 'k...s..k..k.s.hh', vol: 0.95 },
        { wave: 'triangle', vol: 0.09, echo: true, notes: 'C4 - - - Eb4 - - - F#4 - - - F4 - Eb4 - C4 - - - . . B3 - C4 - - - - - . .' },
        { wave: 'pulse', vol: 0.026, min: 0.3, echo: true, notes: 'C5 . G4 . Eb5 . G4 . C5 . F#4 . F5 . Eb5 .' },
        { drums: 'h.hhh.hhh.hhh.hh', vol: 0.7, min: 0.6 }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, { clock: 0, nextLife: 10000, basket: [], fly: [], dbl: 0, magnet: 0, freeze: 0, fright: 0, frightMax: 1, streak: 0, bites: 0, chainT: 0, waka: false, hold: 0, botT: 0, botAt: -1, bot: { d: 1 }, botA: false });
      g.setLives(3); g.setLevel(1);
      startLevel(g);
      if (g.demo) S.t = 0.6;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt;
      if (S.phase === 'play') { play(g, S, dt); return; }
      if (S.phase === 'show') { S.t += dt; if (S.t > 5.6 || g.input.pressed('a')) { g.music.stop(); g.setLevel(g.level + 1); startLevel(g); } return; }
      readSticks(g, S.p); // turns pressed during READY count
      const was = S.t;
      S.t -= dt;
      if (S.phase === 'dying' && was > 1.5 && S.t <= 1.5) g.audio.play('fold', { x: px(S.p.x) });
      if (S.t > 0) return;
      if (S.phase === 'ready') S.phase = 'play';
      else if (S.phase === 'dying') {
        g.setLives(g.lives - 1);
        if (g.lives <= 0) { S.t = 1e9; g.gameOver(); return; }
        S.afterDeath = true; place(g); S.phase = 'ready'; S.t = 1.5; g.music.play(S.boss ? 'boss' : 'stage');
      } else if (S.phase === 'clear') nextLevel(g, S);
    },

    render(g, ctx) {
      const S = g.state, m = S.m, th = THEMES[m.id];
      if (S.phase === 'show') { show(g, ctx, S); return; }
      const flash = S.phase === 'clear' && S.t < 1.5 && Math.floor(S.t * 5) % 2 === 0;
      ctx.drawImage(board(g, m, flash), 0, 0, 800, 600);
      ctx.save(); ctx.beginPath(); ctx.rect(OX - 4, 0, COLS * T + 8, 600); ctx.clip();

      ctx.fillStyle = LIME;
      for (const s of S.slime) { ctx.globalAlpha = Math.min(0.6, s.t * 0.4); ctx.beginPath(); ctx.ellipse(px(s.x), py(s.y) + 3, 9, 5.5, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (S.boss) drawZones(g, ctx, S);
      ctx.fillStyle = th.dot;
      const beat = 5.4 + Math.sin(S.clock * 7) * 1.5;
      for (const k in S.food) {
        const x = px(k % COLS), y = py(Math.floor(k / COLS));
        if (S.food[k] === '.') ctx.fillRect(x - 2, y - 2, 4, 4);
        else { g.draw.halo(ctx, x, y, 20, YEL, 0.6); ctx.beginPath(); ctx.arc(x, y, beat, 0, TAU); ctx.fill(); }
      }
      for (const f of S.fly) ctx.fillRect(px(f.x + (S.p.x - f.x) * f.t) - 2, py(f.y + (S.p.y - f.y) * f.t) - 2, 4, 4);
      m.gates.forEach((q) => {
        const x = px(q.x), y = py(q.y);
        g.draw.halo(ctx, x, y, 22, q.color, 0.8); ctx.strokeStyle = q.color; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - i * 0.25; ctx.beginPath(); ctx.arc(x, y, 3 + ((i * 3 + S.clock * 8) % 9), 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      if (S.fruit) g.sprites.draw(ctx, S.fruit.kind, px(S.fruit.x), py(S.fruit.y), { alpha: S.fruit.t < 2 && Math.floor(S.fruit.t * 6) % 2 ? 0.35 : 1 });
      if (S.gift) { const q = S.gift; g.draw.halo(ctx, px(q.x), py(q.y), 32, SPECIAL[q.kind][0], 0.6 + 0.2 * Math.sin(S.clock * 8)); g.sprites.draw(ctx, q.kind, px(q.x), py(q.y) + Math.sin(S.clock * 4) * 2, { alpha: q.t < 2 && Math.floor(q.t * 6) % 2 ? 0.35 : 1 }); }

      if (S.phase !== 'clear' && !(S.phase === 'dying' && S.t < 1.5)) S.ghosts.slice().reverse().forEach((e) => drawGhost(g, ctx, S, e));
      if (S.boss) drawBoss(g, ctx, S);
      drawHero(g, ctx, S);
      ctx.restore();
      side(g, ctx, S);

      if (S.phase === 'ready') {
        const y = m.house ? py(17) + 6 : 306;
        if (S.boss) { ctx.fillStyle = 'rgba(2,2,7,.8)'; ctx.fillRect(210, 262, 380, 84); g.draw.text(ctx, 'WARNING', 400, 296, { size: 20, color: RED, align: 'center', glow: true }); g.draw.text(ctx, 'EAT A POWER DOT, THEN EAT IT', 400, 324, { size: 9, color: WHITE, align: 'center' }); } else {
          g.draw.text(ctx, 'READY!', 400, y, { size: 13, color: YEL, align: 'center' });
          if (g.rules === 'remix') { ctx.fillStyle = 'rgba(2,2,7,.85)'; ctx.fillRect(225, 206, 350, 24); g.draw.text(ctx, th.name, 400, 222, { size: 9, color: th.line, align: 'center' }); }
        }
      }
    },

    autopilot: autopilot
  });
})();

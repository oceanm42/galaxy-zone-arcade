/*!
 * games/knight-flyer/game.js
 * Knight Flyer, Location No. 4. After Joust (1982).
 *
 * Classic: flap, drift, bounce off the rocks, and be the higher lance. Three
 * ranks of rider, eggs that hatch and get picked up by a fresh buzzard, bridges
 * that burn, a hand in the lava, and a pterodactyl for people who dawdle.
 * Remix: a lance charge, wind, lightning and ice, ledges that crumble, two new
 * mounts, two new enemies, a chain for staying in the air, and a dragon.
 *
 * Riders, buzzards and eggs all move through one function, fly(). The
 * autopilot uses the same one to try things out before it does them.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const CYAN = '#00f0ff', PINK = '#ff2ec4', GOLD = '#ffe600', WHITE = '#eaf6ff', RED = '#ff3355', LIME = '#39ff6a', ORANGE = '#ff8a00', VIOLET = '#a94dff';
  const GRAV = 620, FLAP = 235, RISE = 290, FALL = 400, HW = 13, HH = 20, EVEN = 7, LAVA = 566;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (v, n) => ((v % n) + n) % n;
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  /** Shortest way round: the arena wraps. */
  const gapX = (from, to) => { let d = to - from; if (d > 420) d -= 840; if (d < -420) d += 840; return d; };

  // ---- pixel art --------------------------------------------------------------
  // Mount and rider are drawn separately and stamped together, facing right.
  const RIDER = ['..PPP......', '.PPHHH.....', '.P.HHHH....', '...HHkkk...', '...HHHH....', '..AAAAA....', '..AAAAASSSSSSSSSSs', '..ASAAAA...', '...AAAA....', '...BBB.....', '...BBB.....', '...BB......'];
  const OSTRICH = [
    ['', '', '', '', '................MMM', '...............MMkMoo', '...............MMMMo', '................MM', '...............MMM', '..............MMM', '.NN...........MMM', 'NNNNN..MMMMMMMMMM', '.MNNNNMMMMMMMMMM', '..MMNNNNNMMMMMM', '...MMMMMMMMMMM', '.....MMMMMM', '......ll.ll', '......l...l', '.....ll...l', '.....ooo..ooo'],
    ['', '', '', '', '................MMM', '...............MMkMoo', '...............MMMMo', '................MM', '...............MMM', '..............MMM', '.NN...........MMM', 'NNNNN..MMMMMMMMMM', '.MNNNNMMMMMMMMMM', '..MMNNNNNMMMMMM', '...MMMMMMMMMMM', '.....MMMMMM', '.....ll..lll', '...lll.....l', 'ooll........l', '.o..........ooo'],
    ['', '', '', '', '................MMM', '...............MMkMoo', '...............MMMMo', '................MM', '...............MMM', '..............MMM', '.NN...........MMM', 'NNNNN..MMMMMMMMMM', '.MNNNNMMMMMMMMMM', '..MMNNNNNMMMMMM', '...MMMMMMMMMMM', '.....MMMMMM', '.......lll', '......lll', '.....ll.ooo', '.....ooo'],
    ['NN', 'NNN', 'NNNN', '.NNNN', '.NNNNN..........MMM', '..NNNNN........MMkMoo', '..NNNNNN.......MMMMo', '...NNNNN........MM', '...NNNNNN......MMM', '....NNNNN.....MMM', '....NNNNN.....MMM', '.MM..NNNNMMMMMMMM', 'MMMMMNNNNMMMMMMM', '.MMMMMMMMMMMMMM', '...MMMMMMMMMMM', '.....MMMMMM', '...llll', '.lll', 'oo', ''],
    ['', '', '', '', '................MMM', '...............MMkMoo', '...............MMMMo', '................MM', '...............MMM', '..............MMM', '..............MMM', '.MM....MMMMMMMMMM', 'MMMMMMMMMMMMMMMM', '.MMMMNNNNMMMMMM', '...MNNNNNMMMMM', '...NNNNNMMM', '..NNNNNll', '.NNNNN.ll', 'NNNN..oo', 'NN']
  ];
  const BUZZARD = [
    ['', '', '', '', '', '', '', '................MMM', '...............MMkMM', '...............MMMooo', '..............MMMM..o', '..NN...MMMMMMMMMM', 'MMNNNNMMMMMMMMMM', '.MMNNNNNNMMMMMM', '..MMNNNMMMMMM', '....MMMMMMM', '......l..l', '......l..l', '.....ll.ll', '.....ooo.ooo'],
    ['', '', '', '', '', '', '', '................MMM', '...............MMkMM', '...............MMMooo', '..............MMMM..o', '..NN...MMMMMMMMMM', 'MMNNNNMMMMMMMMMM', '.MMNNNNNNMMMMMM', '..MMNNNMMMMMM', '....MMMMMMM', '.....l...ll', '....ll....l', '...oo.....l', '..........ooo'],
    ['', '', '', '', '', '', '', '................MMM', '...............MMkMM', '...............MMMooo', '..............MMMM..o', '..NN...MMMMMMMMMM', 'MMNNNNMMMMMMMMMM', '.MMNNNNNNMMMMMM', '..MMNNNMMMMMM', '....MMMMMMM', '.......ll', '......lll', '.....oo.oo', ''],
    ['N', 'NNN', 'NNNNN', '.NNNNN', '..NNNNN', '.N.NNNNN', '.NNNNNNN', '..NNNNNNN.......MMM', '...NNNNNN......MMkMM', '....NNNNNN.....MMMooo', '.....NNNNN....MMMM..o', '.MM..NNNNMMMMMMMM', 'MMMMMMNNNMMMMMMM', '.MMMMMMMMMMMMMM', '..MMMMMMMMMMM', '....MMMMMM', '...oo.oo', '', '', ''],
    ['', '', '', '', '', '', '', '................MMM', '...............MMkMM', '...............MMMooo', '..............MMMM..o', '.MM....MMMMMMMMMM', 'MMMMMMMMMMMMMMMM', '.MMMMNNNNMMMMMM', '..MNNNNNNMMMM', '..NNNNNNNMM', '.NNNNNN.oo', 'NNNNNN', 'NNNN', '.NN']
  ];
  const stamp = (mount, rider, ox, oy) => {
    const g = mount.map((r) => (r + '........................').slice(0, 24).split(''));
    rider.forEach((r, y) => r.split('').forEach((c, x) => { if (c !== '.' && g[y + oy]) g[y + oy][x + ox] = c; }));
    return g.map((r) => r.join(''));
  };
  const pad = (rows, n) => { const w = n || Math.max.apply(null, rows.map((r) => r.length)); return rows.map((r) => (r + '................................................').slice(0, w)); };
  const flip = (f) => f.map((q) => q.map((r) => r.split('').reverse().join('')));
  const BASE = { k: '#150a20', w: '#ffffff', o: '#ff8a00', l: '#ffb060', B: '#5a4a8a', S: '#eaf6ff', s: '#ffffff', r: '#ff3355', y: '#ffe600' };
  const MOUNTS = {
    ostrich: { M: '#ffe08a', N: '#c8902a' }, crane: { M: '#e8f8ff', N: '#4ac8ff', l: '#7ad8ff', o: '#00f0ff' }, phoenix: { M: '#ff6a1a', N: '#ffe600', l: '#ff3355', o: '#ffffff' },
    buzzard: { M: '#2f9e5a', N: '#1a6a48', l: '#c8d050' }
  };
  const COATS = {
    hero: { P: '#ff2ec4', H: '#fff2a0', A: '#ffc400' }, bounder: { P: '#ffb0b8', H: '#ff4a5a', A: '#d81a3a' }, hunter: { P: '#ffffff', H: '#c9d2e6', A: '#8b93a8' },
    shadow: { P: '#00f0ff', H: '#4a80ff', A: '#2246d8' }, lancer: { P: '#ffe600', H: '#ff9a3a', A: '#d85a00' }, gold: { P: '#ff3355', H: '#fff6c0', A: '#ffe600' }
  };
  const ART = {
    man: { frames: [pad(['..PP....', '.PHHH...', '..HHkk..', '..HHH...', '.AAAAAS.', '.SAAA.S.', '..AAA...', '..BBB...', '..B.B...', '.BB.BB..']), pad(['..PP..S.', '.PHHH.S.', '..HHkkS.', '..HHH.S.', '.AAAAA..', '..AAA...', '..AAA...', '..BBB...', '.BB.B...', '....BB..'])] },
    egg: { frames: [['..www', '.wwww', 'wwwwE', 'wwEww', 'wwwww', 'EwwwE', 'wwwww', '.wwww', '..www']].map((f) => f.map((r) => r)), mirror: true, scale: 1.7 },
    ptero: { scale: 2.7, frames: [
      pad(['......VVV', '.....VVVVV', '.....vVVVVV', '......vVVVVV...........yy', '......vvVVVVVV........yyyVVV', '.......vvVVVVVV....VVVyyVVkVVVVV', 'V.......vvVVVVVVVVVVVVVVVVVVwwVVVVVV', 'VVVV..VVVVVVVVVVVVVVVVVVVVVrrrr', '..VVVVVVVVVVVVVVVVVV..VVVVrrrrrwwVVV', '......vvVVVVVVVVVV......VVVVVVVVV', '.........vvVVV..', '..........o..o']),
      pad(['', '', '', '......................yy', '....................yyyVVV', '.................VVVyyVVkVVVVV', 'V.......VVVVVVVVVVVVVVVVVVwwVVVVVV', 'VVVV..VVVVVVVVVVVVVVVVVVVVrrrr', '..VVVVVVVVVVVVVVVVVV..VVVrrrrrwwVVV', '.....vvVVVVVVVVVV......VVVVVVVVV', '....vvVVVVVVVV', '...vVVVVVV.o..o', '..vVVVVV', '..VVVV', '.VVV'])] },
    hand: { mirror: true, scale: 2.4, frames: [['.e..e', 'ee.ee', 'ee.ee', 'ee.ee', 'eeeee', 'Eeeee', '.Eeee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee', '..Eee'].map((r) => '.' + r), ['......', '......', '.eee..', 'eeeee.', 'eEeeee', 'EEeEee', '.EeeEe', '..Eeee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee', '...Eee']] },
    balloon: { mirror: true, scale: 2.2, frames: [['....rrrr', '..rrRRww', '.rRRwwRR', 'rrRRRRRR', 'rRRRyyRR', 'rRRyykyy', 'rrRRyyyy', '.rRRRkwk', '.rrRRRRR', '..rrrRRR', '....rrrr', '.....l.l', '.....l..', '....llll', '....nnGG', '....nGkG', '....nnGG', '....nnnn', '.....nnn']] },
    crystal: { mirror: true, scale: 2.2, frames: [['...w', '..wN', '.wNN', 'wNNM', '.NNM', '..NM', '...M']] }
  };
  const DRAGON = [
    pad(['..........hh', '........hhh.......hh', '......hhhh......hhh', '.....hhhDDDDDDhhhh', '....hhDDDDDDDDDDDD', '...DDDDDDyyyDDDDDDDDD', '..DDDDDDyykkyDDDDDDDDDDDDDD', '.DDDddDDDyyyDDDDDDDDDDDDnnDDD', 'DDDddddDDDDDDDDDDDDDDDDDDDDDDD', 'DDdddddDDDDDDDDDDDDDDDDDDDDDDD', 'DDDddddDDDDDDwwDwwDwwDwwDwwDw', '.DDDddDDDDDDDw..w..w..w..w', '..DDDDDDDDDDDDDDDDDDDDDDDD', '...DDDDDDDbbbbbbbbbbbbbb', '....DDDDbbbbbbb']),
    pad(['..........hh', '........hhh.......hh.......DDDD', '......hhhh......hhh....DDDDDnnDD', '.....hhhDDDDDDhhhh..DDDDDDDDDDDD', '....hhDDDDDDDDDDDDDDDDDDDDDDDDD', '...DDDDDDyyyDDDDDDDDDDDwwDwwDw', '..DDDDDDyykkyDDDDDDDwwDw..w..w', '.DDDddDDDyyyDDDDDDwwrw', 'DDDddddDDDDDDDDDDrrrrrr', 'DDdddddDDDDDDDDDrrroorrrpp', 'DDDddddDDDDDDDDDrrrrrrrpppp', '.DDDddDDDDDDDDDDDwrrw..w..w', '..DDDDDDDDDDDDDDDDDwDwwDwwDw', '...DDDDDDDbbbbbbDDDDDDDDDDDD', '....DDDDbbbbbbb..bbbbbbbbb'])];

  function defineSprites(S) {
    const put = (name, frames, pal, scale) => { const p = Object.assign({}, BASE, pal); S.define(name, { pal: p, frames: frames, scale: scale }); S.define(name + 'L', { pal: p, frames: flip(frames), scale: scale }); };
    const ride = (art, oy) => art.map((m) => stamp(m, RIDER, 5, oy));
    ['ostrich', 'crane', 'phoenix'].forEach((m) => put(m, ride(OSTRICH, 0), Object.assign({}, MOUNTS[m], COATS.hero), 2.1));
    Object.keys(COATS).forEach((c) => { if (c !== 'hero') { put(c, ride(BUZZARD, 0), Object.assign({}, MOUNTS.buzzard, COATS[c]), 2.1); put('man-' + c, ART.man.frames, COATS[c], 2.1); } });
    put('bare', BUZZARD.map((m) => pad(m, 24)), MOUNTS.buzzard, 2.1);
    put('ptero', ART.ptero.frames, { V: '#b070ff', v: '#6a30b8' }, ART.ptero.scale);
    put('dragon', DRAGON, { D: '#d8283a', d: '#8a1228', h: '#ffd890', n: '#2a0610', b: '#ffb050', p: '#ff9ad8' }, 3.3);
    put('rage', DRAGON, { D: '#7a2ae0', d: '#3a1080', h: '#ff8ad8', n: '#12042a', b: '#ff5fcf', p: '#ffffff' }, 3.3);
    [['bounder', '#ff9aa8'], ['hunter', '#a8b0c8'], ['shadow', '#6a9aff'], ['lancer', '#ffb060'], ['gold', '#ffe600']].forEach((e) => S.define('egg-' + e[0], { pal: { w: '#ffffff', E: e[1] }, frames: ART.egg.frames, mirror: true, scale: ART.egg.scale }));
    S.define('hand', { pal: { e: '#ffb040', E: '#e04a10' }, frames: ART.hand.frames, mirror: true, scale: ART.hand.scale });
    S.define('balloon', { pal: Object.assign({}, BASE, { r: '#b0183a', R: '#ff4a6a', G: '#7ae05a', n: '#8a5a2c', l: '#c08a4a' }), frames: ART.balloon.frames, mirror: true, scale: ART.balloon.scale });
    ['crane', 'phoenix'].forEach((m) => S.define('gem-' + m, { pal: Object.assign({}, BASE, MOUNTS[m]), frames: ART.crystal.frames, mirror: true, scale: ART.crystal.scale }));
  }

  // ---- the arena ----------------------------------------------------------------------
  const LEDGES = [[-30, 92, 182], [708, 830, 182], [236, 470, 204], [-30, 168, 332], [508, 672, 312], [712, 830, 334], [292, 486, 424], [150, 650, 524], [-30, 150, 524, 1], [650, 830, 524, 1]];
  const PADS = [[352, 204], [90, 332], [590, 312], [400, 524]];
  const RANK = { bounder: { pts: 500, speed: 112, up: 'hunter', color: RED }, hunter: { pts: 750, speed: 152, up: 'shadow', color: '#c9d2e6' }, shadow: { pts: 1500, speed: 200, up: 'shadow', color: '#4a80ff' }, lancer: { pts: 1000, speed: 140, up: 'lancer', color: ORANGE }, gold: { pts: 3000, speed: 175, up: 'gold', color: GOLD } };
  const SKIES = [{ name: 'DUSK', c: ['#160a34', '#4a1a4a'], rock: ['#5a4a7a', '#8a78b8', '#2c2248'] }, { name: 'CROSSWIND', c: ['#06182c', '#124a5a'], rock: ['#3a5a6a', '#74a8b8', '#1c3040'], wind: true }, { name: 'THUNDERHEAD', c: ['#0a0c24', '#2a2a5a'], rock: ['#48507a', '#8490c8', '#242848'], bolts: true }, { name: 'FIRST SNOW', c: ['#0a1430', '#2c4a7a'], rock: ['#5a7098', '#d8ecff', '#2a3858'], ice: true }, { name: 'THE DRAGON', c: ['#1c0410', '#6a1418'], rock: ['#5a3038', '#b86a5a', '#2c1018'], boss: true }];

  function makeLedges(S, remix, n) {
    S.ledges = LEDGES.map((q, i) => ({ x0: q[0], x1: q[1], y: q[2], h: i === 7 ? 26 : 15, bridge: !!q[3], soft: remix && n > 1 && (i === 6 || i === 2 || (n > 3 && i === 4)), crack: 0, gone: false, back: 0, burn: 0 }));
    if (n >= (remix ? 2 : 3)) S.ledges.forEach((p) => { if (p.bridge) { p.burn = n === (remix ? 2 : 3) && !S.burnt ? 0.01 : 1; p.gone = p.burn >= 1; } });
  }

  // ---- one body, one step -----------------------------------------------------------------
  // b: {x, y, vx, vy, on, face}   inp: {dx, flap}   k: tuning for this mount
  const HEROIC = { run: 205, max: 235, flap: FLAP, g: GRAV, acc: 360, drag: 0.55 };
  function fly(S, b, inp, dt, k) {
    b.hit = '';
    const ice = S.sky && S.sky.ice;
    if (b.on >= 0) {
      const p = S.ledges[b.on];
      if (p.gone || b.x < p.x0 - 9 || b.x > p.x1 + 9) b.on = -1;
      else if (inp.flap) { b.on = -1; b.vy = -k.flap; b.y -= 1; b.hit = 'off'; } else {
        const grip = ice ? 0.3 : 1;
        if (inp.dx) b.vx += inp.dx * (inp.dx * b.vx < 0 ? 760 : 430) * grip * dt; else b.vx -= Math.sign(b.vx) * Math.min(Math.abs(b.vx), 520 * grip * dt);
        b.vx = clamp(b.vx, -k.run, k.run); b.vy = 0; b.y = p.y - HH;
      }
    }
    if (b.on < 0) {
      if (inp.flap && b.hit !== 'off') { b.vy = Math.max(-RISE, Math.min(b.vy, 120) - k.flap); b.vx += inp.dx * 34; b.hit = 'flap'; }
      b.vx += inp.dx * k.acc * dt; b.vx *= Math.exp(-k.drag * dt); b.vx = clamp(b.vx, -k.max, k.max);
      b.vy = clamp(b.vy + k.g * dt, -RISE, k.fall || FALL);
    }
    if (inp.dx) b.face = inp.dx;
    b.vx += (S.gust || 0) * (b.on < 0 ? 1 : 0.2) * dt;
    const py = b.y, px = b.x;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < -20) b.x += 840; if (b.x > 820) b.x -= 840;
    if (b.on < 0) for (let i = 0; i < S.ledges.length; i++) {
      const p = S.ledges[i];
      if (p.gone || b.x + HW < p.x0 || b.x - HW > p.x1) continue;
      if (b.vy >= 0 && py + HH <= p.y + 3 && b.y + HH >= p.y) {
        if (b.x > p.x0 - 9 && b.x < p.x1 + 9) { b.y = p.y - HH; b.on = i; b.vy = 0; b.hit = 'land'; }
      } else if (b.vy < 0 && py - HH + 6 >= p.y + p.h - 3 && b.y - HH + 6 < p.y + p.h) { b.y = p.y + p.h + HH - 6; b.vy = 90; b.hit = 'bump'; } else if (b.y + HH > p.y + 3 && b.y - HH + 6 < p.y + p.h - 1) { const s = px < (p.x0 + p.x1) / 2 ? -1 : 1; b.x = s < 0 ? p.x0 - HW : p.x1 + HW; b.vx = s * Math.max(60, Math.abs(b.vx) * 0.7); b.hit = 'wall'; }
    }
    if (b.y < 26) { b.y = 26; b.vy = 70; b.hit = 'bump'; }
  }

  // ---- waves ----------------------------------------------------------------------------------
  function rankFor(n, r, remix) {
    const q = r();
    if (remix && n > 1 && q < 0.2) return 'lancer';
    const shadow = clamp((n - 5) * 0.09, 0, 0.6), hunter = clamp((n - 1) * 0.16, 0, 0.75);
    return q > 1 - shadow ? 'shadow' : q > 1 - shadow - hunter ? 'hunter' : 'bounder';
  }
  function rider(kind, x, y) { return { kind: kind, x: x, y: y, vx: 0, vy: 0, on: -1, face: x < 400 ? 1 : -1, flapT: 0.2, wing: 0, dir: x < 400 ? 1 : -1, turn: 2, want: 250, seek: 0.5, born: 0.9, act: '', k: 1.5, pace: 0, hold: 0, dead: false }; }

  function startWave(g) {
    const S = g.state, n = g.level, remix = g.rules === 'remix', r = g.rng('wave' + n);
    S.sky = remix ? SKIES[(n - 1) % 5] : { name: '', c: SKIES[0].c, rock: SKIES[0].rock };
    S.riders = []; S.eggs = []; S.queue = []; S.pteros = []; S.balloons = []; S.bombs = []; S.bolts = []; S.gems = []; S.embers = []; S.dragon = null; S.hand = null;
    S.t = 0; S.falls = 0; S.eggN = 0; S.clear = 0; S.pteroT = Math.max(16, 38 - n * 1.2); S.gust = 0; S.boltT = 3; S.lava = LAVA; S.gemT = 9; S.spawnT = 0;
    makeLedges(S, remix, n); S.burnt = S.burnt || n >= (remix ? 2 : 3);
    S.kind = remix ? (S.sky.boss ? 'dragon' : n % 5 === 3 ? 'egg' : 'joust') : n % 5 === 2 ? 'survival' : n % 5 === 4 ? 'gladiator' : n % 5 === 0 ? 'egg' : n % 8 === 0 ? 'ptero' : 'joust';
    let note = ''; const count = Math.min(9, 2 + Math.ceil(n * (n < 6 ? 0.8 : 0.65)));
    if (S.kind === 'dragon') { S.dragon = newDragon(Math.floor(n / 5)); note = 'HIGHER LANCE WINS. SAME AS EVER.'; S.ledges.forEach((p) => { if (p.bridge) p.gone = true; }); } else if (S.kind === 'egg') {
      const spots = S.ledges.filter((p) => !p.gone && !p.bridge && !p.soft);
      for (let i = 0; i < Math.min(12, 7 + n); i++) { const p = pick(spots, r), x = clamp(p.x0 + 14 + r() * (p.x1 - p.x0 - 28), 14, 786); S.eggs.push(egg(rankFor(n, r, remix), x, p.y - 8, 0, 0, 9 + i * 1.1 + r() * 2)); }
      note = 'EGGS. THEY WILL NOT STAY EGGS.';
    } else {
      for (let i = 0; i < count; i++) S.queue.push(rankFor(n, r, remix));
      if (S.kind === 'survival') note = 'FINISH WITHOUT FALLING: 3,000';
      if (S.kind === 'gladiator') { S.queue[Math.floor(count / 2)] = 'gold'; note = 'THERE IS A PRICE ON THE GOLD ONE'; }
      if (S.kind === 'ptero') { S.pteroT = 4; note = 'BEWARE OF THE UNBEATABLE'; }
      if (!remix && n === 1) note = 'THE HIGHER LANCE WINS';
      if (!remix && n === 3) note = 'MIND THE BRIDGES';
    }
    if (remix && n > 2 && !S.dragon) for (let i = 0; i < Math.min(3, Math.ceil(n / 5)); i++) S.balloons.push({ x: 150 + r() * 500, y: 110 + r() * 60, vx: r() < 0.5 ? 34 : -34, ph: r() * 6, k: 3 + r() * 2, dead: false });
    if (remix && !note) note = S.sky.wind ? 'WATCH THE STREAKS. LEAN INTO IT.' : S.sky.bolts ? 'LIGHTNING STRIKES WHERE IT GLOWS' : S.sky.ice ? 'THE LEDGES ARE SLIPPERY' : 'B CHARGES. DO NOT MISS.';
    S.banner = { t: 2.4, a: S.sky.name && S.kind !== 'joust' ? S.sky.name : S.sky.name || { survival: 'SURVIVAL WAVE', gladiator: 'GLADIATOR WAVE', egg: 'EGG WAVE', ptero: 'PTERODACTYL WAVE', joust: 'WAVE ' + n }[S.kind], b: note };
    g.music.play(S.dragon ? 'boss' : S.sky.bolts || S.sky.wind || (!remix && n % 2 === 0) ? 'storm' : 'stage');
  }

  function place(g, S) {
    let best = PADS[3], far = -1; // the pad with the most room around it
    for (const p of PADS) { let d = 999; S.riders.forEach((r) => { d = Math.min(d, Math.hypot(gapX(p[0], r.x), p[1] - r.y)); }); if (S.dragon) d = Math.min(d, Math.hypot(p[0] - S.dragon.x, p[1] - S.dragon.y)); if (d > far && !(S.lava < 540 && p[1] > 500)) { far = d; best = p; } }
    S.p = { x: best[0], y: best[1] - HH, vx: 0, vy: 0, on: -1, face: 1, wing: 0, pace: 0, dash: 0, stun: 0, ground: 0 };
    S.down = 0; S.safe = 2.2; S.air = 0; S.born = 0.7; S.eggN = 0;
    g.audio.play('arrive', { x: best[0] });
  }

  // ---- scoring ----------------------------------------------------------------------------------
  const mult = (g, S) => (g.rules === 'remix' ? Math.min(3, 1 + Math.floor(S.air / 5)) : 1);
  function points(g, S, n, x, y, color) { const k = mult(g, S); g.addScore(n * k); g.fx.text(x, y - 18, n * k, { color: color || GOLD, size: n * k >= 1000 ? 12 : 9 }); }
  function chain(g, S) { if (g.rules !== 'remix' || !S.p) return; const was = mult(g, S); if (S.p.on < 0) S.air++; if (mult(g, S) > was) { g.audio.play('coin', { x: S.p.x }); g.fx.text(S.p.x, S.p.y - 44, 'IN THE AIR x' + mult(g, S), { color: CYAN, size: 9 }); } S.charge = Math.min(1, S.charge + 0.34); }

  function egg(kind, x, y, vx, vy, t) { return { kind: kind, x: x, y: y, vx: vx, vy: vy, on: -1, t: t || 8.5, st: 'egg', air: vy !== 0, bird: null, dead: false }; }

  function unseat(g, S, e, how) {
    const q = RANK[e.kind], r = g.rng('drops' + g.level);
    e.dead = true;
    chain(g, S); points(g, S, q.pts, e.x, e.y); S.eggs.push(egg(e.kind, e.x, e.y, clamp(e.vx * 0.6, -130, 130), -110));
    g.fx.explode(e.x, e.y, { color: q.color, scale: e.kind === 'gold' ? 1.6 : 1 }); g.fx.burst(e.x, e.y, { color: ['#2f9e5a', '#8ad86a'], count: 10, speed: 110, gravity: 160, life: 0.9 });
    g.fx.hitstop(how === 'charge' ? 0.08 : 0.045); g.fx.shake(how === 'charge' ? 7 : 4, 0.18);
    g.audio.play('unseat', { x: e.x }); g.audio.play('explode', { x: e.x, vol: 0.5 });
    if (g.rules === 'remix' && S.gemT <= 0 && r() < 0.4) { S.gemT = 22; S.gems.push({ kind: r() < 0.5 ? 'crane' : 'phoenix', x: e.x, y: e.y, vy: -60, t: 14, dead: false }); }
  }
  function fall(g, S, why) {
    if (!S.p || S.safe > 0) return false;
    const p = S.p;
    if (S.mount && why !== 'lava') { // a special mount takes the fall for you
      g.fx.explode(p.x, p.y, { color: S.mount === 'crane' ? CYAN : ORANGE }); g.audio.play('hit', { x: p.x }); g.fx.shake(6, 0.25); S.mount = ''; S.safe = 1.3; p.vy = -180; return false;
    }
    S.p = null; S.down = 1.9; S.falls++; S.mount = ''; S.air = 0; S.charge = Math.min(S.charge, 0.5);
    g.setLives(g.lives - 1); if (g.rules === 'classic') g.addScore(50); // the 1982 machine paid fifty for your trouble
    g.fx.explode(p.x, Math.min(p.y, LAVA), { color: GOLD, scale: 1.7 }); g.fx.burst(p.x, Math.min(p.y, LAVA), { color: ['#ffe08a', WHITE], count: 18, speed: 130, gravity: 140, life: 1.1 });
    g.fx.shake(11, 0.45); g.fx.hitstop(0.1); g.audio.play('die', { x: p.x });
    return true;
  }

  // ---- the player -----------------------------------------------------------------------------------
  function tune(S) { return S.mount === 'crane' ? { run: 250, max: 300, flap: 245, g: 470, acc: 470, drag: 0.5, fall: 270 } : HEROIC; }

  function updateHero(g, S, dt) {
    S.safe = Math.max(0, S.safe - dt);
    if (S.mount && (S.mountT -= dt) <= 0) { S.mount = ''; g.audio.play('pause'); }
    if (!S.p) {
      S.down -= dt;
      if (S.down <= 0) { if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; } if (!S.clear) place(g, S); }
      return;
    }
    const p = S.p, i = g.input, remix = g.rules === 'remix';
    S.born = Math.max(0, S.born - dt);
    p.stun = Math.max(0, p.stun - dt); p.wing = Math.max(0, p.wing - dt);
    const inp = { dx: p.stun > 0 ? 0 : (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), flap: p.stun <= 0 && (i.pressed('a') || i.pressed('up')) };
    if (remix) {
      S.charge = Math.min(1, S.charge + dt / 5);
      if (i.pressed('b') && S.charge >= 0.5 && p.dash <= 0 && p.stun <= 0) { S.charge -= 0.5; p.dash = 0.32; p.vy = 0; if (inp.dx) p.face = inp.dx; g.audio.play('charge', { x: p.x }); g.fx.burst(p.x - p.face * 14, p.y, { color: CYAN, count: 10, speed: 150, angle: p.face > 0 ? Math.PI : 0, streak: true }); }
    }
    const held = S.hand && S.hand.who === p;
    if (held) { holdDown(g, S, p, inp.flap, dt); if (!S.p) return; } else {
      if (p.dash > 0) { p.dash -= dt; p.vx = p.face * 520; p.vy = 0; fly(S, p, { dx: 0, flap: false }, dt, { run: 520, max: 520, flap: 0, g: 0, acc: 0, drag: 0 }); if (p.hit === 'wall') { p.dash = 0; p.stun = 0.5; g.fx.shake(6, 0.2); g.audio.play('clang', { x: p.x }); g.fx.burst(p.x, p.y, { color: WHITE, count: 10 }); } if (p.dash <= 0) p.vx = p.face * 200; } else fly(S, p, inp, dt, tune(S));
      S.lean = inp.dx;
    }
    if (p.hit === 'flap' || p.hit === 'off') { p.wing = 0.13; g.audio.play('flap', { x: p.x, rate: 0.95 + Math.random() * 0.1 }); }
    if (p.hit === 'bump' || p.hit === 'wall') g.audio.play('bounce', { x: p.x, vol: 0.6 });
    if (p.hit === 'land') g.audio.play('land', { x: p.x });
    if (p.on >= 0) {
      const was = p.pace; p.pace += Math.abs(p.vx) * dt; if (Math.floor(was / 34) !== Math.floor(p.pace / 34)) g.audio.play('step', { x: p.x });
      p.ground += dt; if (p.ground > 0.25) S.air = 0;
      const L = S.ledges[p.on];
      if (L.soft) { L.crack += dt / 1.5; if (L.crack >= 1) crumble(g, S, L); }
    } else p.ground = 0;
    if (p.y > S.lava - 10) { if (S.mount === 'phoenix') { p.vy = -RISE; g.fx.burst(p.x, S.lava, { color: [ORANGE, GOLD], count: 14, speed: 160 }); g.audio.play('ignite', { x: p.x }); } else { S.safe = 0; fall(g, S, 'lava'); } }
  }
  function crumble(g, S, L) {
    L.gone = true; L.back = 8; L.crack = 0; g.audio.play('crumble', { x: (L.x0 + L.x1) / 2 }); g.fx.shake(5, 0.3);
    for (let x = L.x0 + 10; x < L.x1; x += 22) g.fx.burst(x, L.y + 8, { color: S.sky.rock, count: 5, speed: 90, gravity: 420, life: 0.9, size: 5 });
  }

  /** The troll's grip: it drags, you flap. */
  function holdDown(g, S, b, flap, dt) {
    const h = S.hand;
    b.vx = 0; b.vy = 0; b.y += 44 * dt; b.x += (h.x - b.x) * Math.min(1, dt * 10);
    if (flap) { b.y -= 15; b.hit = 'flap'; h.tug = 0.1; if (b === S.p) g.fx.text(b.x, b.y - 30, 'FLAP!', { color: ORANGE, size: 9, life: 0.3 }); } else b.hit = '';
    if (b.y < h.top - 26) { h.who = null; h.k = 0.5; b.vy = -RISE; if (b === S.p) { S.safe = Math.max(S.safe, 0.5); g.audio.play('powerup', { x: b.x }); g.fx.burst(b.x, b.y + 14, { color: ORANGE, count: 14 }); } } else if (b.y > S.lava - 6) { h.who = null; h.k = 0.3; if (b === S.p) { S.safe = 0; fall(g, S, 'lava'); } else sink(g, S, b); }
  }
  function sink(g, S, e) { e.dead = true; g.fx.explode(e.x, S.lava, { color: ORANGE }); g.audio.play('ignite', { x: e.x }); }

  function updateHand(g, S, dt) {
    const active = g.level >= (g.rules === 'remix' ? 2 : 4) && !S.dragon, h = S.hand;
    if (h) {
      h.tug = Math.max(0, h.tug - dt);
      if (h.who) { if (h.who.dead || (h.who !== S.p && S.riders.indexOf(h.who) < 0)) h.who = null; else h.y = h.who.y + 26; return; }
      h.k -= dt; h.y += (h.k > 0 ? -140 : 160) * dt; h.y = Math.max(h.y, S.lava - 62);
      if (h.y > S.lava + 40) S.hand = null;
      else if (h.k > 0) [S.p].concat(S.riders).forEach((b) => { if (b && !h.who && b.on < 0 && Math.abs(b.x - h.x) < 18 && b.y + 26 > h.y && !(b === S.p && S.safe > 0)) { h.who = b; h.top = b.y; g.audio.play('grab', { x: h.x }); } });
      return;
    }
    if (!active) return;
    S.handT = Math.max(0, (S.handT || 0) - dt);
    if (S.handT > 0) return;
    for (const b of [S.p].concat(S.riders)) if (b && b.on < 0 && b.y > S.lava - 74 && (b.x < 140 || b.x > 660) && S.ledges[b.x < 400 ? 8 : 9].gone) { S.hand = { x: clamp(b.x + b.vx * 0.25, 10, 790), y: S.lava + 20, k: 0.8, who: null, top: 0, tug: 0 }; S.handT = 3; g.audio.play('ignite', { x: b.x }); break; }
  }

  // ---- riders, their moods and their mistakes ---------------------------------------------------------
  function updateRiders(g, S, dt) {
    const p = S.p, r = g.rng('mood' + g.level), n = g.level;
    if (S.queue.length && S.banner.t < 1.2 && (S.spawnT -= dt) <= 0) {
      S.spawnT = 0.9; const spots = PADS.filter((q) => !p || Math.hypot(gapX(q[0], p.x), q[1] - p.y) > 150), q = pick(spots.length ? spots : PADS, r);
      if (S.riders.length < 8) { S.riders.push(rider(S.queue.shift(), q[0], q[1] - HH)); g.audio.play('arrive', { x: q[0], vol: 0.6 }); }
    }
    for (const e of S.riders) {
      if (e.dead) continue;
      if (e.born > 0) { e.born -= dt; continue; }
      const q = RANK[e.kind], sharp = e.kind === 'shadow' || e.kind === 'gold';
      let flap = false, dx = e.dir, speed = q.speed * Math.min(1.35, 1 + n * 0.018);
      e.wing = Math.max(0, e.wing - dt); e.turn -= dt; e.seek -= dt; e.flapT -= dt;
      const d = p ? gapX(e.x, p.x) : 0, near = p && Math.abs(d) < 260;
      if (e.kind === 'lancer') { // stops, glows, then goes: get above it
        e.k -= dt;
        if (e.act === 'aim') { e.vx *= Math.exp(-6 * dt); e.vy = Math.sin(S.clock * 40) * 20; e.x += e.vx * dt; if (e.k <= 0) { e.act = 'dash'; e.k = 0.55; g.audio.play('charge', { x: e.x, rate: 0.8 }); } continue; }
        if (e.act === 'dash') { e.vx = e.face * 440; e.vy = 0; fly(S, e, { dx: 0, flap: false }, dt, { run: 440, max: 440, flap: 0, g: 0, acc: 0, drag: 0 }); if (e.k <= 0 || e.hit === 'wall') { e.act = ''; e.k = 2.6; e.vx = e.face * 90; } continue; }
        if (e.k <= 0 && near && Math.abs(d) > 80 && Math.abs(p.y - e.y) < 26 && e.on < 0) { e.act = 'aim'; e.k = 0.6; e.face = Math.sign(d) || 1; g.audio.play('tell', { x: e.x }); continue; }
      }
      if (e.seek <= 0) {
        e.seek = 0.7 + r() * (sharp ? 0.6 : 1.6);
        e.want = !p || e.kind === 'bounder' ? 90 + r() * 340 : p.y + (sharp ? -46 : -14) + (r() - 0.5) * (sharp ? 40 : 90);
        e.want = clamp(e.want, 60, S.lava - 130);
        if (p && e.kind !== 'bounder' && near && r() < 0.75) e.dir = Math.sign(d) || e.dir;
      }
      if (e.turn <= 0) { e.turn = 2 + r() * 4; if (r() < 0.45) e.dir = -e.dir; }
      // a ceiling overhead means go around, not through
      let roof = false;
      for (const L of S.ledges) if (!L.gone && e.x > L.x0 - 14 && e.x < L.x1 + 14 && L.y < e.y - 20 && e.y - L.y < 74 && e.want < L.y) { roof = true; if (e.on < 0 && r() < dt * 2) e.dir = e.x < (L.x0 + L.x1) / 2 ? -1 : 1; }
      const urgent = e.y > S.lava - 90;
      if (e.flapT <= 0) {
        if (urgent || (!roof && e.y > e.want) || (roof && e.vy > 60) || (e.on >= 0 && r() < 0.5)) flap = true;
        e.flapT = urgent ? 0.13 : sharp ? 0.12 + r() * 0.1 : e.kind === 'hunter' || e.kind === 'lancer' ? 0.15 + r() * 0.14 : 0.19 + r() * 0.18;
      }
      if (S.hand && S.hand.who === e) { holdDown(g, S, e, r() < dt * 3.2, dt); continue; }
      fly(S, e, { dx: dx, flap: flap }, dt, { run: speed, max: speed, flap: 205, g: GRAV, acc: 300, drag: 0.4 });
      if (e.on >= 0) e.pace += Math.abs(e.vx) * dt;
      if (flap) { e.wing = 0.13; if (Math.abs(d) < 300) g.audio.play('flap', { x: e.x, vol: 0.3, rate: 0.75 }); }
      if (e.hit === 'wall') e.dir = -e.dir;
      if (e.y > S.lava - 8) sink(g, S, e);
    }
    // buzzards shoulder each other aside
    for (let i = 0; i < S.riders.length; i++) for (let k = i + 1; k < S.riders.length; k++) {
      const a = S.riders[i], b = S.riders[k];
      if (a.born > 0 || b.born > 0 || a.act || b.act || Math.abs(a.x - b.x) > 26 || Math.abs(a.y - b.y) > 28) continue;
      const s = a.x < b.x ? -1 : 1; a.dir = s; b.dir = -s; a.vx = s * 120; b.vx = -s * 120;
    }
    if (p) for (const e of S.riders) if (!e.dead && e.born <= 0 && S.p) clash(g, S, e);
    S.riders = S.riders.filter((e) => !e.dead);
  }
  function clash(g, S, e) {
    const p = S.p, dx = gapX(p.x, e.x), dy = p.y - e.y;
    if (Math.abs(dx) > (p.dash > 0 ? 38 : 27) || Math.abs(dy) > 34) return;
    if (p.dash > 0 && dx * p.face > -6 && Math.abs(dy) < 28) { unseat(g, S, e, 'charge'); return; }
    if (dy < (e.act === 'dash' ? -14 : -EVEN)) { unseat(g, S, e, 'joust'); p.vy = Math.min(p.vy, -130); if (p.on >= 0 && p.vy < 0) p.on = -1; return; }
    if (dy > EVEN || e.act === 'dash') { if (fall(g, S, 'joust')) e.dir = -e.dir; return; }
    const s = dx > 0 ? -1 : 1; // lances level: everybody bounces
    p.vx = s * 210; e.vx = -s * 190; e.dir = -s; if (p.on < 0) p.vy = -90; e.vy = -70;
    g.audio.play('clang', { x: p.x }); g.fx.burst((p.x + e.x) / 2, p.y - 8, { color: [WHITE, GOLD], count: 9, speed: 170, life: 0.3, streak: true });
  }

  // ---- eggs ------------------------------------------------------------------------------------------------
  function updateEggs(g, S, dt) {
    const p = S.p;
    for (const e of S.eggs) {
      if (e.st === 'egg') {
        if (e.on < 0) {
          const py = e.y; e.vy = Math.min(e.vy + 560 * dt, 360); e.x += e.vx * dt; e.y += e.vy * dt; e.x = mod(e.x + 20, 840) - 20;
          for (let i = 0; i < S.ledges.length; i++) { const L = S.ledges[i]; if (!L.gone && e.x > L.x0 - 4 && e.x < L.x1 + 4 && py + 8 <= L.y + 3 && e.y + 8 >= L.y) { e.y = L.y - 8; if (e.vy > 90) { e.vy = -e.vy * 0.35; e.vx *= 0.7; g.audio.play('tap', { x: e.x }); } else { e.on = i; e.vy = 0; } e.air = false; } }
          if (e.y > S.lava) { e.dead = true; g.fx.burst(e.x, S.lava, { color: [ORANGE, GOLD], count: 10, speed: 110 }); continue; }
        } else {
          const L = S.ledges[e.on]; e.x += e.vx * dt; e.vx *= Math.exp(-1.6 * dt);
          if (L.gone || e.x < L.x0 - 5 || e.x > L.x1 + 5) e.on = -1; else if (S.banner.t <= 0) e.t -= dt;
        }
        if (e.t <= 0) { e.st = 'man'; e.t = 1.4; e.y += 8; e.kind = RANK[e.kind].up; g.audio.play('hatch', { x: e.x }); g.fx.burst(e.x, e.y - 8, { color: WHITE, count: 12, gravity: 200 }); }
      } else { // on foot, waving for a lift
        const L = S.ledges[e.on]; if (!L || L.gone) { e.dead = true; const k = rider(e.kind, e.x, e.y - 20); k.born = 0.01; S.riders.push(k); continue; }
        e.t -= dt;
        if (!e.bird && e.t <= 0) { const s = e.x < 400 ? 1 : -1; e.bird = { x: s > 0 ? -20 : 820, y: Math.max(60, e.y - 120), t: 0 }; }
        if (e.bird) {
          const b = e.bird, dx = e.x - b.x, dy = e.y - HH - b.y, d = Math.hypot(dx, dy), s = 210 * dt; b.t += dt; b.face = dx > 0 ? 1 : -1;
          if (d < s + 5) { e.dead = true; const k = rider(e.kind, e.x, e.y - HH); k.born = 0.01; k.vy = -200; S.riders.push(k); g.audio.play('flap', { x: e.x, rate: 0.7 }); continue; }
          b.x += dx / d * s; b.y += dy / d * s;
        }
      }
      const cy = e.st === 'egg' ? e.y : e.y - 11;
      if (p && Math.abs(gapX(p.x, e.x)) < 27 && Math.abs(p.y + 4 - cy) < 30 && !(e.air && e.vy < -20)) {
        e.dead = true; S.eggN++; chain(g, S);
        { const n = Math.min(1000, 250 * S.eggN); g.addScore(n); g.fx.text(e.x, e.y - 18, n, { color: WHITE, size: n >= 1000 ? 12 : 9 }); } g.audio.play('egg', { x: e.x, rate: 1 + Math.min(4, S.eggN) * 0.12 });
        g.fx.burst(e.x, e.y, { color: [WHITE, GOLD], count: 12, speed: 130 });
        if (e.air) { points(g, S, 500, e.x, e.y - 20, CYAN); g.medal('egg'); g.fx.text(e.x, e.y - 52, 'CAUGHT IT', { color: CYAN, size: 10 }); }
      }
    }
    S.eggs = S.eggs.filter((e) => !e.dead);
  }

  // ---- the pterodactyl --------------------------------------------------------------------------------------
  function updatePteros(g, S, dt) {
    const p = S.p, r = g.rng('ptero' + g.level), busy = S.riders.length + S.eggs.length + S.queue.length > 0;
    if (!S.dragon && busy && (S.pteroT -= dt) <= 0) {
      S.pteroT = Math.max(9, 18 - g.level * 0.4);
      if (S.pteros.length < (g.level > 10 ? 2 : 1)) { const s = r() < 0.5 ? 1 : -1; S.pteros.push({ x: s > 0 ? -50 : 850, y: 110 + r() * 250, dir: s, vy: 0, t: 0, laps: 0, dead: false }); g.audio.play('shriek', { x: s > 0 ? 60 : 740 }); }
    }
    for (const q of S.pteros) {
      q.t += dt;
      const speed = 225 + Math.min(70, g.level * 5), ty = p && S.safe <= 0 ? p.y - 4 : 250;
      q.x += q.dir * speed * dt; q.vy += clamp((ty - q.y) * 2.4 - q.vy * 2.2, -260, 260) * dt; q.y = clamp(q.y + q.vy * dt, 50, 490);
      if (q.x < -60 || q.x > 860) { q.laps++; if (q.laps > 2 || !busy) q.dead = true; else { q.dir = -q.dir; q.x = q.dir > 0 ? -55 : 855; g.audio.play('shriek', { x: q.dir > 0 ? 60 : 740, vol: 0.6 }); } }
      if (!p || !S.p || q.dead) continue;
      const mx = q.x + q.dir * 34, dx = p.x - mx, ahead = (p.x - q.x) * q.dir;
      if (Math.abs(p.x - q.x) < 54 && Math.abs(p.y - q.y) < 27) {
        // only one way through: face it, with the lance level with the open mouth
        if (p.face === -q.dir && ahead > 0 && Math.abs(p.y - 6 - q.y) < 14) {
          q.dead = true; g.medal('ptero'); chain(g, S); points(g, S, 1000, mx, q.y, VIOLET); g.fx.explode(q.x, q.y, { color: VIOLET, scale: 2 }); g.fx.hitstop(0.12); g.fx.shake(8, 0.3); g.audio.play('bigExplode', { x: q.x }); g.audio.play('shriek', { x: q.x, rate: 0.6 }); p.vx = -p.face * 80;
        } else if (Math.abs(dx) < 62 && Math.abs(p.y - q.y) < 22) fall(g, S, 'ptero');
      }
    }
    S.pteros = S.pteros.filter((q) => !q.dead);
  }

  // ---- Remix: weather, balloons, mounts -------------------------------------------------------------------------
  function updateRemix(g, S, dt) {
    const p = S.p, r = g.rng('sky' + g.level);
    S.gemT -= dt;
    S.gust = 0; S.gustNext = 0;
    if (S.sky.wind) { const k = mod(S.t, 7), dir = Math.floor(S.t / 7) % 2 ? -1 : 1; S.gustNext = dir * (k > 3 ? 1 : 0); S.gust = k > 4 ? dir * 150 * Math.min(1, (k - 4) * 2, (7 - k) * 2) : 0; if (k > 4 && k - dt <= 4) g.audio.play('wind'); }
    if (S.sky.bolts && S.banner.t <= 0) {
      if ((S.boltT -= dt) <= 0) { S.boltT = Math.max(1.6, 3.2 - g.level * 0.05); S.bolts.push({ x: p && r() < 0.6 ? clamp(p.x + p.vx * 0.5 + (r() - 0.5) * 120, 30, 770) : 40 + r() * 720, t: 1.1 }); g.audio.play('tell', { x: S.bolts[S.bolts.length - 1].x }); }
    }
    for (const b of S.bolts) {
      const was = b.t; b.t -= dt;
      if (was > 0 && b.t <= 0) { b.y = S.lava; S.ledges.forEach((L) => { if (!L.gone && b.x > L.x0 && b.x < L.x1) b.y = Math.min(b.y, L.y); }); g.audio.play('thunder', { x: b.x }); g.fx.flash(WHITE, 0.2); g.fx.shake(7, 0.25); g.fx.burst(b.x, b.y, { color: [WHITE, CYAN], count: 18, speed: 220, streak: true }); S.riders.forEach((e) => { if (!e.dead && Math.abs(e.x - b.x) < 24 && e.y < b.y) unseat(g, S, e, 'bolt'); }); if (p && Math.abs(p.x - b.x) < 24 && p.y < b.y) fall(g, S, 'bolt'); }
    }
    S.bolts = S.bolts.filter((b) => b.t > -0.2);
    for (const b of S.balloons) {
      b.x = mod(b.x + (b.vx + S.gust * 0.3) * dt + 30, 860) - 30; b.y += Math.sin(S.t * 0.9 + b.ph) * 16 * dt; b.k -= dt;
      if (b.k <= 0) { b.k = 3.4; S.bombs.push({ x: b.x, y: b.y + 26, vy: 20, t: 3 }); g.audio.play('drop', { x: b.x }); }
      if (S.p && Math.abs(gapX(S.p.x, b.x)) < 30 && Math.abs(S.p.y - b.y) < 36) {
        if (S.p.dash > 0 || S.p.y < b.y - 4) { b.dead = true; chain(g, S); points(g, S, 400, b.x, b.y, PINK); g.fx.explode(b.x, b.y, { color: PINK, scale: 1.2 }); g.audio.play('pop', { x: b.x }); S.p.vy = -190; S.p.on = -1; } else { S.p.vx = (gapX(b.x, S.p.x) > 0 ? 1 : -1) * 170; S.p.vy = 60; g.audio.play('bounce', { x: b.x }); }
      }
    }
    S.balloons = S.balloons.filter((b) => !b.dead);
    for (const b of S.bombs) {
      const py = b.y; b.t -= dt; b.vy = Math.min(260, b.vy + 260 * dt); b.y += b.vy * dt;
      for (const L of S.ledges) if (!L.gone && b.x > L.x0 && b.x < L.x1 && py + 7 <= L.y + 2 && b.y + 7 >= L.y) { b.y = L.y - 7; b.vy = 0; b.L = L; }
      if (b.y > S.lava) b.dead = true;
      const hot = S.p && Math.hypot(gapX(S.p.x, b.x), S.p.y - b.y);
      if (b.t <= 0 || (hot && hot < 20 && b.t < 2.4)) { b.dead = true; g.fx.explode(b.x, b.y, { color: ORANGE, scale: 1.5 }); g.audio.play('explode', { x: b.x }); if (hot && hot < 48) fall(g, S, 'bomb'); S.riders.forEach((e) => { if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < 48) unseat(g, S, e, 'bomb'); }); if (b.L && b.L.soft) crumble(g, S, b.L); }
    }
    S.bombs = S.bombs.filter((b) => !b.dead);
    for (const q of S.gems) {
      q.t -= dt; q.vy = Math.min(46, q.vy + 90 * dt); q.y += q.vy * dt; if (q.y > 480) q.y = 480; if (q.t <= 0) q.dead = true;
      if (S.p && Math.hypot(gapX(S.p.x, q.x), S.p.y - q.y) < 34) { q.dead = true; S.mount = q.kind; S.mountT = 24; g.audio.play('powerup', { x: q.x }); g.fx.ring(q.x, q.y, { color: q.kind === 'crane' ? CYAN : ORANGE, r: 80 }); g.fx.text(S.p.x, S.p.y - 40, q.kind === 'crane' ? 'STORM CRANE: FAST AND FLOATY' : 'PHOENIX: LAVA IS FINE', { color: q.kind === 'crane' ? CYAN : ORANGE, size: 9, life: 1.7 }); }
    }
    S.gems = S.gems.filter((q) => !q.dead);
    for (const L of S.ledges) if (L.soft) { if (L.gone) { if ((L.back -= dt) <= 0) L.gone = false; } else if (!(S.p && S.ledges[S.p.on] === L)) L.crack = Math.max(0, L.crack - dt * 0.5); }
  }

  // ---- the dragon --------------------------------------------------------------------------------------------------
  // It obeys the house rule too: come at the head from above and you win.
  function newDragon(n) { return { side: 1, bx: 725, x: 725, y: 660, hp: 18 + (n - 1) * 3, max: 18 + (n - 1) * 3, n: n, act: 'rise', k: 1.6, hot: 0, hurt: 0, tx: 0, ty: 0, turn: 0, face: -1, dying: 0 }; }
  function updateDragon(g, S, dt) {
    const d = S.dragon, p = S.p, r = g.rng('dragon' + g.level), phase = d.hp > d.max * 2 / 3 ? 0 : d.hp > d.max / 3 ? 1 : 2, rage = 1 + phase * 0.14 + (d.n - 1) * 0.08;
    if (S.banner.t > 1) return;
    d.hot = Math.max(0, d.hot - dt); d.hurt = Math.max(0, d.hurt - dt); d.k -= dt * rage;
    const to = (x, y, sp) => { const dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy) || 1, s = Math.min(l, sp * dt); d.x += dx / l * s; d.y += dy / l * s; return l < sp * dt + 2; };
    if (d.dying > 0) {
      const was = Math.floor(d.dying * 6); d.dying -= dt; d.y += 40 * dt; d.x += Math.sin(S.clock * 30) * 60 * dt;
      if (Math.floor(d.dying * 6) !== was) { const k = Math.random(); g.fx.explode(d.bx + (d.x - d.bx) * k, 580 + (d.y - 580) * k, { color: pick([RED, ORANGE, GOLD], Math.random), scale: 1.5 }); g.audio.play('explode', { x: d.x, rate: 0.7 + Math.random() * 0.4 }); }
      if (d.dying <= 0) { g.medal('boss'); g.addScore(8000 * d.n); g.fx.text(400, 230, 8000 * d.n, { size: 18, life: 2 }); g.fx.explode(d.x, d.y, { color: ORANGE, scale: 4 }); g.fx.ring(d.x, d.y, { color: WHITE, r: 400, life: 1, width: 8 }); g.fx.shake(16, 0.9); g.audio.play('bigExplode'); S.gems.push({ kind: 'phoenix', x: 400, y: 160, vy: 0, t: 14, dead: false }); S.dragon = null; }
      return;
    }
    const want = phase === 2 ? 508 : LAVA; // in the last act the lava comes up over the floor
    S.lava += clamp(want - S.lava, -9 * dt, 30 * dt);
    if (p) d.face = p.x < d.x ? -1 : 1;
    if (d.act === 'rise') { if (to(d.bx - d.side * 70, 330, 260) && d.k <= 0) { d.act = 'sway'; d.k = 1.4; } } else if (d.act === 'sway') {
      const away = d.side * -1, tx = p ? clamp(p.x - away * 210, Math.min(d.bx, d.bx + away * 360), Math.max(d.bx, d.bx + away * 360)) : d.bx + away * 120, ty = p ? clamp(p.y + 14, 130, 440) : 300;
      to(tx + Math.sin(S.t * 1.7) * 26, ty + Math.sin(S.t * 2.3) * 22, 150);
      if (d.k <= 0) { const list = [['bite', 'bite', 'fire'], ['fire', 'bite', 'embers'], ['embers', 'bite', 'fire', 'bite']][phase]; d.next = list[d.turn++ % list.length]; d.act = 'tell'; d.k = d.next === 'bite' ? 0.85 : 1; if (d.next === 'embers') d.k = 0.7; g.audio.play(d.next === 'bite' ? 'growl' : 'inhale', { x: d.x }); }
    } else if (d.act === 'tell') {
      if (d.next === 'bite') { to(d.x - d.face * 60, d.y - 20, 70); if (d.k > 0.25 && p) { d.tx = p.x; d.ty = p.y + 6; } } else if (p && d.k > 0.35) to(d.x, clamp(p.y + 4, 130, 450), 120);
      if (d.k <= 0) { d.act = d.next; d.k = d.next === 'bite' ? 0.55 : d.next === 'fire' ? 1.25 : 0.9; d.dir = d.face; g.audio.play(d.next === 'bite' ? 'chomp' : 'breath', { x: d.x }); g.fx.shake(5, 0.3); }
    } else if (d.act === 'bite') { if (to(d.tx, d.ty, 620) || d.k <= 0) { d.act = 'rest'; d.k = 1.7; } } else if (d.act === 'fire') {
      d.face = d.dir;
      if (p && (p.x - d.x) * d.dir > 30 && Math.abs(p.y - d.y - 4) < 16 + Math.abs(p.x - d.x) * 0.05 && d.k < 1.15) fall(g, S, 'fire');
      if (d.k <= 0) { d.act = 'rest'; d.k = 1.6; }
    } else if (d.act === 'embers') {
      if (Math.floor(d.k * 7) !== Math.floor((d.k + dt * rage) * 7)) S.embers.push({ x: 40 + r() * 720, y: -20, t: 1.0 });
      if (d.k <= 0) { d.act = 'rest'; d.k = 1.3; }
    } else if (d.act === 'rest') { d.y += Math.sin(S.clock * 7) * 10 * dt; if (d.k <= 0) { d.act = 'sway'; d.k = 1.5 - phase * 0.3; } } else if (d.act === 'dive') { if (to(d.bx, 680, 330) && d.k <= 0) { d.side = -d.side; d.bx = d.side > 0 ? 725 : 75; d.x = d.bx; d.act = 'rise'; d.k = 0.8; g.audio.play('roar', { x: d.bx }); } }
    for (const e of S.embers) { e.t -= dt; if (e.t < 0) { e.y += 330 * dt; if (p && S.p && Math.abs(p.x - e.x) < 20 && Math.abs(p.y - e.y) < 24) { e.dead = true; fall(g, S, 'ember'); } for (const L of S.ledges) if (!L.gone && e.x > L.x0 && e.x < L.x1 && e.y > L.y - 6 && e.y < L.y + 16) e.dead = true; if (e.y > S.lava) e.dead = true; if (e.dead) g.fx.burst(e.x, e.y, { color: [ORANGE, RED], count: 9, speed: 120 }); } }
    S.embers = S.embers.filter((e) => !e.dead);
    if (!S.p || d.y > 540 || d.act === 'dive') return;
    const dx = S.p.x - d.x, dy = S.p.y - d.y;
    if (Math.abs(dx) > 56 || Math.abs(dy) > 44) return;
    const lance = S.p.dash > 0 && d.act === 'rest';
    if (dy < -14 || lance) {
      S.p.vy = -RISE; S.p.on = -1; S.p.dash = 0; S.p.vx += Math.sign(dx) * 60;
      if (d.hurt > 0) return;
      const n = d.act === 'rest' ? 2 : 1; d.hp -= n; d.hurt = 0.9; d.hot = 0.14; S.safe = Math.max(S.safe, 0.6); chain(g, S); points(g, S, 500 * n, d.x, d.y - 40);
      g.audio.play('hit', { x: d.x, rate: 0.7 }); g.audio.play('unseat', { x: d.x }); g.fx.hitstop(0.09); g.fx.shake(8, 0.25); g.fx.burst(d.x, d.y - 20, { color: [GOLD, RED], count: 18, speed: 200, streak: true });
      const now = d.hp > d.max * 2 / 3 ? 0 : d.hp > d.max / 3 ? 1 : 2;
      if (d.hp <= 0) { d.dying = 2.6; S.embers = []; g.fx.hitstop(0.15); g.music.stop(); } else if (now !== phase) { d.act = 'dive'; d.k = 1.4; g.audio.play('roar', { x: d.x }); S.banner = { t: 0.99, a: now === 1 ? 'IT GOES UNDER' : 'THE LAVA IS RISING', b: '' }; }
    } else if (d.act === 'bite' || (d.act === 'fire' && dx * d.dir > 0)) fall(g, S, 'dragon');
    else { S.p.vx = (Math.sign(dx) || 1) * 220; S.p.vy = Math.min(S.p.vy, 40); }
  }

  // ---- autopilot: try a dozen things, keep the best ---------------------------------------------------------------------
  function goalFor(g, S) {
    const p = S.p;
    let best = { x: 400, y: 250 }, low = 1e9;
    const see = (x, y, w) => { const d = Math.hypot(gapX(p.x, x), (p.y - y) * 1.2) + w; if (d < low) { low = d; best = { x: x, y: y }; } };
    const crowd = (x, y) => S.riders.reduce((n, e) => n + (e.born <= 0 && Math.abs(gapX(e.x, x)) < 110 && e.y < y - 8 && e.y > y - 130 ? 70 : 0), 0);
    if (S.dragon && S.dragon.dying <= 0) { const d = S.dragon; if (d.y < 520 && d.act !== 'dive') return { x: d.x, y: d.y - 74 + (Math.abs(gapX(p.x, d.x)) < 34 ? 60 : 0) }; return { x: 400, y: 200 }; }
    for (const e of S.eggs) see(e.x, e.y - 14, -90 + crowd(e.x, e.y));
    for (const e of S.riders) see(e.x + e.vx * 0.3, e.y - 38, (e.born > 0 ? 200 : 0) + (e.kind === 'lancer' ? 40 : 0) + crowd(e.x, e.y - 30));
    for (const q of S.gems) see(q.x, q.y, -60);
    for (const b of S.balloons) see(b.x, b.y - 40, 160);
    return best;
  }
  function think(g, S) {
    const goal = goalFor(g, S), T = 0.055, N = 17, tn = tune(S), foes = S.riders.filter((e) => e.born < 0.3);
    let top = -1e9, best = { dx: 0, beat: 0 };
    for (const dx of [-1, 0, 1]) for (const beat of [0, 99, 2, 4]) { // never, once now, fast, slow
      const b = Object.assign({}, S.p), gone = {}; let s = 0;
      for (let k = 1; k <= N; k++) {
        const t = k * T;
        fly(S, b, { dx: dx, flap: beat > 0 && (beat === 99 ? k === 1 : k % beat === 1) }, T, tn);
        const fade = 1 - t * 0.55;
        if (b.y > S.lava - (S.mount === 'phoenix' ? 0 : 52)) { s -= 2600 * fade; if (b.y > S.lava - 14) break; }
        if (S.safe < t) {
          for (let i = 0; i < foes.length; i++) {
            const e = foes[i]; if (gone[i]) continue;
            const ex = gapX(b.x, e.x + (e.act === 'aim' ? 0 : e.vx) * t), dy = b.y - (e.y + clamp(e.vy, -120, 160) * Math.min(t, 0.3)), wide = e.act === 'aim' && ex * e.face < 0 ? 200 : 33;
            if (Math.abs(ex) > wide || Math.abs(dy) > 40) continue;
            if (dy < -EVEN - 5) { if (wide < 50) { gone[i] = 1; s += 420 * fade; } } else { s -= (dy > EVEN - 2 || e.act ? 2400 : 300) * fade; gone[i] = 1; }
          }
          for (const q of S.pteros) { const qx = q.x + q.dir * 250 * t; if (Math.abs(b.x - qx) < 74 && Math.abs(b.y - q.y - q.vy * t * 0.5) < 34) { if (dx === -q.dir && Math.abs(b.y - 6 - q.y - q.vy * t * 0.5) < 9 && (b.x - qx) * q.dir > 0) s += 60; else s -= 420 * fade; } }
          for (const q of S.bolts) if (Math.abs(b.x - q.x) < 34 && Math.abs(t - q.t) < 0.12) s -= 1800;
          for (const q of S.bombs) if (Math.hypot(b.x - q.x, b.y - q.y - q.vy * t) < 56) s -= 260 * fade;
          for (const e of S.embers) if (Math.abs(b.x - e.x) < 28 && Math.abs(b.y - (e.y + 330 * Math.max(0, t - Math.max(0, e.t)))) < 40) s -= 500 * fade;
          const d = S.dragon;
          if (d && d.dying <= 0) {
            const x = b.x - d.x, y = b.y - d.y, biting = d.act === 'bite' || (d.act === 'tell' && d.next === 'bite'), fire = d.act === 'fire' || (d.act === 'tell' && d.next === 'fire');
            if (fire && x * d.face > 10 && Math.abs(y) < 34 + Math.abs(x) * 0.05) s -= 330 * fade;
            if (biting && Math.hypot(b.x - d.tx, b.y - d.ty) < 62 && b.y > d.ty - 26) s -= 260 * fade;
            if (Math.abs(x) < 58 && Math.abs(y) < 46) { if (y < -16) { s += d.hurt > t ? 0 : 500; break; } s -= biting || fire ? 1500 : 160; }
          }
        }
      }
      s -= Math.hypot(gapX(b.x, goal.x), (b.y - goal.y) * 1.25) * 1.1;
      if (S.hand && !S.hand.who && Math.abs(b.x - S.hand.x) < 30) s -= Math.max(0, b.y - S.lava + 110) * 8;
      if (s > top) { top = s; best = { dx: dx, beat: beat }; }
    }
    return best;
  }
  function autopilot(g, out) {
    const S = g.state, p = S.p;
    if (!p) return;
    const beat = Math.floor(g.time * 11) % 2 === 0;
    if (S.hand && S.hand.who === p) { out.a = beat; return; }
    if (!S.plan || S.clock - S.planAt > 0.055 || S.clock < S.planAt) { S.plan = think(g, S); S.planAt = S.clock; S.planned = S.plan.beat > 0; }
    out.left = S.plan.dx < 0; out.right = S.plan.dx > 0;
    if (S.planned && S.clock - (S.flapped || 0) > 0.09) { out.a = true; S.planned = false; S.flapped = S.clock; }
    if (S.flapped > S.clock) S.flapped = 0;
    if (g.rules === 'remix' && S.charge >= 0.5 && p.dash <= 0) {
      const foe = S.riders.find((e) => e.born <= 0 && Math.abs(e.y - p.y) < 13 && gapX(p.x, e.x) * p.face > 30 && gapX(p.x, e.x) * p.face < 130), d = S.dragon;
      out.b = !!foe || !!(d && d.act === 'rest' && Math.abs(d.y - p.y) < 22 && (d.x - p.x) * p.face > 40 && (d.x - p.x) * p.face < 170);
    }
  }

  // ---- drawing --------------------------------------------------------------------------------------------------------------
  function backdrop(g, S) {
    const q = S.sky, id = SKIES.findIndex((k) => k.c === q.c);
    return g.draw.layer('joust-sky' + id, W * 2, H * 2, (c) => {
      c.scale(2, 2);
      const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, q.c[0]); v.addColorStop(1, q.c[1]); c.fillStyle = v; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { c.globalAlpha = 0.15 + Math.random() * 0.4; c.fillStyle = WHITE; c.fillRect(Math.random() * W, Math.random() * 330, 1.3, 1.3); }
      c.globalAlpha = 1;
      const m = c.createRadialGradient(600, 110, 20, 600, 110, 170); m.addColorStop(0, 'rgba(255,220,200,.25)'); m.addColorStop(1, 'rgba(255,220,200,0)'); c.fillStyle = m; c.fillRect(400, 0, 400, 300);
      c.fillStyle = '#6a5a78'; c.beginPath(); c.arc(600, 110, 36, 0, TAU); c.fill(); c.fillStyle = '#5a4a68'; [[588, 100, 8], [612, 122, 6], [606, 92, 4]].forEach((o) => { c.beginPath(); c.arc(o[0], o[1], o[2], 0, TAU); c.fill(); });
      const ridge = (y, amp, col, step) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); let h = y; for (let x = 0; x <= W + step; x += step) { h = y + (Math.random() - 0.5) * amp; c.lineTo(x, h); } c.lineTo(W, H); c.fill(); };
      c.globalAlpha = 0.55; ridge(330, 150, '#1c1032', 62); c.globalAlpha = 0.75; ridge(420, 120, '#150a26', 44);
      c.fillStyle = '#10081e'; // a castle nobody has paid the taxes on
      [[90, 300, 34, 200], [130, 340, 70, 160], [206, 280, 30, 220]].forEach((t) => { c.fillRect(t[0], t[1], t[2], t[3]); for (let x = t[0] - 3; x < t[0] + t[2]; x += 9) c.fillRect(x, t[1] - 7, 5, 8); });
      c.beginPath(); c.moveTo(202, 274); c.lineTo(221, 236); c.lineTo(240, 274); c.fill();
      c.fillStyle = '#c88a3a'; c.globalAlpha = 0.6; [[102, 330], [150, 372], [174, 372], [217, 306], [102, 372]].forEach((w) => c.fillRect(w[0], w[1], 5, 9));
      c.globalAlpha = 1; ridge(520, 70, '#0c0618', 36);
      const lo = c.createLinearGradient(0, 380, 0, H); lo.addColorStop(0, 'rgba(255,90,20,0)'); lo.addColorStop(1, 'rgba(255,90,20,.3)'); c.fillStyle = lo; c.fillRect(0, 380, W, 220);
    });
  }
  const deep = (i) => (LEDGES[i][3] ? 20 : i === 7 ? 90 : 52);
  function rock(g, S, i) {
    const L = LEDGES[i], w = L[1] - L[0], rc = S.sky.rock, h = deep(i), id = SKIES.findIndex((k) => k.rock === rc);
    return g.draw.layer('joust-rock' + i + '-' + id, (w + 8) * 2, h * 2, (c) => {
      c.scale(2, 2); c.translate(4, 0);
      if (L[3]) { for (let x = 0; x < w; x += 15) { c.fillStyle = '#3a2414'; c.fillRect(x, 2, 14, 11); c.fillStyle = '#9a6a3a'; c.fillRect(x, 1, 13, 4); c.fillStyle = '#c08a4a'; c.fillRect(x, 1, 13, 1.3); } c.fillStyle = '#5a3a20'; c.fillRect(0, 13, w, 3); return; }
      const low = []; for (let x = 0; x <= w; x += 10) { const k = Math.sin(x / w * Math.PI); low.push([x, 13 + k * (h - 22) * (0.55 + Math.random() * 0.45)]); }
      const shape = () => { c.beginPath(); c.moveTo(0, 2); c.lineTo(w, 2); for (let n = low.length - 1; n >= 0; n--) c.lineTo(low[n][0], low[n][1]); c.closePath(); };
      shape(); c.fillStyle = rc[2]; c.fill(); c.save(); shape(); c.clip();
      for (let n = 0; n < w * h / 60; n++) { c.fillStyle = Math.random() < 0.5 ? rc[0] : '#0c0814'; c.globalAlpha = 0.25 + Math.random() * 0.3; c.fillRect(Math.random() * w, 6 + Math.random() * h, 4 + Math.random() * 12, 2 + Math.random() * 4); }
      c.globalAlpha = 1; c.fillStyle = rc[0]; c.fillRect(0, 0, w, 9); c.restore();
      c.fillStyle = rc[1]; c.fillRect(0, 0, w, 3.4); for (let x = 3; x < w - 6; x += 7 + Math.random() * 9) c.fillRect(x, 3, 4, 1.5 + Math.random() * 3);
      if (LEDGES[i][2] !== 182 && i !== 6 && i !== 5) { const px = PADS.find((p) => p[1] === L[2]); if (px) { c.fillStyle = '#1a1028'; c.fillRect(px[0] - L[0] - 26, 1, 52, 5); c.fillStyle = CYAN; c.fillRect(px[0] - L[0] - 24, 2, 48, 1.6); } }
    });
  }
  function drawArena(g, ctx, S) {
    ctx.save(); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(backdrop(g, S), 0, 0, W, H);
    if (S.sky.wind) { const v = S.gust || S.gustNext * 40; if (v) { ctx.strokeStyle = 'rgba(190,240,255,' + (S.gust ? 0.4 : 0.18) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = mod(i * 97 + S.clock * v * 5, W + 80) - 40, y = 40 + (i * 61) % 480; ctx.moveTo(x, y); ctx.lineTo(x - Math.sign(v) * (S.gust ? 46 : 20), y + 2); } ctx.stroke(); } }
    if (S.sky.ice) { ctx.fillStyle = 'rgba(230,244,255,.6)'; for (let i = 0; i < 60; i++) { const y = mod(i * 47 + S.clock * (24 + i % 5 * 9), 560), x = mod(i * 83 + Math.sin(S.clock + i) * 18, W); ctx.fillRect(x, y, 2 + i % 2, 2 + i % 2); } }
    S.ledges.forEach((L, i) => {
      if (L.gone && !(L.back > 0 && L.back < 1.2)) return;
      const im = rock(g, S, i), w = L.x1 - L.x0, sh = L.crack > 0.15 ? (Math.random() - 0.5) * L.crack * 4 : 0;
      if (L.gone) ctx.globalAlpha = 0.25 + 0.25 * (Math.floor(S.clock * 10) % 2);
      if (L.burn > 0 && L.burn < 1) { const cut = w * L.burn, left = L.x0 < 0; ctx.save(); ctx.beginPath(); ctx.rect(left ? L.x0 : L.x0 + cut, L.y - 4, w - cut, 30); ctx.clip(); ctx.drawImage(im, L.x0 - 4, L.y, w + 8, deep(i)); ctx.restore(); const fx = left ? L.x1 - cut : L.x0 + cut; for (let n = 0; n < 5; n++) g.draw.halo(ctx, fx + (Math.random() - 0.5) * 18, L.y - n * 6, 18 - n * 2, n < 2 ? GOLD : ORANGE, 0.8); } else ctx.drawImage(im, L.x0 - 4 + sh, L.y, w + 8, deep(i));
      ctx.globalAlpha = 1;
      if (L.soft && !L.gone) { ctx.strokeStyle = L.crack > 0.5 ? RED : '#120a1c'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = L.x0 + 22; x < L.x1; x += 38) { ctx.moveTo(x, L.y); ctx.lineTo(x + 5, L.y + 6); ctx.lineTo(x - 2, L.y + 11 + L.crack * 9); } ctx.stroke(); }
    });
    ctx.restore();
  }
  function drawLava(g, ctx, S) {
    const y = S.lava, t = S.clock;
    ctx.fillStyle = '#7a1208'; ctx.fillRect(0, y + 3, W, H - y);
    ctx.fillStyle = '#c8300c'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + 3 + Math.sin(x * 0.03 + t * 1.9) * 3); ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = '#e85a14'; for (let i = 0; i < 16; i++) { const x = mod(i * 71 + t * 14 * (i % 2 ? 1 : -1), W + 60) - 30; ctx.fillRect(x, y + 11 + (i * 7) % 24, 34, 2.5); }
    ctx.strokeStyle = '#ffd050'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = 0; x <= W; x += 20) { const v = y + 3 + Math.sin(x * 0.03 + t * 1.9) * 3; if (x) ctx.lineTo(x, v); else ctx.moveTo(x, v); } ctx.stroke();
    for (let i = 0; i < 9; i++) { const k = mod(t * 0.5 + i * 0.37, 1), x = mod(i * 211 + Math.floor(t * 0.5 + i * 0.37) * 97, W); ctx.fillStyle = '#ffd050'; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x, y + 4 - k * 5, 2 + k * 5, 0, TAU); ctx.fill(); g.draw.halo(ctx, x, y - k * 60, 7, ORANGE, 0.5); ctx.globalAlpha = 1; }
    for (let x = 0; x <= W; x += 100) g.draw.halo(ctx, x, y + 14, 86, '#ff4a10', 0.3);
  }
  const pose = (b) => (b.on >= 0 ? (Math.abs(b.vx) < 12 ? 0 : [1, 2, 0, 2][Math.floor(b.pace / 15) % 4]) : b.wing > 0 ? 4 : 3);
  function drawBody(g, ctx, name, b, o) {
    for (const x of b.x < 30 ? [b.x, b.x + 840] : b.x > 770 ? [b.x, b.x - 840] : [b.x]) g.sprites.draw(ctx, name + (b.face < 0 ? 'L' : ''), x, b.y - 1, o);
  }
  function drawArrive(g, ctx, x, y, k, color) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = color; for (let i = 0; i < 9; i++) { const q = mod(k * 3 + i * 0.11, 1); ctx.globalAlpha = 1 - q; ctx.fillRect(x - 24 + i * 6, y + 20 - q * 54, 3, 10); } ctx.restore(); g.draw.halo(ctx, x, y, 44, color, 0.5); }
  function drawDragon(g, ctx, S) {
    const d = S.dragon, sp = g.sprites, phase = d.hp > d.max / 3 ? 'dragon' : 'rage', side = d.face < 0 ? 'L' : '', bx = d.bx, by = S.lava + 24, mx = bx + (d.x - bx) * 0.2 - d.side * -40, my = Math.min(d.y - 60, 330);
    for (let i = 0; i <= 23; i++) { // a neck, one scale at a time
      const k = i / 24, a = 1 - k, x = a * a * bx + 2 * a * k * mx + k * k * (d.x - d.face * 34), y = a * a * by + 2 * a * k * my + k * k * (d.y + 8) + Math.sin(S.t * 3 + i * 0.4) * 5, r = 28 - i * 0.55;
      ctx.fillStyle = phase === 'rage' ? '#3a1080' : '#7a1024'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = phase === 'rage' ? '#7a2ae0' : '#d8283a'; ctx.beginPath(); ctx.arc(x, y - 3, r - 5, 0, TAU); ctx.fill();
      ctx.fillStyle = phase === 'rage' ? '#3a1080' : '#8a1228'; ctx.beginPath(); ctx.arc(x - d.side * 5, y - 7, r * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = phase === 'rage' ? '#ff8ad8' : '#ffb050'; ctx.fillRect(x - d.side * -(r - 4) - 4, y - 5, 9, 8);
    }
    g.draw.halo(ctx, d.x, d.y, 100, phase === 'rage' ? VIOLET : RED, 0.3);
    if (d.act === 'fire') {
      const L = d.dir > 0 ? W + 20 - d.x : d.x + 20, on = clamp((1.25 - d.k) * 5, 0, 1); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { const k = mod(i / 26 + S.clock * 2.4, 1), x = d.x + d.dir * (44 + k * L * on); g.draw.halo(ctx, x, d.y + 6 + Math.sin(i * 9 + S.clock * 20) * (3 + k * 14), 18 + k * 26, k < 0.4 ? GOLD : k < 0.75 ? ORANGE : RED, 0.8); }
      ctx.fillStyle = '#fff2b0'; ctx.globalAlpha = 0.8; ctx.fillRect(d.dir > 0 ? d.x + 44 : d.x - 44 - L * 0.4 * on, d.y + 3, L * 0.4 * on, 6); ctx.restore();
    }
    const open = d.act === 'bite' || d.act === 'fire' || d.act === 'embers' || d.act === 'tell' || d.dying > 0;
    sp.draw(ctx, phase + side, d.x, d.y, { frame: open ? 1 : 0, hot: d.hot > 0, rot: d.act === 'rest' ? d.face * 0.16 : d.act === 'embers' ? -d.face * 0.5 : 0 });
    if (d.act === 'tell') {
      const blink = Math.floor(S.clock * 14) % 2; g.draw.halo(ctx, d.x + d.face * 40, d.y + 6, 30 + (1 - d.k) * 30, d.next === 'bite' ? RED : ORANGE, 0.9);
      ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.5 * blink;
      if (d.next === 'bite') { ctx.beginPath(); ctx.arc(d.tx, d.ty, 26, 0, TAU); ctx.moveTo(d.tx - 34, d.ty); ctx.lineTo(d.tx + 34, d.ty); ctx.moveTo(d.tx, d.ty - 34); ctx.lineTo(d.tx, d.ty + 34); ctx.stroke(); } else if (d.next === 'fire') { ctx.setLineDash([12, 10]); ctx.beginPath(); [-1, 1].forEach((s) => { ctx.moveTo(d.x + d.face * 46, d.y + 4 + s * 18); ctx.lineTo(d.face > 0 ? W : 0, d.y + 4 + s * 42); }); ctx.stroke(); ctx.setLineDash([]); }
      ctx.globalAlpha = 1;
    }
    if (d.act === 'rest' && d.dying <= 0) { ctx.fillStyle = GOLD; const y = d.y - 48 - Math.abs(Math.sin(S.clock * 6)) * 8; ctx.beginPath(); ctx.moveTo(d.x - 10, y - 10); ctx.lineTo(d.x + 10, y - 10); ctx.lineTo(d.x, y + 3); ctx.fill(); }
  }

  // ---- boot --------------------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'knight-flyer',
    hud: ['lives', 'level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right'], 'Lean and run'], ['a', 'Flap'], ['b', 'Lance charge', 'remix']],
    sounds: {
      flap: [['noise', 900, 'lowpass', 0, 0.07, 0.17], ['triangle', 210, 340, 0, 0.06, 0.1]],
      land: [['triangle', 130, 80, 0, 0.05, 0.12]],
      step: [['square', 330, 220, 0, 0.02, 0.035]],
      tap: [['sine', 900, 700, 0, 0.04, 0.09]],
      clang: [['square', 1650, 1320, 0, 0.07, 0.07], ['triangle', 2400, 2100, 0, 0.16, 0.1], ['noise', 3200, 'highpass', 0, 0.04, 0.09]],
      unseat: [['square', 520, 130, 0, 0.13, 0.13], ['triangle', 1300, 500, 0.02, 0.12, 0.12]],
      egg: [['sine', 620, 940, 0, 0.08, 0.2], ['sine', 940, 1240, 0.08, 0.1, 0.18]],
      hatch: [['noise', 2600, 'bandpass', 0, 0.09, 0.2], ['square', 220, 440, 0.06, 0.12, 0.09], ['square', 330, 660, 0.18, 0.14, 0.09]],
      arrive: [['sine', 260, 1040, 0, 0.45, 0.1], ['sine', 390, 1560, 0.05, 0.4, 0.06]],
      shriek: [['sawtooth', 1500, 760, 0, 0.5, 0.09], ['sawtooth', 1580, 700, 0.02, 0.5, 0.08]],
      charge: [['sawtooth', 160, 760, 0, 0.24, 0.12], ['noise', 1400, 'bandpass', 0, 0.26, 0.2]],
      tell: [['square', 880, 880, 0, 0.05, 0.07], ['square', 1175, 1175, 0.09, 0.05, 0.07], ['square', 1480, 1480, 0.18, 0.08, 0.07]],
      grab: [['sawtooth', 120, 60, 0, 0.35, 0.18], ['noise', 500, 'lowpass', 0, 0.3, 0.25]],
      ignite: [['noise', 1100, 'bandpass', 0, 0.4, 0.25], ['sawtooth', 90, 180, 0, 0.3, 0.08]],
      crumble: [['noise', 420, 'lowpass', 0, 0.6, 0.36], ['triangle', 110, 40, 0, 0.5, 0.2]],
      wind: [['noise', 700, 'bandpass', 0, 2.4, 0.14]],
      thunder: [['noise', 360, 'lowpass', 0, 1.1, 0.42], ['noise', 5000, 'highpass', 0, 0.07, 0.2]],
      drop: [['sine', 1100, 320, 0, 0.5, 0.07]],
      pop: [['noise', 3000, 'lowpass', 0, 0.06, 0.4], ['sine', 900, 200, 0, 0.12, 0.2]],
      growl: [['sawtooth', 72, 52, 0, 0.7, 0.18], ['noise', 280, 'lowpass', 0, 0.6, 0.2]],
      inhale: [['noise', 600, 'bandpass', 0, 0.5, 0.12], ['noise', 1400, 'bandpass', 0.4, 0.5, 0.2]],
      breath: [['noise', 800, 'lowpass', 0, 1.2, 0.42], ['sawtooth', 60, 90, 0, 1.1, 0.12]],
      chomp: [['noise', 1200, 'lowpass', 0, 0.16, 0.42], ['square', 130, 40, 0, 0.2, 0.22]],
      roar: [['sawtooth', 170, 42, 0, 1, 0.22], ['noise', 520, 'lowpass', 0, 0.9, 0.28]]
    },
    music: {
      stage: { bpm: 116, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'D2 . . D3 . . A2 . D2 . . D3 . . A2 . C2 . . C3 . . G2 . Bb2 . . F3 . A2 . E3' },
        { drums: 'k.....s.k..k..s.', vol: 0.7 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'D4 - - A4 - - F4 G4 A4 - - - . . . . C5 - - G4 - - E4 F4 G4 - - F4 E4 - C4 - D4 - - A4 - - D5 - F5 - E5 - D5 - C5 - Bb4 - - D5 - - F5 - E5 - - - A4 - - -' },
        { wave: 'square', vol: 0.014, min: 0.35, notes: 'D5 A4 F4 A4 D5 A4 F4 A4 C5 G4 E4 G4 Bb4 F4 A4 E4' },
        { drums: 'h.hhh.hhh.hhh.hh', vol: 0.6, min: 0.45 }] },
      storm: { bpm: 134, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'G2 G2 D3 G2 . G2 D3 F3 Eb2 Eb2 Bb2 Eb2 . Eb2 Bb2 D3 C2 C2 G2 C2 . C2 G2 Bb2 D2 D2 A2 D2 . D2 F#2 A2' },
        { drums: 'k.h.s.hhk.k.s.h.', vol: 0.65 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'G4 . Bb4 D5 - . C5 . Bb4 - . G4 . . . . Eb5 - D5 . C5 . Bb4 . A4 - - . D4 - . .' },
        { wave: 'sawtooth', vol: 0.02, min: 0.4, notes: 'G4 - D5 - G5 - F5 - Eb5 - C5 - A4 - F#4 -' }] },
      boss: { bpm: 148, layers: [
        { wave: 'sawtooth', vol: 0.072, notes: 'C#2 . C#2 C#2 . C#2 D2 . C#2 . C#2 C#2 . G2 F#2 . C#2 . C#2 C#2 . C#2 E2 . A2 . G#2 . G2 . F#2 .' },
        { drums: 'k.kks.k.k.kks.ss', vol: 0.95 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'C#5 - - - G#4 - - - A4 - G#4 - F#4 - E4 - D5 - - - C#5 - - - B4 - A4 - G#4 - - -' },
        { wave: 'square', vol: 0.016, min: 0.35, notes: 'C#5 E5 G#5 E5 D5 F#5 A5 F#5' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, { clock: 0, p: null, down: 0, safe: 0, born: 0, air: 0, charge: 1, mount: '', mountT: 0, lean: 0, burnt: false, nextLife: 20000 });
      g.setLives(3); g.setLevel(1);
      startWave(g); place(g, S);
      if (g.demo) S.banner.t = 1.2;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.t += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      for (const L of S.ledges) if (L.burn > 0 && L.burn < 1 && S.banner.t < 1) { L.burn += dt / 3.5; if (L.burn >= 1) { L.burn = 1; L.gone = true; } }
      updateHero(g, S, dt);
      if (g.lives <= 0 && !S.p && S.down <= 0.002) return;
      updateRiders(g, S, dt);
      updateHand(g, S, dt);
      updateEggs(g, S, dt);
      updatePteros(g, S, dt);
      if (g.rules === 'remix') { updateRemix(g, S, dt); if (S.dragon) updateDragon(g, S, dt); }
      if (S.clear > 0) { S.clear -= dt; if (S.clear <= 0) { g.setLevel(g.level + 1); startWave(g); if (!S.p) place(g, S); S.safe = Math.max(S.safe, 1); } } else if (!S.riders.length && !S.queue.length && !S.eggs.length && !S.dragon && S.p) {
        S.clear = 2.6; let line = '';
        if (!S.falls) { g.medal('wave'); if (S.kind === 'survival') { g.addScore(3000); line = 'SURVIVAL BONUS 3,000'; } else if (g.rules === 'remix') { g.addScore(1000 + 200 * g.level); line = 'UNTOUCHED ' + (1000 + 200 * g.level); } else line = 'NOT A SCRATCH'; }
        S.banner = { t: 2.4, a: S.kind === 'dragon' ? 'DRAGON SLAIN' : 'WAVE CLEAR', b: line }; g.audio.play('levelup');
      }
      if (g.score >= S.nextLife) { S.nextLife += g.rules === 'classic' ? 20000 : 50000; g.setLives(g.lives + 1); g.audio.play('powerup'); g.fx.text(400, 260, 'EXTRA MOUNT', { color: LIME, size: 13, life: 1.6 }); }
      let near = 0; if (S.p) for (const e of S.riders) if (Math.abs(gapX(S.p.x, e.x)) < 170 && Math.abs(S.p.y - e.y) < 120) near++;
      g.music.danger(near * 0.13 + S.pteros.length * 0.45 + (S.hand && S.hand.who === S.p ? 0.6 : 0) + (S.dragon ? 0.6 - S.dragon.hp / S.dragon.max * 0.5 : 0) + (g.lives <= 1 ? 0.12 : 0));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, p = S.p, remix = g.rules === 'remix';
      drawArena(g, ctx, S);
      if (S.dragon) drawDragon(g, ctx, S);
      if (S.hand) sp.draw(ctx, 'hand', S.hand.x, S.hand.y + 16 - (S.hand.tug > 0 ? 4 : 0), { frame: S.hand.who ? 1 : 0 });
      for (const e of S.eggs) {
        if (e.st === 'egg') { const shake = e.t < 2.5 ? Math.sin(S.clock * 38) * 0.22 * (2.5 - e.t) / 2.5 : e.vx * 0.004; g.draw.halo(ctx, e.x, e.y, 22, RANK[e.kind].color, e.t < 2.5 ? 0.7 : 0.4); sp.draw(ctx, 'egg-' + e.kind, e.x, e.y, { rot: shake }); } else { g.draw.halo(ctx, e.x, e.y - 10, 26, RANK[e.kind].color, 0.5); sp.draw(ctx, 'man-' + e.kind + (e.x > 400 ? 'L' : ''), e.x, e.y - 10, { frame: Math.floor(S.clock * 5) }); if (e.bird) sp.draw(ctx, 'bare' + (e.bird.face < 0 ? 'L' : ''), e.bird.x, e.bird.y, { frame: Math.floor(S.clock * 9) % 2 ? 3 : 4 }); }
      }
      for (const e of S.riders) {
        const q = RANK[e.kind];
        if (e.born > 0) { drawArrive(g, ctx, e.x, e.y, S.clock, q.color); drawBody(g, ctx, e.kind, e, { alpha: 1 - e.born }); continue; }
        g.draw.halo(ctx, e.x, e.y, 34, q.color, 0.28);
        if (e.act === 'aim') { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.5 * (Math.floor(S.clock * 16) % 2); ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(e.x + e.face * 24, e.y - 7); ctx.lineTo(e.x + e.face * 240, e.y - 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        if (e.act === 'dash') for (let i = 1; i < 4; i++) drawBody(g, ctx, e.kind, { x: e.x - e.face * i * 16, y: e.y, face: e.face }, { frame: 4, alpha: 0.3 / i });
        drawBody(g, ctx, e.kind, e, { frame: pose(e), hot: e.act === 'aim' && Math.floor(S.clock * 16) % 2 === 0 });
      }
      for (const b of S.balloons) { g.draw.halo(ctx, b.x, b.y - 6, 38, PINK, 0.35); sp.draw(ctx, 'balloon', b.x, b.y); }
      for (const b of S.bombs) { const hot = Math.floor(b.t * (b.t < 1 ? 16 : 6)) % 2; g.draw.halo(ctx, b.x, b.y - 8, 14, hot ? RED : ORANGE, 0.9); ctx.fillStyle = hot && b.t < 1.2 ? RED : '#3a3a52'; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#a8b0c8'; ctx.lineWidth = 1.6; ctx.stroke(); if (b.t < 1.2) { ctx.strokeStyle = RED; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(b.x, b.y, 48, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
      for (const q of S.gems) if (q.t > 3 || Math.floor(q.t * 8) % 2) { g.draw.halo(ctx, q.x, q.y, 34 + Math.sin(S.clock * 8) * 5, q.kind === 'crane' ? CYAN : ORANGE, 0.8); sp.draw(ctx, 'gem-' + q.kind, q.x, q.y + Math.sin(S.clock * 4) * 3); }
      for (const q of S.pteros) { g.draw.halo(ctx, q.x, q.y, 60, VIOLET, 0.35); sp.draw(ctx, 'ptero' + (q.dir < 0 ? 'L' : ''), q.x, q.y, { frame: Math.floor(q.t * 6) }); }
      if (p) {
        const wings = S.mount || 'ostrich', glow = S.mount === 'phoenix' ? ORANGE : S.mount ? CYAN : GOLD;
        if (S.born > 0) drawArrive(g, ctx, p.x, p.y, S.clock, GOLD);
        if (p.dash > 0) { for (let i = 1; i < 5; i++) drawBody(g, ctx, wings, { x: p.x - p.face * i * 17, y: p.y, face: p.face }, { frame: 4, alpha: 0.35 / i }); g.draw.halo(ctx, p.x + p.face * 28, p.y - 7, 34, CYAN, 1); }
        if (S.safe <= 0 || Math.floor(S.safe * 13) % 2 === 0) { g.draw.halo(ctx, p.x, p.y, 40, glow, 0.36); drawBody(g, ctx, wings, p, { frame: p.dash > 0 ? 4 : pose(p), rot: p.stun > 0 ? Math.sin(S.clock * 40) * 0.15 : 0 }); }
        if (S.mount === 'phoenix') for (let i = 0; i < 3; i++) g.draw.halo(ctx, p.x - p.face * (14 + i * 9), p.y + 6 + Math.sin(S.clock * 20 + i) * 4, 14 - i * 3, i ? ORANGE : GOLD, 0.7);
      }
      drawLava(g, ctx, S);
      for (const e of S.embers) { if (e.t > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.3 + 0.5 * (Math.floor(S.clock * 12) % 2); ctx.beginPath(); ctx.moveTo(e.x - 9, 8); ctx.lineTo(e.x + 9, 8); ctx.lineTo(e.x, 24); ctx.closePath(); ctx.moveTo(e.x, 30); ctx.lineTo(e.x, 90); ctx.stroke(); ctx.globalAlpha = 1; } else { g.draw.halo(ctx, e.x, e.y, 26, ORANGE, 0.9); g.draw.halo(ctx, e.x, e.y - 16, 16, RED, 0.7); ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, TAU); ctx.fill(); } }
      for (const b of S.bolts) {
        if (b.t > 0) { ctx.globalAlpha = 0.05 + 0.08 * (Math.floor(S.clock * 14) % 2); ctx.fillStyle = CYAN; ctx.fillRect(b.x - 24, 0, 48, S.lava); ctx.globalAlpha = 0.7; ctx.fillRect(b.x - 24, 0, 1.5, S.lava); ctx.fillRect(b.x + 23, 0, 1.5, S.lava); ctx.globalAlpha = 1; g.draw.halo(ctx, b.x, 8, 40 + (1 - b.t) * 30, CYAN, 0.9); } else { ctx.strokeStyle = WHITE; ctx.lineWidth = 4; ctx.beginPath(); let x = b.x, y = -6; ctx.moveTo(x, y); while (y < b.y) { y = Math.min(b.y, y + 30); x = b.x + (y >= b.y ? 0 : (Math.random() - 0.5) * 34); ctx.lineTo(x, y); } ctx.stroke(); g.draw.halo(ctx, b.x, b.y, 80, CYAN, 1); }
      }
      // chrome sits on the lava, the one place nobody is standing
      const spare = clamp(g.lives - 1, 0, 6); if (spare) { ctx.fillStyle = 'rgba(10,4,20,.75)'; ctx.fillRect(6, 570, spare * 30 + 8, 26); }
      for (let i = 0; i < spare; i++) sp.draw(ctx, 'ostrich', 24 + i * 30, 583, { scale: 0.55 });
      if (remix) {
        const ready = S.charge >= 0.5; ctx.fillStyle = 'rgba(10,4,20,.75)'; ctx.fillRect(606, 574, 182, 20);
        g.draw.text(ctx, 'LANCE', 614, 589, { size: 9, color: ready ? CYAN : '#6a7088' }); ctx.fillStyle = 'rgba(234,246,255,.16)'; [0, 1].forEach((i) => ctx.fillRect(668 + i * 58, 580, 54, 9)); ctx.fillStyle = CYAN; [0, 1].forEach((i) => ctx.fillRect(668 + i * 58, 580, 54 * clamp(S.charge * 2 - i, 0, 1), 9));
        if (mult(g, S) > 1) g.draw.text(ctx, 'x' + mult(g, S), 780, 40, { size: 20, color: CYAN, align: 'right', glow: true });
        if (S.mount) { ctx.fillStyle = 'rgba(10,4,20,.75)'; ctx.fillRect(330, 574, 140, 20); g.draw.text(ctx, S.mount.toUpperCase() + ' ' + Math.ceil(S.mountT), 400, 589, { size: 9, color: S.mount === 'crane' ? CYAN : ORANGE, align: 'center' }); }
      }
      if (S.dragon) { const d = S.dragon; ctx.fillStyle = 'rgba(8,5,20,.6)'; ctx.fillRect(246, 14, 308, 13); ctx.fillStyle = 'rgba(234,246,255,.14)'; ctx.fillRect(250, 17, 300, 7); ctx.fillStyle = d.hp > d.max / 3 ? RED : VIOLET; ctx.fillRect(250, 17, 300 * clamp(d.hp / d.max, 0, 1), 7); ctx.fillStyle = '#08050f'; [1, 2].forEach((i) => ctx.fillRect(250 + i * 100 - 1, 17, 2, 7)); }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3); ctx.fillStyle = 'rgba(8,4,18,.7)'; ctx.fillRect(0, 250, W, S.banner.b ? 72 : 48);
        g.draw.text(ctx, S.banner.a, 400, 286, { size: 22, color: S.dragon ? RED : GOLD, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, 309, { size: 9, color: WHITE, align: 'center' }); ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

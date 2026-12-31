/*!
 * games/tunnel-hero/game.js
 * Tunnel Hero, Location No. 4. After Dig Dug (1982).
 *
 * Classic: dig anywhere, four layers worth more the deeper you go, a pump with
 * four squeezes, dragons that only breathe sideways, monsters that turn to
 * ghosts and drift through dirt, rocks that pay by the pile, a vegetable after
 * two rocks, a last monster that runs for daylight, and a tune that only plays
 * while you walk.
 * Remix: five biomes, gems, dynamite on B, lava pockets, a mole that digs, a
 * puffball that goes off, a chain that pays for doing it all quickly, and the
 * old thing at the bottom.
 *
 * Positions are in tiles, whole numbers at tile centres. Two tunnels side by
 * side keep a thin wall between them: S.link holds which edges are open, S.fine
 * holds the dirt itself at quarter-tile size, and the 'th-dig' layer is what
 * you see. Layouts come from g.rng('stage' + n).
 */
(function () {
  'use strict';

  const COLS = 20, ROWS = 13, T = 40, OY = 30, F = 4, FW = COLS * F, TAU = Math.PI * 2; // row 0 is the grass
  const ORANGE = '#ff8a00', YEL = '#ffe600', CYAN = '#00f0ff', PINK = '#ff2ec4', RED = '#ff3355', WHITE = '#eaf6ff', LIME = '#39ff6a', VIOLET = '#a94dff';
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]], NAMES = ['up', 'left', 'down', 'right'];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const px = (x) => x * T + T / 2, py = (y) => OY + y * T + T / 2;
  const at = (x, y) => y * COLS + x;
  const inside = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
  const band = (y) => clamp(Math.floor((Math.round(y) - 1) / 3), 0, 3);

  // ---- art (all facing right) --------------------------------------------------
  const PAL = { h: '#eaf6ff', H: '#9fb6d8', l: '#ffe600', f: '#ffc9a0', k: '#14081f', o: '#ff8a00', O: '#c25c00', b: '#2f6bff', n: '#5a2f14', r: '#ff3355', s: '#b3152f', y: '#ffe600', w: '#ffffff', g: '#2fd46a', G: '#148a40', L: '#c8ffb0', m: '#b88a5a', M: '#7d5530', t: '#f0d0a0', S: '#8fa3c0', D: '#5f7390', p: '#b05cff', P: '#6d28b8', c: '#00f0ff', q: '#ff2ec4', e: '#a0622d' };
  const HERO = ['....hhhhh.....', '...hhhhhhHll..', '..hhhhhhhHHll.', '..hhhhhhhhhH..', '..kkkffffff...', '...ffffkfk....', '...ffffffff...', '....fffff.....', '..booooooo....', '.bboooooooff..', '.bbooOoooOff..', '..bOoooooO....', '...ooo.ooo....'];
  const ART = {
    hero: [HERO.concat(['...nn...nn....', '...nnn..nnn...']), HERO.slice(0, 12).concat(['....ooooo.....', '....nnnn......', '....nnnnn.....'])],
    pump: [HERO.slice(0, 9).concat(['.bboooooffff..', '.bbooOooOfSSS.', '..bOoooooO.S..', '...ooo.ooo.S..', '...nn...nnSSS.', '...nnn..nnn...'])],
    goggle: [['....rrrrrr....', '..rrrrrrrrrr..', '.rrrrrrrrrrrr.', '.ryyyyrryyyyr.', 'ryywwyyyywwyyr', 'ryywkyyyywkyyr', 'ryywkyyyywkyyr', '.ryyyyrryyyyr.', '.rrrrrrrrrrrr.', '.srrrrrrrrrrs.', '..srrrrrrrrs..', '...ssrrrrss...', '..ww......ww..', '.www......www.'],
      ['....rrrrrr....', '..rrrrrrrrrr..', '.rrrrrrrrrrrr.', '.ryyyyrryyyyr.', 'ryywwyyyywwyyr', 'ryywkyyyywkyyr', 'ryywkyyyywkyyr', '.ryyyyrryyyyr.', '.rrrrrrrrrrrr.', '.srrrrrrrrrrs.', '..srrrrrrrrs..', '...ssrrrrss...', '....ww..ww....', '...www..www...']],
    dragon: [['......y.y.......', '.....yyyggggg...', '...y.yggggwwgg..', '...yygggggwkggg.', '..yygggggggggggg', '..ygggggggggkggk', '.wwgggggggrrrrr.', 'wwwwggLLLLggg...', '.wwggLLLLLgg....', 'g.gggLLLLLgg....', 'gggggLLLLggG....', '.ggggggggggG....', '...ggG..ggG.....', '...wwG..wwG.....'],
      ['......y.y.......', '.....yyyggggg...', '...y.yggggwwgg..', '...yygggggwkggg.', '..yygggggggggggg', 'w.ygggggggggkggk', 'wwwgggggggrrrrr.', '.wwwggLLLLggg...', '..wggLLLLLgg....', '..gggLLLLLgg....', 'gggggLLLLggG....', 'gggggggggggG....', '....ggGggG......', '....wwGwwG......']],
    mole: [['................', '....MMMMMM......', '...MmmmmmmmM....', '..MmmmmwwmmmS...', '..mmmmmwkmmSSh..', '.mmmmmmmmmmSShS.', '.mmmtttmmmmShShS', '.mmttttttmmSShS.', '.Mmtttttttmhhh..', '..mmttttttmmS...', '..MmmmmmmmmM....', '...qqq..qqq.....', '..q.q.q.q.q.q...'],
      ['................', '....MMMMMM......', '...MmmmmmmmM....', '..MmmmmwwmmmD...', '..mmmmmwkmmhSS..', '.mmmmmmmmmmhShh.', '.mmmtttmmmmhShSD', '.mmttttttmmhShh.', '.Mmtttttttmhhh..', '..mmttttttmmD...', '..MmmmmmmmmM....', '....qqqqqq......', '...q.q.qq.q.....']],
    puffer: [['........y.......', '.......o........', '..p...www...p...', '...ppppppppp....', '..ppppppppppp...', 'p.ppwwpppwwpp.p.', '.pppwkpppwkppp..', '.pppppppppppPp..', 'p.pppkkkkkppP.p.', '.ppppkrrrkppPp..', '..pppppppppPP...', '.p.pppppppPP.p..', '....pp.P.pp.....', '...pp.....pp....'],
      ['.......o........', '........y.......', '......www.......', '.p.ppppppppp.p..', '..ppppppppppp...', '..ppwwpppwwpp...', 'ppppwkpppwkpppp.', '.pppppppppppPp..', '..pppkkkkkppP...', 'pppppkrrrkppPPp.', '..pppppppppPP...', '..ppppppppPPp...', '.p..pp.P.pp..p..', '....pp...pp.....']],
    dynamite: [['......y..', '.....w...', '.....w...', '..rrrrr..', '..rrwrr..', '..hhhhh..', '..rrwrr..', '..rrwrr..', '..hhhhh..', '..rrwrs..', '..rsssS..'.replace('S', 's')], ['....y....', '....yw...', '.....w...', '..rrrrr..', '..rrwrr..', '..hhhhh..', '..rrwrr..', '..rrwrr..', '..hhhhh..', '..rrwrs..', '..rssss..']],
    gem0: [['...ggg...', '..gLLgg..', '.gLwLggg.', 'ggLLgggGG', '.gggggGG.', '..gggGG..', '...gGG...', '....G....']],
    gem1: [['...ccc...', '..cwwcc..', '.cwwcccc.', 'ccwccccbb', '.cccccbb.', '..cccbb..', '...cbb...', '....b....']],
    gem2: [['...qqq...', '..qwwqq..', '.qwwqqqq.', 'qqwqqqqPP', '.qqqqqPP.', '..qqqPP..', '...qPP...', '....P....']],
    gem3: [['...yyy...', '..ywwyy..', '.ywwyyyy.', 'yywyyyyoo', '.yyyyyoo.', '..yyyoo..', '...yoo...', '....o....']],
    carrot: [['...g.gg.g...', '....gggg....', '.....gg.....', '...oooooo...', '...oyoooO...', '...oooooO...', '....oOooO...', '....oooO....', '.....ooO....', '.....oO.....', '......O.....']],
    turnip: [['..g..gg..g..', '...g.gg.g...', '....gggg....', '...qqqqqq...', '..qqwqqqqP..', '..qwqqqqqP..', '..wwwwwwww..', '...wwwwwH...', '....wwwH....', '.....wH.....', '......H.....']],
    mushroom: [['....rrrr....', '..rrrwwrrr..', '.rwwrrrrrrr.', '.rwwrrrwwrs.', 'rrrrrrrwwrrs', 'rrwwrrrrrrss', '...tttttt...', '....ttkt....', '....tttt....', '...ttttt....', '...tttttt...']],
    eggplant: [['.......gg...', '.....gggg...', '....gggGg...', '....pppgp...', '...ppppppp..', '..pwpppppP..', '.pwpppppPP..', '.pwppppPPP..', '.ppppppPP...', '..ppppPP....', '...pPPP.....']],
    pepper: [['.....gg.....', '.....Gg.....', '..rrrggrrr..', '.rrrrrrrrrs.', '.rwwrrrrrrs.', '.rwrrrrrrrs.', '.rrrrrrrrss.', '..rrrrrrrs..', '..rrrsrrss..', '...rrs.rs...']],
    tomato: [['.....g......', '..g.ggg.g...', '...ggggg....', '..rrrgrrrr..', '.rrwrrrrrrs.', 'rrwwrrrrrrss', 'rrwrrrrrrrss', 'rrrrrrrrrrss', '.rrrrrrrrss.', '..rrrrrsss..', '....ssss....']],
    pumpkin: [['.....GG.....', '.....G......', '..ooOooOoo..', '.oyoOooOooO.', 'oyooOooOoooO', 'oyooOooOoooO', 'ooooOooOoooO', 'ooooOooOooOO', '.oooOooOooO.', '..ooOooOOO..']],
    pineapple: [['..g..g..g...', '...g.g.g....', '..gggggg.g..', '....ggggg...', '...yoyoyy...', '..yyoyyoyO..', '..oyyoyyoO..', '..yyoyyoyO..', '..oyyoyyoO..', '..yoyyoyyO..', '...yyoyOO...']]
  };
  const VEG = [['carrot', 400], ['turnip', 600], ['mushroom', 800], ['eggplant', 1000], ['eggplant', 1000], ['pepper', 2000], ['pepper', 2000], ['tomato', 3000], ['tomato', 3000], ['pumpkin', 4000], ['pumpkin', 4000], ['pineapple', 5000]];
  const vegOf = (n) => VEG[Math.min(n, VEG.length) - 1];

  function boulderArt(cold) {
    const rows = [];
    for (let y = 0; y < 17; y++) {
      let r = '';
      for (let x = 0; x < 17; x++) {
        const dx = x - 8, dy = y - 8, a = Math.atan2(dy, dx), R = 7.6 + Math.sin(a * 3 + 1) * 0.6 + Math.sin(a * 7) * 0.4, d = Math.hypot(dx, dy), l = -dx * 0.6 - dy;
        r += d > R ? '.' : (x * 5 + y * 3) % 17 === 0 && d < 6 ? '3' : (Math.abs(dx - dy * 0.5 - 1) < 0.6 && dy > -3 && dy < 4) ? '4' : l > 4.5 ? '1' : l > -2.5 ? '2' : l > -6 ? '3' : '4';
      }
      rows.push(r);
    }
    return { pal: cold ? { 1: '#ffb060', 2: '#9a3a18', 3: '#6a2010', 4: '#3a0f08' } : { 1: '#e8d2b0', 2: '#b0906a', 3: '#86694a', 4: '#553f2a' }, frames: [rows], scale: 2.2 };
  }
  /** One ring of the old thing, and its mouth. */
  function wormArt(part) {
    const rows = [], N = 25, c = 12;
    for (let y = 0; y < N; y++) {
      let r = '';
      for (let x = 0; x < N; x++) {
        const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), l = -dx * 0.3 - dy;
        let k = d > 12.3 ? '.' : d > 11.2 ? 'd' : l > 6 ? 'h' : l > -4 ? 'b' : 's';
        if (part === 'ring' && k !== '.' && k !== 'd' && (x === 5 || x === 6 || x === 18)) k = l > 2 ? 'b' : 'd';
        if (part === 'ring' && dy > 6 && d < 11 && x % 3 === 0) k = 't';
        if (part === 'head') {
          const m = Math.hypot(dx - 3, dy), a = Math.atan2(dy, dx - 3);
          if (m < 8.4) k = 'g';
          if (m < 7.2) k = Math.abs(Math.sin(a * 5)) * 3.4 > m - 3.2 ? 'k' : 'w';
          if (m < 3) k = m < 1.6 ? 'k' : 'r';
          if (Math.hypot(dx + 5, dy + 7) < 1.7 || Math.hypot(dx + 5, dy - 7) < 1.7) k = 'y';
        }
        if (part === 'tail' && k !== '.') { if (Math.abs(dy) > 11 - Math.max(0, x - 4) * 0.62) k = '.'; else if (x % 5 === 0) k = 'd'; }
        r += k;
      }
      rows.push(r);
    }
    return { pal: { h: '#e09a88', b: '#b05a58', s: '#7a3044', d: '#4a1a30', t: '#d0a890', g: '#7a1d3a', k: '#1a0610', w: '#fff3da', r: '#ff3355', y: '#ffe600' }, frames: [rows], scale: 3.3 };
  }
  function defineSprites(S) {
    Object.keys(ART).forEach((k) => S.define(k, { pal: PAL, frames: ART[k], scale: k.indexOf('gem') === 0 ? 2.2 : 2.5 }));
    S.define('rock', boulderArt(false)); S.define('ember', boulderArt(true));
    ['ring', 'head', 'tail'].forEach((k) => S.define('w' + k, wormArt(k)));
  }
  /** Sprites face right; this flips or turns them for the other three ways. */
  function face(g, ctx, name, x, y, d, o, sx, sy) {
    ctx.save(); ctx.translate(x, y);
    if (d === 1) ctx.scale(-1, 1); else if (d === 0) ctx.rotate(-Math.PI / 2); else if (d === 2) { ctx.scale(-1, 1); ctx.rotate(-Math.PI / 2); }
    if (sx) ctx.scale(sx, sy);
    g.sprites.draw(ctx, name, 0, 0, o);
    ctx.restore();
  }

  // ---- biomes --------------------------------------------------------------------
  const BIOMES = [
    { id: 'soil', name: 'THE BACK YARD', dirt: ['#7d4620', '#643416', '#4c2411', '#36180e'], rim: '#b9773a', under: '#0d0704', bits: ['#96612f', '#452210', '#a8804c'], sky: ['#0a1030', '#2a2a66'], grass: '#2fae4e' },
    { id: 'bones', name: 'THE FOSSIL BED', dirt: ['#7d6d44', '#625f3c', '#484f3a', '#323c33'], rim: '#b8ac78', under: '#080a07', bits: ['#efe6c8', '#4c4a2c', '#cbbf8a'], sky: ['#0b1420', '#3a2c4a'], grass: '#8a9a3a' },
    { id: 'crystal', name: 'THE GLITTER VEIN', dirt: ['#453c84', '#372c6e', '#2a1f59', '#1d1443'], rim: '#7f70c0', under: '#05040f', bits: ['#8f7bff', '#23184e', '#63e0ff'], sky: ['#060a24', '#1c3a6a'], grass: '#2f8fae' },
    { id: 'magma', name: 'TOO CLOSE TO THE BOILER', dirt: ['#7c3426', '#60241f', '#481a1b', '#321215'], rim: '#c8703c', under: '#0c0303', bits: ['#ff6a1f', '#2a0c0c', '#a04a2a'], sky: ['#1a0812', '#5a1a1a'], grass: '#7a4a2a' },
    { id: 'deep', name: 'UNDER ALL THAT', dirt: ['#2f5a50', '#24483f', '#1a3732', '#122724'], rim: '#5fae96', under: '#020605', bits: ['#4f8f7c', '#0b1a17', '#9ad0b8'], sky: ['#04080c', '#10302c'], grass: '#3a6a50' }
  ];
  const biome = (g) => BIOMES[g.rules === 'classic' ? 0 : (g.level - 1) % 5];

  function pristine(g, b) {
    return g.draw.layer('th-dirt-' + b.id, 1600, 1200, (c) => {
      const R = Math.random, spot = () => [R() * 800, OY + T + R() * (ROWS - 1) * T];
      c.scale(2, 2);
      b.dirt.forEach((col, i) => { // wavy strata
        c.fillStyle = col; c.beginPath();
        const top = OY + T + i * 3 * T;
        c.moveTo(0, 552); c.lineTo(0, top);
        for (let x = 0; x <= 800; x += 8) c.lineTo(x, i ? top + Math.sin(x * 0.021 + i * 2) * 5 + Math.sin(x * 0.07 + i) * 2 : top);
        c.lineTo(800, 552); c.fill();
      });
      for (let i = 0; i < 2600; i++) { const p = spot(), s = 1.5 + R() * 2.6; c.globalAlpha = 0.22 + R() * 0.3; c.fillStyle = i % 3 ? '#000' : b.bits[i % 2 ? 0 : 2]; c.fillRect(p[0], p[1], s, s); }
      for (let i = 0; i < 130; i++) { const p = spot(); c.globalAlpha = 0.5; c.fillStyle = b.bits[1]; c.beginPath(); c.ellipse(p[0], p[1] + 1.5, 5 + R() * 4, 3 + R() * 2, R() * 3, 0, TAU); c.fill(); c.fillStyle = b.bits[0]; c.globalAlpha = 0.4; c.beginPath(); c.ellipse(p[0], p[1], 4 + R() * 3, 2 + R() * 2, R() * 3, 0, TAU); c.fill(); }
      if (b.id === 'bones') for (let i = 0; i < 16; i++) { // ribs, skulls, a spiral or two
        const p = spot(); c.save(); c.translate(p[0], p[1]); c.rotate(R() * 6); c.globalAlpha = 0.45; c.strokeStyle = c.fillStyle = '#efe6c8'; c.lineWidth = 3; c.beginPath();
        if (i % 3 === 0) { for (let a = 0; a < 14; a += 0.4) c.lineTo(Math.cos(a) * a * 0.9, Math.sin(a) * a * 0.9); c.stroke(); } else if (i % 3 === 1) { c.moveTo(-26, 0); c.lineTo(26, 0); for (let k = -20; k <= 20; k += 8) { c.moveTo(k, 0); c.quadraticCurveTo(k + 5, 9, k, 16); } c.stroke(); } else { c.arc(0, 0, 9, 0, TAU); c.fillRect(-5, 6, 10, 8); c.fill(); c.fillStyle = b.dirt[2]; c.fillRect(-5, -2, 4, 4); c.fillRect(2, -2, 4, 4); }
        c.restore();
      }
      if (b.id === 'crystal') for (let i = 0; i < 60; i++) { const p = spot(), h = 7 + R() * 14; c.globalAlpha = 0.35; c.fillStyle = i % 2 ? '#8f7bff' : '#4fd0ff'; c.beginPath(); c.moveTo(p[0], p[1] - h); c.lineTo(p[0] + h * 0.35, p[1]); c.lineTo(p[0], p[1] + h * 0.3); c.lineTo(p[0] - h * 0.35, p[1]); c.fill(); }
      if (b.id === 'magma' || b.id === 'deep') for (let i = 0; i < 34; i++) { let p = spot(); c.globalAlpha = 0.35; c.strokeStyle = b.id === 'magma' ? '#ff6a1f' : '#3fae90'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p[0], p[1]); for (let k = 0; k < 5; k++) { p = [p[0] + R() * 16 - 5, p[1] + R() * 14 - 7]; c.lineTo(p[0], p[1]); } c.stroke(); }
      c.globalAlpha = 1;
    });
  }
  function backdrop(g, b) {
    return g.draw.layer('th-back-' + b.id, 1600, 1200, (c) => {
      const R = Math.random;
      c.scale(2, 2);
      const q = c.createLinearGradient(0, 0, 0, OY + T); q.addColorStop(0, b.sky[0]); q.addColorStop(1, b.sky[1]);
      c.fillStyle = q; c.fillRect(0, 0, 800, OY + T);
      for (let i = 0; i < 60; i++) { c.globalAlpha = 0.3 + R() * 0.6; c.fillStyle = WHITE; c.fillRect(R() * 800, R() * 50, 1.6, 1.6); }
      c.globalAlpha = 1; c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(690, 26, 13, 0, TAU); c.fill(); c.fillStyle = b.sky[0]; c.beginPath(); c.arc(696, 22, 11, 0, TAU); c.fill();
      c.fillStyle = 'rgba(5,6,18,.75)'; c.beginPath(); c.moveTo(0, 70);
      for (let x = 0; x <= 800; x += 10) c.lineTo(x, 48 + Math.sin(x * 0.012 + 1) * 9 + Math.sin(x * 0.04) * 3);
      c.lineTo(800, 70); c.fill();
      c.fillRect(118, 34, 34, 20); c.beginPath(); c.moveTo(112, 35); c.lineTo(135, 20); c.lineTo(158, 35); c.fill(); c.fillStyle = '#ffd36a'; c.fillRect(126, 40, 6, 7); c.fillRect(138, 40, 6, 7);
      c.fillStyle = b.under; c.fillRect(0, OY + T, 800, 600);
      for (let i = 0; i < 500; i++) { c.globalAlpha = 0.18; c.fillStyle = b.dirt[1 + i % 3]; const s = 2 + R() * 5; c.fillRect(R() * 800, OY + T + R() * 480, s, s * 0.7); }
      c.globalAlpha = 1; c.fillStyle = '#04040a'; c.fillRect(0, OY + ROWS * T, 800, 60); c.fillStyle = b.dirt[3]; c.fillRect(0, OY + ROWS * T, 800, 3);
    });
  }

  // ---- the dirt itself -------------------------------------------------------------
  let brush = null; // context of the shared 'th-dig' layer: the dirt you have left
  const digLayer = (g) => g.draw.layer('th-dig', 1600, 1200, (c) => { brush = c; });
  const dug = (S, x, y) => { // is there air at this point?
    if (y < 0.5) return y > -1;
    const i = Math.floor((x + 0.5) * F), j = Math.floor((y + 0.5) * F);
    return i >= 0 && i < FW && j >= 0 && j < ROWS * F && S.fine[j * FW + i] === 1;
  };
  function scoop(g, S, x, y, r) {
    if (y < 0.4) { if (r < 0.6) return; }
    const c = brush, X = px(x) * 2, Y = py(y) * 2, R = r * T * 2;
    if (c) {
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = biome(g).rim; c.beginPath(); c.arc(X, Y, R + 5, 0, TAU); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
    const q = r * 0.92;
    for (let j = Math.max(F, Math.floor((y + 0.5 - r) * F)); j <= Math.min(ROWS * F - 1, Math.floor((y + 0.5 + r) * F)); j++) {
      for (let i = Math.max(0, Math.floor((x + 0.5 - r) * F)); i <= Math.min(FW - 1, Math.floor((x + 0.5 + r) * F)); i++) {
        if (Math.hypot((i + 0.5) / F - 0.5 - x, (j + 0.5) / F - 0.5 - y) < q) S.fine[j * FW + i] = 1;
      }
    }
  }
  function open(S, x, y) { if (!inside(x, y) || S.open[at(x, y)]) return false; S.open[at(x, y)] = 1; S.age[at(x, y)] = 0; return true; }
  function join(S, x, y, d) {
    const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
    if (!inside(x, y) || !inside(nx, ny)) return;
    S.link[at(x, y)] |= 1 << d; S.link[at(nx, ny)] |= 1 << ((d + 2) % 4);
  }
  const joined = (S, x, y, d) => inside(x, y) && (S.link[at(x, y)] & (1 << d)) !== 0 && inside(x + DIRS[d][0], y + DIRS[d][1]);
  function tunnel(g, S, x, y, d, n) {
    for (let i = 0; i <= n; i++) {
      open(S, x + DIRS[d][0] * i, y + DIRS[d][1] * i);
      if (i < n) { join(S, x + DIRS[d][0] * i, y + DIRS[d][1] * i, d); for (let k = 0; k < 8; k++) scoop(g, S, x + DIRS[d][0] * (i + k / 8), y + DIRS[d][1] * (i + k / 8), 0.42); } else scoop(g, S, x + DIRS[d][0] * i, y + DIRS[d][1] * i, 0.42);
    }
  }
  /** A round hole: dynamite, puffballs and the old thing all use it. */
  function cavern(g, S, x, y, r) {
    scoop(g, S, x, y, r);
    for (let j = Math.ceil(y - r); j <= y + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) {
      if (!inside(i, j) || j < 1 || Math.hypot(i - x, j - y) > r) continue;
      open(S, i, j);
      for (let d = 0; d < 4; d++) { const a = i + DIRS[d][0], b = j + DIRS[d][1]; if (inside(a, b) && b > 0 && S.open[at(a, b)] && Math.hypot(a - x, b - y) <= r) join(S, i, j, d); }
    }
  }
  function refill(g, S, x, y) { // only where the old thing lives: the walls grow back
    S.open[at(x, y)] = 0;
    for (let d = 0; d < 4; d++) { const a = x + DIRS[d][0], b = y + DIRS[d][1]; S.link[at(x, y)] &= ~(1 << d); if (inside(a, b)) S.link[at(a, b)] &= ~(1 << ((d + 2) % 4)); }
    for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) S.fine[(y * F + j) * FW + x * F + i] = 0;
    if (brush) brush.drawImage(pristine(g, biome(g)), x * T * 2, (OY + y * T) * 2, T * 2, T * 2, x * T * 2, (OY + y * T) * 2, T * 2, T * 2);
  }
  const rockAt = (S, x, y) => S.rocks.find((r) => r.state !== 'gone' && Math.round(r.x) === x && Math.round(r.y) === y && r.state !== 'fall');

  // ---- building a round ---------------------------------------------------------------
  const HX = 10, HY = 6;
  const MOB = { goggle: { color: RED, v: 1 }, dragon: { color: LIME, v: 0.92 }, mole: { color: '#d8a060', v: 0.6 }, puffer: { color: VIOLET, v: 0.8 }, tail: { color: PINK, v: 0 } };
  const isBoss = (g) => g.rules === 'remix' && g.level % 5 === 0;

  function startRound(g) {
    const S = g.state, r = g.rng('stage' + g.level), remix = g.rules === 'remix', b = biome(g), n = g.level, boss = isBoss(g);
    digLayer(g);
    if (brush) { brush.setTransform(1, 0, 0, 1, 0, 0); brush.clearRect(0, 0, 1600, 1200); brush.drawImage(pristine(g, b), 0, 0); }
    Object.assign(S, { open: new Uint8Array(COLS * ROWS), link: new Uint8Array(COLS * ROWS), age: new Float32Array(COLS * ROWS), fine: new Uint8Array(FW * ROWS * F), mobs: [], rocks: [], gems: [], sticks: [], bombs: [], magma: [], lava: [], fires: [], veg: null, drops: 0, time: 0, popT: -9, worm: null, dust: 0 });
    for (let x = 0; x < COLS; x++) { S.open[x] = 1; if (x < COLS - 1) join(S, x, 0, 3); }
    // rooms: short tunnels, spread out and off the middle shaft
    const used = [], rnd = (a, z) => a + Math.floor(r() * (z - a + 1));
    const free = (x0, y0, x1, y1, pad) => !used.some((u) => x0 <= u[2] + pad && x1 >= u[0] - pad && y0 <= u[3] + pad && y1 >= u[1] - pad);
    used.push([HX - 1, 0, HX + 1, HY], [HX - 2, HY - 1, HX + 2, HY + 1]);
    const count = boss ? 0 : Math.min(8, 3 + n), list = [];
    for (let i = 0; i < count; i++) list.push(i % 2 === 1 ? 'dragon' : 'goggle');
    if (remix && !boss) { if (n % 5 !== 1 || n > 5) { list[0] = 'mole'; } if (n % 5 !== 2 && n > 2) list[2] = 'puffer'; if (n > 5) list[4] = 'mole'; if (n % 5 === 1 && n < 6) list[2] = 'puffer'; }
    list.forEach((kind, i) => {
      for (let tries = 0; tries < 200; tries++) {
        const flat = r() < 0.65 || kind === 'dragon', len = 2 + (r() < 0.4 ? 1 : 0), y = clamp(1 + (i * 5 + rnd(0, 3)) % 12, 1, flat ? 12 : 12 - len), x = rnd(1, flat ? COLS - 2 - len : COLS - 2);
        const x1 = x + (flat ? len : 0), y1 = y + (flat ? 0 : len);
        if (!free(x, y, x1, y1, tries > 120 ? 0 : 1)) continue;
        used.push([x, y, x1, y1]);
        tunnel(g, S, x, y, flat ? 3 : 2, len);
        S.mobs.push(mob(kind, x + (flat ? 1 : 0), y + (flat ? 0 : 1), r));
        break;
      }
    });
    const place = (m, low, high, gap) => { for (let t = 0; t < 120; t++) { const x = rnd(1, COLS - 2), y = rnd(low, high); if (free(x, y, x, y, gap)) { used.push([x, y, x, y]); return m(x, y); } } };
    for (let i = 0; i < (boss ? 4 : Math.min(5, 3 + Math.floor(n / 3))); i++) place((x, y) => S.rocks.push({ x: x, y: y, state: 'idle', t: 0, from: y, hits: [] }), 2, boss ? 7 : 10, 1);
    if (remix) {
      for (let i = 0; i < 9 + Math.min(5, n); i++) place((x, y) => S.gems.push({ x: x, y: y, k: band(y), t: r() * 6 }), 1, 12, 0);
      for (let i = 0; i < 2; i++) place((x, y) => S.sticks.push({ x: x, y: y }), 2, 11, 0);
      if (!boss) for (let i = 0; i < (b.id === 'magma' ? 5 : n > 1 ? 2 : 1); i++) place((x, y) => S.magma.push({ x: x, y: y, t: -1 }), 4, 10, 1);
    }
    if (boss) { const k = n / 5, hp = 18 + 6 * (k - 1); S.worm = { hp: hp, max: hp, act: 'wait', t: 2, n: 0, x: -5, y: 6, dx: 1, dy: 0, v: 0, trail: [], segs: [], tail: null, mark: null, hot: 0, dying: 0, rockT: 9, stickT: 8, inside: 0 }; }
    seat(g, S);
    S.phase = 'enter'; S.t = 0; // the hero strolls in and digs the first shaft himself
    S.p.x = COLS; S.p.y = 0; S.p.face = 1;
    if (boss) { g.audio.play('alarm'); g.music.play('boss'); } else if (remix) g.music.play('stage');
  }
  function mob(kind, x, y, r) {
    return { kind: kind, x: x, y: y, hx: x, hy: y, d: r() < 0.5 ? 1 : 3, dx: 0, dy: 0, mode: 'walk', puff: 0, puffT: 0, ghostT: 8 + r() * 9, far: 0, fire: 0, fireT: 3 + r() * 4, look: 3, t: r() * 5, run: 0, stun: 0 };
  }
  function seat(g, S) {
    S.p = { x: HX, y: HY, face: 3, look: 3, moving: false, step: 0, safe: 1.5 };
    S.hose = null; S.combo = 0; S.comboT = 0; S.fires = []; S.bombs = [];
    S.mobs.forEach((e) => { e.x = e.hx; e.y = e.hy; e.dx = e.dy = 0; e.mode = 'walk'; e.puff = 0; e.fire = 0; e.fireT = 3 + Math.random() * 4; e.ghostT = 7 + Math.random() * 8; e.run = 0; });
  }

  // ---- score ------------------------------------------------------------------------------
  const mult = (S) => Math.min(5, 1 + Math.floor(S.combo / 3));
  function award(g, n, x, y, o) {
    const S = g.state, k = g.rules === 'remix' && x != null ? mult(S) : 1;
    g.addScore(n * k);
    if (x != null) g.fx.text(clamp(px(x), 50, 750), py(y) - 14, n * k, Object.assign({ size: n * k >= 1000 ? 13 : 10, color: k > 1 ? CYAN : YEL }, o));
    if (g.score >= S.nextLife) { S.nextLife += S.nextLife === 10000 ? 30000 : 40000; g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(400, 300, 'EXTRA DIGGER', { color: LIME, size: 14, life: 1.6 }); }
  }
  function link(g, S) {
    if (g.rules !== 'remix') return;
    const was = mult(S);
    S.combo++; S.comboT = 5;
    if (mult(S) > was) g.audio.play('coin');
  }

  // ---- the hero ---------------------------------------------------------------------------------
  function moveHero(g, S, dt) {
    const P = S.p, i = g.input;
    P.safe = Math.max(0, P.safe - dt); P.moving = false;
    if (S.hose && (S.hose.wait -= dt) > 0) return; // planted while the nozzle is flying
    let want = -1;
    for (let k = 0; k < 4; k++) if (i.pressed(NAMES[k])) want = P.want = k;
    if (want < 0) { if (P.want >= 0 && i.isDown(NAMES[P.want])) want = P.want; else for (let k = 0; k < 4; k++) if (i.isDown(NAMES[k])) want = P.want = k; }
    if (want < 0) return;
    if (S.hose) S.hose = null; // walking off lets go of the pump
    const cx = Math.round(P.x), cy = Math.round(P.y), ox = P.x - cx, oy = P.y - cy, flat = want % 2 === 1, off = flat ? oy : ox;
    let d = want;
    // Not lined up with the new lane: slide to the nearest crossing first.
    if (Math.abs(off) > 0.02) d = flat ? (off > 0 ? 0 : 2) : (off > 0 ? 1 : 3);
    P.face = want; if (flat) P.look = want;
    const vx = DIRS[d][0], vy = DIRS[d][1], nx = cx + vx, ny = cy + vy, along = vx ? ox * vx : oy * vy;
    const blocked = !inside(nx, ny) || rockAt(S, nx, ny);
    if (blocked && along >= -0.001) { if (d === want) { P.x = vx ? cx : P.x; P.y = vy ? cy : P.y; } return; }
    const dirt = !dug(S, P.x + vx * 0.36, P.y + vy * 0.36);
    let step = (dirt ? 2.9 : 4.6) * dt;
    if (d !== want) step = Math.min(step, Math.abs(off)); else if (blocked) step = Math.min(step, -along);
    P.x += vx * step; P.y += vy * step; P.moving = true; P.step += dt * (dirt ? 9 : 13); P.digging = dirt;
    if (P.y > 0.3 || vy) scoop(g, S, P.x, P.y, 0.42);
    // logic side of the same scoop: past halfway counts as through the wall
    const tx = Math.round(P.x), ty = Math.round(P.y);
    if (open(S, tx, ty)) { award(g, 10); g.audio.play('dig', { x: px(P.x), rate: 0.9 + Math.random() * 0.3 }); }
    const fx = P.x - tx, fy = P.y - ty;
    if (Math.abs(fx) > 0.12) join(S, fx > 0 ? tx : tx - 1, ty, 3);
    if (Math.abs(fy) > 0.12) join(S, tx, fy > 0 ? ty : ty - 1, 2);
    if (dirt && Math.random() < dt * 14) g.fx.burst(px(P.x + vx * 0.4), py(P.y + vy * 0.4), { color: biome(g).bits[0], count: 2, speed: 60, life: 0.3, gravity: 220 });
    // In 1982 the music walked when you walked. Classic keeps that.
    if (g.rules === 'classic' && (S.tuneT -= dt) <= 0) { S.tuneT += 0.135; if (S.tuneT < 0) S.tuneT = 0; g.audio.play('tune' + S.tune); S.tune = (S.tune + 1) % TUNE.length; }
  }

  // ---- the pump ---------------------------------------------------------------------------------------
  const targets = (S) => (S.worm && S.worm.tail && S.worm.tail.t > 0.6 ? S.mobs.concat([S.worm.tail]) : S.mobs);
  function usePump(g, S, dt) {
    const P = S.p, i = g.input, press = i.pressed('a'), h = S.hose;
    if (h && h.target) {
      const e = h.target;
      if (e.puff <= 0 || (e.kind !== 'tail' && S.mobs.indexOf(e) < 0)) { S.hose = null; return; }
      h.cool -= dt; h.hold = i.isDown('a') ? h.hold + dt : 0;
      if ((press && h.cool <= 0) || h.hold > 0.32) { h.cool = 0.1; h.hold = 0; squeeze(g, S, e); }
      return;
    }
    if (h) {
      h.len += 15 * dt;
      const x = P.x + DIRS[h.d][0] * h.len, y = P.y + DIRS[h.d][1] * h.len;
      for (const e of targets(S)) {
        if (e.mode === 'ghost' || Math.abs(e.x - x) > 0.52 || Math.abs(e.y - y) > 0.52) continue;
        if (e.kind === 'mole' && e.look === (h.d + 2) % 4 && e.puff <= 0) { // the drill end shrugs it off
          g.audio.play('clang', { x: px(e.x) }); g.fx.burst(px(x), py(y), { color: WHITE, count: 6, speed: 130, life: 0.25 }); g.fx.text(px(e.x), py(e.y) - 18, 'NOT THE DRILL', { size: 8, color: WHITE }); S.hose = null; return;
        }
        h.target = e; h.hold = 0; h.cool = 0.12; h.wait = 0; squeeze(g, S, e); return;
      }
      if (h.len > 2.7 || !dug(S, x, y) || !inside(Math.round(x), Math.round(y)) || rockAt(S, Math.round(x), Math.round(y))) S.hose = null;
      return;
    }
    if (press) { S.hose = { d: P.face, len: 0.35, target: null, wait: 0.17, hold: 0, cool: 0 }; g.audio.play('nozzle', { x: px(P.x) }); }
  }
  function squeeze(g, S, e) {
    e.puff++; e.puffT = 1; e.fire = 0;
    g.audio.play('squeeze', { x: px(e.x), rate: 0.8 + e.puff * 0.25 });
    if (e.puff < 4) return;
    S.hose = null;
    if (e.kind === 'tail') { hurtWorm(g, S, 5, e.x, e.y); S.worm.tail = null; return; }
    if (e.kind === 'puffer') { S.bombs.push({ x: e.x, y: e.y, t: 0.7, r: 2, puff: true }); remove(S, e); g.audio.play('fuse', { x: px(e.x) }); scorePop(g, S, e); return; }
    const side = DIRS[S.p.face][0] !== 0;
    remove(S, e); scorePop(g, S, e, side);
    g.fx.explode(px(e.x), py(e.y), { color: MOB[e.kind].color, scale: 1.3 }); g.fx.shake(4, 0.18); g.fx.hitstop(0.04);
    g.audio.play('pop', { x: px(e.x) });
  }
  function scorePop(g, S, e, side) {
    link(g, S);
    // Surface pops pay like the top layer. Dragons pay double from the side.
    award(g, [200, 300, 400, 500][band(e.y)] * (e.kind === 'dragon' && side ? 2 : e.kind === 'mole' ? 2 : 1), e.x, e.y);
    if (S.time - S.popT <= 1) g.medal('pop');
    S.popT = S.time;
  }
  function remove(S, e) { const i = S.mobs.indexOf(e); if (i >= 0) S.mobs.splice(i, 1); if (S.hose && S.hose.target === e) S.hose = null; }

  // ---- monsters ----------------------------------------------------------------------------------------
  function stroll(e, dist, turn) { // centre to centre; turn() picks the next way
    let n = 0;
    while (dist > 1e-6 && n++ < 5 && (e.dx || e.dy)) {
      const p = e.dx ? e.x : e.y, s = e.dx || e.dy, next = s > 0 ? Math.floor(p + 1e-6) + 1 : Math.ceil(p - 1e-6) - 1, d = Math.abs(next - p);
      if (dist < d) { if (e.dx) e.x += s * dist; else e.y += s * dist; return; }
      if (e.dx) e.x = next; else e.y = next;
      dist -= d; turn(e);
    }
  }
  function pickWay(g, S, e) {
    const x = Math.round(e.x), y = Math.round(e.y), r = g.rng('mob' + g.level), P = S.p, back = e.dx || e.dy ? DIRS.findIndex((d) => d[0] === -e.dx && d[1] === -e.dy) : -1;
    const digs = e.kind === 'mole';
    let ways = [0, 1, 2, 3].filter((d) => d !== back && inside(x + DIRS[d][0], y + DIRS[d][1]) && !rockAt(S, x + DIRS[d][0], y + DIRS[d][1]) && (joined(S, x, y, d) || (digs && y + DIRS[d][1] > 0)));
    if (!ways.length) { ways = back >= 0 && joined(S, x, y, back) && !rockAt(S, x + DIRS[back][0], y + DIRS[back][1]) ? [back] : []; if (!ways.length) { e.dx = e.dy = 0; return; } }
    let d = ways[Math.floor(r() * ways.length)];
    if (e.run) d = ways.reduce((a, w) => (DIRS[w][0] < DIRS[a][0] ? w : a), ways[0]);
    else if (r() < Math.min(0.85, 0.5 + g.level * 0.04)) { let low = 1e9; ways.forEach((w) => { const q = Math.abs(x + DIRS[w][0] - P.x) + Math.abs(y + DIRS[w][1] - P.y); if (q < low) { low = q; d = w; } }); }
    e.dx = DIRS[d][0]; e.dy = DIRS[d][1]; e.look = d; if (d % 2) e.side = d;
  }
  function pace(g, S, e) {
    const late = Math.min(0.9, S.time / 90), last = S.mobs.length === 1 ? 1.25 : 1;
    return Math.min(4.3, (2.2 + (g.level - 1) * 0.13 + late) * last) * MOB[e.kind].v;
  }
  function moveMob(g, S, e, dt) {
    const P = S.p;
    e.t += dt;
    if (e.puff > 0) { if ((e.puffT -= dt) <= 0) { e.puff--; e.puffT = 0.55; if (S.hose && S.hose.target === e && e.puff <= 0) S.hose = null; } return; }
    if (e.stun > 0) { e.stun -= dt; return; }
    if (e.mode === 'ghost') {
      // Eyes in the dirt. Heads for you, or for daylight if it is the last one.
      const tx = e.run ? e.x : P.x, ty = e.run ? 0 : P.y, dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1, v = (e.run ? 2.2 : 1.75 + g.level * 0.04) * dt;
      e.x += dx / l * Math.min(v, l); e.y += dy / l * Math.min(v, l); e.far += v; if (Math.abs(dx) > 0.2) e.side = dx < 0 ? 1 : 3;
      const cx = Math.round(e.x), cy = Math.round(e.y);
      if (e.run ? e.y < 0.05 : e.far > 1.3 && inside(cx, cy) && S.open[at(cx, cy)] && !rockAt(S, cx, cy) && Math.abs(e.x - cx) < 0.22 && Math.abs(e.y - cy) < 0.22) {
        e.x = cx; e.y = cy; e.mode = 'walk'; e.dx = e.dy = 0; e.far = 0;
        e.ghostT = Math.max(3.5, 11 - S.time * 0.1 - g.level * 0.7) + Math.random() * 5; pickWay(g, S, e);
      }
      return;
    }
    if (S.mobs.length === 1 && !S.worm && !e.run) { S.lastT = (S.lastT || 0) + dt; if (S.lastT > 5) { e.run = 1; e.fire = 0; if (e.y > 0.5) { e.mode = 'ghost'; e.far = 0; } g.fx.text(px(e.x), py(e.y) - 20, 'RUNNING FOR IT', { size: 9, color: WHITE }); return; } }
    if (e.run && Math.round(e.y) === 0) { // on the grass, off to the left
      e.y = 0; e.dx = -1; e.dy = 0; e.look = e.side = 1; e.x -= 3.1 * dt;
      if (e.x < -0.8) { remove(S, e); g.audio.play('escape', { x: 0 }); }
      return;
    }
    if (e.kind === 'dragon') {
      if (e.fire) {
        e.fireT -= dt;
        if (e.fire === 1 && e.fireT <= 0) { e.fire = 2; e.fireT = 0.75; g.audio.play('flame', { x: px(e.x) }); S.fires.push({ e: e, x: Math.round(e.x), y: Math.round(e.y), d: e.side, t: 0 }); } else if (e.fire === 2 && e.fireT <= 0) { e.fire = 0; e.fireT = 3.2 + Math.random() * 3.5; }
        return;
      }
      e.fireT -= dt;
      if (e.fireT <= 0 && Math.abs(e.y - Math.round(e.y)) < 0.1 && Math.abs(P.y - e.y) < 0.6 && Math.abs(P.x - e.x) < 4.5) {
        e.fire = 1; e.fireT = 0.75; e.side = e.look = P.x > e.x ? 3 : 1; g.audio.play('inhale', { x: px(e.x) }); return;
      }
    }
    if (e.kind !== 'mole' && (e.ghostT -= dt) <= 0) { e.mode = 'ghost'; e.far = 0; e.dx = e.dy = 0; g.audio.play('ghost', { x: px(e.x) }); return; }
    if (!e.dx && !e.dy) { pickWay(g, S, e); if (!e.dx && !e.dy) return; }
    const slow = e.kind === 'mole' && !dug(S, e.x + e.dx * 0.4, e.y + e.dy * 0.4) ? 0.75 : 1;
    if (e.kind === 'mole') {
      scoop(g, S, e.x, e.y, 0.42);
      const tx = Math.round(e.x), ty = Math.round(e.y); open(S, tx, ty);
      const fx = e.x - tx, fy = e.y - ty; if (Math.abs(fx) > 0.2) join(S, fx > 0 ? tx : tx - 1, ty, 3); if (Math.abs(fy) > 0.2) join(S, tx, fy > 0 ? ty : ty - 1, 2);
    }
    if (rockAt(S, Math.round(e.x + e.dx * 0.6), Math.round(e.y + e.dy * 0.6)) && (Math.round(e.x + e.dx * 0.6) !== Math.round(e.x) || Math.round(e.y + e.dy * 0.6) !== Math.round(e.y))) { e.dx = -e.dx; e.dy = -e.dy; e.look = (e.look + 2) % 4; if (e.look % 2) e.side = e.look; }
    stroll(e, pace(g, S, e) * slow * dt, (o) => pickWay(g, S, o));
  }
  /** How many tiles of tunnel a flame can fill. */
  function flameReach(S, f) {
    let n = 0;
    while (n < 3 && joined(S, f.x + DIRS[f.d][0] * n, f.y, f.d) && !rockAt(S, f.x + DIRS[f.d][0] * (n + 1), f.y)) n++;
    return Math.min(n, f.t * 11);
  }

  // ---- rocks, dynamite, lava -----------------------------------------------------------------------------
  const PILE = [0, 1000, 2500, 4000, 6000, 8000, 10000, 12000, 15000];
  function moveRocks(g, S, dt) {
    const P = S.p;
    for (const k of S.rocks) {
      if (k.state === 'gone') continue;
      const x = Math.round(k.x), y = Math.round(k.y);
      if (k.state === 'grow') { if ((k.t -= dt) <= 0) { k.state = 'idle'; if (S.open[at(x, y)]) k.state = 'gone'; } continue; }
      if (k.state === 'idle') {
        const under = Math.abs(P.x - x) < 0.6 && Math.abs(P.y - y - 1) < 0.6; // hold it up as long as you dare
        if (y + 1 < ROWS && S.open[at(x, y + 1)] && !under) { k.state = 'wobble'; k.t = 0.85; g.audio.play('creak', { x: px(x) }); }
      } else if (k.state === 'wobble') {
        if ((k.t -= dt) <= 0) { k.state = 'fall'; k.from = k.y; open(S, x, y); join(S, x, y, 2); g.audio.play('drop', { x: px(x) }); }
      } else {
        k.y += 9 * dt;
        scoop(g, S, k.x, Math.min(k.y, ROWS - 1), 0.42);
        S.mobs.slice().forEach((e) => { if (e.mode !== 'ghost' && Math.abs(e.x - k.x) < 0.68 && Math.abs(e.y - k.y) < 0.75) { remove(S, e); k.hits.push(e.kind); S.squash.push({ x: e.x, y: e.y, kind: e.kind, k: k, t: 0 }); g.audio.play('hit', { x: px(e.x) }); } });
        if (S.phase === 'play' && P.safe <= 0 && Math.abs(P.x - k.x) < 0.6 && P.y > k.y - 0.2 && P.y - k.y < 0.7) lose(g, S, 'FLAT');
        const w = S.worm;
        if (w && w.dying <= 0 && w.segs.some((q) => Math.hypot(q.x - k.x, q.y - k.y) < 1.2)) { k.state = 'gone'; g.fx.explode(px(k.x), py(k.y), { color: '#b0906a', scale: 1.4 }); hurtWorm(g, S, 6, k.x, k.y); continue; }
        const f = Math.floor(k.y + 1e-6), nx = f + 1;
        const stop = nx >= ROWS || !joined(S, x, f, 2) || S.rocks.some((o) => o !== k && o.state !== 'gone' && o.state !== 'fall' && Math.round(o.x) === x && Math.round(o.y) === nx);
        if (stop && k.y >= f) {
          k.y = f; k.state = 'gone'; S.drops++;
          g.fx.burst(px(x), py(k.y), { color: ['#e8d2b0', '#86694a', '#b0906a'], count: 22, speed: 190, life: 0.6, gravity: 300, size: 5 }); g.fx.shake(5, 0.22); g.audio.play('smash', { x: px(x) });
          if (k.hits.length) { k.hits.forEach(() => link(g, S)); award(g, PILE[Math.min(8, k.hits.length)], x, k.y); g.fx.hitstop(0.06); if (k.hits.length > 1) g.medal('rock'); }
          if (S.drops === 2 && !S.veg && !S.worm) { const v = vegOf(g.level); S.veg = { kind: v[0], n: v[1], x: HX, y: HY, t: 12 }; if (open(S, HX, HY)) scoop(g, S, HX, HY, 0.42); g.audio.play('fruit'); g.fx.ring(px(HX), py(HY), { color: YEL, r: 70, life: 0.7 }); }
        }
      }
    }
    S.squash = S.squash.filter((q) => { q.y = Math.max(q.y, q.k.y); q.t += dt; return q.k.state === 'fall' || q.t < 0.5; });
  }
  function blast(g, S, x, y, r) {
    cavern(g, S, x, y, r);
    g.fx.explode(px(x), py(y), { color: ORANGE, scale: 2.4 }); g.fx.shake(10, 0.4); g.fx.flash('#ffb060', 0.12); g.audio.play('bigExplode', { x: px(x) });
    let n = 0;
    S.mobs.slice().forEach((e) => {
      if (Math.hypot(e.x - x, e.y - y) > r + 0.3) return;
      remove(S, e); n++;
      if (e.kind === 'puffer') { S.bombs.push({ x: e.x, y: e.y, t: 0.35, r: 2, puff: true }); }
      link(g, S); award(g, 400 * n, e.x, e.y); g.fx.explode(px(e.x), py(e.y), { color: MOB[e.kind].color });
      if (S.time - S.popT <= 1) g.medal('pop'); S.popT = S.time;
    });
    S.rocks.forEach((k) => { if (k.state === 'idle' && Math.hypot(k.x - x, k.y - y) < r + 1.1) { k.state = 'wobble'; k.t = 0.4; } });
    S.magma.forEach((m) => { if (m.t < 0 && Math.hypot(m.x - x, m.y - y) < r + 0.6) m.t = 0.5; });
    S.gems = S.gems.filter((q) => { if (Math.hypot(q.x - x, q.y - y) > r) return true; takeGem(g, S, q); return false; });
    if (S.worm && S.worm.segs.some((q) => Math.hypot(q.x - x, q.y - y) < r + 0.9)) hurtWorm(g, S, 5, x, y);
    if (S.phase === 'play' && S.p.safe <= 0 && Math.hypot(S.p.x - x, S.p.y - y) < r - 0.1) lose(g, S, 'YOUR OWN FUSE');
  }
  function takeGem(g, S, q) {
    link(g, S); award(g, [50, 100, 150, 250][q.k], q.x, q.y, { size: 9 });
    g.audio.play('gem', { x: px(q.x), rate: 1 + Math.min(12, S.combo) * 0.06 }); g.fx.burst(px(q.x), py(q.y), { color: [LIME, CYAN, PINK, YEL][q.k], count: 10, speed: 130, life: 0.4 });
  }
  function moveHazards(g, S, dt) {
    const P = S.p;
    S.bombs = S.bombs.filter((b) => { b.t -= dt; if (b.t > 0) return true; blast(g, S, b.x, b.y, b.r); return false; });
    for (const m of S.magma) {
      if (m.t < 0) { // sealed until somebody opens the tile next door
        for (let d = 0; d < 4; d++) { const x = m.x + DIRS[d][0], y = m.y + DIRS[d][1]; if (inside(x, y) && y > 0 && S.open[at(x, y)]) { m.t = 1; g.audio.play('creak', { x: px(m.x), rate: 1.6 }); break; } }
      } else if (m.t < 50 && (m.t -= dt) <= 0) {
        m.t = 99; open(S, m.x, m.y); scoop(g, S, m.x, m.y, 0.42); g.audio.play('hiss', { x: px(m.x) }); g.fx.shake(4, 0.3);
        for (let d = 0; d < 4; d++) { const x = m.x + DIRS[d][0], y = m.y + DIRS[d][1]; if (inside(x, y) && y > 0 && S.open[at(x, y)]) { join(S, m.x, m.y, d); for (let k = 1; k < 4; k++) scoop(g, S, m.x + DIRS[d][0] * k / 4, m.y + DIRS[d][1] * k / 4, 0.42); } }
        S.lava.push({ x: m.x, y: m.y, t: 5, flow: 0.28, vol: 6, hot: 0 });
      }
    }
    // Lava runs down first and sideways when it must, a tile at a time.
    S.lava.slice().forEach((q) => {
      q.t -= dt; q.hot += dt;
      if (q.vol <= 0 || (q.flow -= dt) > 0) return;
      const go = (d) => joined(S, q.x, q.y, d) && q.y + DIRS[d][1] > 0 && !S.lava.some((o) => o.x === q.x + DIRS[d][0] && o.y === q.y + DIRS[d][1]);
      const ways = go(2) ? [2] : [1, 3].filter(go);
      ways.forEach((d) => S.lava.push({ x: q.x + DIRS[d][0], y: q.y + DIRS[d][1], t: 4.5, flow: 0.28, vol: Math.floor((q.vol - 1) / ways.length + (ways.length > 1 ? 0.5 : 0)), hot: 0 }));
      q.vol = 0;
    });
    S.lava = S.lava.filter((q) => q.t > 0);
    for (const q of S.lava) {
      if (q.t < 0.6) continue; // crusted over
      S.mobs.slice().forEach((e) => { if (e.mode !== 'ghost' && Math.abs(e.x - q.x) < 0.6 && Math.abs(e.y - q.y) < 0.6) { remove(S, e); link(g, S); award(g, 1500, e.x, e.y); g.fx.explode(px(e.x), py(e.y), { color: '#ff6a1f', scale: 1.3 }); g.audio.play('pop', { x: px(e.x), rate: 0.7 }); } });
      if (S.phase === 'play' && P.safe <= 0 && Math.abs(P.x - q.x) < 0.62 && Math.abs(P.y - q.y) < 0.62) lose(g, S, 'WELL DONE');
    }
    S.fires = S.fires.filter((f) => {
      f.t += dt;
      if (f.t > 0.75 || S.mobs.indexOf(f.e) < 0 || f.e.puff > 0) return false;
      const n = flameReach(S, f), along = (P.x - f.x) * DIRS[f.d][0];
      if (S.phase === 'play' && P.safe <= 0 && Math.abs(P.y - f.y) < 0.5 && along > 0.3 && along < n + 0.35) lose(g, S, 'EXTRA CRISPY');
      return true;
    });
  }
  function pickups(g, S, dt) {
    const P = S.p, near = (q, r) => Math.abs(q.x - P.x) < r && Math.abs(q.y - P.y) < r;
    S.gems = S.gems.filter((q) => { if (!near(q, 0.6)) return true; takeGem(g, S, q); return false; });
    S.sticks = S.sticks.filter((q) => { if (!near(q, 0.6)) return true; S.ammo = Math.min(5, S.ammo + 1); g.audio.play('powerup', { x: px(q.x) }); g.fx.text(px(q.x), py(q.y) - 14, 'DYNAMITE', { color: RED, size: 9 }); return false; });
    if (S.veg) {
      if (near(S.veg, 0.7)) { award(g, S.veg.n, S.veg.x, S.veg.y); g.audio.play('coin'); g.audio.play('powerup'); g.fx.burst(px(S.veg.x), py(S.veg.y), { color: [ORANGE, LIME], count: 18 }); S.basket.push(S.veg.kind); if (S.basket.length >= 3) g.medal('veg'); S.veg = null; } else if ((S.veg.t -= dt) <= 0) S.veg = null;
    }
    if (g.rules === 'remix' && g.input.pressed('b') && S.ammo > 0 && S.bombs.length < 2) { S.ammo--; S.bombs.push({ x: Math.round(P.x), y: Math.max(1, Math.round(P.y)), t: 1.7, r: 1.8 }); g.audio.play('fuse', { x: px(P.x) }); }
  }

  // ---- the old thing ------------------------------------------------------------------------------------------
  const rage = (w) => (w.hp > w.max * 2 / 3 ? 1 : w.hp > w.max / 3 ? 2 : 3);
  function hurtWorm(g, S, n, x, y) {
    const w = S.worm; if (!w || w.dying > 0 || w.hot > 0.3) return;
    const was = rage(w);
    w.hp -= n; w.hot = 0.6; link(g, S); award(g, 1000, x, y);
    g.fx.explode(px(x), py(y), { color: PINK, scale: 2 }); g.fx.shake(10, 0.4); g.fx.hitstop(0.1); g.audio.play('roar', { x: px(x) });
    if (w.hp <= 0) { w.dying = 2.6; w.mark = null; w.tail = null; S.mobs = []; S.bombs = []; g.music.stop(); g.fx.hitstop(0.15); if (!w.segs.length) w.segs = [0, 1, 2, 3, 4].map((i) => ({ x: clamp(x + i * 1.1 - 2, 1, 18), y: y, a: 0 })); } else if (rage(w) !== was) g.fx.text(400, 120, rage(w) === 2 ? 'IT FELT THAT' : 'IT IS AWAKE NOW', { color: PINK, size: 14, life: 1.8 });
  }
  function aimLunge(g, S) {
    const w = S.worm, P = S.p, r = g.rng('boss' + g.level), kind = rage(w) === 1 ? Math.floor(r() * 2) : Math.floor(r() * 3), s = r() < 0.5 ? 1 : -1;
    let dx = s, dy = 0;
    if (kind === 1) { dx = 0; dy = s; } else if (kind === 2) { dx = s * 0.8; dy = (r() < 0.5 ? 1 : -1) * 0.6; }
    const y = clamp(P.y, 1.5, 11.5), back = kind === 1 ? 17 : 24;
    w.mark = { x: P.x, y: y, dx: dx, dy: dy }; w.x = P.x - dx * back; w.y = y - dy * back; w.dx = dx; w.dy = dy;
    // start just off the screen, wherever that line enters it
    while (w.x < -3 || w.x > COLS + 2 || w.y < -4 || w.y > ROWS + 3) { w.x += dx * 0.5; w.y += dy * 0.5; if ((w.x - P.x) * dx + (w.y - y) * dy > 0) break; }
    w.act = 'warn'; w.t = Math.max(0.95, 1.35 - rage(w) * 0.1); g.audio.play('rumble', { x: px(clamp(w.x, 0, 19)) });
  }
  function moveWorm(g, S, dt) {
    const w = S.worm, P = S.p, r = g.rng('boss' + g.level), ph = rage(w);
    w.hot = Math.max(0, w.hot - dt);
    if (w.dying > 0) {
      const n = Math.ceil(w.dying * 5); w.dying -= dt;
      if (Math.ceil(w.dying * 5) !== n && w.segs.length) { const q = w.segs.pop(); g.fx.explode(px(q.x), py(q.y), { color: n % 2 ? PINK : ORANGE, scale: 1.8 }); g.fx.shake(6, 0.2); g.audio.play('pop', { x: px(q.x), rate: 0.5 + Math.random() * 0.4 }); cavern(g, S, q.x, q.y, 1.2); }
      if (w.dying <= 0) { S.worm = null; award(g, 8000 * g.level / 5, HX, HY, { size: 20 }); g.medal('boss'); g.fx.flash('#fff', 0.3); g.audio.play('bigExplode'); clear(g, S); }
      return;
    }
    // housekeeping: rocks grow back, dynamite turns up, old tunnels close
    if ((w.rockT -= dt) <= 0) { w.rockT = 7; if (S.rocks.filter((k) => k.state !== 'gone').length < 4) for (let i = 0; i < 40; i++) { const x = 1 + Math.floor(r() * 18), y = 2 + Math.floor(r() * 5); if (!S.open[at(x, y)] && !rockAt(S, x, y)) { S.rocks.push({ x: x, y: y, state: 'grow', t: 1, from: y, hits: [] }); break; } } S.rocks = S.rocks.filter((k) => k.state !== 'gone'); }
    if ((w.stickT -= dt) <= 0) { w.stickT = 11; if (S.sticks.length < 2) S.sticks.push({ x: 1 + Math.floor(r() * 18), y: 2 + Math.floor(r() * 10) }); }
    for (let y = 1; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const k = at(x, y); if (!S.open[k]) continue;
      const near = Math.hypot(x - P.x, y - P.y) < 2.6 || (w.tail && Math.hypot(x - w.tail.x, y - w.tail.y) < 3) || w.segs.some((q) => Math.hypot(x - q.x, y - q.y) < 1.8) || S.mobs.some((e) => Math.hypot(x - e.x, y - e.y) < 2) || S.rocks.some((o) => o.state === 'fall' && Math.round(o.x) === x);
      S.age[k] = near ? Math.min(S.age[k], 6) : S.age[k] + dt;
      if (S.age[k] > 11 + (x * 7 + y * 5) % 6) refill(g, S, x, y);
    }
    w.t -= dt;
    const swim = (v) => {
      w.x += w.dx * v * dt; w.y += w.dy * v * dt; w.inside += v * dt;
      const last = w.trail[0];
      if (!last || Math.hypot(last[0] - w.x, last[1] - w.y) > 0.2) { w.trail.unshift([w.x, w.y]); if (w.trail.length > 90) w.trail.pop(); if (w.x > -1 && w.x < COLS && w.y > 0.6 && w.y < ROWS) cavern(g, S, w.x, w.y, 1.02); }
      w.segs = [];
      for (let i = 0; i < 10; i++) { const q = w.trail[i * 4]; if (!q) break; const n = w.trail[Math.max(0, i * 4 - 2)]; w.segs.push({ x: i ? q[0] : w.x, y: i ? q[1] : w.y, a: i ? Math.atan2(n[1] - q[1], n[0] - q[0]) : Math.atan2(w.dy, w.dx) }); }
      return w.segs.length > 5 && w.segs.every((q) => q.x < -1.3 || q.x > COLS + 0.3 || q.y < -1.4 || q.y > ROWS + 0.4);
    };
    if (w.act === 'wait') { if (w.t <= 0) { w.n++; const step = w.n % 5; if (step === 3) { w.act = 'tail'; w.t = 6.5; poke(g, S); } else if (step === 0) { startSwim(S); g.audio.play('rumble'); } else aimLunge(g, S); } } else if (w.act === 'warn') {
      g.fx.shake(2.5, 0.1);
      if (w.t <= 0) { w.act = 'lunge'; w.trail = []; w.inside = 0; w.again = ph > 1 && !w.again; g.audio.play('roar', { x: px(clamp(w.x, 0, 19)) }); }
    } else if (w.act === 'lunge') {
      if (swim(10 + ph * 1.5)) { w.segs = []; w.mark = null; if (w.again) aimLunge(g, S); else { w.act = 'wait'; w.t = 1.2; if (ph > 1 && S.mobs.length < 2) hatch(g, S); } }
    } else if (w.act === 'swim') {
      // Slow lap through the middle: this is the one to drop rocks on.
      if (w.t > 0) { const a = Math.atan2(P.y - w.y, P.x - w.x), c = Math.atan2(w.dy, w.dx); let q = Math.atan2(Math.sin(a - c), Math.cos(a - c)); q = clamp(q, -0.85 * dt, 0.85 * dt); w.dx = Math.cos(c + q); w.dy = Math.sin(c + q); if (w.y < 1.5) w.dy = Math.max(w.dy, 0.05); }
      if (swim(2.2 + ph * 0.35) && w.t < 0) { w.segs = []; w.act = 'wait'; w.t = 1; }
    } else if (w.act === 'tail') { const q = w.tail; if (!q || w.t <= 0) { w.tail = null; w.act = 'wait'; w.t = 1; } else { q.t += dt; if (q.puff > 0 && (q.puffT -= dt) <= 0) { q.puff--; q.puffT = 0.55; if (!q.puff && S.hose) S.hose = null; } if (q.puff) w.t = Math.max(w.t, 1.2); } }
    if (P.safe <= 0 && S.phase === 'play' && w.segs.some((q, i) => Math.hypot(q.x - P.x, q.y - P.y) < (i ? 1.05 : 1.2))) lose(g, S, 'SWALLOWED');
  }
  function startSwim(S) { const w = S.worm, s = S.p.x < 10 ? -1 : 1; w.act = 'swim'; w.t = 8; w.trail = []; w.x = s < 0 ? COLS + 2 : -3; w.y = 3 + Math.random() * 7; w.dx = s < 0 ? -1 : 1; w.dy = 0; w.inside = 0; }
  function poke(g, S) { // the tail comes up near you, wagging, in a pocket of its own
    const w = S.worm, r = g.rng('boss' + g.level), P = S.p; let x = 10, y = 6;
    for (let i = 0; i < 60; i++) { x = 2 + Math.floor(r() * 16); y = 2 + Math.floor(r() * 9); const d = Math.hypot(x - P.x, y - P.y); if (d > 3 && d < 7 && !rockAt(S, x, y) && !rockAt(S, x - 1, y) && !rockAt(S, x + 1, y)) break; }
    S.rocks = S.rocks.filter((k) => Math.abs(k.x - x) > 1.5 || Math.abs(k.y - y) > 0.5);
    tunnel(g, S, x - 1, y, 3, 2);
    w.tail = { kind: 'tail', mode: 'walk', x: x, y: y, puff: 0, puffT: 0, t: 0, look: -1 }; g.audio.play('creak', { x: px(x), rate: 0.6 }); g.fx.burst(px(x), py(y), { color: biome(g).bits[0], count: 20, speed: 150, gravity: 300 });
  }
  function hatch(g, S) {
    const r = g.rng('boss' + g.level), cells = []; for (let y = 2; y < ROWS; y++) for (let x = 1; x < COLS - 1; x++) if (S.open[at(x, y)] && Math.hypot(x - S.p.x, y - S.p.y) > 5) cells.push([x, y]);
    if (!cells.length) return;
    const c = cells[Math.floor(r() * cells.length)], e = mob(r() < 0.5 ? 'goggle' : 'puffer', c[0], c[1], r); e.stun = 1.2; S.mobs.push(e); g.fx.ring(px(c[0]), py(c[1]), { color: PINK, r: 60, life: 0.8 }); g.audio.play('ghost', { x: px(c[0]) });
  }

  // ---- losing and winning ---------------------------------------------------------------------------------------
  function lose(g, S, why) {
    if (S.phase !== 'play') return;
    S.phase = 'dying'; S.t = 1.8; S.hose = null; S.why = why;
    g.setLives(g.lives - 1);
    g.audio.play('die', { x: px(S.p.x) }); g.fx.explode(px(S.p.x), py(S.p.y), { color: ORANGE, scale: 1.6 }); g.fx.shake(10, 0.45); g.fx.hitstop(0.09);
    g.fx.text(clamp(px(S.p.x), 110, 690), py(S.p.y) - 30, why, { color: WHITE, size: 10, life: 1.6 });
  }
  function clear(g, S) { S.phase = 'clear'; S.t = 1.9; S.hose = null; S.lastT = 0; g.audio.play('levelup'); g.fx.ring(px(S.p.x), py(S.p.y), { color: YEL, r: 160, life: 0.8 }); }

  function play(g, S, dt) {
    S.time += dt;
    moveHero(g, S, dt); usePump(g, S, dt); pickups(g, S, dt);
    S.mobs.slice().forEach((e) => moveMob(g, S, e, dt));
    moveRocks(g, S, dt); moveHazards(g, S, dt);
    if (S.worm) moveWorm(g, S, dt);
    if (S.comboT > 0 && (S.comboT -= dt) <= 0) S.combo = 0;
    if (S.phase !== 'play') return;
    const P = S.p;
    if (P.safe <= 0) for (const e of S.mobs) if (e.puff <= 0 && e.stun <= 0 && Math.abs(e.x - P.x) < 0.56 && Math.abs(e.y - P.y) < 0.56) { lose(g, S, 'CAUGHT'); return; }
    if (!S.mobs.length && !S.worm && !S.bombs.length && !S.rocks.some((k) => k.state === 'fall')) clear(g, S);
    if (S.mobs.length === 1 && !S.worm && !S.hurry) { S.hurry = true; S.lastT = 0; g.music.play('hurry'); }
    const ghosts = S.mobs.filter((e) => e.mode === 'ghost').length;
    g.music.danger(S.worm ? 0.3 * rage(S.worm) : ghosts * 0.25 + Math.min(0.5, S.time / 120) + (S.mobs.length === 1 ? 0.3 : 0));
  }

  // ---- autopilot -----------------------------------------------------------------------------------------------------
  function think(g, S) {
    const P = S.p, N = COLS * ROWS, cx = clamp(Math.round(P.x), 0, COLS - 1), cy = clamp(Math.round(P.y), 0, ROWS - 1), risk = new Float32Array(N), w = S.worm;
    const add = (x, y, r, v) => { for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(ROWS - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(COLS - 1, x + r); i++) { const d = Math.hypot(i - x, j - y); if (d < r) risk[at(i, j)] += v * (1.2 - d / r); } };
    S.mobs.forEach((e) => {
      if (e.puff > 1) return;
      add(e.x, e.y, e.mode === 'ghost' ? 2.6 : 2, 5);
      if (e.kind === 'dragon' && e.mode !== 'ghost') for (let i = -4; i <= 4; i++) { const x = Math.round(e.x) + i, y = Math.round(e.y); if (i && inside(x, y)) risk[at(x, y)] += e.fire ? 12 : 1.6; }
    });
    S.rocks.forEach((k) => { if (k.state === 'wobble' || k.state === 'fall') for (let y = Math.round(k.y) + 1; y < ROWS; y++) risk[at(Math.round(k.x), y)] += 14; else if (k.state === 'idle' && k.y < ROWS - 1) risk[at(k.x, k.y + 1)] += 1.5; });
    S.bombs.forEach((b) => add(b.x, b.y, b.r + 1.2, 30));
    S.lava.forEach((q) => { add(q.x, q.y, 1.6, 25); if (q.y + 1 < ROWS) risk[at(q.x, q.y + 1)] += 15; });
    S.magma.forEach((m) => { if (m.t < 50) add(m.x, m.y, m.t < 0 ? 1.3 : 2.2, 12); });
    if (w) {
      w.segs.forEach((q) => add(q.x, q.y, 3.2, 14));
      if (w.act === 'swim') add(w.x + w.dx * 2.5, w.y + w.dy * 2.5, 3.6, 12);
      if (w.mark) for (let k = 0; k < N; k++) { const x = k % COLS - w.mark.x, y = Math.floor(k / COLS) - w.mark.y, off = Math.abs(x * w.mark.dy - y * w.mark.dx); if (off < 2.1) risk[k] += 14 * (2.3 - off); }
    }
    // Dijkstra on a small board: a plain scan is plenty
    const cost = new Float32Array(N).fill(1e9), from = new Int8Array(N).fill(-1), done = new Uint8Array(N), start = at(cx, cy); cost[start] = 0;
    const want = new Float32Array(N);
    S.mobs.forEach((e) => { if (e.mode !== 'ghost' && inside(Math.round(e.x), Math.round(e.y))) want[at(Math.round(e.x), Math.round(e.y))] = 40; });
    if (w && w.tail) want[at(w.tail.x, w.tail.y)] = 90;
    S.gems.forEach((q) => { want[at(q.x, q.y)] += w ? 5 : 9; }); S.sticks.forEach((q) => { want[at(q.x, q.y)] += 12; }); if (S.veg) want[at(HX, HY)] += 60;
    let best = -1, top = -1e9, calm = start, low = risk[start];
    for (let n = 0; n < N; n++) {
      let k = -1, m = 1e9; for (let i = 0; i < N; i++) if (!done[i] && cost[i] < m) { m = cost[i]; k = i; }
      if (k < 0 || m > 60) break;
      done[k] = 1; const x = k % COLS, y = (k - x) / COLS;
      if (want[k] && k !== start) { const v = want[k] / (cost[k] + 1.2); if (v > top) { top = v; best = k; } }
      if (risk[k] + cost[k] * 0.8 < low) { low = risk[k] + cost[k] * 0.8; calm = k; }
      for (let d = 0; d < 4; d++) { const a = x + DIRS[d][0], b = y + DIRS[d][1]; if (!inside(a, b) || rockAt(S, a, b)) continue; const c = cost[k] + (joined(S, x, y, d) ? 0.22 : 0.36) + risk[at(a, b)] * 0.6; if (c < cost[at(a, b)]) { cost[at(a, b)] = c; from[at(a, b)] = d; } }
    }
    const scared = risk[start] > 7 || best < 0;
    let to = scared ? calm : best, d = -1;
    while (to >= 0 && to !== start && from[to] >= 0) { d = from[to]; to = at(to % COLS - DIRS[d][0], Math.floor(to / COLS) - DIRS[d][1]); }
    if (d < 0 && scared && best < 0 && risk[start] < 3) d = Math.floor(S.clock / 1.5) % 4;
    return { d: d, scared: scared, risk: risk[start] };
  }
  function autopilot(g, out) {
    const S = g.state, P = S.p;
    if (S.phase !== 'play') return;
    const tap = Math.floor(S.clock * 9) % 2 === 0;
    const bad = (S.worm && (S.worm.mark || S.worm.segs.some((q) => Math.hypot(q.x - P.x, q.y - P.y) < 3.5))) || S.bombs.some((b) => Math.hypot(b.x - P.x, b.y - P.y) < b.r + 0.5);
    if (S.hose && S.hose.target && !bad) { // finish the job unless something is about to land on us
      const close = S.mobs.some((e) => e !== S.hose.target && e.puff <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 1.3) || S.fires.some((f) => f.y === Math.round(P.y) && Math.abs(f.x - P.x) < 4);
      if (!close) { out.a = tap; return; }
    }
    if (!bad && !S.hose) for (const e of targets(S)) {
      if (e.mode === 'ghost' || (e.puff > 0 && S.mobs.some((o) => o !== e && o.puff <= 0 && Math.hypot(o.x - P.x, o.y - P.y) < 1.6))) continue;
      const dx = e.x - P.x, dy = e.y - P.y, d = Math.abs(dy) < 0.4 && Math.abs(dx) < 2.6 ? (dx < 0 ? 1 : 3) : Math.abs(dx) < 0.4 && Math.abs(dy) < 2.6 ? (dy < 0 ? 0 : 2) : -1;
      if (d < 0 || (e.kind === 'mole' && e.puff <= 0 && e.look === (d + 2) % 4)) continue;
      const l = Math.max(Math.abs(dx), Math.abs(dy)); let clearShot = true;
      for (let q = 0.4; q < l - 0.4; q += 0.2) if (!dug(S, P.x + DIRS[d][0] * q, P.y + DIRS[d][1] * q)) clearShot = false;
      if (!clearShot) continue;
      if (P.face !== d) out[NAMES[d]] = true; else out.a = tap;
      return;
    }
    if (S.hose && !bad) return;
    if (S.clock > S.botT) { S.botT = S.clock + 0.13; S.bot = think(g, S); }
    if (S.bot.d >= 0) out[NAMES[S.bot.d]] = true;
    if (g.rules === 'remix' && S.ammo > 0 && !S.bombs.length && tap) {
      const pack = S.mobs.filter((e) => e.mode !== 'ghost' && Math.hypot(e.x - P.x, e.y - P.y) < 2).length;
      out.b = pack >= 2 || (S.worm && S.worm.act === 'swim' && Math.hypot(S.worm.x + S.worm.dx * 3 - P.x, S.worm.y + S.worm.dy * 3 - P.y) < 1.6);
    }
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------
  const drawY = (e) => py(e.y);
  function drawMob(g, ctx, S, e) {
    const x = px(e.x), y = drawY(e), f = Math.floor(e.t * 6) % 2, c = MOB[e.kind].color, side = e.kind === 'mole' ? e.look : e.side || 3;
    if (e.mode === 'ghost') { // only the eyes really show
      g.draw.halo(ctx, x, y, 26, c, 0.5);
      face(g, ctx, e.kind, x, y + Math.sin(e.t * 7) * 2, side, { frame: f, alpha: 0.3 });
      [-7, 7].forEach((o) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x + o, y - 3, 5.5, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#14081f'; const a = Math.atan2(S.p.y - e.y, S.p.x - e.x); ctx.fillRect(x + o + Math.cos(a) * 2.5 - 2, y - 3 + Math.sin(a) * 3 - 2, 4, 4); });
      return;
    }
    const k = e.puff, sx = 1 + k * 0.27 + (k ? Math.sin(e.t * 26) * 0.03 * k : 0), sy = 1 + k * 0.22 - (k ? Math.sin(e.t * 26) * 0.03 * k : 0);
    g.draw.halo(ctx, x, y, 27 + k * 9, c, 0.32 + k * 0.08);
    const heat = e.fire === 1 && Math.floor(S.clock * 14) % 2 === 0;
    ctx.globalAlpha = e.stun > 0 ? 0.55 : 1;
    face(g, ctx, e.kind, x + (e.fire === 1 ? Math.sin(S.clock * 60) * 1.5 : 0), y - 1, side, { frame: k ? 0 : f, hot: heat }, sx, sy);
    ctx.globalAlpha = 1;
    if (e.fire === 1) { const d = DIRS[e.side][0]; g.draw.halo(ctx, x + d * 22, y, 12 + Math.sin(S.clock * 30) * 4, ORANGE, 1); g.draw.text(ctx, '!', x, y - 24, { size: 13, color: ORANGE, align: 'center' }); }
    if (k >= 3) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.7; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 35, y + Math.sin(a) * 33); ctx.lineTo(x + Math.cos(a) * 42, y + Math.sin(a) * 40); ctx.stroke(); }
  }
  function drawFire(g, ctx, S, f) {
    const n = flameReach(S, f), d = DIRS[f.d][0], x0 = px(f.x) + d * 16, y = py(f.y);
    if (n <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [[1, '#ff3300', 15], [0.86, '#ff9a00', 10], [0.6, '#fff2a0', 5]].forEach((q, j) => {
      ctx.fillStyle = q[1]; ctx.beginPath(); ctx.moveTo(x0, y);
      const L = n * T * q[0]; for (let i = 0; i <= 10; i++) ctx.lineTo(x0 + d * L * i / 10, y - q[2] * Math.sin(Math.min(1, i / 6) * 1.6) * (i === 10 ? 0.1 : 1) - Math.sin(S.clock * 40 + i * 2 + j) * 2.5);
      for (let i = 10; i >= 0; i--) ctx.lineTo(x0 + d * L * i / 10, y + q[2] * Math.sin(Math.min(1, i / 6) * 1.6) * (i === 10 ? 0.1 : 1) + Math.sin(S.clock * 37 + i * 2.3 + j) * 2.5);
      ctx.fill();
    });
    ctx.restore(); g.draw.halo(ctx, x0 + d * n * 20, y, 26 + n * 14, ORANGE, 0.6);
  }
  function drawHose(ctx, S) {
    const h = S.hose, P = S.p; if (!h) return;
    const d = DIRS[h.d], x0 = px(P.x) + d[0] * 14, y0 = py(P.y) + (d[0] ? 6 : d[1] * 14), e = h.target, x1 = e ? px(e.x) : px(P.x + d[0] * h.len), y1 = e ? py(e.y) : py(P.y + d[1] * h.len) + (d[0] ? 6 : 0);
    [['#5a6f90', 6], [WHITE, 2.5]].forEach((q) => { ctx.strokeStyle = q[0]; ctx.lineWidth = q[1]; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i <= 8; i++) { const k = i / 8, w = Math.sin(k * Math.PI) * Math.sin(k * 9 + S.clock * 20) * (e ? 3 : 1.5); ctx.lineTo(x0 + (x1 - x0) * k + (d[1] ? w : 0), y0 + (y1 - y0) * k + (d[0] ? w : 0)); } ctx.stroke(); });
    ctx.fillStyle = YEL; if (!e) { ctx.beginPath(); ctx.arc(x1, y1, 5, 0, TAU); ctx.fill(); }
  }
  function drawWorm(g, ctx, S) {
    const w = S.worm, m = w.mark;
    if (m && w.act === 'warn') { // the ground gives it away
      ctx.save(); ctx.translate(px(m.x), py(m.y)); ctx.rotate(Math.atan2(m.dy, m.dx));
      const on = Math.floor(S.clock * 12) % 2, k = 1 - clamp(w.t / 1.3, 0, 1);
      ctx.globalAlpha = 0.12 + 0.2 * k + on * 0.08; ctx.fillStyle = RED; ctx.fillRect(-1000, -44, 2000, 88);
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2.5;
      for (let i = -24; i < 24; i++) { const j = Math.sin(i * 12.9 + Math.floor(S.clock * 20)) * 5; ctx.beginPath(); ctx.moveTo(i * 40, j - 18 + (i % 3) * 14); ctx.lineTo(i * 40 + 11, j - 8 + (i % 2) * 9); ctx.lineTo(i * 40 + 22, j - 16 + (i % 3) * 14); ctx.stroke(); }
      ctx.fillStyle = YEL; for (let i = 0; i < 6; i++) { const a = ((S.clock * 900 + i * 330) % 2000) - 1000; ctx.beginPath(); ctx.moveTo(a + 20, 0); ctx.lineTo(a - 6, -14); ctx.lineTo(a - 6, 14); ctx.fill(); }
      ctx.restore();
    }
    for (let i = w.segs.length - 1; i >= 0; i--) {
      const q = w.segs[i], last = i === w.segs.length - 1 && i > 4, sc = 1 - i * 0.025 + Math.sin(S.clock * 8 - i) * 0.03;
      if (i % 2 === 0) g.draw.halo(ctx, px(q.x), py(q.y), 70, PINK, 0.3);
      g.sprites.draw(ctx, last ? 'wtail' : i ? 'wring' : 'whead', px(q.x), py(q.y), { rot: last ? q.a + Math.PI : q.a, scale: sc, hot: w.hot > 0.45 });
    }
    const t = w.tail;
    if (t) {
      const x = px(t.x), y = py(t.y), up = clamp(t.t / 0.6, 0, 1), k = 1 + t.puff * 0.28, wag = Math.sin(t.t * 9) * 0.35 * (t.puff ? 0.2 : 1);
      g.draw.halo(ctx, x, y, 60 + Math.sin(S.clock * 8) * 8, PINK, 0.8);
      ctx.save(); ctx.translate(x, y + 18); ctx.rotate(-Math.PI / 2 + wag); ctx.scale(up * k, up * k); g.sprites.draw(ctx, 'wtail', 16, 0, { scale: 0.62, hot: t.puff && Math.floor(S.clock * 14) % 2 && t.puff > 2 }); ctx.restore();
      if (!t.puff && Math.floor(S.clock * 4) % 2) g.draw.text(ctx, 'PUMP IT', x, y - 34, { size: 9, color: YEL, align: 'center' });
    }
  }

  // ---- boot ---------------------------------------------------------------------------------------------------------------------
  // The walking tune: sixteen bars' worth of steps, one note per footfall.
  const TUNE = 'G4 B4 D5 B4 G4 B4 D5 . A4 C5 E5 C5 A4 C5 E5 . B4 D5 G5 D5 B4 D5 G5 . F#5 E5 D5 C5 B4 A4 F#4 A4 G4 B4 D5 G5 E5 C5 E5 C5 D5 B4 D5 B4 C5 A4 F#4 D4 G4 D4 B3 D4 G4 A4 B4 C5 D5 . D5 E5 D5 . G4 .'.split(' ');
  const BASS = [98, 0, 147, 0, 98, 0, 147, 0, 110, 0, 165, 0, 110, 0, 165, 0, 123, 0, 196, 0, 123, 0, 196, 0, 147, 0, 110, 0, 73, 0, 73, 0];
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (n) => 440 * Math.pow(2, (SEMI[n[0]] + (n[1] === '#' ? 1 : 0) + (+n[n.length - 1] - 4) * 12 - 9) / 12);
  const sounds = {
    dig: [['noise', 620, 'lowpass', 0, 0.07, 0.16]], nozzle: [['pulse', 520, 900, 0, 0.09, 0.1], ['noise', 4000, 'highpass', 0, 0.08, 0.08]],
    squeeze: [['sine', 160, 420, 0, 0.13, 0.26], ['noise', 1800, 'bandpass', 0, 0.12, 0.16]], pop: [['noise', 2400, 'lowpass', 0, 0.12, 0.4], ['sine', 520, 60, 0, 0.22, 0.3], ['pulse', 900, 1700, 0.06, 0.12, 0.08]],
    ghost: [['sine', 520, 260, 0, 0.45, 0.1], ['sine', 530, 250, 0, 0.45, 0.1]], inhale: [['noise', 700, 'bandpass', 0, 0.6, 0.2], ['sawtooth', 90, 210, 0, 0.6, 0.06]], flame: [['noise', 1300, 'lowpass', 0, 0.65, 0.34], ['sawtooth', 160, 60, 0, 0.5, 0.08]],
    creak: [['sawtooth', 95, 70, 0, 0.14, 0.1], ['sawtooth', 110, 76, 0.22, 0.14, 0.1], ['sawtooth', 88, 64, 0.46, 0.18, 0.1]], drop: [['sine', 700, 120, 0, 0.5, 0.14]], smash: [['noise', 900, 'lowpass', 0, 0.4, 0.42], ['sine', 110, 34, 0, 0.35, 0.36]],
    clang: [['square', 1450, 1200, 0, 0.05, 0.07], ['triangle', 2100, 1900, 0, 0.09, 0.1]], gem: [['sine', 880, 1320, 0, 0.09, 0.14], ['triangle', 1760, 1760, 0.05, 0.14, 0.09]], fruit: [['triangle', 523, 523, 0, 0.09, 0.15], ['triangle', 784, 784, 0.1, 0.16, 0.15]],
    fuse: [['noise', 5200, 'highpass', 0, 0.9, 0.09]], hiss: [['noise', 2600, 'bandpass', 0, 0.9, 0.24], ['sine', 80, 50, 0, 0.8, 0.2]], escape: [['pulse', 700, 1400, 0, 0.3, 0.08]],
    rumble: [['noise', 160, 'lowpass', 0, 1.2, 0.6], ['sine', 42, 58, 0, 1.2, 0.35]], roar: [['sawtooth', 150, 48, 0, 0.8, 0.22], ['noise', 500, 'lowpass', 0, 0.7, 0.34], ['sawtooth', 157, 50, 0.03, 0.8, 0.16]]
  };
  TUNE.forEach((n, i) => { const b = BASS[i % 32]; sounds['tune' + i] = [].concat(n === '.' ? [] : [['pulse', hz(n), hz(n), 0, 0.13, 0.075]], b ? [['triangle', b, b, 0, 0.16, 0.17]] : []); });

  let drawn = false;
  GZ.boot({
    slug: 'tunnel-hero',
    hud: ['lives', 'level'], levelName: 'ROUND',
    controlsHelp: [[['left', 'right', 'up', 'down'], 'Dig'], ['a', 'Pump. Again. Again. Pop'], ['b', 'Drop dynamite', 'remix']],
    sounds: sounds,
    music: {
      stage: { bpm: 100, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'G2 . . G2 . . D3 . F2 . . F2 . . C3 . C3 . . C3 . Bb2 . A2 G2 . . G2 D2 . F2 F#2' },
        { drums: 'k..h.hs..hk.hhs.', vol: 0.75 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'G4 . Bb4 . . D5 - . C5 . A4 . . F4 - . E4 . G4 . . C5 . Bb4 A4 - G4 . . . . . D5 . . Bb4 . G4 . . F5 . . C5 . A4 . . G5 - F5 . E5 . C5 . D5 - - . . . . .' },
        { wave: 'square', vol: 0.014, min: 0.3, notes: 'G5 . D5 G5 . D5 Bb4 . F5 . C5 F5 . C5 A4 . E5 . C5 E5 . C5 G4 . D5 . Bb4 D5 . Bb4 G4 .' },
        { drums: '..hh..hh..hh.shh', vol: 0.7, min: 0.55 }] },
      hurry: { bpm: 152, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'G2 G3 D3 G3 G2 G3 D3 G3 A2 A3 E3 A3 D3 A3 F#3 D3' },
        { wave: 'pulse', vol: 0.036, notes: 'G4 B4 D5 B4 G5 . D5 . A4 C5 E5 C5 F#5 . D5 . G5 F#5 E5 D5 E5 D5 C5 B4 A4 . D5 . G4 . . .' },
        { drums: 'k.h.s.h.k.h.s.hh', vol: 0.65 }] },
      boss: { bpm: 84, layers: [
        { wave: 'sawtooth', vol: 0.08, notes: 'D2 - - D2 . . Eb2 - D2 - - . Ab2 - G2 . D2 - - D2 . . F2 - Eb2 - - . C2 - C#2 .' },
        { drums: 'k..k..s...k.s.h.', vol: 1 },
        { wave: 'triangle', vol: 0.09, echo: true, notes: 'D4 - - - - - Eb4 - D4 - - - Ab3 - A3 - D4 - - - F4 - - - Eb4 - C4 - D4 - - -' },
        { wave: 'pulse', vol: 0.026, min: 0.25, notes: 'D5 . . A4 . . D5 . Eb5 . . Ab4 . . Eb5 .' },
        { drums: 'h.h.h.hhh.h.h.hh', vol: 0.8, min: 0.55 }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      Object.assign(g.state, { clock: 0, nextLife: 10000, basket: [], ammo: 1, squash: [], tune: 0, tuneT: 0, botT: 0, bot: { d: -1 }, hurry: false, lastT: 0 });
      g.setLives(3); g.setLevel(1);
      startRound(g);
    },

    update(g, dt) {
      const S = g.state, P = S.p;
      S.clock += dt;
      S.mobs.forEach((e) => { if (S.phase !== 'play') e.t += dt; });
      if (S.phase === 'play') { play(g, S, dt); return; }
      S.t += S.phase === 'enter' ? dt : -dt;
      if (S.phase === 'enter') { // walk in from the right, dig down to the middle
        const v = (g.level === 1 ? 7.5 : 10) * dt;
        P.step += dt * 14; P.moving = true;
        if (P.x > HX) { P.x = Math.max(HX, P.x - v); P.face = P.look = 1; } else if (P.y < HY) {
          const y = P.y; P.y = Math.min(HY, P.y + v * 0.8); P.face = 2;
          for (let q = y; q <= P.y; q += 0.1) scoop(g, S, HX, q, 0.42);
          for (let j = 0; j <= Math.round(P.y); j++) { open(S, HX, j); if (j < Math.round(P.y)) join(S, HX, j, 2); }
          scoop(g, S, HX, P.y, 0.42);
          if (Math.floor(y * 2) !== Math.floor(P.y * 2)) g.audio.play('dig', { x: px(HX) });
        } else { for (let j = 0; j < HY; j++) join(S, HX, j, 2); P.face = P.look = 3; P.moving = false; P.safe = 0.8; S.phase = 'play'; S.hurry = false; S.lastT = 0; S.t = 0; }
        return;
      }
      if (S.t > 0) return;
      if (S.phase === 'dying') {
        if (g.lives <= 0) { S.t = 1e9; g.gameOver(); return; }
        seat(g, S);
        if (open(S, HX, HY)) scoop(g, S, HX, HY, 0.42);
        S.rocks = S.rocks.filter((k) => Math.abs(k.x - HX) > 0.5 || Math.abs(k.y - HY) > 0.5);
        S.lava = []; if (S.worm) Object.assign(S.worm, { act: 'wait', t: 2, segs: [], mark: null, tail: null, trail: [] });
        S.phase = 'ready'; S.t = 1.2;
      } else if (S.phase === 'ready') S.phase = 'play';
      else { g.setLevel(g.level + 1); if (g.rules === 'classic') g.music.stop(); startRound(g); }
    },

    render(g, ctx) {
      const S = g.state, P = S.p, b = biome(g), sp = g.sprites;
      ctx.drawImage(backdrop(g, b), 0, 0, 800, 600);
      ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(digLayer(g), 0, 5, 800, 600); ctx.restore(); // the far wall catches a shadow
      ctx.drawImage(digLayer(g), 0, 0, 800, 600);
      ctx.fillStyle = b.grass; ctx.fillRect(0, OY + T - 3, 800, 5);
      for (let i = 0; i < 100; i++) ctx.fillRect(i * 8 + (i * 37 % 5), OY + T - 5 - (i * 13 % 4), 2, 5);
      for (let i = 0; i < Math.min(12, g.level); i++) { // one flower per round, a red one for each ten
        const x = 780 - i * 22 - (i > 3 ? 60 : 0), y = OY + T - 14, big = i < Math.floor(g.level / 10);
        ctx.fillStyle = '#1f9a44'; ctx.fillRect(x - 1, y, 2, 12); ctx.fillStyle = big ? RED : WHITE; for (let k = 0; k < 4; k++) ctx.fillRect(x - 2 + DIRS[k][0] * 4, y - 2 + DIRS[k][1] * 4, 4, 4); ctx.fillStyle = YEL; ctx.fillRect(x - 2, y - 2, 4, 4);
      }
      for (const m of S.magma) if (m.t < 50) {
        const x = px(m.x) + (m.t >= 0 ? Math.sin(S.clock * 50) * 2 : 0), y = py(m.y), k = m.t >= 0 ? 1 : 0.55 + Math.sin(S.clock * 3 + m.x) * 0.15;
        g.draw.halo(ctx, x, y, 34, '#ff5a00', k); ctx.fillStyle = '#ff7a10'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.arc(x + Math.sin(S.clock * 2 + m.y) * 4, y - 2, 5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#2a0c0c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, y - 4); ctx.lineTo(x - 2, y + 3); ctx.lineTo(x + 10, y - 1); ctx.stroke();
      }
      for (const q of S.lava) {
        const x = px(q.x), y = py(q.y), h = clamp(q.hot * 4, 0, 1), cool = clamp(q.t / 1.2, 0, 1);
        ctx.globalAlpha = Math.min(1, q.t * 2); ctx.fillStyle = cool < 1 ? '#5a1a10' : '#ff4a08'; ctx.beginPath(); ctx.arc(x, y, 16.5 * h, 0, TAU); ctx.fill(); ctx.fillRect(x - 20, y - 4, 40, 20 * h);
        ctx.fillStyle = cool < 1 ? '#8a2a14' : '#ffb030'; ctx.fillRect(x - 18, y - 4 + Math.sin(S.clock * 6 + q.x) * 2, 36, 4); ctx.beginPath(); ctx.arc(x + Math.sin(S.clock * 3 + q.y) * 8, y + 5, 3.5, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1; if (cool === 1) g.draw.halo(ctx, x, y, 38, '#ff5a00', 0.6);
      }
      S.gems.forEach((q) => { const tw = Math.sin(S.clock * 3 + q.t * 5); g.draw.halo(ctx, px(q.x), py(q.y), 18, [LIME, CYAN, PINK, YEL][q.k], 0.35 + tw * 0.15); sp.draw(ctx, 'gem' + q.k, px(q.x), py(q.y), {}); if (tw > 0.93) { ctx.fillStyle = '#fff'; ctx.fillRect(px(q.x) - 7, py(q.y) - 6, 8, 2); ctx.fillRect(px(q.x) - 4, py(q.y) - 9, 2, 8); } });
      S.sticks.forEach((q) => { g.draw.halo(ctx, px(q.x), py(q.y), 24, RED, 0.6); sp.draw(ctx, 'dynamite', px(q.x), py(q.y), { scale: 0.85, rot: 0.3 }); });
      if (S.veg) { const v = S.veg; g.draw.halo(ctx, px(v.x), py(v.y), 34, YEL, 0.5); sp.draw(ctx, v.kind, px(v.x), py(v.y) + Math.sin(S.clock * 5) * 2, { alpha: v.t < 3 && Math.floor(v.t * 6) % 2 ? 0.35 : 1 }); }
      S.squash.forEach((q) => face(g, ctx, q.kind, px(q.x), py(q.y) + 14, 3, {}, 1.15, 0.35));
      S.rocks.forEach((k) => {
        if (k.state === 'gone') return;
        const grow = k.state === 'grow' ? 1 - k.t : 1, x = px(k.x) + (k.state === 'wobble' ? Math.sin(k.t * 45) * 3 : 0);
        if (k.state === 'wobble') g.draw.text(ctx, '!', x, py(k.y) - 20, { size: 11, color: YEL, align: 'center' });
        sp.draw(ctx, b.id === 'magma' ? 'ember' : 'rock', x, py(k.y), { scale: grow, rot: k.state === 'wobble' ? Math.sin(k.t * 45) * 0.1 : 0 });
      });
      S.bombs.forEach((q) => {
        const x = px(q.x), y = py(q.y), k = Math.floor(q.t * (q.t < 0.7 ? 16 : 8)) % 2;
        ctx.strokeStyle = RED; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y, q.r * T, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        g.draw.halo(ctx, x, y, 34, ORANGE, 0.5 + k * 0.4); if (q.puff) face(g, ctx, 'puffer', x, y, 3, { frame: k, hot: k }, 1.8, 1.7); else sp.draw(ctx, 'dynamite', x, y, { frame: k, hot: q.t < 0.5 && k });
      });
      S.mobs.forEach((e) => drawMob(g, ctx, S, e));
      S.fires.forEach((f) => drawFire(g, ctx, S, f));
      if (S.worm) drawWorm(g, ctx, S);
      drawHose(ctx, S);
      if (S.phase !== 'dying' && (P.safe <= 0 || S.phase !== 'play' || Math.floor(S.clock * 14) % 2)) {
        g.draw.halo(ctx, px(P.x), py(P.y), 34, '#ffd9a0', 0.4);
        const q = P.face === 0 || P.face === 2 ? P.face : P.look;
        face(g, ctx, S.hose ? 'pump' : 'hero', px(P.x), py(P.y) - 1, q, { frame: P.moving ? Math.floor(P.step) % 2 : 0 });
      } else if (S.phase === 'dying' && S.t > 0.5) { const k = clamp((1.8 - S.t) / 1.2, 0, 1); ctx.globalAlpha = 1 - k; face(g, ctx, 'hero', px(P.x), py(P.y) - k * 24, 3, {}, 1 - k * 0.5, 1 - k * 0.2); ctx.globalAlpha = 1; }

      // the shelf at the bottom
      for (let i = 0; i < Math.min(6, g.lives - 1); i++) sp.draw(ctx, 'hero', 28 + i * 34, 577, { scale: 0.8 });
      const v = vegOf(g.level); sp.draw(ctx, v[0], 772, 577, {}); S.basket.slice(-5).forEach((k, i) => sp.draw(ctx, k, 730 - i * 30, 578, { scale: 0.8 }));
      if (g.rules === 'remix') {
        for (let i = 0; i < 5; i++) sp.draw(ctx, 'dynamite', 268 + i * 22, 577, { scale: 0.7, alpha: i < S.ammo ? 1 : 0.18 });
        if (S.combo > 0) { g.draw.text(ctx, 'x' + mult(S), 420, 582, { size: 16, color: mult(S) > 1 ? CYAN : WHITE }); for (let i = 0; i < 3; i++) { ctx.fillStyle = i < S.combo % 3 || mult(S) === 5 ? CYAN : 'rgba(234,246,255,.2)'; ctx.fillRect(472 + i * 14, 570, 10, 8); } ctx.fillStyle = CYAN; ctx.fillRect(420, 588, 94 * clamp(S.comboT / 5, 0, 1), 3); }
      }
      if (S.worm) { ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 14, 300, 8); ctx.fillStyle = rage(S.worm) === 3 ? RED : PINK; ctx.fillRect(250, 14, 300 * clamp(S.worm.hp / S.worm.max, 0, 1), 8); g.draw.text(ctx, 'THE OLD THING', 400, 38, { size: 8, color: PINK, align: 'center' }); }
      const say = S.phase === 'ready' ? ['READY!', ''] : S.phase === 'enter' ? [S.worm ? 'WARNING' : 'ROUND ' + g.level, S.worm ? 'ROCKS, DYNAMITE, OR A GOOD GRIP ON ITS TAIL' : g.rules === 'remix' ? b.name : ''] : null;
      if (say) { ctx.fillStyle = 'rgba(4,4,10,.72)'; ctx.fillRect(170, 382, 460, say[1] ? 66 : 44); g.draw.text(ctx, say[0], 400, 412, { size: 18, color: S.worm ? RED : ORANGE, align: 'center', glow: true }); g.draw.text(ctx, say[1], 400, 436, { size: 9, color: WHITE, align: 'center' }); }
    },

    autopilot: autopilot
  });
})();

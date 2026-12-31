/*!
 * games/bug-shooter/game.js
 * Bug Shooter, Location No. 4. After Centipede (1980).
 *
 * Classic: twelve segments that turn at mushrooms and split where you hit
 * them, one more loose head every wave, a spider that pays by distance, fleas
 * when the garden is thin, scorpions whose poison sends the centipede straight
 * down, and mushrooms that solidly get in your way too.
 * Remix: garden tools, puffballs, wasps, snails, a kill streak, four night
 * gardens, and the queen every fifth wave.
 *
 * Gardens and visitors come from g.rng(label), so a Daily run deals everyone
 * the same ones. Math.random() is for decoration only.
 */
(function () {
  'use strict';

  const W = 800, H = 600, C = 25, COLS = 32, ROWS = 24, ZONE = 18; // the bottom six rows are yours
  const LIME = '#39ff6a', CYAN = '#00f0ff', GOLD = '#ffe600', RED = '#ff3355', WHITE = '#eaf6ff', VIOLET = '#b56bff', ORANGE = '#ff8a00', PINK = '#ff5ad0';
  const TAU = Math.PI * 2, HALF = Math.PI / 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const mid = (n) => n * C + C / 2;
  const cell = (v) => Math.floor(v / C);

  // ---- pixel art -----------------------------------------------------------------
  // Typed small, smoothed to double size, lit from above. Crawlers face down.
  const ART = {
    head: [
      ['..xxxx..', '.xxxxxx.', 'lxxxxxxl', '.xxxxxx.', 'xeexxeex', 'xeexxeex', '.xxxxxx.', '..l..l..'],
      ['..xxxx..', 'lxxxxxxl', '.xxxxxx.', '.xxxxxx.', 'xeexxeex', 'xeexxeex', '.xxxxxx.', '.l....l.']],
    body: [
      ['..xxxx..', 'lxxxxxxl', '.xxssxx.', '.xsxxsx.', '.xsxxsx.', '.xxssxx.', 'lxxxxxxl', '..xxxx..'],
      ['..xxxx..', '.xxxxxx.', 'lxxssxxl', '.xsxxsx.', '.xsxxsx.', 'lxxssxxl', '.xxxxxx.', '..xxxx..']],
    shroom: [ // one frame per hit left, eaten from below
      ['........', '..xxxx..', '.xxxxxx.', 'x.ox.x.x', '..x..x..', '........', '........', '........'],
      ['........', '..xxxx..', '.xxxxxx.', 'xxoxxxox', 'x.xxo.xx', '..t.tt..', '...t....', '........'],
      ['..xxxx..', '.xxxxxx.', 'xxoxxxox', 'xxxxoxxx', 'xx.xxx.x', '..t.tt..', '..tttt..', '...t....'],
      ['..xxxx..', '.xxxxxx.', 'xxoxxxox', 'xxxxoxxx', 'xxxxxxxx', '..tttt..', '..tttt..', '..tttt..']],
    puff: [['..xxxx..', '.xoxxox.', 'xxxxxxxx', 'xoxxxxox', 'xxxxxxxx', '.xoxxox.', '..xxxx..', '...tt...']],
    spider: [
      ['..x........x..', '.x.x..xx..x.x.', 'x...xxxxxx...x', '..xxxeexeexx..', '.x..xxxxxx..x.', 'x..x.xxxx.x..x', '..x...xx...x..', '.x..........x.'],
      ['.x..........x.', 'x.x...xx...x.x', 'x...xxxxxx...x', '.xxxxeexeexxx.', 'x...xxxxxx...x', '..xx.xxxx.xx..', '.x....xx....x.', '..x........x..']],
    flea: [
      ['...xxx..', '..xxxxx.', '.xeexxxx', '.xeexxxx', '..xxxxxx', '.l.l.l.l', 'l.l.l.l.', '........'],
      ['...xxx..', '..xxxxx.', '.xeexxxx', '.xeexxxx', '..xxxxxx', '..l.l.l.', '.l.l.l.l', '........']],
    scorpion: [
      ['..xx............', '.x..x...........', 'x...............', 'x....xxxxxx...xx', '.x.xxsxxsxxxxx..', '..xxxxxxxxxeexxx', '...xxsxxsxxee...', '...l.l.l.l....xx'],
      ['.xx.............', 'x..x............', 'x...............', 'x....xxxxxx....x', '.x.xxsxxsxxxxxx.', '..xxxxxxxxxeexx.', '...xxsxxsxxeexx.', '..l.l.l.l......x']],
    wasp: [
      ['.ww......ww.', 'wwww.yy.wwww', '.wwwwyywwww.', '...wkkkkw...', '....yyyy....', '....kkkk....', '...yeyyey...', '....y..y....'],
      ['............', '..ww.yy.ww..', '.wwwwyywwww.', 'wwwwkkkkwwww', '.ww.yyyy.ww.', '....kkkk....', '...yeyyey...', '....y..y....']],
    snail: [
      ['..aaaa....x.', '.aaooaa..x..', 'aaoaaoaa.xx.', 'aaoaooaa.xex', 'aaaoooaaaxxx', '.aaaaaaaxxxx', 'xxxxxxxxxxx.', '.xxxxxxxxx..'],
      ['..aaaa.....x', '.aaooaa...x.', 'aaoaaoaa.xx.', 'aaoaooaa.xex', 'aaaoooaaaxxx', '.aaaaaaaxxxx', '.xxxxxxxxxx.', 'xxxxxxxxxx..']],
    egg: [['..xx..', '.xxxx.', 'xxoxxx', 'xxxxox', '.xoxx.', '..xx..'], ['..xx..', '.xxox.', 'xxxxxx', 'xoxxxx', '.xxxo.', '..xx..']],
    wand: [['...w...', '...x...', '..xxx..', '..xxx..', '.xxaxx.', 'xxaaaxx', 'xxxaxxx', '.x...x.']],
    queen: [
      ['........ssssssss........', '......ssssssssssss......', '.....ssssssssssssss.....', '....tttttttttttttttt....', '....ssssssssssssssss....', '....ssssssssssssssss....', '....tttttttttttttttt....', '.....ssssssssssssss.....', '..n..ssssssssssssss..n..', '..nn..tttttttttttt..nn..', '...nn..ssssssssss..nn...', '....nnn.xxxxxxxx.nnn....', '..nnnnnxxxxxxxxxxnnnnn..', '.nn....xxxxxxxxxx....nn.', 'nn...nnxxxxxxxxxxnn...nn', '....nn..xxxxxxxx..nn....', '...nn.y.y.yyyy.y.y.nn...', '...n..yyyyyyyyyyyy..n...', '......xxxxxxxxxxxx......', '......xeeexxxxeeex......', '......xeeexxxxeeex......', '.......xxxxxxxxxx.......', '.......nn......nn.......', '........nn....nn........'],
      ['........ssssssss........', '......ssssssssssss......', '.....ssssssssssssss.....', '....tttttttttttttttt....', '....ssssssssssssssss....', '....ssssssssssssssss....', '....tttttttttttttttt....', '.n...ssssssssssssss...n.', '.nn..ssssssssssssss..nn.', '..nn..tttttttttttt..nn..', '...nnn.ssssssssss.nnn...', '.....nn.xxxxxxxx.nn.....', '.nnnnnnxxxxxxxxxxnnnnnn.', 'nn.....xxxxxxxxxx.....nn', '....nnnxxxxxxxxxxnnn....', '...nn...xxxxxxxx...nn...', '..nn..y.y.yyyy.y.y..nn..', '......yyyyyyyyyyyy......', '......xxxxxxxxxxxx......', '......xeeexxxxeeex......', '......xeeexxxxeeex......', '.......xxxxxxxxxx.......', '........nn....nn........', '.......nn......nn.......']]
  };
  // One pair of colours per wave, round and round: body, then legs and stripes.
  const COAT = [[LIME, RED], [CYAN, GOLD], [PINK, CYAN], [ORANGE, LIME], ['#6f8bff', PINK], [GOLD, '#ff5a2a'], ['#ff6b6b', CYAN], [VIOLET, LIME]];
  const CAPS = [['#d2553c', '#ffd9a0'], ['#e08a2a', '#fff0c0'], ['#4a8fd0', '#dff4ff'], ['#3f9a78', '#d8ffd0']];

  function mix(hex, to, k) {
    const c = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = c(hex), b = c(to);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  /** Double a sprite with rounded corners (the EPX rule), then light it. */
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
      if (p === 'e') return at(big, x, y - 1) !== 'e' && at(big, x - 1, y) !== 'e' ? 'w' : 'k';
      if ('xsa'.indexOf(p) >= 0) return top ? p.toUpperCase() : low || y > big.length * 0.75 ? { x: 'z', s: 'q', a: 'b' }[p] : p;
      return p;
    }).join(''));
  }
  function shades(c, s) {
    return { x: c, X: mix(c, '#ffffff', 0.55), z: mix(c, '#0a0420', 0.42), s: s, S: mix(s, '#ffffff', 0.5), q: mix(s, '#0a0420', 0.3), l: s, w: '#ffffff', k: '#0c0a1c', y: GOLD, o: '#ffffff', t: '#e8d8b0' };
  }
  function defineSprites(S) {
    const def = (name, art, pal, scale) => S.define(name, { frames: ART[art].map(refine), pal: pal, scale: scale || 1.55 });
    COAT.forEach((q, i) => { def('head' + i, 'head', shades(q[0], q[1])); def('body' + i, 'body', shades(q[0], q[1])); });
    CAPS.forEach((q, i) => def('shroom' + i, 'shroom', Object.assign(shades(q[0], q[1]), { o: q[1], t: '#b9a888' }), 1.5));
    def('poison', 'shroom', Object.assign(shades('#c23bff', '#ffffff'), { o: '#39ff6a', t: '#7a5ab0' }), 1.5);
    def('puff', 'puff', Object.assign(shades('#ffb52e', '#fff'), { o: RED, t: '#b9a888' }), 1.5);
    def('spider', 'spider', shades('#ff4a7a', GOLD), 1.85);
    def('flea', 'flea', shades(CYAN, WHITE)); def('scorpion', 'scorpion', shades('#ff8f3a', GOLD), 1.6);
    def('wasp', 'wasp', Object.assign(shades(GOLD, WHITE), { w: '#a8d8ff', k: '#3a1c00' }), 1.6);
    def('snail', 'snail', Object.assign(shades('#8fd06a', WHITE), { a: '#b0643c', A: '#ffc08a', b: '#6a3420', o: '#5a2a18' }), 1.7);
    def('egg', 'egg', Object.assign(shades('#f0e0ff', WHITE), { o: VIOLET }), 1.6);
    def('wand', 'wand', Object.assign(shades(WHITE, WHITE), { a: LIME, A: LIME, b: LIME }), 1.7);
    def('queen', 'queen', Object.assign(shades('#c02a6a', '#8a3ad0'), { t: '#ffc04a', n: '#e0709a' }), 2.6);
  }

  // ---- the garden -------------------------------------------------------------------
  const at = (S, r, c) => (r < 0 || r >= ROWS || c < 0 || c >= COLS ? null : S.mush[r][c]);
  function plant(S, r, c, extra) { if (r >= 0 && r < ROWS && c >= 0 && c < COLS && !S.mush[r][c]) S.mush[r][c] = Object.assign({ hp: 4, poison: false, puff: false, hot: 0, pop: 1 }, extra); }
  function scatter(g, S) {
    const r = g.rng('garden');
    S.mush = []; for (let i = 0; i < ROWS; i++) S.mush.push(new Array(COLS).fill(null));
    for (let i = 0; i < 46; i++) plant(S, 1 + Math.floor(r() * (ROWS - 3)), Math.floor(r() * COLS));
  }

  // ---- centipedes ---------------------------------------------------------------------
  // Segments step from cell to cell; what you see is the walk in between.
  function chain(c, r, n, d, speed) {
    const segs = [];
    for (let i = 0; i < n; i++) segs.push({ c: c, r: r, pc: c, pr: r, d: d, x: mid(c), y: mid(r), rot: 0 });
    return { segs: segs, v: 1, dive: false, k: 0, speed: speed, low: false };
  }
  function release(g, S) {
    const n = g.level, r = g.rng('bugs' + n), loose = (n - 1) % 12, slow = g.score < 40000 && n % 2 === 1;
    const push = g.rules === 'remix' ? Math.min(90, n * 7) : 0;
    S.chains = [chain(16, -1, 12 - loose, r() < 0.5 ? -1 : 1, (slow ? 190 : 270) + push)];
    for (let i = 0; i < loose; i++) S.chains.push(chain(1 + Math.floor(r() * 30), -1 - Math.floor(i / 3) * 2, 1, i % 2 ? 1 : -1, 290 + push));
    S.bottomed = false; S.extra = 5;
  }

  function march(S, ch) {
    const l = ch.segs, h = l[0];
    for (let i = l.length - 1; i > 0; i--) { const a = l[i], b = l[i - 1]; a.pc = a.c; a.pr = a.r; a.c = b.c; a.r = b.r; a.d = b.d; }
    h.pc = h.c; h.pr = h.r;
    if (h.r < 0) { h.r++; return; }
    if (ch.dive) { // poisoned: straight down, through anything
      h.r++;
      if (h.r >= ROWS - 1) { ch.dive = false; ch.v = -1; ch.low = true; }
      return;
    }
    const next = h.c + h.d, m = at(S, h.r, next);
    if (next >= 0 && next < COLS && !m) { h.c = next; return; }
    if (m && m.poison) ch.dive = true;
    h.d = -h.d;
    if (h.r + ch.v >= ROWS) ch.v = -1;
    if (ch.low && ch.v < 0 && h.r <= ZONE) ch.v = 1; // it paces your end of the garden
    h.r += ch.v;
    if (h.r >= ROWS - 1) { ch.low = true; ch.v = -1; }
  }

  function updateChains(g, S, dt) {
    for (const ch of S.chains) {
      ch.k += ch.speed * dt / C;
      while (ch.k >= 1) { ch.k -= 1; march(S, ch); if (ch.low && !ch.told) { ch.told = true; S.bottomed = true; } }
      for (const s of ch.segs) {
        s.x = mid(s.pc) + (s.c - s.pc) * C * ch.k; s.y = mid(s.pr) + (s.r - s.pr) * C * ch.k;
        if (s.c !== s.pc || s.r !== s.pr) turn(s, Math.atan2(s.r - s.pr, s.c - s.pc) - HALF, dt * 16);
        if (touches(S, s.x, s.y, 15)) die(g, S);
      }
    }
    // Once one gets down here, loose heads keep arriving from the side.
    if (S.bottomed && !S.queen && S.chains.length && (S.extra -= dt) <= 0) {
      const left = g.rng('extra')() < 0.5;
      S.extra = Math.max(2.5, 5 - g.level * 0.15);
      if (S.chains.length < 14) { const e = chain(left ? 0 : COLS - 1, ZONE, 1, left ? 1 : -1, 290); e.low = e.told = true; S.chains.push(e); g.audio.play('hatch', { x: left ? 0 : 800 }); }
    }
  }
  function turn(e, to, k) {
    let d = (to - e.rot) % TAU;
    if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    e.rot += d * Math.min(1, k);
  }

  function hitSegment(g, S, ch, i) {
    const s = ch.segs[i], head = i === 0, remix = g.rules === 'remix';
    const color = COAT[S.coat][0];
    if (!(S.queen && Math.random() < 0.6)) plant(S, cell(s.y), cell(s.x)); // under the queen the garden would choke
    award(g, S, head ? 100 : remix ? 20 : 10, s.x, s.y, head);
    if (head && ++S.heads >= 10) g.medal('head');
    g.fx.burst(s.x, s.y, { color: [color, WHITE], count: head ? 16 : 11, speed: head ? 220 : 160, life: 0.4, size: 3, streak: true });
    g.fx.burst(s.x, s.y, { color: COAT[S.coat][1], count: 6, speed: 80, life: 0.6, size: 4, gravity: 140 });
    g.audio.play(head ? 'splat' : 'squish', { x: s.x, rate: 0.9 + Math.random() * 0.25 });
    if (head) g.fx.shake(3, 0.12);
    const tail = ch.segs.slice(i + 1);
    ch.segs = ch.segs.slice(0, i);
    if (tail.length) S.chains.push({ segs: tail, v: ch.v, dive: ch.dive, k: ch.k, speed: ch.speed, low: ch.low, told: ch.told });
  }

  // ---- visitors: spider, flea, scorpion, and in Remix wasp and snail ---------------------
  const COOL = { spider: [3, 4], flea: [2, 1], scorpion: [9, 10], wasp: [7, 6], snail: [10, 9] };
  function wait(g, S, k) { S.due[k] = COOL[k][0] + g.rng(k)() * COOL[k][1]; }
  function visitors(g, S, dt) {
    const has = (k) => S.bugs.some((b) => b.k === k), remix = g.rules === 'remix';
    for (const k in S.due) {
      if (has(k) || (S.due[k] -= dt) > 0) continue;
      if (k === 'flea') {
        // Fleas only come when the lower garden is nearly bare, and never in the first wave.
        let n = 0;
        for (let r = ROWS / 2; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (S.mush[r][c]) n++;
        if (n >= (remix ? 8 : 6) || g.level < 2) { S.due[k] = 1; continue; }
      }
      if (k === 'scorpion' && (g.level < (remix ? 3 : 4) || S.queen)) { S.due[k] = 3; continue; }
      if (k === 'wasp' && (!remix || g.level < 2 || S.queen)) { S.due[k] = 3; continue; }
      if (k === 'snail' && (!remix || g.level < 3 || S.queen)) { S.due[k] = 3; continue; }
      const r = g.rng(k), s = r() < 0.5 ? 1 : -1, x = s > 0 ? -22 : W + 22;
      const b = { k: k, x: x, y: 0, vx: 0, vy: 0, s: s, t: 0, hp: 1, a: 0 };
      if (k === 'spider') { b.y = mid(ZONE + Math.floor(r() * 4)); b.v = g.score < 5000 ? 135 : 200; b.vx = s * b.v; b.vy = b.v; }
      if (k === 'flea') { b.x = mid(Math.floor(r() * COLS)); b.y = -20; b.vy = 230; b.hp = 2; b.row = 0; }
      if (k === 'scorpion') { b.y = mid(2 + Math.floor(r() * 9)); b.vx = s * 150; }
      if (k === 'wasp') { b.y = 90 + r() * 80; b.vx = s * 150; b.hover = 200 + r() * 400; }
      if (k === 'snail') { b.y = mid(ZONE + 1 + Math.floor(r() * 3)); b.vx = s * 48; b.hp = 3; }
      S.bugs.push(b);
      if (k !== 'spider') g.audio.play(k === 'flea' ? 'fall' : k === 'wasp' ? 'buzz' : 'hatch', { x: x });
      wait(g, S, k);
    }
    for (const b of S.bugs) {
      b.t += dt; b.hot = Math.max(0, (b.hot || 0) - dt);
      if (b.k === 'spider') {
        if ((b.a -= dt) <= 0) { // it never turns back, but it loves to stall
          const r = g.rng('spin'); b.a = 0.25 + r() * 0.5;
          b.vx = r() < 0.4 ? 0 : b.s * b.v; if (r() < 0.35) b.vy = -b.vy;
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < mid(ZONE - 3)) b.vy = Math.abs(b.vy); if (b.y > mid(ROWS - 1)) b.vy = -Math.abs(b.vy);
        const m = at(S, cell(b.y), cell(b.x));
        if (m) { S.mush[cell(b.y)][cell(b.x)] = null; g.fx.burst(b.x, b.y, { color: CAPS[S.garden][0], count: 5, speed: 70, life: 0.3 }); g.audio.play('munch', { x: b.x }); }
        if ((b.step = (b.step || 0) - dt) <= 0) { b.step = 0.16; g.audio.play('skitter', { x: b.x, rate: b.vy > 0 ? 1 : 1.25 }); }
      } else if (b.k === 'flea') {
        b.y += b.vy * dt;
        const r = cell(b.y);
        if (r > b.row && r < ROWS - 2) { b.row = r; if (g.rng('flea')() < 0.35) plant(S, r, cell(b.x)); }
        if (b.y > H + 20) S.due.flea = 10;
      } else if (b.k === 'scorpion') {
        b.x += b.vx * dt;
        const m = at(S, cell(b.y), cell(b.x));
        if (m && !m.poison) { m.poison = true; m.puff = false; m.hot = 0.2; }
      } else if (b.k === 'wasp') flyWasp(g, S, b, dt); else { // snail
        b.x += b.vx * dt * (b.hot > 0 ? 0 : 1);
        if ((b.a -= dt) <= 0) { b.a = 0.35; S.slime.push({ x: b.x - b.s * 12, y: b.y + 8, t: 7 }); }
      }
      if (touches(S, b.x, b.y, b.k === 'spider' ? 17 : 15)) { b.dead = true; die(g, S); }
      if (b.x < -40 || b.x > W + 40 || b.y > H + 40) b.dead = true;
    }
    S.bugs = S.bugs.filter((b) => !b.dead);
    S.slime = S.slime.filter((q) => (q.t -= dt) > 0);
  }
  function flyWasp(g, S, b, dt) {
    if (!b.act) { // fly in to a hover
      b.x += b.vx * dt; b.y += Math.sin(b.t * 7) * 40 * dt;
      if ((b.x - b.hover) * b.s > 0) { b.act = 'aim'; b.a = 0; g.audio.play('buzz', { x: b.x }); }
    } else if (b.act === 'aim') { // the warning: it shakes, and shows you the line
      b.a += dt; b.x += Math.sin(b.t * 50) * 60 * dt; if (b.a < 0.7) b.tx = S.x;
      if (b.a > 1.05) { const d = Math.hypot(b.tx - b.x, 540 - b.y); b.vx = (b.tx - b.x) / d * 470; b.vy = (540 - b.y) / d * 470; b.act = 'dive'; g.audio.play('fall', { x: b.x }); }
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > 470) b.vy -= 900 * dt; // pull out and climb away
      if (b.y < -30) b.dead = true;
    }
  }
  const PTS = { flea: 200, scorpion: 1000, wasp: 400, snail: 300 };
  function hitBug(g, S, b, dmg) {
    b.hp -= dmg || 1; b.hot = 0.12;
    if (b.hp > 0) {
      if (b.k === 'flea') b.vy = 430; // now it is angry
      g.audio.play(b.k === 'snail' ? 'clang' : 'hit', { x: b.x }); g.fx.burst(b.x, b.y, { color: WHITE, count: 6, speed: 110, life: 0.25 });
      return;
    }
    b.dead = true;
    let n = PTS[b.k];
    if (b.k === 'spider') {
      const d = Math.hypot(b.x - S.x, b.y - S.y);
      n = d < 75 ? 900 : d < 150 ? 600 : 300;
      if (n === 900) { g.medal('spider'); g.fx.hitstop(0.05); }
      wait(g, S, 'spider');
    }
    if (b.k === 'flea') S.due.flea = 10;
    award(g, S, n, b.x, b.y, true);
    const c = { spider: '#ff4a7a', flea: CYAN, scorpion: ORANGE, wasp: GOLD, snail: LIME }[b.k];
    g.fx.explode(b.x, b.y, { color: c, scale: b.k === 'scorpion' ? 1.4 : 1.1 }); g.fx.shake(4, 0.2);
    g.audio.play('splat', { x: b.x, rate: 0.75 }); g.audio.play('explode', { x: b.x });
    if (g.rules === 'remix' && (b.k !== 'flea') && (S.dropIn -= 1) <= 0) {
      S.dropIn = 2;
      S.tools.push({ x: clamp(b.x, 30, 770), y: Math.max(b.y, 100), k: pick(['hose', 'shears', 'lamp', 'gloves'], g.rng('tools')), t: 0 });
    }
  }

  // ---- player ----------------------------------------------------------------------------
  const TOOL = { hose: ['HOSE', CYAN], shears: ['SHEARS', PINK], lamp: ['BUG LAMP', GOLD], gloves: ['GLOVES', LIME] };
  const touches = (S, x, y, r) => S.down <= 0 && S.safe <= 0 && Math.abs(x - S.x) < r && Math.abs(y - S.y) < r;
  /** The mushroom standing in the way at (x, y), if any. */
  function wall(S, x, y) {
    for (let r = cell(y - 18); r <= cell(y + 18); r++) for (let c = cell(x - 18); c <= cell(x + 18); c++) {
      if (at(S, r, c) && Math.abs(x - mid(c)) < 18 && Math.abs(y - mid(r)) < 18) return { x: mid(c), y: mid(r) };
    }
    return null;
  }

  function updatePlayer(g, S, dt) {
    const i = g.input;
    S.safe = Math.max(0, S.safe - dt); S.cool -= dt; S.kick = Math.max(0, S.kick - dt * 9);
    let dx = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), dy = (i.isDown('down') ? 1 : 0) - (i.isDown('up') ? 1 : 0);
    if (dx && dy) { dx *= 0.75; dy *= 0.75; }
    const sticky = S.slime.some((q) => Math.abs(q.x - S.x) < 18 && Math.abs(q.y - S.y) < 18), sp = 330 * (sticky ? 0.45 : 1) * dt;
    const stuck = wall(S, S.x, S.y); // one grew on top of you: walk out freely
    const go = (nx, ny, side) => {
      nx = clamp(nx, 12, W - 12); ny = clamp(ny, ZONE * C + 12, H - 13);
      const m = stuck ? null : wall(S, nx, ny);
      if (!m) { S.x = nx; S.y = ny; return; }
      // Round the corner instead of snagging on it.
      if (side === 'x' && !dy && Math.abs(S.y - m.y) > 6) go(S.x, S.y + Math.sign(S.y - m.y) * sp * 0.7, '');
      if (side === 'y' && !dx && Math.abs(S.x - m.x) > 6) go(S.x + Math.sign(S.x - m.x) * sp * 0.7, S.y, '');
    };
    if (dx) go(S.x + dx * sp, S.y, 'x');
    if (dy) go(S.x, S.y + dy * sp, 'y');
    S.lean += (dx - S.lean) * Math.min(1, dt * 12);

    const tool = S.tool, cap = tool === 'hose' ? 6 : tool === 'shears' ? 2 : g.rules === 'remix' ? 2 : 1;
    if (i.isDown('a') && S.cool <= 0 && S.shots.length < cap) {
      S.shots.push({ x: S.x + (tool === 'hose' ? (Math.random() - 0.5) * 8 : 0), y: S.y - 16, k: tool === 'hose' || tool === 'shears' ? tool : '', seen: [] });
      S.cool = tool === 'hose' ? 0.055 : tool === 'shears' ? 0.2 : g.rules === 'remix' ? 0.09 : 0.03; S.kick = 1;
      g.audio.play(tool === 'shears' ? 'snip' : tool === 'hose' ? 'spray' : 'zap', { x: S.x, rate: 0.97 + Math.random() * 0.06 });
    }
    if (S.tool && (S.toolT -= dt) <= 0) S.tool = '';
    if (S.streak && (S.streakT -= dt) <= 0) S.streak = 0;
    S.lamp = Math.max(0, S.lamp - dt);
  }

  function die(g, S) {
    if (S.down > 0 || S.safe > 0) return;
    if (S.gloves) {
      S.gloves = false; S.safe = 1.3; g.audio.play('hit', { x: S.x }); g.fx.ring(S.x, S.y, { color: LIME, r: 80 }); g.fx.shake(5, 0.2);
      return;
    }
    g.setLives(g.lives - 1);
    S.down = 1.5; S.tool = ''; S.streak = 0; S.shots = [];
    g.audio.play('die', { x: S.x }); g.fx.explode(S.x, S.y, { color: WHITE, scale: 1.8 });
    g.fx.shake(12, 0.5); g.fx.hitstop(0.1); g.fx.flash('#ffffff', 0.1);
  }
  /** After a death the garden mends itself, one mushroom at a time, five points each. */
  function mend(g, S, dt) {
    if (S.down > 0) {
      S.down -= dt;
      if (S.down > 0) return true;
      if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return true; }
      S.bugs = []; S.slime = []; S.acid = []; S.eggs = []; S.chains = [];
      S.mend = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const m = S.mush[r][c]; if (m && (m.hp < 4 || m.poison)) S.mend.push(m), m.c = c, m.r = r; }
      S.mendGap = Math.min(0.07, 1.8 / (S.mend.length + 1)); S.mendT = 0;
      return true;
    }
    if (!S.mend) return false;
    S.mendT -= dt;
    while (S.mendT <= 0 && S.mend.length) {
      const m = S.mend.shift();
      S.mendT += S.mendGap; m.hp = 4; m.poison = false; m.hot = 0.15;
      g.addScore(5); g.audio.play('mend', { x: mid(m.c), rate: 1 + (S.mend.length % 5) * 0.12 });
    }
    if (S.mend.length || S.mendT > -0.4) return true;
    S.mend = null; S.x = 400; S.y = 575; S.safe = 1.6; S.down = 0;
    for (const r of [22, 23]) for (const c of [15, 16]) S.mush[r][c] = null;
    Object.keys(S.due).forEach((k) => wait(g, S, k));
    if (S.queen) { S.queen.act = ''; S.queen.t = 1.6; } else release(g, S);
    return false;
  }

  // ---- shots and scoring ---------------------------------------------------------------------
  const mult = (S) => Math.min(4, 1 + Math.floor(S.streak / 7));
  function award(g, S, n, x, y, show) {
    let k = 1;
    if (g.rules === 'remix') { const was = mult(S); S.streak++; S.streakT = 1.9; k = mult(S); if (k > was) g.audio.play('coin'); }
    g.addScore(n * k);
    if (show || k > 1) g.fx.text(x, y - 14, n * k, { size: n >= 300 ? 13 : 8, color: n >= 300 ? GOLD : k > 1 ? CYAN : WHITE });
  }
  function hitShroom(g, S, r, c, dmg) {
    const m = S.mush[r][c], x = mid(c), y = mid(r);
    if (m.puff) return burstPuff(g, S, r, c);
    m.hp -= dmg; m.hot = 0.07;
    g.fx.burst(x, y + 6, { color: m.poison ? '#c23bff' : CAPS[S.garden], count: m.hp > 0 ? 4 : 9, speed: 90, life: 0.3, size: 3, gravity: 180 });
    g.audio.play(m.hp > 0 ? 'thud' : 'pop', { x: x });
    if (m.hp <= 0) { S.mush[r][c] = null; g.addScore(1); }
  }
  /** Puffballs take their neighbours along, and each other. */
  function burstPuff(g, S, r, c) {
    const x = mid(c), y = mid(r);
    S.mush[r][c] = null;
    g.fx.explode(x, y, { color: ORANGE, scale: 2 }); g.fx.ring(x, y, { color: GOLD, r: 78, life: 0.35, width: 6 });
    g.fx.shake(7, 0.3); g.fx.hitstop(0.04); g.audio.play('bigExplode', { x: x, vol: 0.7 });
    S.clouds.push({ x: x, y: y, t: 0.35 });
  }
  function updateClouds(g, S, dt) {
    for (const q of S.clouds.slice()) {
      q.t -= dt;
      const near = (o, d) => Math.hypot(o.x - q.x, o.y - q.y) < d;
      if (!q.done) {
        q.done = true;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (S.mush[r][c] && near({ x: mid(c), y: mid(r) }, 66)) hitShroom(g, S, r, c, 4);
      }
      for (let again = true; again;) {
        again = false;
        for (const ch of S.chains.slice()) { const i = ch.segs.findIndex((s) => near(s, 74)); if (i >= 0) { hitSegment(g, S, ch, i); again = true; break; } }
      }
      S.bugs.forEach((b) => { if (!b.dead && near(b, 78)) hitBug(g, S, b, 9); });
    }
    S.clouds = S.clouds.filter((q) => q.t > 0);
    S.chains = S.chains.filter((c) => c.segs.length);
    S.bugs = S.bugs.filter((b) => !b.dead);
  }

  /** What does a shot at (x, y) hit? Returns true when it is used up. */
  function strike(g, S, s) {
    const w = s.k === 'shears' ? 22 : s.k === 'hose' ? 5 : 3, cuts = s.k === 'shears';
    for (const ch of S.chains) for (let i = 0; i < ch.segs.length; i++) {
      const q = ch.segs[i];
      if (q.r < 0 || Math.abs(q.x - s.x) > 11 + w || Math.abs(q.y - s.y) > 14) continue;
      hitSegment(g, S, ch, i);
      if (!cuts) return true;
      break;
    }
    for (const b of S.bugs) {
      if (b.dead || s.seen.indexOf(b) >= 0 || Math.abs(b.x - s.x) > (b.k === 'flea' ? 13 : 20) + w || Math.abs(b.y - s.y) > 15) continue;
      s.seen.push(b); hitBug(g, S, b, cuts ? 2 : 1);
      if (!cuts) return true;
    }
    for (const e of S.eggs) if (!e.dead && Math.abs(e.x - s.x) < 12 + w && Math.abs(e.y - s.y) < 14) {
      e.dead = true; award(g, S, 100, e.x, e.y, true); g.fx.burst(e.x, e.y, { color: ['#f0e0ff', VIOLET], count: 14, speed: 150, life: 0.4 }); g.audio.play('squish', { x: e.x });
      if (!cuts) return true;
    }
    if (S.queen && strikeQueen(g, S, s.x, s.y, cuts ? 2 : 1, w)) return true;
    const r = cell(s.y);
    for (let c = cell(s.x - (cuts ? 16 : 0)); c <= cell(s.x + (cuts ? 16 : 0)); c++) if (at(S, r, c)) { hitShroom(g, S, r, c, cuts ? 4 : 1); if (!cuts) return true; }
    return false;
  }
  function updateShots(g, S, dt) {
    S.shots = S.shots.filter((s) => {
      const d = 1000 * dt, n = Math.ceil(d / 11); // small bites, so nothing is ever skipped
      for (let i = 0; i < n; i++) { s.y -= d / n; if (s.y < -10 || strike(g, S, s)) return false; }
      return true;
    });
    S.chains = S.chains.filter((c) => c.segs.length);
    S.bugs = S.bugs.filter((b) => !b.dead);
    S.tools = S.tools.filter((q) => {
      q.t += dt; q.y = Math.min(q.y + 130 * dt, 565);
      if (S.down <= 0 && Math.abs(q.x - S.x) < 28 && Math.abs(q.y - S.y) < 28) {
        const k = TOOL[q.k];
        if (q.k === 'lamp') S.lamp = 8; else if (q.k === 'gloves') S.gloves = true; else { S.tool = q.k; S.toolT = 9; }
        g.addScore(250); g.audio.play('powerup', { x: q.x }); g.fx.ring(S.x, S.y, { color: k[1], r: 60 }); g.fx.text(S.x, S.y - 30, k[0], { color: k[1], size: 11 });
        return false;
      }
      return q.t < 11;
    });
  }

  // ---- the queen --------------------------------------------------------------------------------
  function crown(g, S) {
    const n = Math.floor(g.level / 5);
    for (let r = 0; r < 11; r++) for (let c = 0; c < COLS; c++) if (S.mush[r][c]) S.mush[r][c] = null; // she clears her own court
    S.chains = []; S.bottomed = false;
    S.queen = { n: n, x: 400, y: -120, hp: 32 + 12 * n, max: 32 + 12 * n, phase: 0, t: 1.5, act: '', turn: 0, vx: 70, hot: 0, glow: 0, dying: 0, runs: 0, spin: 0, tx: 400,
      guards: new Array(8).fill(0).map((_, i) => ({ a: i * TAU / 8, hp: 2 + Math.floor(n / 2), hot: 0, x: 0, y: -200 })) };
  }
  function updateQueen(g, S, dt) {
    const q = S.queen, r = g.rng('queen' + g.level);
    q.hot = Math.max(0, q.hot - dt); q.glow = Math.max(0, q.glow - dt);
    if (q.dying > 0) {
      const was = Math.floor(q.dying * 7);
      q.dying -= dt;
      if (Math.floor(q.dying * 7) !== was) { const x = q.x + (Math.random() - 0.5) * 110, y = q.y + (Math.random() - 0.5) * 110; g.fx.explode(x, y, { color: pick([PINK, VIOLET, GOLD], Math.random), scale: 1.3 }); g.audio.play('splat', { x: x, rate: 0.6 + Math.random() * 0.4 }); }
      if (q.dying <= 0) {
        g.fx.explode(q.x, q.y, { color: PINK, scale: 4 }); g.fx.ring(q.x, q.y, { color: WHITE, r: 420, life: 1, width: 8 });
        g.fx.flash('#ffffff', 0.4); g.fx.shake(18, 0.9); g.audio.play('bigExplode');
        const n = 4000 * q.n; g.addScore(n); g.fx.text(q.x, q.y, n, { size: 20, life: 1.6 }); g.medal('boss');
        S.queen = null; S.tools.push({ x: clamp(q.x, 60, 740), y: clamp(q.y, 100, 500), k: 'gloves', t: 0 });
        S.banner = { t: 1.8, a: 'THE QUEEN IS OUT', b: 'SHE LEFT THE PLACE A MESS' };
      }
      return;
    }
    const slow = S.lamp > 0 ? 0.5 : 1; dt *= slow;
    const rage = 1 + (q.n - 1) * 0.12;
    q.spin += dt * (0.9 + (8 - q.guards.filter((o) => o.hp > 0).length) * 0.12);
    q.guards.forEach((o) => {
      o.hot = Math.max(0, o.hot - dt); o.x = q.x + Math.cos(o.a + q.spin) * 96; o.y = q.y + Math.sin(o.a + q.spin) * 82;
      if (o.hp > 0 && touches(S, o.x, o.y, 15)) die(g, S);
    });
    if (S.down <= 0 && Math.abs(S.x - q.x) < 42 && Math.abs(S.y - q.y) < 58) die(g, S);
    q.t -= dt * rage;
    if (q.phase < 2) {
      q.y += (130 - q.y) * Math.min(1, dt * 2);
      q.x += q.vx * rage * (q.phase ? 1.5 : 1) * dt;
      if (q.x < 150) q.vx = Math.abs(q.vx); if (q.x > 650) q.vx = -Math.abs(q.vx);
      if (q.t > 0 || q.y < 90) return;
      if (q.act === 'spit') { // aimed fan, after a glow
        const a = Math.atan2(S.y - q.y - 50, S.x - q.x), n = q.phase ? 2 : 1;
        for (let i = -n; i <= n; i++) S.acid.push({ x: q.x, y: q.y + 55, vx: Math.cos(a + i * 0.27) * 220, vy: Math.sin(a + i * 0.27) * 220, t: 0 });
        g.audio.play('spit', { x: q.x }); q.act = ''; q.t = 1.5;
      } else if (q.turn++ % 2) { q.act = 'spit'; q.t = q.glow = 0.75; g.audio.play('hatch', { x: q.x, rate: 0.6 }); } else {
        for (let i = 0; i < 2 + q.phase; i++) if (S.eggs.length + S.chains.length < 9) S.eggs.push({ x: q.x, y: q.y - 20, vx: (r() - 0.5) * 260, t: 0 });
        g.audio.play('lay', { x: q.x }); q.t = 1.7;
      }
      return;
    }
    // Last phase: she comes down herself. Two charges, then she needs a rest.
    if (q.act === 'aim') {
      if (q.t > 0.35) q.tx = clamp(S.x, 60, 740);
      q.x += (q.tx - q.x) * Math.min(1, dt * 6); q.y += (110 - q.y) * Math.min(1, dt * 4);
      if (q.t <= 0) { q.act = 'charge'; g.audio.play('roar', { x: q.x }); }
    } else if (q.act === 'charge') {
      q.y += 640 * rage * dt;
      if (q.y > 530) {
        q.act = 'climb'; g.fx.shake(12, 0.4); g.audio.play('stomp', { x: q.x });
        g.fx.burst(q.x, 590, { color: ['#7a5a3a', '#c09a6a'], count: 26, speed: 280, life: 0.6, size: 5, angle: -HALF, spread: 2.6, gravity: 300 });
      }
    } else if (q.act === 'climb') {
      q.y -= 300 * dt;
      if (q.y < 130) { q.runs++; if (q.runs % 2) { q.act = 'aim'; q.t = 1.1; } else { q.act = 'rest'; q.t = 3.4; } }
    } else if (q.act === 'rest') {
      q.y += (240 - q.y) * Math.min(1, dt * 3); q.x += Math.sin(S.clock * 3) * 40 * dt;
      if (q.t <= 0) { q.act = 'aim'; q.t = 1.3; g.audio.play('alarm'); for (let i = 0; i < 2; i++) S.eggs.push({ x: q.x, y: q.y - 20, vx: (r() - 0.5) * 300, t: 0 }); }
    } else { q.act = 'aim'; q.t = 1.5; g.audio.play('alarm'); }
  }
  function strikeQueen(g, S, x, y, dmg, w) {
    const q = S.queen;
    if (q.dying > 0 || q.y < 40) return false;
    for (const o of q.guards) if (o.hp > 0 && Math.abs(o.x - x) < 13 + w && Math.abs(o.y - y) < 14) {
      o.hp -= dmg; o.hot = 0.08; g.audio.play('hit', { x: x });
      if (o.hp <= 0) {
        award(g, S, 200, o.x, o.y, true); g.fx.explode(o.x, o.y, { color: GOLD, scale: 1 }); g.audio.play('splat', { x: x });
        if (q.guards.every((e) => e.hp <= 0)) { q.phase = 1; q.t = 1.5; q.act = ''; S.banner = { t: 1.4, a: 'NO MORE GUARDS', b: 'SHE NOTICED YOU' }; }
      }
      return true;
    }
    if (Math.abs(q.x - x) > 34 + w || Math.abs(q.y - y) > 56) return false;
    if (q.phase === 0) { g.audio.play('clang', { x: x }); g.fx.burst(x, y, { color: WHITE, count: 3, speed: 90, life: 0.2 }); return true; }
    q.hp -= dmg * (q.act === 'rest' ? 2 : 1); q.hot = 0.07; g.addScore(10 * mult(S)); S.streakT = 1.9;
    g.audio.play('hit', { x: x, rate: 1.25 }); g.fx.burst(x, y, { color: PINK, count: 5, speed: 160, life: 0.3, streak: true });
    if (q.phase === 1 && q.hp < q.max * 0.5) { q.phase = 2; q.act = ''; q.t = 0; g.fx.shake(8, 0.4); g.audio.play('roar', { x: q.x }); S.banner = { t: 1.4, a: 'SHE IS COMING DOWN', b: 'WATCH THE RED LANE' }; }
    if (q.hp <= 0) {
      q.dying = 2.2; S.acid = []; S.eggs = []; g.fx.hitstop(0.15); g.music.stop();
      S.chains.slice().forEach((c) => { while (c.segs.length) hitSegment(g, S, c, 0); });
    }
    return true;
  }
  function updateCourt(g, S, dt) {
    S.eggs = S.eggs.filter((e) => {
      if (e.dead) return false;
      e.t += dt; e.x = clamp(e.x + e.vx * dt, 20, 780); e.vx *= Math.exp(-dt); e.y += (60 + e.t * 26) * dt;
      if (e.y > 330) { // hatched
        const c = chain(cell(e.x), cell(e.y), 1, e.x < 400 ? 1 : -1, 200); S.chains.push(c);
        g.fx.burst(e.x, e.y, { color: ['#f0e0ff', VIOLET], count: 10, speed: 120, life: 0.35 }); g.audio.play('hatch', { x: e.x });
        return false;
      }
      return true;
    });
    S.acid = S.acid.filter((b) => {
      b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (touches(S, b.x, b.y, 15)) { die(g, S); return false; }
      return b.y < H + 20 && b.x > -20 && b.x < W + 20;
    });
  }

  // ---- waves --------------------------------------------------------------------------------------
  function startWave(g) {
    const S = g.state, remix = g.rules === 'remix';
    S.coat = (g.level - 1) % COAT.length; S.garden = remix ? (g.level - 1) % 4 : 0; S.clear = 0;
    if (remix && g.level % 5 === 0) {
      crown(g, S); S.banner = { t: 2, a: 'WARNING', b: 'YOU HAVE BEEN SHOOTING HER CHILDREN' };
      g.audio.play('alarm'); g.music.play('boss');
    } else {
      release(g, S);
      const tips = { 1: 'PUFFBALLS GO BANG', 2: 'WASPS POINT BEFORE THEY DIVE', 3: 'MIND THE SLIME' };
      S.banner = { t: 1.5, a: 'WAVE ' + g.level, b: (remix && tips[g.level]) || '' };
      g.music.play(remix ? 'remix' : 'stage');
    }
    if (remix) { // a few puffballs per garden, where the bugs will be
      const r = g.rng('puffs' + g.level);
      for (let i = 0; i < 5; i++) { const y = 3 + Math.floor(r() * 13), x = 2 + Math.floor(r() * 28); S.mush[y][x] = null; plant(S, y, x, { puff: true, hp: 1 }); }
    }
  }

  // ---- autopilot ------------------------------------------------------------------------------------
  /** Walks the free cells of the zone and scores each one: danger first, aim second. */
  function autopilot(g, out) {
    const S = g.state;
    if (S.down > 0 || S.mend) return;
    const aims = [], fear = [], q = S.queen;
    const slow = S.lamp > 0 ? 0.45 : 1;
    for (const ch of S.chains) ch.segs.forEach((s, i) => {
      const flat = s.r === s.pr, t = Math.max(0, S.y - s.y) / 1000;
      if (s.y > 0 && (i === 0 || i === ch.segs.length - 1 || i % 3 === 0)) aims.push([s.x + (flat ? (s.c - s.pc) * ch.speed * slow * t : 0), s.y, (i ? 0 : 8) + s.y * 0.05]);
      if (s.y > 390) { fear.push([s.x, s.y, 48, 30]); fear.push([s.x + (s.c - s.pc) * 45, s.y + (s.r - s.pr) * 45, 42, 26]); }
    });
    for (const b of S.bugs) {
      const t = Math.max(0, S.y - b.y) / 1000;
      if (b.y < S.y - 10) aims.push([b.x + b.vx * t, b.y, b.k === 'spider' ? 26 : 22]);
      if (b.k === 'flea') fear.push([b.x, Math.max(b.y, S.y), 34, 24]);
      else if (b.k === 'wasp') { if (b.act) fear.push([b.act === 'aim' ? b.tx : b.x + b.vx * Math.max(0, 540 - b.y) / 470, 540, 66, 30]); } else { fear.push([b.x, b.y, 78, 34]); fear.push([b.x + b.vx * 0.3, b.y + b.vy * 0.3, 74, 26]); }
    }
    for (const b of S.acid) for (const t of [0, 0.2, 0.4, 0.65]) fear.push([b.x + b.vx * t, b.y + b.vy * t, 36, 24 - t * 14]);
    for (const e of S.eggs) aims.push([e.x, e.y, 14]);
    if (q && q.dying <= 0) {
      if (q.phase) aims.push([q.x + (q.act ? 0 : q.vx * 0.5), q.y, 14]); else q.guards.forEach((o) => { if (o.hp > 0 && o.y > q.y) aims.push([o.x, o.y, 12]); });
      if (q.act === 'aim' || q.act === 'charge' || (q.act === 'climb' && q.y > 380)) for (let y = 460; y < 600; y += 40) fear.push([q.x, y, 92, 40]);
    }
    const start = [clamp(cell(S.x), 0, COLS - 1), clamp(cell(S.y), ZONE, ROWS - 1)], seen = {}, list = [{ c: start[0], r: start[1], from: null, n: 0 }];
    seen[start] = 1;
    let best = list[0], low = Infinity;
    for (let i = 0; i < list.length; i++) {
      const o = list[i], x = mid(o.c), y = mid(o.r);
      let cost = o.n * 0.5 + (ROWS - 2 - o.r) * 0.6;
      for (const f of fear) { const d = Math.hypot(f[0] - x, f[1] - y); if (d < f[2]) cost += f[3] * (1.25 - d / f[2]); }
      let aim = 30;
      for (const a of aims) if (a[1] < y - 12) aim = Math.min(aim, Math.abs(a[0] - x) * 0.09 - a[2] * 0.22);
      for (const p of S.tools) if (Math.abs(p.x - x) < 20 && p.y > 420) aim -= 7;
      cost += aim;
      if (cost < low) { low = cost; best = o; }
      if (o.n > 14) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => {
        const c = o.c + d[0], r = o.r + d[1];
        if (c < 0 || c >= COLS || r < ZONE || r >= ROWS || seen[[c, r]] || S.mush[r][c]) return;
        seen[[c, r]] = 1; list.push({ c: c, r: r, from: o, n: o.n + 1 });
      });
    }
    let to = best;
    while (to.from && to.from.from) to = to.from;
    const x = mid(to.c), y = clamp(mid(to.r), ZONE * C + 12, H - 13);
    if (x - S.x > 5) out.right = true; else if (S.x - x > 5) out.left = true;
    if (y - S.y > 5) out.down = true; else if (S.y - y > 5) out.up = true;
    out.a = true;
  }

  // ---- drawing ------------------------------------------------------------------------------------------
  const SOIL = [
    { a: '#07140f', b: '#0c2217', zone: '#141f16', leaf: ['#12402a', '#1a5a38'], bit: '#2f7a4a' },
    { a: '#140b08', b: '#26140a', zone: '#24170d', leaf: ['#4a2a10', '#6a3c12'], bit: '#c0601a' },
    { a: '#070f1c', b: '#0d1e36', zone: '#13233a', leaf: ['#1d3f66', '#2a5a8a'], bit: '#8fc8ff' },
    { a: '#0f0a1a', b: '#1b1030', zone: '#1f1534', leaf: ['#2f1f5a', '#1f4a4a'], bit: '#7a5ad0' }
  ];
  /** Soil, leaves and furrows, painted once per garden. */
  function garden(g, n) {
    return g.draw.layer('bug-garden' + n, W, H, (c) => {
      const q = SOIL[n], R = Math.random;
      c.fillStyle = q.a; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) {
        const x = R() * W, y = R() * H, r = 60 + R() * 150, s = c.createRadialGradient(x, y, 0, x, y, r);
        s.addColorStop(0, q.b); s.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.55; c.fillStyle = s; c.fillRect(0, 0, W, H);
      }
      const z = c.createLinearGradient(0, ZONE * C - 20, 0, H);
      z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(0.2, q.zone); z.addColorStop(1, q.zone);
      c.globalAlpha = 0.9; c.fillStyle = z; c.fillRect(0, ZONE * C - 20, W, H);
      c.lineCap = 'round';
      for (let r = ZONE; r < ROWS; r++) { // furrows, raked by hand
        c.globalAlpha = 0.22; c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath();
        for (let x = 0; x <= W; x += 20) c.lineTo(x, r * C + 24 + Math.sin(x * 0.03 + r * 2) * 2); c.stroke();
      }
      for (let i = 0; i < 520; i++) { c.globalAlpha = 0.12 + R() * 0.2; c.fillStyle = R() < 0.5 ? '#000' : q.leaf[1]; const s = 1 + R() * 2.5; c.fillRect(R() * W, R() * H, s, s); }
      for (let i = 0; i < 130; i++) { // tufts of grass
        const x = R() * W, y = R() * (ZONE * C); c.strokeStyle = q.leaf[i % 2]; c.lineWidth = 1.5; c.globalAlpha = 0.5;
        for (let k = -1; k < 2; k++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 2, y - 5, x + k * 5 + 1, y - 9 - R() * 4); c.stroke(); }
      }
      for (let i = 0; i < 34; i++) { // big leaves reach in from the edges
        const s = i % 2, x = s ? W + 6 : -6, y = R() * H, a = (s ? Math.PI : 0) + (R() - 0.5) * 1.2, l = 24 + R() * 34;
        c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 0.75; c.fillStyle = q.leaf[i % 3 ? 0 : 1];
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); c.fill();
        c.globalAlpha = 0.4; c.strokeStyle = q.a; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.9, 0); c.stroke(); c.restore();
      }
      c.globalAlpha = 0.5; c.fillStyle = q.bit;
      for (let i = 0; i < 26; i++) { c.globalAlpha = 0.18 + R() * 0.2; c.beginPath(); c.arc(R() * W, R() * H, 1 + R() * 1.6, 0, TAU); c.fill(); }
      c.globalAlpha = 0.16; c.fillStyle = '#ffffff'; for (let x = 0; x < W; x += 16) c.fillRect(x, ZONE * C - 1, 8, 1);
    });
  }

  function drawTool(g, ctx, q) {
    const k = TOOL[q.k];
    g.draw.halo(ctx, q.x, q.y, 32, k[1], 0.65);
    ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = k[1]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(q.x, q.y, 14, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.beginPath();
    if (q.k === 'hose') { ctx.arc(q.x - 1, q.y + 1, 5, 0.3, 5.2); ctx.lineTo(q.x + 8, q.y - 6); ctx.stroke(); } else if (q.k === 'shears') { ctx.moveTo(q.x - 6, q.y - 7); ctx.lineTo(q.x + 4, q.y + 4); ctx.moveTo(q.x + 6, q.y - 7); ctx.lineTo(q.x - 4, q.y + 4); ctx.stroke(); ctx.beginPath(); ctx.arc(q.x - 5, q.y + 6, 2.5, 0, TAU); ctx.arc(q.x + 5, q.y + 6, 2.5, 0, TAU); ctx.fill(); } else if (q.k === 'lamp') { ctx.fillRect(q.x - 5, q.y - 8, 10, 3); ctx.fillRect(q.x - 5, q.y + 6, 10, 3); ctx.fillStyle = GOLD; ctx.fillRect(q.x - 3, q.y - 4, 6, 9); } else { ctx.fillRect(q.x - 5, q.y - 2, 10, 9); for (let i = 0; i < 4; i++) ctx.fillRect(q.x - 5 + i * 2.8, q.y - 8, 2, 8); ctx.fillRect(q.x + 5, q.y - 1, 3, 5); }
  }

  function drawQueen(g, ctx, S) {
    const q = S.queen, sp = g.sprites, jit = q.dying > 0 ? (Math.random() - 0.5) * 7 : 0;
    if (q.act === 'aim' || q.act === 'charge') {
      ctx.globalAlpha = 0.14 + 0.12 * (Math.floor(S.clock * 12) % 2); ctx.fillStyle = RED; ctx.fillRect(q.x - 44, q.y, 88, H - q.y);
      ctx.globalAlpha = 0.9; for (let y = 470; y < 590; y += 36) { ctx.beginPath(); ctx.moveTo(q.x - 14, y); ctx.lineTo(q.x + 14, y); ctx.lineTo(q.x, y + 14); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    g.draw.halo(ctx, q.x, q.y, 120, q.phase === 2 ? RED : VIOLET, 0.45);
    if (q.glow > 0) g.draw.halo(ctx, q.x, q.y + 50, 54, LIME, 1);
    // wings
    const f = Math.sin(S.clock * (q.act === 'rest' ? 6 : 46)) * 0.25;
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#cfe4ff';
    [-1, 1].forEach((s) => [0.25, 0.85].forEach((a) => { ctx.save(); ctx.translate(q.x + s * 12 + jit, q.y + 6); ctx.scale(s, 1); ctx.rotate(-a + f); ctx.beginPath(); ctx.ellipse(46, 0, 48, 14, 0, 0, TAU); ctx.fill(); ctx.restore(); }));
    ctx.globalAlpha = 1;
    sp.draw(ctx, 'queen', q.x + jit, q.y, { frame: Math.floor(S.clock * 6), hot: q.hot > 0, rot: q.act === 'rest' ? Math.sin(S.clock * 4) * 0.12 : 0 });
    if (q.act === 'rest') for (let i = 0; i < 3; i++) { const a = S.clock * 4 + i * TAU / 3; g.draw.text(ctx, '*', q.x + Math.cos(a) * 34, q.y + 78 + Math.sin(a) * 8, { size: 14, color: GOLD, align: 'center' }); }
    q.guards.forEach((o) => { if (o.hp > 0) { g.draw.halo(ctx, o.x, o.y, 24, GOLD, 0.4); sp.draw(ctx, 'head5', o.x, o.y, { frame: Math.floor(S.clock * 8), rot: o.a + q.spin, hot: o.hot > 0 }); } });
    const left = q.phase === 0 ? 1 : clamp(q.hp / q.max, 0, 1);
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 14, 300, 7);
    ctx.fillStyle = q.phase === 2 ? RED : PINK; ctx.fillRect(250, 14, 300 * left, 7);
    if (q.phase === 0) { ctx.fillStyle = GOLD; ctx.fillRect(250, 23, 300 * q.guards.filter((o) => o.hp > 0).length / 8, 3); }
  }

  // ---- boot ---------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'bug-shooter',
    hud: ['lives', 'level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right', 'up', 'down'], 'Move'], ['a', 'Fire (hold)']],
    sounds: {
      zap: [['square', 1800, 500, 0, 0.06, 0.06]], spray: [['noise', 5200, 'highpass', 0, 0.06, 0.1]],
      snip: [['square', 2400, 1200, 0, 0.04, 0.09], ['square', 1700, 900, 0.05, 0.05, 0.09]],
      squish: [['triangle', 420, 90, 0, 0.12, 0.24], ['noise', 1300, 'bandpass', 0, 0.09, 0.18]],
      splat: [['square', 300, 60, 0, 0.18, 0.14], ['noise', 900, 'lowpass', 0, 0.2, 0.3]],
      thud: [['triangle', 190, 110, 0, 0.05, 0.16]], pop: [['sine', 300, 900, 0, 0.07, 0.16]], munch: [['noise', 700, 'bandpass', 0, 0.07, 0.2]],
      skitter: [['triangle', 340, 460, 0, 0.07, 0.055]], hatch: [['pulse', 240, 620, 0, 0.18, 0.07]],
      fall: [['sine', 1500, 260, 0, 0.9, 0.09]], buzz: [['sawtooth', 190, 230, 0, 0.5, 0.06], ['sawtooth', 197, 236, 0, 0.5, 0.06]],
      mend: [['sine', 700, 820, 0, 0.06, 0.12]], clang: [['square', 1250, 1050, 0, 0.05, 0.06], ['triangle', 1900, 1700, 0, 0.1, 0.09]],
      lay: [['sine', 220, 520, 0, 0.16, 0.2], ['sine', 260, 640, 0.12, 0.16, 0.2]], spit: [['noise', 1600, 'bandpass', 0, 0.2, 0.24], ['sawtooth', 500, 140, 0, 0.2, 0.08]],
      roar: [['sawtooth', 210, 70, 0, 0.8, 0.18], ['sawtooth', 223, 62, 0, 0.8, 0.18], ['noise', 700, 'lowpass', 0, 0.7, 0.2]],
      stomp: [['sine', 110, 28, 0, 0.4, 0.5], ['noise', 420, 'lowpass', 0, 0.3, 0.4]]
    },
    music: {
      // Busy little sixteenths in E: something with too many legs.
      stage: { bpm: 112, layers: [
        { wave: 'triangle', vol: 0.19, hold: 0.55, notes: 'E2 E2 G2 E2 B2 E2 G2 E2 E2 E2 G2 E2 C#3 B2 G2 E2 A2 A2 C3 A2 E3 A2 C3 A2 B2 B2 D#3 B2 F#3 E3 D#3 B2' },
        { drums: 'h.hhh.h.h.hhh.hh', vol: 0.45 }, { drums: 'k.......s.......', vol: 0.8, min: 0.18 },
        { wave: 'pulse', vol: 0.03, echo: true, notes: '. . . . E5 . D5 E5 . . . . . . . . . . . . G5 . E5 C#5 . . . . . . . . . . . . E5 . C5 A4 . . . . . . . . . . B4 . D#5 . F#5 . A5 - G5 F#5 . . . .' },
        { wave: 'square', vol: 0.014, min: 0.45, notes: 'E5 G5 B5 G5 E5 G5 C#6 G5 E5 G5 B5 G5 E5 G5 C#6 G5 A5 C6 E6 C6 A5 C6 E6 C6 B5 D#6 F#6 D#6 B5 D#6 A5 D#6' }] },
      remix: { bpm: 122, layers: [
        { wave: 'triangle', vol: 0.2, hold: 0.6, notes: 'E2 . E3 E2 . E2 G2 A2 . A2 A#2 B2 . B2 D3 . E2 . E3 E2 . E2 G2 A2 . C3 . B2 . A2 G2 .' },
        { drums: 'k..hs.h.k.khs.hh', vol: 0.75 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'B4 . . D5 . E5 . . G5 . E5 . D5 . B4 . A4 . . B4 . D5 . . E5 - - - . . . . B4 . . D5 . E5 . . A5 . G5 . E5 . D5 . E5 . D5 . B4 . A4 . G4 - A4 - B4 . . .' },
        { wave: 'pulse', vol: 0.018, min: 0.35, notes: 'E5 . . E5 . . E5 . . E5 . . E5 . G5 . D5 . . D5 . . D5 . . D5 . . D5 . B4 .' }] },
      boss: { bpm: 148, layers: [
        { wave: 'sawtooth', vol: 0.075, hold: 0.7, notes: 'C#2 . C#2 C#2 . C#2 D2 . C#2 . C#2 C#2 . E2 D2 . C#2 . C#2 C#2 . C#2 D2 . G2 . F#2 . E2 . D2 .' },
        { drums: 'k.h.s.k.k.h.s.hh', vol: 0.95 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'C#5 - - D5 - - C#5 - G#4 - - - - . . . C#5 - - D5 - - E5 - G5 - - - F#5 - E5 - C#5 - - D5 - - C#5 - B4 - - A4 - - G#4 - A4 - B4 - D5 - C#5 - - - - - . . . .' },
        { wave: 'square', vol: 0.016, min: 0.4, notes: 'C#5 G#5 C#6 G#5 D5 A5 D6 A5 C#5 G#5 C#6 G#5 E5 B5 G5 B5' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, {
        x: 400, y: 575, lean: 0, kick: 0, safe: 0, down: 0, cool: 0, shots: [], tool: '', toolT: 0, lamp: 0, gloves: false, tools: [], dropIn: 1,
        chains: [], bugs: [], slime: [], eggs: [], acid: [], clouds: [], due: {}, queen: null, heads: 0, streak: 0, streakT: 0, mend: null, clock: 0,
        nextLife: g.rules === 'classic' ? 12000 : 20000, extra: 5, bottomed: false,
        flies: new Array(16).fill(0).map(() => ({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * TAU, s: 0.6 + Math.random() * 1.8 }))
      });
      Object.keys(COOL).forEach((k) => wait(g, S, k));
      g.setLives(3); g.setLevel(1);
      scatter(g, S); startWave(g);
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      for (const row of S.mush) for (const m of row) if (m) { if (m.hot > 0) m.hot -= dt; if (m.pop > 0) m.pop = Math.max(0, m.pop - dt * 7); }
      for (const f of S.flies) { f.a += (Math.random() - 0.5) * dt * 6; f.x = (f.x + Math.cos(f.a) * 14 * dt + W) % W; f.y = (f.y + Math.sin(f.a) * 14 * dt + H) % H; }
      if (!mend(g, S, dt)) {
        const bug = dt * (S.lamp > 0 ? 0.45 : 1); // the lamp makes everything with wings or legs dawdle
        updatePlayer(g, S, dt);
        updateShots(g, S, dt); updateClouds(g, S, dt);
        updateChains(g, S, bug); visitors(g, S, bug);
        if (S.queen) updateQueen(g, S, dt);
        updateCourt(g, S, bug);
        if (S.down <= 0 && !S.chains.length && !S.queen && !S.eggs.length) {
          if (!S.clear) {
            S.clear = 0.9; g.audio.play('levelup');
            if (!S.bottomed && g.level % 5) { g.medal('train'); g.fx.text(400, 300, 'CLEAN CUT', { color: LIME, size: 14, life: 1.2 }); if (g.rules === 'remix') g.addScore(500 * g.level); }
          } else if ((S.clear -= dt) <= 0) { g.setLevel(g.level + 1); startWave(g); }
        }
      }
      if (g.score >= S.nextLife && g.lives > 0) {
        S.nextLife += g.rules === 'classic' ? 12000 : 40000;
        if (g.lives < 6) { g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(S.x, S.y - 40, 'EXTRA LIFE', { color: LIME, size: 12, life: 1.5 }); }
      }
      let low = 0;
      for (const c of S.chains) if (c.segs[0]) low = Math.max(low, c.segs[0].y);
      g.music.danger(clamp((low - 200) / 500, 0, 0.6) + S.bugs.length * 0.12 + (S.queen ? 0.15 + S.queen.phase * 0.22 : 0) + (g.lives <= 1 ? 0.1 : 0));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, blinkF = Math.floor(S.clock * 9);
      ctx.drawImage(garden(g, S.garden), 0, 0);
      for (const f of S.flies) g.draw.halo(ctx, f.x, f.y, 9, '#c8ff6a', 0.12 + 0.3 * Math.max(0, Math.sin(S.clock * f.s + f.a)));
      for (const q of S.slime) { ctx.globalAlpha = Math.min(0.45, q.t * 0.2); ctx.fillStyle = '#7fe06a'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 14, 6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = Math.min(0.6, q.t * 0.2); ctx.fillStyle = '#d8ffc0'; ctx.fillRect(q.x - 6, q.y - 3, 5, 2); }
      ctx.globalAlpha = 1;

      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const m = S.mush[r][c];
        if (!m) continue;
        const x = mid(c), y = mid(r);
        if (m.puff) { g.draw.halo(ctx, x, y, 24 + Math.sin(S.clock * 5 + c) * 3, ORANGE, 0.55); sp.draw(ctx, 'puff', x, y, { scale: (1 + Math.sin(S.clock * 5 + c) * 0.05) * (1 + m.pop * 0.4) }); continue; }
        if (m.poison) g.draw.halo(ctx, x, y, 22, '#c23bff', 0.55);
        sp.draw(ctx, m.poison ? 'poison' : 'shroom' + S.garden, x, y, { frame: m.hp - 1, hot: m.hot > 0, scale: 1 + m.pop * 0.35 });
      }

      if (S.queen) drawQueen(g, ctx, S);
      for (const e of S.eggs) { g.draw.halo(ctx, e.x, e.y, 24, VIOLET, 0.6); sp.draw(ctx, 'egg', e.x, e.y, { frame: Math.floor(e.t * 6), rot: Math.sin(e.t * 9) * 0.25 }); }
      for (const ch of S.chains) for (let i = ch.segs.length - 1; i >= 0; i--) {
        const s = ch.segs[i];
        if (s.y < -20) continue;
        if (i === 0) g.draw.halo(ctx, s.x, s.y, 26, ch.dive ? '#c23bff' : COAT[S.coat][0], ch.dive ? 0.9 : 0.4);
        sp.draw(ctx, (i ? 'body' : 'head') + S.coat, s.x, s.y, { frame: blinkF + i, rot: s.rot });
      }
      for (const b of S.bugs) {
        const c = { spider: '#ff4a7a', flea: CYAN, scorpion: ORANGE, wasp: GOLD, snail: LIME }[b.k];
        if (b.act === 'aim') { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.35 + 0.35 * (Math.floor(b.t * 14) % 2); ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.tx, 540); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        g.draw.halo(ctx, b.x, b.y, 32, c, 0.45);
        ctx.save(); ctx.translate(b.x, b.y);
        if (b.vx < 0 && (b.k === 'scorpion' || b.k === 'snail')) ctx.scale(-1, 1);
        sp.draw(ctx, b.k, 0, 0, { frame: Math.floor(b.t * (b.k === 'snail' ? 3 : b.k === 'wasp' ? 24 : 9)), hot: b.hot > 0, rot: b.act === 'dive' ? Math.atan2(b.vy, b.vx) - HALF : 0 });
        ctx.restore();
      }
      for (const b of S.acid) { g.draw.halo(ctx, b.x, b.y, 18, LIME, 0.8); ctx.fillStyle = LIME; ctx.beginPath(); ctx.arc(b.x, b.y, 6 + Math.sin(b.t * 20), 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, 2.5, 0, TAU); ctx.fill(); }
      for (const q of S.clouds) g.draw.halo(ctx, q.x, q.y, 90, ORANGE, q.t * 2.4);

      for (const s of S.shots) {
        if (s.k === 'shears') { g.draw.halo(ctx, s.x, s.y, 34, PINK, 0.7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y + 16, 27, -2.3, -0.84); ctx.stroke(); continue; }
        const c = s.k ? CYAN : LIME;
        g.draw.halo(ctx, s.x, s.y, 13, c, 0.8); ctx.fillStyle = s.k ? '#bff6ff' : '#fff'; ctx.fillRect(s.x - (s.k ? 2 : 1.5), s.y - 8, s.k ? 4 : 3, 16);
      }
      for (const q of S.tools) if (q.t < 9 || Math.floor(q.t * 10) % 2) drawTool(g, ctx, q);
      if (S.lamp > 0) g.draw.halo(ctx, S.x, S.y, 190, GOLD, 0.35 * Math.min(1, S.lamp));

      if (S.down <= 0 && !S.mend && (S.safe <= 0 || Math.floor(S.safe * 12) % 2 === 0)) {
        g.draw.halo(ctx, S.x, S.y, 32, LIME, 0.45);
        if (S.kick > 0) g.draw.halo(ctx, S.x, S.y - 15, 14, WHITE, S.kick);
        sp.draw(ctx, 'wand', S.x, S.y + S.kick * 2, { rot: S.lean * 0.12 });
        if (S.gloves) { ctx.strokeStyle = LIME; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(S.clock * 8) * 0.25; ctx.beginPath(); ctx.arc(S.x, S.y, 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      }

      for (let i = 0; i < Math.min(5, g.lives - 1); i++) sp.draw(ctx, 'wand', 20 + i * 20, 16, { scale: 0.65 });
      if (g.rules === 'remix') {
        if (mult(S) > 1) { g.draw.text(ctx, 'x' + mult(S), 784, 30, { size: 18, color: CYAN, align: 'right' }); ctx.fillStyle = CYAN; ctx.fillRect(784 - 40 * clamp(S.streakT / 1.9, 0, 1), 36, 40 * clamp(S.streakT / 1.9, 0, 1), 3); }
        const line = S.tool ? TOOL[S.tool][0] + ' ' + Math.ceil(S.toolT) : S.lamp > 0 ? 'BUG LAMP ' + Math.ceil(S.lamp) : '';
        if (line) g.draw.text(ctx, line, 20, 40, { size: 8, color: S.tool ? TOOL[S.tool][1] : GOLD });
      }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, 290, { size: 24, color: S.banner.a === 'WARNING' ? RED : LIME, align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 320, { size: 10, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

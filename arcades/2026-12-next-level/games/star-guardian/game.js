/*!
 * games/star-guardian/game.js
 * Star Guardian, Location No. 4. After Defender (1981).
 *
 * Classic: a planet five screens round, ten colonists, landers that carry them
 * off and come back as mutants, bombers, pods, baiters if you dawdle, three
 * smart bombs. Lose everybody and the planet goes too.
 * Remix: lift colonists on a line and run them to the dome. Everyone on the
 * line raises the multiplier and everyone falls if you do. Plus weapons, a
 * wingman, wardens, borers, lightning, and a hive every fifth wave.
 *
 * World x wraps at WORLD. Everything is stored in world space and drawn through
 * sx(). Sparks and score notes live in world space too, so they stay where they
 * happened while the camera flies past.
 */
(function () {
  'use strict';

  const W = 800, H = 600, WORLD = 4000, TOP = 58, TAU = Math.PI * 2, STEP = 40;
  const CYAN = '#00f0ff', WHITE = '#eaf6ff', GOLD = '#ffe600', ORANGE = '#ff8a00', RED = '#ff3355', PINK = '#ff2ec4', LIME = '#39ff6a', VIOLET = '#a94dff';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (x) => ((x % WORLD) + WORLD) % WORLD;
  const away = (from, to) => { const d = wrap(to - from); return d > WORLD / 2 ? d - WORLD : d; }; // short way round
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const blink = (t) => Math.floor(t) % 2 === 0;

  // ---- pixel art ------------------------------------------------------------------
  const PAL = { w: '#ffffff', c: '#00f0ff', C: '#0a86b8', s: '#ffcfa0', k: '#14060f', r: '#ff3355', o: '#ff8a00', y: '#ffe600', g: '#17a84a', G: '#5dff8f', v: '#6a2bd0', V: '#b07bff', p: '#ff2ec4', P: '#ff9be6', b: '#2f6bff', m: '#5b6b86', M: '#a9bcd6', a: '#8a4b12', W: '#7fb8d8', h: '#d4f4ff' };
  const SHIP = [
    ['...ww....................', '...wcw...................', 'm..wccww.................', 'mm.wwccwwwwww............', 'MmmwwwwwwwCCcwwww........', 'MMmwwrrwwwCcccwwwwwwwwwyy', 'MmmwMMMMwwwwwwwwwww......', 'mm.MMMMMMMMM.............', 'm....MMM.................']];
  const WING = [['..ww.......', 'm.wGww.....', 'MmwGGwwwwyy', 'm.MMMMM....', '...MM......']];
  const ART = { // left halves
    lander: [
      ['....ggg', '..ggGGG', '.ggGGGG', '.gyyGww', '.gyyGwk', '..ggGGG', '...gggg', '..y.g.y', '.y..y..', 'y...y..'],
      ['....ggg', '..ggGGG', '.ggGGGG', '.gyyGww', '.gyyGkw', '..ggGGG', '...gggg', '..y.g.y', '..y.y..', '.y...y.'],
      ['....ggg', '..ggGGG', '.ggGGGG', '.gyyGww', '.gyyGwk', '..ggGGG', '...gggg', '.y..g..', '.y...y.', '..y...y']],
    mutant: [
      ['v..v..v', '.v.vPPP', '.vvPPPP', 'v.yrPww', 'vvrrPwr', '.vvPPPP', 'v.vvvPP', '..r.r.v', '.r..r.r', 'r..r...'],
      ['.v..v.v', 'v..vPPP', '.vvPPPP', '.vyrPwr', 'v.rrPww', 'vvvPPPP', '..vvvPP', '.r.r.v.', 'r..r.r.', '..r...r']],
    bomber: [
      ['.bbbbbb', 'bbvvvvv', 'bvvoooo', 'bvooyyy', 'bvooyww', 'bvooyyy', 'bvvoooo', 'bbvvvvv', '.bbbbbb', '..c..c.'],
      ['.bbbbbb', 'bbvvvvv', 'bvvyyyy', 'bvyyooo', 'bvyyorr', 'bvyyooo', 'bvvyyyy', 'bbvvvvv', '.bbbbbb', '.c..c..']],
    pod: [
      ['......p', 'p...ppp', '.p.pprr', '..pprrr', '..prrww', 'ppprrww', '..prrww', '..pprrr', '.p.pprr', 'p...ppp', '......p'],
      ['..p...p', '....ppp', '..pprrr', 'p.prryy', '.pprryw', '..prryw', '.pprryw', 'p.prryy', '..pprrr', '....ppp', '..p...p']],
    swarmer: [['.rr', 'rry', 'rko', 'rrr', 'r.r'], ['.rr', 'rro', 'rky', 'rrr', '.r.']],
    bee: [['w..', 'wwk', '.yy', 'rkk', '.yy', '..k'], ['...', '.wk', 'wyy', 'rkk', '.yy', '..k']],
    baiter: [['.....ggg', '...ggyyy', 'gggGGGww', '.gyGyGyG', '...ggggg'], ['.....ggg', '...ggyyy', 'gggGGGww', '.gGyGyGy', '...ggggg']],
    mine: [['r..', '.o.', '..w'], ['...', '.oy', '.yw']],
    warden: [['...mmm', '..mMMM', '.mMMMM', 'mMMooo', 'mMoorr', 'mMoorw', 'mMMooo', '.mMMMM', '..mMMM', '.m.mm.', 'm..m..']],
    jaw: [['.a..', '.aa.', 'wao.', '.aoo', '.aor', '.aoo', 'aaoo', 'aoao', 'aaoo'], ['..a.', '..aa', '.wao', '.aoo', '.aor', '.aoo', 'aaoo', 'aoao', 'aaoo']]
  };
  const MAN = [['.ss.', '.ss.', 'cccc', 'cCCc', 's.Cs', '.CC.', '.k.k', 'k..k'], ['.ss.', '.ss.', 'cccc', 'cCCc', 'sC.s', '.CC.', '.kk.', '.kk.'], ['s..s', 'csscc', '.ssc', '.cc.', '.CC.', '.CC.', '.k.k', 'k..k']];
  const QUEEN = [
    ['........hhhh..............', '.....hhhWWWhh...hhh.......', '....hWWWWWWWh.hhWWhh......', '.....hhWWWWWhhWWWWWh...a.a', '.......hhhWWWhWWWhh....a.a', '.....kkyykkyyhkhh...yya.a.', '...kkyykkyykkykk..yyyyy...', '.kkyykkyykkyykkyyyyyrryy..', 'wkkyykkyykkyykkooyyyrryyo.', '.kkyykkyykkyykkoooyyyyyoo.', '..kkykkyykkyykkooo.yyoo...', '....kkyykkyykk.k.k..oo....', '......kkkkkk..k.k.k.......', '.............k..k..k......'],
    ['..........................', '..........................', '..........................', '......hhhhh..hhh.......a.a', '...hhhWWWWhhhWWWh......a.a', '..hWWWWWyWWWyWWkh...yya.a.', '...hhhyykkWWkykk..yyyyy...', '.kkyykkyykkyykkyyyyyrryy..', 'wkkyykkyykkyykkooyyyrryyo.', '.kkyykkyykkyykkoooyyyyyoo.', '..kkykkyykkyykkooo.yyoo...', '....kkyykkyykk..k.k.oo....', '......kkkkkk...k.k.k......', '..............k.k.k.......']];

  function defineSprites(S) {
    Object.keys(ART).forEach((k) => S.define(k, { pal: PAL, frames: ART[k], mirror: true, scale: 2 }));
    S.define('ship', { pal: PAL, frames: SHIP, scale: 2 });
    S.define('wing', { pal: PAL, frames: WING, scale: 2 });
    S.define('man', { pal: PAL, frames: MAN, scale: 2 });
    S.define('queen', { pal: Object.assign({}, PAL, { k: '#3a1606', a: '#ffb300' }), frames: QUEEN, scale: 5 });
  }

  // ---- the planet -------------------------------------------------------------------
  const PLANETS = [
    { name: 'NEW HAVEN', tip: 'LIFT THEM. TAKE THEM TO THE DOME', line: '#ff9a3d', body: '#160b06', sky: ['#0e2a55', '#2a1140'], far: '#1a1830' },
    { name: 'RUST VALLEY', tip: 'WARDENS BLOCK THE FRONT. GO ROUND', line: '#ff5a4d', body: '#180707', sky: ['#4a1622', '#1c1038'], far: '#26121f' },
    { name: 'THUNDER FLATS', tip: 'WHEN THE SKY FLICKERS, MOVE', line: '#6fa8ff', body: '#070c1c', sky: ['#1b2c6b', '#0b3a4a'], far: '#101c38' },
    { name: 'THE LONG NIGHT', tip: 'SOMETHING IS DIGGING', line: '#39d6a0', body: '#04130f', sky: ['#07382f', '#231050'], far: '#0c2430' },
    { name: 'THE HIVE', tip: 'SHOOT THE CELLS WHILE THEY ARE OPEN', line: '#ffc21a', body: '#171003', sky: ['#4a2c06', '#3a0c2c'], far: '#2a1c12' }
  ];
  function makeLand(r) {
    const n = WORLD / STEP, p = [r() * TAU, r() * TAU, r() * TAU], out = [];
    for (let i = 0; i < n; i++) { const t = i / n * TAU; out.push(518 + Math.sin(t * 3 + p[0]) * 26 + Math.sin(t * 8 + p[1]) * 20 + Math.sin(t * 19 + p[2]) * 9 + (r() - 0.5) * 30); }
    for (let i = 48; i <= 52; i++) out[i] = out[50]; // the dome wants a level lot
    return out;
  }
  function ground(S, x) {
    const q = wrap(x) / STEP, i = Math.floor(q), a = S.land[i % S.land.length], b = S.land[(i + 1) % S.land.length];
    return a + (b - a) * (q - i);
  }
  const theme = (g) => (g.rules === 'remix' ? (g.level - 1) % 5 : 0);

  // ---- sparks and notes, in world space ------------------------------------------------
  function spark(S, x, y, color, n, v, life, size) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.2 + Math.random() * 0.8); S.bits.push({ x: x, y: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: life * (0.5 + Math.random() * 0.6), max: life, c: Array.isArray(color) ? color[i % color.length] : color, z: size || 3 }); }
    if (S.bits.length > 420) S.bits.splice(0, S.bits.length - 420);
  }
  function burst(S, x, y, color, k) {
    spark(S, x, y, ['#fff', GOLD], Math.round(8 * k), 120 * k, 0.35, 4); spark(S, x, y, color, Math.round(20 * k), 270 * k, 0.6, 3);
    S.rings.push({ x: x, y: y, c: color, t: 0, life: 0.35 + 0.1 * k, r: 46 * k });
  }
  const note = (S, x, y, s, c, z) => { S.notes.push({ x: x, y: y, s: String(s), c: c || GOLD, z: z || 9, t: 1 }); };
  const sx = (S, x) => away(S.cam, x) + 400;
  const seen = (S, x, m) => Math.abs(away(S.cam, x)) < 400 + (m || 0);

  // ---- waves -----------------------------------------------------------------------------
  function settle(g, S) {
    const r = g.rng('people' + g.level);
    S.men = [];
    for (let i = 0; i < 10; i++) S.men.push({ x: wrap(WORLD / 10 * (i + r() * 0.8)), y: 0, vy: 0, dir: r() < 0.5 ? -1 : 1, turn: 2 + r() * 5, state: 'walk', top: 0, by: null });
    S.planet = true;
  }
  function startWave(g) {
    const S = g.state, L = g.level, r = g.rng('stage' + L), remix = g.rules === 'remix', part = (L - 1) % 5;
    // Everyone is replaced every fifth wave, and the planet with them.
    if (L % 5 === 1 && L > 1) { settle(g, S); note(S, S.ship.x, 200, 'A NEW PLANET', LIME, 12); }
    if (remix) S.land = makeLand(g.rng('land' + L));
    S.men.forEach((m) => { if (m.state === 'dome') { m.state = 'walk'; m.x = wrap(S.dome + (r() - 0.5) * 300); } });
    S.queue = []; S.group = 0; S.baiterT = Math.max(24, 48 - L * 2.5); S.clear = 0; S.boss = null; S.storm = 2; S.strikes = []; S.age = 0;
    S.banner = remix ? { t: 2.4, a: PLANETS[part].name, b: PLANETS[part].tip } : { t: 1.6, a: 'WAVE ' + L, b: '' };
    const put = (kind, n) => { for (let i = 0; i < n; i++) S.queue.push({ kind: kind, x: r() * WORLD, y: 90 + r() * 200, v: r() }); };
    if (remix && part === 4) {
      S.boss = makeHive(L / 5, wrap(S.ship.x + WORLD / 4)); S.banner.a = 'WARNING'; S.banner.b = PLANETS[4].tip;
      g.audio.play('alarm'); g.music.play('boss');
      return;
    }
    g.music.play(S.planet ? 'stage' : 'lost');
    if (!remix) { put('lander', L === 1 ? 15 : 20); } else {
      put('lander', Math.min(16, 8 + part * 2 + Math.floor(L / 5)));
    }
    // The heavy traffic is there from the first second; landers beam in five at a time.
    const extra = [];
    const more = (kind, n) => { for (let i = 0; i < n; i++) extra.push([kind, r() * WORLD, 90 + r() * 250]); };
    if (L > 1) { more('bomber', Math.min(6, remix ? 1 + part : L + 1)); more('pod', Math.min(5, remix ? part : L === 2 ? 1 : L)); }
    if (remix && part > 0) { more('warden', 1 + (part > 2 ? 1 : 0) + Math.floor(L / 5)); if (part > 2 || L > 5) more('borer', 2); }
    extra.forEach((e) => { if (Math.abs(away(S.ship.x, e[1])) < 450) e[1] = wrap(e[1] + 900); S.foes.push(foe(S, e[0], e[1], e[2])); });
    if (remix) { const cargo = ['wide', 'wing', 'missile', 'pulse', 'shield']; for (let i = 0; i < 3; i++) pick(S.queue, r).drop = i === 0 && L === 1 ? 'wing' : pick(cargo, r); }
  }

  const FOE = {
    lander: [14, 150, LIME], mutant: [14, 150, PINK], bomber: [14, 250, '#6f8dff'], pod: [14, 1000, PINK], swarmer: [9, 150, RED], bee: [10, 150, GOLD],
    baiter: [15, 200, LIME], warden: [15, 500, ORANGE], borer: [15, 400, ORANGE]
  };
  function foe(S, kind, x, y) { return { kind: kind, x: wrap(x), y: y, vx: 0, vy: 0, r: FOE[kind][0], t: 0, born: 0.75, state: 'seek', man: null, fire: 1 + Math.random() * 2, dir: Math.random() < 0.5 ? -1 : 1, ph: Math.random() * TAU, drop: '', dead: false, mind: 0 }; }

  function shotAt(g, S, e, v, miss) {
    const s = S.ship, d = away(e.x, s.x), t = Math.hypot(d, s.y - e.y) / v * 0.5, a = Math.atan2(s.y - e.y, d + s.vx * t) + (Math.random() - 0.5) * miss;
    S.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 3.2, mine: false });
    g.audio.play('zip', { x: sx(S, e.x) });
  }

  function arrivals(g, S, dt) {
    if (S.clear > 0 || S.banner.t > 1) return;
    S.group -= dt; S.baiterT -= dt;
    const busy = S.foes.filter((e) => e.kind === 'lander' || e.kind === 'mutant').length;
    if (S.queue.length && (S.group <= 0 || (busy === 0 && S.group < 9))) {
      S.queue.splice(0, 5).forEach((q) => { const e = foe(S, S.planet ? q.kind : 'mutant', q.x, q.y); e.drop = q.drop || ''; e.v = q.v; S.foes.push(e); });
      S.group = Math.max(11, 18 - g.level); g.audio.play('beam');
    }
    // Dawdle and the baiters come. They only want you.
    if (S.baiterT <= 0 && !S.boss && S.foes.filter((e) => e.kind === 'baiter').length < 3) {
      S.baiterT = Math.max(6, 15 - g.level); S.foes.push(foe(S, 'baiter', S.cam + pick([-330, 330], Math.random), 110 + Math.random() * 200)); g.audio.play('alarm', { vol: 0.5 });
    }
  }

  // ---- foes ------------------------------------------------------------------------------
  function drop(S, e) { if (e.man) { e.man.state = 'fall'; e.man.vy = 0; e.man.top = e.man.y; e.man.by = null; e.man = null; } }
  function lose(g, S, m) {
    m.state = 'dead'; m.by = null;
    if (S.planet && !S.men.some((q) => q.state !== 'dead')) {
      S.planet = false; S.crack = 1.6; g.audio.play('bigExplode'); g.audio.play('bigExplode', { rate: 0.6 }); g.fx.flash('#ffffff', 0.7); g.fx.shake(18, 1.2);
      for (let i = 0; i < 26; i++) { const x = wrap(S.cam - 400 + i * 32); spark(S, x, ground(S, x), [ORANGE, RED, GOLD], 8, 330, 1.2, 4); }
      S.foes.forEach((e) => { if (e.kind === 'lander') { e.kind = 'mutant'; e.man = null; } if (e.kind === 'borer') e.dead = true; });
      S.banner = { t: 2.4, a: 'THE PLANET IS GONE', b: 'NOTHING LEFT TO GUARD BUT YOURSELF' }; g.music.play('lost');
    }
  }
  const mult = (S) => 1 + S.line.length;

  function kill(g, S, e, bomb) {
    if (e.dead) return;
    const q = FOE[e.kind];
    e.dead = true;
    if (e.man) { e.man.vy = 0; drop(S, e); g.audio.play('help', { x: sx(S, e.x) }); }
    const n = q[1] * mult(S); g.addScore(n); note(S, e.x, e.y - 16, n, mult(S) > 1 ? CYAN : GOLD);
    burst(S, e.x, e.y, q[2], e.kind === 'swarmer' || e.kind === 'bee' ? 0.6 : 1);
    g.audio.play('explode', { x: sx(S, e.x), rate: 0.85 + Math.random() * 0.4, vol: bomb ? 0.5 : 1 });
    if (e.kind === 'pod' && !bomb) for (let i = 0; i < 4 + Math.min(3, Math.floor(g.level / 3)); i++) { const m = foe(S, 'swarmer', e.x + (Math.random() - 0.5) * 30, e.y + (Math.random() - 0.5) * 30); m.born = 0; m.vx = (Math.random() - 0.5) * 420; m.vy = (Math.random() - 0.5) * 320; S.foes.push(m); }
    if (e.kind === 'pod' || e.kind === 'warden') { g.fx.shake(5, 0.2); g.fx.hitstop(0.03); }
    if (e.drop) S.caps.push({ x: e.x, y: e.y, kind: e.drop, t: 12 });
  }

  const MOVE = {
    lander(g, S, e, dt, hard) {
      const calm = 52 + hard * 85;
      if (e.t < 1 + (e.v || 0) * 5) { e.x += e.dir * calm * dt; e.y += Math.sin(e.t * 2 + e.ph) * 30 * dt; return; } // has a look round first
      if (e.state === 'lift') {
        e.vy = Math.max(-(36 + hard * 86), e.vy - 60 * dt); e.y += e.vy * dt; e.man.x = e.x; e.man.y = e.y + 24;
        if (e.y <= TOP + 14) {
          const m = e.man; e.man = null; e.kind = 'mutant'; e.state = 'seek'; e.vy = 0;
          burst(S, e.x, e.y, PINK, 1.2); note(S, e.x, e.y + 26, 'LOST ONE', RED, 10); g.audio.play('mutate', { x: sx(S, e.x) }); lose(g, S, m);
        }
        return;
      }
      if (!e.mark || e.mark.state !== 'walk' || (e.mark.by && e.mark.by !== e)) {
        if (e.mark && e.mark.by === e) e.mark.by = null;
        const free = S.men.filter((m) => m.state === 'walk' && !m.by); // nearest unclaimed colonist
        e.mark = free.length ? free.reduce((a, b) => (Math.abs(away(e.x, a.x)) < Math.abs(away(e.x, b.x)) ? a : b)) : null;
        if (e.mark) e.mark.by = e;
        e.state = 'seek';
      }
      if (!e.mark) { // nobody to take, so it takes an interest in you
        const d = away(e.x, S.ship.x); e.x += Math.sign(d) * calm * dt; e.y += (clamp(S.ship.y, 90, 440) - e.y) * 0.4 * dt + Math.sin(e.t * 2 + e.ph) * 24 * dt;
        return;
      }
      const d = away(e.x, e.mark.x), floor = ground(S, e.x);
      if (e.state === 'seek') {
        e.x += clamp(d, -calm * dt, calm * dt);
        e.y += (floor - 120 + Math.sin(e.t * 1.7 + e.ph) * 26 - e.y) * Math.min(1, dt * 0.7);
        if (Math.abs(d) < 5) e.state = 'drop';
      } else {
        e.x += clamp(d, -90 * dt, 90 * dt); e.y += (55 + hard * 60) * dt;
        if (e.y >= e.mark.y - 26) {
          e.man = e.mark; e.man.state = 'taken'; e.man.by = null; e.mark = null; e.state = 'lift'; e.vy = -10;
          note(S, e.x, e.y - 24, 'HELP!', WHITE, 10); g.audio.play('help', { x: sx(S, e.x) });
        }
      }
    },
    mutant(g, S, e, dt, hard) {
      const s = S.ship, d = away(e.x, s.x), v = 150 + hard * 110;
      e.x += Math.sign(d) * Math.min(v, Math.abs(d) * 4) * dt + (Math.random() - 0.5) * 190 * dt;
      e.y += clamp(s.y - e.y, -v * 0.7 * dt, v * 0.7 * dt) + Math.sin(e.t * 11 + e.ph) * 150 * dt;
    },
    bomber(g, S, e, dt) {
      e.x += e.dir * 78 * dt; e.y += Math.cos(e.t * 0.8 + e.ph) * 64 * dt;
      if ((e.mind -= dt) <= 0) { e.mind = 0.9 + Math.random() * 1.2; if (seen(S, e.x, 60) && S.shots.filter((q) => q.mine).length < 16) S.shots.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0, life: 6, mine: true }); }
    },
    pod(g, S, e, dt) { e.x += e.dir * 34 * dt; e.y += Math.sin(e.t * 0.9 + e.ph) * 46 * dt; },
    swarmer(g, S, e, dt, hard) { // too fast to turn: it swings past and comes back
      const s = S.ship, d = away(e.x, s.x);
      if ((e.mind -= dt) <= 0) { e.mind = 0.35 + Math.random() * 0.5; e.dir = Math.sign(d) || 1; }
      e.vx = clamp(e.vx + e.dir * 520 * dt, -250 - hard * 90, 250 + hard * 90); e.vy = clamp(e.vy + Math.sign(s.y - e.y) * 330 * dt, -150, 150);
      e.x += e.vx * dt; e.y += e.vy * dt;
    },
    baiter(g, S, e, dt) {
      const s = S.ship, d = away(e.x, s.x);
      if ((e.mind -= dt) <= 0) { e.mind = 0.5 + Math.random() * 0.6; e.dir = Math.random() < 0.8 ? Math.sign(d) : -Math.sign(d); e.up = Math.sign(s.y + (Math.random() - 0.5) * 120 - e.y); }
      e.vx += (e.dir * 400 + s.vx * 0.45 - e.vx) * dt * 2; e.vy += ((e.up || 0) * 130 - e.vy) * dt * 3; e.x += e.vx * dt; e.y += e.vy * dt;
    },
    warden(g, S, e, dt) { // the shield follows you, but it turns like a truck
      const d = away(e.x, S.ship.x);
      if (Math.sign(d) !== e.dir) { if ((e.mind += dt) > 1.3) { e.dir = Math.sign(d); e.mind = 0; } } else e.mind = 0;
      e.x += e.dir * 58 * dt; e.y += clamp(S.ship.y - e.y, -46 * dt, 46 * dt);
    },
    borer(g, S, e, dt) { // a moving mound, then a rumble, then teeth
      const gy = ground(S, e.x);
      if (e.state === 'seek') {
        e.y = gy + 34; e.born = 0;
        const free = S.men.filter((m) => m.state === 'walk'); if (!free.length) return;
        const m = free.reduce((a, b) => (Math.abs(away(e.x, a.x)) < Math.abs(away(e.x, b.x)) ? a : b)), d = away(e.x, m.x);
        e.x += clamp(d, -72 * dt, 72 * dt); if (Math.random() < dt * 14 && seen(S, e.x, 30)) spark(S, e.x, gy, '#9a6a3a', 1, 60, 0.5, 3);
        if (Math.abs(d) < 6) { e.state = 'shake'; e.mind = 1.5; g.audio.play('rumble', { x: sx(S, e.x) }); note(S, e.x, gy - 30, 'HELP!', WHITE, 10); }
      } else if (e.state === 'shake') {
        if (Math.random() < dt * 40) spark(S, e.x + (Math.random() - 0.5) * 30, gy, ['#9a6a3a', ORANGE], 1, 110, 0.5, 3);
        if ((e.mind -= dt) <= 0) { e.state = 'bite'; e.mind = 2.4; const m = S.men.find((q) => q.state === 'walk' && Math.abs(away(e.x, q.x)) < 24); if (m) { m.state = 'taken'; e.man = m; } g.audio.play('chomp', { x: sx(S, e.x) }); }
      } else {
        const up = Math.sin(clamp((2.4 - e.mind) / 2.4, 0, 1) * Math.PI); e.y = gy + 34 - up * 78; e.mind -= dt;
        if (e.man) { e.man.x = e.x; e.man.y = e.y - 14; }
        if (e.mind <= 0) { if (e.man) { const m = e.man; e.man = null; note(S, e.x, gy - 20, 'LOST ONE', RED, 10); lose(g, S, m); } e.state = 'seek'; e.x = wrap(e.x + 500); }
      }
    }
  };
  MOVE.bee = MOVE.swarmer;

  function updateFoes(g, S, dt) {
    const hard = clamp((g.level - 1) / 9, 0, 1), up = S.ship.on;
    for (const e of S.foes) {
      if (e.dead) continue;
      if (e.born > 0) { e.born -= dt; continue; }
      e.t += dt;
      MOVE[e.kind](g, S, e, dt, hard);
      e.x = wrap(e.x);
      if (e.kind !== 'borer') e.y = clamp(e.y, TOP + 12, 570);
      if (up && seen(S, e.x, 10) && (e.fire -= dt) <= 0) {
        const q = { lander: [2.6, 185, 0.5], mutant: [1.5, 215, 0.3], swarmer: [2.8, 215, 0.4], baiter: [0.95, 300, 0.16], warden: [2, 210, 0.2], borer: [9, 0, 0], bee: [9, 0, 0], bomber: [9, 0, 0], pod: [9, 0, 0] }[e.kind];
        e.fire = q[0] * (1.25 - hard * 0.5) * (0.7 + Math.random() * 0.6);
        if (q[1]) shotAt(g, S, e, q[1] + hard * 60, q[2]);
      }
      if (up && S.ship.safe <= 0 && !e.dead && Math.abs(away(e.x, S.ship.x)) < e.r + 13 && Math.abs(e.y - S.ship.y) < e.r + 5 && !(e.kind === 'borer' && e.state !== 'bite')) { kill(g, S, e); hurt(g, S); }
    }
    if (S.foes.some((e) => e.dead)) S.foes = S.foes.filter((e) => !e.dead);
  }

  // ---- colonists -----------------------------------------------------------------------------
  function updateMen(g, S, dt) {
    const s = S.ship, remix = g.rules === 'remix';
    for (const m of S.men) {
      if (m.state === 'walk') {
        if ((m.turn -= dt) <= 0) { m.turn = 2 + Math.random() * 6; m.dir = -m.dir; }
        m.x = wrap(m.x + m.dir * 13 * dt); m.y = ground(S, m.x) - 7;
        if (remix && s.on && S.line.length < 5 && Math.abs(away(m.x, s.x)) < 24 && Math.abs(m.y - s.y) < 28) hook(g, S, m, 100);
      } else if (m.state === 'fall') {
        m.vy = Math.min(190, m.vy + 120 * dt); m.y += m.vy * dt;
        const gy = ground(S, m.x) - 7;
        if (s.on && Math.abs(away(m.x, s.x)) < 30 && Math.abs(m.y - s.y) < 26 && S.line.length < 5) { g.medal('catch'); hook(g, S, m, 500); } else if (m.y >= gy) {
          m.y = gy;
          if (gy - m.top < 150) { m.state = 'walk'; g.addScore(250); note(S, m.x, gy - 24, 250, LIME); g.audio.play('pickup', { x: sx(S, m.x) }); } else { spark(S, m.x, gy, [RED, WHITE], 10, 130, 0.5, 3); note(S, m.x, gy - 24, 'LOST ONE', RED, 10); g.audio.play('splat', { x: sx(S, m.x) }); lose(g, S, m); }
        }
      }
    }
    // Riders swing on the line, each one trailing the one above.
    let px = s.x, py = s.y + 10;
    S.line.forEach((m, i) => {
      const k = Math.min(1, dt * (16 - i)); m.x = wrap(m.x + away(m.x, px - s.vx * 0.022) * k); m.y += (py + 17 - m.y) * k; px = m.x; py = m.y;
    });
    if (!S.line.length || !s.on) return;
    const down = remix ? S.planet && Math.abs(away(s.x, S.dome)) < 70 && s.y > ground(S, S.dome) - 150 : s.y > ground(S, s.x) - 34;
    if (!down) return;
    const n = S.line.length, pay = remix ? 250 * n * (n + 1) : 500 * n;
    S.line.forEach((m) => { m.state = remix ? 'dome' : 'walk'; m.by = null; }); S.line = [];
    g.addScore(pay); note(S, s.x, s.y - 30, remix && n > 1 ? n + ' HOME  ' + pay.toLocaleString('en-US') : pay, LIME, 12);
    g.audio.play('powerup'); S.rings.push({ x: s.x, y: s.y, c: LIME, t: 0, life: 0.6, r: 90 });
  }
  function hook(g, S, m, pts) {
    if (m.by) { m.by.mark = null; m.by = null; }
    m.state = 'line'; S.line.push(m); g.addScore(pts); note(S, m.x, m.y - 30, pts, LIME); g.audio.play('catch', { rate: 1 + S.line.length * 0.12 });
  }

  // ---- the ship --------------------------------------------------------------------------------
  function hurt(g, S) {
    const s = S.ship;
    if (!s.on || s.safe > 0) return;
    if (S.shield) { S.shield = false; s.safe = 1.3; g.audio.play('hit'); g.fx.shake(6, 0.25); S.rings.push({ x: s.x, y: s.y, c: CYAN, t: 0, life: 0.4, r: 80 }); return; }
    s.on = false; S.down = 1.9; S.weapon = '';
    S.line.forEach((m) => { m.state = 'fall'; m.vy = 0; m.top = m.y; }); S.line = [];
    burst(S, s.x, s.y, CYAN, 2); spark(S, s.x, s.y, [WHITE, CYAN, GOLD], 60, 420, 1.3, 3);
    g.audio.play('die'); g.audio.play('bigExplode', { vol: 0.7 }); g.fx.shake(13, 0.6); g.fx.hitstop(0.1); g.fx.flash('#ffffff', 0.12);
    g.setLives(g.lives - 1);
  }
  function fire(g, S) {
    const s = S.ship, w = S.weapon, max = w === 'wide' ? 9 : g.rules === 'remix' ? 5 : 4;
    if (S.beams.length >= max) return;
    const add = (y, slope) => { S.beams.push({ x: wrap(s.x + s.face * 24), y: y, dir: s.face, v: 1500 + Math.abs(s.vx), len: 0, gone: 0, slope: slope || 0, pulse: w === 'pulse', hit: [] }); };
    add(s.y + 2);
    if (w === 'wide') { add(s.y + 2, -150); add(s.y + 2, 150); }
    if (S.wing) S.beams.push({ x: wrap(S.wing.x + s.face * 14), y: S.wing.y, dir: s.face, v: 1500, len: 0, gone: 0, slope: 0, pulse: false, wing: true, hit: [] });
    if (w === 'missile' && S.rockets.length < 4) S.rockets.push({ x: s.x, y: s.y + 8, a: s.face > 0 ? 0.5 : Math.PI - 0.5, t: 0 });
    g.audio.play(w === 'pulse' ? 'pulse' : 'ray', { x: sx(S, s.x), rate: 0.97 + Math.random() * 0.06 });
  }
  function smartBomb(g, S) {
    if (S.bombs <= 0) { g.audio.play('click'); return; }
    S.bombs--; let n = 0;
    g.audio.play('bigExplode'); g.audio.play('sweep'); g.fx.flash('#ffffff', 0.35); g.fx.shake(12, 0.6);
    S.rings.push({ x: S.ship.x, y: S.ship.y, c: WHITE, t: 0, life: 0.6, r: 620 });
    for (const e of S.foes.slice()) if (seen(S, e.x, 0) && e.born <= 0 && !(e.kind === 'borer' && e.state !== 'bite')) { kill(g, S, e, true); n++; }
    S.foes = S.foes.filter((e) => !e.dead);
    S.shots = S.shots.filter((b) => !seen(S, b.x, 20));
    if (n >= 6) g.medal('bomb');
    if (S.boss && seen(S, S.boss.x, 80)) woundHive(g, S, S.boss.x, S.boss.y, 8, true);
  }

  function updateShip(g, S, dt) {
    const s = S.ship, i = g.input, remix = g.rules === 'remix';
    if (!s.on) {
      s.vx *= Math.exp(-3 * dt); S.down -= dt;
      if (S.down > 0) return;
      if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; }
      // Come back where you fell, unless that spot is spoken for.
      let best = s.x, room = -1;
      for (const o of [0, 700, -700, 1400, -1400]) { const x = wrap(s.x + o), d = S.foes.concat(S.boss ? [S.boss] : []).reduce((m, e) => Math.min(m, Math.abs(away(x, e.x))), 420) - Math.abs(o) * 0.05; if (d > room) { room = d; best = x; } }
      Object.assign(s, { on: true, x: best, y: 280, vx: 0, vy: 0, safe: 2.4 }); S.shots = []; g.audio.play('beam'); return;
    }
    s.safe = Math.max(0, s.safe - dt);
    const dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), vert = (i.isDown('down') ? 1 : 0) - (i.isDown('up') ? 1 : 0);
    s.burn = dir;
    if (dir) { s.face = dir; s.vx += dir * (s.vx * dir < 0 ? 1050 : 660) * dt; if ((s.hum -= dt) <= 0) { s.hum = 0.13; g.audio.play('thrust'); } }
    s.vx *= Math.exp(-1.35 * dt);
    s.vy += (vert * 275 - s.vy) * Math.min(1, dt * 15);
    s.x = wrap(s.x + s.vx * dt); s.y = clamp(s.y + s.vy * dt, TOP + 14, 582);
    s.tilt += (vert * 0.12 - s.tilt) * Math.min(1, dt * 10);
    if (dir && Math.random() < dt * 50) S.bits.push({ x: s.x - s.face * 26, y: s.y + (Math.random() - 0.5) * 6, vx: s.vx - s.face * (180 + Math.random() * 120), vy: (Math.random() - 0.5) * 50, t: 0.28, max: 0.3, c: pick([ORANGE, GOLD, CYAN], Math.random), z: 3 });
    S.trigger -= dt;
    if (i.pressed('a') || (remix && i.isDown('a') && S.trigger <= 0)) { fire(g, S); S.trigger = 0.16; }
    if (i.pressed('b')) smartBomb(g, S);
    if (S.weapon && (S.weaponT -= dt) <= 0) { S.weapon = ''; g.audio.play('pause'); }
    const w = S.wing;
    if (w) { w.t += dt; w.x = wrap(w.x + away(w.x, s.x - s.face * 46) * Math.min(1, dt * 7)); w.y += (clamp(s.y - 34 + Math.sin(w.t * 3) * 7, TOP + 12, 570) - w.y) * Math.min(1, dt * 6); }
  }

  function updateBeams(g, S, dt) {
    S.beams = S.beams.filter((b) => {
      const go = b.v * dt, y = b.y + b.slope * dt, far = (d) => d * b.dir;
      let best = null, near = 1e9;
      for (const e of S.foes) {
        if (e.dead || e.born > 0 || b.hit.indexOf(e) >= 0) continue;
        const d = far(away(b.x, e.x));
        if (d > -e.r - 6 && d < go + e.r && Math.abs(e.y - y) < e.r + (b.pulse ? 12 : 3) && d < near) { near = d; best = e; }
      }
      b.x = wrap(b.x + go * b.dir); b.y = y; b.gone += go; b.len = Math.min(330, b.len + go * 0.75);
      if (best) {
        if (best.kind === 'warden' && best.dir !== b.dir && !b.pulse) { g.audio.play('clang', { x: sx(S, best.x) }); spark(S, best.x + best.dir * 20, b.y, WHITE, 5, 160, 0.25, 2); return false; }
        if (best.kind !== 'borer' || best.state === 'bite') { kill(g, S, best); if (!b.pulse) return false; b.hit.push(best); }
      }
      if (S.boss && hiveAt(g, S, b, go)) return false;
      return b.gone < 820 && b.y > TOP && b.y < H;
    });
    S.foes = S.foes.filter((e) => !e.dead);
    S.rockets = S.rockets.filter((r) => {
      r.t += dt; let to = null, d0 = 560;
      for (const e of S.foes) { if (e.born > 0 || (e.kind === 'borer' && e.state !== 'bite')) continue; const d = Math.hypot(away(r.x, e.x), e.y - r.y); if (d < d0) { d0 = d; to = e; } }
      if (!to && S.boss && seen(S, S.boss.x, 60)) to = S.boss;
      if (to) { let a = Math.atan2(to.y - r.y, away(r.x, to.x)) - r.a; a = Math.atan2(Math.sin(a), Math.cos(a)); r.a += clamp(a, -7 * dt, 7 * dt); }
      r.x = wrap(r.x + Math.cos(r.a) * 430 * dt); r.y += Math.sin(r.a) * 430 * dt;
      if (Math.random() < dt * 60) S.bits.push({ x: r.x, y: r.y, vx: 0, vy: 0, t: 0.3, max: 0.3, c: ORANGE, z: 3 });
      for (const e of S.foes) if (!e.dead && e.born <= 0 && Math.hypot(away(r.x, e.x), e.y - r.y) < e.r + 8 && !(e.kind === 'borer' && e.state !== 'bite')) { kill(g, S, e); return false; }
      if (S.boss && Math.hypot(away(r.x, S.boss.x), S.boss.y - r.y) < 80) { woundHive(g, S, r.x, r.y, 1, false); spark(S, r.x, r.y, ORANGE, 8, 160, 0.3, 3); return false; }
      return r.t < 2.4;
    });
    const s = S.ship;
    S.shots = S.shots.filter((b) => {
      b.t += dt; b.life -= dt; b.x = wrap(b.x + b.vx * dt); b.y += b.vy * dt;
      if (b.life <= 0 || b.y < TOP || b.y > H) return false;
      if (S.wing && Math.hypot(away(b.x, S.wing.x), b.y - S.wing.y) < 13) { burst(S, S.wing.x, S.wing.y, LIME, 1); g.audio.play('explode'); S.wing = null; return false; }
      if (s.on && s.safe <= 0 && Math.abs(away(b.x, s.x)) < 17 && Math.abs(b.y - s.y) < (b.mine ? 11 : 9)) { hurt(g, S); return false; }
      return true;
    });
    S.caps = S.caps.filter((c) => {
      c.t -= dt; c.y = Math.min(ground(S, c.x) - 20, c.y + 38 * dt);
      if (s.on && Math.abs(away(c.x, s.x)) < 34 && Math.abs(c.y - s.y) < 26) {
        const q = CAP[c.kind];
        if (c.kind === 'shield') S.shield = true; else if (c.kind === 'wing') S.wing = { x: s.x, y: s.y - 30, t: 0 }; else { S.weapon = c.kind; S.weaponT = 18; }
        g.addScore(250); g.audio.play('powerup'); note(S, s.x, s.y - 28, q[2], q[1], 11); S.rings.push({ x: s.x, y: s.y, c: q[1], t: 0, life: 0.4, r: 60 });
        return false;
      }
      return c.t > 0;
    });
  }
  const CAP = { wide: ['W', ORANGE, 'WIDE BEAM'], missile: ['M', RED, 'MISSILES'], pulse: ['P', PINK, 'PULSE'], shield: ['O', CYAN, 'SHIELD'], wing: ['2', LIME, 'WINGMAN'] };

  /** Lightning: a flicker for a second, then the real thing. It hits everybody. */
  function weather(g, S, dt) {
    if (g.rules !== 'remix' || (g.level - 1) % 5 !== 2) return;
    if ((S.storm -= dt) <= 0) {
      S.storm = Math.max(1.3, 3 - g.level * 0.08) * (0.7 + Math.random() * 0.6);
      S.strikes.push({ x: wrap(S.cam + (Math.random() < 0.45 ? away(S.cam, S.ship.x) + S.ship.vx * 0.8 : (Math.random() - 0.5) * 740)), t: -1, zig: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => (Math.random() - 0.5) * 34) });
    }
    S.strikes = S.strikes.filter((b) => {
      const was = b.t; b.t += dt;
      if (was < 0 && b.t >= 0) {
        g.audio.play('thunder', { x: sx(S, b.x) }); g.fx.shake(5, 0.25); spark(S, b.x, ground(S, b.x), ['#9fc8ff', WHITE], 16, 230, 0.5, 3);
        S.foes.forEach((e) => { if (Math.abs(away(e.x, b.x)) < 24 && e.born <= 0 && e.kind !== 'borer') kill(g, S, e); }); S.foes = S.foes.filter((e) => !e.dead);
        if (S.ship.on && Math.abs(away(S.ship.x, b.x)) < 26) hurt(g, S);
      }
      return b.t < 0.32;
    });
  }

  // ---- the hive --------------------------------------------------------------------------------------
  const CELLS = [[-62, -68], [-74, 0], [-62, 68], [62, -68], [74, 0], [62, 68]];
  function makeHive(n, x) {
    return { n: n, x: x, y: 300, phase: 1, cells: CELLS.map((c) => ({ ox: c[0], oy: c[1], hp: 4 + n, open: 0, hot: 0 })), pair: 0, t: 2, hp: 30 + 8 * n, max: 30 + 8 * n, hot: 0, arm: 0, armT: 0, dying: 0, act: '', k: 0, turn: 0, face: -1, vx: 0, vy: 0, lineY: 0, clang: 0 };
  }
  /** Does this beam end here? Works out what it struck. */
  function hiveAt(g, S, b, go) {
    const h = S.boss;
    if (h.dying > 0) return false;
    const d = away(b.x, h.x) * b.dir; // the head has already moved: d < reach means it is at or past the surface
    if (h.phase === 3) { if (d < 62 && d > -62 - go && Math.abs(b.y - h.y) < 34) { woundHive(g, S, b.x, b.y, b.pulse ? 2 : 1); return true; } return false; }
    const reach = 96 - Math.abs(b.y - h.y) * 0.34;
    if (Math.abs(b.y - h.y) > 112 || d > reach || d < -reach - go) return false;
    woundHive(g, S, h.x - b.dir * reach, b.y, b.pulse ? 2 : 1); return true;
  }
  function woundHive(g, S, x, y, dmg, all) {
    const h = S.boss; if (h.dying > 0) return;
    if (h.phase === 1) {
      const side = away(h.x, x) < 0 ? -1 : 1;
      let hit = false;
      for (const c of h.cells) {
        if (c.hp <= 0 || c.open < 0.5 || (!all && Math.abs(h.y + c.oy - y) > 34)) continue;
        // A dead cell is a tunnel: shots go through it to the one behind.
        if (!all && Math.sign(c.ox) !== side && h.cells.some((q) => q.oy === c.oy && q !== c && q.hp > 0)) continue;
        hit = true; c.hp -= dmg; c.hot = 0.08; g.addScore(25); g.audio.play('hit', { x: sx(S, x), rate: 1.2 }); spark(S, x, y, GOLD, 5, 190, 0.3, 3);
        if (c.hp <= 0) { burst(S, h.x + c.ox, h.y + c.oy, ORANGE, 1.7); g.fx.shake(8, 0.3); g.fx.hitstop(0.05); g.audio.play('bigExplode', { x: sx(S, x) }); g.addScore(1000); note(S, h.x + c.ox, h.y + c.oy - 30, '1,000', GOLD, 11); }
      }
      if (!hit && h.clang <= 0) { h.clang = 0.09; g.audio.play('clang', { x: sx(S, x) }); spark(S, x, y, WHITE, 3, 120, 0.2, 2); }
      if (h.cells.every((c) => c.hp <= 0)) { h.phase = 2; h.t = 1.5; h.arm = 0; h.armT = -1.6; g.audio.play('buzz'); note(S, h.x, h.y - 130, 'THE COMB IS OPEN', RED, 12); }
      return;
    }
    h.hp -= dmg; h.hot = 0.045; g.addScore(25); g.audio.play('hit', { x: sx(S, x), rate: 1.35 }); spark(S, x, y, [PINK, GOLD], 6, 200, 0.3, 3);
    if (h.hp > 0) return;
    if (h.phase === 2) {
      h.phase = 3; h.hp = h.max = 44 + 10 * h.n; h.t = 1.6; h.act = ''; S.shots = []; h.safe = 1;
      burst(S, h.x, h.y, GOLD, 4); spark(S, h.x, h.y, [GOLD, ORANGE, '#7a4a00'], 70, 420, 1.4, 5); g.fx.shake(16, 0.8); g.fx.flash('#ffffff', 0.3); g.fx.hitstop(0.12);
      g.audio.play('bigExplode', { rate: 0.7 }); g.audio.play('buzz', { rate: 0.7 }); S.banner = { t: 1.8, a: 'SHE IS NOT HAPPY', b: '' };
    } else { h.dying = 2; h.act = ''; S.shots = []; S.foes.slice().forEach((e) => kill(g, S, e, true)); S.foes = []; g.music.stop(); g.fx.hitstop(0.15); }
  }
  function brood(S, h, n) { for (let i = 0; i < n && S.foes.length < 8; i++) { const e = foe(S, 'bee', h.x + (i - n / 2) * 24, h.y + (Math.random() - 0.5) * 40); e.born = 0; e.vx = (Math.random() - 0.5) * 300; e.vy = -80; S.foes.push(e); } }

  function updateHive(g, S, dt) {
    const h = S.boss, s = S.ship, d = away(h.x, s.x);
    h.hot = Math.max(0, h.hot - dt); h.clang = Math.max(0, h.clang - dt); h.cells.forEach((c) => { c.hot = Math.max(0, c.hot - dt); });
    if (h.dying > 0) {
      const was = Math.floor(h.dying * 8); h.dying -= dt; h.y += 26 * dt;
      if (Math.floor(h.dying * 8) !== was) { burst(S, h.x + (Math.random() - 0.5) * 110, h.y + (Math.random() - 0.5) * 60, pick([GOLD, ORANGE, PINK], Math.random), 1.2); g.audio.play('explode', { x: sx(S, h.x), rate: 0.7 + Math.random() * 0.5 }); }
      if (h.dying <= 0) {
        burst(S, h.x, h.y, GOLD, 4); g.fx.flash('#ffffff', 0.4); g.fx.shake(18, 0.9); g.audio.play('bigExplode', { rate: 0.7 });
        g.addScore(10000 * h.n); note(S, h.x, h.y - 20, (10000 * h.n).toLocaleString('en-US'), GOLD, 18); g.medal('boss');
        S.caps.push({ x: h.x, y: h.y, kind: 'shield', t: 14 }); S.bombs++; S.boss = null;
      }
      return;
    }
    const near = Math.abs(d) < 520;
    if (h.phase < 3) {
      h.x = wrap(h.x + Math.sign(d) * (near ? 16 : 60) * dt); h.y = 300 + Math.sin(S.clock * 0.6) * 34;
      if (s.on && s.safe <= 0 && Math.abs(d) < 104 && Math.abs(s.y - h.y) < 116 - Math.abs(d) * 0.35) hurt(g, S);
    }
    h.t -= dt;
    if (h.phase === 1) { // a pair of cells opens, one each side, wherever something is left
      const left = [0, 1, 2].filter((i) => h.cells[i].hp > 0 || h.cells[i + 3].hp > 0), row = left.length ? left[h.pair % left.length] : 0, open = h.t < 0;
      h.row = row;
      h.cells.forEach((c, i) => { c.open += ((open && i % 3 === row && c.hp > 0 ? 1 : 0) - c.open) * Math.min(1, dt * 7); });
      if (open) {
        if (h.k <= 0 && near) { h.k = 0.95; h.cells.forEach((c, i) => { if (i % 3 !== row || c.hp <= 0) return; if (S.foes.length < 4 + h.n) { const e = foe(S, 'bee', h.x + c.ox * 1.5, h.y + c.oy); e.born = 0; e.vx = Math.sign(c.ox) * 200; S.foes.push(e); } else if (Math.sign(c.ox) === Math.sign(d)) shotAt(g, S, { x: h.x + c.ox * 1.4, y: h.y + c.oy }, 200, 0.2); }); }
        h.k -= dt;
        if (h.t < -3.4) { h.t = 1.1; h.pair++; h.k = 0.35; g.audio.play('buzz', { x: sx(S, h.x), vol: 0.5 }); }
      }
    } else if (h.phase === 2) { // four arms of light, drawn thin before they burn
      h.armT += dt; if (h.armT > 3.6) { h.armT = -1.5; h.turn++; }
      h.arm += dt * (h.armT < 0 ? 0.15 : 0.5) * (h.turn % 2 ? -1 : 1);
      if (h.armT > 0 && s.on) {
        const r = Math.hypot(d, s.y - h.y);
        if (r < 400) for (let i = 0; i < 4; i++) { const a = h.arm + i * TAU / 4 + TAU / 8, off = Math.abs(Math.sin(a) * d - Math.cos(a) * (s.y - h.y)), along = Math.cos(a) * d + Math.sin(a) * (s.y - h.y); if (along > 0 && off < 15) hurt(g, S); }
      }
      if (h.t <= 0) { h.t = 3; brood(S, h, 2); }
    } else {
      if (s.on && s.safe <= 0 && Math.abs(d) < 62 && Math.abs(s.y - h.y) < 32) hurt(g, S);
      if (!h.act) {
        h.face = Math.sign(d) || 1;
        const want = -h.face * 290 + d; h.vx += (clamp(want * 1.4, -330, 330) - h.vx) * Math.min(1, dt * 3); h.vy += (clamp((s.y - h.y) * 1.2, -120, 120) + Math.sin(S.clock * 5) * 40 - h.vy) * Math.min(1, dt * 4);
        if (h.t <= 0 && Math.abs(d) < 480) { h.act = ['sting', 'charge', 'brood', 'charge'][h.turn++ % 4]; h.k = 0; h.n2 = 0; if (h.act === 'charge') { h.lineY = clamp(s.y, 90, 540); g.audio.play('alarm'); } }
      } else {
        h.k += dt;
        if (h.act === 'sting') { h.vx *= Math.exp(-4 * dt); h.vy *= Math.exp(-3 * dt); if (h.k > 0.5 + h.n2 * 0.4 && h.n2 < 3) { h.n2++; for (let i = -1; i <= 1; i++) { const a = Math.atan2(s.y - h.y, d) + i * 0.26; S.shots.push({ x: wrap(h.x + h.face * 50), y: h.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, t: 0, life: 3, mine: false }); } g.audio.play('zip', { x: sx(S, h.x), rate: 0.7 }); } if (h.k > 1.9) { h.act = ''; h.t = 0.9; } }
        else if (h.act === 'brood') { h.vx *= Math.exp(-4 * dt); if (h.k > 0.7 && !h.n2) { h.n2 = 1; brood(S, h, 3); g.audio.play('buzz', { x: sx(S, h.x) }); } if (h.k > 1.4) { h.act = ''; h.t = 0.8; } }
        else if (h.k < 0.95) { h.vx = -h.face * 40; h.vy = (h.lineY - h.y) * 6; } else { if (!h.n2) { h.n2 = 1; g.audio.play('buzz', { x: sx(S, h.x), rate: 1.6 }); } h.vx = h.face * 780; h.vy = 0; if (Math.random() < dt * 50) S.bits.push({ x: h.x - h.face * 50, y: h.y + (Math.random() - 0.5) * 40, vx: 0, vy: 0, t: 0.4, max: 0.4, c: GOLD, z: 5 }); if (h.k > 1.95) { h.act = ''; h.t = 0.9; h.vx *= 0.3; } }
      }
      h.x = wrap(h.x + h.vx * dt); h.y = clamp(h.y + h.vy * dt, 100, 545);
    }
  }

  // ---- autopilot ------------------------------------------------------------------------------------------
  function autopilot(g, out) {
    const S = g.state, s = S.ship;
    if (!s.on) return;
    const D = (o) => away(s.x, o.x);
    let go = null, y = 280, face = s.face, shoot = false; // go: signed distance still to fly
    const faller = S.men.filter((m) => m.state === 'fall').sort((a, b) => Math.abs(D(a)) - Math.abs(D(b)))[0];
    const targets = S.foes.filter((e) => e.born <= 0.2 && !(e.kind === 'borer' && e.state === 'seek'));
    const worth = (e) => Math.abs(D(e)) + (e.state === 'lift' ? -900 : 0) + (e.state === 'drop' ? -300 : 0) + (e.kind === 'pod' ? 500 : 0) + (e.kind === 'mutant' || e.kind === 'baiter' ? -250 : 0);
    let e = targets.length ? targets.reduce((a, b) => (worth(a) <= worth(b) ? a : b)) : null;
    const h = S.boss;
    let hx = null;
    if (h && h.dying <= 0 && !(e && Math.abs(D(e)) < 260)) {
      const c = h.phase === 1 ? h.cells.filter((q, i) => q.hp > 0 && i % 3 === h.row)[0] : null;
      hx = { x: h.x, y: h.y + (c ? c.oy : 0), kind: 'hive' };
      e = hx;
    }
    if (faller && Math.abs(D(faller)) < 700) { go = D(faller); y = faller.y + 12; } else if (S.line.length && (S.line.length > 1 || !e || Math.abs(D(e)) > 300)) {
      if (g.rules === 'remix') { go = D({ x: S.dome }); y = Math.abs(go) < 200 ? ground(S, S.dome) - 110 : 230; } else { go = 0; y = 590; }
    } else if (e) {
      const d = D(e), keep = e.kind === 'hive' ? (h.phase === 2 ? 430 : 280) : 170;
      go = d - Math.sign(d) * keep; y = e.y; if (Math.abs(d) < keep) go = 0;
      if (e.kind === 'warden' && Math.sign(d) !== e.dir && Math.abs(d) < 400) { go = d + Math.sign(d) * 330; y = e.y > 300 ? e.y - 110 : e.y + 110; }
      if (h && h.phase === 3 && h.act === 'charge') y = h.lineY > 320 ? h.lineY - 130 : h.lineY + 130;
      face = Math.sign(d) || 1;
    } else if (S.queue.length || !targets.length) { go = 300; y = 260; }
    // Keep clear of whatever is about to be where we are.
    let dodge = 0;
    const scare = (x, py, vx, vy, r) => {
      const d = away(s.x, x);
      for (const t of [0.1, 0.25, 0.42]) { const qx = d + (vx - s.vx) * t, qy = py + vy * t - s.y; if (Math.abs(qx) < r + 18 && Math.abs(qy) < r + 14) dodge += (qy > 0 ? -1 : 1) * (0.6 - t); }
    };
    S.shots.forEach((b) => scare(b.x, b.y, b.vx, b.vy, 12));
    S.foes.forEach((q) => scare(q.x, q.y, q.vx, q.vy, q.r + 8));
    for (const b of S.strikes) if (b.t < 0.2 && Math.abs(away(s.x, b.x)) < 60) go = away(s.x, b.x) > 0 ? -300 : 300;
    const stop = s.vx * 0.5, want = go === null ? 0 : go - stop;
    if (want > 40) out.right = true; else if (want < -40) out.left = true; else if (face !== s.face) out[face > 0 ? 'right' : 'left'] = true;
    if (dodge && !(faller && Math.abs(go) < 60)) { if (dodge > 0 && s.y < 560) out.down = true; else out.up = true; } else if (Math.abs(y - s.y) > 7) out[y > s.y ? 'down' : 'up'] = true;
    shoot = targets.some((q) => D(q) * s.face > 0 && Math.abs(D(q)) < 620 && Math.abs(q.y - s.y) < q.r + 5) || (h && D(h) * s.face > 0 && Math.abs(D(h)) < 640);
    out.a = shoot && blink(g.time * 14);
    const close = S.foes.filter((q) => q.born <= 0 && seen(S, q.x, 0)).length;
    out.b = S.bombs > 0 && s.safe <= 0 && (close >= 7 || (close >= 4 && Math.abs(dodge) > 0.9)) && blink(g.time * 3);
  }

  // ---- drawing -------------------------------------------------------------------------------------------------
  function backdrop(g, ctx, S) {
    const n = theme(g), P = PLANETS[n];
    ctx.drawImage(g.draw.layer('dsky' + n, 400, 300, (c) => {
      c.fillStyle = '#04040c'; c.fillRect(0, 0, 400, 300); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const x = Math.random() * 400, y = Math.random() * 210, r = 80 + Math.random() * 120, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, P.sky[i % 2]); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.32; c.fillStyle = q; c.fillRect(0, 0, 400, 300); }
      const low = c.createLinearGradient(0, 190, 0, 300); low.addColorStop(0, 'rgba(0,0,0,0)'); low.addColorStop(1, P.line); c.globalAlpha = 0.14; c.fillStyle = low; c.fillRect(0, 190, 400, 110);
    }), 0, 0, W, H);
    for (const s of S.stars) { let x = (s.x - S.cam * s.z * 0.5) % 840; if (x < 0) x += 840; ctx.globalAlpha = s.z * (0.6 + 0.4 * Math.sin(S.clock * 2 + s.x)); ctx.fillStyle = s.c; const w = 1.4 + Math.abs(S.ship.vx) * s.z * 0.012; ctx.fillRect(x - 20, s.y, w, 1.5); }
    ctx.globalAlpha = 1;
    if (!S.planet) return;
    // A far range at a quarter speed: 1000 wide because WORLD / 4 = 1000, so it meets itself.
    const far = g.draw.layer('dfar' + n, 1000, 200, (c) => {
      for (const l of [[0, 0.65], [46, 1]]) { c.fillStyle = P.far; c.globalAlpha = l[1]; c.beginPath(); c.moveTo(0, 200); for (let x = 0; x <= 1000; x += 10) { const t = x / 1000 * TAU; c.lineTo(x, 66 + l[0] + Math.sin(t * 5 + l[0]) * 24 + Math.sin(t * 13 + l[0] * 2) * 13 + Math.sin(t * 31) * 6); } c.lineTo(1000, 200); c.fill(); }
    });
    const off = -((S.cam / 4) % 1000); ctx.drawImage(far, off, 372); if (off < -200) ctx.drawImage(far, off + 1000, 372);
  }
  function drawLand(g, ctx, S) {
    if (!S.planet) return;
    const P = PLANETS[theme(g)], left = S.cam - 400, i0 = Math.floor(left / STEP), pts = [];
    for (let i = 0; i <= 21; i++) pts.push([(i0 + i) * STEP - left, S.land[(((i0 + i) % S.land.length) + S.land.length) % S.land.length]]);
    const path = (down) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + down) : ctx.moveTo(p[0], p[1] + down))); };
    path(0); ctx.lineTo(860, H + 20); ctx.lineTo(-60, H + 20); ctx.closePath(); ctx.fillStyle = P.body; ctx.fill();
    ctx.lineJoin = 'round'; ctx.strokeStyle = P.line;
    [[12, 0.3, 1.5], [30, 0.18, 1.5], [54, 0.1, 1.5]].forEach((l) => { path(l[0]); ctx.globalAlpha = l[1]; ctx.lineWidth = l[2]; ctx.stroke(); });
    path(0); ctx.globalAlpha = 0.2; ctx.lineWidth = 8; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 2.4; ctx.stroke();
  }
  function drawDome(g, ctx, S) {
    if (g.rules !== 'remix' || !S.planet || !seen(S, S.dome, 90)) return;
    const x = sx(S, S.dome), y = ground(S, S.dome) + 4, n = S.men.filter((m) => m.state === 'dome').length;
    g.draw.halo(ctx, x, y - 20, 90, LIME, 0.3 + 0.1 * Math.sin(S.clock * 3));
    if (S.line.length) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = LIME; ctx.globalAlpha = 0.1 + 0.06 * Math.sin(S.clock * 8); ctx.beginPath(); ctx.moveTo(x - 34, y - 30); ctx.lineTo(x - 74, y - 160); ctx.lineTo(x + 74, y - 160); ctx.lineTo(x + 34, y - 30); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = '#0b2a22'; ctx.strokeStyle = LIME; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 44, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.4; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, 20, 44, 0, Math.PI, TAU); ctx.moveTo(x - 38, y - 22); ctx.lineTo(x + 38, y - 22); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#5b6b86'; ctx.fillRect(x - 50, y - 3, 100, 8);
    for (let i = 0; i < n; i++) g.sprites.draw(ctx, 'man', x - 27 + (i % 5) * 13.5, y - 11 - Math.floor(i / 5) * 14, { scale: 0.7, frame: blink(S.clock * 2 + i) ? 0 : 1 });
  }

  function drawFoe(g, ctx, S, e) {
    const x = sx(S, e.x), sp = g.sprites, q = FOE[e.kind];
    if (x < -50 || x > 850) return;
    if (e.born > 0) { // beaming in: the pieces fly together
      const k = e.born / 0.75; ctx.fillStyle = q[2];
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + i, r = k * (50 + (i % 4) * 22); ctx.globalAlpha = 1 - k * 0.7; ctx.fillRect(x + Math.cos(a) * r - 2, e.y + Math.sin(a) * r - 2, 4, 4); }
      ctx.globalAlpha = 1; return;
    }
    const f = Math.floor(e.t * 8);
    if (e.kind === 'borer') {
      if (e.state !== 'bite') { const gy = ground(S, e.x), j = e.state === 'shake' ? (Math.random() - 0.5) * 5 : 0; ctx.fillStyle = '#5a3414'; ctx.beginPath(); ctx.moveTo(x - 26, gy + 5); ctx.lineTo(x - 8 + j, gy - 11 + j); ctx.lineTo(x + 7 + j, gy - 12 - j); ctx.lineTo(x + 26, gy + 5); ctx.fill(); if (e.state === 'shake') g.draw.halo(ctx, x, gy - 6, 40, ORANGE, blink(e.t * 12) ? 0.8 : 0.3); return; }
      for (let i = 4; i > 0; i--) { ctx.fillStyle = i % 2 ? '#8a4b12' : '#b86a1e'; ctx.fillRect(x - 11 + i * 0.6, e.y + 12 + i * 11, 22 - i * 1.2, 12); }
      sp.draw(ctx, 'jaw', x, e.y, { frame: f, scale: 1.5 }); return;
    }
    g.draw.halo(ctx, x, e.y, e.r * 2, q[2], 0.32);
    if (e.drop) g.draw.halo(ctx, x, e.y, 34 + Math.sin(S.clock * 9) * 7, CAP[e.drop][1], 0.9);
    if (e.kind === 'mutant') sp.draw(ctx, 'mutant', x + (Math.random() - 0.5) * 3, e.y + (Math.random() - 0.5) * 3, { frame: Math.floor(e.t * 16) }); else sp.draw(ctx, e.kind, x, e.y, { frame: f, rot: e.kind === 'pod' ? Math.sin(e.t * 2) * 0.4 : e.kind === 'baiter' ? e.vx * 0.0004 : 0 });
    if (e.state === 'lift' && e.kind === 'lander') { ctx.strokeStyle = LIME; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(x - 8, e.y + 10); ctx.lineTo(x - 3, e.y + 18); ctx.moveTo(x + 8, e.y + 10); ctx.lineTo(x + 3, e.y + 18); ctx.stroke(); ctx.globalAlpha = 1; }
    if (e.kind === 'warden') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#7fd8ff'; const a = e.dir > 0 ? 0 : Math.PI; [[8, 0.25], [2.5, 1]].forEach((l) => { ctx.lineWidth = l[0]; ctx.globalAlpha = l[1] * (e.mind > 0 ? 0.55 : 1); ctx.beginPath(); ctx.arc(x, e.y, 25, a - 1.05, a + 1.05); ctx.stroke(); }); ctx.restore(); }
  }

  function hexPath(ctx, x, y, r, ky) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + TAU / 12; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * (ky || 1)); } ctx.closePath(); }
  function drawHive(g, ctx, S) {
    const h = S.boss, x = sx(S, h.x);
    if (x < -460 || x > 1260) return;
    const jit = h.dying > 0 ? (Math.random() - 0.5) * 8 : 0;
    if (h.phase === 3) {
      if (h.act === 'charge' && h.k < 0.95) { ctx.globalAlpha = blink(h.k * 14) ? 0.75 : 0.3; ctx.fillStyle = RED; ctx.fillRect(0, h.lineY - 1.5, W, 3); ctx.globalAlpha = 0.12; ctx.fillRect(0, h.lineY - 34, W, 68); ctx.globalAlpha = 1; }
      g.draw.halo(ctx, x, h.y, 120, GOLD, 0.45);
      ctx.save(); ctx.translate(x + jit, h.y + jit); ctx.scale(h.face, 1); g.sprites.draw(ctx, 'queen', 0, 0, { frame: Math.floor(S.clock * 18), hot: h.hot > 0, rot: h.act === 'charge' ? 0.05 : -0.08 }); ctx.restore();
    } else {
      if (h.phase === 2) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, h.y);
        for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(h.arm + i * TAU / 4 + TAU / 8); if (h.armT < 0) { ctx.globalAlpha = blink(h.armT * 12) ? 0.7 : 0.25; ctx.fillStyle = GOLD; ctx.fillRect(40, -1.5, 360, 3); } else { [[17, 0.22, ORANGE], [10, 0.5, GOLD], [4, 1, '#fff']].forEach((l) => { ctx.globalAlpha = l[1]; ctx.fillStyle = l[2]; const w = l[0] + Math.sin(S.clock * 40) * 1.5; ctx.fillRect(40, -w, 360, w * 2); }); } ctx.restore(); }
        ctx.restore();
      }
      g.draw.halo(ctx, x, h.y, 190, ORANGE, 0.45);
      const hull = g.draw.layer('hive', 240, 260, (c) => {
        c.translate(120, 130); c.fillStyle = '#7a4a08'; c.strokeStyle = GOLD; c.lineWidth = 4; c.lineJoin = 'round';
        const shell = () => { c.beginPath(); [[-58, -112], [58, -112], [98, -40], [98, 40], [58, 112], [-58, 112], [-98, 40], [-98, -40]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); };
        shell(); c.fill(); c.save(); c.clip();
        for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) { const hx = col * 24 + (row % 2 ? 12 : 0), hy = row * 21; hexPath(c, hx, hy, 13); c.fillStyle = ['#8a5208', '#734206', '#a0660f', '#5c3405'][Math.abs(row * 3 + col * 5) % 4]; c.fill(); c.strokeStyle = '#4a2a04'; c.lineWidth = 2; c.stroke(); }
        c.globalAlpha = 0.35; c.fillStyle = '#000'; c.fillRect(-100, 30, 200, 90); c.globalAlpha = 0.25; c.fillStyle = '#fff'; c.fillRect(-100, -112, 200, 18); c.restore(); shell(); c.strokeStyle = '#ffb81c'; c.stroke();
      });
      ctx.drawImage(hull, x - 120 + jit, h.y - 130 + jit);
      if (h.phase === 2 || h.hot > 0) { const r = 34 + Math.sin(S.clock * 7) * 3; g.draw.halo(ctx, x, h.y, 80, PINK, 0.9); hexPath(ctx, x, h.y, r); ctx.fillStyle = h.hot > 0 ? '#fff' : PINK; ctx.fill(); hexPath(ctx, x, h.y, r * 0.55); ctx.fillStyle = '#fff'; ctx.fill(); }
      h.cells.forEach((c, i) => {
        const cx = x + c.ox + jit, cy = h.y + c.oy + jit;
        hexPath(ctx, cx, cy, 32); ctx.fillStyle = '#160a02'; ctx.fill();
        if (c.hp <= 0) { ctx.strokeStyle = '#5a3206'; ctx.lineWidth = 3; ctx.stroke(); if (Math.random() < 0.3) g.draw.halo(ctx, cx, cy, 24, ORANGE, 0.6); return; }
        if (c.open > 0.05) { g.draw.halo(ctx, cx, cy, 46 * c.open, RED, 0.9); hexPath(ctx, cx, cy, 25 * c.open); ctx.fillStyle = c.hot > 0 ? '#fff' : RED; ctx.fill(); hexPath(ctx, cx, cy, 12 * c.open); ctx.fillStyle = GOLD; ctx.fill(); }
        if (c.open < 0.95) { ctx.globalAlpha = 1 - c.open; hexPath(ctx, cx, cy, 28); ctx.fillStyle = '#7a4808'; ctx.fill(); ctx.globalAlpha = 1; }
        hexPath(ctx, cx, cy, 32); ctx.strokeStyle = h.t > 0 && h.t < 0.9 && i % 3 === h.row && blink(h.t * 14) ? '#fff' : GOLD; ctx.lineWidth = 3; ctx.stroke();
      });
    }
    const left = h.phase === 1 ? h.cells.reduce((a, c) => a + Math.max(0, c.hp), 0) / (6 * (4 + h.n)) : clamp(h.hp / h.max, 0, 1);
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 66, 300, 6); ctx.fillStyle = [GOLD, ORANGE, RED][h.phase - 1]; ctx.fillRect(250, 66, 300 * left, 6);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i >= h.phase - 1 ? GOLD : 'rgba(234,246,255,.2)'; ctx.fillRect(560 + i * 11, 66, 7, 6); }
  }

  function radar(g, ctx, S) {
    const x0 = 180, w = 440, y0 = 6, h = 42, k = w / WORLD, X = (x) => 400 + away(S.cam, x) * k, Y = (y) => y0 + 3 + (y - TOP) / (H - TOP) * (h - 6);
    ctx.fillStyle = 'rgba(3,5,14,.86)'; ctx.fillRect(0, 0, W, 54); ctx.fillStyle = PLANETS[theme(g)].line; ctx.globalAlpha = 0.7; ctx.fillRect(0, 53, W, 2); ctx.globalAlpha = 1;
    ctx.fillStyle = '#060a18'; ctx.fillRect(x0, y0, w, h);
    if (S.planet) { ctx.strokeStyle = PLANETS[theme(g)].line; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= 74; i++) { const y = Y(ground(S, S.cam - WORLD / 2 + i / 74 * WORLD)); if (i) ctx.lineTo(x0 + i / 74 * w, y); else ctx.moveTo(x0, y); } ctx.stroke(); ctx.globalAlpha = 1; }
    if (g.rules === 'remix' && S.planet) { ctx.fillStyle = LIME; ctx.beginPath(); ctx.arc(X(S.dome), Y(ground(S, S.dome)), 4, Math.PI, TAU); ctx.fill(); }
    for (const m of S.men) if (m.state !== 'dead' && m.state !== 'dome') { ctx.fillStyle = m.state === 'taken' || m.state === 'fall' ? (blink(S.clock * 8) ? '#fff' : RED) : '#9fe8ff'; ctx.fillRect(X(m.x) - 1.5, Y(m.y) - 2, 3, 4); }
    for (const e of S.foes) { ctx.fillStyle = FOE[e.kind][2]; const z = e.kind === 'baiter' ? 5 : 3; ctx.fillRect(X(e.x) - z / 2, Y(Math.min(e.y, 590)) - 1.5, z, 3); }
    for (const c of S.caps) { ctx.fillStyle = blink(S.clock * 6) ? '#fff' : CAP[c.kind][1]; ctx.fillRect(X(c.x) - 1.5, Y(c.y) - 1.5, 3, 3); }
    if (S.boss) { ctx.fillStyle = blink(S.clock * 4) ? GOLD : ORANGE; hexPath(ctx, X(S.boss.x), Y(S.boss.y), 8); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.fillRect(X(S.ship.x) - 2.5, Y(S.ship.y) - 1, 5, 2); ctx.fillRect(X(S.ship.x) - 1, Y(S.ship.y) - 2.5, 2, 5);
    ctx.strokeStyle = PLANETS[theme(g)].line; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, w, h);
    ctx.strokeStyle = '#fff'; const v = 400 * k; ctx.beginPath(); for (const q of [-1, 1]) { ctx.moveTo(400 + q * v - q * 6, y0); ctx.lineTo(400 + q * v, y0); ctx.lineTo(400 + q * v, y0 + 6); ctx.moveTo(400 + q * v - q * 6, y0 + h); ctx.lineTo(400 + q * v, y0 + h); ctx.lineTo(400 + q * v, y0 + h - 6); } ctx.stroke();
    for (let i = 0; i < Math.min(5, g.lives - 1); i++) g.sprites.draw(ctx, 'ship', 26 + i * 31, 18, { scale: 0.52 });
    for (let i = 0; i < Math.min(8, S.bombs); i++) { ctx.fillStyle = CYAN; ctx.beginPath(); ctx.arc(20 + i * 15, 39, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(18 + i * 15, 36, 2, 2); }
    const up = S.men.filter((m) => m.state !== 'dead').length;
    g.sprites.draw(ctx, 'man', 652, 27, {}); g.draw.text(ctx, String(up), 668, 33, { size: 13, color: up > 3 ? WHITE : blink(S.clock * 4) ? RED : WHITE });
    if (g.rules === 'remix') { if (S.line.length) g.draw.text(ctx, 'x' + mult(S), 786, 34, { size: 17, color: CYAN, align: 'right' }); if (S.weapon) g.draw.text(ctx, CAP[S.weapon][0] + Math.ceil(S.weaponT), 712, 32, { size: 10, color: CAP[S.weapon][1] }); }
  }

  // ---- boot --------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'star-guardian',
    hud: ['lives', 'level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right'], 'Fly and face'], [['up', 'down'], 'Climb, dive'], ['a', 'Fire'], ['b', 'Smart bomb']],
    sounds: {
      ray: [['sawtooth', 2300, 170, 0, 0.2, 0.085], ['square', 1500, 120, 0, 0.16, 0.04]],
      pulse: [['sawtooth', 900, 90, 0, 0.3, 0.12], ['sine', 1800, 200, 0, 0.25, 0.12]],
      thrust: [['noise', 520, 'bandpass', 0, 0.16, 0.13]],
      zip: [['square', 900, 330, 0, 0.1, 0.045]],
      help: [['triangle', 620, 1250, 0, 0.12, 0.2], ['triangle', 620, 1250, 0.15, 0.16, 0.2]],
      catch: [['triangle', 660, 990, 0, 0.1, 0.2], ['triangle', 990, 1320, 0.09, 0.16, 0.2]],
      mutate: [['sawtooth', 200, 1500, 0, 0.5, 0.16], ['square', 1500, 120, 0.4, 0.4, 0.1]],
      splat: [['noise', 700, 'lowpass', 0, 0.2, 0.3], ['sine', 180, 50, 0, 0.25, 0.2]],
      beam: [['sine', 160, 1300, 0, 0.6, 0.12], ['triangle', 240, 1900, 0.05, 0.55, 0.06]],
      sweep: [['sine', 90, 1600, 0, 0.55, 0.25], ['noise', 3000, 'lowpass', 0, 0.9, 0.3]],
      clang: [['square', 1300, 1100, 0, 0.05, 0.06], ['triangle', 2000, 1800, 0, 0.09, 0.08]],
      rumble: [['sawtooth', 48, 70, 0, 1.2, 0.2], ['noise', 180, 'lowpass', 0, 1.2, 0.3]],
      chomp: [['noise', 900, 'lowpass', 0, 0.2, 0.35], ['square', 160, 60, 0, 0.18, 0.15]],
      thunder: [['noise', 2400, 'lowpass', 0, 0.25, 0.42], ['noise', 240, 'lowpass', 0.05, 1.1, 0.4]],
      buzz: [['sawtooth', 130, 172, 0, 0.8, 0.13], ['sawtooth', 134, 165, 0, 0.8, 0.13]]
    },
    music: {
      stage: { bpm: 144, layers: [
        { wave: 'sawtooth', vol: 0.055, notes: 'C2 C2 C3 C2 C2 C3 C2 C3 C2 C2 C3 C2 Eb3 C2 D3 C2 Ab1 Ab1 Ab2 Ab1 Ab1 Ab2 Ab1 Ab2 Bb1 Bb1 Bb2 Bb1 Bb2 Bb1 D3 Bb1' },
        { drums: 'k...s..kk...s...', vol: 0.75 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'G4 - - - C5 - - - Eb5 - D5 - C5 - Bb4 - C5 - - - - - G4 - F4 - - - G4 - - - Ab4 - - - C5 - - - Eb5 - F5 - Eb5 - D5 - Bb4 - - - - - - - . . . . . . . .' },
        { drums: 'h.h.h.h.h.h.h.hh', vol: 0.6, min: 0.2 },
        { wave: 'pulse', vol: 0.02, min: 0.4, notes: 'C5 G5 Eb5 G5 C5 G5 Eb5 G5 C5 G5 Eb5 G5 D5 G5 F5 G5 C5 Ab5 Eb5 Ab5 C5 Ab5 Eb5 Ab5 D5 Bb5 F5 Bb5 D5 Bb5 F5 Bb5' }] },
      lost: { bpm: 118, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'C2 - - . C2 - . . Db2 - - . C2 - . . C2 - - . C2 - . . B1 - - - - - . .' },
        { drums: 'k.....k.........', vol: 0.9 },
        { wave: 'sine', vol: 0.07, echo: true, notes: 'C5 - - - - - Db5 - - - - - G4 - - - Ab4 - - - - - G4 - F#4 - - - - - . .' },
        { drums: 'h..hh..hh..hh.hh', vol: 0.6, min: 0.3 }] },
      boss: { bpm: 160, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'G1 G1 G2 G1 Ab1 Ab1 G1 . G1 G1 G2 G1 Bb1 Bb1 Ab1 . G1 G1 G2 G1 Ab1 Ab1 G1 . F1 F1 F2 F1 Ab1 Ab1 F#1 .' },
        { drums: 'k.k.s.k.k.k.s.ks', vol: 0.8 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'G4 Ab4 G4 Ab4 G4 - . . Db5 - C5 - Bb4 - Ab4 - G4 Ab4 G4 Ab4 G4 - . . F4 - Ab4 - F#4 - - -' },
        { drums: 'hhhhhhhhhhhhhhhh', vol: 0.45, min: 0.35 },
        { wave: 'pulse', vol: 0.022, min: 0.55, notes: 'G5 Ab5 Bb5 Ab5 G5 Ab5 Bb5 Db6 C6 Bb5 Ab5 G5 F5 Ab5 G5 F#5' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, {
        ship: { x: 2000, y: 300, vx: 0, vy: 0, face: 1, on: true, safe: 1.5, tilt: 0, burn: 0, hum: 0 }, cam: 2170, lead: 170, dome: 2000,
        men: [], foes: [], beams: [], shots: [], rockets: [], caps: [], line: [], bits: [], rings: [], notes: [], strikes: [], queue: [], boss: null, wing: null,
        planet: true, crack: 0, weapon: '', weaponT: 0, shield: false, bombs: 3, down: 0, trigger: 0, clock: 0, age: 0, clear: 0, group: 0, baiterT: 40, storm: 3, banner: { t: 0, a: '', b: '' },
        nextLife: g.rules === 'classic' ? 10000 : 25000, land: makeLand(g.rng('land1')),
        stars: new Array(90).fill(0).map(() => ({ x: Math.random() * 840, y: 60 + Math.random() * 430, z: 0.15 + Math.random() * 0.8, c: pick([WHITE, '#9fd8ff', '#ffd9a0', '#ffb0d8'], Math.random) }))
      });
      g.setLives(3); g.setLevel(1);
      settle(g, S); startWave(g);
      if (g.demo) S.banner.t = 0;
    },

    update(g, dt) {
      const S = g.state, s = S.ship, remix = g.rules === 'remix';
      S.clock += dt; S.age += dt; S.banner.t = Math.max(0, S.banner.t - dt); S.crack = Math.max(0, S.crack - dt);
      updateShip(g, S, dt);
      // The camera looks where you are headed, so there is always more road in front.
      S.lead += (s.face * 175 - S.lead) * Math.min(1, dt * 3.4); S.cam = wrap(s.x + S.lead);
      arrivals(g, S, dt);
      updateFoes(g, S, dt);
      if (S.boss) updateHive(g, S, dt);
      weather(g, S, dt);
      updateMen(g, S, dt);
      updateBeams(g, S, dt);
      const drag = Math.exp(-1.6 * dt);
      S.bits = S.bits.filter((b) => { b.t -= dt; b.x = wrap(b.x + b.vx * dt); b.y += b.vy * dt; b.vx *= drag; b.vy *= drag; return b.t > 0; });
      S.rings = S.rings.filter((r) => (r.t += dt) < r.life);
      S.notes = S.notes.filter((n) => { n.t -= dt; n.y -= 26 * dt; return n.t > 0; });

      if (g.score >= S.nextLife) {
        S.nextLife += remix ? 50000 : 10000; S.bombs++;
        g.setLives(g.lives + 1); g.audio.play('levelup'); note(S, s.x, s.y - 46, 'EXTRA SHIP + BOMB', LIME, 11);
      }
      const left = S.queue.length || S.boss || S.foes.some((e) => e.kind !== 'baiter' && e.kind !== 'borer');
      if (S.clear > 0) {
        S.clear -= dt;
        if (S.clear <= 0) { S.foes = S.foes.filter((e) => e.kind === 'baiter'); g.setLevel(g.level + 1); startWave(g); }
      } else if (!left && s.on && !S.men.some((m) => m.state === 'fall' || m.state === 'taken')) {
        const n = S.men.filter((m) => m.state !== 'dead').length, each = 100 * Math.min(5, g.level);
        S.clear = 2.8; g.addScore(n * each); if (n === 10) g.medal('all');
        S.banner = { t: 2.6, a: 'WAVE ' + g.level + ' COMPLETE', b: n ? n + ' SAFE x ' + each + ' = ' + (n * each).toLocaleString('en-US') : 'NOBODY LEFT TO COUNT' };
        g.audio.play('levelup');
      }
      const near = S.foes.filter((e) => seen(S, e.x, 100)).length;
      g.music.danger(near * 0.07 + S.shots.length * 0.03 + S.men.filter((m) => m.state === 'taken' || m.state === 'fall').length * 0.16 + (S.boss ? 0.12 * S.boss.phase : 0) + (g.lives <= 1 ? 0.12 : 0) + (S.planet ? 0 : 0.3));
    },

    render(g, ctx) {
      const S = g.state, s = S.ship, sp = g.sprites, remix = g.rules === 'remix';
      backdrop(g, ctx, S);
      for (const b of S.strikes) { // behind the land, so the ground stays readable
        const x = sx(S, b.x), end = ground(S, b.x);
        if (x < -40 || x > 840) continue;
        if (b.t < 0) { ctx.globalAlpha = (blink(b.t * 16) ? 0.34 : 0.12) * (1.2 + b.t * 0.5); ctx.fillStyle = '#9fc8ff'; ctx.fillRect(x - 24, 55, 48, end - 55); ctx.globalAlpha = 1; g.draw.halo(ctx, x, 62, 60, '#9fc8ff', 0.8); } else {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; [[22, 0.25, '#4d7dff'], [8, 0.7, '#9fc8ff'], [3, 1, '#fff']].forEach((l) => { ctx.strokeStyle = l[2]; ctx.lineWidth = l[0]; ctx.globalAlpha = l[1] * (1 - b.t * 2); ctx.beginPath(); ctx.moveTo(x, 55); b.zig.forEach((z, i) => ctx.lineTo(x + z, 55 + (end - 55) * (i + 1) / 11)); ctx.lineTo(x, end); ctx.stroke(); }); ctx.restore();
        }
      }
      drawLand(g, ctx, S); drawDome(g, ctx, S);
      if (S.boss) drawHive(g, ctx, S);

      for (const m of S.men) {
        if (m.state === 'dead' || m.state === 'dome' || !seen(S, m.x, 20)) continue;
        const x = sx(S, m.x), hang = m.state !== 'walk';
        g.draw.halo(ctx, x, m.y, 17, hang ? WHITE : CYAN, hang ? 0.6 : 0.35);
        sp.draw(ctx, 'man', x, m.y, { frame: hang ? 2 : blink(S.clock * 4 + m.x) ? 0 : 1, rot: m.state === 'fall' ? Math.sin(S.clock * 9) * 0.5 : 0 });
      }
      for (const e of S.foes) drawFoe(g, ctx, S, e);
      for (const c of S.caps) {
        if (!seen(S, c.x, 30) || (c.t < 3 && blink(c.t * 8))) continue;
        const q = CAP[c.kind], x = sx(S, c.x);
        g.draw.halo(ctx, x, c.y, 32, q[1], 0.7); ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = q[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, c.y, 13, 0, TAU); ctx.fill(); ctx.stroke();
        g.draw.text(ctx, q[0], x + 1, c.y + 6, { size: 12, color: q[1], align: 'center' });
      }
      for (const b of S.shots) {
        const x = sx(S, b.x);
        if (x < -20 || x > 820) continue;
        if (b.mine) { g.draw.halo(ctx, x, b.y, 16, ORANGE, 0.6); sp.draw(ctx, 'mine', x, b.y, { frame: Math.floor(b.t * 6) }); continue; }
        g.draw.halo(ctx, x, b.y, 15, RED, 0.9); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, b.y, 4 + Math.sin(b.t * 25), 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, b.y, 2, 0, TAU); ctx.fill();
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const b of S.beams) { // a long streak that breaks up toward the tail
        const x = sx(S, b.x), col = b.pulse ? PINK : b.wing ? LIME : S.weapon === 'wide' ? ORANGE : ['#ff5ad0', CYAN, GOLD, LIME][Math.floor(S.clock * 20) % 4], th = b.pulse ? 8 : 3;
        for (let i = 0; i < 9; i++) { const u = i / 9; if (u > 0.35 && (i * 7 + Math.floor(b.gone / 60)) % 3 === 0) continue; ctx.globalAlpha = 1 - u; ctx.fillStyle = col; const l = b.len / 9; ctx.fillRect(x - b.dir * (i + (b.dir > 0 ? 1 : 0)) * l, b.y - th / 2 - (b.slope ? b.slope * u * b.len / b.v : 0), l, th); }
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(x - 9, b.y - th / 4, 18, th / 2); g.draw.halo(ctx, x, b.y, b.pulse ? 26 : 16, col, 0.9);
      }
      for (const r of S.rockets) { const x = sx(S, r.x); ctx.save(); ctx.translate(x, r.y); ctx.rotate(r.a); ctx.fillStyle = '#fff'; ctx.fillRect(-6, -2, 12, 4); ctx.fillStyle = RED; ctx.fillRect(4, -2, 5, 4); ctx.restore(); g.draw.halo(ctx, x, r.y, 14, ORANGE, 0.8); }
      for (const b of S.bits) { const x = sx(S, b.x); if (x < -5 || x > 805) continue; ctx.globalAlpha = clamp(b.t / b.max * 1.4, 0, 1); ctx.fillStyle = b.c; ctx.fillRect(x - b.z / 2, b.y - b.z / 2, b.z, b.z); }
      for (const r of S.rings) { const k = r.t / r.life; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 4 * (1 - k) + 0.5; ctx.beginPath(); ctx.arc(sx(S, r.x), r.y, r.r * (1 - (1 - k) * (1 - k)), 0, TAU); ctx.stroke(); }
      ctx.restore();

      if (S.wing) { const x = sx(S, S.wing.x); g.draw.halo(ctx, x, S.wing.y, 20, LIME, 0.4); ctx.save(); ctx.translate(x, S.wing.y); ctx.scale(s.face, 1); sp.draw(ctx, 'wing', 0, 0); ctx.restore(); }
      if (s.on && (s.safe <= 0 || !blink(s.safe * 12))) {
        const x = sx(S, s.x);
        if (S.line.length) { ctx.strokeStyle = WHITE; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, s.y + 6); S.line.forEach((m) => ctx.lineTo(sx(S, m.x), m.y - 6)); ctx.stroke(); ctx.globalAlpha = 1; }
        if (s.burn) { const l = 16 + Math.random() * 16; ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.moveTo(x - s.face * 22, s.y - 4); ctx.lineTo(x - s.face * (24 + l), s.y + 1); ctx.lineTo(x - s.face * 22, s.y + 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - s.face * 28 - 4, s.y - 0.5, 8, 3); g.draw.halo(ctx, x - s.face * 30, s.y, 22, ORANGE, 0.9); }
        g.draw.halo(ctx, x, s.y, 42, CYAN, 0.3);
        ctx.save(); ctx.translate(x, s.y); ctx.scale(s.face, 1); sp.draw(ctx, 'ship', 0, 0, { rot: s.tilt }); ctx.restore();
        if (S.shield) { ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(S.clock * 8) * 0.25; ctx.beginPath(); ctx.ellipse(x, s.y, 34, 20, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      }
      for (const n of S.notes) { ctx.globalAlpha = Math.min(1, n.t * 2.5); g.draw.text(ctx, n.s, clamp(sx(S, n.x), -300, 1100), n.y, { size: n.z, color: n.c, align: 'center' }); }
      ctx.globalAlpha = 1;
      // Someone is in trouble off screen: point at them.
      for (const m of S.men) {
        if ((m.state !== 'taken' && m.state !== 'fall') || seen(S, m.x, 0) || blink(S.clock * 5)) continue;
        const q = Math.sign(away(S.cam, m.x)), x = 400 + q * 380, y = clamp(m.y, 80, 560);
        ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(x + q * 12, y); ctx.lineTo(x - q * 6, y - 11); ctx.lineTo(x - q * 6, y + 11); ctx.fill();
      }
      radar(g, ctx, S);
      if (S.crack > 0) { ctx.globalAlpha = S.crack / 1.6 * 0.6; ctx.fillStyle = blink(S.crack * 14) ? '#fff' : ORANGE; ctx.fillRect(0, 55, W, H); ctx.globalAlpha = 1; }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, 190, { size: 20, color: S.banner.a === 'WARNING' || S.banner.a.indexOf('PLANET') > 0 ? RED : CYAN, align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 220, { size: 10, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

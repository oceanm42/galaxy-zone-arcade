/*!
 * games/galaxy-raiders/game.js
 * Galaxy Raiders, Location No. 4. After Galaga (1981).
 *
 * Classic: forty raiders fly in along loops, settle, and dive. Two shots on
 * screen, tractor beams, dual fighter, a challenge stage every fourth stage.
 * Remix: the same fleet plus power-ups, a chain multiplier, Nova bombs, two
 * new raiders, and a mothership every fifth stage.
 *
 * Layouts and drops come from g.rng('stage' + n), so a Daily run hands every
 * player the same fleets. Math.random() is used for decoration only.
 */
(function () {
  'use strict';

  const W = 800, H = 600, PY = 548;
  const CYAN = '#00f0ff', PINK = '#ff2ec4', GOLD = '#ffe600', WHITE = '#eaf6ff', RED = '#ff3355', LIME = '#39ff6a', VIOLET = '#a94dff';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- pixel art (left half; the engine mirrors it) -------------------------
  const PAL = { w: '#ffffff', r: '#ff3355', b: '#2f6bff', c: '#00f0ff', y: '#ffd400', o: '#ff8a00', g: '#1fbf6b', G: '#7dffb0', v: '#7a35d8', V: '#c08bff', l: '#39ff6a', d: '#127a35', k: '#1b0b33' };
  const SHIP = ['.......w', '.......w', '.......w', '......ww', '......ww', '...r..ww', '...r..wc', '...w.wwc', 'r..wwwwc', 'r..wwwww', 'w.wwwrww', 'wwwwwrrw', 'wwwwwrrw', 'www.wrrw', 'ww..rr.w', 'w......w'];
  const ART = {
    bee: [
      ['.....r..', '......r.', '......yy', '.....yyy', 'bb...ywr', 'bbb..yyy', 'bbbb.yyy', '.bbbbbyy', '..bbbyyy', '...bb.bb', '..bb..yy', '.bb....y'],
      ['.....r..', '......r.', '......yy', '.....yyy', '.....ywr', '..bb.yyy', '.bbbbyyy', '.bbbbbyy', '.bbbbyyy', '..bb..bb', '..bb..yy', '..b....y']],
    moth: [
      ['......w.', '.......w', 'rr....ww', 'rrrr..wb', 'rrrrr.ww', '.rrrrrww', '.rrwrrrw', '..rrrrrr', '..rrrrrw', '.rrrr.rr', '.rrr..ww', '.rr....r'],
      ['......w.', '.......w', '......ww', '..rr..wb', '..rrr.ww', '..rrrrww', '..rwrrrw', '...rrrrr', '..rrrrrw', '..rrr.rr', '..rr..ww', '..r....r']],
    boss: [
      ['...y....', '...yy..g', '....yggg', '..ggggoo', '.gggggow', '.ggrrgoo', 'gggrrrgg', 'ggg.rrrg', 'gg.ggrrr', 'g..gggrr', 'g..ggg.g', '...gg..y', '...g...y', '..gg....'],
      ['...y....', '...yy..g', '....yggg', '..ggggoo', '..ggggow', '..grrgoo', '.ggrrrgg', '.gg.rrrg', '.ggggrrr', '..ggggrr', '..gggg.g', '...ggg.y', '...gg..y', '....gg..']],
    guard: [
      ['......vv', '....vvvv', '..vvvVVv', '.vvvVVvv', '.vvvvvvv', 'vvvkkvvv', 'vvkrrkvv', 'vvvkkvvv', '.vvvvvvv', '..vv.vvv', '.vv...vv', '.v.....v'],
      ['......vv', '....vvvv', '..vvvVVv', '.vvvVVvv', '.vvvvvvv', 'vvvkkvvv', 'vvkyykvv', 'vvvkkvvv', '.vvvvvvv', '..vv.vvv', '..vv..vv', '...v...v']],
    split: [
      ['....lll.', '..lllllk', '.llddlll', '.ldwwdll', 'lldwwdlk', 'lllddllk', 'lllllllk', '.lllllll', '.ll.lll.', '.l...ll.'],
      ['...lll..', '..lllllk', '..lddlll', '.ldwwdll', '.ldwwdlk', 'lllddllk', 'lllllllk', '.llllllk', '..lllll.', '..ll.ll.']],
    mite: [['..l.', '.lll', 'llwl', 'llll', 'l.ll', '..l.'], ['..l.', '.lll', '.lwl', 'llll', '.lll', '.l..']]
  };

  /** The mothership hull is shaded by rule instead of typed out. */
  function hullArt() {
    const prof = [5, 7, 9, 10, 12, 14, 16, 19, 22, 24, 24, 23, 21, 18, 15, 11, 7];
    return [0, 1].map((f) => prof.map((n, y) => {
      let row = '';
      for (let i = 23; i >= 0; i--) {
        const top = y ? prof[y - 1] : 0;
        row += i >= n ? '.' : y === 9 && i % 4 === (f ? 1 : 3) ? 'y' : i === n - 1 || i >= top ? 'W' :
          y < 6 && i < 7 - Math.abs(y - 3) ? (i < 3 && y < 4 ? 'w' : 'c') : i % 6 === 5 ? 'k' : y > 10 ? 'D' : (y + i) % 5 === 0 ? 'V' : 'v';
      }
      return row;
    }));
  }

  function defineSprites(S) {
    Object.keys(ART).forEach((k) => S.define(k, { pal: PAL, frames: ART[k], mirror: true, scale: 2 }));
    S.define('hurt', { pal: Object.assign({}, PAL, { g: '#3a49ff', o: '#ff2ec4', y: '#00f0ff' }), frames: ART.boss, mirror: true, scale: 2 });
    S.define('ship', { pal: PAL, frames: [SHIP], mirror: true, scale: 2 });
    S.define('lost', { pal: Object.assign({}, PAL, { w: '#ff3355', r: '#ffffff', c: '#ffd400' }), frames: [SHIP], mirror: true, scale: 2 });
    S.define('hull', { pal: Object.assign({}, PAL, { W: '#eaf6ff', v: '#5b2bb0', V: '#7c45e0', D: '#3a1a78' }), frames: hullArt(), mirror: true, scale: 5 });
    S.define('turret', { pal: PAL, frames: [['..ooo', '.orrr', 'oryyr', 'orywr', 'oryyr', '.orrr', '..okk', '...kk']], mirror: true, scale: 3 });
  }

  // ---- raiders --------------------------------------------------------------
  const KIND = {
    bee: { hp: 1, pts: [50, 100], color: GOLD, r: 13 },
    moth: { hp: 1, pts: [80, 160], color: RED, r: 13 },
    boss: { hp: 2, pts: [150, 400], color: LIME, r: 15 },
    guard: { hp: 4, pts: [200, 400], color: VIOLET, r: 15 },
    split: { hp: 1, pts: [120, 240], color: LIME, r: 13 },
    mite: { hp: 1, pts: [60, 60], color: LIME, r: 8 },
    lost: { hp: 1, pts: [500, 1000], color: RED, r: 13 }
  };

  // ---- flight paths: Catmull-Rom splines walked at constant speed -----------
  function spline(pts, flip) {
    const p = pts.map((q) => [flip ? W - q[0] : q[0], q[1]]);
    p.unshift(p[0]); p.push(p[p.length - 1]);
    const out = [[p[1][0], p[1][1], 0]];
    for (let i = 1; i < p.length - 2; i++) {
      for (let s = 1; s <= 14; s++) {
        const t = s / 14, t2 = t * t, t3 = t2 * t, c = [0, 1].map((k) =>
          0.5 * (2 * p[i][k] + (p[i + 1][k] - p[i - 1][k]) * t + (2 * p[i - 1][k] - 5 * p[i][k] + 4 * p[i + 1][k] - p[i + 2][k]) * t2 +
            (3 * p[i][k] - p[i - 1][k] - 3 * p[i + 1][k] + p[i + 2][k]) * t3));
        const l = out[out.length - 1];
        out.push([c[0], c[1], l[2] + Math.hypot(c[0] - l[0], c[1] - l[1])]);
      }
    }
    return out;
  }
  /** Move e along its path; false once it runs off the end. */
  function fly(e, dt) {
    e.dist += e.speed * dt;
    if (e.dist < 0) return true;
    const p = e.path;
    while (e.seg < p.length - 1 && p[e.seg][2] < e.dist) e.seg++;
    const b = p[e.seg], a = p[Math.max(0, e.seg - 1)], span = b[2] - a[2] || 1, k = clamp((e.dist - a[2]) / span, 0, 1);
    e.x = a[0] + (b[0] - a[0]) * k;
    e.y = a[1] + (b[1] - a[1]) * k;
    turn(e, Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, dt * 14);
    return e.dist < p[p.length - 1][2];
  }
  function turn(e, to, k) {
    let d = (to - e.rot) % TAU;
    if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    e.rot += d * Math.min(1, k);
  }
  function setPath(e, pts, flip, speed, lag) { e.path = spline(pts, flip); e.dist = -(lag || 0); e.seg = 0; e.speed = speed; }

  const ENTRY = [
    [[350, -40], [340, 80], [250, 220], [130, 310], [100, 400], [170, 470], [260, 420], [280, 320]],
    [[-40, 500], [120, 480], [270, 410], [320, 300], [250, 220], [170, 270], [190, 360], [290, 370], [350, 290]],
    [[200, -40], [190, 120], [320, 260], [480, 340], [560, 260], [470, 180], [370, 230]],
    [[-40, 120], [140, 150], [330, 260], [420, 400], [320, 460], [230, 380], [300, 270]]
  ];
  const PARADE = [
    [[330, -40], [330, 180], [240, 340], [120, 330], [120, 210], [270, 180], [470, 260], [840, 420]],
    [[-40, 420], [180, 400], [380, 300], [400, 150], [290, 110], [230, 220], [400, 330], [640, 300], [840, 120]],
    [[120, -40], [160, 200], [330, 340], [520, 340], [640, 200], [520, 100], [400, 200], [400, 420], [250, 340], [-40, 200]],
    [[-40, 140], [200, 160], [340, 330], [460, 160], [580, 330], [700, 180], [840, 200]],
    [[400, -40], [400, 260], [300, 380], [200, 270], [300, 160], [500, 260], [600, 380], [700, 260], [600, 120], [400, -60]]
  ];

  // ---- stage building ---------------------------------------------------------
  const slotX = (S, c) => 400 + (c - 4.5) * (47 + S.breath * 5);
  const slotY = (S, r) => 84 + r * (37 + S.breath * 3);

  function raider(kind, slot) {
    return { kind: kind, hp: KIND[kind].hp, slot: slot, x: -99, y: -99, vx: 0, px: null, rot: 0, state: 'path', dist: 0, seg: 0, speed: 0, path: null, fire: 0, shots: 0, hot: 0, drop: null, captive: false, leader: null, tx: 0, dead: false };
  }

  function buildFleet(g, S) {
    const r = g.rng('stage' + g.level), remix = g.rules === 'remix';
    const seat = { boss: [3, 4, 5, 6].map((c) => [c, 0]), moth: [], bee: [] };
    for (const row of [1, 2]) for (let c = 1; c < 9; c++) seat.moth.push([c, row]);
    for (const row of [3, 4]) for (let c = 0; c < 10; c++) seat.bee.push([c, row]);
    const waves = [['bee', 'moth', 'bee', 'moth', 'bee', 'moth', 'bee', 'moth'], ['boss', 'moth', 'boss', 'moth', 'boss', 'moth', 'boss', 'moth'],
      new Array(8).fill('moth'), new Array(8).fill('bee'), new Array(8).fill('bee')];
    let routes = [[0, 0, true], [1, 0, false], [1, 1, false], [0, 0, false], [0, 1, false]]; // path, flipped, two-sided
    if (remix) routes = routes.map((q, i) => (g.level === 1 ? q : [Math.floor(r() * ENTRY.length), Math.floor(r() * 2), i === 0 || r() < 0.3]));
    const speed = 350 + Math.min(110, g.level * 9);
    S.waves = waves.map((kinds, w) => kinds.map((k, i) => {
      const list = seat[k], mid = list.splice(Math.floor(list.length / 2), 1)[0]; // fill from the middle out
      const e = raider(k, mid), q = routes[w], flip = q[2] ? i % 2 : q[1];
      if (remix) {
        const odds = Math.min(0.34, 0.06 + g.level * 0.035);
        if (g.level > 1 && k === 'moth' && r() < odds) e.kind = 'guard';
        if (g.level > 1 && k === 'bee' && r() < odds) e.kind = 'split';
        e.hp = KIND[e.kind].hp;
      }
      setPath(e, ENTRY[q[0]], flip, speed, (q[2] ? Math.floor(i / 2) : i) * 40);
      if (g.level > 1 && i % 3 === 1) e.fire = 0.5 + r() * 0.6; // entry fire from stage 2
      return e;
    }));
    if (remix) {
      const all = [].concat.apply([], S.waves), kinds = ['spread', 'laser', 'rapid', 'shield'];
      for (let i = 0; i < 3; i++) pick(all, r).drop = i === 0 && g.level === 1 ? 'spread' : pick(kinds, r);
    }
    S.type = 'fleet'; S.dive = 2.2; S.beamWait = 5 + r() * 4;
  }

  function buildParade(g, S) {
    const r = g.rng('stage' + g.level), kinds = ['bee', 'moth', 'boss', 'bee', 'moth'], first = Math.floor(r() * PARADE.length);
    S.waves = kinds.map((k, w) => new Array(8).fill(0).map((_, i) => {
      const e = raider(k, null);
      e.hp = 1;
      setPath(e, PARADE[(first + w) % PARADE.length], w % 2 === 0 ? i % 2 : 0, 330 + g.level * 5, (w % 2 === 0 ? Math.floor(i / 2) : i) * 46);
      return e;
    }));
    S.type = 'parade'; S.hits = 0;
  }

  function buildMothership(g, S) {
    const n = Math.floor(g.level / 5), hp = 44 + 22 * (n - 1);
    S.waves = []; S.type = 'mothership';
    S.ms = { x: 400, y: -120, vx: 70, hp: hp, max: hp, guns: [-1, 1].map((s) => ({ s: s, hp: 12 + 4 * n, hot: 0 })), open: 0, act: '', t: 2.4, k: 0, turn: 0, hot: 0, dying: 0, lance: 0, clang: 0 };
  }

  function startStage(g) {
    const S = g.state;
    S.raiders = []; S.bolts = []; S.waveAt = 0; S.waveT = 0; S.clear = 0; S.ms = null; S.type = '';
    S.banner = { t: 1.7, a: 'STAGE ' + g.level, b: '' };
    const parade = g.rules === 'classic' ? g.level % 4 === 3 : g.level % 5 === 3;
    if (g.rules === 'remix' && g.level % 5 === 0) {
      buildMothership(g, S); S.banner.a = 'WARNING'; S.banner.b = 'SOMETHING LARGE IS COMING';
      g.audio.play('alarm'); g.music.play('boss');
    } else if (parade) {
      buildParade(g, S); S.banner.a = 'CHALLENGE STAGE'; S.banner.b = 'THEY WILL NOT SHOOT. YOU SHOULD.';
      g.music.play('parade');
    } else { buildFleet(g, S); g.music.play('stage'); }
  }

  // ---- player -------------------------------------------------------------------
  const gun = (S) => (S.dual ? 17 : 0);
  const alive = (S) => S.down <= 0 && !S.capture;

  function shoot(g) {
    const S = g.state, remix = g.rules === 'remix';
    const cap = !remix ? 2 : S.weapon === 'rapid' ? 7 : 4;
    if (S.volleys.length >= cap) return;
    const v = { left: 0 };
    const add = (x, vx) => { v.left++; S.shots.push({ x: x, y: PY - 20, vx: vx, vy: S.weapon === 'laser' ? -900 : -640, laser: S.weapon === 'laser', hit: [], volley: v }); };
    (S.dual ? [S.x - 17, S.x + 17] : [S.x]).forEach((x) => {
      add(x, 0);
      if (S.weapon === 'spread') { add(x, -130); add(x, 130); }
    });
    S.volleys.push(v);
    S.recoil = 1;
    g.audio.play(S.weapon === 'laser' ? 'pierce' : 'shoot', { x: S.x, rate: 0.96 + Math.random() * 0.08 });
  }
  function dropShot(S, i) {
    const s = S.shots[i];
    S.shots.splice(i, 1);
    if (--s.volley.left <= 0) S.volleys.splice(S.volleys.indexOf(s.volley), 1);
  }

  function updatePlayer(g, S, dt) {
    S.safe = Math.max(0, S.safe - dt); S.recoil = Math.max(0, S.recoil - dt * 9);
    if (S.down > 0) {
      S.down -= dt;
      if (S.down <= 0) {
        if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; }
        S.x = 400; S.safe = 2;
      }
      return;
    }
    if (S.capture) return;
    const i = g.input, dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), half = 16 + gun(S);
    S.tilt += (dir - S.tilt) * Math.min(1, dt * 12);
    S.x = clamp(S.x + dir * 310 * dt, half, W - half);
    if (g.rules === 'classic') { if (i.pressed('a')) shoot(g); } else {
      S.trigger -= dt;
      if (i.pressed('a') || (i.isDown('a') && S.trigger <= 0)) { shoot(g); S.trigger = S.weapon === 'rapid' ? 0.08 : 0.17; }
      if (i.pressed('b') && S.nova >= 1) nova(g, S);
      if (S.weapon && (S.weaponT -= dt) <= 0) { S.weapon = ''; g.audio.play('pause'); }
      if (S.chain && (S.chainT -= dt) <= 0) S.chain = 0;
    }
  }

  function hurt(g, S, x) {
    if (S.safe > 0 || !alive(S)) return;
    if (S.shield) {
      S.shield = false; S.safe = 1;
      g.audio.play('hit', { x: S.x }); g.fx.ring(S.x, PY, { color: CYAN, r: 70 }); g.fx.shake(5, 0.2);
      return;
    }
    S.chain = 0;
    if (S.dual) {
      const side = x < S.x ? -1 : 1;
      g.fx.explode(S.x + side * 17, PY, { color: CYAN }); g.fx.shake(8, 0.3);
      g.audio.play('explode', { x: S.x });
      S.x -= side * 17; S.dual = false; S.safe = 1.2;
      return;
    }
    g.setLives(g.lives - 1);
    S.weapon = ''; S.down = 1.9;
    g.audio.play('die', { x: S.x }); g.fx.explode(S.x, PY, { color: CYAN, scale: 1.8 });
    g.fx.shake(12, 0.5); g.fx.hitstop(0.09); g.fx.flash('#ffffff', 0.1);
  }

  function nova(g, S) {
    S.nova = 0; S.wave = { x: S.x, y: PY, r: 10, hit: [] }; S.safe = Math.max(S.safe, 0.8);
    g.audio.play('nova'); g.fx.flash(CYAN, 0.25); g.fx.shake(9, 0.45);
  }

  // ---- scoring --------------------------------------------------------------------
  const mult = (S) => Math.min(8, 1 + Math.floor(S.chain / 6));
  function points(g, S, n, x, y) {
    const k = g.rules === 'remix' ? mult(S) : 1;
    g.addScore(n * k);
    g.fx.text(x, y - 16, n * k, { size: n >= 1000 ? 13 : 9, color: k > 1 ? CYAN : GOLD });
  }
  function link(g, S) {
    if (g.rules !== 'remix') return;
    const was = mult(S);
    S.chain++; S.chainT = 2.6; S.nova = Math.min(1, S.nova + 1 / 32);
    if (mult(S) > was) { g.audio.play('coin'); if (mult(S) === 8) g.medal('chain'); }
  }

  function wound(g, S, e, dmg) {
    e.hp -= dmg; e.hot = 0.09;
    if (e.hp > 0) { g.audio.play('hit', { x: e.x, rate: e.kind === 'guard' ? 1.6 : 1 }); g.fx.burst(e.x, e.y, { color: KIND[e.kind].color, count: 6, speed: 130, life: 0.25 }); return; }
    kill(g, S, e);
  }
  function kill(g, S, e) {
    const k = KIND[e.kind], moving = e.state !== 'form';
    let n = k.pts[moving ? 1 : 0];
    if (e.kind === 'boss' && e.state === 'dive') n = [400, 800, 1600][S.raiders.filter((o) => !o.dead && o.leader === e && o.state === 'dive').length] || 1600;
    if (S.type === 'parade') { n = 100; S.hits++; }
    e.dead = true;
    link(g, S); points(g, S, n, e.x, e.y);
    g.fx.explode(e.x, e.y, { color: k.color, scale: e.kind === 'boss' || e.kind === 'guard' ? 1.35 : e.kind === 'mite' ? 0.6 : 1 });
    g.audio.play('explode', { x: e.x, rate: 0.85 + Math.random() * 0.35 + (e.kind === 'mite' ? 0.5 : 0) });
    if (e.kind === 'boss') { g.fx.shake(5, 0.2); g.fx.hitstop(0.035); }
    if (S.capture && S.capture.boss === e) { S.x = S.capture.x; S.safe = 1.5; S.capture = null; g.audio.play('powerup'); g.fx.text(S.x, PY - 40, 'BROKE FREE!', { color: CYAN }); }
    if (e.captive) {
      if (moving) S.rescue = { x: e.x, y: e.y - 30, t: 0 };
      else { // shot in its seat: the captured ship turns on you
        const r = raider('lost', null); r.x = e.x; r.y = e.y - 30; S.raiders.push(r); startDive(g, S, r);
      }
    }
    if (e.kind === 'split') [-1, 1].forEach((s) => {
      const m = raider('mite', null); m.x = e.x + s * 10; m.y = e.y; m.state = 'dive';
      setPath(m, [[m.x, m.y], [m.x + s * 70, m.y - 30], [m.x + s * 90, m.y + 80], [clamp(S.x + s * 60, 40, 760), 430], [clamp(S.x - s * 30, 40, 760), 660]], false, 260);
      S.raiders.push(m);
    });
    if (e.drop) S.drops.push({ x: e.x, y: e.y, kind: e.drop, t: 0 });
  }

  // ---- raider behaviour --------------------------------------------------------------
  function startDive(g, S, e, leader, side) {
    const r = g.rng('dive'), s = e.x < 400 ? -1 : 1, x = e.x, y = e.y;
    const tx = leader ? clamp(leader.tx + side * 34, 30, 770) : clamp(S.x + (r() - 0.5) * 150, 50, 750);
    e.state = 'dive'; e.tx = tx; e.leader = leader || null;
    const pts = e.kind === 'moth' ?
      [[x, y], [x + s * 28, y - 34], [x + s * 74, y - 8], [x + s * 60, y + 80], [clamp(tx - s * 130, 30, 770), 330], [clamp(tx + s * 100, 30, 770), 430], [clamp(tx - s * 50, 30, 770), 520], [tx, 660]] :
      [[x, y], [x + s * 28, y - 34], [x + s * 74, y - 8], [x + s * 76, y + 90], [clamp(tx - s * 90, 30, 770), 340], [tx, 470], [clamp(tx + s * 40, 30, 770), 660]];
    setPath(e, pts, false, 270 + Math.min(150, g.level * 13));
    e.fire = 0.45 + r() * 0.4; e.shots = Math.min(3, 1 + Math.floor(g.level / 4) + (e.kind === 'boss' ? 1 : 0));
    g.audio.play('dive', { x: e.x });
  }
  function startBeam(g, S, e) {
    const x = clamp(S.x, 90, 710), s = e.x < x ? 1 : -1;
    e.state = 'beamGo'; S.beamWait = 12 + g.rng('dive')() * 6;
    setPath(e, [[e.x, e.y], [e.x - s * 30, e.y - 30], [e.x - s * 60, e.y + 40], [x - s * 40, 240], [x, 330]], false, 250);
  }
  function bolt(g, S, x, y, vx, vy, big) { S.bolts.push({ x: x, y: y, vx: vx, vy: vy, big: !!big, t: 0 }); }
  function aim(g, S, e) {
    const sp = 215 + Math.min(130, g.level * 9), dx = clamp((S.x - e.x) * 0.8, -170, 170), dy = PY - e.y;
    if (dy < 110) return;
    const l = Math.hypot(dx, dy);
    bolt(g, S, e.x, e.y + 10, dx / l * sp, dy / l * sp);
    g.audio.play('enemyShot', { x: e.x });
  }

  const beamHalf = (y, by) => 12 + (y - by) * 0.24;

  function updateRaiders(g, S, dt) {
    for (const e of S.raiders) {
      if (e.dead) continue;
      e.hot = Math.max(0, e.hot - dt);
      if (e.state === 'path') {
        if (e.fire > 0 && e.dist > 0 && S.type === 'fleet' && (e.fire -= dt) <= 0) aim(g, S, e);
        if (!fly(e, dt)) { if (e.slot) e.state = 'home'; else e.dead = true; }
      } else if (e.state === 'home') {
        const tx = slotX(S, e.slot[0]), ty = slotY(S, e.slot[1]), dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), st = 330 * dt;
        if (d <= st + 1) { e.state = 'form'; e.x = tx; e.y = ty; } else { e.x += dx / d * st; e.y += dy / d * st; turn(e, Math.atan2(dy, dx) + Math.PI / 2, dt * 10); }
      } else if (e.state === 'form') {
        e.x = slotX(S, e.slot[0]); e.y = slotY(S, e.slot[1]); turn(e, 0, dt * 9);
      } else if (e.state === 'dive') {
        if (e.shots > 0 && (e.fire -= dt) <= 0) { if (alive(S)) aim(g, S, e); e.shots--; e.fire = 0.32; }
        if (!fly(e, dt)) {
          if (e.slot) { e.state = 'home'; e.leader = null; e.x = slotX(S, e.slot[0]); e.y = -40; e.rot = Math.PI; } else e.dead = true;
        }
      } else if (e.state === 'beamGo') {
        if (!fly(e, dt)) { e.state = 'beam'; e.beam = 0; g.audio.play('beam', { x: e.x }); }
      } else if (e.state === 'beam') {
        turn(e, Math.PI, dt * 10); e.beam += dt;
        const on = e.beam > 0.7 && e.beam < 2.9;
        if (on && alive(S) && !S.dual && S.safe <= 0 && Math.abs(S.x - e.x) < beamHalf(PY, e.y) - 14) {
          S.capture = { boss: e, x: S.x, y: PY, t: 0 };
          g.audio.play('captured', { x: e.x });
        }
        if (e.beam > 3.4 && !(S.capture && S.capture.boss === e)) {
          e.state = 'dive'; e.shots = 0; e.leader = null;
          setPath(e, [[e.x, e.y], [e.x, 440], [e.x, 660]], false, 280);
        }
      }
      e.vx = e.px === null ? 0 : (e.x - e.px) / Math.max(dt, 1e-4); e.px = e.x;
      const w = 14 + gun(S), kr = KIND[e.kind].r;
      if (e.y > PY - 30 && Math.abs(e.y - PY) < kr + 9 && Math.abs(e.x - S.x) < kr + w - 5 && S.type !== 'parade' && alive(S) && S.safe <= 0) { hurt(g, S, e.x); kill(g, S, e); }
    }
    S.raiders = S.raiders.filter((e) => !e.dead);
  }

  function updateCapture(g, S, dt) {
    const c = S.capture;
    if (c) {
      c.t += dt;
      const b = c.boss, k = Math.min(1, c.t / 1.6);
      c.x += (b.x - c.x) * Math.min(1, dt * 3); c.y = PY + (b.y + 34 - PY) * k;
      if (k >= 1) {
        S.capture = null; b.captive = true; b.state = 'home';
        g.setLives(g.lives - 1); S.down = 1.8; S.weapon = ''; S.chain = 0;
        S.banner = { t: 1.8, a: 'FIGHTER CAPTURED', b: 'HIT THAT BOSS WHILE IT DIVES' };
        g.audio.play('gameover');
      }
    }
    const r = S.rescue;
    if (r) {
      r.t += dt;
      if (r.t < 0.7) { r.y += (300 - r.y) * dt * 3; } else if (alive(S)) {
        const dx = S.x + 34 - r.x, dy = PY - r.y, d = Math.hypot(dx, dy), st = 380 * dt;
        if (d < st + 4) {
          S.rescue = null; S.dual = true; S.x = clamp(S.x + 17, 33, W - 33); S.safe = Math.max(S.safe, 1);
          g.medal('double'); g.audio.play('powerup'); g.audio.play('levelup'); g.fx.ring(S.x, PY, { color: CYAN, r: 90, life: 0.6 });
          g.fx.text(S.x, PY - 40, 'DUAL FIGHTER!', { color: CYAN, size: 12, life: 1.4 });
        } else { r.x += dx / d * st; r.y += dy / d * st; }
      }
    }
  }

  function updateFleet(g, S, dt) {
    if (S.waveAt < S.waves.length) {
      S.waveT -= dt;
      const gap = S.type === 'parade' ? 4.1 : 2.9;
      if (S.waveT <= 0 || (S.type === 'fleet' && !S.raiders.some((e) => e.state === 'path') && S.waveAt > 0)) {
        S.raiders = S.raiders.concat(S.waves[S.waveAt++]); S.waveT = gap;
        if (S.waveAt === S.waves.length) S.dive = 1.2;
      }
      return;
    }
    if (S.type !== 'fleet' || !alive(S)) return;
    S.dive -= dt; S.beamWait -= dt;
    const seated = S.raiders.filter((e) => e.state === 'form'), out = S.raiders.filter((e) => e.state === 'dive' || e.state.indexOf('beam') === 0).length;
    const few = S.raiders.length <= 6;
    if (S.dive > 0 || !seated.length || out >= Math.min(8, (few ? 6 : 2) + Math.floor(g.level / 2))) return;
    const r = g.rng('dive');
    S.dive = Math.max(0.55, (few ? 0.7 : 2.1) - g.level * 0.09) * (0.7 + r() * 0.6);
    const bosses = seated.filter((e) => e.kind === 'boss');
    if (S.beamWait <= 0 && bosses.length && !S.dual && !S.rescue && !S.raiders.some((e) => e.captive || e.state.indexOf('beam') === 0)) {
      const b = bosses.find((e) => e.hp > 1) || bosses[0];
      return startBeam(g, S, b);
    }
    if (bosses.length && r() < 0.34) { // a boss brings up to two moths along
      const b = bosses.find((e) => e.captive) || pick(bosses, r);
      startDive(g, S, b);
      seated.filter((e) => e.kind === 'moth' && Math.abs(e.slot[0] - b.slot[0]) <= 1).slice(0, 2).forEach((m, i) => {
        startDive(g, S, m, b, i ? 1 : -1);
      });
    } else startDive(g, S, pick(seated.filter((e) => e.kind !== 'boss').concat(bosses.slice(0, 1)), r));
  }

  // ---- mothership ----------------------------------------------------------------------
  function updateMothership(g, S, dt) {
    const m = S.ms, r = g.rng('boss' + g.level);
    m.hot = Math.max(0, m.hot - dt); m.clang = Math.max(0, m.clang - dt);
    m.guns.forEach((q) => { q.hot = Math.max(0, q.hot - dt); });
    if (m.dying > 0) {
      const was = Math.floor(m.dying * 7);
      m.dying -= dt; m.y += 14 * dt;
      if (Math.floor(m.dying * 7) !== was) {
        const x = m.x + (Math.random() - 0.5) * 200, y = m.y + (Math.random() - 0.5) * 60;
        g.fx.explode(x, y, { color: pick([PINK, VIOLET, '#ff8a00'], Math.random), scale: 1.4 }); g.audio.play('explode', { x: x, rate: 0.7 + Math.random() * 0.4 });
      }
      if (m.dying <= 0) {
        g.fx.explode(m.x, m.y, { color: PINK, scale: 4 }); g.fx.ring(m.x, m.y, { color: WHITE, r: 420, life: 1, width: 8 });
        g.fx.flash('#ffffff', 0.4); g.fx.shake(18, 0.9); g.audio.play('bigExplode');
        points(g, S, 5000 * Math.floor(g.level / 5), m.x, m.y); g.medal('mothership');
        S.drops.push({ x: m.x, y: m.y, kind: 'shield', t: 0 });
        S.ms = null;
      }
      return;
    }
    if (m.y < 118) { m.y = Math.min(118, m.y + 75 * dt); return; }
    const rage = m.hp < m.max / 2 ? 1.4 : 1;
    if (m.act !== 'lance' || m.lance < 1) m.x += m.vx * rage * dt; else m.x += clamp(S.x - m.x, -1, 1) * 78 * rage * dt;
    if (m.x < 170) m.vx = Math.abs(m.vx); if (m.x > 630) m.vx = -Math.abs(m.vx);
    m.open += ((m.act ? 1 : 0) - m.open) * Math.min(1, dt * 6);
    m.t -= dt * rage;
    if (!m.act) {
      if (m.t > 0) return;
      m.act = ['fan', 'swarm', 'lance'][m.turn++ % 3]; m.k = 0; m.t = m.act === 'lance' ? 4.2 : 3.6; m.lance = 0;
      if (m.act === 'lance') g.audio.play('alarm');
      return;
    }
    m.k -= dt * rage;
    if (m.act === 'fan' && m.k <= 0) {
      m.k = 0.62;
      const guns = m.guns.filter((q) => q.hp > 0), from = guns.length ? guns.map((q) => q.s * 92) : [0];
      from.forEach((ox) => { for (let i = -1; i <= 1; i++) { const a = Math.atan2(PY - m.y, S.x - m.x - ox) + i * 0.3 + (r() - 0.5) * 0.12; bolt(g, S, m.x + ox, m.y + 26, Math.cos(a) * 215, Math.sin(a) * 215, true); } });
      g.audio.play('enemyShot', { x: m.x, rate: 0.7 });
    } else if (m.act === 'swarm' && m.k <= 0 && S.raiders.length < 9) {
      m.k = 0.5;
      const e = raider(r() < 0.3 ? 'split' : 'bee', null); e.x = m.x; e.y = m.y + 40;
      S.raiders.push(e); startDive(g, S, e);
      if (r() < 0.16) e.drop = pick(['spread', 'laser', 'rapid'], r);
    } else if (m.act === 'lance') {
      const was = m.lance; m.lance += dt;
      if (was < 1.1 && m.lance >= 1.1) { g.audio.play('beam'); g.fx.shake(6, 0.5); }
      if (m.lance > 1.1 && m.lance < 3.4 && Math.abs(S.x - m.x) < 24 + 12 + gun(S)) hurt(g, S, m.x);
    }
    if (m.t <= 0) { m.act = ''; m.t = 1.3; m.lance = 0; }
  }
  /** Returns true if the shot at (x, y) struck the ship. */
  function strikeMothership(g, S, x, y, dmg) {
    const m = S.ms;
    if (!m || m.dying > 0 || m.y < 100) return false;
    for (const q of m.guns) {
      if (q.hp > 0 && Math.abs(x - m.x - q.s * 92) < 18 && Math.abs(y - m.y - 22) < 18) {
        q.hp -= dmg; q.hot = 0.08; g.audio.play('hit', { x: x });
        if (q.hp <= 0) { g.fx.explode(m.x + q.s * 92, m.y + 22, { color: '#ff8a00', scale: 1.6 }); g.fx.shake(7, 0.3); g.audio.play('bigExplode', { x: x }); link(g, S); points(g, S, 1000, x, y); }
        return true;
      }
    }
    if (Math.abs(x - m.x) < 27 && y < m.y + 34 && y > m.y - 40) {
      if (m.open > 0.5) {
        m.hp -= dmg; m.hot = 0.07; S.chainT = 2.6; g.addScore(20 * mult(S)); g.audio.play('hit', { x: x, rate: 1.25 });
        g.fx.burst(x, m.y + 32, { color: PINK, count: 5, speed: 170, life: 0.3, streak: true });
        if (m.hp <= 0) { m.dying = 2.4; m.act = ''; S.bolts = []; S.raiders.slice().forEach((e) => kill(g, S, e)); g.fx.hitstop(0.15); g.music.stop(); }
        return true;
      }
    }
    if (Math.abs(x - m.x) < 118 && y < m.y + 22 - Math.abs(x - m.x) * 0.12 && y > m.y - 40) {
      if (m.clang <= 0) { m.clang = 0.09; g.audio.play('clang', { x: x }); }
      g.fx.burst(x, y, { color: WHITE, count: 3, speed: 100, life: 0.2, size: 2 });
      return true;
    }
    return false;
  }

  // ---- shots, bolts, drops, nova ----------------------------------------------------------
  function updateShots(g, S, dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i];
      s.x += s.vx * dt; s.y += s.vy * dt;
      let gone = s.y < -20 || s.x < -10 || s.x > W + 10;
      const reach = s.laser ? 16 : 9;
      if (!gone) for (const e of S.raiders) {
        if (e.dead || s.hit.indexOf(e) >= 0 || Math.abs(e.x - s.x) > KIND[e.kind].r + 2 || Math.abs(e.y - s.y) > KIND[e.kind].r + reach) continue;
        wound(g, S, e, 1);
        if (s.laser) s.hit.push(e); else { gone = true; break; }
      }
      if (!gone && strikeMothership(g, S, s.x, s.y, s.laser ? 2 : 1)) gone = true;
      if (gone) dropShot(S, i);
    }
    S.raiders = S.raiders.filter((e) => !e.dead);
    const w = 11 + gun(S);
    S.bolts = S.bolts.filter((b) => {
      b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
      if (b.y > H + 20 || b.x < -20 || b.x > W + 20) return false;
      if (alive(S) && S.safe <= 0 && Math.abs(b.x - S.x) < w + 2 && Math.abs(b.y - PY) < 13) { hurt(g, S, b.x); return false; }
      return true;
    });
    S.drops = S.drops.filter((d) => {
      d.t += dt; d.y += 105 * dt; d.x = clamp(d.x + Math.sin(d.t * 3) * 30 * dt, 20, 780);
      if (alive(S) && Math.abs(d.x - S.x) < 26 + gun(S) && Math.abs(d.y - PY) < 26) {
        if (d.kind === 'shield') S.shield = true; else { S.weapon = d.kind; S.weaponT = 14; }
        g.audio.play('powerup', { x: d.x }); g.fx.ring(S.x, PY, { color: DROP[d.kind][1], r: 60 });
        g.fx.text(S.x, PY - 34, d.kind.toUpperCase(), { color: DROP[d.kind][1], size: 11 }); g.addScore(500);
        return false;
      }
      return d.y < H + 20;
    });
    const n = S.wave;
    if (n) {
      n.r += 900 * dt;
      const inside = (o) => Math.hypot(o.x - n.x, o.y - n.y) < n.r;
      S.bolts = S.bolts.filter((b) => !inside(b));
      S.raiders.slice().forEach((e) => { if (!e.dead && e.y > -10 && n.hit.indexOf(e) < 0 && inside(e)) { n.hit.push(e); wound(g, S, e, 3); } });
      S.raiders = S.raiders.filter((e) => !e.dead);
      if (S.ms && n.hit.indexOf(S.ms) < 0 && inside(S.ms) && S.ms.dying <= 0) { n.hit.push(S.ms); const o = S.ms.open; S.ms.open = 1; strikeMothership(g, S, S.ms.x, S.ms.y, 10); if (S.ms) S.ms.open = o; }
      if (n.r > 1000) S.wave = null;
    }
  }

  function updateStage(g, S, dt) {
    if (S.clear > 0) {
      S.clear -= dt;
      if (S.clear <= 0) { g.setLevel(g.level + 1); startStage(g); }
      return;
    }
    const busy = S.raiders.length || S.waveAt < S.waves.length || S.ms || S.capture || S.rescue || S.drops.some((d) => d.y < PY) || S.down > 0;
    if (busy) return;
    if (S.type === 'parade') {
      const all = S.hits >= 40;
      g.addScore(all ? 10000 : S.hits * 100);
      S.banner = { t: 2.6, a: all ? 'PERFECT!' : S.hits + ' OF 40', b: all ? 'BONUS 10,000' : 'BONUS ' + (S.hits * 100).toLocaleString('en-US') };
      S.clear = 2.7; g.audio.play(all ? 'highscore' : 'levelup');
      if (all) g.medal('perfect');
    } else { S.clear = 1.1; g.audio.play('levelup'); }
  }

  // ---- autopilot ------------------------------------------------------------------------------
  /** Scores a row of places to stand: dodge first, then line up a shot. */
  function autopilot(g, out) {
    const S = g.state;
    if (!alive(S)) return;
    const targets = S.raiders.filter((e) => e.y > 0 && e.y < PY - 60 && e.dist >= 0);
    const lead = (e) => e.x + clamp(e.vx, -260, 260) * (PY - e.y) / 700;
    let best = S.x, low = Infinity;
    const w = 20 + gun(S);
    for (let x = 30 + gun(S); x <= 770 - gun(S); x += 20) {
      const d = Math.abs(x - S.x);
      if (d > 260) continue;
      let c = d * 0.012;
      for (const b of S.bolts) {
        const t = (PY - b.y) / b.vy;
        if (t < 0 || t > 1.1) continue;
        const hit = Math.abs(b.x + b.vx * t - x);
        if (hit < w + 8) c += 14 * (1.3 - t);
      }
      for (const e of S.raiders) {
        if (e.state === 'beam' || e.state === 'beamGo') { if (Math.abs(e.x - x) < 95) c += 7; } else if (e.y > 300 && e.state !== 'form') {
          const near = Math.abs(e.x + clamp(e.vx, -300, 300) * 0.25 - x);
          if (near < w + 26) c += 10 * e.y / PY;
        }
      }
      if (S.ms && S.ms.act === 'lance' && Math.abs(S.ms.x - x) < 80) c += 25;
      for (const p of S.drops) if (p.y > 200 && Math.abs(p.x - x) < 24) c -= 3;
      let aimAt = 400;
      for (const e of targets) aimAt = Math.min(aimAt, Math.abs(lead(e) - x) + (e.captive ? -60 : 0));
      if (S.ms) aimAt = Math.min(aimAt, Math.abs(S.ms.x + (S.ms.act ? 0 : 92) - x));
      c += aimAt * 0.02;
      if (c < low) { low = c; best = x; }
    }
    if (best - S.x > 8) out.right = true; else if (S.x - best > 8) out.left = true;
    const lined = targets.some((e) => Math.abs(lead(e) - S.x) < 22 + gun(S)) || (S.ms && Math.abs(S.ms.x - S.x) < 120);
    out.a = lined && Math.floor(g.time * 12) % 2 === 0;
    out.b = S.nova >= 1 && (S.bolts.length > 5 || (S.ms && S.ms.act === 'fan'));
  }

  // ---- drawing ----------------------------------------------------------------------------------
  const DROP = { spread: ['S', '#ff8a00'], laser: ['L', PINK], rapid: ['R', GOLD], shield: ['O', CYAN] };
  const SKIES = [['#14406e', '#3b1466'], ['#5a1350', '#13306b'], ['#0d4a45', '#2b1a6b'], ['#5b2412', '#4a1259'], ['#4d0f2c', '#1d0f4d']];

  function sky(g, ctx, S) {
    const n = (Math.max(1, g.level) - 1) % SKIES.length;
    ctx.drawImage(g.draw.layer('sky' + n, 400, 300, (c) => {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const x = Math.random() * 400, y = Math.random() * 300, r = 70 + Math.random() * 130, q = c.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, SKIES[n][i % 2]); q.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = 0.3; c.fillStyle = q; c.fillRect(0, 0, 400, 300);
      }
    }), 0, 0, W, H);
    for (const s of S.stars) {
      const y = (s.y + S.scroll * s.z) % H;
      ctx.globalAlpha = s.z * (0.65 + 0.35 * Math.sin(S.clock * s.tw + s.x));
      ctx.fillStyle = s.c; ctx.fillRect(s.x, y, s.z > 0.75 ? 2 : 1.3, s.z > 0.75 ? 2 + S.warp * 26 * s.z : 1.3 + S.warp * 12);
    }
    ctx.globalAlpha = 1;
  }

  function drawBeam(ctx, S, e) {
    const grow = clamp(Math.min(e.beam / 0.7, (3.4 - e.beam) / 0.5), 0, 1), top = e.y + 16, end = top + (H - top) * grow;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let y = top; y < end; y += 9) {
      const k = (y / 60 - S.clock * 4) % 1, w = beamHalf(y, e.y);
      ctx.globalAlpha = 0.16 + 0.34 * (k < 0 ? k + 1 : k);
      ctx.fillStyle = Math.floor(y / 27) % 2 ? CYAN : '#5a7dff'; ctx.fillRect(e.x - w, y, w * 2, 6);
    }
    ctx.restore();
  }

  function drawMothership(g, ctx, S) {
    const m = S.ms, sp = g.sprites, jit = m.dying > 0 ? (Math.random() - 0.5) * 6 : 0;
    if (m.act === 'lance') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (m.lance < 1.1) { ctx.globalAlpha = 0.25 + 0.3 * (Math.floor(m.lance * 14) % 2); ctx.fillStyle = PINK; ctx.fillRect(m.x - 2, m.y + 30, 4, H); } else if (m.lance < 3.4) {
        [[34, 0.25, PINK], [22, 0.5, PINK], [9, 1, '#ffffff']].forEach((l) => { ctx.globalAlpha = l[1]; ctx.fillStyle = l[2]; const w = l[0] + Math.sin(S.clock * 50) * 2; ctx.fillRect(m.x - w, m.y + 30, w * 2, H); });
        g.draw.halo(ctx, m.x, PY + 30, 90, PINK, 0.7);
      }
      ctx.restore();
    }
    g.draw.halo(ctx, m.x, m.y, 190, VIOLET, 0.4);
    sp.draw(ctx, 'hull', m.x + jit, m.y, { frame: Math.floor(S.clock * 4) });
    m.guns.forEach((q) => { if (q.hp > 0) sp.draw(ctx, 'turret', m.x + q.s * 92 + jit, m.y + 24, { hot: q.hot > 0 }); });
    // the hatch: closed is armour, open is the only soft spot
    ctx.fillStyle = '#12041f'; ctx.fillRect(m.x - 26 + jit, m.y + 6, 52, 30);
    if (m.open > 0.05) {
      const r = 13 * m.open + Math.sin(S.clock * 9) * 1.5;
      g.draw.halo(ctx, m.x, m.y + 21, 54 * m.open, PINK, 0.9);
      ctx.fillStyle = m.hot > 0 ? '#fff' : PINK; ctx.beginPath(); ctx.arc(m.x + jit, m.y + 21, Math.max(1, r), 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(m.x + jit, m.y + 21, Math.max(0.5, r * 0.45), 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#8f7bb8'; const gate = 26 * (1 - m.open);
    ctx.fillRect(m.x - 26 + jit, m.y + 6, gate, 30); ctx.fillRect(m.x + 26 - gate + jit, m.y + 6, gate, 30);
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 26, 300, 7);
    ctx.fillStyle = m.hp < m.max / 2 ? RED : PINK; ctx.fillRect(250, 26, 300 * clamp(m.hp / m.max, 0, 1), 7);
  }

  function drawFighter(g, ctx, x, S) {
    g.draw.halo(ctx, x, PY + 19, 13 + Math.random() * 5, '#ff8a00', 0.9);
    g.draw.halo(ctx, x, PY, 34, CYAN, 0.28);
    g.sprites.draw(ctx, 'ship', x, PY + S.recoil * 3, { rot: S.tilt * 0.13 });
  }

  // ---- boot -----------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'galaxy-raiders',
    hud: ['lives', 'level'], levelName: 'STAGE',
    controlsHelp: [[['left', 'right'], 'Move'], ['a', 'Fire'], ['b', 'Nova, when charged', 'remix']],
    sounds: {
      dive: [['triangle', 900, 260, 0, 0.55, 0.07]],
      enemyShot: [['square', 520, 190, 0, 0.12, 0.05]],
      pierce: [['sawtooth', 1900, 420, 0, 0.13, 0.08], ['pulse', 950, 210, 0, 0.13, 0.07]],
      beam: [['sine', 220, 700, 0, 1.4, 0.13], ['sine', 226, 716, 0, 1.4, 0.13]],
      captured: [['triangle', 880, 110, 0, 1.4, 0.2]],
      clang: [['square', 1450, 1200, 0, 0.05, 0.06], ['triangle', 2100, 1900, 0, 0.08, 0.08]],
      nova: [['sine', 70, 700, 0, 0.5, 0.35], ['noise', 2600, 'lowpass', 0.05, 0.8, 0.35]]
    },
    music: {
      stage: { bpm: 126, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'A2 . A2 A2 . A2 . A2 A2 . A2 A2 . C3 . D3 F2 . F2 F2 . F2 . F2 G2 . G2 G2 . G2 . E2' },
        { drums: 'k...h...s...h.h.', vol: 0.8 },
        { wave: 'pulse', vol: 0.035, echo: true, notes: 'A4 - - . E4 . G4 . A4 - - - . . . . C5 - - . B4 . G4 . B4 - - - E4 - - - A4 - - . E4 . G4 . D5 - - - . C5 . B4 A4 - - . F4 . A4 . G4 - - - . . . .' },
        { wave: 'pulse', vol: 0.022, min: 0.35, notes: 'A5 E5 C5 E5 A5 E5 C5 E5 A5 E5 C5 E5 A5 E5 C5 E5 F5 C5 A4 C5 F5 C5 A4 C5 G5 D5 B4 D5 G5 D5 B4 D5' },
        { drums: '..h...h.k.h...hh', vol: 0.8, min: 0.55 }] },
      parade: { bpm: 142, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'C3 . G2 . C3 . G2 . F2 . C3 . F2 . C3 . A2 . E3 . A2 . E3 . G2 . D3 . G2 . B2 .' },
        { drums: 'k.h.s.h.k.h.s.hh', vol: 0.7 },
        { wave: 'pulse', vol: 0.036, echo: true, notes: 'E5 . G5 . C6 - . G5 A5 . F5 . A5 - . . C6 . B5 . A5 - . E5 G5 . A5 . B5 - - .' }] },
      boss: { bpm: 138, layers: [
        { wave: 'sawtooth', vol: 0.075, notes: 'E2 E2 . E2 E2 . F2 . E2 E2 . E2 G2 . F2 . E2 E2 . E2 E2 . F2 . Bb2 . A2 . G2 . F2 .' },
        { drums: 'k..kh.k.s..kh.h.', vol: 0.9 },
        { wave: 'pulse', vol: 0.035, echo: true, notes: 'E4 - - - . . B4 - Bb4 - - - . . . . G4 - - - . . F4 - E4 - - - . . . . E5 - - - . . D5 - B4 - - - Bb4 - - - A4 - G4 - F4 - G4 - E4 - - - . . . .' },
        { wave: 'pulse', vol: 0.022, min: 0.4, notes: 'E5 . B4 . E5 . F5 . E5 . B4 . Bb4 . B4 .' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, {
        x: 400, tilt: 0, recoil: 0, safe: 0, down: 0, dual: false, shield: false, weapon: '', weaponT: 0, trigger: 0,
        shots: [], volleys: [], bolts: [], drops: [], raiders: [], nova: 0, wave: null, chain: 0, chainT: 0,
        capture: null, rescue: null, breath: 0, clock: 0, scroll: 0, warp: 1, nextLife: g.rules === 'classic' ? 20000 : 30000,
        stars: new Array(130).fill(0).map(() => ({ x: Math.random() * W, y: Math.random() * H, z: 0.2 + Math.random() * 0.8, tw: 1 + Math.random() * 4, c: pick([WHITE, WHITE, '#9fd8ff', '#ffd9a0', '#ffb0d8'], Math.random) }))
      });
      g.setLives(3); g.setLevel(1);
      startStage(g);
      // The demo skips straight to the good part.
      if (g.demo) S.banner.t = 0.4;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt;
      S.warp += ((S.clear > 0 || S.banner.t > 0.6 ? 1 : 0) - S.warp) * Math.min(1, dt * 3);
      S.scroll += (60 + S.warp * 420) * dt;
      S.breath = Math.sin(S.clock * 1.5);
      S.banner.t = Math.max(0, S.banner.t - dt);

      updatePlayer(g, S, dt);
      if (S.type === 'mothership' && S.ms && S.banner.t < 0.5) updateMothership(g, S, dt);
      if (S.type !== 'mothership' && S.banner.t < 0.5) updateFleet(g, S, dt);
      updateRaiders(g, S, dt);
      updateCapture(g, S, dt);
      updateShots(g, S, dt);
      updateStage(g, S, dt);

      if (g.score >= S.nextLife) {
        S.nextLife += g.rules === 'classic' ? (S.nextLife === 20000 ? 50000 : 70000) : 80000;
        g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(S.x, PY - 50, 'EXTRA FIGHTER', { color: LIME, size: 12, life: 1.5 });
      }
      const out = S.raiders.filter((e) => e.state === 'dive').length;
      g.music.danger(out * 0.13 + S.bolts.length * 0.03 + (S.waveAt >= S.waves.length && S.raiders.length < 8 ? 0.3 : 0) + (S.ms && S.ms.hp < S.ms.max / 2 ? 0.6 : 0) + (g.lives <= 1 ? 0.15 : 0));
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, beat = Math.floor(S.clock * 2.4);
      sky(g, ctx, S);
      if (S.ms) drawMothership(g, ctx, S);

      for (const e of S.raiders) {
        if (e.state === 'beam') drawBeam(ctx, S, e);
        if (e.dist < 0 && e.state === 'path') continue;
        if (e.captive) sp.draw(ctx, 'lost', e.x + Math.sin(e.rot) * 30, e.y - Math.cos(e.rot) * 30, { rot: e.rot });
        g.draw.halo(ctx, e.x, e.y, 27, KIND[e.kind].color, 0.3);
        if (e.drop) g.draw.halo(ctx, e.x, e.y, 34 + Math.sin(S.clock * 10) * 7, DROP[e.drop][1], 0.8);
        sp.draw(ctx, e.kind === 'boss' && e.hp < 2 && S.type === 'fleet' ? 'hurt' : e.kind, e.x, e.y, { frame: e.state === 'form' ? beat : Math.floor(S.clock * 9), rot: e.rot, hot: e.hot > 0 });
      }

      for (const s of S.shots) {
        const c = s.laser ? PINK : S.weapon === 'spread' ? '#ff8a00' : CYAN, h = s.laser ? 34 : 15;
        g.draw.halo(ctx, s.x, s.y, 15, c, 0.75);
        ctx.fillStyle = c; ctx.fillRect(s.x - 2, s.y - h / 2, 4, h);
        ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 1, s.y - h / 2, 2, h);
      }
      for (const b of S.bolts) {
        g.draw.halo(ctx, b.x, b.y, b.big ? 18 : 14, b.big ? PINK : RED, 0.8);
        const r = (b.big ? 5 : 3.5) + Math.sin(b.t * 24);
        ctx.fillStyle = b.big ? PINK : RED; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.5, 0, TAU); ctx.fill();
      }
      for (const d of S.drops) {
        const q = DROP[d.kind];
        g.draw.halo(ctx, d.x, d.y, 30, q[1], 0.6);
        ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = q[1]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(d.x, d.y, 13, 0, TAU); ctx.fill(); ctx.stroke();
        g.draw.text(ctx, q[0], d.x + 1, d.y + 6, { size: 12, color: q[1], align: 'center' });
      }
      if (S.wave) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = CYAN;
        [[26, 0.2], [10, 0.5], [3, 1]].forEach((l) => { ctx.lineWidth = l[0]; ctx.globalAlpha = l[1]; ctx.beginPath(); ctx.arc(S.wave.x, S.wave.y, S.wave.r, 0, TAU); ctx.stroke(); });
        ctx.restore();
      }

      if (S.capture) sp.draw(ctx, 'ship', S.capture.x, S.capture.y, { rot: S.capture.t * 9 });
      if (S.rescue) { g.draw.halo(ctx, S.rescue.x, S.rescue.y, 40, CYAN, 0.6); sp.draw(ctx, 'ship', S.rescue.x, S.rescue.y, { rot: S.rescue.t < 0.7 ? S.rescue.t * 9 : 0 }); }
      if (alive(S) && (S.safe <= 0 || Math.floor(S.safe * 12) % 2 === 0)) {
        (S.dual ? [-17, 17] : [0]).forEach((o) => drawFighter(g, ctx, S.x + o, S));
        if (S.shield) {
          ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(S.clock * 8) * 0.25;
          ctx.beginPath(); ctx.arc(S.x, PY, 28 + gun(S), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }

      for (let i = 0; i < Math.min(6, g.lives - 1); i++) sp.draw(ctx, 'ship', 26 + i * 24, 583, { scale: 0.6 });
      if (g.rules === 'remix') {
        const full = S.nova >= 1;
        g.draw.text(ctx, 'NOVA', 640, 588, { size: 8, color: full && Math.floor(S.clock * 5) % 2 ? '#fff' : CYAN });
        ctx.fillStyle = 'rgba(234,246,255,.18)'; ctx.fillRect(680, 580, 96, 8);
        ctx.fillStyle = CYAN; ctx.fillRect(680, 580, 96 * S.nova, 8);
        if (mult(S) > 1) {
          g.draw.text(ctx, 'x' + mult(S), 776, 40, { size: 20, color: CYAN, align: 'right', glow: true });
          ctx.fillStyle = CYAN; ctx.fillRect(776 - 50 * clamp(S.chainT / 2.6, 0, 1), 48, 50 * clamp(S.chainT / 2.6, 0, 1), 3);
        }
        if (S.weapon) g.draw.text(ctx, S.weapon.toUpperCase() + ' ' + Math.ceil(S.weaponT), 400, 588, { size: 8, color: DROP[S.weapon][1], align: 'center' });
      }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, 310, { size: 24, color: S.banner.a === 'WARNING' ? RED : CYAN, align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 342, { size: 10, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

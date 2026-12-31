/*!
 * games/retro-tennis/game.js
 * Retro Tennis, Location No. 4. After Pong (1972).
 *
 * Classic: two paddles, one ball, eight contact zones per paddle, first to 11.
 * Win and a better opponent sits down. Lose a match and the run is over.
 * Remix: hold A to charge a power or curve shot, a rally pot that only the
 * point winner collects, a trick court per match, named rivals, and a champion
 * every fifth match.
 * A second player can take the right paddle at any time, in either mode.
 */
(function () {
  'use strict';

  const W = 800, TAU = Math.PI * 2;
  const TOP = 30, BOT = 570, MID = 300, PW = 14, PLAYER_X = 42, RIVAL_X = 758, PH = 92, BR = 8, GOAL = 11;
  const WHITE = '#eaf6ff', ICE = '#7fc4ff', PINK = '#ff2ec4', GOLD = '#ffe600', CYAN = '#00f0ff', RED = '#ff3355', LIME = '#39ff6a', VIOLET = '#a94dff', ORANGE = '#ff8a00';
  const MAX_V = 940;
  const ZONES = [-50, -34, -17, -3, 3, 17, 34, 50].map((d) => d * Math.PI / 180); // the old eight-segment paddle
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- pixel art (left half; the engine mirrors it) -----------------------------
  const PAL = { r: '#ff4a5a', R: '#a81f35', s: '#ffc79a', S: '#d99566', k: '#160f1e', w: '#ffffff', g: '#b9c2cc', G: '#7d8894', b: '#3f7bff', y: '#ffd400', p: '#ff6ad0', v: '#7a45e8', V: '#4b259c', o: '#ff8a00', t: '#46e0b8' };
  const ART = {
    gus: [['..rrrrr', '.rrrrrr', '.rrrrww', 'RRRRRRR', '..sssss', '..swkss', '..sssss', '.SssssS', '..ggggg', '..ggSkk', '...ssss', '..bbsss', '.bbbbbb', 'bbbbwbb']],
    twin: [['...yyyy', '..yyyyy', '.yyyyyy', '.yyssss', '.ysskss', '.ysssss', '..spsss', '...sskk', '....sss', '..ttttt', '.tttttt', '.ttwttt']],
    prof: [['....sss', '...ssss', '..sssss', 'g.sssss', 'gkkkkkk', 'gkwwwkS', '.kwkwks', '.kkkkks', '..sssss', '...sskk', '....sss', '..wwwwr', '.wwwwwr', '.wwwwwR']],
    blink: [['...vvvv', '..vvvvv', '.vvvvvv', '.vVVVVV', '.vsssss', '.vswkss', '.vsssss', '.vVVVVV', '..vvvvv', '...vvvv', '.oovvvv', '..ooooo', '.vvvvvv', '.vvvvvv']],
    house: [['......r', '....rrr', '..rrrrr', 'rrrrrrr', '.wwwwww', '.wyyyww', '.wykyww', '.wyyyww', '.wwwwww', '.wgwgkk', '.wwwwkk', '.wgwgkk']],
    crab: [
      ['oo.....', 'o.o..k.', 'oo..ow.', '.o..oo.', '..ooooo', '.oooooo', 'o.ooooo', '.o.o.o.', 'o..o..o'],
      ['.oo....', '.o.o.k.', '.oo.ow.', '..o.oo.', '..ooooo', '.oooooo', '.oooooo', 'o.o.o..', '.o..o.o']]
  };
  const DIGITS = [['111', '101', '101', '101', '111'], ['010', '110', '010', '010', '111'], ['111', '001', '111', '100', '111'], ['111', '001', '111', '001', '111'], ['101', '101', '111', '001', '001'], ['111', '100', '111', '001', '111'], ['111', '100', '111', '101', '111'], ['111', '001', '001', '001', '001'], ['111', '101', '111', '101', '111'], ['111', '101', '111', '001', '111']];

  // ---- who is across the net --------------------------------------------------------
  const RIVALS = [
    { name: 'GUS', line: 'BIG PADDLE. BAD KNEES.', art: 'gus', color: ORANGE, h: 118, slow: 0.8, style: 'wall', court: 'bumpers', hue: ['#3a1c06', '#102c4a'] },
    { name: 'THE TWINS', line: 'THEY SHARE EVERYTHING BUT THE COURT', art: 'twin', color: '#46e0b8', h: 66, slow: 0.95, style: 'twins', court: 'split', hue: ['#06382e', '#33114a'] },
    { name: 'THE PROFESSOR', line: 'EVERY SHOT HAS A THEORY', art: 'prof', color: GOLD, h: 82, slow: 0.86, style: 'curve', court: 'wind', hue: ['#38300a', '#0a2f45'] },
    { name: 'BLINK', line: 'WATCH THE GHOST, NOT THE PADDLE', art: 'blink', color: VIOLET, h: 80, slow: 0.42, style: 'blink', court: 'portals', hue: ['#270d52', '#0a3240'] },
    { name: 'THE HOUSE', line: 'THE HOUSE USUALLY WINS', art: 'house', color: RED, h: 160, slow: 0.58, style: 'house', court: 'open', hue: ['#470c1c', '#1a1450'] }
  ];
  const COURT_NAME = { bumpers: 'BUMPER COURT', split: 'THE SPLITTER', wind: 'DRAFTY COURT', portals: 'TWO DOORS', open: 'THE BIG ROOM' };

  function skill(m, R) {
    if (R && m > 5) m = 4 + (m - 5) * 0.6; // a second lap starts a little easier than the champion left off
    return { speed: Math.min(620, 325 + 32 * (m - 1)) * (R ? R.slow : 1), react: Math.max(0.06, 0.17 - 0.012 * m), err: Math.max(13, 43 - 4 * m), guess: Math.min(1, 0.25 + 0.15 * m) };
  }

  // ---- match set-up ---------------------------------------------------------------------
  function paddle(side, x, h, zone) { return { side: side, x: x, y: zone ? (zone[0] + zone[1]) / 2 : MID, h: h, base: h, zone: zone || [TOP, BOT], vy: 0, dir: 0, charge: 0, held: 0, spent: false, hot: 0, big: 0, small: 0, read: 0, goal: MID, aim: 0, plan: 0, ghost: null, wait: 0 }; }

  function startMatch(g) {
    const S = g.state, r = g.rng('stage' + g.level), remix = g.rules === 'remix', m = g.level;
    S.pts = [0, 0]; S.balls = []; S.rally = 0; S.pot = 0; S.toPlayer = false; S.house = 0; S.points = 0;
    S.net = [0, 0]; S.token = null; S.crab = null; S.dark = 0; S.wantDark = 0; S.sweep = 0;
    S.bumpers = []; S.portals = []; S.orb = null; S.wind = 0; S.windTo = 0; S.windT = 0;
    S.left = [paddle(-1, PLAYER_X, PH)];
    S.left[0].y = S.me.y || MID; S.me = S.left[0];
    if (S.friend) {
      S.rival = { name: 'PLAYER TWO', line: 'FIRST TO 11. BE NICE.', art: '', color: LIME, style: 'human', hue: ['#0c3a18', '#0c2a48'] };
      S.right = [paddle(1, RIVAL_X, PH)]; S.court = remix ? pick(['bumpers', 'split', 'wind', 'portals'], r) : 'open';
    } else if (!remix) {
      S.rival = { name: 'OPPONENT ' + m, line: ['FIRST TO 11', 'THIS ONE HAS PLAYED BEFORE', 'THIS ONE PRACTICES', 'THIS ONE BROUGHT A TOWEL', 'THIS ONE DOES NOT BLINK'][Math.min(4, m - 1)], art: '', color: ICE, style: 'plain', hue: ['#0d2036', '#101430'] };
      S.right = [paddle(1, RIVAL_X, PH)]; S.court = 'open';
    } else {
      const R = RIVALS[(m - 1) % 5];
      S.rival = R; S.court = m > 5 && R.style !== 'house' ? pick(['bumpers', 'split', 'wind', 'portals'], r) : R.court;
      S.right = R.style === 'twins' ? [paddle(1, RIVAL_X, R.h, [TOP, MID + 12]), paddle(1, RIVAL_X, R.h, [MID - 12, BOT])] : [paddle(1, RIVAL_X, R.h)];
    }
    S.skill = skill(m, S.rival.slow ? S.rival : null);
    dress(g, S, r);
    S.phase = 'intro'; S.t = 2.3;
    g.music.play(S.rival.style === 'house' ? 'boss' : remix ? 'lounge' : 'stage');
    if (S.rival.style === 'house') g.audio.play('alarm');
  }
  /** Put the court's furniture out. */
  function dress(g, S, r) {
    if (S.court === 'bumpers') S.bumpers = [[330, 150, 26], [470, 450, 26], [400, 300, 32]].map((q, i) => ({ x: q[0], y: q[1], y0: q[1], r: q[2], sway: i === 2 ? 105 : 55, sp: (i === 1 ? -1 : 1) * (0.7 + r() * 0.3), hot: 0 }));
    if (S.court === 'split') S.orb = { x: 400, y: 300, t: r() * 6, on: true };
    if (S.court === 'portals') S.portals = [{ x: 290, y: 190, y0: 190, c: CYAN }, { x: 510, y: 410, y0: 410, c: ORANGE }];
    if (S.court === 'wind') { S.windT = 2; }
  }

  // ---- serving and the ball ------------------------------------------------------------------
  const baseSpeed = (g) => Math.min(560, 440 + 16 * (g.level - 1));
  function ball(x, y, a, v, dir) { return { x: x, y: y, vx: Math.cos(a) * dir, vy: Math.sin(a), v: v, boost: 1, spin: 0, last: 0, bent: false, trail: [], cool: 0, gone: false }; }
  const speedOf = (b) => b.v * b.boost;

  function readyServe(S) { S.phase = 'serve'; S.t = 0; S.balls = []; S.rally = 0; S.pot = 0; if (S.orb) S.orb.on = true; }
  function serve(g, S, side) {
    const r = g.rng('serve'), remix = g.rules === 'remix';
    let b;
    if (remix) {
      const p = side < 0 ? S.me : S.right[0];
      b = ball(p.x - side * (PW / 2 + BR + 2), clamp(p.y, TOP + BR, BOT - BR), p.dir ? p.dir * 0.5 : (r() - 0.5) * 0.4, baseSpeed(g), -side);
      b.last = side;
    } else b = ball(400, 120 + r() * 360, (r() - 0.5) * 0.9, baseSpeed(g), S.toPlayer ? -1 : 1);
    S.balls = [b]; S.phase = 'rally'; S.t = 0;
    g.audio.play('paddle', { x: b.x });
  }

  /** Flat enough to keep crossing the net, whatever it bounced off. */
  function level(b, max) {
    let a = Math.atan2(b.vy, Math.abs(b.vx));
    a = clamp(a, -max, max);
    b.vx = (b.vx < 0 ? -1 : 1) * Math.cos(a); b.vy = Math.sin(a);
  }

  function offPaddle(g, S, b, p) {
    const remix = g.rules === 'remix', dir = -p.side, rel = clamp((b.y - p.y) / (p.h / 2 + BR * 0.5), -1, 1);
    let a = remix ? rel * 0.86 + clamp(p.vy / 460, -1, 1) * 0.13 : ZONES[clamp(Math.floor((rel + 1) * 4), 0, 7)];
    a = clamp(a, -0.92, 0.92);
    b.v = Math.min(MAX_V, b.v * 1.08); b.boost = 1; b.spin = 0; b.bent = false; b.last = p.side;
    if (p.charge > 0.3) { // power, plus a bend if the paddle was moving
      const k = p.charge;
      b.boost = 1 + 0.42 * k;
      if (p.dir) { b.spin = p.dir * (1.1 + 1.1 * k); b.bent = true; a = clamp(a - p.dir * 0.42, -0.95, 0.95); }
      g.audio.play('power', { x: b.x }); g.fx.ring(b.x, b.y, { color: b.bent ? VIOLET : ORANGE, r: 50 + 50 * k }); g.fx.shake(3 + 4 * k, 0.18); g.fx.hitstop(0.03 * k);
      if (p.side < 0) S.pot += 40;
    }
    p.charge = 0; p.held = 0; p.spent = true;
    b.vx = Math.cos(a) * dir; b.vy = Math.sin(a);
    b.x = p.x + dir * (PW / 2 + BR + 0.5);
    p.hot = 1; S.rally++; S.pot += 10; S.plan = 0;
    if (p.side < 0 && !S.friend) g.addScore(10);
    if (S.rally === 25 && !S.friend) { g.medal('rally'); g.fx.text(400, 250, 'RALLY OF 25', { size: 14, color: GOLD, life: 1.6 }); g.audio.play('coin'); }
    g.audio.play('paddle', { x: b.x, rate: 1 + Math.min(S.rally, 24) * 0.012 });
    g.fx.burst(b.x, b.y, { color: [p.side < 0 ? WHITE : S.rival.color, WHITE], count: 9, speed: 210, life: 0.35, size: 2.5, angle: dir > 0 ? 0 : Math.PI, spread: 2.2, streak: true });
  }

  function moveBall(g, S, b, dt) {
    const dist = speedOf(b) * dt, steps = Math.max(1, Math.ceil(dist / 5));
    b.cool = Math.max(0, b.cool - dt);
    if (b.spin || S.wind) { // both bend the path without changing the pace
      const turn = b.spin * Math.sign(b.vx) * dt, c = Math.cos(turn), s = Math.sin(turn), x = b.vx * c - b.vy * s, y = b.vx * s + b.vy * c + S.wind * 0.75 * dt, n = Math.hypot(x, y);
      if (Math.abs(x) > 0.2) { b.vx = x / n; b.vy = y / n; }
      level(b, 1.08);
      b.spin *= Math.exp(-0.9 * dt);
    }
    for (let i = 0; i < steps && !b.gone; i++) {
      b.x += b.vx * dist / steps; b.y += b.vy * dist / steps;
      if ((b.y < TOP + BR && b.vy < 0) || (b.y > BOT - BR && b.vy > 0)) {
        b.y = clamp(b.y, TOP + BR, BOT - BR); b.vy = -b.vy; b.spin *= 0.4;
        g.audio.play('wall', { x: b.x }); S.rails.push({ x: b.x, y: b.y < MID ? TOP : BOT, t: 0 });
      }
      for (const p of b.vx < 0 ? S.left : S.right) {
        const edge = (b.x - p.x) * -p.side; // distance in front of the paddle's middle
        if (edge < PW / 2 + BR && edge > -PW && Math.abs(b.y - p.y) < p.h / 2 + BR + (p.side < 0 ? 2 : 0)) { offPaddle(g, S, b, p); return; }
      }
      const side = b.vx < 0 ? 0 : 1;
      if (S.net[side] && (side ? b.x > 782 : b.x < 18)) { // a saved ball, once
        S.net[side] = 0; b.vx = -b.vx; b.last = side ? 1 : -1; b.spin = 0; g.audio.play('powerup', { x: b.x }); g.fx.ring(b.x, b.y, { color: LIME, r: 120 });
      }
      if (S.court !== 'open' || S.crab || S.token || S.orb) furniture(g, S, b);
      if (b.x < -20 || b.x > W + 20) b.gone = true;
    }
  }

  function furniture(g, S, b) {
    for (const q of S.bumpers) {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1;
      if (d > q.r + BR) continue;
      const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny;
      b.x = q.x + nx * (q.r + BR + 0.5); b.y = q.y + ny * (q.r + BR + 0.5);
      if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; if (Math.abs(b.vx) < 0.05) b.vx = 0.05 * (nx < 0 ? -1 : 1); level(b, 1); }
      b.spin = 0; q.hot = 1; S.pot += 20;
      g.audio.play('bumper', { x: q.x }); g.fx.ring(q.x, q.y, { color: PINK, r: q.r + 34 }); g.fx.burst(b.x, b.y, { color: PINK, count: 6, speed: 150, life: 0.3 });
    }
    if (S.portals.length && b.cool <= 0) S.portals.forEach((q, i) => {
      if (b.cool > 0 || Math.abs(b.x - q.x) > 6 || Math.abs(b.y - q.y) > 46) return;
      const o = S.portals[1 - i];
      b.cool = 0.3; b.trail = [];
      b.y = clamp(o.y + (b.y - q.y), TOP + BR, BOT - BR); b.x = o.x;
      g.audio.play('portal', { x: o.x }); [q, o].forEach((z) => g.fx.ring(z.x, z.y, { color: z.c, r: 70 }));
      S.pot += 20;
    });
    const o = S.orb;
    if (o && o.on && Math.hypot(b.x - o.x, b.y - o.y) < 24 + BR && S.balls.length < 3) {
      o.on = false;
      const c = ball(b.x, b.y, 0, b.v * 0.86, 1), a = Math.atan2(b.vy, b.vx);
      c.vx = Math.cos(a + 0.3); c.vy = Math.sin(a + 0.3); b.vx = Math.cos(a - 0.3); b.vy = Math.sin(a - 0.3); b.v *= 0.86; b.spin = 0;
      level(b, 1); level(c, 1); c.last = b.last; S.balls.push(c); S.pot += 50;
      g.audio.play('split', { x: o.x }); g.fx.explode(o.x, o.y, { color: '#46e0b8', scale: 1.1 }); g.fx.text(o.x, o.y - 34, 'TWO BALLS', { color: '#46e0b8', size: 10 });
    }
    const k = S.token;
    if (k && Math.hypot(b.x - k.x, b.y - k.y) < 18 + BR && b.last) {
      S.token = null;
      const mine = b.last < 0, own = mine ? S.left : S.right, other = mine ? S.right : S.left;
      if (k.kind === 'G') own.forEach((p) => { p.big = 12; }); else if (k.kind === 'S') other.forEach((p) => { p.small = 12; }); else S.net[mine ? 0 : 1] = 1;
      const c = TOKEN[k.kind];
      g.audio.play('pickup', { x: k.x }); g.fx.ring(k.x, k.y, { color: c[1], r: 60 }); g.fx.text(mine ? 170 : 630, 200, c[0], { color: c[1], size: 11, life: 1.3 });
    }
    const q = S.crab;
    if (q && !q.dead && Math.abs(b.x - 400) < 20 && Math.abs(b.y - q.y) < 22) {
      q.dead = true; b.vx = -b.vx; b.vy = clamp(b.vy + (g.rng('crab')() - 0.5) * 0.9, -0.8, 0.8); level(b, 0.9); b.spin = 0;
      g.audio.play('crab', { x: 400 }); g.fx.explode(400, q.y, { color: ORANGE }); g.fx.text(400, q.y - 24, b.last < 0 ? 'CRAB! +250' : 'CRAB!', { color: ORANGE, size: 10 });
      if (b.last < 0 && !S.friend) g.addScore(250);
      b.last = 0;
    }
  }
  const TOKEN = { G: ['LONG PADDLE', LIME], S: ['SHORT RIVAL', RED], N: ['ONE FREE SAVE', CYAN] };

  // ---- points and matches ------------------------------------------------------------------------
  function point(g, S, b) {
    const mine = b.x > 400, i = mine ? 0 : 1;
    S.pts[i]++; S.points++; S.toPlayer = mine; S.flare = { side: i, t: 1 };
    const x = mine ? 740 : 60, y = clamp(b.y, 60, 540);
    g.fx.explode(x, y, { color: mine ? S.rival.color : WHITE, scale: 1.4 });
    if (mine) {
      const n = 100 + S.pot;
      if (!S.friend) { g.addScore(n); g.fx.text(640, y, '+' + n, { color: GOLD, size: 12 + Math.min(6, S.pot / 60), life: 1.2 }); if (b.bent && b.last < 0) { g.medal('curve'); g.fx.text(640, y + 24, 'CURVE!', { color: VIOLET, size: 11, life: 1.2 }); } }
      g.audio.play('point', { x: x });
    } else { g.audio.play('point', { x: x, rate: 0.62 }); g.fx.shake(6, 0.25); if (S.pot > 60 && g.rules === 'remix') g.fx.text(160, y, 'POT LOST', { color: RED, size: 10 }); }
    if (S.pts[i] < GOAL) {
      if (S.pts[i] === GOAL - 1) { g.audio.play('levelup'); g.fx.text(400, 210, 'MATCH POINT', { color: mine ? GOLD : RED, size: 14, life: 1.8 }); }
      if (S.rival.style === 'house' && mine && (S.pts[0] === 4 || S.pts[0] === 8)) changeHouse(g, S, S.pts[0] === 4 ? 1 : 2);
      return;
    }
    S.balls = []; S.phase = mine ? 'won' : 'lost'; S.t = mine ? 3 : 2.2; S.dark = S.wantDark = 0;
    g.fx.hitstop(0.12); g.fx.flash(mine ? '#ffffff' : RED, 0.3); g.fx.shake(10, 0.5);
    if (S.friend) { S.t = 9; g.audio.play('highscore'); return; }
    if (!mine) { g.audio.play('die'); g.music.stop(); return; }
    let bonus = 1000 + 250 * (g.level - 1);
    if (S.pts[1] === 0) { g.medal('shutout'); bonus += 2000; }
    if (S.rival.style === 'house') { g.medal('boss'); bonus += 4000; g.audio.play('bigExplode'); g.fx.explode(640, 300, { color: RED, scale: 4 }); g.fx.ring(640, 300, { color: WHITE, r: 420, life: 1, width: 8 }); }
    S.bonus = bonus; g.addScore(bonus); g.audio.play('highscore');
  }

  /** The champion's three tempers: one wide door, two hands, then one fast one in the dark. */
  function changeHouse(g, S, n) {
    S.house = n; S.balls.forEach((b) => { b.gone = true; });
    if (n === 1) { S.right = [paddle(1, RIVAL_X, 74, [TOP, MID + 16]), paddle(1, RIVAL_X - 60, 74, [MID - 16, BOT])]; S.skill.speed = skill(g.level).speed * 0.82; S.court = 'bumpers'; } else {
      S.right = [paddle(1, RIVAL_X, 92)]; S.skill.speed = skill(g.level).speed * 0.94; S.court = 'split'; S.bumpers = []; S.wantDark = 1;
    }
    dress(g, S, g.rng('stage' + g.level));
    S.shout = { t: 2, a: n === 1 ? 'THE HOUSE SHOWS BOTH HANDS' : 'THE HOUSE TURNS OUT THE LIGHTS' };
    g.fx.explode(RIVAL_X, MID, { color: RED, scale: 2.4 }); g.fx.shake(12, 0.6); g.audio.play('alarm'); g.audio.play('explode', { x: 740 });
  }

  // ---- paddles ----------------------------------------------------------------------------------------
  function charge(g, S, p, held, dt) {
    if (g.rules !== 'remix') return;
    if (!held) { p.spent = false; p.held = 0; p.charge = Math.max(0, p.charge - dt * 5); return; }
    if (p.spent) { p.charge = 0; return; } // one press, one swing
    p.held += dt;
    if (p.held < 1.5) { const was = p.charge; p.charge = Math.min(1, p.held / 0.55); if (was < 1 && p.charge === 1) g.audio.play('charged', { x: p.x }); } else { p.spent = true; p.charge = 0; g.audio.play('fizzle', { x: p.x }); }
  }
  function slide(p, to, max, dt) {
    const was = p.y;
    p.y = clamp(p.y + clamp(to - p.y, -max * dt, max * dt), p.zone[0] + p.h / 2, p.zone[1] - p.h / 2);
    p.vy = (p.y - was) / Math.max(dt, 1e-4);
  }
  function grow(p, dt) {
    p.hot = Math.max(0, p.hot - dt * 5); p.big = Math.max(0, p.big - dt); p.small = Math.max(0, p.small - dt); p.wait = Math.max(0, p.wait - dt);
    p.h += (p.base * (p.big > 0 ? 1.45 : 1) * (p.small > 0 ? 0.62 : 1) - p.h) * Math.min(1, dt * 10);
  }

  /** Where a ball will be after t seconds, folding in the rails but not the court's tricks. */
  function foresee(b, t) {
    const lo = TOP + BR, span = BOT - TOP - BR * 2;
    let y = (b.y + b.vy * speedOf(b) * t - lo) % (span * 2);
    if (y < 0) y += span * 2;
    return lo + (y > span ? span * 2 - y : y);
  }
  function soonest(S, p) {
    let best = null, low = Infinity;
    for (const b of S.balls) {
      if (b.vx * p.side <= 0 || (b.x - p.x) * p.side > 0) continue;
      const t = Math.abs(p.x - b.x) / Math.max(1, Math.abs(b.vx) * speedOf(b));
      if (t < low) { low = t; best = b; }
    }
    return best && { b: best, t: low };
  }

  function think(g, S, p, dt) {
    const k = S.skill, r = g.rng('rival' + g.level), in_ = soonest(S, p), R = S.rival;
    p.read -= dt;
    if (p.read <= 0) {
      p.read = k.react * (0.7 + r() * 0.6);
      if (in_) {
        const y = foresee(in_.b, in_.t), seen = in_.b.y + (y - in_.b.y) * k.guess;
        p.goal = seen + (r() - 0.5) * 2 * k.err * (0.25 + Math.pow(speedOf(in_.b) / 540, 2.7)) * (1 + Math.max(0, S.rally - 7) * 0.16) /* long rallies wear everyone out */ + p.aim * p.h * 0.3;
      } else { p.goal = (p.zone[0] + p.zone[1]) / 2 + (r() - 0.5) * 60; p.aim = r() * 2 - 1; }
    }
    // Behind on points, the first two opponents tire a little less quickly than you do.
    const ease = g.level <= 2 ? clamp((S.pts[1] - S.pts[0]) * 0.035, 0, 0.25) : 0;
    if (R.style === 'blink') {
      if (p.ghost) { p.ghost.t -= dt; if (p.ghost.t <= 0) { g.fx.burst(p.x, p.y, { color: VIOLET, count: 14, speed: 160, life: 0.4 }); p.y = p.ghost.y; p.ghost = null; p.wait = 0.75; g.audio.play('blink', { x: p.x }); } } else if (in_ && in_.t < 0.8 && p.wait <= 0 && Math.abs(p.goal - p.y) > p.h * 0.42) p.ghost = { y: clamp(p.goal, TOP + p.h / 2, BOT - p.h / 2), t: 0.3 };
    }
    if (g.rules === 'remix' && in_ && (R.style === 'curve' || S.house === 2 || g.level > 5)) {
      if (p.plan === 0) p.plan = r() < (R.style === 'curve' ? 0.6 : 0.45) ? 1 : -1;
      if (p.plan === 1 && in_.t < 0.7) { p.charge = Math.min(1, p.charge + dt / 0.6); p.dir = p.aim < -0.25 ? -1 : p.aim > 0.25 ? 1 : 0; }
    } else { p.plan = 0; p.charge = 0; p.dir = 0; }
    slide(p, p.goal, k.speed * (1 - ease), dt);
  }

  function updatePaddles(g, S, dt) {
    const i = g.input, me = S.me, py = i.pointer.y;
    let dir = (i.isDown('down') ? 1 : 0) - (i.isDown('up') ? 1 : 0);
    if (S.mouseY === null) S.mouseY = py;
    if (Math.abs(py - S.mouseY) > 0.5) { S.mouseY = py; S.mouse = true; }
    if (dir) S.mouse = false;
    const pace = (g.rules === 'remix' ? 500 : 455) * (me.charge > 0 ? 0.8 : 1);
    if (S.mouse) { const d = S.mouseY - me.y; slide(me, S.mouseY, 850, dt); dir = Math.abs(d) > 9 ? Math.sign(d) : 0; } else slide(me, me.y + dir * 999, pace, dt);
    me.dir = dir;
    charge(g, S, me, i.isDown('a') || i.pointer.down, dt);
    S.left.forEach((p) => grow(p, dt));
    for (const p of S.right) {
      grow(p, dt);
      if (S.friend) {
        p.dir = (i.isDown2('down') ? 1 : 0) - (i.isDown2('up') ? 1 : 0);
        slide(p, p.y + p.dir * 999, pace, dt); charge(g, S, p, i.isDown2('a'), dt);
      } else if (S.phase === 'rally' || S.phase === 'serve') think(g, S, p, dt);
    }
  }

  // ---- the court between points ---------------------------------------------------------------------------
  function updateCourt(g, S, dt) {
    const r = g.rng('court' + g.level);
    for (const q of S.bumpers) { q.hot = Math.max(0, q.hot - dt * 4); q.y = q.y0 + Math.sin(S.clock * q.sp) * q.sway; }
    S.portals.forEach((q, i) => { q.y = q.y0 + Math.sin(S.clock * 0.55 + i * 2.2) * 95; });
    if (S.orb) { S.orb.t += dt; S.orb.y = 300 + Math.sin(S.orb.t * 0.9) * 170; }
    if (S.court === 'wind') {
      S.windT -= dt;
      if (S.windT < 1 && !S.windNext) { S.windNext = (S.windTo > 0 ? -1 : 1) * (0.6 + r() * 0.5); g.audio.play('wind'); } // arrows first, wind second
      if (S.windT <= 0) { S.windTo = S.windNext; S.windNext = 0; S.windT = 4.5 + r() * 3; }
      S.wind += (S.windTo - S.wind) * Math.min(1, dt * 3);
    } else S.wind = 0;
    S.dark += (S.wantDark - S.dark) * Math.min(1, dt * 2);
    if (g.rules === 'remix') {
      if (S.phase === 'rally' && !S.token && S.points % 3 === 1 && S.rally === 2 && S.lastToken !== S.points) { S.lastToken = S.points; S.token = { kind: pick(['G', 'S', 'N'], r), x: 400, y: 120 + r() * 360, t: 0, way: r() < 0.5 ? -1 : 1 }; g.audio.play('coin', { vol: 0.5 }); }
      if (S.token) { const k = S.token; k.t += dt; k.y += k.way * 60 * dt; if (k.y < 90 || k.y > 510) k.way = -k.way; if (k.t > 12) S.token = null; }
      if (g.level > 1 && S.phase === 'rally' && !S.crab && S.points % 4 === 2 && S.rally === 3) S.crab = { y: BOT + 20, t: 0, way: -1, dead: false };
      if (S.crab) { const q = S.crab; q.t += dt; q.y += q.way * 95 * dt; if (q.dead || q.y < TOP - 20) S.crab = null; }
    }
  }

  // ---- flow ---------------------------------------------------------------------------------------------------
  function updatePlay(g, S, dt) {
    const i = g.input, go = i.pressed('a') || i.pointer.pressed;
    S.t += S.phase === 'serve' || S.phase === 'rally' ? dt : -dt;
    if (S.phase === 'intro') { if (S.t <= 0 || (go && S.t < 1.7)) readyServe(S); return; }
    if (S.phase === 'serve') {
      const remix = g.rules === 'remix';
      if (S.friend) { if (remix && S.toPlayer ? i.isDown2('a') || S.t > 5 : go || (!remix && i.isDown2('a'))) { S.me.spent = S.right[0].spent = true; serve(g, S, S.toPlayer ? 1 : -1); } return; }
      if (remix && S.toPlayer) { if (S.t > 1.1) serve(g, S, 1); return; } // whoever lost the point serves
      if (S.t > 0.25 && (go || (S.points > 0 && S.t > 6))) { S.me.spent = true; serve(g, S, -1); }
      return;
    }
    if (S.phase === 'rally') {
      for (const b of S.balls.slice()) {
        moveBall(g, S, b, dt);
        b.trail.push(b.x, b.y, S.clock);
        while (b.trail.length && b.trail[2] < S.clock - 0.32) b.trail.splice(0, 3);
        if (b.gone && S.phase === 'rally') point(g, S, b);
      }
      S.balls = S.balls.filter((b) => !b.gone);
      if (!S.balls.length && S.phase === 'rally') { S.phase = 'pause'; S.t = 0.75; }
      return;
    }
    if (S.phase === 'pause') { if (S.t <= 0) readyServe(S); return; }
    if (S.phase === 'won' || S.phase === 'lost') {
      if (S.friend) { if (S.t < 8 && (go || i.isDown2('a'))) startMatch(g); else if (S.t <= 0) g.gameOver(); return; }
      if (S.t > 0) return;
      if (S.phase === 'lost') { S.t = 0.001; g.gameOver(); return; }
      g.setLevel(g.level + 1); startMatch(g);
    }
  }

  // ---- autopilot ------------------------------------------------------------------------------------------------
  function autopilot(g, out) {
    const S = g.state, me = S.me, in_ = soonest(S, me);
    if (S.phase === 'serve' || S.phase === 'intro' || S.friend) { out.a = Math.floor(g.time * 3) % 2 === 0; if (S.phase === 'serve' && Math.sin(S.clock * 2) > 0.3) out.up = true; return; }
    if (S.clock > S.botT) { // looks up a few times a second, and is not always right
      S.botT = S.clock + 0.17;
      if (in_) {
        if (!S.plan) { const far = S.right.reduce((n, p) => n + p.y, 0) / S.right.length < me.y ? 1 : -1; S.plan = (Math.random() < 0.7 ? far : -far) * (0.3 + Math.random() * 0.55); S.swing = Math.random() < 0.55; }
        S.botY = foresee(in_.b, in_.t) + (Math.random() - 0.5) * (24 + 44 * Math.pow(speedOf(in_.b) / 540, 2.5) + 90 * in_.t) * (1 + Math.max(0, S.rally - 7) * 0.07) - S.plan * me.h * 0.42;
      } else S.botY = MID;
    }
    if (S.botY > me.y + 7) out.down = true; else if (S.botY < me.y - 7) out.up = true;
    out.a = !!(g.rules === 'remix' && in_ && S.swing && in_.t < 0.75);
  }

  // ---- drawing -----------------------------------------------------------------------------------------------------
  function courtArt(g, S) {
    const h = S.rival.hue;
    return g.draw.layer('court' + h.join(''), W, 600, (c) => {
      c.fillStyle = '#05060c'; c.fillRect(0, 0, W, 600);
      c.globalCompositeOperation = 'lighter';
      [[90, 300, 430, h[1]], [710, 300, 430, h[0]], [400, 300, 300, '#0b1020']].forEach((q) => { const f = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); f.addColorStop(0, q[3]); f.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = f; c.fillRect(0, 0, W, 600); });
      // polished boards: long thin seams that catch a little light
      for (let y = TOP; y < BOT; y += 18) { c.globalAlpha = 0.02 + Math.random() * 0.035; c.fillStyle = '#9fc4ff'; c.fillRect(0, y, W, 1); for (let x = Math.random() * 140; x < W; x += 90 + Math.random() * 120) c.fillRect(x, y, 1, 18); }
      c.globalAlpha = 0.1; c.strokeStyle = '#bfe0ff'; c.lineWidth = 2;
      c.beginPath(); c.arc(400, 300, 92, 0, TAU); c.stroke(); c.strokeRect(64, TOP + 46, 672, 448); c.beginPath(); c.moveTo(232, TOP + 46); c.lineTo(232, BOT - 46); c.moveTo(568, TOP + 46); c.lineTo(568, BOT - 46); c.moveTo(232, 300); c.lineTo(568, 300); c.stroke();
      c.globalAlpha = 1;
    });
  }
  function digit(ctx, n, x, y, k) { DIGITS[n].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') ctx.fillRect(x + i * k, y + j * k, k, k); }); }
  function scoreboard(g, ctx, S) {
    [0, 1].forEach((i) => {
      const n = S.pts[i], two = n > 9, k = 13, w = two ? k * 7 : k * 3, cx = i ? 510 : 290, col = i ? S.rival.color : WHITE, hot = S.flare && S.flare.side === i ? S.flare.t : 0;
      if (hot > 0) g.draw.halo(ctx, cx, 92, 120, col, hot * 0.8);
      ctx.globalAlpha = 0.34 + hot * 0.66; ctx.fillStyle = col;
      if (two) digit(ctx, Math.floor(n / 10), cx - w / 2, 58, k); digit(ctx, n % 10, cx - w / 2 + (two ? k * 4 : 0), 58, k);
      ctx.globalAlpha = 1;
    });
  }

  function drawHouse(g, ctx, S) {
    const x = 622, y = 318, b = S.balls[0] || { x: PLAYER_X, y: S.me.y }, a = Math.atan2(b.y - y, b.x - x), mad = S.house, dying = S.phase === 'won';
    ctx.save(); ctx.translate(x + (dying ? (Math.random() - 0.5) * 8 : 0), y + Math.sin(S.clock * 1.4) * 5); ctx.globalAlpha = dying ? 0.4 : 0.62;
    g.draw.halo(ctx, 0, 0, 210, RED, 0.25 + mad * 0.12);
    ctx.fillStyle = '#1d1020'; ctx.fillRect(-92, -52, 184, 172); ctx.fillStyle = '#271529'; for (let i = 0; i < 9; i++) ctx.fillRect(-92, -48 + i * 19, 184, 2);
    ctx.fillStyle = '#571328'; ctx.beginPath(); ctx.moveTo(-116, -50); ctx.lineTo(0, -138); ctx.lineTo(116, -50); ctx.fill(); ctx.fillStyle = '#7d1c38'; ctx.beginPath(); ctx.moveTo(-116, -50); ctx.lineTo(0, -138); ctx.lineTo(0, -126); ctx.lineTo(-98, -50); ctx.fill();
    ctx.fillStyle = '#3a1526'; ctx.fillRect(48, -130, 24, 50);
    [-46, 46].forEach((q) => { // the windows look back
      const c = mad === 2 ? RED : mad ? ORANGE : GOLD;
      g.draw.halo(ctx, q, -8, 52, c, 0.7);
      ctx.fillStyle = '#0a0610'; ctx.fillRect(q - 26, -30, 52, 44); ctx.fillStyle = c; ctx.fillRect(q - 22, -26, 44, 36);
      ctx.fillStyle = '#0a0610'; ctx.fillRect(q - 9 + Math.cos(a) * 11, -17 + Math.sin(a) * 8, 18, 18);
      if (mad) { ctx.fillStyle = '#1d1020'; ctx.beginPath(); ctx.moveTo(q - 28, q < 0 ? -36 : -8); ctx.lineTo(q + 28, q < 0 ? -8 : -36); ctx.lineTo(q + 28, -40); ctx.lineTo(q - 28, -40); ctx.fill(); }
    });
    ctx.fillStyle = '#0a0610'; const gap = 20 + (S.flare && S.flare.side === 1 ? S.flare.t * 26 : 0); ctx.fillRect(-52, 46, 104, gap + 20); ctx.fillStyle = '#e8d9c0'; for (let i = 0; i < 6; i++) { ctx.fillRect(-49 + i * 17, 46, 13, 9); ctx.fillRect(-49 + i * 17, 57 + gap, 13, 9); }
    ctx.restore();
  }

  function drawPaddle(g, ctx, S, p, col) {
    const y = p.y - p.h / 2, x = p.x - PW / 2 + p.hot * p.side * 4, c = p.charge, cc = c >= 1 ? ORANGE : GOLD, jig = c >= 1 ? (Math.random() - 0.5) * 2.5 : 0;
    for (let i = 0; i < 4; i++) g.draw.halo(ctx, p.x, y + p.h * (i + 0.5) / 4, 34 + p.hot * 26, col, 0.32 + p.hot * 0.35);
    if (p.ghost) { ctx.strokeStyle = VIOLET; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(S.clock * 40); ctx.strokeRect(p.x - PW / 2, p.ghost.y - p.h / 2, PW, p.h); ctx.globalAlpha = 1; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + PW / 2 + jig, y + PW / 2, PW / 2, Math.PI, 0); ctx.arc(x + PW / 2 + jig, y + p.h - PW / 2, PW / 2, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + (p.side < 0 ? PW - 5 : 2) + jig, y + 8, 3, p.h - 16);
    if (c > 0.02) {
      for (let i = 0; i < 3; i++) g.draw.halo(ctx, p.x, y + p.h * (i + 0.5) / 3, 26 + c * 26, cc, c * 0.55);
      ctx.fillStyle = cc; ctx.fillRect(x + jig, p.y - p.h / 2 * c + 3, PW, Math.max(0, p.h * c - 6));
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 5 + jig, p.y - p.h / 2 * c + 7, 4, Math.max(0, p.h * c - 14));
      if (p.dir) { ctx.strokeStyle = VIOLET; ctx.lineWidth = 3; ctx.globalAlpha = c; ctx.beginPath(); ctx.arc(p.x - p.side * 30, p.y, 17, p.dir > 0 ? -1 : 1, p.dir > 0 ? 1.2 : -1.2, p.dir < 0); ctx.stroke(); ctx.globalAlpha = 1; }
    }
  }

  function drawBall(g, ctx, S, b) {
    const col = b.bent ? VIOLET : b.boost > 1.1 ? ORANGE : g.rules === 'classic' ? ICE : b.last < 0 ? CYAN : b.last > 0 ? S.rival.color : WHITE, t = b.trail;
    g.draw.halo(ctx, b.x, b.y, 170, col, 0.16); // the ball lights the floor
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col;
    for (let i = 3; i < t.length; i += 3) {
      const k = 1 - (S.clock - t[i + 2]) / 0.32;
      if (k <= 0) continue;
      ctx.globalAlpha = k * k * 0.55; ctx.lineWidth = 2 + k * 11;
      ctx.beginPath(); ctx.moveTo(t[i - 3], t[i - 2]); ctx.lineTo(t[i], t[i + 1]); ctx.stroke();
    }
    ctx.restore();
    g.draw.halo(ctx, b.x, b.y, b.boost > 1.1 ? 40 : 28, col, 0.9);
    ctx.fillStyle = '#fff';
    if (g.rules === 'classic') ctx.fillRect(b.x - BR + 1, b.y - BR + 1, BR * 2 - 2, BR * 2 - 2); // square, as it was
    else { ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, TAU); ctx.fill(); }
    if (b.spin) { ctx.strokeStyle = VIOLET; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(b.x, b.y, BR + 5, S.clock * 20 * Math.sign(b.spin), S.clock * 20 * Math.sign(b.spin) + 3.6); ctx.stroke(); }
  }

  function drawFurniture(g, ctx, S) {
    if (S.wind || S.windNext) {
      const w = S.wind;
      ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 1.5; ctx.globalAlpha = Math.min(0.32, Math.abs(w) * 0.32);
      ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = 90 + (i * 137) % 620, y = TOP + (((i * 211 + S.clock * w * 420) % 540) + 540) % 540; ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(i + S.clock) * 4, clamp(y - w * 38, TOP, BOT)); } ctx.stroke(); ctx.globalAlpha = 1;
      if (S.windNext && Math.floor(S.clock * 7) % 2) { const d = Math.sign(S.windNext); ctx.fillStyle = GOLD; [300, 500].forEach((x) => { for (let i = 0; i < 3; i++) { const y = 300 + d * (i * 18 - 18); ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x, y + d * 14); ctx.lineTo(x + 14, y); ctx.lineTo(x, y + d * 6); ctx.fill(); } }); }
    }
    for (const q of S.bumpers) {
      const r = q.r * (1 + q.hot * 0.18);
      g.draw.halo(ctx, q.x, q.y, r * 2.3, PINK, 0.4 + q.hot * 0.6);
      ctx.fillStyle = '#230a24'; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = q.hot > 0.3 ? '#fff' : PINK; ctx.lineWidth = 4; ctx.stroke();
      ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.62, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = GOLD; for (let i = 0; i < 5; i++) { const a = S.clock * 1.5 + i * TAU / 5; ctx.beginPath(); ctx.arc(q.x + Math.cos(a) * r * 0.8, q.y + Math.sin(a) * r * 0.8, 2.2, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.24, 0, TAU); ctx.fill();
    }
    S.portals.forEach((q, n) => {
      g.draw.halo(ctx, q.x, q.y, 74, q.c, 0.45);
      ctx.strokeStyle = q.c;
      for (let i = 0; i < 4; i++) { const k = ((S.clock * 0.9 * (n ? 1 : -1) + i / 4) % 1 + 1) % 1; ctx.globalAlpha = 0.25 + 0.7 * k; ctx.lineWidth = 1 + 3 * k; ctx.beginPath(); ctx.ellipse(q.x, q.y, 4 + 13 * k, 8 + 40 * k, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    const o = S.orb;
    if (o && o.on) {
      g.draw.halo(ctx, o.x, o.y, 58 + Math.sin(S.clock * 5) * 6, '#46e0b8', 0.7);
      ctx.strokeStyle = '#a8ffe8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, 23, 0, TAU); ctx.stroke();
      [0, Math.PI].forEach((q) => { const a = S.clock * 3 + q; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * 10, o.y + Math.sin(a) * 10, 5.5, 0, TAU); ctx.fill(); });
    }
    const k = S.token;
    if (k) {
      const c = TOKEN[k.kind];
      g.draw.halo(ctx, k.x, k.y, 40, c[1], 0.7); ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = c[1]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y, 17, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c[1];
      if (k.kind === 'N') { ctx.fillRect(k.x - 9, k.y - 2, 18, 4); ctx.fillRect(k.x - 9, k.y - 7, 3, 14); ctx.fillRect(k.x + 6, k.y - 7, 3, 14); } else { const h = k.kind === 'G' ? 10 : 4, d = k.kind === 'G' ? 1 : -1; ctx.fillRect(k.x - 2, k.y - h, 4, h * 2); [-1, 1].forEach((s) => { const y = k.y + s * (k.kind === 'G' ? 7 : 5); ctx.beginPath(); ctx.moveTo(k.x - 6, y); ctx.lineTo(k.x + 6, y); ctx.lineTo(k.x, y + s * d * 6); ctx.fill(); }); }
    }
    if (S.crab) { g.draw.halo(ctx, 400, S.crab.y, 32, ORANGE, 0.5); g.sprites.draw(ctx, 'crab', 400, S.crab.y, { frame: Math.floor(S.crab.t * 9) }); }
    [0, 1].forEach((i) => { if (S.net[i]) { const x = i ? 788 : 12; ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(S.clock * 6); ctx.beginPath(); for (let y = TOP; y <= BOT; y += 15) ctx.lineTo(x + (y / 15 % 2 ? 3 : -3), y); ctx.stroke(); ctx.globalAlpha = 1; } });
  }

  function render(g, ctx) {
    const S = g.state, remix = g.rules === 'remix', R = S.rival, put = (s, x, y, size, c, align, glow) => g.draw.text(ctx, s, x, y, { size: size, color: c, align: align || 'center', glow: glow });
    ctx.drawImage(courtArt(g, S), 0, 0);
    if (R.style === 'house') drawHouse(g, ctx, S);
    // net and rails
    const glow = clamp(S.rally / 25, 0, 1);
    for (let y = TOP + 12; y < BOT - 34; y += 26) { const b = S.balls.reduce((n, q) => Math.max(n, 1 - Math.hypot(q.x - 400, q.y - y) / 190), 0); ctx.globalAlpha = 0.24 + glow * 0.2 + Math.max(0, b) * 0.55; ctx.fillStyle = WHITE; ctx.fillRect(397, y, 6, 14); }
    ctx.globalAlpha = 1;
    [TOP, BOT].forEach((y) => { ctx.fillStyle = remix ? '#2a3a5c' : '#33465f'; ctx.fillRect(0, y === TOP ? TOP - 6 : BOT, W, 6); ctx.fillStyle = remix ? ICE : WHITE; ctx.globalAlpha = 0.55; ctx.fillRect(0, y === TOP ? TOP - 2 : BOT, W, 2); ctx.globalAlpha = 1; });
    for (const q of S.rails) { const k = 1 - q.t / 0.45; g.draw.halo(ctx, q.x, q.y, 90, ICE, k * 0.7); ctx.fillStyle = '#fff'; ctx.globalAlpha = k; ctx.fillRect(q.x - 60 * (1.3 - k), q.y - (q.y < MID ? 3 : 0), 120 * (1.3 - k), 3); ctx.globalAlpha = 1; }
    scoreboard(g, ctx, S);
    if (R.art && S.phase !== 'intro') { if (R.style === 'twins') { g.sprites.draw(ctx, 'twin', 666, 72, { scale: 0.8 }); g.sprites.draw(ctx, 'twin', 694, 72, { scale: 0.8 }); } else if (R.style !== 'house') g.sprites.draw(ctx, R.art, 680, 72); put(R.name, 680, 104, 7, R.color); }
    if (S.dark > 0.02) { ctx.globalAlpha = S.dark * 0.6; ctx.fillStyle = '#000'; ctx.fillRect(0, TOP, W, BOT - TOP); ctx.globalAlpha = 1; }
    drawFurniture(g, ctx, S);
    S.left.forEach((p) => drawPaddle(g, ctx, S, p, remix ? CYAN : WHITE));
    S.right.forEach((p) => drawPaddle(g, ctx, S, p, remix || S.friend ? R.color : WHITE));
    S.balls.forEach((b) => drawBall(g, ctx, S, b));

    if (S.phase === 'serve') {
      const mine = !remix || !S.toPlayer, p = S.toPlayer ? S.right[0] : S.me, side = S.toPlayer ? 1 : -1;
      if (remix) { g.draw.halo(ctx, p.x - side * 17, p.y, 26, WHITE, 0.8); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - side * 17, p.y, BR, 0, TAU); ctx.fill(); }
      if ((mine || S.friend) && Math.floor(S.clock * 2) % 2) put(S.friend && !mine ? 'P2 SERVES' : 'SERVE', 400, 304, 14, GOLD);
    }
    if (remix && S.phase === 'rally' && S.pot >= 30) put('POT ' + S.pot, 400, 19, 9 + Math.min(4, S.pot / 90), S.pot > 200 ? ORANGE : GOLD);
    if (!remix && S.phase === 'rally' && S.rally > 7) put(S.rally + ' HITS', 400, 19, 9, ICE);
    if (S.shout && S.shout.t > 0) { ctx.globalAlpha = Math.min(1, S.shout.t * 2); put(S.shout.a, 400, 190, 13, RED, 'center', true); ctx.globalAlpha = 1; }
    if (S.phase === 'intro') {
      const k = Math.min(1, (2.3 - S.t) * 4, S.t * 4);
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = 'rgba(5,6,12,.82)'; ctx.fillRect(0, 214, W, 176); ctx.fillStyle = R.color; ctx.fillRect(0, 214, W, 2); ctx.fillRect(0, 388, W, 2);
      if (R.style === 'twins') { g.sprites.draw(ctx, 'twin', 130, 302, { scale: 2.6 }); g.sprites.draw(ctx, 'twin', 205, 302, { scale: 2.6 }); } else if (R.art) g.sprites.draw(ctx, R.art, 170, 302, { scale: 3.4 });
      const x = R.art ? 490 : 400;
      put(S.friend ? 'FRIENDLY' : 'MATCH ' + g.level, x, 254, 11, WHITE); put(R.name, x, 296, R.name.length > 9 ? 24 : 30, R.color, 'center', true); put(R.line, x, 328, 9, WHITE);
      if (remix) put(COURT_NAME[S.court], x, 362, 9, GOLD);
      ctx.globalAlpha = 1;
    }
    if (S.phase === 'won' || S.phase === 'lost') {
      const won = S.phase === 'won';
      put(S.friend ? (won ? 'LEFT SIDE WINS' : 'RIGHT SIDE WINS') : won ? (R.style === 'house' ? 'YOU BEAT THE HOUSE' : 'GAME, SET, MATCH') : 'THAT IS THE MATCH', 400, 280, 22, won ? GOLD : S.friend ? LIME : RED, 'center', true);
      put(S.friend ? 'SERVE TO PLAY AGAIN  ' + Math.ceil(Math.max(0, S.t)) : won ? S.pts.join(' - ') + (S.pts[1] ? '' : '  A BAGEL') + '   BONUS ' + S.bonus.toLocaleString('en-US') : S.pts.join(' - '), 400, 316, 11, WHITE);
    }
    if (!S.friend && !g.demo) { ctx.globalAlpha = 0.55; put('P2: I / K TO JOIN', 790, 592, 7, LIME, 'right'); ctx.globalAlpha = 1; } else if (S.friend) put('P2: O TO SERVE' + (remix ? ' AND CHARGE' : ''), 790, 592, 7, LIME, 'right');
    if (remix && S.points < 3 && g.level === 1) { ctx.globalAlpha = 0.8; put('HOLD THE SERVE BUTTON TO CHARGE. MOVE AS YOU HIT TO CURVE IT.', 10, 592, 7, CYAN, 'left'); ctx.globalAlpha = 1; }
  }

  // ---- boot --------------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'retro-tennis',
    hud: ['level'], levelName: 'MATCH',
    controlsHelp: [[['up', 'down'], 'Move, or use the mouse'], ['a', 'Serve'], ['a', 'Hold to charge, move to curve', 'remix']],
    sounds: {
      // The original board only had three sounds to its name.
      paddle: [['square', 459, 459, 0, 0.09, 0.13], ['triangle', 918, 918, 0, 0.07, 0.07]],
      wall: [['square', 226, 226, 0, 0.05, 0.11]],
      point: [['square', 490, 490, 0, 0.26, 0.13], ['triangle', 245, 245, 0, 0.3, 0.12]],
      power: [['sawtooth', 220, 980, 0, 0.12, 0.14], ['noise', 1600, 'lowpass', 0, 0.2, 0.25], ['sine', 110, 50, 0, 0.22, 0.3]],
      charged: [['sine', 880, 1320, 0, 0.09, 0.1]], fizzle: [['sawtooth', 300, 80, 0, 0.22, 0.08]],
      bumper: [['square', 660, 990, 0, 0.07, 0.12], ['sine', 1320, 1320, 0.03, 0.16, 0.12]],
      portal: [['sine', 1200, 240, 0, 0.16, 0.18], ['sine', 260, 1300, 0.1, 0.18, 0.14]],
      split: [['triangle', 700, 1400, 0, 0.14, 0.16], ['triangle', 700, 350, 0, 0.14, 0.16]],
      blink: [['sine', 1600, 300, 0, 0.12, 0.13]], crab: [['square', 240, 700, 0, 0.09, 0.12], ['square', 700, 180, 0.09, 0.16, 0.12]],
      wind: [['noise', 700, 'bandpass', 0, 0.9, 0.14], ['noise', 1300, 'bandpass', 0.2, 0.7, 0.08]]
    },
    music: {
      // Classic stays out of the way: a slow bass and a lot of room.
      stage: { bpm: 84, layers: [
        { wave: 'triangle', vol: 0.16, notes: 'E2 - - - - - . . B2 - - - . . . . C3 - - - - - . . G2 - - - . . A2 -' },
        { wave: 'sine', vol: 0.05, echo: true, notes: 'B4 - - - . . . . E5 - - - . . D5 - G4 - - - . . . . F#4 - - - . . . .' },
        { drums: 'k.......s.......', vol: 0.35, min: 0.25 }, { drums: '..h...h...h...h.', vol: 0.5, min: 0.45 },
        { wave: 'pulse', vol: 0.02, min: 0.6, notes: 'E5 . B4 . G4 . B4 . E5 . B4 . G4 . B4 .' }] },
      lounge: { bpm: 110, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'F#2 . . F#2 . . A2 . . B2 . . C#3 . A2 . D2 . . D2 . . F#2 . . E2 . . E2 . G#2 .' },
        { drums: 'k..hs..hk.khs.h.', vol: 0.65 },
        { wave: 'pulse', vol: 0.028, echo: true, notes: 'C#5 - - . A4 . . F#4 - - . . E4 . F#4 - . . . . A4 - B4 - - . . . . . . . D5 - - . C#5 . . A4 - - . . B4 . G#4 - . . . . E4 - F#4 - - - - . . . . .' },
        { wave: 'square', vol: 0.013, min: 0.3, notes: 'F#5 . C#5 A5 . F#5 C#5 . F#5 . C#5 A5 . F#5 C#5 . D5 . A4 F#5 . D5 A4 . E5 . B4 G#5 . E5 B4 .' }, { drums: 'h.hhh.hhh.hhh.hh', vol: 0.4, min: 0.5 }] },
      boss: { bpm: 124, layers: [
        { wave: 'sawtooth', vol: 0.075, notes: 'B1 . B2 . B1 . B2 . B1 . B2 . C2 . C3 . B1 . B2 . B1 . D3 . G2 . F#2 . F2 . F#2 .' },
        { drums: 'k.h.k.h.k.h.ksks', vol: 0.85 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'B4 - - F#4 - - D5 - - - C5 - B4 - - . . . . . F#4 - G4 - A4 - G4 - F#4 - - . B4 - - F#4 - - F5 - - - E5 - D5 - - . C5 - - - B4 - - - A#4 - - - F#4 - - .' },
        { wave: 'square', vol: 0.016, min: 0.35, notes: 'B5 F#5 D5 F#5 B5 F#5 D5 F#5 C6 G5 E5 G5 B5 F#5 D#5 F#5' }] }
    },

    init(g) {
      if (!drawn) { Object.keys(ART).forEach((k) => g.sprites.define(k, { pal: PAL, frames: ART[k], mirror: true, scale: 2 })); drawn = true; }
      Object.assign(g.state, { clock: 0, me: { y: MID }, friend: false, rails: [], flare: null, shout: null, mouseY: null, mouse: false, botT: 0, botY: MID, plan: 0, swing: false, lastToken: -1, windNext: 0, bonus: 0 });
      g.setLevel(1);
      startMatch(g);
      if (g.demo) g.state.t = 0.9;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt;
      if (S.flare && (S.flare.t -= dt * 1.4) <= 0) S.flare = null;
      if (S.shout) S.shout.t -= dt;
      S.rails = S.rails.filter((q) => (q.t += dt) < 0.45);
      if (!S.friend && (g.input.isDown2('up') || g.input.isDown2('down'))) {
        S.friend = true; g.audio.play('coin'); startMatch(g);
        return;
      }
      updatePaddles(g, S, dt);
      updateCourt(g, S, dt);
      updatePlay(g, S, dt);
      g.music.danger(S.rally * 0.025 + (Math.max(S.pts[0], S.pts[1]) === GOAL - 1 ? 0.3 : 0) + S.house * 0.15 + (S.balls.length > 1 ? 0.15 : 0));
    },

    render: render,
    autopilot: autopilot
  });
})();

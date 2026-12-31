/*!
 * games/asteroid-blaster/game.js
 * Asteroid Blaster, Location No. 4. After Asteroids (1979).
 *
 * Classic: thrust and drift on a wrapping field, four shots at a time, rocks
 * that split 1-2-4, a blind big saucer, a small one that learns to aim, and
 * hyperspace that may or may not bring you back in one piece.
 * Remix: ore to scoop, refits, weapon capsules, gravity wells, ice, bomb and
 * magnet rocks, satellites, ore thieves, and a living asteroid every fifth sector.
 *
 * The field is a torus. Everything lives in 0..800 by 0..600, distances are
 * measured the short way round, and anything near an edge is drawn on both.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const WHITE = '#eaf6ff', CYAN = '#00f0ff', GOLD = '#ffe600', ORANGE = '#ff8a00', RED = '#ff3355', PINK = '#ff2ec4', LIME = '#39ff6a', VIOLET = '#a94dff', ICE = '#7fd8ff';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (v, n) => ((v % n) + n) % n;
  const dx = (a, b) => { const d = wrap(b - a, W); return d > W / 2 ? d - W : d; }; // short way round
  const dy = (a, b) => { const d = wrap(b - a, H); return d > H / 2 ? d - H : d; };
  const gap = (a, b) => Math.hypot(dx(a.x, b.x), dy(a.y, b.y));
  const angle = (d) => { d = wrap(d, TAU); return d > Math.PI ? d - TAU : d; };
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const TWO = (p) => Math.floor(p) % 2 === 0;

  const TURN = 4.1, THRUST = 230, DRAG = 0.35, BRAKE = 1.8, TOP = 380, SHOT = 490, REACH = 1.1, HULL = 8;

  // ---- rocks ------------------------------------------------------------------
  const SIZE = { 3: { r: 41, pts: 20, v: [34, 78] }, 2: { r: 24, pts: 50, v: [52, 118] }, 1: { r: 13, pts: 100, v: [80, 165] } };
  const ROCK = {
    rock: { color: WHITE, fill: '#0a0e18', hp: 1 },
    gold: { color: '#ffc94d', fill: '#1b1404', hp: 1 },
    ice: { color: ICE, fill: '#06182a', hp: 1 },
    bomb: { color: '#ff6a3d', fill: '#200806', hp: 1 },
    mag: { color: '#c08bff', fill: '#150a26', hp: 2 }
  };

  /** A jagged outline with a notch or two, plus a few cracks for the inside. */
  function outline(r, size) {
    const n = 9 + size, notch = Math.floor(r() * n), pts = [], marks = [];
    for (let i = 0; i < n; i++) {
      const a = (i + (r() - 0.5) * 0.5) / n * TAU, d = i === notch ? 0.52 + r() * 0.12 : 0.82 + r() * 0.3;
      pts.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    for (let i = 0; i < size + 1; i++) {
      const p = pts[(notch + i * 3) % n], a = r() * TAU;
      marks.push([p[0] * 0.86, p[1] * 0.86, p[0] * 0.42, p[1] * 0.42, p[0] * 0.42 + Math.cos(a) * 0.24, p[1] * 0.42 + Math.sin(a) * 0.24]);
    }
    return { pts: pts, marks: marks };
  }
  function rock(g, kind, size, x, y, vx, vy, r) {
    const o = outline(r, size);
    return { kind: kind, size: size, r: SIZE[size].r, hp: ROCK[kind].hp, x: wrap(x, W), y: wrap(y, H), vx: vx, vy: vy, rot: r() * TAU, vr: (r() - 0.5) * 1.9, pts: o.pts, marks: o.marks, hot: 0, fuse: 0, drop: '', melt: 0, dead: false, grow: 1 };
  }
  function speedFor(g, size, r) {
    const v = SIZE[size].v;
    return (v[0] + r() * (v[1] - v[0])) * (1 + Math.min(0.5, (g.level - 1) * 0.04));
  }

  // ---- sectors ------------------------------------------------------------------
  const SECTOR = [
    ['THE GOLD BELT', 'SCOOP THE ORE. IT ADDS UP'],
    ['COLD HARBOR', 'ICE BREAKS FOUR WAYS. MIND THE WELL'],
    ['POWDER ROOM', 'RED ROCKS GO OFF. STAND BACK'],
    ['LODESTONE ROW', 'THE PURPLE ONES PULL. SO DO THIEVES']
  ];

  function startWave(g) {
    const S = g.state, r = g.rng('stage' + g.level), remix = g.rules === 'remix';
    const lap = Math.floor((g.level - 1) / 5), part = (g.level - 1) % 5;
    S.beat = 0; S.beatGap = 1; S.age = 0; S.clear = 0; S.thrusted = false; S.wells = []; S.boss = null;
    S.saucerT = 7 + r() * 5; S.guestT = 6 + r() * 4;
    if (remix && part === 4) {
      S.boss = makeBoss(lap + 1);
      S.banner = { t: 2.6, a: 'WARNING', b: 'THAT ONE IS LOOKING AT YOU' };
      g.audio.play('alarm'); g.music.play('boss');
      return;
    }
    S.banner = remix ? { t: 2.3, a: 'SECTOR ' + g.level, b: SECTOR[part][0] + '. ' + SECTOR[part][1] } : { t: 1.3, a: g.level === 1 ? '' : 'WAVE ' + g.level, b: '' };
    g.music.play(remix ? 'stage' : 'drift');
    const count = remix ? Math.min(9, 4 + part + lap) : Math.min(11, 4 + (g.level - 1) * 2);
    const mix = [['gold'], ['ice', 'ice', 'gold'], ['bomb', 'bomb', 'gold'], ['mag', 'bomb', 'mag'], []][part].concat(lap ? ['ice', 'bomb', 'mag'] : []);
    for (let i = 0; i < count; i++) {
      // Like the original, rocks come in from the edges, never on top of you.
      const side = r() < 0.5, x = side ? r() * 50 - 25 : r() * W, y = side ? r() * H : r() * 50 - 25;
      const a = r() * TAU, v = speedFor(g, 3, r);
      const kind = remix && i < 1 + part + lap ? mix[i % mix.length] : 'rock';
      const k = rock(g, kind, 3, x, y, Math.cos(a) * v, Math.sin(a) * v, r);
      if (remix && i >= count - 2) k.drop = g.level === 1 && i === count - 1 ? 'fan' : pick(['twin', 'fan', 'lance', 'seek', 'shield'], r);
      S.rocks.push(k);
    }
    if (remix && (part === 1 || lap || part === 3)) S.wells.push({ x: 190 + r() * 420, y: r() < 0.5 ? 150 : 450, a: r() * TAU, t: 0 });
  }

  // ---- things that fly ------------------------------------------------------------
  function drift(o, dt) { o.x = wrap(o.x + o.vx * dt, W); o.y = wrap(o.y + o.vy * dt, H); }
  function dart(S, x, y, a, v, color, life) { S.darts.push({ x: wrap(x, W), y: wrap(y, H), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life || 1.7, color: color, t: 0 }); }

  const alive = (S) => S.ship.on && S.ship.away <= 0;

  function shoot(g) {
    const S = g.state, s = S.ship, remix = g.rules === 'remix';
    const cap = remix && S.tier > 0 ? 6 : 4;
    if (S.volleys.length >= cap) return;
    const v = { left: 0 };
    const add = (a, off) => {
      v.left++;
      S.shots.push({ x: wrap(s.x + Math.cos(a) * 13 - Math.sin(a) * (off || 0), W), y: wrap(s.y + Math.sin(a) * 13 + Math.cos(a) * (off || 0), H), vx: Math.cos(a) * SHOT + s.vx, vy: Math.sin(a) * SHOT + s.vy, life: REACH, kind: S.weapon, hit: [], volley: v });
    };
    if (S.weapon === 'twin') { add(s.a, -6); add(s.a, 6); } else add(s.a);
    if (S.weapon === 'fan') { add(s.a - 0.2); add(s.a + 0.2); }
    if (remix && S.tier > 2) add(s.a + Math.PI);
    S.volleys.push(v);
    g.audio.play(S.weapon === 'lance' ? 'lance' : 'pew', { x: s.x, rate: 0.96 + Math.random() * 0.08 });
  }
  function endShot(S, i) {
    const s = S.shots[i]; S.shots.splice(i, 1);
    if (--s.volley.left <= 0) S.volleys.splice(S.volleys.indexOf(s.volley), 1);
  }

  // ---- the ship ---------------------------------------------------------------------
  function hyperspace(g, S) {
    const s = S.ship;
    s.away = 0.55; s.spin = 0;
    g.fx.ring(s.x, s.y, { color: VIOLET, r: 46 }); g.fx.burst(s.x, s.y, { color: [VIOLET, WHITE], count: 14, speed: 150, life: 0.4 });
    g.audio.play('jumpOut', { x: s.x });
  }
  function arrive(g, S) {
    const s = S.ship, risk = 0.1 + Math.min(0.12, S.rocks.length * 0.006);
    s.x = 60 + Math.random() * (W - 120); s.y = 60 + Math.random() * (H - 120); s.vx = s.vy = 0; s.away = 0;
    if (Math.random() < risk) {
      s.safe = 0;
      g.fx.text(s.x, s.y - 30, 'BAD LANDING', { color: RED });
      hurt(g, S); return;
    }
    s.safe = Math.max(s.safe, 0.7); S.jumps++;
    if (S.jumps >= 5) g.medal('jump');
    g.audio.play('jumpIn', { x: s.x }); g.fx.ring(s.x, s.y, { color: VIOLET, r: 60, life: 0.5 });
  }

  function hurt(g, S) {
    const s = S.ship;
    if (!s.on || s.safe > 0 || s.away > 0) return;
    if (S.shield) {
      S.shield = false; s.safe = 1.4;
      g.audio.play('hit', { x: s.x }); g.fx.ring(s.x, s.y, { color: CYAN, r: 70 }); g.fx.shake(6, 0.25); g.fx.hitstop(0.05);
      return;
    }
    s.on = false; S.down = 1.7; S.chain = 0; S.weapon = ''; S.tier = Math.max(0, S.tier - 1);
    // The hull comes apart line by line, the way it always did.
    for (let i = 0; i < SHIP.length; i++) {
      const a = turned(SHIP[i], s.a), b = turned(SHIP[(i + 1) % SHIP.length], s.a), out = Math.atan2(a[1] + b[1], a[0] + b[0]);
      S.wreck.push({ x: s.x + (a[0] + b[0]) / 2, y: s.y + (a[1] + b[1]) / 2, a: [a[0] - b[0], a[1] - b[1]], vx: s.vx * 0.4 + Math.cos(out) * (24 + Math.random() * 40), vy: s.vy * 0.4 + Math.sin(out) * (24 + Math.random() * 40), rot: 0, vr: (Math.random() - 0.5) * 5, t: 2.2 });
    }
    g.audio.play('die', { x: s.x }); g.audio.play('bigExplode', { x: s.x, vol: 0.6 });
    g.fx.explode(s.x, s.y, { color: CYAN, scale: 1.3 }); g.fx.shake(11, 0.5); g.fx.hitstop(0.1); g.fx.flash('#ffffff', 0.1);
    g.setLives(g.lives - 1);
  }

  function updateShip(g, S, dt) {
    const s = S.ship, i = g.input, remix = g.rules === 'remix';
    if (!s.on) {
      S.down -= dt;
      if (S.down > 0) return;
      if (g.lives <= 0) { S.down = 0.001; g.gameOver(); return; }
      const at = { x: 400, y: S.boss ? 500 : 300 };
      const near = S.rocks.some((o) => gap(o, at) < o.r + 85) || S.foes.some((o) => gap(o, at) < 130) || S.wells.some((o) => gap(o, at) < 120) || S.darts.some((o) => gap(o, at) < 70);
      if (near && S.down > -4) return; // wait for a gap, but not forever
      Object.assign(s, { on: true, x: at.x, y: at.y, vx: 0, vy: 0, a: -Math.PI / 2, safe: 2.2, away: 0 });
      g.audio.play('jumpIn');
      return;
    }
    if (s.away > 0) { s.away -= dt; if (s.away <= 0) arrive(g, S); return; }
    s.safe = Math.max(0, s.safe - dt);
    const dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0);
    // A tap turns a little less than a hold: fine aim without losing the fast spin.
    s.spin = dir ? s.spin + (dir - s.spin) * Math.min(1, dt * 22) : 0;
    s.a += (dir ? dir * 0.55 + s.spin * 0.45 : 0) * TURN * dt;
    s.fire = i.isDown('up'); s.brake = i.isDown('down');
    const push = THRUST * (S.tier > 1 ? 1.25 : 1);
    if (s.fire) {
      s.vx += Math.cos(s.a) * push * dt; s.vy += Math.sin(s.a) * push * dt; S.thrusted = true;
      if ((s.hum -= dt) <= 0) { s.hum = 0.11; g.audio.play('burn', { x: s.x }); }
      if (Math.random() < dt * 40) g.fx.burst(s.x - Math.cos(s.a) * 12, s.y - Math.sin(s.a) * 12, { color: [ORANGE, GOLD], count: 1, speed: 130, angle: s.a + Math.PI, spread: 0.5, life: 0.3, size: 2.5 });
    }
    pull(S, s, dt, 1);
    const k = Math.exp(-(DRAG + (s.brake ? BRAKE : 0)) * dt), v = Math.hypot(s.vx, s.vy);
    s.vx *= k; s.vy *= k;
    if (v > TOP) { s.vx *= TOP / v; s.vy *= TOP / v; }
    drift(s, dt);
    S.trigger -= dt;
    if (i.pressed('a') || (remix && i.isDown('a') && S.trigger <= 0)) { shoot(g); S.trigger = S.tier > 0 ? 0.15 : 0.2; }
    if (i.pressed('b')) { hyperspace(g, S); return; }
    if (S.weapon && (S.weaponT -= dt) <= 0) { S.weapon = ''; g.audio.play('pause'); }

    if (s.safe > 0) return;
    for (const o of S.rocks) if (gap(o, s) < o.r * 0.9 + HULL && o.grow >= 1) { hurt(g, S); if (!o.dead) crack(g, S, o, false); return; }
    for (const e of S.foes) if (!e.dead && gap(e, s) < e.r + HULL) { hurt(g, S); killFoe(g, S, e, true); return; }
    for (const d of S.darts) if (gap(d, s) < HULL + 2) { d.life = 0; hurt(g, S); return; }
    for (const w of S.wells) if (w.t > 2 && gap(w, s) < 17) { hurt(g, S); return; }
    if (S.boss && touchBoss(S.boss, s.x, s.y, HULL)) hurt(g, S);
  }

  /** Wells and magnet rocks pull on ships, shots, ore and, a little, on rocks. */
  function pull(S, o, dt, k) {
    for (const w of S.wells) {
      const x = dx(o.x, w.x), y = dy(o.y, w.y), d2 = x * x + y * y, d = Math.sqrt(d2) || 1;
      if (d > 300) continue;
      const f = 1.15e6 / (d2 + 5000) * (1 - d / 300) * k * Math.min(1, w.t / 2) * dt;
      o.vx += x / d * f; o.vy += y / d * f;
    }
    if (k >= 1) for (const m of S.rocks) {
      if (m.kind !== 'mag' || m === o) continue;
      const x = dx(o.x, m.x), y = dy(o.y, m.y), d = Math.hypot(x, y) || 1, reach = m.r * 3.4;
      if (d < reach) { const f = 95 * k * (1 - d / reach) * dt; o.vx += x / d * f; o.vy += y / d * f; }
    }
  }

  // ---- scoring ------------------------------------------------------------------------
  const mult = (S) => Math.min(5, 1 + Math.floor(S.chain / 6));
  function points(g, S, n, x, y, color) {
    const k = g.rules === 'remix' ? mult(S) : 1;
    g.addScore(n * k);
    if (n * k >= 50) g.fx.text(clamp(x, 40, 760), Math.max(30, y - 14), n * k, { size: n >= 1000 ? 13 : 8, color: color || (k > 1 ? CYAN : GOLD) });
    if (S.chain) S.chainT = Math.min(6, S.chainT + 0.7);
  }
  function spill(S, x, y, n, v) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = (0.3 + Math.random() * 0.7) * (v || 70); S.ore.push({ x: wrap(x, W), y: wrap(y, H), vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 9 + Math.random() * 2, rot: a }); }
    if (S.ore.length > 90) S.ore.splice(0, S.ore.length - 90);
  }
  function scoop(g, S, o) {
    const was = mult(S);
    S.chain++; S.chainT = 6; S.cargo++;
    g.addScore(25 * mult(S));
    g.audio.play('ore', { x: o.x, rate: 1 + Math.min(12, S.chain % 12) * 0.06 });
    if (mult(S) > was) { g.audio.play('coin'); g.fx.text(S.ship.x, S.ship.y - 26, 'x' + mult(S), { color: CYAN, size: 14 }); }
    if (S.cargo >= 20) {
      S.cargo = 0; g.audio.play('powerup'); g.fx.ring(S.ship.x, S.ship.y, { color: GOLD, r: 90, life: 0.6 });
      if (S.tier < 3) S.tier++; else { S.shield = true; g.addScore(2000); }
      g.fx.text(S.ship.x, S.ship.y - 40, ['', 'REFIT: SIX SHOTS', 'REFIT: ENGINE + MAGNET', 'REFIT: TAIL GUN'][S.shield && S.tier === 3 ? 0 : S.tier] || 'HOLD FULL +2,000', { color: GOLD, size: 10, life: 1.6 });
    }
  }

  // ---- breaking things -------------------------------------------------------------------
  function crack(g, S, o, mine) {
    if (o.dead) return;
    if (mine) S.hits++;
    const c = ROCK[o.kind].color, r = g.rng('split'), a = Math.atan2(o.vy, o.vx);
    if (o.kind === 'bomb' && o.fuse <= 0 && o.fuse > -1) { o.fuse = 0.75; o.byMe = mine; g.audio.play('fuse', { x: o.x }); return; } // lit first, bang later
    o.dead = true;
    if (mine) points(g, S, SIZE[o.size].pts, o.x, o.y);
    g.fx.burst(o.x, o.y, { color: c, count: 5 + o.size * 5, speed: 90 + o.size * 45, life: 0.5, size: 2.4 });
    g.fx.burst(o.x, o.y, { color: c, count: 3 + o.size * 3, speed: 200, life: 0.35, size: 1.6, streak: true });
    if (o.size === 3) g.fx.shake(3, 0.15);
    g.audio.play('rock' + o.size, { x: o.x, rate: 0.9 + Math.random() * 0.2 });
    if (g.rules === 'remix') {
      if (o.kind === 'gold') spill(S, o.x, o.y, o.size + 1);
      else if (mine && (o.size === 1 ? r() < 0.55 : r() < 0.25)) spill(S, o.x, o.y, 1);
      if (o.drop) S.caps.push({ x: o.x, y: o.y, vx: o.vx * 0.3, vy: o.vy * 0.3, kind: o.drop, t: 14 });
    }
    if (o.size === 1 || S.rocks.length > 48) return;
    if (o.kind === 'ice') { // four fast splinters that melt on their own
      for (let i = 0; i < 4; i++) {
        const q = a + 0.6 + i * TAU / 4, v = speedFor(g, 1, r) * 1.15, k = rock(g, 'ice', o.size === 3 && i % 2 ? 2 : 1, o.x, o.y, Math.cos(q) * v, Math.sin(q) * v, r);
        if (k.size === 1) k.melt = 6 + r() * 3; else { k.vx *= 0.7; k.vy *= 0.7; }
        S.rocks.push(k);
      }
      return;
    }
    for (const side of [-1, 1]) {
      const v = Math.max(speedFor(g, o.size - 1, r), Math.hypot(o.vx, o.vy) * 0.8), q = a + side * (0.25 + r() * 0.85);
      S.rocks.push(rock(g, o.kind, o.size - 1, o.x, o.y, Math.cos(q) * v, Math.sin(q) * v, r));
    }
  }
  /** Bomb rocks clear a circle: rocks, foes, and anyone who stayed to watch. */
  function boom(g, S, o) {
    const R = blast(o);
    o.dead = true; S.blasts++;
    if (o.byMe) points(g, S, SIZE[o.size].pts * 2, o.x, o.y, ORANGE);
    g.fx.explode(o.x, o.y, { color: ORANGE, scale: R / 42 }); g.fx.ring(o.x, o.y, { color: RED, r: R, life: 0.45, width: 6 });
    g.fx.shake(7, 0.3); g.audio.play('bigExplode', { x: o.x, rate: 1.2 });
    spill(S, o.x, o.y, o.size);
    if (o.drop) S.caps.push({ x: o.x, y: o.y, vx: 0, vy: 0, kind: o.drop, t: 14 });
    for (const k of S.rocks.slice()) if (k !== o && !k.dead && gap(k, o) < R + k.r * 0.6) crack(g, S, k, o.byMe);
    for (const e of S.foes) if (!e.dead && gap(e, o) < R + e.r) killFoe(g, S, e);
    if (alive(S) && gap(S.ship, o) < R) hurt(g, S);
    if (S.boss && Math.hypot(S.boss.x - o.x, S.boss.y - o.y) < R + 90) hitBoss(g, S, o.x, o.y, 4, true);
  }
  const blast = (o) => 46 + o.size * 24;

  function updateRocks(g, S, dt) {
    for (const o of S.rocks) {
      if (o.dead) continue;
      o.hot = Math.max(0, o.hot - dt); o.rot += o.vr * dt; o.grow = Math.min(1, o.grow + dt * 2.2);
      drift(o, dt);
      if (S.wells.length) {
        pull(S, o, dt, 0.12);
        const v = Math.hypot(o.vx, o.vy); if (v > 190) { o.vx *= 190 / v; o.vy *= 190 / v; }
        // A well grinds up whatever falls in, and pays you nothing for it.
        for (const w of S.wells) if (w.t > 2 && gap(w, o) < 14 + o.r * 0.35) { crack(g, S, o, false); break; }
      }
      if (o.kind === 'bomb' && o.fuse > 0 && (o.fuse -= dt) <= 0) { o.fuse = -2; boom(g, S, o); }
      if (o.melt > 0 && (o.melt -= dt) <= 0) { o.dead = true; g.fx.burst(o.x, o.y, { color: ICE, count: 6, speed: 40, life: 0.6, size: 2 }); }
    }
    if (S.rocks.some((o) => o.dead)) S.rocks = S.rocks.filter((o) => !o.dead);
    for (const w of S.wells) { w.t += dt; w.a += dt * 0.12; w.x = wrap(w.x + Math.cos(w.a) * 9 * dt, W); w.y = clamp(w.y + Math.sin(w.a) * 9 * dt, 90, 510); }
  }

  // ---- visitors: saucers, satellites, thieves ----------------------------------------------
  const FOE = { big: [18, 200, LIME], small: [11, 1000, PINK], sat: [19, 50, ORANGE], seeker: [9, 150, ORANGE], thief: [14, 500, GOLD] };
  function foe(kind, x, y, vx, vy) { return { kind: kind, x: x, y: y, vx: vx, vy: vy, r: FOE[kind][0], t: 0, turn: 0.8, fire: 0.9, a: Math.atan2(vy, vx), siren: 0, bag: 0, dead: false }; }

  function killFoe(g, S, e, quiet) {
    if (e.dead) return;
    const q = FOE[e.kind];
    e.dead = true;
    if (!quiet) { points(g, S, q[1], e.x, e.y); if (e.kind === 'small') g.medal('small'); }
    g.fx.explode(e.x, e.y, { color: q[2], scale: e.kind === 'seeker' ? 0.7 : 1.1 });
    g.audio.play('explode', { x: e.x, rate: e.kind === 'big' ? 0.8 : 1.15 });
    if (e.kind === 'small' || e.kind === 'big') { g.fx.shake(5, 0.2); g.fx.hitstop(0.04); }
    if (e.kind === 'sat') for (let i = 0; i < 3; i++) { const a = e.a + i * TAU / 3; S.foes.push(foe('seeker', wrap(e.x + Math.cos(a) * 16, W), wrap(e.y + Math.sin(a) * 16, H), Math.cos(a) * 90, Math.sin(a) * 90)); }
    if (e.kind === 'thief') spill(S, e.x, e.y, 4 + e.bag * 2, 100);
    if (g.rules === 'remix' && (e.kind === 'big' || e.kind === 'small') && !quiet) S.caps.push({ x: e.x, y: e.y, vx: e.vx * 0.3, vy: 0, kind: pick(['twin', 'lance', 'seek', 'shield'], g.rng('saucer' + g.level)), t: 14 });
  }

  function visitors(g, S, dt) {
    const r = g.rng('saucer' + g.level), remix = g.rules === 'remix';
    if (S.boss || S.clear > 0) return;
    S.saucerT -= dt;
    if (S.saucerT <= 0 && !S.foes.some((e) => e.kind === 'big' || e.kind === 'small')) {
      // Blind ones first. Past 10,000 the sharp ones take over; past 40,000 they are all sharp.
      const odds = g.score < 10000 ? (g.level > 1 ? 0.2 : 0) : g.score > 40000 ? 1 : 0.6, small = r() < odds, right = r() < 0.5, v = (small ? 125 : 88) + g.level * 3;
      S.foes.push(foe(small ? 'small' : 'big', right ? -24 : W + 24, 70 + r() * 460, right ? v : -v, 0));
      S.saucerT = Math.max(5, 14 - g.level) + r() * 5;
    }
    if (!remix || g.level < 3) return;
    S.guestT -= dt;
    if (S.guestT <= 0 && S.foes.length < 3 + g.level / 4) {
      const part = (g.level - 1) % 5, thief = part === 3 || (g.level > 5 && r() < 0.4), side = r() < 0.5;
      S.foes.push(thief ? foe('thief', side ? 0 : W - 1, 80 + r() * 440, side ? 80 : -80, 0) : foe('sat', side ? 0 : W - 1, r() * H, side ? 42 : -42, (r() - 0.5) * 50));
      g.audio.play('alarm', { x: side ? 0 : W, vol: 0.5 });
      S.guestT = 13 + r() * 6;
    }
  }

  function updateFoes(g, S, dt) {
    const s = S.ship, up = alive(S);
    for (const e of S.foes) {
      if (e.dead) continue;
      e.t += dt;
      if (e.kind === 'big' || e.kind === 'small') {
        if ((e.turn -= dt) <= 0) { e.turn = 0.7 + Math.random() * 0.9; e.vy = Math.abs(e.vx) * pick([-0.8, 0, 0, 0.8], Math.random); }
        e.x += e.vx * dt; e.y = wrap(e.y + e.vy * dt, H);
        if ((e.siren -= dt) <= 0) { e.siren = e.kind === 'small' ? 0.16 : 0.24; e.hi = !e.hi; g.audio.play(e.kind === 'small' ? 'sirenHi' : 'sirenLo', { x: e.x, rate: e.hi ? 1.25 : 1 }); }
        if ((e.fire -= dt) <= 0 && e.x > 0 && e.x < W) {
          e.fire = (e.kind === 'small' ? 1 : 0.95) - Math.min(0.35, g.level * 0.03) + Math.random() * 0.3;
          // Small saucers aim the short way round, edges included, and get better as you do.
          const miss = clamp(0.5 - g.score / 90000, 0.07, 0.5), a = e.kind === 'small' && up ? Math.atan2(dy(e.y, s.y), dx(e.x, s.x)) + (Math.random() - 0.5) * 2 * miss : Math.random() * TAU;
          dart(S, e.x, e.y, a, 290, FOE[e.kind][2], 1.5); g.audio.play('laser', { x: e.x, rate: e.kind === 'small' ? 1.4 : 1 });
        }
        if (e.x < -30 || e.x > W + 30) e.dead = true;
        for (const o of S.rocks) if (!e.dead && !o.dead && gap(o, e) < o.r * 0.85 + e.r * 0.8) { crack(g, S, o, false); killFoe(g, S, e, true); }
      } else if (e.kind === 'sat') { e.a += dt * 1.1; drift(e, dt); }
      else if (e.kind === 'seeker') {
        const want = up && e.t > 0.5 ? Math.atan2(dy(e.y, s.y), dx(e.x, s.x)) : e.a;
        e.a += clamp(angle(want - e.a), -1.9 * dt, 1.9 * dt); const v = 98 + Math.min(40, g.level * 3);
        e.vx = Math.cos(e.a) * v; e.vy = Math.sin(e.a) * v; drift(e, dt);
      } else {
        let best = null, far = 1e9;
        for (const o of S.ore) { const d = gap(e, o); if (d < far) { far = d; best = o; } }
        const full = e.bag >= 6 || e.t > 16, want = full ? (e.x < 400 ? Math.PI : 0) : best ? Math.atan2(dy(e.y, best.y), dx(e.x, best.x)) : e.a;
        e.a += clamp(angle(want - e.a), -3 * dt, 3 * dt);
        const v = full ? 190 : 118; e.vx = Math.cos(e.a) * v; e.vy = Math.sin(e.a) * v;
        e.x += e.vx * dt; e.y = wrap(e.y + e.vy * dt, H);
        if (best && far < 18 && !full) { best.t = 0; e.bag++; g.audio.play('ore', { x: e.x, rate: 0.6 }); }
        if (full && (e.x < -20 || e.x > W + 20)) e.dead = true; else if (!full) e.x = wrap(e.x, W);
      }
    }
    if (S.foes.some((e) => e.dead)) S.foes = S.foes.filter((e) => !e.dead);
  }

  // ---- the living asteroid ---------------------------------------------------------------------
  const PLATES = 10, SHELL = 98, CORE = 42;
  const ACTS = [['spit', 'ring'], ['inhale', 'spit', 'ring'], ['dash', 'ring', 'dash', 'spin']];
  function makeBoss(n) {
    const plates = [];
    for (let i = 0; i < PLATES; i++) plates.push({ hp: 3, hot: 0, bumps: [0, 1, 2, 3].map(() => 0.88 + Math.random() * 0.2) });
    return { n: n, x: 400, y: -130, vx: 0, vy: 0, rot: 0, hp: 34 + n * 12, max: 34 + n * 12, plates: plates, phase: 1, act: '', t: 2, k: 0, turn: 0, hot: 0, dying: 0, eye: 0, look: 0, open: 1, dash: 0, blink: 2 };
  }
  const plateAt = (b, x, y) => b.plates[Math.floor(wrap(Math.atan2(y - b.y, x - b.x) - b.rot, TAU) / TAU * PLATES) % PLATES];
  function touchBoss(b, x, y, r) {
    if (b.dying > 0) return false;
    const d = Math.hypot(x - b.x, y - b.y);
    return d < CORE + r - 2 || (d < SHELL + r - 4 && d > CORE && plateAt(b, x, y).hp > 0);
  }
  /** True if something at (x, y) struck the beast. */
  function hitBoss(g, S, x, y, dmg, big) {
    const b = S.boss;
    if (!b || b.dying > 0) return false;
    const d = Math.hypot(x - b.x, y - b.y), p = plateAt(b, x, y);
    if ((d < SHELL + 5 || big) && p.hp > 0 && (d > CORE || big)) {
      p.hp -= dmg; p.hot = 0.09;
      g.audio.play('clank', { x: x, rate: 1.2 - p.hp * 0.12 });
      g.fx.burst(x, y, { color: '#ffb27a', count: 5, speed: 150, life: 0.25, size: 2, streak: true });
      if (p.hp <= 0) {
        const a = Math.atan2(y - b.y, x - b.x);
        g.fx.explode(x, y, { color: ORANGE, scale: 1.3 }); g.fx.shake(6, 0.25); g.fx.hitstop(0.05); g.audio.play('rock3', { x: x });
        points(g, S, 250, x, y); spill(S, x, y, 3);
        const q = rock(g, 'rock', 1, x + Math.cos(a) * 14, y + Math.sin(a) * 14, Math.cos(a) * 110, Math.sin(a) * 110, Math.random); q.melt = 7; S.rocks.push(q);
        const left = b.plates.filter((o) => o.hp > 0).length;
        if (left <= PLATES / 2 && b.phase === 1) enrage(g, S, 2);
        if (!left && b.phase < 3) enrage(g, S, 3);
      }
      return true;
    }
    if (d < CORE + 5 || big) {
      b.hp -= dmg; b.hot = 0.07; g.addScore(20 * mult(S)); S.chainT = Math.max(S.chainT, 3);
      g.audio.play('hit', { x: x, rate: 1.3 }); g.fx.burst(x, y, { color: PINK, count: 6, speed: 180, life: 0.3, streak: true });
      if (b.hp <= b.max * 0.45 && b.phase < 3) { b.plates.forEach((o) => { if (o.hp > 0) { o.hp = 0; } }); enrage(g, S, 3); }
      if (b.hp <= 0) {
        b.dying = 2.3; b.act = ''; S.darts = []; S.rocks.slice().forEach((o) => { if (o.kind === 'bomb') o.fuse = -1; crack(g, S, o, false); }); S.rocks = [];
        g.music.stop(); g.fx.hitstop(0.15); g.fx.flash('#ffffff', 0.15);
      }
      return true;
    }
    return false;
  }
  function enrage(g, S, p) {
    const b = S.boss;
    b.phase = p; b.act = ''; b.t = 1.3; b.dash = 0;
    g.audio.play('roar', { x: b.x }); g.fx.shake(10, 0.6); g.fx.ring(b.x, b.y, { color: p === 3 ? PINK : ORANGE, r: 260, life: 0.8, width: 6 });
    if (p === 3) g.fx.explode(b.x, b.y, { color: ORANGE, scale: 2.6 });
    g.fx.text(400, 150, p === 3 ? 'THE SHELL IS OFF' : 'IT IS AWAKE NOW', { color: RED, size: 13, life: 1.6 });
  }
  /** Eight or more slow spores with a gap where the player can sit still. */
  function ring(g, S, n, skip, v) {
    const b = S.boss, off = Math.random() * TAU, hole = Math.floor(Math.random() * n);
    for (let i = 0; i < n; i++) if ((i - hole + n) % n >= skip) dart(S, b.x + Math.cos(off + i * TAU / n) * 52, b.y + Math.sin(off + i * TAU / n) * 52, off + i * TAU / n, v, PINK, 3.2);
    g.audio.play('spore', { x: b.x });
  }

  function updateBoss(g, S, dt) {
    const b = S.boss, s = S.ship, up = alive(S);
    b.hot = Math.max(0, b.hot - dt); b.plates.forEach((p) => { p.hot = Math.max(0, p.hot - dt); });
    if (b.dying > 0) {
      const was = Math.floor(b.dying * 8);
      b.dying -= dt; b.rot += dt * 3;
      if (Math.floor(b.dying * 8) !== was) { const a = Math.random() * TAU, d = Math.random() * 60; g.fx.explode(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, { color: pick([PINK, ORANGE, GOLD], Math.random), scale: 1.2 }); g.audio.play('explode', { x: b.x, rate: 0.7 + Math.random() * 0.5 }); }
      if (b.dying <= 0) {
        g.fx.explode(b.x, b.y, { color: PINK, scale: 4 }); g.fx.ring(b.x, b.y, { color: WHITE, r: 440, life: 1, width: 8 }); g.fx.flash('#ffffff', 0.4); g.fx.shake(18, 0.9);
        g.audio.play('bigExplode', { rate: 0.8 }); g.medal('boss');
        g.addScore(5000 * b.n); g.fx.text(b.x, b.y, (5000 * b.n).toLocaleString('en-US'), { color: GOLD, size: 18, life: 1.6 }); spill(S, b.x, b.y, 30, 190); S.caps.push({ x: b.x, y: b.y, vx: 0, vy: 20, kind: 'shield', t: 16 });
        S.boss = null;
      }
      return;
    }
    if (b.t > 0 && b.y < 150 && b.phase === 1 && !b.turn) { b.y = Math.min(180, b.y + 120 * dt); if (b.y < 150) return; }
    const rage = b.phase === 3 ? 1.25 : 1;
    b.rot += dt * (b.phase === 3 ? 1.4 : 0.32);
    b.look = Math.atan2(s.y - b.y, s.x - b.x);
    if ((b.blink -= dt) < -0.12) b.blink = 1.5 + Math.random() * 3;
    if (b.act !== 'dash') { // it drifts after you, slowly, and stays on the glass
      const a = up ? b.look : -Math.PI / 2, v = b.phase === 3 ? 60 : 34;
      b.vx += (Math.cos(a) * v - b.vx) * dt * 1.2; b.vy += (Math.sin(a) * v - b.vy) * dt * 1.2;
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    const m = b.phase === 3 ? 50 : 105;
    if (b.x < m) { b.x = m; b.vx = Math.abs(b.vx); } if (b.x > W - m) { b.x = W - m; b.vx = -Math.abs(b.vx); }
    if (b.y < m + 30) { b.y = m + 30; b.vy = Math.abs(b.vy); } if (b.y > H - m) { b.y = H - m; b.vy = -Math.abs(b.vy); }

    b.t -= dt * rage;
    if (!b.act) {
      if (b.t > 0) return;
      b.act = ACTS[b.phase - 1][b.turn++ % (b.phase + 1)];
      b.k = 0; b.n2 = 0; b.t = { spit: 2.2, ring: 2.8, inhale: 3.2, dash: 2.3, spin: 3 }[b.act];
      b.aim = b.look; g.audio.play(b.act === 'dash' ? 'alarm' : 'growl', { x: b.x });
      return;
    }
    b.k += dt * rage;
    if (b.act === 'spit' && b.k > 0.9 && !b.n2) { // mouth opens first, rocks second
      b.n2 = 1;
      if (S.rocks.length < 11) for (let i = -1; i <= 1; i++) { const a = b.look + i * 0.42, q = rock(g, i ? 'rock' : pick(['bomb', 'ice', 'gold'], g.rng('boss' + g.level)), i ? 1 : 2, b.x + Math.cos(a) * 104, b.y + Math.sin(a) * 104, Math.cos(a) * 125, Math.sin(a) * 125, Math.random); q.grow = 0.5; if (i) q.melt = 9; S.rocks.push(q); }
      g.audio.play('spit', { x: b.x }); g.fx.shake(5, 0.2);
      if (g.rng('boss' + g.level)() < 0.4 && S.caps.length < 2) S.caps.push({ x: b.x, y: b.y, vx: -Math.cos(b.look) * 60, vy: -Math.sin(b.look) * 60, kind: pick(['twin', 'fan', 'lance', 'seek'], g.rng('boss' + g.level)), t: 12 });
    } else if (b.act === 'ring' && b.k > 0.8 + b.n2 * 0.85 && b.n2 < 1 + (b.phase > 1 ? 1 : 0)) { b.n2++; ring(g, S, 14, 4, 118); }
    else if (b.act === 'inhale') {
      if (b.k < 2.2 && up && s.safe <= 0) { const d = Math.hypot(b.x - s.x, b.y - s.y) || 1; s.vx += (b.x - s.x) / d * 135 * dt; s.vy += (b.y - s.y) / d * 135 * dt; }
      if (b.k > 2.5 && !b.n2) { b.n2 = 1; ring(g, S, 16, 5, 165); g.fx.shake(6, 0.3); }
    } else if (b.act === 'dash') {
      if (b.k < 0.75) b.aim += clamp(angle(b.look - b.aim), -1.6 * dt, 1.6 * dt);
      else if (b.k > 1 && b.k < 1.75) {
        if (!b.n2) { b.n2 = 1; b.vx = Math.cos(b.aim) * 520; b.vy = Math.sin(b.aim) * 520; g.audio.play('dash', { x: b.x }); }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (Math.random() < dt * 50) g.fx.burst(b.x, b.y, { color: PINK, count: 2, speed: 60, life: 0.5, size: 4 });
      } else if (b.k >= 1.75) { b.vx *= Math.exp(-5 * dt); b.vy *= Math.exp(-5 * dt); }
    } else if (b.act === 'spin' && b.k > 0.7 && b.k < 2.4 && b.k > 0.7 + b.n2 * 0.17) { b.n2++; for (let i = 0; i < 2; i++) dart(S, b.x, b.y, b.aim + b.n2 * 0.5 + i * Math.PI, 135, PINK, 3); g.audio.play('spore', { x: b.x, vol: 0.5, rate: 1.3 }); }
    if (b.t <= 0) { b.act = ''; b.t = b.phase === 3 ? 0.7 : 1.1; }
  }

  // ---- shots, darts, ore, capsules ------------------------------------------------------------------
  function updateShots(g, S, dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i];
      if (g.rules === 'remix') {
        pull(S, s, dt, 2);
        if (s.kind === 'seek') {
          let best = null, far = 190;
          for (const o of S.foes.concat(S.rocks)) { const d = gap(s, o) - o.r; if (d < far && Math.abs(angle(Math.atan2(dy(s.y, o.y), dx(s.x, o.x)) - Math.atan2(s.vy, s.vx))) < 1.1) { far = d; best = o; } }
          if (!best && S.boss) best = S.boss;
          if (best) { const a = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy), n = a + clamp(angle(Math.atan2(dy(s.y, best.y), dx(s.x, best.x)) - a), -5 * dt, 5 * dt); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; }
        }
      }
      drift(s, dt); s.life -= dt;
      let gone = s.life <= 0;
      const lance = s.kind === 'lance';
      if (!gone) for (const e of S.foes) if (!e.dead && gap(e, s) < e.r + 4) { killFoe(g, S, e); if (!lance) { gone = true; break; } }
      if (!gone) for (const o of S.rocks) {
        if (o.dead || s.hit.indexOf(o) >= 0 || gap(o, s) > o.r + 2) continue;
        s.hit.push(o); o.hot = 0.08; o.hp--;
        if (o.hp > 0) { g.audio.play('clank', { x: o.x }); g.fx.burst(s.x, s.y, { color: VIOLET, count: 4, speed: 110, life: 0.25 }); } else crack(g, S, o, true);
        if (!lance) { gone = true; break; }
      }
      if (!gone && S.boss && hitBoss(g, S, s.x, s.y, lance ? 2 : 1)) gone = true;
      if (gone) endShot(S, i);
    }
    S.foes = S.foes.filter((e) => !e.dead); S.rocks = S.rocks.filter((o) => !o.dead);

    for (const d of S.darts) {
      d.life -= dt; d.t += dt; drift(d, dt);
      if (S.boss || d.color === PINK && g.rules === 'remix') continue;
      for (const o of S.rocks) if (d.life > 0 && gap(o, d) < o.r) { d.life = 0; crack(g, S, o, false); break; } // saucers split rocks too
    }
    S.darts = S.darts.filter((d) => d.life > 0); S.rocks = S.rocks.filter((o) => !o.dead);

    const s = S.ship, up = alive(S), reach = S.tier > 1 ? 150 : 78;
    S.ore = S.ore.filter((o) => {
      o.t -= dt; o.rot += dt * 2; o.vx *= Math.exp(-0.5 * dt); o.vy *= Math.exp(-0.5 * dt);
      if (up) {
        const x = dx(o.x, s.x), y = dy(o.y, s.y), d = Math.hypot(x, y) || 1;
        if (d < 21) { scoop(g, S, o); return false; }
        if (d < reach) { o.vx += x / d * 620 * dt; o.vy += y / d * 620 * dt; }
      }
      pull(S, o, dt, 0.5); drift(o, dt);
      return o.t > 0;
    });
    S.caps = S.caps.filter((c) => {
      c.t -= dt; drift(c, dt);
      if (up && gap(c, s) < 27) {
        const q = CAP[c.kind];
        if (c.kind === 'shield') S.shield = true; else { S.weapon = c.kind; S.weaponT = 16; }
        g.addScore(250); g.audio.play('powerup', { x: c.x }); g.fx.ring(s.x, s.y, { color: q[1], r: 60 }); g.fx.text(s.x, s.y - 28, q[2], { color: q[1], size: 11 });
        return false;
      }
      return c.t > 0;
    });
    if (S.chain && (S.chainT -= dt) <= 0) { S.chain = 0; g.audio.play('pause'); }
    S.wreck = S.wreck.filter((w) => { w.t -= dt; w.x += w.vx * dt; w.y += w.vy * dt; w.rot += w.vr * dt; return w.t > 0; });
  }
  const CAP = { twin: ['T', CYAN, 'TWIN GUNS'], fan: ['F', ORANGE, 'FAN'], lance: ['L', PINK, 'LANCE'], seek: ['S', LIME, 'SEEKERS'], shield: ['O', CYAN, 'SHIELD'] };

  // ---- autopilot -----------------------------------------------------------------------------------------
  /** Tries six ways to move for a third of a second, keeps the roomiest, and aims in between. */
  function autopilot(g, out) {
    const S = g.state, s = S.ship;
    if (!alive(S)) return;
    if (!S.bot || g.time < S.bot.at || g.time - S.bot.at > 0.05) S.bot = think(g, S, s);
    const b = S.bot;
    out.left = b.turn < 0; out.right = b.turn > 0; out.up = b.go;
    out.a = b.fire && TWO(g.time * 14);
    out.b = b.jump;
  }
  function think(g, S, s) {
    const risks = [];
    const add = (o, r) => { const x = dx(s.x, o.x), y = dy(s.y, o.y); if (Math.hypot(x, y) < 330 + r) risks.push([x, y, o.vx || 0, o.vy || 0, r]); };
    S.rocks.forEach((o) => { add(o, (o.fuse > 0 ? blast(o) : o.r) + 11); });
    S.foes.forEach((o) => add(o, o.r + 14)); S.darts.forEach((o) => add(o, 13)); S.wells.forEach((o) => add(o, 62));
    if (S.boss && S.boss.dying <= 0) { const b = S.boss; add({ x: b.x, y: b.y, vx: b.act === 'dash' && b.k < 1 ? Math.cos(b.aim) * 300 : b.vx, vy: b.act === 'dash' && b.k < 1 ? Math.sin(b.aim) * 300 : b.vy }, (b.phase === 3 ? CORE : SHELL) + 26); }

    // The best shot on the field: close, and close to where the nose points.
    let aim = null, cost = 1e9, tol = 0.1;
    const look = (o, r, w) => {
      const x = dx(s.x, o.x), y = dy(s.y, o.y), d = Math.hypot(x, y), t = d / SHOT, lx = x + ((o.vx || 0) - s.vx) * t, ly = y + ((o.vy || 0) - s.vy) * t;
      const a = angle(Math.atan2(ly, lx) - s.a), c = Math.abs(a) * 190 + d * 0.8 + (w || 0);
      if (d < SHOT * REACH && c < cost) { cost = c; aim = a; tol = Math.max(0.05, Math.atan2(r * 0.75, d)); }
    };
    S.rocks.forEach((o) => { if (o.fuse <= 0) look(o, o.r, o.kind === 'bomb' && gap(o, s) < blast(o) + 30 ? 600 : 0); });
    S.foes.forEach((o) => look(o, o.r, -120));
    if (S.boss && S.boss.dying <= 0 && S.boss.y > 40) look(S.boss, 60, -60);

    const plans = [];
    for (const turn of [0, -1, 1]) for (const go of [false, true]) {
      let a = s.a, x = 0, y = 0, vx = s.vx, vy = s.vy, room = 1e9;
      for (let i = 1; i <= 14; i++) {
        const t = i * 0.09;
        if (i <= 5) { a += turn * TURN * 0.09; if (go) { vx += Math.cos(a) * THRUST * 0.09; vy += Math.sin(a) * THRUST * 0.09; } }
        x += vx * 0.09; y += vy * 0.09;
        for (const r of risks) { const d = Math.hypot(r[0] + r[2] * t - x, r[1] + r[3] * t - y) - r[4] + t * 14; if (d < room) room = d; }
      }
      plans.push({ turn: turn, go: go, room: room });
    }
    const still = plans[0].room;
    let best = null, prize = null, far = 260;
    for (const o of S.caps.concat(S.ore)) { const d = gap(o, s); if (d < far) { far = d; prize = o; } }
    if (still > 26) { // safe where we are: aim, or fetch something shiny
      const turn = aim === null ? 0 : Math.abs(aim) < tol * 0.6 ? 0 : aim < 0 ? -1 : 1;
      best = { turn: turn, go: false };
      if (prize && (aim === null || S.shots.length > 3 || cost > 330)) {
        const a = angle(Math.atan2(dy(s.y, prize.y), dx(s.x, prize.x)) - s.a);
        best = { turn: Math.abs(a) < 0.1 ? 0 : a < 0 ? -1 : 1, go: Math.abs(a) < 0.35 && Math.hypot(s.vx, s.vy) < 130 };
        if (best.go && plans[1].room < 20) best.go = false;
      } else if (cost > 420 && S.rocks.length && Math.hypot(s.vx, s.vy) < 50 && Math.abs(aim || 0) < 0.3 && plans[1].room > 40) best.go = true;
    } else best = plans.reduce((p, q) => (q.room > p.room + 1 ? q : p));
    const top = Math.max.apply(null, plans.map((p) => p.room));
    return { at: g.time, turn: best.turn, go: best.go, fire: aim !== null && Math.abs(aim) < tol, jump: top < -9 && s.safe <= 0 && !S.shield && Math.random() < 0.25 };
  }

  // ---- drawing -----------------------------------------------------------------------------------------------
  const SHIP = [[15, 0], [-10, -9], [-6, 0], [-10, 9]];
  const turned = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /** A vector beam: wide and faint, then narrower, then a hot core. */
  function beam(ctx, color, w, k) {
    ctx.strokeStyle = color; ctx.lineJoin = ctx.lineCap = 'round';
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * 0.13 * k; ctx.lineWidth = w * 6; ctx.stroke();
    ctx.globalAlpha = a * 0.35 * k; ctx.lineWidth = w * 2.6; ctx.stroke();
    ctx.globalAlpha = a; ctx.lineWidth = w; ctx.stroke();
  }
  function poly(ctx, pts, k, open) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * k, p[1] * k) : ctx.moveTo(p[0] * k, p[1] * k)));
    if (!open) ctx.closePath();
  }
  /** Runs paint() at (x, y) and again across any edge the thing overlaps. */
  function both(ctx, x, y, r, paint) {
    const xs = [x], ys = [y];
    if (x < r) xs.push(x + W); else if (x > W - r) xs.push(x - W);
    if (y < r) ys.push(y + H); else if (y > H - r) ys.push(y - H);
    for (const a of xs) for (const b of ys) { ctx.save(); ctx.translate(a, b); paint(); ctx.restore(); }
  }

  const SKY = [['#0b1a33', '#130b2b'], ['#3a2708', '#1a1433'], ['#06304a', '#0c1540'], ['#451008', '#2a0f22'], ['#2c1150', '#0d2340'], ['#4a0a30', '#180a3a']];
  function backdrop(g, ctx, S) {
    const n = g.rules === 'classic' ? 0 : 1 + (g.level - 1) % 5;
    ctx.drawImage(g.draw.layer('belt' + n, W, H, (c) => {
      c.fillStyle = '#03040a'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < (n ? 10 : 6); i++) {
        const x = Math.random() * W, y = Math.random() * H, r = 160 + Math.random() * 220, q = c.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, SKY[n][i % 2]); q.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = n ? 0.34 : 0.3; c.fillStyle = q; c.fillRect(0, 0, W, H);
      }
      for (let i = 0; i < 210; i++) { c.globalAlpha = 0.1 + Math.random() * 0.4; c.fillStyle = pick([WHITE, '#9fc8ff', '#ffd9a0'], Math.random); const q = Math.random() < 0.1 ? 2 : 1; c.fillRect(Math.random() * W, Math.random() * H, q, q); }
      if (n) { // a planet in thin lines, far behind the work
        const px = [620, 180, 640, 150, 560][n - 1], py = [430, 420, 170, 160, 420][n - 1], R = [150, 120, 95, 135, 170][n - 1], col = ['#ffc94d', ICE, '#ff6a3d', '#c08bff', PINK][n - 1];
        const shade = c.createRadialGradient(px - R * 0.4, py - R * 0.5, R * 0.1, px, py, R);
        shade.addColorStop(0, SKY[n][0]); shade.addColorStop(1, '#03040a');
        const hoops = (from, to) => { if (n % 2) for (let i = 0; i < 3; i++) { c.globalAlpha = 0.16; c.beginPath(); c.ellipse(px, py, R * (1.45 + i * 0.12), R * (0.3 + i * 0.03), -0.35, from, to); c.stroke(); } };
        c.strokeStyle = col; c.lineWidth = 1; hoops(Math.PI, TAU); // the far side goes behind the planet
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.9; c.fillStyle = shade; c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill();
        c.globalAlpha = 0.22; c.stroke();
        for (let i = -4; i <= 4; i++) { const yy = i / 5 * R, w = Math.sqrt(R * R - yy * yy); c.globalAlpha = 0.09; c.beginPath(); c.ellipse(px, py + yy, w, w * 0.16, 0, 0, Math.PI); c.stroke(); }
        hoops(0, Math.PI);
      }
    }), 0, 0);
  }

  function drawRock(g, ctx, S, o) {
    const q = ROCK[o.kind], c = o.hot > 0 ? '#ffffff' : q.color, lit = o.fuse > 0;
    both(ctx, o.x, o.y, o.r * 1.2, () => {
      ctx.save(); ctx.rotate(o.rot);
      const k = o.r * o.grow;
      if (o.melt > 0 && o.melt < 2) ctx.globalAlpha = 0.35 + 0.65 * o.melt / 2;
      poly(ctx, o.pts, k); ctx.fillStyle = q.fill; ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      beam(ctx, c, 1.8, 0.8);
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * (o.kind === 'gold' ? 0.8 : 0.3); ctx.lineWidth = o.kind === 'gold' ? 1.8 : 1.2; ctx.strokeStyle = o.kind === 'gold' ? GOLD : c;
      ctx.beginPath(); for (const m of o.marks) { ctx.moveTo(m[0] * k, m[1] * k); ctx.lineTo(m[2] * k, m[3] * k); ctx.lineTo(m[4] * k, m[5] * k); } ctx.stroke();
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; // the tube lingers on the corners
      for (const p of o.pts) ctx.fillRect(p[0] * k - 1, p[1] * k - 1, 2, 2);
      if (o.kind === 'ice') { ctx.globalAlpha = a * 0.5; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 3; i++) { const p = o.pts[i * 3]; ctx.moveTo(p[0] * k, p[1] * k); ctx.lineTo(0, 0); } ctx.stroke(); }
      ctx.restore();
      if (o.kind === 'bomb') {
        const p = lit ? 1 : 0.55 + 0.3 * Math.sin(S.clock * 5 + o.size);
        g.draw.halo(ctx, 0, 0, o.r * (0.9 + p * 0.5), RED, p * 0.8);
        ctx.fillStyle = lit && TWO(o.fuse * 16) ? '#fff' : ORANGE; ctx.beginPath(); ctx.arc(0, 0, o.r * (lit ? 0.42 : 0.24), 0, TAU); ctx.fill();
        if (lit) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(0, 0, blast(o), S.clock, S.clock + TAU); ctx.stroke(); ctx.setLineDash([]); }
      }
      if (o.kind === 'mag') {
        ctx.strokeStyle = VIOLET; ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) { const p = 1 - wrap(S.clock * 0.5 + i / 3, 1); ctx.globalAlpha = 0.34 * (1 - p) + 0.05; ctx.beginPath(); ctx.arc(0, 0, o.r * (1.1 + p * 2.1), 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      if (o.drop) g.draw.halo(ctx, 0, 0, o.r * 0.9 + Math.sin(S.clock * 7) * 6, CAP[o.drop][1], 0.8);
    });
  }

  function drawFoe(g, ctx, S, e) {
    const q = FOE[e.kind];
    both(ctx, e.x, e.y, e.x < 0 || e.x > W ? 0 : e.kind === 'big' || e.kind === 'small' ? 0 : 24, () => {
      g.draw.halo(ctx, 0, 0, e.r * 2.1, q[2], 0.3);
      ctx.globalCompositeOperation = 'lighter';
      if (e.kind === 'big' || e.kind === 'small') {
        const r = e.r * 1.25, body = [[-1, 0.1], [-0.42, -0.24], [0.42, -0.24], [1, 0.1], [0.45, 0.45], [-0.45, 0.45]];
        poly(ctx, body, r); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#060a10'; ctx.fill(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, q[2], 1.6, 1);
        poly(ctx, [[-0.42, -0.24], [-0.24, -0.62], [0.24, -0.62], [0.42, -0.24]], r, true); beam(ctx, q[2], 1.4, 1);
        poly(ctx, [[-1, 0.1], [1, 0.1]], r, true); beam(ctx, q[2], 1.2, 0.6);
        ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) if ((Math.floor(e.t * 9) + i) % 4 === 0) ctx.fillRect((-0.6 + i * 0.4) * r - 1.5, 0.2 * r, 3, 3);
      } else if (e.kind === 'sat') {
        ctx.rotate(e.a);
        for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); poly(ctx, [[2, 0], [10, -14], [20, 0], [10, 14]], 1); beam(ctx, q[2], 1.5, 1); poly(ctx, [[10, -14], [10, 14]], 1, true); beam(ctx, RED, 1, 0.5); }
      } else if (e.kind === 'seeker') {
        ctx.rotate(e.a); poly(ctx, [[12, 0], [-7, -9], [-2, 0], [-7, 9]], 1); beam(ctx, e.t < 0.5 ? '#fff' : q[2], 1.6, 1);
        ctx.fillStyle = RED; ctx.fillRect(-1, -1.5, 3, 3);
      } else { // thief: a claw, a cab and a sack
        ctx.rotate(e.a); const o = 5 + Math.sin(e.t * 12) * 3;
        poly(ctx, [[8, -7], [-8, -10], [-13, 0], [-8, 10], [8, 7]], 1); beam(ctx, q[2], 1.6, 1);
        poly(ctx, [[8, -7], [17, -o - 2], [20, -o + 3]], 1, true); beam(ctx, ORANGE, 1.6, 1); poly(ctx, [[8, 7], [17, o + 2], [20, o - 3]], 1, true); beam(ctx, ORANGE, 1.6, 1);
        ctx.fillStyle = GOLD; for (let i = 0; i < Math.min(6, e.bag); i++) ctx.fillRect(-9 + (i % 3) * 5, -4 + Math.floor(i / 3) * 5, 3, 3);
      }
    });
  }

  function drawWell(g, ctx, S, w) {
    const k = Math.min(1, w.t / 2);
    both(ctx, w.x, w.y, 110, () => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      g.draw.halo(ctx, 0, 0, 120 * k, '#3d2bff', 0.55);
      for (let i = 0; i < 5; i++) { const p = 1 - wrap(S.clock * 0.45 + i / 5, 1); ctx.globalAlpha = (1 - p) * 0.75; ctx.strokeStyle = i % 2 ? VIOLET : '#5a7dff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 16 + p * 88 * k, (16 + p * 88 * k) * 0.86, S.clock * 0.7, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 0.8; ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let j = 0; j < 12; j++) { const a = S.clock * 2.4 + i * TAU / 3 + j * 0.22, r = (15 + j * 5.4) * k; if (j) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 14 * k, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 15 * k, 0, TAU); ctx.globalCompositeOperation = 'lighter'; beam(ctx, w.t < 2 && TWO(w.t * 8) ? RED : WHITE, 1.8, 1);
    });
  }

  function drawBoss(g, ctx, S) {
    const b = S.boss, jit = b.dying > 0 ? (Math.random() - 0.5) * 9 : 0, rough = b.phase === 3;
    if (b.act === 'dash' && b.k < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.4 * (TWO(b.k * 12) ? 1 : 0); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(b.aim) * 430, b.y + Math.sin(b.aim) * 430); ctx.stroke(); ctx.restore();
    }
    if (b.act === 'inhale' && b.k < 2.2) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.5;
      for (let i = 0; i < 22; i++) { const a = i * 2.4, p = 1 - wrap(S.clock * 0.9 + i * 0.137, 1), r = 105 + p * 190; ctx.globalAlpha = (1 - p) * 0.6; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); ctx.lineTo(b.x + Math.cos(a) * (r + 26), b.y + Math.sin(a) * (r + 26)); ctx.stroke(); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(b.x + jit, b.y + jit);
    g.draw.halo(ctx, 0, 0, rough ? 110 : 160, rough ? PINK : ORANGE, 0.35);
    ctx.save(); ctx.rotate(b.rot);
    for (let i = 0; i < PLATES; i++) { // crust, plate by plate
      const p = b.plates[i];
      if (p.hp <= 0) continue;
      const w = TAU / PLATES, a = i * w, ring = [];
      p.bumps.forEach((k, j) => { const q = a + 0.03 + j / 3 * (w - 0.06); ring.push([Math.cos(q) * SHELL * k * 1.02, Math.sin(q) * SHELL * k * 1.02]); });
      for (let j = 1; j >= 0; j--) { const q = a + 0.05 + j * (w - 0.1); ring.push([Math.cos(q) * 56, Math.sin(q) * 56]); }
      poly(ctx, ring, 1); ctx.fillStyle = p.hot > 0 ? '#fff' : ['#2a0d06', '#241106', '#17110c'][p.hp - 1] || '#17110c'; ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, p.hp === 3 ? '#ffb27a' : p.hp === 2 ? ORANGE : RED, 1.8, 0.8);
      if (p.hp < 3) { const m = a + w / 2; ctx.beginPath(); ctx.moveTo(Math.cos(m) * 94, Math.sin(m) * 94); ctx.lineTo(Math.cos(m + 0.1) * 78, Math.sin(m + 0.1) * 78); ctx.lineTo(Math.cos(m - 0.07) * 62, Math.sin(m - 0.07) * 62); beam(ctx, GOLD, 1.2, 1); }
      ctx.restore();
    }
    ctx.restore();
    // the soft middle: a skin that ripples, and one big eye
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = CORE + Math.sin(a * 5 + S.clock * 6) * (rough ? 5 : 2.5) + Math.sin(a * 3 - S.clock * 4) * 2; if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.fillStyle = b.hot > 0 ? '#ffffff' : '#2b0620'; ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, PINK, 2, 1);
    ctx.lineWidth = 1.2; ctx.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); ctx.quadraticCurveTo(Math.cos(a + 0.3) * 30, Math.sin(a + 0.3) * 30, Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke(); }
    ctx.restore();
    const lid = b.blink < 0 || b.dying > 0 ? 0.1 : 1, wide = b.act === 'spit' && b.k < 0.9 ? 1 + b.k * 0.25 : 1;
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.ellipse(0, 0, 24 * wide, 19 * lid * wide, 0, 0, TAU); ctx.fill();
    if (lid > 0.5) {
      const ex = Math.cos(b.look) * 9, ey = Math.sin(b.look) * 7;
      ctx.fillStyle = b.act ? RED : ORANGE; ctx.beginPath(); ctx.arc(ex, ey, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#14020c'; ctx.beginPath(); ctx.ellipse(ex, ey, 4 * (b.act ? 0.7 : 1.2), 9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(ex - 5, ey - 6, 3, 3);
    }
    if (b.act === 'spit' && b.k < 0.9) g.draw.halo(ctx, Math.cos(b.look) * 92, Math.sin(b.look) * 92, 20 + b.k * 45, GOLD, 0.9);
    if ((b.act === 'ring' || b.act === 'spin') && b.k < 0.8) { ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(0, 0, 100 - b.k * 60, 0, TAU); beam(ctx, PINK, 2, 1); }
    ctx.restore();
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 26, 300, 7);
    ctx.fillStyle = rough ? RED : PINK; ctx.fillRect(250, 26, 300 * clamp(b.hp / b.max, 0, 1), 7);
  }

  function drawShip(g, ctx, S) {
    const s = S.ship;
    both(ctx, s.x, s.y, 22, () => {
      g.draw.halo(ctx, 0, 0, 34, CYAN, 0.22);
      ctx.rotate(s.a);
      ctx.fillStyle = '#060a12'; poly(ctx, SHIP, 1); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      if (s.fire && TWO(S.clock * 26)) { poly(ctx, [[-7, -4], [-15 - Math.random() * 9, 0], [-7, 4]], 1, true); beam(ctx, ORANGE, 1.8, 1.3); }
      if (s.brake) { poly(ctx, [[6, -7], [12, -10]], 1, true); beam(ctx, ORANGE, 1.4, 1); poly(ctx, [[6, 7], [12, 10]], 1, true); beam(ctx, ORANGE, 1.4, 1); }
      poly(ctx, SHIP, 1); beam(ctx, WHITE, 1.9, 1);
      if (S.tier > 0) { poly(ctx, [[-2, -8], [5, -10]], 1, true); beam(ctx, GOLD, 1.5, 1); poly(ctx, [[-2, 8], [5, 10]], 1, true); beam(ctx, GOLD, 1.5, 1); }
      if (S.tier > 1) { poly(ctx, [[-10, -9], [-15, -11]], 1, true); beam(ctx, GOLD, 1.5, 1); poly(ctx, [[-10, 9], [-15, 11]], 1, true); beam(ctx, GOLD, 1.5, 1); }
      if (S.tier > 2) { poly(ctx, [[-6, 0], [-14, 0]], 1, true); beam(ctx, GOLD, 1.5, 1); }
      if (S.shield) { ctx.globalAlpha = 0.65 + 0.3 * Math.sin(S.clock * 8); ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); beam(ctx, CYAN, 1.5, 1); }
    });
  }

  // ---- boot --------------------------------------------------------------------------------------------------------
  GZ.boot({
    slug: 'asteroid-blaster',
    hud: ['lives', 'level'], levelName: 'WAVE',
    controlsHelp: [[['left', 'right'], 'Turn'], ['up', 'Thrust'], ['down', 'Retro jets'], ['a', 'Fire'], ['b', 'Hyperspace. No promises']],
    sounds: {
      pew: [['square', 1250, 260, 0, 0.13, 0.08], ['triangle', 900, 180, 0, 0.12, 0.1]],
      lance: [['sawtooth', 2100, 300, 0, 0.18, 0.08], ['pulse', 1000, 200, 0, 0.14, 0.06]],
      burn: [['noise', 420, 'lowpass', 0, 0.14, 0.2]],
      rock3: [['noise', 520, 'lowpass', 0, 0.5, 0.42], ['sine', 90, 30, 0, 0.4, 0.3]],
      rock2: [['noise', 900, 'lowpass', 0, 0.34, 0.34], ['sine', 140, 50, 0, 0.25, 0.2]],
      rock1: [['noise', 1700, 'lowpass', 0, 0.2, 0.26]],
      thumpA: [['triangle', 74, 58, 0, 0.13, 0.5], ['square', 74, 60, 0, 0.08, 0.05]],
      thumpB: [['triangle', 62, 48, 0, 0.13, 0.5], ['square', 62, 50, 0, 0.08, 0.05]],
      sirenLo: [['square', 420, 560, 0, 0.13, 0.045]],
      sirenHi: [['square', 860, 1180, 0, 0.09, 0.04]],
      jumpOut: [['sine', 1400, 90, 0, 0.4, 0.2], ['noise', 3000, 'highpass', 0, 0.2, 0.06]],
      jumpIn: [['sine', 120, 1100, 0, 0.3, 0.16]],
      ore: [['triangle', 880, 1320, 0, 0.09, 0.14]],
      fuse: [['square', 1500, 1500, 0, 0.05, 0.06], ['square', 1500, 1500, 0.18, 0.05, 0.06], ['square', 1900, 1900, 0.36, 0.05, 0.07], ['square', 2300, 2300, 0.52, 0.1, 0.08]],
      clank: [['square', 700, 520, 0, 0.05, 0.08], ['triangle', 1500, 1200, 0, 0.07, 0.1]],
      growl: [['sawtooth', 62, 88, 0, 0.7, 0.16], ['noise', 260, 'lowpass', 0, 0.6, 0.16]],
      roar: [['sawtooth', 140, 38, 0, 1.1, 0.26], ['sawtooth', 97, 31, 0, 1.2, 0.2], ['noise', 500, 'lowpass', 0, 1, 0.25]],
      spit: [['noise', 700, 'bandpass', 0, 0.3, 0.4], ['sine', 300, 70, 0, 0.3, 0.24]],
      spore: [['sine', 620, 180, 0, 0.35, 0.14], ['triangle', 930, 270, 0, 0.3, 0.07]],
      dash: [['sawtooth', 90, 420, 0, 0.5, 0.18], ['noise', 900, 'lowpass', 0, 0.5, 0.24]]
    },
    music: {
      // Classic leaves the rhythm to the two-note thump, which update() plays.
      drift: { bpm: 60, layers: [
        { wave: 'sine', vol: 0.075, echo: true, notes: 'D3 - - - - - - - - - - - . . . . C3 - - - - - - - - - - - . . . . Bb2 - - - - - - - - - - - . . . . A2 - - - - - - - - - - - . . . .' },
        { wave: 'triangle', vol: 0.03, echo: true, notes: '. . . . A4 - - - . . . . . . F4 - . . . . G4 - - - . . . . . . . . . . . . D4 - - - . . F4 - . . . . . . . . E4 - - - . . . . C#4 - - - . .' },
        { wave: 'triangle', vol: 0.024, min: 0.45, echo: true, notes: 'D5 . A4 . F4 . A4 . D5 . A4 . F4 . A4 . C5 . G4 . E4 . G4 . C5 . G4 . E4 . G4 .' }] },
      stage: { bpm: 100, layers: [
        { wave: 'triangle', vol: 0.21, notes: 'D2 - . D2 . . D2 . F2 - . . G2 . A2 . D2 - . D2 . . D2 . C2 - . . C2 . E2 . B1 - . B1 . . B1 . D2 - . . E2 . F#2 . G2 - . G2 . . G2 . A2 - . . A2 . C#2 .' },
        { drums: 'k.....k...s.....', vol: 0.8 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'D4 - - - . . A4 - - - G4 - F4 - E4 - . . . . D4 - F4 - G4 - - - - - . . F#4 - - - . . B4 - - - A4 - F#4 - D4 - . . G4 - - - B4 - A4 - - - - - E4 - . .' },
        { drums: '..h...h...h...hh', vol: 0.7, min: 0.2 },
        { wave: 'pulse', vol: 0.02, min: 0.38, notes: 'D5 A4 F4 A4 D5 A4 F4 A4 E5 C5 G4 C5 E5 C5 G4 C5 F#5 D5 B4 D5 F#5 D5 B4 D5 G5 D5 B4 D5 E5 C#5 A4 C#5' },
        { drums: 'k...k...k...k...', vol: 0.6, min: 0.6 }] },
      boss: { bpm: 152, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'F#1 . F#2 . F#1 . F#2 G2 F#1 . F#2 . C2 . B1 . F#1 . F#2 . F#1 . F#2 G2 A2 . G2 . E2 . F2 .' },
        { drums: 'k.h.s.h.k.kks.h.', vol: 0.9 },
        { wave: 'triangle', vol: 0.09, notes: 'F#3 - - - - - G3 - F#3 - - - C3 - - - F#3 - - - - - A3 - G3 - - - F3 - - -' },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'F#4 - . . C5 - B4 - . . F#4 - G4 - . . F#4 - . . C5 - D5 - C#5 - . . A4 - G4 -' },
        { wave: 'pulse', vol: 0.02, min: 0.5, notes: 'F#5 G5 F#5 C5 F#5 G5 F#5 C5 F#5 G5 A5 G5 F#5 F5 E5 F5' }] }
    },

    init(g) {
      Object.assign(g.state, {
        ship: { x: 400, y: 300, vx: 0, vy: 0, a: -Math.PI / 2, spin: 0, on: true, away: 0, safe: 1.5, fire: false, brake: false, hum: 0 },
        rocks: [], shots: [], volleys: [], darts: [], foes: [], wells: [], ore: [], caps: [], wreck: [], boss: null,
        weapon: '', weaponT: 0, shield: false, tier: 0, cargo: 0, chain: 0, chainT: 0, trigger: 0, down: 0, jumps: 0, hits: 0, blasts: 0,
        clock: 0, beat: 0, beatGap: 1, side: 0, age: 0, clear: 0, thrusted: false, saucerT: 9, guestT: 9, banner: { t: 0, a: '', b: '' }, bot: null,
        nextLife: g.rules === 'classic' ? 10000 : 30000
      });
      g.setLives(3); g.setLevel(1);
      startWave(g);
      if (g.demo) g.state.banner.t = 0;
    },

    update(g, dt) {
      const S = g.state, remix = g.rules === 'remix';
      S.clock += dt; S.age += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      updateShip(g, S, dt);
      updateRocks(g, S, dt);
      visitors(g, S, dt);
      updateFoes(g, S, dt);
      if (S.boss) updateBoss(g, S, dt);
      updateShots(g, S, dt);

      // The heartbeat: slow at first, frantic after a minute or when the field thins out.
      if (!remix) {
        S.beatGap = clamp(1.05 - S.age * 0.012 - (S.rocks.length && S.rocks.length < 5 ? 0.12 : 0), 0.26, 1.05);
        S.beat -= dt;
        if (S.beat <= 0 && S.rocks.length) { S.beat = S.beatGap; S.side = 1 - S.side; g.audio.play(S.side ? 'thumpA' : 'thumpB'); }
      }

      if (g.score >= S.nextLife) {
        S.nextLife += remix ? 50000 : 10000;
        g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(400, 220, 'EXTRA SHIP', { color: LIME, size: 13, life: 1.6 });
      }

      if (S.clear > 0) {
        S.clear -= dt;
        if (S.clear <= 0) { g.setLevel(g.level + 1); startWave(g); }
      } else if (!S.rocks.length && !S.boss && !S.foes.some((e) => e.kind !== 'thief')) {
        if (!S.thrusted && S.hits > 0 && !(remix && g.level % 5 === 0)) g.medal('drift');
        S.hits = 0; S.clear = remix ? 2.6 : 1.8; // a moment to gather what is floating
        if (remix) { S.wells = []; g.audio.play('levelup'); }
      }
      const near = alive(S) ? S.rocks.filter((o) => gap(o, S.ship) < 130 + o.r).length : 0;
      g.music.danger(near * 0.09 + S.foes.length * 0.16 + S.darts.length * 0.03 + Math.min(0.3, S.age / 200) + (S.boss && S.boss.phase === 3 ? 0.5 : S.boss ? 0.2 : 0) + (g.lives <= 1 ? 0.12 : 0));
    },

    render(g, ctx) {
      const S = g.state, remix = g.rules === 'remix';
      backdrop(g, ctx, S);
      for (const w of S.wells) drawWell(g, ctx, S, w);
      for (const o of S.ore) {
        if (o.t < 2 && TWO(o.t * 9)) continue;
        g.draw.halo(ctx, o.x, o.y, 13, GOLD, 0.6);
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); poly(ctx, [[5, 0], [0, 4], [-5, 0], [0, -4]], 1); ctx.fillStyle = '#7a4a00'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke(); ctx.restore();
      }
      if (S.boss) drawBoss(g, ctx, S);
      for (const o of S.rocks) drawRock(g, ctx, S, o);
      for (const e of S.foes) drawFoe(g, ctx, S, e);
      for (const c of S.caps) {
        if (c.t < 3 && TWO(c.t * 8)) continue;
        const q = CAP[c.kind];
        g.draw.halo(ctx, c.x, c.y, 30, q[1], 0.6);
        ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = q[1]; ctx.lineWidth = 2;
        ctx.save(); ctx.translate(c.x, c.y); poly(ctx, [[0, -14], [12, -7], [12, 7], [0, 14], [-12, 7], [-12, -7]], 1); ctx.fill(); ctx.stroke(); ctx.restore();
        g.draw.text(ctx, q[0], c.x + 1, c.y + 5, { size: 10, color: q[1], align: 'center' });
      }
      for (const s of S.shots) {
        const c = s.kind ? CAP[s.kind][1] : WHITE, v = Math.hypot(s.vx, s.vy) || 1, l = s.kind === 'lance' ? 26 : 7;
        g.draw.halo(ctx, s.x, s.y, 13, s.kind ? c : CYAN, 0.8);
        ctx.lineCap = 'round'; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx / v * l, s.y - s.vy / v * l); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, 1.8, 0, TAU); ctx.fill();
      }
      for (const d of S.darts) {
        g.draw.halo(ctx, d.x, d.y, 15, d.color, 0.85);
        ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(d.x, d.y, 4 + Math.sin(d.t * 22), 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(d.x, d.y, 1.9, 0, TAU); ctx.fill();
      }
      for (const w of S.wreck) {
        ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.rot); ctx.globalAlpha = Math.min(1, w.t); ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); ctx.moveTo(-w.a[0] / 2, -w.a[1] / 2); ctx.lineTo(w.a[0] / 2, w.a[1] / 2); beam(ctx, WHITE, 1.8, 1); ctx.restore();
      }
      if (alive(S) && (S.ship.safe <= 0 || !TWO(S.ship.safe * 12))) drawShip(g, ctx, S);

      for (let i = 0; i < Math.min(8, g.lives - 1); i++) { ctx.save(); ctx.translate(26 + i * 18, 28); ctx.rotate(-Math.PI / 2); poly(ctx, SHIP, 0.62); ctx.strokeStyle = WHITE; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
      if (remix) {
        g.draw.text(ctx, 'HOLD', 24, 588, { size: 8, color: GOLD });
        for (let i = 0; i < 20; i++) { ctx.fillStyle = i < S.cargo ? GOLD : 'rgba(255,230,0,.16)'; ctx.fillRect(64 + i * 6, 580, 4, 8); }
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i < S.tier ? GOLD : 'rgba(255,230,0,.16)'; ctx.beginPath(); ctx.arc(196 + i * 12, 584, 4, 0, TAU); ctx.fill(); }
        if (S.weapon) g.draw.text(ctx, CAP[S.weapon][2] + ' ' + Math.ceil(S.weaponT), 776, 588, { size: 8, color: CAP[S.weapon][1], align: 'right' });
        if (mult(S) > 1) {
          g.draw.text(ctx, 'x' + mult(S), 776, 42, { size: 20, color: CYAN, align: 'right', glow: true });
          ctx.fillStyle = CYAN; ctx.fillRect(776 - 50 * clamp(S.chainT / 6, 0, 1), 50, 50 * clamp(S.chainT / 6, 0, 1), 3);
        }
      }
      if (S.banner.t > 0 && S.banner.a) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        g.draw.text(ctx, S.banner.a, 400, 210, { size: 22, color: S.banner.a === 'WARNING' ? RED : WHITE, align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 240, { size: 9, color: remix ? GOLD : WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

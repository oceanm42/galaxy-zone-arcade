/*!
 * games/vortex/game.js
 * Vortex, Location No. 4. After Tempest (1981).
 *
 * Classic: a claw on the rim of sixteen different wells. Flippers walk the
 * edges, tankers carry passengers, spikers leave spikes, fuseballs ride the
 * lines, pulsars light up whole lanes. One big zap a level and one small one,
 * then a dive to the next well past whatever spikes you left standing.
 * Remix: a jump, a droid, pickups that ride up the lanes, mirrors, bulkheads,
 * a kill chain that pays for depth, and the thing at the bottom.
 *
 * Geometry: a well is 16 rim points. A lane is the gap between two of them.
 * Height t runs from 0 (bottom) to 1 (rim) and proj() does honest perspective
 * with a camera that leans as you move and dives down the well on a warp.
 * Every outline runs left to right along its bottom edge, so RIGHT moves right
 * where you start and (-dy, dx) always points out of the well.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2, N = 16, DEEP = 5.4;
  const WHITE = '#eaf6ff', CYAN = '#00f0ff', GOLD = '#ffe600', ORANGE = '#ff8a00', RED = '#ff3355', PINK = '#ff2ec4', LIME = '#39ff6a', VIOLET = '#a94dff';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const mod = (v, n) => ((v % n) + n) % n;
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const blink = (t) => Math.floor(t) % 2 === 0;

  // ---- sixteen wells ------------------------------------------------------------------
  const ringOf = (f) => { const p = []; for (let i = 0; i < N; i++) { const a = Math.PI / 2 - (i - 0.5) / N * TAU, r = f(a, i); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }; // bottom first, then to the right
  const openOf = (f) => { const p = []; for (let i = 0; i < N; i++) { const x = -1 + 2 * i / (N - 1); p.push([x, f(x, i)]); } return p; };
  function even(corners, closed) { // N points at equal steps along an outline
    const seg = [], n = closed ? corners.length : corners.length - 1; let all = 0;
    for (let i = 0; i < n; i++) { const a = corners[i], b = corners[(i + 1) % corners.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, l, all]); all += l; }
    const out = [];
    for (let k = 0; k < N; k++) { const d = all * k / (closed ? N : N - 1); let s = seg[n - 1]; for (const q of seg) if (d <= q[3] + q[2] + 1e-9) { s = q; break; } const u = clamp((d - s[3]) / (s[2] || 1), 0, 1); out.push([lerp(s[0][0], s[1][0], u), lerp(s[0][1], s[1][1], u)]); }
    return out;
  }
  function heart() {
    const c = [];
    for (let i = 0; i < 128; i++) { const t = Math.PI - i / 128 * TAU, s = Math.sin(t); c.push([s * s * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }
    return even(c, true);
  }
  const grid = (list, k) => list.map((p) => [p[0] * k, p[1] * k]);
  const WELLS = [
    { name: 'THE DRUM', vp: 262, pts: ringOf(() => 1) },
    { name: 'THE CRATE', vp: 262, pts: grid([[-1, 2], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -2], [-2, -2], [-2, -1], [-2, 0], [-2, 1], [-2, 2]], 0.48) },
    { name: 'THE PLUS', vp: 268, pts: grid([[-1, 2], [0, 2], [1, 2], [1, 1], [2, 1], [2, 0], [2, -1], [1, -1], [1, -2], [0, -2], [-1, -2], [-1, -1], [-2, -1], [-2, 0], [-2, 1], [-1, 1]], 0.5) },
    { name: 'THE GOGGLES', vp: 270, pts: ringOf((a) => 0.69 + 0.33 * Math.cos(2 * a)).map((p) => [p[0], p[1] * 1.4]) },
    { name: 'THE WINDMILL', vp: 268, pts: grid([[-1, 3], [1, 3], [1.15, 1.9], [1.9, 1.15], [3, 1], [3, -1], [1.9, -1.15], [1.15, -1.9], [1, -3], [-1, -3], [-1.15, -1.9], [-1.9, -1.15], [-3, -1], [-3, 1], [-1.9, 1.15], [-1.15, 1.9]], 0.333) },
    { name: 'THE WEDGE', vp: 320, pts: [0, 1, 2, 3, 4, 5].map((i) => [-1 + i / 3, 0.88]).concat([0, 1, 2, 3, 4].map((i) => [1 - i / 5, 0.88 - i * 0.366]), [0, 1, 2, 3, 4].map((i) => [-i / 5, -0.95 + i * 0.366])) },
    { name: 'THE CLOVER', vp: 268, pts: ringOf((a) => 0.75 - 0.3 * Math.cos(4 * a)) },
    { name: 'THE VEE', open: true, vp: 170, pts: openOf((x) => 0.95 - 1.75 * Math.abs(x)) },
    { name: 'THE STAIRS', open: true, vp: 150, side: 590, pts: openOf((x, i) => i).map((p, i) => [-1 + Math.ceil(i / 2) * 0.23, -0.66 + Math.floor(i / 2) * 0.22]) },
    { name: 'THE TROUGH', open: true, vp: 190, pts: even([[-0.86, -0.9], [-0.86, 0.3], [-0.78, 0.58], [-0.58, 0.8], [-0.3, 0.9], [0.3, 0.9], [0.58, 0.8], [0.78, 0.58], [0.86, 0.3], [0.86, -0.9]]) },
    { name: 'THE SHELF', open: true, vp: 150, pts: openOf(() => 0.62) },
    { name: 'THE HEART', vp: 280, pts: heart() },
    { name: 'THE BURR', vp: 268, pts: ringOf((a, i) => (i % 2 ? 1.02 : 0.64)) },
    { name: 'THE DOUBLE DIP', open: true, vp: 110, pts: openOf((x) => 0.36 - 0.46 * Math.cos(TAU * x)) },
    { name: 'THE FUNNEL', open: true, vp: 80, pts: [[-1, -0.3], [-0.86, -0.2], [-0.71, -0.12], [-0.56, -0.06], [-0.46, 0.18], [-0.35, 0.42], [-0.23, 0.66], [-0.09, 0.9], [0.09, 0.9], [0.23, 0.66], [0.35, 0.42], [0.46, 0.18], [0.56, -0.06], [0.71, -0.12], [0.86, -0.2], [1, -0.3]] },
    { name: 'THE FIGURE EIGHT', vp: 272, eight: true, pts: new Array(N).fill(0).map((_, i) => { const t = Math.PI - (i - 1.5) / N * TAU + Math.PI; return [Math.cos(t), Math.sin(2 * t) * 0.72]; }) }
  ];
  const HUES = ['#2f6bff', '#a94dff', '#00c8a8', '#e08a00', '#ff2ec4', '#00a8ff', '#8fce00', '#8a6bff'];
  const LAPS = ['#3355ff', '#e02a4e', '#c8a800', '#00b8d0', '#39456e', '#18b858'];

  function makeWell(g) {
    const remix = g.rules === 'remix', boss = remix && g.level % 5 === 0;
    const n = boss ? 0 : (remix ? g.level - 1 - Math.floor(g.level / 5) : g.level - 1) % N, d = WELLS[n];
    const pts = d.pts.map((p) => [400 + p[0] * 292, 298 + p[1] * 232]), lanes = d.open ? N - 1 : N, out = [];
    for (let i = 0; i < lanes; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      // On the figure eight one loop runs backwards, so ask which way is out.
      out.push(d.eight && (-(b[1] - a[1]) * ((a[0] + b[0]) / 2 - (a[0] + b[0] > W ? 560 : 240)) + (b[0] - a[0]) * ((a[1] + b[1]) / 2 - 298)) < 0 ? -1 : 1);
    }
    return { id: n, name: boss ? 'THE BOTTOM' : d.name, open: !!d.open, pts: pts, lanes: lanes, out: out, vx: boss ? 400 : d.side || 400, vy: boss ? 285 : d.vp, color: boss ? PINK : remix ? HUES[(g.level - 1) % HUES.length] : LAPS[Math.floor((g.level - 1) / N) % LAPS.length] };
  }

  // ---- perspective ---------------------------------------------------------------------------
  function proj(S, p, t) {
    const d = Math.max(0.05, 1 + (1 - t - S.cam) * DEEP), w = S.well, vx = w.vx + S.leanX, vy = w.vy + S.leanY;
    return [vx + (p[0] - vx) / d, vy + (p[1] - vy) / d];
  }
  const edge = (S, i, t) => proj(S, S.well.pts[S.well.open ? clamp(i, 0, N - 1) : mod(i, N)], t);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  /** Both ends of a lane at height t. Lane may be fractional while sliding. */
  function span(S, lane, t) {
    const l = Math.floor(lane), f = lane - l;
    const a = edge(S, l, t), b = edge(S, l + 1, t);
    if (f < 0.001) return [a, b];
    const c = edge(S, l + 2, t);
    return [[lerp(a[0], b[0], f), lerp(a[1], b[1], f)], [lerp(b[0], c[0], f), lerp(b[1], c[1], f)]];
  }
  const center = (S, lane, t) => { const q = span(S, lane, t); return mid(q[0], q[1]); };
  const step = (S, lane, d) => (S.well.open ? clamp(lane + d, 0, S.well.lanes - 1) : mod(lane + d, S.well.lanes));
  function delta(S, a, b) { let d = b - a; const n = S.well.lanes; if (!S.well.open) { d = mod(d, n); if (d > n / 2) d -= n; } return d; }

  // ---- levels -----------------------------------------------------------------------------------
  function startLevel(g) {
    const S = g.state, L = g.level, r = g.rng('stage' + L), remix = g.rules === 'remix';
    S.well = makeWell(g); S.spikes = new Array(S.well.lanes).fill(0); S.cut = new Array(S.well.lanes).fill(false);
    S.foes = []; S.bolts = []; S.shots = []; S.caps = []; S.queue = []; S.boss = null; S.zaps = 2; S.jump = 0; S.lost = false;
    S.lane = S.well.open ? 7 : 1; S.pos = S.lane; S.pt = 1; S.mode = 'enter'; S.t = 0; S.cam = -4; S.spawn = 0.4; S.safe = 0;
    if (S.droid) S.droid.lane = step(S, S.lane, 5);
    S.banner = { t: 1.7, a: remix ? S.well.name : 'LEVEL ' + L, b: remix ? 'LEVEL ' + L : S.well.name };
    if (remix && L % 5 === 0) {
      S.boss = makeBoss(L / 5); S.banner = { t: 2.4, a: 'THE BOTTOM', b: 'IT WAS HERE FIRST. SHOOT THE EYE' };
      g.audio.play('alarm'); g.music.play('boss'); return;
    }
    g.music.play(remix ? 'stage' : 'deep');
    const bag = [], put = (k, n) => { for (let i = 0; i < n; i++) bag.push(k); };
    put('flip', 10);
    if (remix) { if (L > 1) { put('tank', 3); put('spike', 2); } if (L > 2) put('mirror', 3); if (L > 3) put('wall', 2); if (L > 5) put('fuse', 3); if (L > 7) put('pulse', 3); } else { if (L > 2) { put('tank', 3); put('spike', 2); } if (L > 6) put('fuse', 1 + Math.min(4, Math.floor(L / 5))); if (L > 10) put('pulse', 3); }
    const n = Math.min(36, 9 + L * 2);
    let spikers = 0;
    for (let i = 0; i < n; i++) {
      let k = pick(bag, r); if (k === 'spike' && ++spikers > 4) k = 'flip';
      if (i === 0 && L === 3) k = 'tank'; if (i === 1 && L === 3) k = 'spike';
      const cargo = L < 9 ? 'flip' : pick(['flip', 'flip', 'fuse', L > 12 ? 'pulse' : 'flip'], r);
      S.queue.push({ kind: k, lane: Math.floor(r() * S.well.lanes), cargo: cargo, drop: '', spin: r() * TAU });
    }
    if (remix) for (let i = 0; i < 3; i++) pick(S.queue.filter((q) => q.kind !== 'spike'), r).drop = i === 0 && L === 1 ? 'droid' : pick(['laser', 'wide', 'droid', 'zap', 'shield'], r);
  }

  const FOE = { flip: [150, RED], tank: [100, VIOLET], spike: [50, LIME], fuse: [250, GOLD], pulse: [200, CYAN], mirror: [250, WHITE], wall: [400, ORANGE] };
  const hue = (g, k) => (k === 'flip' && g.rules === 'classic' && Math.floor((g.level - 1) / N) % 6 === 1 ? '#c86bff' : FOE[k][1]);
  function foe(S, kind, lane, t) { return { kind: kind, lane: lane, t: t, flip: null, wait: 0.7 + Math.random(), fire: 1 + Math.random() * 2.2, hp: kind === 'wall' ? 7 : 1, hot: 0, age: Math.random() * 3, down: false, top: 0.35 + Math.random() * 0.55, cargo: 'flip', drop: '', dead: false }; }
  /** Which lane a shot has to be in to hit it. Fuseballs only count while they cross. */
  function laneOf(e) { return e.flip ? (e.kind === 'fuse' ? e.flip.across : e.flip.p < 0.5 ? e.lane : e.flip.to) : e.kind === 'fuse' ? -1 : e.lane; }

  function hop(S, e, dir, time) { // one lane over, hinged on the line in between
    const to = step(S, e.lane, dir);
    if (e.kind === 'fuse') { const n = S.well.open ? N : S.well.lanes, k = S.well.open ? clamp(e.lane + dir, 0, N - 1) : mod(e.lane + dir, n); if (k === e.lane) return; e.flip = { to: k, p: 0, time: time, dir: dir, across: dir > 0 ? e.lane : k }; return; }
    if (to === e.lane) return;
    e.flip = { to: to, p: 0, time: time, dir: dir };
  }

  function updateFoes(g, S, dt) {
    const L = g.level, up = 0.15 + Math.min(0.24, L * 0.011), rng = Math.random, can = S.mode === 'play' && S.jump <= 0 && S.safe <= 0;
    for (const e of S.foes) {
      if (e.dead) continue;
      e.age += dt; e.hot = Math.max(0, e.hot - dt); e.wait -= dt; e.fire -= dt;
      const rim = e.t >= 1, at = delta(S, e.lane, S.lane);
      if (e.flip) { e.flip.p += dt / e.flip.time; if (e.flip.p >= 1) { e.lane = e.flip.to; e.flip = null; if (rim && e.kind !== 'fuse' && e.lane === S.lane && can) { caught(g, S, e); return; } } }
      if (e.kind === 'flip' || e.kind === 'mirror' || e.kind === 'pulse') {
        const v = e.kind === 'flip' ? up : up * 0.62;
        if (!rim) { e.t = Math.min(1, e.t + v * (e.flip ? 0.5 : 1) * dt); if (e.t >= 1) { e.wait = 0.35; g.audio.play('rim', { x: center(S, e.lane, 1)[0] }); } }
        if (!e.flip && e.wait <= 0) {
          if (rim) { if (at) hop(S, e, Math.sign(at), Math.max(0.2, 0.34 - L * 0.006)); else if (can) { caught(g, S, e); return; } e.wait = Math.max(0.28, 0.62 - L * 0.018) + rng() * 0.15; } else if (e.kind !== 'mirror' && (L > 1 || e.kind === 'pulse')) { hop(S, e, rng() < 0.5 ? -1 : 1, 0.3); e.wait = 0.5 + rng() * 1.3; } else e.wait = 1;
        }
        if (e.kind === 'pulse') { // warns for half a second, then the lane is live
          e.beat = mod(e.age, 2.4);
          if (e.beat > 1.9 && !e.zapped) { e.zapped = true; g.audio.play('live', { x: center(S, e.lane, 1)[0] }); } if (e.beat < 1.9) e.zapped = false;
          if (e.beat > 1.9 && !e.flip && e.lane === S.lane && can) { die(g, S, 'shock'); return; }
        }
      } else if (e.kind === 'tank') {
        e.t += up * 0.6 * dt; if (e.t >= 0.72) { open(g, S, e); continue; }
      } else if (e.kind === 'spike') {
        if (!e.down) { e.t += 0.42 * dt; S.spikes[e.lane] = Math.max(S.spikes[e.lane], Math.min(e.t, 0.92)); if (e.t > 0.08) S.cut[e.lane] = false; if (e.t >= e.top) e.down = true; } else { e.t -= 0.62 * dt; if (e.t <= 0.02) { e.t = 0.02; e.down = false; e.top = 0.35 + rng() * 0.55; const low = []; S.spikes.forEach((h, i) => { if (h < 0.3) low.push(i); }); e.lane = low.length ? pick(low, rng) : Math.floor(rng() * S.well.lanes); } }
      } else if (e.kind === 'fuse') { // rides the lines, and only the crossing is dangerous, to both of you
        if (!e.flip) {
          if (!rim) e.t = Math.min(1, e.t + up * 0.95 * dt);
          if (e.wait <= 0) { const side = delta(S, e.lane, S.lane) >= 0 ? 1 : -1; hop(S, e, rim ? side : rng() < 0.5 ? -1 : 1, rim ? 0.36 : 0.45); e.wait = rim ? 0.6 + rng() * 0.6 : 0.5 + rng() * 0.9; }
        } else if (rim && e.flip.across === S.lane && e.flip.p > 0.38 && e.flip.p < 0.85 && can) { die(g, S, 'shock'); return; }
      } else if (e.kind === 'wall') {
        e.t += up * 0.55 * dt;
        if (e.t >= 1) { e.dead = true; g.audio.play('slam', { x: center(S, e.lane, 1)[0] }); g.fx.shake(6, 0.25); if (can && Math.abs(delta(S, e.lane, S.lane)) <= 1) { die(g, S, 'shock'); return; } }
      }
      if (e.fire <= 0 && !e.flip && e.t < 0.86 && e.t > 0.03 && S.mode === 'play' && (e.kind === 'flip' || e.kind === 'tank' || e.kind === 'spike')) {
        e.fire = Math.max(1.4, 3.6 - L * 0.12) * (0.6 + rng() * 0.9);
        if (S.shots.length < Math.min(6, 1 + Math.floor(L / 2))) { S.shots.push({ lane: e.lane, t: e.t, v: 0.46 + Math.min(0.34, L * 0.016), age: 0 }); g.audio.play('spit', { x: center(S, e.lane, 1)[0] }); }
      }
    }
    if (S.foes.some((e) => e.dead)) S.foes = S.foes.filter((e) => !e.dead);
  }
  function open(g, S, e) { // a tanker lets its passengers out on both sides
    e.dead = true;
    for (const d of [-1, 1]) { const k = foe(S, e.cargo, step(S, e.lane, d), Math.min(0.95, e.t)); if (e.cargo === 'fuse') k.lane = d < 0 ? e.lane : S.well.open ? e.lane + 1 : mod(e.lane + 1, N); k.wait = 0.5; S.foes.push(k); }
  }

  // ---- scoring ---------------------------------------------------------------------------------------
  const mult = (S) => Math.min(3, 1 + Math.floor(S.chain / 10));
  function kill(g, S, e, how) {
    if (e.dead) return;
    e.dead = true;
    const p = e.kind === 'fuse' ? edge(S, e.lane, e.t) : center(S, e.lane, e.t), c = hue(g, e.kind), k = 0.35 + e.t * 0.8, remix = g.rules === 'remix';
    let n = FOE[e.kind][0];
    if (e.kind === 'fuse') n = e.t > 0.66 ? 250 : e.t > 0.33 ? 500 : 750;
    if (remix) { const was = mult(S); S.chain += e.t < 0.45 ? 2 : 1; S.chainT = 2.6; n *= mult(S); if (mult(S) > was) g.audio.play('coin'); }
    g.addScore(n);
    g.fx.explode(p[0], p[1], { color: c, scale: k }); g.fx.text(p[0], p[1] - 12, n, { size: 7 + e.t * 4, color: remix && mult(S) > 1 ? CYAN : GOLD });
    g.audio.play(e.kind === 'tank' || e.kind === 'wall' ? 'explode' : 'pop', { x: p[0], rate: 0.8 + (1 - e.t) * 0.7 });
    if (e.kind === 'tank' && how !== 'zap') open(g, S, e);
    if (e.drop) S.caps.push({ lane: laneOf(e) < 0 ? Math.min(e.lane, S.well.lanes - 1) : e.lane, t: e.t, kind: e.drop, hold: 2 });
    if (e.kind === 'wall' || e.t > 0.9) { g.fx.hitstop(0.025); g.fx.shake(3, 0.15); }
  }

  // ---- the claw ----------------------------------------------------------------------------------------
  function die(g, S, how) {
    if (S.mode !== 'play' && S.mode !== 'warp') return;
    const p = center(S, S.lane, S.pt);
    if (S.shield && S.mode === 'play') { S.shield = false; S.safe = 1.4; g.audio.play('hit', { x: p[0] }); g.fx.ring(p[0], p[1], { color: CYAN, r: 80 }); g.fx.shake(6, 0.25); return; }
    S.mode = 'down'; S.t = how === 'grab' ? 1.9 : 1.6; S.chain = 0; S.power = ''; S.lost = true; S.spiked = how === 'spike';
    g.setLives(g.lives - 1);
    if (how === 'grab') { g.audio.play('dragged', { x: p[0] }); g.fx.shake(6, 0.6); } else {
      S.grab = null;
      g.audio.play('die', { x: p[0] }); g.audio.play('bigExplode', { x: p[0], vol: 0.7 });
      g.fx.explode(p[0], p[1], { color: GOLD, scale: 2 }); for (let i = 0; i < 3; i++) g.fx.ring(p[0], p[1], { color: [WHITE, GOLD, RED][i], r: 70 + i * 60, life: 0.5 + i * 0.2 });
      g.fx.shake(13, 0.6); g.fx.hitstop(0.1); g.fx.flash('#ffffff', 0.12);
    }
  }
  function caught(g, S, e) { if (S.shield) { e.dead = true; die(g, S, 'shock'); return; } S.grab = e; die(g, S, 'grab'); }

  function revive(g, S) {
    if (g.lives <= 0) { S.t = 0.001; g.gameOver(); return; }
    S.grab = null; S.shots = []; S.bolts = []; S.jump = 0;
    if (S.spiked && S.leaving) { S.spikes[S.lane] = 0; S.pt = 1; S.cam = 0; S.mode = 'warp'; S.t = 0; S.safe = 0; S.leaving = true; return; } // the spike is spent; dive again
    // Everything slides back down so you get a clear look before it starts again.
    S.foes.forEach((e) => { e.t = Math.min(e.t, 0.1 + Math.random() * 0.25); e.flip = null; e.wait = 1 + Math.random(); if (e.kind === 'fuse') e.lane = Math.min(e.lane, S.well.lanes - 1); });
    if (S.boss) { S.boss.waves = []; S.boss.arms = []; S.boss.beam = null; S.boss.act = ''; S.boss.t = 1.6; }
    S.mode = 'play'; S.safe = 2; S.pt = 1; S.cam = 0; g.audio.play('warp', { rate: 1.4 });
  }

  function fire(g, S) {
    const power = S.power, cap = power === 'laser' ? 12 : 8;
    if (S.gun > 0 || S.bolts.filter((b) => !b.pal).length >= cap * (power === 'wide' ? 3 : 1)) return;
    S.gun = power === 'laser' ? 0.075 : 0.105;
    const add = (lane) => S.bolts.push({ lane: lane, t: Math.min(1, S.pt), was: Math.min(1, S.pt) + 0.02, hard: power === 'laser', pal: false });
    add(S.lane);
    if (power === 'wide') [-1, 1].forEach((d) => { const l = step(S, S.lane, d); if (l !== S.lane) add(l); });
    g.audio.play(power === 'laser' ? 'beam' : 'zipp', { x: center(S, S.lane, 1)[0], rate: 0.97 + Math.random() * 0.06 });
  }
  function zap(g, S) {
    if (S.zaps <= 0 || S.mode !== 'play') { g.audio.play('click'); return; }
    const full = S.zaps === 2, p = center(S, S.lane, 1); let n = 0;
    S.zaps--;
    const list = S.foes.filter((e) => !e.dead), hit = full ? list : list.length ? [list.reduce((a, b) => (a.t > b.t ? a : b))] : [];
    S.arcs = hit.map((e) => ({ a: p, b: e.kind === 'fuse' ? edge(S, e.lane, e.t) : center(S, e.lane, e.t) })); S.arcT = 0.35; S.glow = full ? 1 : 0.4;
    hit.forEach((e) => { kill(g, S, e, 'zap'); n++; });
    S.foes = S.foes.filter((e) => !e.dead);
    if (full) S.shots = [];
    if (S.boss) { hurtBoss(g, S, full ? 14 : 5, true); S.boss.arms = full ? [] : S.boss.arms; }
    if (n >= 6) g.medal('zap');
    g.audio.play('superzap', { rate: full ? 1 : 1.5 }); g.fx.flash('#ffffff', full ? 0.3 : 0.12); g.fx.shake(full ? 11 : 5, 0.45);
  }

  function updateClaw(g, S, dt) {
    const i = g.input, remix = g.rules === 'remix';
    S.safe = Math.max(0, S.safe - dt); S.gun -= dt;
    const dir = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0);
    // First step at once, a short breath, then a run: taps are exact, holds are fast.
    if (!dir) { S.held = 0; S.rep = 0; } else {
      if (dir !== S.held) { S.held = dir; S.rep = 0; S.runs = 0; }
      S.rep -= dt;
      if (S.rep <= 0) { const to = step(S, S.lane, dir); S.rep += S.runs ? 0.062 : 0.12; S.runs++; if (to !== S.lane) { S.lane = to; g.audio.play('tick', { x: center(S, to, 1)[0] }); } }
    }
    const d = delta(S, S.pos, S.lane); S.pos += d * Math.min(1, dt * 26); if (Math.abs(d) < 0.01) S.pos = S.lane; if (!S.well.open) S.pos = mod(S.pos, S.well.lanes);
    if (i.isDown('a') && S.mode !== 'enter') fire(g, S);
    if (i.pressed('b')) zap(g, S);
    if (remix && S.mode === 'play') {
      if (S.jump > 0) { S.jump -= dt; if (S.jump <= 0) { S.jump = 0; S.land = 0.12; g.audio.play('land'); } } else if ((S.land = Math.max(0, S.land - dt)) <= 0 && (i.pressed('up') || i.pressed('down'))) { S.jump = 0.72; g.audio.play('leap', { x: center(S, S.lane, 1)[0] }); }
      if (S.power && (S.powerT -= dt) <= 0) { S.power = ''; g.audio.play('pause'); }
    }
    if (S.chain && (S.chainT -= dt) <= 0) S.chain = 0;
  }

  function updateBolts(g, S, dt) {
    for (const b of S.bolts) {
      b.was = b.t + 0.015; b.t -= 2.9 * dt;
      const got = (t) => t <= b.was && t >= b.t - 0.03;
      const s = S.shots.find((q) => q.lane === b.lane && got(q.t));
      if (s) { s.dead = true; b.gone = !b.hard; const p = center(S, s.lane, s.t); g.fx.burst(p[0], p[1], { color: WHITE, count: 5, speed: 90, life: 0.2 }); S.shots = S.shots.filter((q) => !q.dead); if (b.gone) continue; }
      let best = null;
      for (const e of S.foes) if (!e.dead && (laneOf(e) === b.lane || (e.kind === 'wall' && Math.abs(delta(S, e.lane, b.lane)) <= 1)) && got(e.t) && (!best || e.t > best.t)) best = e;
      if (best) {
        const p = center(S, b.lane, best.t);
        if (best.kind === 'mirror' && shiny(best) && !b.hard) { b.gone = true; S.shots.push({ lane: b.lane, t: best.t + 0.02, v: 0.6, age: 0, back: true }); g.audio.play('ping', { x: p[0] }); g.fx.burst(p[0], p[1], { color: WHITE, count: 4, speed: 120, life: 0.2 }); continue; }
        best.hp--; best.hot = 0.07;
        if (best.hp <= 0) kill(g, S, best); else { g.audio.play('hit', { x: p[0], rate: 1.3 }); g.fx.burst(p[0], p[1], { color: ORANGE, count: 4, speed: 100, life: 0.2 }); }
        if (!b.hard || best.kind === 'wall') { b.gone = true; continue; }
      }
      if (S.boss) { if (bossShot(g, S, b)) { b.gone = true; continue; } }
      if (S.spikes[b.lane] > 0 && b.t <= S.spikes[b.lane]) { // chip the spike down from the top
        const h = S.spikes[b.lane], p = center(S, b.lane, h);
        S.spikes[b.lane] = Math.max(0, h - (b.hard ? 0.16 : 0.07)); g.addScore(3); b.gone = true;
        if (S.spikes[b.lane] < 0.05) { S.spikes[b.lane] = 0; S.cut[b.lane] = true; }
        g.audio.play('chip', { x: p[0] }); g.fx.burst(p[0], p[1], { color: LIME, count: 3, speed: 70, life: 0.2, size: 2 });
        continue;
      }
      if (b.t <= 0) b.gone = true;
    }
    S.bolts = S.bolts.filter((b) => !b.gone); S.foes = S.foes.filter((e) => !e.dead);
    const can = S.mode === 'play' && S.jump <= 0 && S.safe <= 0;
    for (const s of S.shots) { s.age += dt; s.t += s.v * dt; if (s.t >= 1) { s.dead = true; if (can && s.lane === S.lane) { die(g, S, 'shot'); break; } } }
    S.shots = S.shots.filter((s) => !s.dead);
    for (const c of S.caps) {
      if (c.t < 1) c.t = Math.min(1, c.t + 0.36 * dt); else c.hold -= dt;
      if (c.t > 0.93 && c.lane === S.lane && S.mode === 'play') {
        const q = CAP[c.kind], p = center(S, S.lane, 1); c.hold = 0;
        if (c.kind === 'droid') S.droid = { lane: step(S, S.lane, 4), pos: S.lane, t: 24, gun: 0, rep: 0 }; else if (c.kind === 'zap') S.zaps = 2; else if (c.kind === 'shield') S.shield = true; else { S.power = c.kind; S.powerT = 14; }
        g.addScore(500); g.audio.play('powerup', { x: p[0] }); g.fx.ring(p[0], p[1], { color: q[1], r: 80 }); g.fx.text(p[0], p[1] - 34, q[2], { color: q[1], size: 11 });
      }
    }
    S.caps = S.caps.filter((c) => c.hold > 0);
  }
  const CAP = { laser: ['L', PINK, 'HARD LIGHT'], wide: ['W', ORANGE, 'THREE WIDE'], droid: ['D', LIME, 'DROID'], zap: ['Z', GOLD, 'ZAP REFILLED'], shield: ['O', CYAN, 'SHIELD'] };
  const shiny = (e) => mod(e.age, 2.6) < 1.5;

  /** The droid minds the far side: it walks to the highest climber you are not covering. */
  function updateDroid(g, S, dt) {
    const d = S.droid; if (!d) return;
    if ((d.t -= dt) <= 0) { S.droid = null; g.audio.play('pause'); return; }
    if (S.mode !== 'play') return;
    let to = null, top = -1;
    for (const e of S.foes) { const l = laneOf(e); if (l >= 0 && e.kind !== 'spike' && !(e.kind === 'mirror' && shiny(e)) && Math.abs(delta(S, S.lane, l)) > 1 && e.t > top) { top = e.t; to = l; } }
    if (S.boss && to === null) to = step(S, S.lane, 3);
    d.rep -= dt; d.gun -= dt;
    if (to !== null && d.rep <= 0 && to !== d.lane) { d.rep = 0.1; d.lane = step(S, d.lane, Math.sign(delta(S, d.lane, to))); }
    if (to === d.lane && d.gun <= 0) { d.gun = 0.26; S.bolts.push({ lane: d.lane, t: 1, was: 1.02, hard: false, pal: true }); }
    d.pos += delta(S, d.pos, d.lane) * Math.min(1, dt * 16); if (!S.well.open) d.pos = mod(d.pos, S.well.lanes);
  }

  // ---- what lives at the bottom ------------------------------------------------------------------------------
  const PLAN = [['arms', 'rest', 'wave', 'rest'], ['wave', 'arms', 'brood', 'rest'], ['beam', 'arms', 'wave', 'beam', 'brood']];
  function makeBoss(n) { const hp = 140 + 45 * n; return { n: n, hp: hp, max: hp, phase: 1, base: 0, open: 0, act: '', t: 1.6, k: 0, turn: 0, arms: [], waves: [], beam: null, hot: 0, clang: 0, look: 0, dying: 0, n2: 0 }; }
  function hurtBoss(g, S, n, sure) {
    const b = S.boss; if (!b || b.dying > 0) return;
    const p = [S.well.vx + S.leanX, S.well.vy + S.leanY];
    if (b.open < 0.5 && !sure) { if (b.clang <= 0) { b.clang = 0.12; g.audio.play('ping', { rate: 0.5 }); g.fx.burst(p[0], p[1], { color: WHITE, count: 3, speed: 80, life: 0.2 }); } return; }
    b.hp -= n; b.hot = 0.05; S.chainT = Math.max(S.chainT, 2); g.addScore(10); g.audio.play('hit', { rate: 0.8 + Math.random() * 0.3 });
    g.fx.burst(p[0] + (Math.random() - 0.5) * 30, p[1] + (Math.random() - 0.5) * 20, { color: [PINK, GOLD], count: 3, speed: 170, life: 0.3, streak: true });
    const ph = b.hp < b.max * 0.34 ? 3 : b.hp < b.max * 0.68 ? 2 : 1;
    if (ph > b.phase && b.hp > 0) { b.phase = ph; b.act = ''; b.t = 1.8; b.turn = 0; b.arms = []; b.waves = []; b.beam = null; g.audio.play('roar'); g.fx.shake(14, 0.9); g.fx.ring(p[0], p[1], { color: RED, r: 420, life: 0.9, width: 8 }); S.banner = { t: 1.6, a: ph === 2 ? 'IT NOTICED YOU' : 'IT IS CLIMBING', b: ph === 2 ? 'RED RING: STAND IN THE GAP, OR JUMP' : 'LIT LANES ARE ABOUT TO BURN' }; }
    if (b.hp <= 0) { b.dying = 2.6; b.arms = []; b.waves = []; b.beam = null; S.shots = []; S.foes.slice().forEach((e) => kill(g, S, e, 'zap')); S.foes = []; g.music.stop(); g.fx.hitstop(0.15); g.fx.flash('#ffffff', 0.3); g.audio.play('roar', { rate: 0.7 }); }
  }
  /** Tentacle tips take shots first; whatever gets past them goes down the hole. */
  function bossShot(g, S, b) {
    const m = S.boss; if (m.dying > 0) return false;
    for (const a of m.arms) if (a.lane === b.lane && b.t <= a.t && a.t > m.base) {
      const p = center(S, a.lane, a.t); a.hp -= b.hard ? 2 : 1; a.hot = 0.08; g.audio.play('hit', { x: p[0], rate: 1.4 }); g.fx.burst(p[0], p[1], { color: PINK, count: 4, speed: 110, life: 0.25 });
      if (a.hp <= 0) { a.dead = true; S.chain++; S.chainT = 2.6; g.addScore(300 * mult(S)); g.fx.explode(p[0], p[1], { color: PINK, scale: 0.5 + a.t }); g.fx.text(p[0], p[1] - 14, 300 * mult(S), { size: 9, color: CYAN }); g.audio.play('explode', { x: p[0] }); m.arms = m.arms.filter((q) => !q.dead); }
      return true;
    }
    if (b.t <= m.base + 0.03) { hurtBoss(g, S, b.hard ? 1.5 : 1); return true; }
    return false;
  }
  function updateBoss(g, S, dt) {
    const b = S.boss, r = g.rng('boss' + g.level), can = S.mode === 'play' && S.jump <= 0 && S.safe <= 0, lanes = S.well.lanes;
    b.hot = Math.max(0, b.hot - dt); b.clang = Math.max(0, b.clang - dt); b.look += delta(S, b.look, S.lane) * Math.min(1, dt * 5); b.look = mod(b.look, lanes);
    if (b.dying > 0) {
      const was = Math.floor(b.dying * 9); b.dying -= dt; b.base = Math.max(-0.3, b.base - dt * 0.14);
      if (Math.floor(b.dying * 9) !== was) { const a = Math.random() * TAU, d = Math.random() * 90; g.fx.explode(S.well.vx + Math.cos(a) * d, S.well.vy + Math.sin(a) * d, { color: pick([PINK, GOLD, VIOLET, WHITE], Math.random), scale: 1.3 }); g.audio.play('explode', { rate: 0.6 + Math.random() * 0.5 }); }
      if (b.dying <= 0) {
        g.fx.explode(S.well.vx, S.well.vy, { color: PINK, scale: 4 }); g.fx.ring(S.well.vx, S.well.vy, { color: WHITE, r: 520, life: 1, width: 9 }); g.fx.flash('#ffffff', 0.5); g.fx.shake(18, 1); g.audio.play('bigExplode', { rate: 0.6 });
        g.addScore(5000 * b.n); g.fx.text(400, 250, (5000 * b.n).toLocaleString('en-US'), { size: 20, life: 1.8 }); g.medal('boss'); S.boss = null;
      }
      return;
    }
    if (S.mode !== 'play') return;
    b.base += ([0.05, 0.34, 0.6][b.phase - 1] - b.base) * Math.min(1, dt * 0.8);
    const speed = 1 + (b.phase - 1) * 0.12 + (b.n - 1) * 0.1;
    b.open += ((b.act === 'rest' || b.act === 'arms' || b.act === 'brood' ? 1 : 0) - b.open) * Math.min(1, dt * 5);
    b.t -= dt * speed;
    if (!b.act) { if (b.t <= 0) { const p = PLAN[b.phase - 1]; b.act = p[b.turn++ % p.length]; b.k = 0; b.n2 = 0; b.t = { arms: 4.6, rest: 3, wave: 2.6, beam: 2.6, brood: 3.4 }[b.act]; if (b.act !== 'rest') g.audio.play('growl'); } } else {
      b.k += dt * speed;
      if (b.act === 'arms' && b.n2 < 2 + b.phase && b.k > b.n2 * 0.55) { b.n2++; const l = step(S, S.lane, Math.floor(r() * 9) - 4); if (!b.arms.some((a) => a.lane === l)) b.arms.push({ lane: l, t: b.base + 0.02, hp: 5, hot: 0, state: 'grow', k: 0, dir: 1, ph: r() * TAU, steps: 0 }); }
      if (b.act === 'wave' && b.k > 0.9 + b.n2 * 1.05 && b.n2 < (b.phase > 1 ? 2 : 1)) { b.n2++; b.waves.push({ t: b.base * 0.7 + 0.03, gap: step(S, S.lane, pick([-4, -3, -2, 2, 3, 4], r)) }); g.audio.play('ringUp'); }
      if (b.act === 'beam' && !b.beam && b.n2 < 2 && b.k > 0.2 + b.n2 * 1.25) { const odd = b.n2 ? 1 - b.odd : S.lane % 2; b.odd = odd; b.n2++; b.beam = { k: 0, on: new Array(lanes).fill(0).map((_, i) => i % 2 === odd) }; g.audio.play('alarm'); }
      if (b.act === 'brood' && b.k > 0.3 + b.n2 * 0.6 && b.n2 < 3 + b.phase && S.foes.length < 6) { b.n2++; const e = foe(S, r() < 0.7 ? 'flip' : 'tank', Math.floor(r() * lanes), 0.02); if (r() < 0.22) e.drop = pick(['laser', 'wide', 'zap', 'shield'], r); S.foes.push(e); }
      if (b.t <= 0) { b.act = ''; b.t = 0.35; }
    }
    for (const a of b.arms) { // climb, rear back and glow, then slap along the rim
      a.hot = Math.max(0, a.hot - dt); a.k += dt;
      if (a.state === 'grow') { a.t = Math.min(0.94, a.t + (0.26 + b.phase * 0.03) * dt); if (a.t >= 0.94) { a.state = 'aim'; a.k = 0; a.dir = Math.sign(delta(S, a.lane, S.lane)) || 1; g.audio.play('growl', { x: center(S, a.lane, 1)[0], rate: 1.6 }); } } else if (a.state === 'aim') { if (a.k > 0.55) { a.state = 'slap'; a.k = 0; a.steps = 0; a.t = 1; } } else if (a.state === 'slap') {
        if (can && a.lane === S.lane) { die(g, S, 'shock'); return; }
        if (a.k > 0.15) { a.k = 0; a.steps++; a.lane = step(S, a.lane, a.dir); if (a.steps > 3) a.state = 'back'; }
      } else { a.t -= 0.8 * dt; if (a.t <= b.base + 0.02) a.dead = true; }
    }
    b.arms = b.arms.filter((a) => !a.dead);
    for (const w of b.waves) { const was = w.t; w.t += 0.4 * speed * dt; if (was < 1 && w.t >= 1) { g.audio.play('slam'); g.fx.shake(4, 0.2); if (can && Math.abs(delta(S, w.gap, S.lane)) > 1) { die(g, S, 'shock'); return; } } }
    b.waves = b.waves.filter((w) => w.t < 1.06);
    if (b.beam) { const q = b.beam, was = q.k; q.k += dt; if (was < 0.95 && q.k >= 0.95) { g.audio.play('live'); g.fx.shake(5, 0.3); } if (q.k > 0.95 && q.k < 1.3 && can && q.on[S.lane]) { die(g, S, 'shock'); return; } if (q.k > 1.35) b.beam = null; }
  }

  // ---- autopilot -----------------------------------------------------------------------------------------------------
  function autopilot(g, out) {
    const S = g.state, remix = g.rules === 'remix';
    if (S.mode === 'enter' || S.mode === 'down') return;
    out.a = true;
    let best = S.lane, low = 1e9, here = 0;
    for (let l = 0; l < S.well.lanes; l++) {
      const d = delta(S, S.lane, l), n = Math.abs(d), reach = n * 0.065;
      let c = n * 0.22;
      if (S.mode === 'warp') { c += S.spikes[l] * 30 + (S.spikes[l] > 0 && n === 0 ? -1 : 0) + n * 0.4; } else {
        for (const s of S.shots) { const eta = (1 - s.t) / s.v; if (s.lane === l && eta < reach + 0.4 && eta > reach - 0.12) c += 12; }
        for (const e of S.foes) {
          const q = e.kind === 'fuse' ? Math.min(Math.abs(delta(S, e.lane, l)), Math.abs(delta(S, mod(e.lane - 1, N), l))) : Math.abs(delta(S, e.flip ? e.flip.to : e.lane, l));
          const rim = e.t > 0.9, between = d && Math.sign(delta(S, S.lane, e.lane)) === Math.sign(d) && Math.abs(delta(S, S.lane, e.lane)) <= n;
          if (e.kind === 'fuse') { if (e.t > 0.88 && q === 0) c -= 0.3; else if (e.t > 0.88 && between) c += 2; else if (q <= 1 && !rim) c -= 1; continue; }
          if (e.kind === 'wall') { if (q <= 1 && e.t > 0.8) c += 12; else if (q <= 1) c -= 2 + e.t * 3; continue; }
          if (e.kind === 'pulse' && q === 0 && e.beat > 1.35) { c += 14; continue; }
          if (e.kind === 'mirror' && shiny(e)) { if (q === 0 && !rim) c += 3; if (rim && q <= 1) c += 10; continue; }
          if (rim) { if (q === 0) c += 14; else if (q === 1) c += e.flip ? 3 : 1.2; if (between) c += 12; if (q === 2) c -= 2; } else if (q === 0) c -= 2.2 + e.t * 4 - (e.kind === 'spike' ? 2.5 : 0);
        }
        for (const p of S.caps) if (p.lane === l && p.t > 0.4) c -= 4;
        const b = S.boss;
        if (b) {
          for (const w of b.waves) if (w.t > 0.35 && w.t < 1.02 && Math.abs(delta(S, w.gap, l)) > 1) c += 10;
          if (b.beam && b.beam.on[l] && b.beam.k < 1.3) c += 14;
          for (const a of b.arms) { const q = delta(S, a.lane, l); if ((a.state === 'aim' || a.state === 'slap') && q * a.dir >= 0 && Math.abs(q) < 5) c += 9; else if (q === 0) c += a.t > 0.8 ? 3 : -2.5; }
        }
      }
      if (n === 0) here = c;
      if (c < low - 0.01) { low = c; best = l; }
    }
    const d = delta(S, S.lane, best);
    if (d) out[d > 0 ? 'right' : 'left'] = true;
    const press = S.foes.filter((e) => e.t > 0.9 && e.kind !== 'wall' && Math.abs(delta(S, e.lane, S.lane)) <= 2).length;
    if (S.mode === 'play' && S.safe <= 0 && blink(g.time * 5)) {
      if (S.zaps > 0 && (press >= 3 || (press >= 2 && here > 10) || (S.boss && S.boss.phase === 3 && S.zaps === 2))) out.b = true;
      const wave = S.boss && S.boss.waves.some((w) => w.t > 0.9 && w.t < 1), slam = S.foes.some((e) => e.kind === 'wall' && e.t > 0.94 && Math.abs(delta(S, e.lane, S.lane)) <= 1);
      const grab = S.foes.some((e) => e.t >= 1 && e.flip && e.flip.to === S.lane && e.flip.p > 0.5);
      if (remix && S.jump <= 0 && ((wave && here > 8) || slam || (grab && press > 1))) out.up = true;
    }
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------
  function beam(ctx, color, w, k) { // wide and faint, then a hot core: a vector tube in three strokes
    const a = ctx.globalAlpha; ctx.strokeStyle = color; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.globalAlpha = a * 0.14 * k; ctx.lineWidth = w * 5.5; ctx.stroke(); ctx.globalAlpha = a * 0.38 * k; ctx.lineWidth = w * 2.5; ctx.stroke(); ctx.globalAlpha = a; ctx.lineWidth = w; ctx.stroke();
  }
  /** Traces (u, v) points on the frame a-b: u runs along it, v sticks out of the well. */
  function trace(ctx, a, b, pts, sign, shut) {
    const x = b[0] - a[0], y = b[1] - a[1], s = sign || 1;
    ctx.beginPath();
    pts.forEach((p, i) => { const px = a[0] + x * p[0] - y * p[1] * s, py = a[1] + y * p[0] + x * p[1] * s; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    if (shut !== false) ctx.closePath();
  }
  const CLAW = [[0.13, -0.34], [-0.04, 0.14], [0.5, 0.56], [1.04, 0.14], [0.87, -0.34], [0.8, 0.12], [0.5, 0.27], [0.2, 0.12]];
  const BOW = [[0, -0.3], [0.5, -0.09], [1, -0.3], [0.8, 0], [1, 0.3], [0.5, 0.09], [0, 0.3], [0.2, 0]];

  function backdrop(g, ctx, S) {
    const c0 = S.well.color;
    ctx.drawImage(g.draw.layer('vx' + c0, 400, 300, (c) => {
      c.fillStyle = '#030309'; c.fillRect(0, 0, 400, 300); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, x = 200 + Math.cos(a) * 170, y = 150 + Math.sin(a) * 120, r = 70 + Math.random() * 110, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? c0 : '#1a1f5a'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.13; c.fillStyle = q; c.fillRect(0, 0, 400, 300); }
    }), 0, 0, W, H);
    // Stars come up out of the well, and turn to streaks on a dive.
    const vx = S.well.vx + S.leanX, vy = S.well.vy + S.leanY;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const s of S.stars) { const r = s.r / s.z, r2 = s.r / (s.z + 0.02 + S.rush * 0.16), ca = Math.cos(s.a), sa = Math.sin(s.a); if (r > 620) continue; ctx.globalAlpha = clamp((1.1 - s.z) * 0.75, 0, 1); ctx.strokeStyle = s.c; ctx.lineWidth = 0.8 + (1 - s.z) * 1.4; ctx.beginPath(); ctx.moveTo(vx + ca * r, vy + sa * r); ctx.lineTo(vx + ca * r2, vy + sa * r2); ctx.stroke(); }
    ctx.restore();
  }

  function drawWell(g, ctx, S) {
    const w = S.well, n = w.open ? N : w.lanes, col = w.color, glow = S.glow;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g.draw.halo(ctx, w.vx + S.leanX, w.vy + S.leanY, 130 + Math.sin(S.clock * 2) * 8, col, 0.55 + glow * 0.4);
    // lanes: three stretches, brighter toward you
    for (const q of [[0, 0.4, 0.34, 1], [0.4, 0.75, 0.55, 1.3], [0.75, 1, 0.85, 1.7]]) {
      ctx.beginPath(); for (let i = 0; i < n; i++) { const a = edge(S, i, q[0]), b = edge(S, i, q[1]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.globalAlpha = Math.min(1, q[2] + glow * 0.4); beam(ctx, glow > 0.1 && blink(S.clock * 30) ? WHITE : col, q[3], 0.7);
    }
    const loop = (t) => { ctx.beginPath(); for (let i = 0; i < N + (w.open ? 0 : 1); i++) { const a = edge(S, i, t); if (i) ctx.lineTo(a[0], a[1]); else ctx.moveTo(a[0], a[1]); } };
    for (let i = 0; i < 4; i++) { const t = mod(i / 4 + S.clock * 0.12, 1); loop(t); ctx.globalAlpha = 0.06 + t * 0.13; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke(); } // faint hoops drifting up
    loop(0); ctx.globalAlpha = 0.8; beam(ctx, col, 1.2, 1);
    loop(1); ctx.globalAlpha = 1; beam(ctx, col, 2.6, 1);
    // your lane, all the way down
    if (S.mode !== 'down') { const a = span(S, S.lane, 1), b = span(S, S.lane, 0); ctx.globalAlpha = 0.1; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); ctx.lineTo(a[1][0], a[1][1]); ctx.lineTo(b[1][0], b[1][1]); ctx.lineTo(b[0][0], b[0][1]); ctx.fill(); ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); ctx.lineTo(b[0][0], b[0][1]); ctx.moveTo(a[1][0], a[1][1]); ctx.lineTo(b[1][0], b[1][1]); beam(ctx, GOLD, 1.6, 0.7); }
    ctx.restore();
  }

  function lit(ctx, S, lane, color, alpha) { // fill one lane with light
    const a = span(S, lane, 1), b = span(S, lane, 0);
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); ctx.lineTo(a[1][0], a[1][1]); ctx.lineTo(b[1][0], b[1][1]); ctx.lineTo(b[0][0], b[0][1]); ctx.fill(); ctx.globalAlpha = 1;
  }

  /** The two ends of a foe, turned about the shared line while it flips. */
  function pose(S, e) {
    if (!e.flip) return span(S, e.lane, e.t);
    const f = e.flip, d = f.dir, hinge = edge(S, d > 0 ? e.lane + 1 : e.lane, e.t), a = edge(S, d > 0 ? e.lane : e.lane + 1, e.t), b = edge(S, d > 0 ? e.lane + 2 : e.lane - 1, e.t);
    const a0 = Math.atan2(a[1] - hinge[1], a[0] - hinge[0]), a1 = Math.atan2(b[1] - hinge[1], b[0] - hinge[0]), r0 = Math.hypot(a[0] - hinge[0], a[1] - hinge[1]), r1 = Math.hypot(b[0] - hinge[0], b[1] - hinge[1]);
    let turn = mod(a1 - a0, TAU); const k = f.p * f.p * (3 - 2 * f.p);
    if (Math.cos(a0 + turn / 2) * (S.well.vx - hinge[0]) + Math.sin(a0 + turn / 2) * (S.well.vy - hinge[1]) < 0) turn -= TAU; // over the inside, not the outside
    const q = a0 + turn * k, r = lerp(r0, r1, k), end = [hinge[0] + Math.cos(q) * r, hinge[1] + Math.sin(q) * r];
    return d > 0 ? [end, hinge] : [hinge, end];
  }

  function drawFoe(g, ctx, S, e) {
    const col = e.hot > 0 ? '#fff' : hue(g, e.kind), th = 0.8 + e.t * 1.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (e.drop) { const p = center(S, e.lane, e.t); g.draw.halo(ctx, p[0], p[1], 10 + e.t * 34, CAP[e.drop][1], 0.8); }
    if (e.kind === 'fuse') {
      let p = edge(S, e.lane, e.t);
      if (e.flip) { const q = edge(S, e.flip.to, e.t); p = [lerp(p[0], q[0], e.flip.p), lerp(p[1], q[1], e.flip.p)]; }
      const r = 3 + e.t * 17; g.draw.halo(ctx, p[0], p[1], r * 1.7, GOLD, 0.6);
      [RED, GOLD, LIME, CYAN, PINK].forEach((c, i) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); const a = i / 5 * TAU + e.age * 5; for (let j = 1; j <= 3; j++) { const q = a + Math.sin(e.age * 22 + i * 2 + j * 2) * 0.55; ctx.lineTo(p[0] + Math.cos(q) * r * j / 3, p[1] + Math.sin(q) * r * j / 3); } beam(ctx, c, th * 0.85, 0.8); });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 1 + e.t * 2.2, 0, TAU); ctx.fill();
    } else if (e.kind === 'wall') {
      const a = edge(S, e.lane - 1, e.t), pts = [a]; for (let i = 0; i < 3; i++) pts.push(edge(S, e.lane + i, e.t));
      if (S.well.open && e.lane === 0) pts.shift();
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); beam(ctx, col, 3 + e.t * 5, 1);
      ctx.beginPath(); pts.forEach((p, i) => { const q = edge(S, e.lane - 1 + i + (S.well.open && e.lane === 0 ? 1 : 0), Math.max(0, e.t - 0.07)); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }); beam(ctx, col, 1.5 + e.t, 0.8);
      if (e.t > 0.75) { for (let i = -1; i <= 1; i++) { const l = step(S, e.lane, i); if (blink(S.clock * 10)) lit(ctx, S, l, ORANGE, 0.12); } }
    } else {
      const q = pose(S, e), a = q[0], b = q[1], m = mid(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      g.draw.halo(ctx, m[0], m[1], 4 + len * 0.7, col, 0.35);
      if (e.kind === 'flip') { trace(ctx, a, b, BOW); beam(ctx, col, th, 1); } else if (e.kind === 'tank') {
        const s = Math.min(len, 60) * 0.42, spin = Math.sin(e.age * 3) * 0.15;
        for (const k of [1, 0.45]) { ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(m[0] + Math.cos(i * TAU / 4 + spin) * s * k, m[1] + Math.sin(i * TAU / 4 + spin) * s * k); ctx.closePath(); beam(ctx, k === 1 ? col : e.cargo === 'fuse' ? GOLD : e.cargo === 'pulse' ? CYAN : RED, th, 1); }
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = Math.cos(i * TAU / 4 + spin), y = Math.sin(i * TAU / 4 + spin); ctx.moveTo(m[0] + x * s, m[1] + y * s); ctx.lineTo(m[0] + x * s * 0.45, m[1] + y * s * 0.45); } beam(ctx, col, th * 0.8, 0.6);
      } else if (e.kind === 'spike') {
        const r = Math.min(len, 50) * 0.4 + 2; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26, an = k * TAU * 2.2 + e.age * 9; ctx.lineTo(m[0] + Math.cos(an) * r * k, m[1] + Math.sin(an) * r * k); } beam(ctx, col, th * 0.9, 1);
      } else if (e.kind === 'pulse') {
        const live = e.beat > 1.9, warn = e.beat > 1.4, z = warn ? 0.42 : 0.16, pts = [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((u, i) => [u, i === 0 || i === 6 ? 0 : i % 2 ? z : -z]);
        if (warn && !e.flip) lit(ctx, S, e.lane, CYAN, live ? 0.26 + Math.random() * 0.12 : 0.1); trace(ctx, a, b, pts, 1, false); beam(ctx, live ? '#c8fbff' : warn ? CYAN : '#4d9fff', th * (live ? 1.7 : 1.1), 1.2);
      } else { // mirror: silver and closed, or open and showing its works
        const sh = shiny(e), v = sh ? 0.12 : 0.36;
        trace(ctx, a, b, [[0.04, -v], [0.96, -v], [0.96, v], [0.04, v]]); if (sh) { ctx.globalAlpha = 0.55; ctx.fillStyle = '#cfe8ff'; ctx.fill(); ctx.globalAlpha = 1; } beam(ctx, sh ? '#fff' : '#ff6a8a', th * (sh ? 1.5 : 1), 1);
        if (!sh) { ctx.beginPath(); ctx.arc(m[0], m[1], len * 0.17, 0, TAU); beam(ctx, RED, th, 1); }
      }
    }
    ctx.restore();
  }

  function drawBoss(g, ctx, S) {
    const b = S.boss, vx = S.well.vx + S.leanX, vy = S.well.vy + S.leanY, d = Math.max(0.3, 1 + (1 - b.base - S.cam) * DEEP), R = 292 * 0.95 / d * (1 + 0.03 * Math.sin(S.clock * 3)), jit = b.dying > 0 ? (Math.random() - 0.5) * 12 : 0;
    ctx.save(); ctx.translate(vx + jit, vy + jit);
    g.draw.halo(ctx, 0, 0, R * 2.4, PINK, 0.6);
    // a ragged hide of teeth, an iris that follows you, a slit that opens to be shot at
    for (const ring of [[1.12, 22, 1, '#4a0a3a', PINK], [0.92, 17, -1.4, '#22041f', VIOLET]]) {
      ctx.beginPath(); for (let i = 0; i <= ring[1] * 2; i++) { const a = i / (ring[1] * 2) * TAU + S.clock * 0.25 * ring[2], r = R * (i % 2 ? ring[0] : ring[0] * 0.78) * (1 + 0.04 * Math.sin(a * 3 + S.clock * 5)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86); }
      ctx.closePath(); ctx.fillStyle = ring[3]; ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, ring[4], 1.6, 1); ctx.restore();
    }
    const at = center(S, b.look, 1), a = Math.atan2(at[1] - vy, at[0] - vx), lx = Math.cos(a) * R * 0.2, ly = Math.sin(a) * R * 0.14, o = b.dying > 0 ? 1 : b.open;
    ctx.fillStyle = b.hot > 0 ? '#fff' : '#ffeccf'; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.66, R * 0.56 * Math.max(0.06, o), 0, 0, TAU); ctx.fill();
    if (o > 0.25) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.66, R * 0.56 * o, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = b.phase === 3 ? RED : ORANGE; ctx.beginPath(); ctx.arc(lx, ly, R * 0.36, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a1030'; ctx.lineWidth = Math.max(1, R * 0.02); ctx.beginPath(); for (let i = 0; i < 18; i++) { const q = i / 18 * TAU; ctx.moveTo(lx + Math.cos(q) * R * 0.16, ly + Math.sin(q) * R * 0.16); ctx.lineTo(lx + Math.cos(q) * R * 0.35, ly + Math.sin(q) * R * 0.35); } ctx.stroke();
      ctx.fillStyle = '#12020c'; ctx.beginPath(); ctx.ellipse(lx, ly, R * 0.09, R * 0.27, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx - R * 0.14, ly - R * 0.16, R * 0.06, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const m of b.arms) {
      if (m.state === 'aim' && blink(S.clock * 14)) for (let i = 0; i < 5; i++) { const l = step(S, m.lane, m.dir * i); lit(ctx, S, l, RED, 0.16); }
      for (const pass of [[1, '#b0106e', 1], [0.4, '#ff8fd0', 0.9]]) for (let i = 0; i < 12; i++) { const t0 = lerp(b.base, m.t, i / 12), t1 = lerp(b.base, m.t, (i + 1) / 12), w = (t) => Math.sin(t * 14 - S.clock * 6 + m.ph) * 0.2 * (1 - t * 0.5), P = (t) => { const q = span(S, m.lane, t); return [lerp(q[0][0], q[1][0], 0.5 + w(t)), lerp(q[0][1], q[1][1], 0.5 + w(t)), Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1])]; }, p = P(t0), q = P(t1); ctx.globalAlpha = pass[2]; ctx.strokeStyle = m.hot > 0 ? '#fff' : pass[1]; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, q[2] * 0.42 * pass[0] * (1.15 - i / 16)); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      const p = center(S, m.lane, m.t); ctx.globalAlpha = 1; g.draw.halo(ctx, p[0], p[1], 12 + m.t * 30, PINK, 0.9);
    }
    for (const w of b.waves) {
      const t = Math.min(w.t, 1.05); ctx.globalAlpha = 1;
      ctx.beginPath(); for (let i = 0; i < S.well.lanes; i++) { if (Math.abs(delta(S, w.gap, i)) <= 1) continue; const q = span(S, i, t); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); } beam(ctx, RED, 2 + t * 4, 1.2);
      for (let i = -1; i <= 1; i++) lit(ctx, S, step(S, w.gap, i), LIME, 0.12 + 0.08 * Math.sin(S.clock * 9));
    }
    if (b.beam) for (let i = 0; i < S.well.lanes; i++) if (b.beam.on[i]) {
      const hot = b.beam.k >= 0.95; lit(ctx, S, i, hot ? PINK : RED, hot ? 0.34 : blink(b.beam.k * 8) ? 0.28 : 0.13);
      if (hot) { const p = center(S, i, b.base), q = center(S, i, 1); ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let j = 1; j < 6; j++) ctx.lineTo(lerp(p[0], q[0], j / 6) + (Math.random() - 0.5) * 4 * j, lerp(p[1], q[1], j / 6) + (Math.random() - 0.5) * 4 * j); ctx.lineTo(q[0], q[1]); beam(ctx, '#ffd0f0', 3, 1); }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(234,246,255,.15)'; ctx.fillRect(250, 580, 300, 7); ctx.fillStyle = [PINK, ORANGE, RED][b.phase - 1]; ctx.fillRect(250, 580, 300 * clamp(b.hp / b.max, 0, 1), 7);
    ctx.fillStyle = '#030309'; ctx.fillRect(250 + 300 * 0.34, 580, 2, 7); ctx.fillRect(250 + 300 * 0.68, 580, 2, 7);
  }

  function drawClaw(g, ctx, S) {
    let q, lift = 0;
    if (S.mode === 'down') { if (!S.grab) return; const t = clamp((S.t - 0.7) / 1.2, 0, 1); q = span(S, S.lane, Math.max(0.02, t * t)); } else {
      if (S.safe > 0 && blink(S.safe * 12)) return;
      const h = S.jump > 0 ? Math.sin((1 - S.jump / 0.72) * Math.PI) : 0; lift = h; q = span(S, S.pos, S.pt + h * 0.062);
    }
    const l = Math.round(S.pos) % S.well.lanes, sign = S.well.out[l] || 1, m = mid(q[0], q[1]), len = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    // Narrow lanes still get a claw you can see, and wide ones do not get a crane.
    let a = q[0], b = q[1]; const fit = clamp(len, 34, 72); if (fit !== len && S.mode !== 'down') { const k = fit / Math.max(1, len) / 2; a = [m[0] + (q[0][0] - m[0]) * 2 * k, m[1] + (q[0][1] - m[1]) * 2 * k]; b = [m[0] + (q[1][0] - m[0]) * 2 * k, m[1] + (q[1][1] - m[1]) * 2 * k]; }
    if (lift) { const s = center(S, S.pos, 1); g.draw.halo(ctx, s[0], s[1], 26, GOLD, 0.5); }
    g.draw.halo(ctx, m[0], m[1], 44, GOLD, 0.45);
    trace(ctx, a, b, CLAW, sign); ctx.fillStyle = '#1c1700'; ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, S.power ? CAP[S.power][1] : GOLD, 2.4, 1.2);
    if (S.shield) { ctx.beginPath(); ctx.arc(m[0], m[1], Math.max(24, len * 0.7), 0, TAU); ctx.globalAlpha = 0.6 + Math.sin(S.clock * 8) * 0.3; beam(ctx, CYAN, 1.4, 1); }
    ctx.restore();
  }

  // ---- boot ------------------------------------------------------------------------------------------------------------------
  GZ.boot({
    slug: 'vortex',
    hud: ['lives', 'level'],
    controlsHelp: [[['left', 'right'], 'Along the rim'], ['a', 'Fire'], ['b', 'Superzapper'], [['up', 'down'], 'Jump', 'remix']],
    sounds: {
      zipp: [['square', 1700, 420, 0, 0.09, 0.055], ['triangle', 1150, 300, 0, 0.09, 0.08]],
      beam: [['sawtooth', 2400, 900, 0, 0.09, 0.05], ['sine', 1200, 500, 0, 0.1, 0.08]],
      tick: [['triangle', 210, 160, 0, 0.025, 0.1]],
      rim: [['sawtooth', 330, 495, 0, 0.12, 0.07], ['sawtooth', 495, 330, 0.12, 0.12, 0.07]],
      spit: [['triangle', 700, 260, 0, 0.12, 0.08]],
      pop: [['noise', 2000, 'lowpass', 0, 0.16, 0.24], ['square', 420, 90, 0, 0.14, 0.09]],
      chip: [['square', 1500, 1200, 0, 0.03, 0.05]],
      ping: [['triangle', 2400, 2300, 0, 0.18, 0.12], ['sine', 3600, 3500, 0, 0.12, 0.05]],
      live: [['sawtooth', 110, 116, 0, 0.45, 0.13], ['noise', 5200, 'highpass', 0, 0.42, 0.1]],
      slam: [['sine', 130, 34, 0, 0.35, 0.35], ['noise', 700, 'lowpass', 0, 0.25, 0.25]],
      dragged: [['sawtooth', 700, 60, 0, 1.5, 0.18], ['square', 350, 34, 0, 1.6, 0.1]],
      superzap: [['sawtooth', 90, 2400, 0, 0.35, 0.18], ['noise', 4200, 'lowpass', 0.05, 0.9, 0.34], ['square', 2400, 80, 0.3, 0.5, 0.08]],
      dive: [['sine', 90, 1500, 0, 1.6, 0.2], ['sawtooth', 45, 760, 0, 1.6, 0.08], ['noise', 900, 'bandpass', 0, 1.6, 0.12]],
      leap: [['sine', 260, 880, 0, 0.26, 0.2]],
      land: [['triangle', 190, 90, 0, 0.09, 0.2]],
      ringUp: [['sine', 70, 420, 0, 1.4, 0.24], ['sawtooth', 72, 424, 0, 1.4, 0.06]],
      growl: [['sawtooth', 58, 82, 0, 0.7, 0.16], ['noise', 240, 'lowpass', 0, 0.7, 0.2]],
      roar: [['sawtooth', 170, 34, 0, 1.3, 0.26], ['sawtooth', 113, 27, 0, 1.4, 0.22], ['noise', 620, 'lowpass', 0, 1.2, 0.28]]
    },
    music: {
      deep: { bpm: 112, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'Bb1 . . Bb1 . . Bb1 . Bb1 . . Bb1 . . Db2 . Gb1 . . Gb1 . . Gb1 . Ab1 . . Ab1 . . F1 .' },
        { drums: 'k.......k.......', vol: 0.6 },
        { wave: 'sine', vol: 0.05, echo: true, notes: 'F5 - - . . . . . Db5 - - . . . . . Bb4 - - - - - . . . . C5 - Db5 - . . Eb5 - - . . . . . Bb4 - - . . . . . A4 - - - - - . . . . . . . . . .' },
        { wave: 'pulse', vol: 0.018, min: 0.3, notes: 'Bb4 F4 Db4 F4 Bb4 F4 Db4 F4 Bb4 Gb4 Db4 Gb4 Ab4 F4 C4 F4' },
        { drums: '..h.s.h...h.s.hh', vol: 0.6, min: 0.45 }] },
      stage: { bpm: 136, layers: [
        { wave: 'sawtooth', vol: 0.06, notes: 'Bb1 . Bb2 Bb1 . Bb2 Bb1 . Bb1 . Bb2 Bb1 . Bb2 Ab2 . Gb1 . Gb2 Gb1 . Gb2 Gb1 . Ab1 . Ab2 Ab1 . Ab2 F2 .' },
        { drums: 'k...k...k...k...', vol: 0.9 },
        { drums: '..h.s.h...h.s.h.', vol: 0.7 },
        { wave: 'pulse', vol: 0.03, echo: true, notes: 'Bb4 . . Db5 . . F5 . Eb5 . . Db5 . . C5 . Bb4 . . Db5 . . Gb5 . F5 . Eb5 . Db5 . C5 .' },
        { wave: 'triangle', vol: 0.055, echo: true, notes: 'F4 - - - - - - - Db4 - - - - - - - Gb4 - - - - - - - Ab4 - - - A4 - - - Bb4 - - - - - - - F4 - - - - - - - Eb4 - - - - - - - F4 - - - - - - -' },
        { wave: 'pulse', vol: 0.02, min: 0.4, notes: 'Bb5 F5 Db5 Bb4 Db5 F5 Bb5 F5 Bb5 Gb5 Db5 Bb4 C5 Eb5 Ab5 F5' }] },
      boss: { bpm: 166, layers: [
        { wave: 'sawtooth', vol: 0.075, notes: 'D2 D2 Eb2 D2 . D2 Ab2 G2 D2 D2 Eb2 D2 . C2 Db2 . D2 D2 Eb2 D2 . D2 A2 Ab2 Bb2 . A2 . Ab2 . F2 .' },
        { drums: 'k.h.s.k.k.h.s.kk', vol: 0.95 },
        { wave: 'pulse', vol: 0.036, echo: true, notes: 'D5 - - . Ab4 - - . A4 - - - . . . . D5 - - . Eb5 - - . C#5 - - - . . . .' },
        { wave: 'sine', vol: 0.08, notes: 'D3 - - - - - - - Eb3 - - - - - - - F3 - - - - - - - E3 - - - Eb3 - - -' },
        { wave: 'pulse', vol: 0.022, min: 0.5, notes: 'D6 A5 Ab5 A5 D6 A5 Eb6 D6 D6 A5 Ab5 A5 F6 Eb6 D6 C6' }] }
    },

    init(g) {
      Object.assign(g.state, {
        clock: 0, cam: 0, leanX: 0, leanY: 0, rush: 0, glow: 0, lane: 0, pos: 0, pt: 1, held: 0, rep: 0, runs: 0, gun: 0, jump: 0, land: 0, safe: 0, zaps: 2, power: '', powerT: 0, shield: false, droid: null,
        chain: 0, chainT: 0, arcs: [], arcT: 0, grab: null, spiked: false, leaving: false, done: {}, lost: false, nextLife: g.rules === 'classic' ? 20000 : 50000, banner: { t: 0, a: '', b: '' },
        stars: new Array(110).fill(0).map(() => ({ a: Math.random() * TAU, r: 30 + Math.random() * 260, z: 0.1 + Math.random(), c: pick([WHITE, '#9fd8ff', '#d9b0ff', '#ffd9a0'], Math.random) }))
      });
      g.setLives(3); g.setLevel(1); startLevel(g);
    },

    update(g, dt) {
      const S = g.state, remix = g.rules === 'remix', busy = S.mode === 'play';
      S.clock += dt; S.banner.t = Math.max(0, S.banner.t - dt); S.glow = Math.max(0, S.glow - dt * 1.8); S.arcT = Math.max(0, S.arcT - dt);
      S.rush += ((S.mode === 'warp' ? 1 : S.mode === 'enter' ? 0.7 : 0) - S.rush) * Math.min(1, dt * 4);
      for (const s of S.stars) { s.z -= (0.03 + S.rush * 0.95) * dt; if (s.z < 0.06) { s.z = 1.1; s.a = Math.random() * TAU; } }
      const p = center(S, S.pos, 1), k = Math.min(1, dt * 3.2); // lean away from the claw, so you look into its lane
      S.leanX += ((400 - clamp(p[0], 0, W)) * 0.11 - S.leanX) * k; S.leanY += ((300 - clamp(p[1], 0, H)) * 0.08 - S.leanY) * k;

      if (S.mode === 'down') { S.t -= dt; if (S.t <= 0) revive(g, S); } else {
        updateClaw(g, S, dt);
        if (S.mode === 'enter') { S.t += dt; const q = clamp(S.t / 1.15, 0, 1); S.cam = -4 * Math.pow(1 - q, 3); if (q >= 1) { S.mode = 'play'; S.cam = 0; S.leaving = false; } }
      }
      if (busy && S.queue.length && (S.spawn -= dt) <= 0) {
        const out = S.foes.filter((e) => e.kind !== 'spike').length;
        if (out < Math.min(11, 4 + Math.floor(g.level / 2))) { const q = S.queue.shift(), e = foe(S, q.kind, q.lane, 0.01); e.cargo = q.cargo; e.drop = q.drop; S.foes.push(e); S.spawn = Math.max(0.34, 1.35 - g.level * 0.055); }
      }
      if (S.mode === 'play') { updateFoes(g, S, dt); if (S.boss) updateBoss(g, S, dt); }
      updateBolts(g, S, dt); updateDroid(g, S, dt);

      if (S.mode === 'warp') {
        S.t += dt; S.pt = 1 - Math.pow(Math.min(1, S.t / 1.75), 2.1); S.cam = Math.max(0, 1 - S.pt - 0.03);
        if (S.spikes[S.lane] > 0 && S.pt <= S.spikes[S.lane] + 0.01) die(g, S, 'spike');
        else if (S.t >= 1.75) {
          S.done[S.well.id] = 1; if (Object.keys(S.done).length >= N) g.medal('lap');
          if (S.cut[S.lane]) g.medal('spikes');
          g.fx.flash(S.well.color, 0.3); g.audio.play('levelup'); g.setLevel(g.level + 1); startLevel(g);
        }
      } else if (S.mode === 'play' && !S.queue.length && !S.boss && !S.foes.some((e) => e.kind !== 'spike') && S.jump <= 0) {
        const tall = S.spikes.some((h) => h > 0.05);
        S.foes = []; S.shots = []; S.caps = []; S.mode = 'warp'; S.leaving = true; S.t = 0; S.safe = 0;
        if (remix) { const n = (S.lost ? 250 : 500) * g.level; g.addScore(n); S.banner = { t: 1.3, a: S.lost ? 'WELL CLEAR' : 'NO SCRATCHES', b: '+' + n.toLocaleString('en-US') }; } else S.banner = { t: 1.3, a: tall ? 'MIND THE SPIKES' : 'GOING DOWN', b: '' };
        g.audio.play('dive');
      }

      if (g.score >= S.nextLife) { S.nextLife += remix ? 60000 : 20000; g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(400, 180, 'EXTRA CLAW', { color: LIME, size: 13, life: 1.6 }); }
      const rim = S.foes.filter((e) => e.t > 0.85).length;
      g.music.danger(S.foes.length * 0.045 + rim * 0.14 + S.shots.length * 0.03 + (S.boss ? S.boss.phase * 0.18 : 0) + (g.lives <= 1 ? 0.12 : 0));
    },

    render(g, ctx) {
      const S = g.state, remix = g.rules === 'remix';
      backdrop(g, ctx, S);
      drawWell(g, ctx, S);
      if (S.boss) drawBoss(g, ctx, S);

      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      S.queue.slice(0, 26).forEach((q, i) => { // the ones still waiting, swarming under the floor
        const a = center(S, mod(q.lane + Math.sin(S.clock * 0.7 + q.spin) * 1.5, S.well.lanes - 1), -0.12 - (i % 5) * 0.09), c = hue(g, q.kind); ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(a[0] - 1.3, a[1] - 1.3, 2.6, 2.6);
      });
      ctx.globalAlpha = 1;
      S.spikes.forEach((h, i) => {
        if (h <= 0) return;
        const a = center(S, i, 0), b = center(S, i, h), warn = S.mode === 'warp' && i === S.lane;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); beam(ctx, warn ? RED : LIME, 1 + h * 1.4, 1);
        const q = span(S, i, h), r = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) * 0.14; ctx.beginPath(); for (let j = 0; j < 4; j++) { const n = j * TAU / 8 + S.clock; ctx.moveTo(b[0] - Math.cos(n) * r, b[1] - Math.sin(n) * r); ctx.lineTo(b[0] + Math.cos(n) * r, b[1] + Math.sin(n) * r); } beam(ctx, WHITE, 0.9 + h * 0.6, 0.8);
      });
      ctx.restore();

      S.foes.slice().sort((a, b) => a.t - b.t).forEach((e) => { if (!(S.grab === e)) drawFoe(g, ctx, S, e); });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const c of S.caps) {
        const p = center(S, c.lane, c.t), q = CAP[c.kind], r = 4 + c.t * 13;
        if (c.t >= 1 && blink(S.clock * 9)) continue;
        g.draw.halo(ctx, p[0], p[1], r * 2.4, q[1], 0.7); ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(p[0] + Math.cos(i * TAU / 6 + S.clock * 2) * r, p[1] + Math.sin(i * TAU / 6 + S.clock * 2) * r); ctx.closePath(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#0a0a14'; ctx.fill(); ctx.globalCompositeOperation = 'lighter'; beam(ctx, q[1], 1.6, 1);
        if (c.t > 0.3) g.draw.text(ctx, q[0], p[0] + 1, p[1] + r * 0.4, { size: Math.round(r * 0.85), color: q[1], align: 'center' });
      }
      for (const b of S.bolts) {
        const p = center(S, b.lane, b.t), q = center(S, b.lane, Math.min(1, b.t + (b.hard ? 0.12 : 0.045))), r = 1.6 + b.t * 3.4, c = b.pal ? LIME : b.hard ? PINK : S.power === 'wide' ? ORANGE : GOLD;
        g.draw.halo(ctx, p[0], p[1], r * 3.6, c, 0.85); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); beam(ctx, c, r * 0.6, 0.8); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.62, 0, TAU); ctx.fill();
      }
      for (const s of S.shots) {
        const p = center(S, s.lane, s.t), r = 2.5 + s.t * 7; g.draw.halo(ctx, p[0], p[1], r * 2.6, s.back ? CYAN : RED, 0.9);
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + s.age * 9; ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); } beam(ctx, '#fff', 0.8 + s.t * 1.4, 1);
      }
      if (S.arcT > 0) for (const a of S.arcs) { ctx.globalAlpha = S.arcT / 0.35; ctx.beginPath(); ctx.moveTo(a.a[0], a.a[1]); for (let i = 1; i < 7; i++) ctx.lineTo(lerp(a.a[0], a.b[0], i / 7) + (Math.random() - 0.5) * 26, lerp(a.a[1], a.b[1], i / 7) + (Math.random() - 0.5) * 26); ctx.lineTo(a.b[0], a.b[1]); beam(ctx, pick([WHITE, CYAN, GOLD], Math.random), 2, 1.2); }
      ctx.globalAlpha = 1;
      if (S.droid && S.mode !== 'down') { const q = span(S, S.droid.pos, Math.min(1.02, S.pt + 0.02)), m = mid(q[0], q[1]); if (S.droid.t > 3 || blink(S.droid.t * 8)) { g.draw.halo(ctx, m[0], m[1], 26, LIME, 0.5); ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(m[0] + Math.cos(i * TAU / 4 + S.clock * 4) * 11, m[1] + Math.sin(i * TAU / 4 + S.clock * 4) * 11); ctx.closePath(); beam(ctx, LIME, 1.8, 1); ctx.beginPath(); ctx.arc(m[0], m[1], 4, 0, TAU); beam(ctx, WHITE, 1.4, 1); } }
      ctx.restore();
      drawClaw(g, ctx, S);
      if (S.grab && S.mode === 'down') { const e = S.grab; e.t = Math.max(0.02, Math.pow(clamp((S.t - 0.7) / 1.2, 0, 1), 2)); e.lane = S.lane; e.flip = null; drawFoe(g, ctx, S, e); }

      for (let i = 0; i < Math.min(6, g.lives - 1); i++) { trace(ctx, [18 + i * 27, 26], [38 + i * 27, 26], CLAW, 1); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke(); }
      g.draw.text(ctx, S.zaps === 2 ? 'ZAP' : S.zaps === 1 ? 'zap' : '', 20, 588, { size: 10, color: S.zaps === 2 && blink(S.clock * 2) ? '#fff' : GOLD });
      for (let i = 0; i < 2; i++) { ctx.fillStyle = i < S.zaps ? GOLD : 'rgba(255,230,0,.16)'; ctx.fillRect(58 + i * 20, 579, 16, 8); }
      if (remix) {
        if (S.power) g.draw.text(ctx, CAP[S.power][2] + ' ' + Math.ceil(S.powerT), 780, 588, { size: 8, color: CAP[S.power][1], align: 'right' });
        if (mult(S) > 1) { g.draw.text(ctx, 'x' + mult(S), 780, 34, { size: 20, color: CYAN, align: 'right', glow: true }); ctx.fillStyle = CYAN; ctx.fillRect(780 - 50 * clamp(S.chainT / 2.6, 0, 1), 42, 50 * clamp(S.chainT / 2.6, 0, 1), 3); }
      }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3); const y = S.well.open ? 118 : 262;
        g.draw.text(ctx, S.banner.a, 400, y, { size: 20, color: S.boss ? RED : WHITE, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, y + 28, { size: 9, color: GOLD, align: 'center' }); ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();

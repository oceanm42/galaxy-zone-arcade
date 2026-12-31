/*!
 * games/neon-cycles/game.js
 * Neon Cycles, Location No. 4. After the light cycles in Tron (1982).
 *
 * Everything happens on a grid of 78 x 54 cells. A rider claims the next cell
 * before moving into it, so what you see is exactly what you can hit.
 * Classic: one bare arena, one rider, then two, three, four, and faster.
 * Remix: eight arenas with gates, jump pads and pulse lines, grinding along
 * walls for speed and a multiplier, tools, a scrubber drone, a rider whose wall
 * fades, and every fifth round a rider made of nothing but wall.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const COLS = 78, ROWS = 54, N = COLS * ROWS, C = 10, OX = 10, OY = 32;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], NAMES = ['up', 'right', 'down', 'left'];
  const CYAN = '#00f0ff', WHITE = '#eaf6ff', PINK = '#ff2ec4', GOLD = '#ffe600', RED = '#ff3355', LIME = '#39ff6a', VIOLET = '#a94dff', ORANGE = '#ff8a00';
  // Grid values. 1 to 5 are riders' walls.
  const SOLID = 20, PAD = 21, HULK = 22, CORE = 23, PULSE = 24;
  const JUMP = 8;           // cells flown from a pad
  const GRACE = 0.085;      // seconds a blocked player may still turn
  const BLOCK = 3, BC = COLS / BLOCK, BR = ROWS / BLOCK; // the last rider moves in 3x3 blocks
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const cx = (i) => OX + (i % COLS) * C + C / 2, cy = (i) => OY + Math.floor(i / COLS) * C + C / 2;
  const at = (x, y) => y * COLS + x;

  // ---- art ------------------------------------------------------------------------
  const BIKE = [
    ['..cc', '.ckk', '.cwk', '.ckk', '..cc', '..cC', '.ccC', '.cWW', 'ccWW', '.ccC', '.ccc', '.ckk', '.cwk', '.ckk', '..cc'],
    ['..cc', '.ckk', '.ckw', '.ckk', '..cc', '..cC', '.ccC', '.cWW', 'ccWW', '.ccC', '.ccc', '.ckk', '.ckw', '.ckk', '..cc']];
  const DRONE = [
    ['...yyyy', '..ykkkk', '.ykggkk', 'ykgwwgk', 'ykgwwgk', '.ykggkk', '..ykkkk', '...yyyy', '.s.s.s.', 's.s.s.s'],
    ['...yyyy', '..ykkkk', '.ykkggk', 'ykkgwwk', 'ykkgwwk', '.ykkggk', '..ykkkk', '...yyyy', 's.s.s.s', '.s.s.s.']];

  // ---- riders ------------------------------------------------------------------------
  const KIND = {
    player: { color: CYAN, light: '#c8fbff' },
    chaser: { color: ORANGE, light: '#ffd9a0', name: 'CHASER', chase: 1 },     // wants the cell in front of you
    miser: { color: LIME, light: '#cfffd8', name: 'MISER', chase: 0 },         // wants the most floor
    joker: { color: PINK, light: '#ffc4ef', name: 'JOKER', chase: 0.3, whim: 0.05 }, // turns when it feels like it
    squire: { color: GOLD, light: '#fffbc0', name: 'TAILOR', chase: 0.55, hug: 1 },  // hems you in along the walls
    ghost: { color: VIOLET, light: '#e3ccff', name: 'GHOST', chase: 0.8, tail: 46, fast: 1.14 } // quick, and its wall fades
  };

  // ---- arenas: rectangles in cells, mirrored where noted -----------------------------------
  const quad = (x, y, w, h) => [[x, y, w, h], [COLS - x - w, y, w, h], [x, ROWS - y - h, w, h], [COLS - x - w, ROWS - y - h, w, h]];
  const ARENAS = [
    { name: 'THE LOT', hue: ['#06384a', '#2a0f52'], tint: CYAN, solid: [], pads: quad(18, 12, 2, 2) },
    { name: 'PARKING GARAGE', hue: ['#4a2206', '#12264e'], tint: ORANGE, solid: quad(16, 9, 4, 4).concat(quad(28, 18, 4, 4), quad(14, 36 - 18, 2, 4)), pads: [[38, 26, 2, 2]] },
    { name: 'SIDE STREETS', hue: ['#0a4026', '#0c2350'], tint: LIME, solid: [[34, 23, 10, 8]].concat(quad(12, 10, 10, 2)), pads: [], gates: { x: [20, 33], y: [30, 47] } },
    { name: 'LIVE WIRES', hue: ['#4a0b38', '#0e2a4c'], tint: PINK, solid: [[25, 11, 2, 2], [25, 41, 2, 2], [51, 11, 2, 2], [51, 41, 2, 2]], pads: quad(12, 12, 2, 2), beams: [[25, 13, 2, 28], [51, 13, 2, 28]] },
    { name: 'FOUR ROOMS', hue: ['#3c3506', '#33104a'], tint: GOLD, solid: [[38, 11, 2, 11], [38, 32, 2, 11], [14, 26, 17, 2], [47, 26, 17, 2]], pads: quad(27, 15, 2, 2) },
    { name: 'CUL DE SAC', hue: ['#0d1c58', '#4a1230'], tint: '#5a8cff', solid: [[20, 12, 16, 2], [20, 12, 2, 12], [42, 40, 16, 2], [56, 30, 2, 12], [42, 12, 16, 2], [56, 12, 2, 12], [20, 40, 16, 2], [20, 30, 2, 12]], pads: [[38, 20, 2, 2], [38, 32, 2, 2]], gates: { x: [2, 9], y: [] } },
    { name: 'THE DIAMOND', hue: ['#064444', '#3e0f3e'], tint: '#3ff0c0', solid: quad(30, 14, 4, 3).concat(quad(26, 17, 4, 3), quad(22, 20, 4, 3)), pads: [[38, 26, 2, 2]], gates: { x: [], y: [6, 15] } },
    { name: 'RUSH HOUR', hue: ['#4e1410', '#1a1650'], tint: RED, solid: [[13, 14, 14, 2], [51, 14, 14, 2], [13, 38, 14, 2], [51, 38, 14, 2]], pads: quad(32, 20, 2, 2), beams: [[27, 14, 24, 2], [27, 38, 24, 2]] }
  ];
  const BARE = { name: '', hue: ['#06304a', '#1b0f4a'], tint: CYAN, solid: [], pads: [] };
  const CLASSIC_HUES = [['#06304a', '#1b0f4a'], ['#3a0f44', '#0b2a4c'], ['#0a3a2c', '#241050'], ['#432206', '#101f4c'], ['#470e22', '#0c2c48']];
  const PIT = { name: 'THE LAST RIDER', hue: ['#560c1c', '#241050'], tint: RED, solid: [], pads: [] };

  // The four neighbours of every cell, gates already folded in. -1 is the wall.
  const nb = new Int16Array(N * 4);
  function wireArena(A) {
    const gate = (list, v) => list && list.length && ((v >= list[0] && v <= list[1]) || (v >= (list === A.gates.x ? ROWS : COLS) - 1 - list[1] && v <= (list === A.gates.x ? ROWS : COLS) - 1 - list[0]));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) for (let d = 0; d < 4; d++) {
      let nx = x + DX[d], ny = y + DY[d], ok = nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS;
      if (!ok && A.gates && (DX[d] ? gate(A.gates.x, y) : gate(A.gates.y, x))) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; ok = true; }
      nb[at(x, y) * 4 + d] = ok ? at(nx, ny) : -1;
    }
  }

  // ---- reading the floor (flood fills) ---------------------------------------------------------
  const seen = new Int32Array(N), claim = new Uint8Array(N), queue = new Int16Array(N * 2);
  let stamp = 0;
  const open = (v) => v === 0; // riders treat a pad as something to go around
  /** Cells that `me` would reach first if everybody spread out at once. */
  const land = { mine: 0, theirs: 0 };
  function territory(S, start, me) {
    let head = 0, tail = 0;
    stamp++; land.mine = land.theirs = 0;
    for (const r of S.riders) if (r.alive && r !== me) { queue[tail++] = r.to; seen[r.to] = stamp; claim[r.to] = r.id; }
    queue[tail++] = start; seen[start] = stamp; claim[start] = me.id;
    while (head < tail) {
      const i = queue[head++], who = claim[i];
      if (who === me.id) land.mine++; else if (who === 1) land.theirs++;
      for (let d = 0; d < 4; d++) { const n = nb[i * 4 + d]; if (n >= 0 && seen[n] !== stamp && open(S.grid[n])) { seen[n] = stamp; claim[n] = who; queue[tail++] = n; } }
    }
  }
  /** Room left from here, counted no further than cap; notes whether the player's wall is part of the fence. */
  const room = { n: 0, fence: false };
  function measure(S, start, cap) {
    let head = 0, tail = 0;
    stamp++; room.fence = false; queue[tail++] = start; seen[start] = stamp;
    while (head < tail && head < cap) {
      const i = queue[head++];
      for (let d = 0; d < 4; d++) { const n = nb[i * 4 + d]; if (n < 0 || seen[n] === stamp) continue; const v = S.grid[n]; if (v === 1) room.fence = true; if (open(v)) { seen[n] = stamp; queue[tail++] = n; } }
    }
    room.n = tail;
  }

  // ---- walls: a persistent layer, drawn once per cell -----------------------------------------------
  let ink = null; // that layer's own context
  const wallLayer = (g) => g.draw.layer('cycle-walls', W, H, (c) => { ink = c; });
  function half(c, x, y, d, col, core) { // centre of the cell to its edge, as a low standing ribbon
    const L = C / 2;
    if (d === 1 || d === 3) {
      const l = d === 1 ? x : x - L;
      c.globalAlpha = 0.13; c.fillStyle = col; c.fillRect(l, y - 11, L, 18); c.globalAlpha = 0.5; c.fillRect(l, y - 6, L, 8);
      c.globalAlpha = 1; c.fillRect(l, y - 7, L, 3); c.fillStyle = core; c.fillRect(l, y - 6.5, L, 1.4);
    } else {
      const t = (d === 2 ? y : y - L) - 6;
      c.globalAlpha = 0.13; c.fillStyle = col; c.fillRect(x - 7, t, 14, L); c.globalAlpha = 0.5; c.fillRect(x - 2.5, t + 2, 5, L + 6);
      c.globalAlpha = 1; c.fillRect(x - 2, t, 4, L); c.fillStyle = core; c.fillRect(x - 0.7, t, 1.4, L);
    }
    c.globalAlpha = 1;
  }
  function inkCell(S, i) {
    const v = S.grid[i], m = S.link[i];
    if (!ink || v < 1 || v > 6 || !m) return;
    const k = KIND[S.owner[v]];
    if (k) for (let d = 0; d < 4; d++) if (m & (1 << d)) half(ink, cx(i), cy(i), d, k.color, k.light);
  }
  function redraw(S) { if (!ink) return; ink.clearRect(0, 0, W, H); for (let i = 0; i < N; i++) if (S.link[i]) inkCell(S, i); S.dirty = false; }
  function wipeCell(S, i) { if (S.grid[i] >= 1 && S.grid[i] <= 6) { S.grid[i] = 0; S.link[i] = 0; S.dirty = true; return true; } return false; }

  // ---- riders ---------------------------------------------------------------------------------------------
  function rider(S, kind, id, x, y, dir, speed) {
    const i = at(x, y), r = { kind: kind, id: id, i: i, to: i, dir: dir, p: 0, q: [], speed: speed * (KIND[kind].fast || 1), alive: true, air: 0, land: -1, stuck: 0, cells: [i], tail: KIND[kind].tail || 0, think: 0, boxed: false, tag: 2.4, brain: 1 };
    S.owner[id] = kind; S.grid[i] = id;
    leave(S, r);
    return r;
  }
  const mayEnter = (S, r, n) => n >= 0 && (r.air > 1 || S.grid[n] === 0 || S.grid[n] === PAD || (r.id === 1 && S.grid[n] === CORE));
  /** Claim the next cell and set off for it. */
  function leave(S, r) {
    const n = nb[r.i * 4 + r.dir];
    if (!mayEnter(S, r, n)) return false;
    r.to = n;
    if (r.air <= 1) { if (S.grid[n] === 0) S.grid[n] = r.id; if (S.grid[r.i] === r.id) S.link[r.i] |= 1 << r.dir; }
    return true;
  }
  function steer(r, d) { if (d !== r.dir && d !== (r.dir + 2) % 4) r.dir = d; }

  function arrive(g, S, r) {
    const from = r.i;
    r.i = r.to;
    const back = (r.dir + 2) % 4, K = KIND[r.kind]; // ink only the new halves: the ribbon is translucent
    if (ink && S.grid[from] === r.id) half(ink, cx(from), cy(from), r.dir, K.color, K.light);
    if (S.grid[r.i] === r.id) { S.link[r.i] |= 1 << back; if (ink) half(ink, cx(r.i), cy(r.i), back, K.color, K.light); r.cells.push(r.i); }
    const cap = r.tail;
    if (cap) while (r.cells.length > cap) { const c = r.cells.shift(); if (S.grid[c] === r.id) wipeCell(S, c); }
    if (r.air > 0) {
      r.air--;
      if (r.air === 0) { g.audio.play('land', { x: cx(r.i) }); g.fx.ring(cx(r.i), cy(r.i), { color: KIND[r.kind].color, r: 34 }); g.fx.burst(cx(r.i), cy(r.i), { color: KIND[r.kind].color, count: 10, speed: 120, life: 0.3 }); }
    } else if (S.grid[r.i] === PAD) {
      r.air = JUMP; r.q.length = 0;
      let n = r.i; for (let k = 0; k < JUMP && n >= 0; k++) n = nb[n * 4 + r.dir];
      r.land = n;
      g.audio.play('hop', { x: cx(r.i) });
      if (r.id === 1) { S.jumps++; g.addScore(50); }
    }
  }

  function advance(g, S, r, dt) {
    if (!r.alive) return;
    r.tag = Math.max(0, r.tag - dt);
    if (r.stuck > 0) { // nose against a wall: the player gets a heartbeat to turn
      r.stuck -= dt;
      if (r.q.length) steer(r, r.q.shift());
      if (leave(S, r)) r.stuck = 0; else if (r.stuck <= 0) { smash(g, S, r); }
      return;
    }
    r.p += paceOf(S, r) * dt;
    while (r.p >= 1 && r.alive) {
      r.p -= 1;
      arrive(g, S, r);
      if (r.id === 1) { touch(g, S, r); if (!r.alive || S.phase !== 'race') return; }
      if (r.air > 1) { if (!leave(S, r)) { crash(g, S, r); return; } continue; }
      if (r.id !== 1) think(g, S, r);
      else if (r.q.length) { const was = r.dir; steer(r, r.q.shift()); if (r.dir !== was) g.fx.burst(cx(r.i), cy(r.i), { color: CYAN, count: 4, speed: 90, life: 0.2, size: 2 }); }
      if (leave(S, r)) continue;
      if (r.id === 1 && r.air === 0) { r.p = 0; r.stuck = GRACE; return; }
      crash(g, S, r);
    }
  }
  /** Blocked for good: a hammer goes through one wall, otherwise that was that. */
  function smash(g, S, r) {
    const n = nb[r.i * 4 + r.dir];
    if (S.hammer && n >= 0 && S.grid[n] >= 1 && S.grid[n] <= 6) {
      S.hammer = false;
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = n + y * COLS + x; if (q >= 0 && q < N && q !== r.i) wipeCell(S, q); }
      g.audio.play('hammer', { x: cx(n) }); g.fx.explode(cx(n), cy(n), { color: ORANGE }); g.fx.shake(6, 0.25);
      if (leave(S, r)) { r.stuck = 0; return; }
    }
    crash(g, S, r);
  }

  function paceOf(S, r) {
    if (r.id !== 1) return r.speed * (S.chill > 0 ? 0.45 : 1);
    return r.speed * (S.boosting ? 1.6 : 1) * (S.grind > 0.1 && !S.boosting ? 1.22 : 1);
  }

  // ---- a rider's mind ----------------------------------------------------------------------------------------
  function clear(S, r, d, max) { let n = r.i, k = 0; while (k < max) { n = nb[n * 4 + d]; if (n < 0 || !open(S.grid[n])) break; k++; } return k; }
  function think(g, S, r) {
    const rnd = g.rng('mind' + g.level), K = KIND[r.kind], p = S.riders[0], ahead = clear(S, r, r.dir, 4);
    r.think--;
    const whim = K.whim && rnd() < K.whim;
    if (ahead > 1 && r.think > 0 && !whim) return;
    r.think = Math.round(2 + (1 - r.brain) * 9 + rnd() * 3);
    let best = r.dir, high = -Infinity;
    for (const d of [r.dir, (r.dir + 1) % 4, (r.dir + 3) % 4]) {
      const n = nb[r.i * 4 + d];
      if (n < 0 || !open(S.grid[n])) continue;
      territory(S, n, r);
      let v = land.mine - land.theirs * 0.5 * K.chase * r.brain;
      if (p.alive && K.chase) { // lean toward the spot the player is about to need
        const tx = p.i % COLS + DX[p.dir] * 9, ty = Math.floor(p.i / COLS) + DY[p.dir] * 9;
        v -= (Math.abs(n % COLS - tx) + Math.abs(Math.floor(n / COLS) - ty)) * 9 * K.chase;
      }
      if (land.mine < 260 || K.hug) { let walls = 0; for (let q = 0; q < 4; q++) { const m = nb[n * 4 + q]; if (m < 0 || !open(S.grid[m])) walls++; } v += walls * (land.mine < 260 ? 5 : 14); } // tidy packing when space is short
      if (d === r.dir) v += whim ? -200 : 12;
      v += rnd() * (1 - r.brain) * 620;
      if (v > high) { high = v; best = d; }
    }
    steer(r, best);
    const n = nb[r.i * 4 + r.dir];
    if (n >= 0 && open(S.grid[n])) { measure(S, n, 150); r.boxed = room.n < 130 && (room.fence || r.boxed); }
  }

  // ---- crashing ------------------------------------------------------------------------------------------------
  function derez(g, S, r) {
    const list = [];
    for (let i = 0; i < N; i++) if (S.grid[i] === r.id) { S.grid[i] = 0; if (S.link[i]) list.push(i); S.link[i] = 0; }
    S.dirty = true;
    S.fades.push({ list: list, c: KIND[r.kind].color, t: 0 });
    list.forEach((i, k) => { if (k % 7 === 0) g.fx.burst(cx(i), cy(i), { color: KIND[r.kind].color, count: 2, speed: 90, life: 0.6, size: 3, gravity: 120 }); });
  }
  function crash(g, S, r) {
    const n = nb[r.i * 4 + r.dir], hit = n >= 0 ? S.grid[n] : -1, x = cx(r.i) + DX[r.dir] * r.p * C, y = cy(r.i) + DY[r.dir] * r.p * C, K = KIND[r.kind];
    r.alive = false; r.stuck = 0;
    g.fx.explode(x, y, { color: K.color, scale: r.id === 1 ? 2.2 : 1.6 });
    derez(g, S, r);
    if (r.id === 1) {
      g.audio.play('die', { x: x }); g.audio.play('shatter', { x: x }); g.fx.shake(13, 0.5); g.fx.flash(RED, 0.2); g.fx.hitstop(0.1);
      S.phase = 'lost'; S.t = S.boss ? 1.4 : 1.9; S.streak = 0; S.mult = 1; S.grind = 0;
      return;
    }
    g.audio.play('shatter', { x: x }); g.fx.shake(6, 0.25); g.fx.hitstop(0.05);
    if (!S.riders[0].alive) return;
    S.kills++;
    let n2 = 500 * Math.min(3, S.kills), word = '';
    if (hit === 1) { n2 += 250; word = 'YOUR WALL'; }
    if (r.boxed) { n2 += 500; word = 'BOXED IN'; g.medal('trap'); }
    n2 *= S.mult; g.addScore(n2);
    g.fx.text(clamp(x, 80, 720), y - 12, n2, { color: K.color, size: 13, life: 1.3 }); if (word) g.fx.text(clamp(x, 80, 720), y + 6, word, { color: WHITE, size: 8, life: 1.3 });
  }

  // ---- things on the floor --------------------------------------------------------------------------------------
  const TOOL = { E: ['FULL TANK', CYAN], H: ['HAMMER', ORANGE], W: ['CLEAN SLATE', WHITE], C: ['COLD FRONT', VIOLET] };
  function touch(g, S, r) {
    const t = S.tool;
    if (t && Math.abs(cx(r.i) - t.x) < 17 && Math.abs(cy(r.i) - t.y) < 17) {
      S.tool = null; g.addScore(250 * S.mult);
      const q = TOOL[t.kind];
      g.audio.play('powerup', { x: t.x }); g.fx.ring(t.x, t.y, { color: q[1], r: 70 }); g.fx.text(t.x, t.y - 18, q[0], { color: q[1], size: 11, life: 1.3 });
      if (t.kind === 'E') S.tank = 1; else if (t.kind === 'H') S.hammer = true; else if (t.kind === 'C') S.chill = 5;
      else { for (let i = 0; i < N; i++) if (S.grid[i] === 1 && i !== r.i && i !== r.to) wipeCell(S, i); g.fx.flash(WHITE, 0.15); }
    }
    if (S.grid[r.i] === CORE && S.boss) hitCore(g, S, r);
  }
  function placeTool(g, S) {
    const r = g.rng('tool' + g.level);
    for (let k = 0; k < 20; k++) {
      const x = 8 + Math.floor(r() * (COLS - 16)), y = 7 + Math.floor(r() * (ROWS - 14));
      let ok = true;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (S.grid[at(x + i, y + j)]) ok = false;
      if (ok) { S.tool = { x: cx(at(x, y)), y: cy(at(x, y)), kind: pick(S.boss ? ['E', 'C', 'E'] : ['E', 'H', 'H', 'W', 'C'], r), t: 0 }; g.audio.play('coin', { x: S.tool.x, vol: 0.4 }); return; }
    }
  }

  function updateFloor(g, S, dt) {
    for (const b of S.beams) { // 3.2s off, the last 1.0 of it buzzing, then 2.2s on
      const was = b.on;
      b.t = (b.t + dt) % 5.4; b.on = b.t > 3.2;
      if (b.on !== was) {
        g.audio.play(b.on ? 'pulse' : 'pause', { x: b.x });
        b.cells.forEach((i) => { if (b.on && S.grid[i] === 0) S.grid[i] = PULSE; else if (!b.on && S.grid[i] === PULSE) S.grid[i] = 0; });
      }
    }
    for (const d of S.drones) {
      d.t += dt;
      const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt, hits = (x, y) => { const i = Math.floor((x - OX) / C), j = Math.floor((y - OY) / C); return i < 1 || j < 1 || i >= COLS - 1 || j >= ROWS - 1 || S.grid[at(i, j)] === SOLID; };
      if (hits(nx + Math.sign(d.vx) * 12, d.y)) d.vx = -d.vx; else d.x = nx;
      if (hits(d.x, ny + Math.sign(d.vy) * 12)) d.vy = -d.vy; else d.y = ny;
      const i = Math.floor((d.x - OX) / C), j = Math.floor((d.y - OY) / C);
      let ate = 0;
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = at(clamp(i + x, 0, COLS - 1), clamp(j + y, 0, ROWS - 1)); if (S.riders.every((r) => !r.alive || (r.i !== q && r.to !== q)) && wipeCell(S, q)) ate++; }
      if (ate) { g.audio.play('scrub', { x: d.x }); g.fx.burst(d.x, d.y, { color: ['#a8ffe8', WHITE], count: 5, speed: 90, life: 0.5, size: 3 }); }
      for (const r of S.riders) if (r.alive && r.air < 1 && Math.hypot(headX(r) - d.x, headY(r) - d.y) < 15) crash(g, S, r);
    }
    if (S.tool && (S.tool.t += dt) > 11) S.tool = null;
    if (g.rules === 'remix' && !S.tool && (S.toolT -= dt) <= 0) { S.toolT = 7; placeTool(g, S); }
  }

  // ---- the last rider ----------------------------------------------------------------------------------------------
  const bx = (b) => OX + (b % BC) * 30 + 15, by = (b) => OY + Math.floor(b / BC) * 30 + 15;
  function eachCell(b, f) { const x = (b % BC) * BLOCK, y = Math.floor(b / BC) * BLOCK; for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) f(at(x + i, y + j)); }
  function blockStep(b, d) { const x = b % BC + DX[d], y = Math.floor(b / BC) + DY[d]; return x < 0 || y < 0 || x >= BC || y >= BR ? -1 : y * BC + x; }
  function setBlock(S, b, v) { eachCell(b, (i) => { if (v) wipeCell(S, i); if (v || S.grid[i] === HULK || S.grid[i] === CORE) S.grid[i] = v; }); }

  function makeBoss(S, n) {
    const b = 9 * BC + 22;
    S.boss = { n: n, body: [{ b: b, core: false }], next: -1, dir: 3, phase: 1, hp: 3, step: 0, laid: 0, len: 11, act: 'crawl', t: 1.4, line: null, flinch: 0, dying: 0, hot: 0 };
    setBlock(S, b, HULK);
  }
  const bossPace = (B) => Math.max(0.2, [0, 0.36, 0.3, 0.3][B.phase] - 0.02 * B.n);

  function chooseBlock(g, S, B) {
    const r = g.rng('boss' + g.level), p = S.riders[0], head = B.body[0].b, own = B.body.map((q) => q.b);
    const px = Math.floor((p.i % COLS + DX[p.dir] * 5) / BLOCK), py = Math.floor((Math.floor(p.i / COLS) + DY[p.dir] * 5) / BLOCK);
    let best = -1, high = -Infinity, dir = B.dir;
    for (let d = 0; d < 4; d++) {
      const n = blockStep(head, d);
      if (n < 0 || own.indexOf(n) >= 0) continue;
      let exits = 0; for (let q = 0; q < 4; q++) { const m = blockStep(n, q); if (m >= 0 && own.indexOf(m) < 0) exits++; }
      const v = -(Math.abs(n % BC - px) + Math.abs(Math.floor(n / BC) - py)) + r() * 5 + (d === B.dir ? 1.5 : 0) - (exits < 2 ? 12 : 0);
      if (v > high) { high = v; best = n; dir = d; }
    }
    B.dir = dir;
    return best;
  }
  function shed(g, S, B, from) {
    B.body.splice(from).forEach((q) => { setBlock(S, q.b, 0); g.fx.burst(bx(q.b), by(q.b), { color: q.core ? GOLD : RED, count: 8, speed: 170, life: 0.6, size: 4, gravity: 140 }); });
  }
  function layBlock(g, S, B, b) {
    const p = S.riders[0];
    const under = (q) => q.alive && q.air < 1 && [q.i, q.to].some((i) => Math.floor(i % COLS / BLOCK) + Math.floor(Math.floor(i / COLS) / BLOCK) * BC === b);
    const flat = S.riders.filter(under);
    B.laid++;
    const core = B.phase < 3 && B.laid % 4 === 0;
    setBlock(S, b, core ? CORE : HULK);
    B.body.unshift({ b: b, core: core });
    if (B.body.length > B.len) shed(g, S, B, B.len);
    flat.forEach((q) => { if (!(core && q === p)) crash(g, S, q); });
    g.audio.play('stomp', { x: bx(b), vol: 0.7 });
  }
  function hitCore(g, S, r) {
    const B = S.boss, b = Math.floor(r.i % COLS / BLOCK) + Math.floor(Math.floor(r.i / COLS) / BLOCK) * BC, k = B.body.findIndex((q) => q.b === b);
    if (k < 0 || B.dying > 0) return;
    const head = k === 0;
    g.addScore(1000 * S.mult); g.fx.text(bx(b), by(b) - 20, 1000 * S.mult, { color: GOLD, size: 14, life: 1.3 });
    g.fx.explode(bx(b), by(b), { color: GOLD, scale: 2.2 }); g.fx.shake(10, 0.4); g.fx.hitstop(0.08); g.audio.play('bigExplode', { x: bx(b) }); g.audio.play('core');
    S.tank = Math.min(1, S.tank + 0.4); B.hp--; B.hot = 0.3;
    if (head) { setBlock(S, b, 0); shed(g, S, B, 1); B.act = 'crawl'; B.t = 2; B.flinch = 1.1; r.air = Math.max(r.air, 3); } else shed(g, S, B, k);
    B.flinch = Math.max(B.flinch, 0.9);
    if (B.hp > 0) return;
    if (B.phase === 3) { B.dying = 2; S.riders.slice(1).forEach((q) => { if (q.alive) crash(g, S, q); }); g.music.stop(); return; }
    B.phase++; B.hp = 3; B.len = B.phase === 2 ? 15 : 9; B.flinch = 1.6; B.act = 'crawl'; B.t = 2;
    S.banner = { t: 2, a: B.phase === 2 ? 'HE CALLED A FRIEND' : 'HE IS CHARGING NOW', b: B.phase === 2 ? 'RIDE THROUGH THE GOLD BLOCKS' : 'LET HIM MISS, THEN HIT THE HEAD' };
    g.audio.play('alarm');
    if (B.phase === 2) callFriend(g, S);
  }
  function callFriend(g, S) {
    const x = S.riders[0].i % COLS < COLS / 2 ? COLS - 6 : 5;
    for (let y = 6; y < ROWS - 6; y += 6) if (!S.grid[at(x, y)] && !S.grid[at(x + (x > 9 ? -1 : 1), y)]) {
      const r = rider(S, 'chaser', 2, x, y, x > 9 ? 3 : 1, S.speed * 0.92);
      r.tail = 40; r.brain = 0.5; S.riders = [S.riders[0], r]; g.fx.ring(cx(r.i), cy(r.i), { color: ORANGE, r: 60 }); return;
    }
  }
  function updateBoss(g, S, dt) {
    const B = S.boss, p = S.riders[0];
    B.hot = Math.max(0, B.hot - dt);
    if (B.dying > 0) {
      const was = Math.floor(B.dying * 9); B.dying -= dt;
      if (Math.floor(B.dying * 9) !== was) { const q = pick(B.body, Math.random); g.fx.explode(bx(q.b), by(q.b), { color: pick([RED, GOLD, ORANGE], Math.random), scale: 1.6 }); g.audio.play('explode', { x: bx(q.b), rate: 0.6 + Math.random() * 0.4 }); }
      if (B.dying <= 0) {
        const h = B.body[0].b;
        g.fx.explode(bx(h), by(h), { color: RED, scale: 4 }); g.fx.ring(bx(h), by(h), { color: WHITE, r: 460, life: 1, width: 9 }); g.fx.flash('#ffffff', 0.4); g.fx.shake(17, 0.9); g.audio.play('bigExplode');
        shed(g, S, B, 0); setBlock(S, h, 0); S.boss = null;
        g.addScore(5000 * B.n); g.medal('boss'); win(g, S);
      }
      return;
    }
    if (B.flinch > 0) { B.flinch -= dt; return; }
    if (B.phase === 3) {
      B.t -= dt;
      if (B.act === 'crawl' && B.t <= 0) { // pick the lane that the player is in, and say so
        const h = B.body[0].b, hx = h % BC, hy = Math.floor(h / BC), px = Math.floor(p.i % COLS / BLOCK), py = Math.floor(Math.floor(p.i / COLS) / BLOCK);
        B.dir = Math.abs(px - hx) > Math.abs(py - hy) ? (px > hx ? 1 : 3) : (py > hy ? 2 : 0);
        if (blockStep(h, B.dir) < 0) B.dir = (B.dir + 2) % 4;
        shed(g, S, B, 1); B.next = -1; B.act = 'aim'; B.t = 1.15; g.audio.play('alarm');
        return;
      }
      if (B.act === 'aim') { if (B.t <= 0) { B.act = 'dash'; B.step = 0; g.audio.play('rush'); } return; }
      if (B.act === 'dash') {
        B.step -= dt;
        while (B.step <= 0 && B.act === 'dash') {
          B.step += 0.05;
          const n = blockStep(B.body[0].b, B.dir);
          if (n < 0) { B.act = 'dazed'; B.t = 4.2; setBlock(S, B.body[0].b, CORE); g.fx.shake(12, 0.4); g.audio.play('stomp'); g.audio.play('bigExplode', { x: bx(B.body[0].b) }); } else layBlock(g, S, B, n);
        }
        return;
      }
      if (B.act === 'dazed') { if (B.t <= 0) { setBlock(S, B.body[0].b, HULK); B.act = 'crawl'; B.t = 2.2; } return; }
    }
    B.step += dt;
    if (B.next < 0) { B.next = chooseBlock(g, S, B); if (B.next < 0) { shed(g, S, B, 1); B.next = chooseBlock(g, S, B); } }
    if (B.step >= bossPace(B)) { B.step = 0; const n = B.next; B.next = -1; if (n >= 0) layBlock(g, S, B, n); }
  }

  // ---- rounds -----------------------------------------------------------------------------------------------------------
  const SEATS = [[8, 27, 1], [69, 27, 3], [39, 5, 2], [38, 48, 0], [69, 7, 3]];
  function startRound(g) {
    const S = g.state, remix = g.rules === 'remix', lv = g.level, r = g.rng('stage' + lv), bossy = remix && lv % 5 === 0;
    const n = lv - 1 - Math.floor(lv / 5), A = bossy ? PIT : remix ? ARENAS[n % ARENAS.length] : BARE;
    S.arena = A; S.hue = remix ? A.hue : CLASSIC_HUES[(lv - 1) % CLASSIC_HUES.length]; S.tint = remix ? A.tint : [CYAN, PINK, LIME, ORANGE, RED][(lv - 1) % 5];
    wireArena(A);
    S.grid = new Uint8Array(N); S.link = new Uint8Array(N); S.owner = ['', 'player', '', '', '', '', ''];
    const fill = (q, v) => { for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) S.grid[at(q[0] + x, q[1] + y)] = v; };
    A.solid.forEach((q) => fill(q, SOLID)); A.pads.forEach((q) => fill(q, PAD));
    S.beams = (A.beams || []).map((q, i) => { const cells = []; for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) cells.push(at(q[0] + x, q[1] + y)); return { box: q, cells: cells, t: i * 2.7, on: false, x: OX + q[0] * C }; });
    S.speed = Math.min(26, 17 * (1 + 0.035 * (lv - 1)));
    S.riders = [rider(S, 'player', 1, SEATS[0][0], SEATS[0][1], 1, S.speed)];
    S.boss = null; S.drones = [];
    if (bossy) { makeBoss(S, Math.floor(lv / 5)); S.riders[0].tail = 46; } else {
      const count = Math.min(4, remix ? 1 + Math.floor(n / 1.5) : lv), cast = ['chaser', 'miser', 'joker', 'squire'];
      if (remix && lv > 2) cast.splice(1, 0, 'ghost');
      const from = remix ? Math.floor(r() * cast.length) : lv - 1;
      for (let i = 0; i < count; i++) {
        const s = SEATS[i + 1], q = rider(S, lv === 1 ? 'miser' : cast[(from + i) % cast.length], i + 2, s[0], s[1], s[2], S.speed * (0.94 + Math.min(0.1, lv * 0.01)));
        q.brain = clamp(0.3 + 0.1 * (lv - 1), 0.3, 1); S.riders.push(q);
      }
      if (remix && lv > 2) for (let i = 0; i < (lv > 8 ? 2 : 1); i++) { const a = 0.6 + r() * 0.4; S.drones.push({ x: 400 + i * 20, y: 200 + i * 230, vx: 66 * (r() < 0.5 ? -a : a), vy: 62 * a * (i ? -1 : 1), t: 0 }); }
    }
    S.phase = 'count'; S.t = bossy ? 2.2 : 1.5; S.kills = 0; S.tank = Math.max(S.tank, 0.6); S.boosting = false; S.burst = 0; S.boostKey = -1; S.grind = 0; S.beside = 0; S.hammer = false; S.chill = 0;
    S.tool = null; S.toolT = 4; S.fades = []; S.live = 0; S.dirty = true; S.botCell = -1; S.mult = 1; S.multT = 0; S.jumps = 0;
    S.banner = { t: S.t + 0.3, a: bossy ? A.name : 'ROUND ' + lv, b: bossy ? 'HE IS ALL WALL. FIND THE GOLD ONES.' : remix ? A.name : S.riders.length === 2 ? 'ONE RIDER' : ['', '', '', 'TWO RIDERS', 'THREE RIDERS', 'FOUR RIDERS'][S.riders.length] };
    g.music.play(bossy ? 'boss' : remix ? 'night' : 'stage');
    if (bossy) g.audio.play('alarm');
  }
  function win(g, S) {
    S.phase = 'won'; S.t = 1.9; S.streak++; S.boosting = false;
    const quick = Math.max(0, Math.round((40 - S.live) / 5) * 100), n = 1000 + quick;
    g.addScore(n); S.banner = { t: 1.9, a: S.streak > 1 ? S.streak + ' STRAIGHT' : 'ROUND WON', b: '+' + n.toLocaleString('en-US') };
    if (S.streak >= 5) g.medal('streak');
    g.audio.play('levelup'); g.fx.flash(S.tint, 0.2);
  }
  /** In the boss round a crash costs a life, not the progress. */
  function reseat(g, S) {
    const B = S.boss, B0 = B.body[0].b % BC < BC / 2, x = B0 ? 69 : 8;
    shed(g, S, B, Math.min(3, B.body.length));
    for (const y of [9, 44, 27, 18, 36]) {
      let ok = true; for (let k = 0; k < 14; k++) if (S.grid[at(x + (B0 ? -k : k), y)]) ok = false;
      if (!ok && y !== 36) continue;
      const p = rider(S, 'player', 1, x, y, B0 ? 3 : 1, S.speed); p.tail = 46;
      S.riders[0] = p; break;
    }
    B.flinch = Math.max(B.flinch, 1.6); S.phase = 'count'; S.t = 1; S.boosting = false; S.burst = 0; S.boostKey = -1; S.botCell = -1; S.beside = 0; S.dirty = true;
  }

  // ---- player's hands ----------------------------------------------------------------------------------------------------------
  function hands(g, S, dt) {
    const p = S.riders[0], i = g.input;
    for (let d = 0; d < 4; d++) {
      if (!i.pressed(NAMES[d])) continue;
      const facing = p.q.length ? p.q[p.q.length - 1] : p.dir;
      if (d === facing) { if (S.clock - S.turned > 0.17) { S.boostKey = d; S.burst = 0.5; } } // one long swipe is a turn, not a turn and a boost
      else if (d !== (facing + 2) % 4 && p.q.length < 2) { p.q.push(d); S.turned = S.clock; g.audio.play('turn', { x: cx(p.i) }); }
    }
    if (S.boostKey >= 0 && !i.isDown(NAMES[S.boostKey])) S.boostKey = -1;
    S.burst = Math.max(0, S.burst - dt);
    const want = S.phase === 'race' && p.alive && (S.boostKey >= 0 || S.burst > 0 || i.isDown('a')), was = S.boosting;
    S.boosting = want && S.tank > (was ? 0 : 0.08);
    if (S.boosting && !was) g.audio.play('boost', { x: cx(p.i) });
    S.tank = clamp(S.tank + (S.boosting ? -0.5 : g.rules === 'remix' ? 0.1 + (S.grind > 0 ? 0.42 : 0) : 0.22) * dt, 0, 1);
  }
  /** Riding right beside a light wall: sparks, speed and a multiplier in Remix, a medal in either. */
  function besideWall(g, S, dt) {
    const p = S.riders[0];
    let side = 0;
    if (p.air < 1) for (const s of [1, 3]) { const n = nb[p.i * 4 + (p.dir + s) % 4]; if (n >= 0 && ((S.grid[n] >= 1 && S.grid[n] <= 6) || S.grid[n] === HULK) && S.link[n] !== undefined && p.cells.indexOf(n) < p.cells.length - 6) side = s; }
    S.beside = side ? S.beside + dt : 0;
    if (S.beside >= 3) g.medal('close');
    if (g.rules !== 'remix') return;
    if (side) {
      S.grind = Math.min(1, S.grind + dt * 6); S.multT = 5; S.grindPts += dt * 60;
      if (S.grindPts >= 10) { g.addScore(Math.floor(S.grindPts) * S.mult); S.grindPts = 0; }
      const step = Math.min(5, 1 + Math.floor(S.beside / 0.9));
      if (S.beside % 0.9 < dt && step > 1 && S.mult < 5) { S.mult++; g.audio.play('coin', { rate: 0.9 + S.mult * 0.1 }); g.fx.text(headX(p), headY(p) - 18, 'x' + S.mult, { color: GOLD, size: 12 }); }
      const d = (p.dir + side) % 4;
      if (Math.random() < dt * 50) g.fx.burst(headX(p) + DX[d] * 7, headY(p) + DY[d] * 7, { color: [GOLD, WHITE], count: 2, speed: 200, life: 0.25, size: 2, angle: Math.atan2(-DY[p.dir], -DX[p.dir]), spread: 1.2, streak: true });
      if ((S.sizzle -= dt) <= 0) { S.sizzle = 0.12; g.audio.play('grind', { x: cx(p.i) }); }
    } else {
      S.grind = Math.max(0, S.grind - dt * 2.5);
      if (S.mult > 1 && (S.multT -= dt) <= 0) { S.mult = 1; g.audio.play('pause'); }
    }
  }
  const headX = (r) => cx(r.i) + (r.stuck > 0 ? 0 : DX[r.dir] * r.p * C), headY = (r) => cy(r.i) + (r.stuck > 0 ? 0 : DY[r.dir] * r.p * C);

  // ---- autopilot -------------------------------------------------------------------------------------------------------------------
  /** First step of the shortest way to a gold block, staying clear of where he is about to stand. */
  function toCore(S, start) {
    const B = S.boss, bad = [B.next, B.phase === 3 && B.act !== 'dazed' ? B.body[0].b : -1];
    let head = 0, tail = 0;
    stamp++;
    for (let d = 0; d < 4; d++) { const n = nb[start * 4 + d]; if (n < 0 || (S.grid[n] && S.grid[n] !== CORE)) continue; if (S.grid[n] === CORE) return d; seen[n] = stamp; claim[n] = d; queue[tail++] = n; }
    while (head < tail) {
      const i = queue[head++];
      for (let d = 0; d < 4; d++) {
        const n = nb[i * 4 + d];
        if (n < 0 || seen[n] === stamp) continue;
        const v = S.grid[n], b = Math.floor(n % COLS / BLOCK) + Math.floor(Math.floor(n / COLS) / BLOCK) * BC;
        if (v === CORE) return claim[i];
        if (v || bad.indexOf(b) >= 0) continue;
        seen[n] = stamp; claim[n] = claim[i]; queue[tail++] = n;
      }
    }
    return -1;
  }
  function autopilot(g, out) {
    const S = g.state, p = S.riders[0];
    if (S.phase !== 'race' || !p.alive || p.air > 1 || (S.botCell === p.to && !p.stuck)) return;
    S.botCell = p.to;
    const base = p.to, B = S.boss;
    let go = -1;
    if (B) { go = toCore(S, base); if (go >= 0 && go === (p.dir + 2) % 4) go = -1; if (go >= 0) { const n = nb[base * 4 + go]; measure(S, n, 60); if (S.grid[n] !== CORE && room.n < 40) go = -1; } }
    if (go < 0) {
      let high = -Infinity;
      for (const d of [p.dir, (p.dir + 1) % 4, (p.dir + 3) % 4]) {
        const n = nb[base * 4 + d];
        if (n < 0 || !(S.grid[n] === 0)) continue;
        territory(S, n, p);
        let v = land.mine + (d === p.dir ? 10 + Math.random() * 14 : 0), walls = 0;
        for (let q = 0; q < 4; q++) { const m = nb[n * 4 + q]; if (m < 0 || S.grid[m]) walls++; }
        v += walls * (land.mine < 400 ? 6 : 2);
        const x = cx(n), y = cy(n);
        for (const q of S.drones) if (Math.hypot(x + DX[d] * 20 - q.x - q.vx * 0.3, y + DY[d] * 20 - q.y - q.vy * 0.3) < 46) v -= 900;
        for (const q of S.beams) if (!q.on && q.t > 1.9 && q.cells.indexOf(n) >= 0) v -= 700;
        if (S.tool) v -= (Math.abs(x - S.tool.x) + Math.abs(y - S.tool.y)) * 0.08;
        if (B) { // keep off his lane and his next step
          const b = Math.floor((n % COLS + DX[d] * 2) / BLOCK) + Math.floor((Math.floor(n / COLS) + DY[d] * 2) / BLOCK) * BC, h = B.body[0].b;
          if (b === B.next) v -= 2500;
          if (B.act === 'aim' || B.act === 'dash') { const same = DX[B.dir] ? Math.abs(y - by(h)) < 24 : Math.abs(x - bx(h)) < 24; if (same) v -= 1500; }
        }
        if (v > high) { high = v; go = d; }
      }
    }
    if (go >= 0 && go !== p.dir) out[NAMES[go]] = true;
  }

  // ---- drawing ------------------------------------------------------------------------------------------------------------------------
  function floorArt(g, S) {
    return g.draw.layer('cycle-floor' + S.hue.join('') + S.arena.name, W, H, (c) => {
      c.fillStyle = '#04050b'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      [[150, 130, 420, S.hue[0]], [660, 470, 440, S.hue[1]], [400, 300, 300, '#070d18']].forEach((q) => { const f = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); f.addColorStop(0, q[3]); f.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1; c.fillStyle = f; c.fillRect(0, 0, W, H); });
      c.fillStyle = S.tint;
      for (let x = 0; x <= COLS; x += 3) { c.globalAlpha = x % 6 ? 0.05 : 0.14; c.fillRect(OX + x * C, OY, 1, ROWS * C); }
      for (let y = 0; y <= ROWS; y += 3) { c.globalAlpha = y % 6 ? 0.05 : 0.14; c.fillRect(OX, OY + y * C, COLS * C, 1); }
      c.globalAlpha = 0.35; for (let y = 0; y <= ROWS; y += 6) for (let x = 0; x <= COLS; x += 6) c.fillRect(OX + x * C - 1, OY + y * C - 1, 3, 3);
      // blocks: a lit top, a dark front, neon on the edges
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const solid = new Uint8Array(N); S.arena.solid.forEach((q) => { for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) solid[at(q[0] + x, q[1] + y)] = 1; });
      for (let i = 0; i < N; i++) {
        if (!solid[i]) continue;
        const x = cx(i) - 5, y = cy(i) - 5, up = i >= COLS && solid[i - COLS], dn = i < N - COLS && solid[i + COLS], lf = solid[i - 1], rt = solid[i + 1];
        c.fillStyle = '#131a2c'; c.fillRect(x, y - 6, C, C + (dn ? 0 : 6));
        if (!dn) { c.fillStyle = '#080c18'; c.fillRect(x, y + 4, C, 6); }
        c.fillStyle = S.tint;
        c.globalAlpha = 0.09; c.fillRect(x + 2, y - 4, C - 4, C - 4); c.globalAlpha = 0.9;
        if (!up) c.fillRect(x, y - 6, C, 2); if (!dn) { c.fillRect(x, y + 3, C, 1.5); c.globalAlpha = 0.35; c.fillRect(x, y + 9, C, 1); c.globalAlpha = 0.9; } if (!lf) c.fillRect(x, y - 6, 1.5, dn ? C : C); if (!rt) c.fillRect(x + C - 1.5, y - 6, 1.5, C);
        c.globalAlpha = 1;
      }
      // the outer wall, with gaps where the gates are
      for (let k = 0; k < 2; k++) for (let i = 0; i < (k ? COLS : ROWS); i++) [0, 1].forEach((far) => {
        const cell = k ? at(i, far ? ROWS - 1 : 0) : at(far ? COLS - 1 : 0, i), d = k ? (far ? 2 : 0) : (far ? 1 : 3);
        const gap = nb[cell * 4 + d] >= 0;
        c.fillStyle = gap ? WHITE : S.tint; c.globalAlpha = gap ? 0.16 : 1;
        const x = OX + (k ? i * C : far ? COLS * C : -3), y = OY + (k ? (far ? ROWS * C : -3) : i * C);
        if (gap && i % 2) return;
        c.fillRect(x, y, k ? C : 3, k ? 3 : C);
        if (!gap) { c.globalAlpha = 0.12; c.fillRect(x - (k ? 0 : 6), y - (k ? 6 : 0), k ? C : 15, k ? 15 : C); }
      });
      c.globalAlpha = 1;
    });
  }

  function drawBoss(g, ctx, S) {
    const B = S.boss, h = B.body[0], mad = B.phase, dazed = B.act === 'dazed';
    if (B.act === 'aim') { // the lane he is about to take
      const x = bx(h.b), y = by(h.b);
      ctx.fillStyle = RED; ctx.globalAlpha = 0.16 + 0.16 * (Math.floor(B.t * 12) % 2);
      if (DX[B.dir]) ctx.fillRect(B.dir === 1 ? x : OX, y - 15, B.dir === 1 ? OX + COLS * C - x : x - OX, 30); else ctx.fillRect(x - 15, B.dir === 2 ? y : OY, 30, B.dir === 2 ? OY + ROWS * C - y : y - OY);
      ctx.globalAlpha = 1;
    }
    if (B.next >= 0) { // the next block rises out of the floor
      const k = clamp(B.step / bossPace(B), 0, 1), x = bx(B.next), y = by(B.next);
      ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.5 * k; ctx.strokeRect(x - 14, y - 14, 28, 28); ctx.fillStyle = RED; ctx.globalAlpha = 0.5 * k; ctx.fillRect(x - 14, y + 14 - 28 * k, 28, 28 * k); ctx.globalAlpha = 1;
    }
    for (let i = B.body.length - 1; i >= 0; i--) {
      const q = B.body[i], x = bx(q.b), y = by(q.b), gold = q.core || (dazed && i === 0), c = gold ? GOLD : RED, puls = 0.5 + 0.5 * Math.sin(S.clock * 9 - i);
      g.draw.halo(ctx, x, y, gold ? 34 + puls * 12 : 26, c, gold ? 0.75 : 0.3);
      ctx.fillStyle = gold ? '#5a4300' : '#2a0610'; ctx.fillRect(x - 15, y - 21, 30, 36);
      ctx.fillStyle = B.hot > 0 ? '#fff' : gold ? '#c89a00' : i % 2 ? '#7a1428' : '#8f1930'; ctx.fillRect(x - 14, y - 20, 28, 27);
      ctx.fillStyle = gold ? '#fff6b0' : '#ff6a80'; ctx.fillRect(x - 14, y - 20, 28, 2); ctx.fillRect(x - 14, y - 20, 2, 27);
      ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(x - 14, y + 5, 28, 2); ctx.globalAlpha = 1;
      if (gold && i) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5 + 0.5 * puls; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 9, y - 7); ctx.lineTo(x, y + 2); ctx.lineTo(x - 9, y - 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
    const x = bx(h.b), y = by(h.b) - 7, p = S.riders[0], a = Math.atan2(headY(p) - y, headX(p) - x);
    ctx.fillStyle = '#12040a'; ctx.fillRect(x - 12, y - 8, 24, 14); // a visor with one light that finds you
    if (dazed) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; [-6, 6].forEach((o) => { ctx.beginPath(); ctx.moveTo(x + o - 3, y - 4); ctx.lineTo(x + o + 3, y + 2); ctx.moveTo(x + o + 3, y - 4); ctx.lineTo(x + o - 3, y + 2); ctx.stroke(); }); for (let i = 0; i < 3; i++) { const t = S.clock * 5 + i * TAU / 3; ctx.fillStyle = GOLD; ctx.fillRect(x + Math.cos(t) * 20 - 2, y - 18 + Math.sin(t) * 6, 4, 4); } } else {
      g.draw.halo(ctx, x + Math.cos(a) * 6, y - 1 + Math.sin(a) * 3, 20, mad > 2 ? '#ffffff' : ORANGE, 0.9); ctx.fillStyle = '#fff'; ctx.fillRect(x - 4 + Math.cos(a) * 6, y - 4 + Math.sin(a) * 3, 8, 6);
    }
    for (let i = 0; i < 9; i++) { const on = i < (3 - mad) * 3 + B.hp; ctx.fillStyle = on ? (i < 3 ? RED : i < 6 ? ORANGE : GOLD) : 'rgba(234,246,255,.14)'; ctx.fillRect(300 + i * 22 + Math.floor(i / 3) * 6, 14, 18, 8); }
  }

  function drawRider(g, ctx, S, r) {
    if (!r.alive) return;
    const K = KIND[r.kind], x = headX(r), lift = r.air > 0 ? Math.sin(clamp((JUMP - r.air + r.p) / JUMP, 0, 1) * Math.PI) * 26 : 0, y = headY(r) - 3 - lift, me = r.id === 1;
    if (r.air < 1 && r.p > 0 && r.stuck <= 0) { // the stretch between the last cell and the bike
      const px = cx(r.i), py = cy(r.i), l = r.p * C;
      ctx.fillStyle = K.color;
      if (DX[r.dir]) { const q = r.dir === 1 ? px : px - l; ctx.globalAlpha = 0.5; ctx.fillRect(q, py - 6, l, 8); ctx.globalAlpha = 1; ctx.fillRect(q, py - 7, l, 3); } else ctx.fillRect(px - 2, (r.dir === 2 ? py : py - l) - 6, 4, l + 3);
    }
    if (r.air > 0) { ctx.fillStyle = '#000'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(x, headY(r) + 4, 9, 5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (me && r.air > 1 && r.land >= 0) { const ok = S.grid[r.land] === 0; ctx.strokeStyle = ok ? LIME : RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx(r.land), cy(r.land), 11 + Math.sin(S.clock * 20) * 2, 0, TAU); ctx.stroke(); }
    if (me && (S.boosting || S.grind > 0.3)) g.draw.halo(ctx, x - DX[r.dir] * 16, y - DY[r.dir] * 16, S.boosting ? 30 : 20, S.boosting ? WHITE : GOLD, 0.8);
    g.draw.halo(ctx, x + DX[r.dir] * 20, y + DY[r.dir] * 20, 40, K.color, 0.35); // headlight
    g.draw.halo(ctx, x, y, me ? 32 : 27, K.color, 0.5);
    g.sprites.draw(ctx, 'bike-' + r.kind, x, y, { rot: r.dir * Math.PI / 2, frame: Math.floor(S.clock * 14), scale: 1 + lift / 60 });
    if (me && S.hammer) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(S.clock * 9); ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    if (!me && S.chill > 0) { ctx.strokeStyle = VIOLET; ctx.lineWidth = 2; ctx.strokeRect(x - 12, y - 12, 24, 24); }
    if (r.tag > 0 && (S.phase === 'count' || S.phase === 'race')) { ctx.globalAlpha = Math.min(1, r.tag); g.draw.text(ctx, me ? 'YOU' : K.name, clamp(x, 40, 760), y - 20, { size: 8, color: K.color, align: 'center' }); ctx.globalAlpha = 1; }
  }

  function render(g, ctx) {
    const S = g.state, remix = g.rules === 'remix', beat = 0.5 + 0.5 * Math.sin(S.clock * 5);
    const art = wallLayer(g);
    ctx.drawImage(floorArt(g, S), 0, 0);
    if (S.arena.gates) { ctx.fillStyle = WHITE; for (let i = 0; i < 3; i++) { const k = (S.clock * 1.4 + i / 3) % 1; ctx.globalAlpha = 0.5 * (1 - k); const gx = S.arena.gates.x, gy = S.arena.gates.y; if (gx.length) [[gx[0], gx[1]], [ROWS - 1 - gx[1], ROWS - 1 - gx[0]]].forEach((q) => { const h = (q[1] - q[0] + 1) * C; ctx.fillRect(OX - 3 + k * 16, OY + q[0] * C, 2, h); ctx.fillRect(OX + COLS * C + 1 - k * 16, OY + q[0] * C, 2, h); }); if (gy.length) [[gy[0], gy[1]], [COLS - 1 - gy[1], COLS - 1 - gy[0]]].forEach((q) => { const w = (q[1] - q[0] + 1) * C; ctx.fillRect(OX + q[0] * C, OY - 3 + k * 16, w, 2); ctx.fillRect(OX + q[0] * C, OY + ROWS * C + 1 - k * 16, w, 2); }); } ctx.globalAlpha = 1; }
    for (const q of S.arena.pads) {
      const x = OX + q[0] * C + 10, y = OY + q[1] * C + 10, k = (S.clock * 1.6) % 1;
      g.draw.halo(ctx, x, y, 28 + beat * 6, LIME, 0.5); ctx.fillStyle = '#062a14'; ctx.fillRect(x - 10, y - 10, 20, 20); ctx.strokeStyle = LIME; ctx.lineWidth = 2; ctx.strokeRect(x - 9, y - 9, 18, 18);
      ctx.globalAlpha = 1 - k; ctx.strokeRect(x - 9 * k, y - 9 * k, 18 * k, 18 * k); ctx.globalAlpha = 1; ctx.fillStyle = '#d8ffe0'; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    for (const b of S.beams) {
      const q = b.box, x = OX + q[0] * C, y = OY + q[1] * C, w = q[2] * C, h = q[3] * C, tall = h > w, warn = b.t > 2.2 && !b.on;
      ctx.fillStyle = b.on ? PINK : warn ? GOLD : S.tint;
      ctx.globalAlpha = b.on ? 0.3 : warn ? 0.12 + 0.2 * (Math.floor(S.clock * 12) % 2) : 0.06; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
      if (b.on || warn) { ctx.strokeStyle = b.on ? '#fff' : GOLD; ctx.lineWidth = b.on ? 3 : 1; ctx.beginPath(); for (let k = 0; k <= 28; k++) { const j = (Math.random() - 0.5) * (b.on ? 12 : 6); ctx.lineTo(tall ? x + w / 2 + j : x + w * k / 28, tall ? y + h * k / 28 : y + h / 2 + j); } ctx.stroke(); }
    }
    if (ink && S.dirty) redraw(S);
    ctx.drawImage(art, 0, 0);
    for (const f of S.fades) { const k = 1 - f.t / 0.5; ctx.fillStyle = k > 0.75 ? '#fff' : f.c; ctx.globalAlpha = k * 0.8; const s = 3 + k * 5; for (const i of f.list) ctx.fillRect(cx(i) - s / 2, cy(i) - 3 - s / 2 + f.t * 16 * (i % 3), s, s); ctx.globalAlpha = 1; }
    if (S.boss) drawBoss(g, ctx, S);
    const t = S.tool;
    if (t) { const c = TOOL[t.kind][1], y = t.y - 3 + Math.sin(t.t * 4) * 2; if (t.t < 8 || Math.floor(t.t * 8) % 2) { g.draw.halo(ctx, t.x, y, 34, c, 0.7); ctx.fillStyle = '#0a0a14'; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.save(); ctx.translate(t.x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-10, -10, 20, 20); ctx.strokeRect(-10, -10, 20, 20); ctx.restore(); g.draw.text(ctx, t.kind, t.x + 1, y + 5, { size: 10, color: c, align: 'center' }); } }
    for (const d of S.drones) { g.draw.halo(ctx, d.x, d.y, 34, '#a8ffe8', 0.4); g.sprites.draw(ctx, 'drone', d.x, d.y, { frame: Math.floor(d.t * 8) }); }
    for (let i = S.riders.length - 1; i >= 0; i--) drawRider(g, ctx, S, S.riders[i]);

    // foot of the screen: spare bikes, tank, what you are carrying
    for (let i = 0; i < Math.min(6, g.lives - 1); i++) g.sprites.draw(ctx, 'bike-player', 26 + i * 30, 588, { rot: Math.PI / 2, scale: 0.6 });
    g.draw.text(ctx, 'BOOST', 596, 592, { size: 8, color: S.boosting ? WHITE : CYAN, align: 'right' });
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i < S.tank * 16 - 0.01 ? (S.boosting ? '#fff' : S.grind > 0.3 ? GOLD : CYAN) : 'rgba(234,246,255,.13)'; ctx.fillRect(606 + i * 11, 584, 8, 8); }
    if (remix) {
      if (S.mult > 1) g.draw.text(ctx, 'x' + S.mult, 400, 594, { size: 14, color: GOLD, align: 'center' });
      if (S.hammer) g.draw.text(ctx, 'HAMMER READY', 470, 592, { size: 7, color: ORANGE, align: 'center' });
    }
    if (S.chill > 0) g.draw.text(ctx, 'COLD ' + Math.ceil(S.chill), 300, 592, { size: 8, color: VIOLET, align: 'center' });
    if (S.banner.t > 0) {
      ctx.globalAlpha = Math.min(1, S.banner.t * 3);
      g.draw.text(ctx, S.banner.a, 400, 206, { size: 26, color: S.boss ? RED : S.tint, align: 'center', glow: true }); g.draw.text(ctx, S.banner.b, 400, 236, { size: 10, color: WHITE, align: 'center' });
      ctx.globalAlpha = 1;
    } else if (S.phase === 'lost') g.draw.text(ctx, 'DEREZZED', 400, 216, { size: 24, color: RED, align: 'center', glow: true });
  }

  // ---- boot ---------------------------------------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'neon-cycles',
    hud: ['lives', 'level'], levelName: 'ROUND',
    controlsHelp: [[['up', 'down', 'left', 'right'], 'Turn'], ['SAME WAY AGAIN', 'Boost, hold to keep it'], ['BESIDE A WALL', 'Speed and a multiplier', 'remix']],
    sounds: {
      turn: [['square', 620, 930, 0, 0.035, 0.07]],
      boost: [['sawtooth', 90, 420, 0, 0.35, 0.12], ['noise', 1400, 'bandpass', 0, 0.4, 0.14]],
      shatter: [['noise', 5200, 'highpass', 0, 0.35, 0.2], ['triangle', 2100, 300, 0, 0.3, 0.12], ['square', 1400, 180, 0.05, 0.3, 0.07], ['sine', 110, 34, 0, 0.4, 0.3]],
      grind: [['noise', 6200, 'bandpass', 0, 0.1, 0.09], ['sawtooth', 1700, 1500, 0, 0.05, 0.02]],
      hop: [['sine', 240, 880, 0, 0.26, 0.2], ['triangle', 480, 1500, 0, 0.2, 0.08]],
      land: [['sine', 180, 60, 0, 0.14, 0.3], ['noise', 900, 'lowpass', 0, 0.1, 0.2]],
      hammer: [['square', 170, 60, 0, 0.16, 0.2], ['noise', 2400, 'lowpass', 0, 0.22, 0.32]],
      pulse: [['sawtooth', 60, 60, 0, 0.5, 0.12], ['sawtooth', 121, 118, 0, 0.5, 0.08], ['noise', 4000, 'highpass', 0, 0.2, 0.1]],
      scrub: [['noise', 1800, 'bandpass', 0, 0.12, 0.12], ['sine', 900, 1300, 0, 0.08, 0.05]],
      stomp: [['sine', 74, 38, 0, 0.16, 0.28], ['square', 55, 44, 0, 0.08, 0.08]],
      core: [['pulse', 880, 880, 0, 0.1, 0.12], ['pulse', 1320, 1320, 0.09, 0.1, 0.12], ['pulse', 1760, 1760, 0.18, 0.22, 0.12]],
      rush: [['sawtooth', 50, 300, 0, 0.6, 0.2], ['noise', 600, 'lowpass', 0, 0.6, 0.3]]
    },
    music: {
      stage: { bpm: 118, layers: [
        { wave: 'sawtooth', vol: 0.06, notes: 'E2 E2 E3 E2 E2 E3 E2 E3 C2 C2 C3 C2 C2 C3 C2 C3 D2 D2 D3 D2 D2 D3 D2 D3 A1 A1 A2 A1 B1 B1 B2 B1' },
        { drums: 'k...h...k...h...', vol: 0.7 },
        { wave: 'triangle', vol: 0.1, echo: true, notes: 'B3 - - - - - E4 - G4 - - - - - F#4 - A4 - - - - - F#4 - E4 - - - D#4 - - -' },
        { wave: 'pulse', vol: 0.02, min: 0.3, notes: 'E5 G5 B5 G5 E5 G5 B5 G5 E5 G5 C6 G5 E5 G5 C6 G5 D5 F#5 A5 F#5 D5 F#5 A5 F#5 C5 E5 A5 E5 B4 D#5 F#5 D#5' },
        { drums: '..h.s.h...h.s.hh', vol: 0.7, min: 0.45 }] },
      night: { bpm: 128, layers: [
        { wave: 'sawtooth', vol: 0.065, notes: 'C2 . C3 C2 . C3 C2 . Eb2 . Eb3 Eb2 . Eb3 F2 . Ab1 . Ab2 Ab1 . Ab2 Ab1 . Bb1 . Bb2 Bb1 . Bb2 G2 .' },
        { drums: 'k..hk..hk..hk.hh', vol: 0.8 }, { drums: '....s.......s..s', vol: 0.7 },
        { wave: 'pulse', vol: 0.032, echo: true, notes: 'G4 - - C5 - - Eb5 - D5 - C5 - Bb4 - - - C5 - - . G4 - - . F4 - Eb4 - F4 - G4 - Ab4 - - C5 - - Eb5 - F5 - Eb5 - D5 - - - Bb4 - - . . . . . . . . . . . . .' },
        { wave: 'square', vol: 0.014, min: 0.35, notes: 'C6 G5 Eb5 G5 C6 G5 Eb5 G5 Bb5 G5 Eb5 G5 Bb5 G5 Eb5 G5 Ab5 Eb5 C5 Eb5 Ab5 Eb5 C5 Eb5 Bb5 F5 D5 F5 Bb5 F5 D5 F5' }] },
      boss: { bpm: 144, layers: [
        { wave: 'sawtooth', vol: 0.09, notes: 'D2 . . D2 . . D2 . D2 . Eb2 . D2 . C2 . D2 . . D2 . . D2 . Ab2 . G2 . F2 . Eb2 .' },
        { drums: 'k.k.s.k.k.k.s.sk', vol: 0.95 },
        { wave: 'square', vol: 0.026, echo: true, notes: 'D4 - - - Ab4 - - - G4 - - - Eb4 - - - D4 - - - . . . . F4 - Eb4 - D4 - C4 - D4 - - - Ab4 - - - A4 - - - Bb4 - - - Ab4 - - - G4 - - - . . . . . . . .' },
        { wave: 'pulse', vol: 0.02, min: 0.4, notes: 'D5 Ab5 D5 G5 D5 F5 D5 Eb5' }] }
    },

    init(g) {
      if (!drawn) {
        Object.keys(KIND).forEach((k) => g.sprites.define('bike-' + k, { pal: { c: KIND[k].color, C: KIND[k].light, W: '#ffffff', k: '#26324c', w: '#ffffff' }, frames: BIKE, mirror: true, scale: 2.2 }));
        g.sprites.define('drone', { pal: { y: '#a8ffe8', k: '#1c3a40', g: '#3ff0c0', w: '#ffffff', s: '#7fb8b0' }, frames: DRONE, mirror: true, scale: 2 });
        drawn = true;
      }
      Object.assign(g.state, { clock: 0, tank: 1, streak: 0, mult: 1, multT: 0, grindPts: 0, sizzle: 0, turned: -1, tick: 0, nextLife: 20000 });
      g.setLives(3); g.setLevel(1);
      startRound(g);
      if (g.demo) { g.state.t = 0.5; g.state.banner.t = 0.5; }
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.t -= dt;
      S.banner.t = Math.max(0, S.banner.t - dt); S.chill = Math.max(0, S.chill - dt);
      S.fades = S.fades.filter((f) => (f.t += dt) < 0.5);
      hands(g, S, dt);
      if (S.phase === 'count') { if (S.t <= 0) { S.phase = 'race'; g.audio.play('start'); } } else if (S.phase === 'race') {
        S.live += dt;
        S.tick += dt; if (S.tick >= 1) { S.tick -= 1; g.addScore(10); }
        for (const r of S.riders) advance(g, S, r, dt);
        if (S.phase === 'race') updateFloor(g, S, dt);
        if (S.phase === 'race') besideWall(g, S, dt);
        if (S.phase === 'race' && S.boss) updateBoss(g, S, dt);
        if (S.phase === 'race' && !S.boss && S.riders.every((r) => r.id === 1 || !r.alive)) win(g, S);
      } else if (S.t <= 0) {
        if (S.phase === 'won') { g.setLevel(g.level + 1); startRound(g); } else {
          g.setLives(g.lives - 1);
          if (g.lives <= 0) { S.t = 0.5; g.gameOver(); } else if (S.boss) reseat(g, S); else startRound(g);
        }
      }
      if (g.score >= S.nextLife) { S.nextLife += 40000; g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(400, 300, 'EXTRA BIKE', { color: LIME, size: 13, life: 1.6 }); }
      g.music.danger(S.live * 0.012 + S.riders.filter((r) => r.alive).length * 0.06 + (S.boss ? S.boss.phase * 0.18 : 0) + (S.grind > 0.3 ? 0.15 : 0) + (S.boosting ? 0.15 : 0));
    },

    render: render,
    autopilot: autopilot
  });
})();

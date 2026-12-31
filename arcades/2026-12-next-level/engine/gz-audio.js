/*!
 * engine/gz-audio.js (v4)
 * GZ.Audio: synthesized effects with stereo placement.
 * GZ.Music: a small step sequencer. Songs are data; tempo and layers follow
 * the game's danger level. No audio files anywhere.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  let ctx = null, master, sfxBus, musicBus, echo, noiseBuf, pulseWave;
  let muted = false, vol = { music: 0.6, sfx: 0.8 }, demo = false;

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || ctx) return;
    ctx = new AC();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 5;
    master = ctx.createGain(); sfxBus = ctx.createGain(); musicBus = ctx.createGain();
    sfxBus.connect(master); musicBus.connect(master); master.connect(squash); squash.connect(ctx.destination);
    // One shared slap-back echo gives music layers some room.
    echo = ctx.createDelay(1); echo.delayTime.value = 0.23;
    const fb = ctx.createGain(); fb.gain.value = 0.3;
    echo.connect(fb); fb.connect(echo); echo.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const re = new Float32Array(24), im = new Float32Array(24); // 25% duty pulse
    for (let n = 1; n < 24; n++) re[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * 0.25);
    pulseWave = ctx.createPeriodicWave(re, im);
    levels();
  }
  function levels() {
    if (!ctx) return;
    master.gain.value = muted ? 0 : 1;
    sfxBus.gain.value = vol.sfx; musicBus.gain.value = vol.music;
  }
  function unlock() {
    build();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(out, wave, f, t, dur, v, to) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (wave === 'pulse') o.setPeriodicWave(pulseWave); else o.type = wave;
    o.frequency.setValueAtTime(Math.max(1, f), t);
    if (to && to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03);
  }
  function hiss(out, t, dur, v, freq, type) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type || 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random() * 0.4, dur + 0.03);
  }

  // Sounds are lists of notes. Tone: [wave, freq, toFreq, start, dur, vol].
  // Noise: ['noise', filterFreq, filterType, start, dur, vol].
  const arp = (w, fs, gap, d, v) => fs.map((f, i) => [w, f, f, i * gap, d, v]);
  const SOUNDS = {
    shoot: [['pulse', 1100, 280, 0, 0.1, 0.13]],
    laser: [['sawtooth', 1500, 180, 0, 0.16, 0.1]],
    hit: [['square', 220, 90, 0, 0.08, 0.16], ['noise', 2200, 'lowpass', 0, 0.06, 0.1]],
    bounce: [['triangle', 260, 520, 0, 0.08, 0.22]],
    explode: [['noise', 1100, 'lowpass', 0, 0.35, 0.34], ['sine', 150, 40, 0, 0.3, 0.26]],
    bigExplode: [['noise', 750, 'lowpass', 0, 0.8, 0.45], ['noise', 320, 'lowpass', 0.06, 0.7, 0.35], ['sine', 95, 26, 0, 0.8, 0.4]],
    pickup: [['sine', 660, 1320, 0, 0.12, 0.2]],
    powerup: arp('pulse', [523, 659, 784, 1046], 0.06, 0.13, 0.13),
    jump: [['sine', 300, 520, 0, 0.18, 0.2]],
    move: [['square', 150, 150, 0, 0.03, 0.045]],
    die: [['sawtooth', 420, 45, 0, 0.7, 0.24], ['noise', 600, 'lowpass', 0, 0.6, 0.25]],
    levelup: arp('triangle', [523, 659, 784, 1046], 0.09, 0.18, 0.2),
    warp: [['sine', 180, 920, 0, 0.4, 0.18], ['sawtooth', 90, 460, 0, 0.4, 0.07]],
    start: arp('pulse', [392, 523, 784], 0.08, 0.14, 0.13),
    pause: [['triangle', 440, 300, 0, 0.1, 0.16]],
    resume: [['triangle', 330, 440, 0, 0.1, 0.16]],
    gameover: arp('sawtooth', [392, 330, 262, 196], 0.16, 0.26, 0.15),
    highscore: arp('pulse', [523, 659, 784, 1046, 1318, 1568], 0.07, 0.2, 0.14),
    medal: arp('triangle', [784, 988, 1175, 1568], 0.07, 0.25, 0.18),
    coin: [['square', 988, 988, 0, 0.06, 0.14], ['square', 1318, 1318, 0.06, 0.18, 0.16]],
    click: [['square', 600, 600, 0, 0.04, 0.07]],
    alarm: [['square', 620, 620, 0, 0.16, 0.1], ['square', 460, 460, 0.18, 0.16, 0.1]]
  };

  GZ.Audio = {
    init(s) {
      muted = s.muted; vol = { music: s.music, sfx: s.sfx };
      ['pointerdown', 'pointerup', 'keydown'].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    },
    /** play('explode', {x: 640, rate: 1.1}): x places it left-to-right on screen. */
    play(name, o) {
      const notes = SOUNDS[name];
      if (!ctx || muted || demo || !notes || ctx.state !== 'running') return;
      o = o || {};
      const k = o.rate || 1, v = o.vol != null ? o.vol : 1, t0 = ctx.currentTime;
      let out = sfxBus;
      if (o.x != null && ctx.createStereoPanner) {
        out = ctx.createStereoPanner();
        out.pan.value = Math.max(-0.8, Math.min(0.8, (o.x / 400 - 1) * 0.8));
        out.connect(sfxBus);
      }
      notes.forEach((n) => {
        if (n[0] === 'noise') hiss(out, t0 + n[3], n[4], n[5] * v, n[1] * k, n[2]);
        else tone(out, n[0], n[1] * k, t0 + n[3], n[4], n[5] * v, n[2] * k);
      });
    },
    get muted() { return muted; },
    setMuted(on) { muted = on; levels(); },
    setVolume(which, v) { vol[which] = v; levels(); },
    _addSounds(s) { Object.assign(SOUNDS, s || {}); },
    _setDemo(on) { demo = on; }
  };

  // ---- music --------------------------------------------------------------
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) { // 'A2', 'F#3', 'Bb2'
    const m = /^([A-G])([#b]?)(\d)$/.exec(n);
    if (!m) return 0;
    return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12);
  }
  function compile(song) {
    return {
      bpm: song.bpm,
      layers: song.layers.map((l) => {
        if (l.drums) return { drums: l.drums.replace(/\s/g, ''), vol: l.vol || 1, min: l.min || 0 };
        const tok = l.notes.trim().split(/\s+/);
        const steps = tok.map((n, i) => {
          if (n === '.' || n === '-') return null;
          let len = 1;
          while (tok[i + len] === '-') len++;
          return { f: freq(n), len: len };
        });
        return { steps: steps, wave: l.wave || 'pulse', vol: l.vol || 0.06, min: l.min || 0, echo: !!l.echo, hold: l.hold || 0.9 };
      })
    };
  }
  let songs = {}, song = null, name = '', step = 0, next = 0, paused = false, danger = 0, want = 0;

  GZ.Music = {
    /** Start a song from the game's music table. Same song again: no restart. */
    play(id) {
      if (demo || name === id || !songs[id]) return;
      song = songs[id]; name = id; step = 0; next = 0;
    },
    stop() { song = null; name = ''; want = danger = 0; },
    /** 0 calm .. 1 frantic. Raises tempo and brings in layers with min <= danger. */
    danger(v) { want = Math.max(0, Math.min(1, v)); },
    _load(table) { songs = {}; Object.keys(table || {}).forEach((k) => { songs[k] = compile(table[k]); }); },
    _pause(on) { paused = on; },
    _tick(dt) {
      danger += (want - danger) * Math.min(1, dt * 1.5);
      if (!song || paused || !ctx || ctx.state !== 'running') { next = 0; return; }
      const now = ctx.currentTime;
      if (next < now - 0.1) next = now + 0.04;
      while (next < now + 0.12) {
        const sd = 15 / song.bpm / (1 + 0.32 * danger);
        for (const l of song.layers) {
          if (l.min > danger + 0.001) continue;
          if (l.drums) {
            const c = l.drums[step % l.drums.length];
            if (c === 'k') tone(musicBus, 'sine', 150, next, 0.14, 0.5 * l.vol, 42);
            else if (c === 's') { hiss(musicBus, next, 0.12, 0.2 * l.vol, 1800, 'highpass'); tone(musicBus, 'triangle', 210, next, 0.08, 0.16 * l.vol, 120); }
            else if (c === 'h') hiss(musicBus, next, 0.035, 0.09 * l.vol, 7000, 'highpass');
            continue;
          }
          const n = l.steps[step % l.steps.length];
          if (!n) continue;
          tone(musicBus, l.wave, n.f, next, sd * n.len * l.hold, l.vol);
          if (l.echo) tone(echo, l.wave, n.f, next, sd * n.len * l.hold, l.vol * 0.35);
        }
        next += sd; step++;
      }
    }
  };
})();

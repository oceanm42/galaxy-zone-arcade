/*!
 * engine/gz-core.js (v4)
 * GZ.boot(): the loop, the state machine, modes, seeded randomness, demo play,
 * medals and score entry. Loaded last of the engine files, before game.js.
 *
 *   ready (demo plays behind the menu) -> playing <-> paused
 *   playing -> entry (made the top 10) -> gameover -> playing | ready
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  const STEP = 1 / 60, MAX_FRAME = 0.1;
  const MODES = ['classic', 'remix', 'daily'];
  const IDLE_HIDE = 9;       // seconds before the menu steps aside for the demo
  const LOCKOUT = 0.8;       // ignore mashed buttons right after a run ends

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function stream(seed) { // mulberry32
    let a = hash(seed);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  GZ.boot = function (config) {
    const slug = document.body.dataset.gzSlug || config.slug;
    const info = (window.GZ_MANIFEST || []).find((m) => m.slug === slug) || { slug: slug, title: slug, accent: '#00f0ff', medals: [] };
    const medals = info.medals || [];
    const Store = GZ.Store, Input = GZ.Input, Audio = GZ.Audio, Music = GZ.Music, FX = GZ.FX, Shell = GZ.Shell;
    const settings = Store.settings();

    const ctx = Shell.mount(info, config, {
      mode: (m) => { if (ses.phase === 'ready') setMode(m); },
      start: start, resume: resume, menu: toMenu, pause: () => { if (ses.phase === 'playing') pause(); },
      confirm: () => { if (ses.phase === 'entry') saveEntry(); },
      letter: (i, d) => spin(i, d),
      settingsOpen: () => { if (ses.phase === 'playing') pause(); modal = true; Input._suspend(true); },
      settingsClosed: () => { modal = false; Input._suspend(false); if (ses.phase === 'ready' || ses.phase === 'paused') paint(); }
    });
    Input.attach(Shell.surface);
    Input.loadKeys(settings.keys);
    Input.setRumble(settings.rumble);
    Audio.init(settings);
    Audio._addSounds(config.sounds);
    Music._load(config.music);
    GZ.Video.set(settings.picture);
    Shell.setMuted(settings.muted);

    const ses = { phase: 'ready', demo: true, mode: 'classic', date: Store.today(), seed: '', score: 0, lives: 0, level: 1, time: 0, streams: {} };
    let modal = false, idle = 0, menuHidden = false, demoOver = 0, lock = 0;
    let botState = {}, entry = null, lastRank = -1, scoreMedalAt = -1, hudKey = '';

    const g = {
      width: 800, height: 600, state: {},
      get time() { return ses.time; },
      get phase() { return ses.phase === 'entry' ? 'gameover' : ses.demo && !GZ.reducedMotion() ? 'playing' : ses.phase; },
      get demo() { return ses.demo; },
      /** 'classic' or 'remix': which rules to run. Daily is remix with a fixed seed. */
      get rules() { return ses.mode === 'classic' ? 'classic' : 'remix'; },
      get mode() { return ses.mode; },
      get score() { return ses.score; }, get lives() { return ses.lives; }, get level() { return ses.level; },
      addScore(n) { ses.score += n; },
      setLives(n) { ses.lives = n; }, setLevel(n) { ses.level = n; },
      /** Named random stream: same Daily seed + same label = same numbers for
       *  everyone, no matter how they played before asking. */
      rng(label) { return ses.streams[label] || (ses.streams[label] = stream(ses.seed + '|' + label)); },
      medal(id) { award(id); },
      gameOver: over,
      input: Input, audio: Audio, music: Music, fx: FX, draw: GZ.Draw, sprites: GZ.Sprites
    };

    function award(id) {
      if (ses.demo) return;
      const m = medals.find((x) => x.id === id);
      if (m && Store.award(slug, id)) { Audio.play('medal'); Shell.toast(m); }
    }
    function best() { return Store.best(slug, ses.mode, ses.date); }

    function reset(demo) {
      ses.demo = demo;
      ses.score = 0; ses.lives = 0; ses.level = 1; ses.time = 0; ses.streams = {};
      ses.date = Store.today();
      ses.seed = ses.mode === 'daily' && !demo ? 'daily|' + ses.date + '|' + slug : String(Math.random());
      scoreMedalAt = -1; demoOver = 0; botState = {};
      Audio._setDemo(demo); FX._setDemo(demo); FX._reset(); Input._setBot(null);
      Music.stop(); Music._pause(false);
      g.state = {};
      config.init(g);
    }

    function paint() {
      Shell.phase(ses.phase, {
        mode: ses.mode, date: ses.date, table: Store.table(slug, ses.mode, ses.date),
        medals: medals, won: Store.medals(slug), rank: lastRank, score: ses.score, entry: entry
      });
      Shell.menuHidden(menuHidden);
    }
    function blip() { Audio._setDemo(false); Audio.play('click'); Audio._setDemo(ses.demo); }
    function setMode(m) {
      ses.mode = m; idle = 0;
      blip();
      Shell.setMode(m);
      reset(true); paint();
    }
    function toMenu() {
      ses.phase = 'ready'; idle = 0; menuHidden = false;
      reset(true); paint();
    }
    function start() {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      ses.phase = 'playing'; lastRank = -1; entry = null; menuHidden = false;
      reset(false);
      Input._clearEdges();
      Store.recordPlay(slug);
      Audio.play('start');
      paint();
    }
    function pause() { ses.phase = 'paused'; Music._pause(true); Audio.play('pause'); paint(); }
    function resume() { ses.phase = 'playing'; Input._clearEdges(); Music._pause(false); Audio.play('resume'); paint(); }
    function over() {
      if (ses.demo) { if (!demoOver) demoOver = 2.5; return; }
      if (ses.phase !== 'playing') return;
      Music.stop(); lock = LOCKOUT;
      if (Store.qualifies(slug, ses.mode, ses.date, ses.score)) {
        ses.phase = 'entry';
        entry = { name: Store.initials().split(''), at: 0 };
        Audio.play(ses.score > best() ? 'highscore' : 'levelup');
      } else { ses.phase = 'gameover'; Audio.play('gameover'); }
      paint();
    }
    function spin(i, d) {
      if (!entry) return;
      entry.at = i;
      entry.name[i] = String.fromCharCode(65 + (entry.name[i].charCodeAt(0) - 65 + d + 26) % 26);
      Audio.play('click'); Shell.entry(entry);
    }
    function saveEntry() {
      const name = entry.name.join('');
      Store.setInitials(name);
      lastRank = Store.add(slug, ses.mode, ses.date, name, ses.score);
      entry = null; ses.phase = 'gameover'; idle = 0;
      Audio.play('coin');
      paint();
    }

    function meta(dt) {
      if (lock > 0) { lock -= dt; if (lock > 0) { Input._clearEdges(); return; } }
      if (Input._takeKey('KeyM') && ses.phase !== 'entry') Shell.toggleMute();
      const p = ses.phase;
      if (p === 'playing') {
        if (Input._takeKey('KeyP') || Input._takeKey('Escape') || Input._takeStart()) pause();
        return;
      }
      if (p === 'entry') {
        const t = Input._takeTyped();
        if (t === 'BACK') { entry.at = Math.max(0, entry.at - 1); Shell.entry(entry); }
        else if (t) { entry.name[entry.at] = t; entry.at = Math.min(2, entry.at + 1); Shell.entry(entry); }
        if (Input._takeAct('up')) spin(entry.at, 1);
        if (Input._takeAct('down')) spin(entry.at, -1);
        if (Input._takeAct('left')) { entry.at = Math.max(0, entry.at - 1); Shell.entry(entry); }
        if (Input._takeAct('right')) { entry.at = Math.min(2, entry.at + 1); Shell.entry(entry); }
        const pad = Input._takeAct('a');
        if (Input._takeKey('Enter') || Input._takeKey('Space') || Input._takeStart()) saveEntry();
        else if (pad) { if (entry.at < 2) { entry.at++; Shell.entry(entry); } else saveEntry(); }
        Input._clearEdges();
        return;
      }
      idle += dt;
      const step = (Input._takeAct('down', true) ? 1 : 0) - (Input._takeAct('up', true) ? 1 : 0);
      const side = p === 'ready' ? 0 : (Input._takeAct('right', true) ? 1 : 0) - (Input._takeAct('left', true) ? 1 : 0);
      if (step || side) { idle = 0; if (!menuHidden && Shell.move(step || side)) blip(); }
      // Space/Enter press a highlighted button natively; the gamepad needs a hand.
      if (Shell.selected() && Input._takeAct('a')) { Shell.selected().click(); return; }
      const go = Input._takeKey('Space') || Input._takeKey('Enter') || Input._takeStart() || Input._takeAct('a') || Input._takeTap();
      const esc = Input._takeKey('Escape') || Input._takeAct('b');
      if (p === 'ready') {
        const dir = (Input._takeAct('right', true) ? 1 : 0) - (Input._takeAct('left', true) ? 1 : 0);
        if (go) return start();
        if (esc) { window.location.href = '../../index.html'; return; }
        if (dir) setMode(MODES[(MODES.indexOf(ses.mode) + dir + 3) % 3]);
        if (Input._takeAny()) { idle = 0; if (menuHidden) { menuHidden = false; Shell.menuHidden(false); } }
        if (idle > IDLE_HIDE && !menuHidden && !GZ.reducedMotion()) { menuHidden = true; Shell.menuHidden(true); }
      } else if (p === 'paused') {
        if (go) return resume();
        if (Input._takeKey('KeyR')) return start();
        if (esc) return toMenu();
      } else {
        if (go) return start();
        if (esc || idle > 30) return toMenu();
      }
      Input._clearEdges();
    }

    function settingsPad() {
      ['up', 'down', 'left', 'right', 'a', 'b'].forEach((a) => { if (Input._takeAct(a)) Shell.settingsAct(a); });
      if (Input._takeStart()) Shell.settingsAct('b');
    }

    function simulate(dt) {
      let left = dt - FX._takeStop(dt), first = true;
      while (left > 1e-6 && (ses.demo ? ses.phase === 'ready' : ses.phase === 'playing')) {
        const s = Math.min(left, STEP);
        if (ses.demo) {
          const next = {};
          config.autopilot(g, next);
          Input._setBot(next);
        } else Input._beginStep(first);
        config.update(g, s);
        FX._update(s);
        ses.time += s; left -= s; first = false;
      }
      if (ses.demo && demoOver > 0) { demoOver -= dt; if (demoOver <= 0) reset(true); }
    }

    document.addEventListener('visibilitychange', () => { if (document.hidden && ses.phase === 'playing') pause(); });

    let last = null;
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = last === null ? 0 : Math.max(0, Math.min(MAX_FRAME, (now - last) / 1000));
      last = now;
      Input._poll();
      if (!modal) meta(dt); else settingsPad();
      if (ses.phase === 'playing') simulate(dt);
      else if (ses.phase === 'ready' && config.autopilot && !GZ.reducedMotion()) simulate(dt);
      else FX._update(dt); // let the last explosion finish
      Music._tick(dt);

      if (!ses.demo && ses.score !== scoreMedalAt) {
        scoreMedalAt = ses.score;
        medals.forEach((m) => { if (m.score && ses.score >= m.score) award(m.id); });
      }
      const off = FX._offset();
      ctx.save();
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 800, 600);
      ctx.translate(off[0], off[1]);
      config.render(g, ctx);
      FX._render(ctx);
      ctx.restore();
      GZ.Video.present(dt);

      const shown = ses.demo ? [0, best(), 0, 0] : [ses.score, Math.max(best(), ses.score), ses.lives, ses.level];
      const key = shown.join();
      if (key !== hudKey) { hudKey = key; Shell.hud(shown, ses.demo); }
    }

    reset(true);
    Shell.setMode(ses.mode);
    paint();
    requestAnimationFrame(frame);
  };
})();

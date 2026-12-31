/*!
 * engine/gz-shell.js (v4)
 * GZ.Shell: every bit of page around the game. Nav, cabinet, menus, score
 * entry, medals, settings and touch pads. Only gz-core.js talks to this.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  const MODE_NAMES = { classic: 'CLASSIC', remix: 'REMIX', daily: 'DAILY' };
  const DAILY_BLURB = 'Remix rules. Everybody gets the same run today.';
  const ui = {};
  let info, config, on, mode = 'classic', toasts = [], toastBusy = false;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function add(parent) { for (let i = 1; i < arguments.length; i++) parent.appendChild(arguments[i]); return parent; }
  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', (e) => { if (e.detail > 0) b.blur(); fn(e); });
    return b;
  }
  const forMode = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[mode === 'classic' ? 'classic' : 'remix'] : v);

  /** controlsHelp rows are [action(s), description, 'remix'?]. Labels follow the player's own bindings. */
  function helpRows() {
    return (config.controlsHelp || []).filter((r) => !r[2] || r[2] === mode || (r[2] === 'remix' && mode === 'daily'))
      .map((r) => [[].concat(r[0]).map((a) => (GZ.Input.ACTIONS.indexOf(a) >= 0 ? GZ.Input.label(a) : a)), r[1]]);
  }
  function helpItem(cls, r) {
    const row = el('span', cls);
    [].concat(r[0]).forEach((k) => add(row, el('kbd', 'gz-kbd', k)));
    return add(row, el('span', '', r[1]));
  }

  // ---- touch pads -----------------------------------------------------------
  // One pad per thumb. Sliding across it changes direction without lifting.
  function pad(cls, dirs, glyphs) {
    const p = el('div', 'gz-pad ' + cls);
    glyphs.forEach((gl, i) => add(p, el('span', 'gz-pad-' + dirs[i], gl)));
    const set = (d) => { dirs.forEach((x) => GZ.Input._hold(x, x === d)); p.dataset.dir = d || ''; };
    const aim = (e) => {
      const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      const horiz = dirs.length === 4 ? Math.abs(x) > Math.abs(y) : dirs[0] === 'left';
      set(horiz ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'));
    };
    p.addEventListener('pointerdown', (e) => { e.preventDefault(); p.setPointerCapture(e.pointerId); aim(e); });
    p.addEventListener('pointermove', (e) => { if (p.hasPointerCapture(e.pointerId)) aim(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => p.addEventListener(n, () => set(null)));
    return p;
  }
  function fire(action, label) {
    const b = el('div', 'gz-fire gz-fire-' + action, label);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); GZ.Input._hold(action, true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, () => { b.classList.remove('on'); GZ.Input._hold(action, false); }));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  }
  function buildTouch() {
    const layout = forMode(info.touchLayout) || 'lr-a', t = ui.touch;
    if (t.dataset.layout === layout) return;
    t.dataset.layout = layout; t.textContent = '';
    const left = el('div', 'gz-touch-left'), right = el('div', 'gz-touch-right');
    if (layout === 'swipe') add(left, el('p', 'gz-touch-hint', 'SWIPE TO STEER'));
    else if (layout === 'aim-tap') add(left, el('p', 'gz-touch-hint', 'TAP TO AIM & FIRE'));
    else {
      if (layout.indexOf('dpad') === 0) add(left, pad('gz-pad-4', ['left', 'right', 'up', 'down'], ['◀', '▶', '▲', '▼']));
      else if (layout === 'ud-a') add(left, pad('gz-pad-ud', ['up', 'down'], ['▲', '▼']));
      else add(left, pad('gz-pad-lr', ['left', 'right'], ['◀', '▶']));
      if (layout.indexOf('-ud') > 0) add(right, pad('gz-pad-ud', ['up', 'down'], ['▲', '▼']));
      if (/-ab$/.test(layout)) add(right, fire('b', 'B'));
      if (layout !== 'dpad') add(right, fire('a', 'A'));
    }
    add(t, left, right);
  }
  function wireSwipe(surface) {
    let from = null;
    surface.addEventListener('pointerdown', (e) => { from = forMode(info.touchLayout) === 'swipe' ? [e.clientX, e.clientY] : null; });
    surface.addEventListener('pointermove', (e) => { // fires mid-swipe, so turns feel instant
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      GZ.Input._pulse(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      from = [e.clientX, e.clientY];
    });
  }

  // ---- settings ---------------------------------------------------------------
  function buildSettings() {
    const d = el('dialog', 'gz-settings');
    d.setAttribute('aria-label', 'Settings');
    let waiting = null;
    ui.settingsAct = act;
    const save = (k, v) => GZ.Store.set(k, v);

    function slider(label, key) {
      const row = el('label', 'gz-set-row', label), i = el('input');
      i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.dataset.key = key; i.value = GZ.Store.settings()[key];
      i.addEventListener('input', () => { GZ.Audio.setVolume(key, +i.value); save(key, +i.value); });
      return add(row, i);
    }
    function draw() {
      const s = GZ.Store.settings();
      d.textContent = ''; waiting = null;
      add(d, el('h2', '', 'SETTINGS'), slider('MUSIC', 'music'), slider('EFFECTS', 'sfx'));

      const pic = el('label', 'gz-set-row', 'PICTURE'), sel = el('select');
      [['crt', 'CRT TUBE'], ['glow', 'GLOW ONLY'], ['plain', 'PLAIN']].forEach((o) => { const x = el('option', '', o[1]); x.value = o[0]; add(sel, x); });
      sel.value = GZ.Video.available ? s.picture : 'plain';
      sel.disabled = !GZ.Video.available;
      sel.addEventListener('change', () => { GZ.Video.set(sel.value); save('picture', sel.value); });
      add(d, add(pic, sel));

      const rum = el('label', 'gz-set-row', 'RUMBLE'), box = el('input');
      box.type = 'checkbox'; box.checked = s.rumble;
      box.addEventListener('change', () => { GZ.Input.setRumble(box.checked); save('rumble', box.checked); });
      add(d, add(rum, box));

      const keys = el('div', 'gz-set-keys'), msg = el('p', 'gz-set-msg', 'To change a key: pick it, then press the new one.');
      msg.setAttribute('role', 'status');
      GZ.Input.ACTIONS.forEach((a) => {
        const b = button('gz-btn', GZ.Input.label(a), () => {
          waiting = { action: a, button: b };
          b.textContent = 'PRESS A KEY'; b.focus();
        });
        b.setAttribute('aria-label', 'Change key for ' + a);
        add(keys, add(el('div', 'gz-set-row'), el('span', '', a.length === 1 ? 'BUTTON ' + a.toUpperCase() : a.toUpperCase()), b));
      });
      ui.keyMsg = msg;
      add(d, keys, msg, add(el('div', 'gz-row'),
        button('gz-btn', 'RESET KEYS', () => { GZ.Input.loadKeys(null); save('keys', null); draw(); d.querySelector('.gz-row button').focus(); }),
        button('gz-btn gz-btn-main', 'DONE', () => d.close())));
    }
    /** One control, one stop: up/down walk the list, left/right change the value. */
    function act(a) {
      const items = Array.from(d.querySelectorAll('input, select, button')).filter((x) => !x.disabled), f = document.activeElement;
      if (waiting) { if (a === 'b') { const i = items.indexOf(waiting.button); draw(); d.querySelectorAll('input, select, button')[i].focus(); } return; }
      if (a === 'b') return d.close();
      const at = items.indexOf(f), side = a === 'right' ? 1 : a === 'left' ? -1 : 0;
      const go = (n) => items[(at < 0 ? 0 : at + n + items.length) % items.length].focus();
      if (a === 'up' || a === 'down') return go(a === 'down' ? 1 : -1);
      if (at < 0) return;
      if (f.type === 'range') { if (side) { f.value = +f.value + side * 0.05; f.dispatchEvent(new Event('input')); if (f.dataset.key === 'sfx') GZ.Audio.play('coin'); } } else if (f.tagName === 'SELECT') {
        f.selectedIndex = (f.selectedIndex + (side || 1) + f.options.length) % f.options.length; f.dispatchEvent(new Event('change'));
      } else if (f.type === 'checkbox' || a === 'a') f.click();
      else if (f.parentNode.className === 'gz-row') go(side);
    }
    d.addEventListener('keydown', (e) => {
      if (!waiting) {
        const a = GZ.Input.actionFor(e.code);
        // Space and Enter keep their normal job; everything else drives the list.
        if (GZ.Input.ACTIONS.indexOf(a) < 0 || a === 'a' || a === 'b' || e.metaKey || e.ctrlKey) return;
        e.preventDefault(); act(a);
        return;
      }
      e.preventDefault(); e.stopPropagation();
      const w = waiting; waiting = null;
      if (e.code !== 'Escape') {
        const err = GZ.Input.rebind(w.action, e.code);
        if (!err) save('keys', GZ.Input.keys());
        draw();
        if (err) ui.keyMsg.textContent = err;
        d.querySelectorAll('.gz-set-keys button')[GZ.Input.ACTIONS.indexOf(w.action)].focus();
      } else { draw(); d.querySelectorAll('.gz-set-keys button')[GZ.Input.ACTIONS.indexOf(w.action)].focus(); }
    });
    // Escape while picking a key cancels the pick, not the whole panel.
    d.addEventListener('cancel', (e) => { if (waiting) e.preventDefault(); });
    d.addEventListener('close', () => { on.settingsClosed(); renderFooter(); });
    ui.openSettings = () => { on.settingsOpen(); draw(); d.showModal(); };
    return d;
  }
  function renderFooter() {
    ui.footer.textContent = '';
    helpRows().concat([['P', 'Pause'], ['M', 'Mute']]).forEach((r) =>
      add(ui.footer, helpItem('gz-control-item', r)));
  }

  // ---- panels -------------------------------------------------------------------
  function table(rows, mine, empty) {
    if (!rows.length) return el('p', 'gz-empty', empty);
    const o = el('ol', 'gz-table');
    rows.forEach((r, i) => add(o, add(el('li', i === mine ? 'me' : ''), el('span', '', String(i + 1)), el('span', '', r.n), el('span', '', r.s.toLocaleString('en-US')))));
    return o;
  }
  const blurb = () => (mode === 'daily' ? DAILY_BLURB : (info.modes || {})[mode] || '');

  const panels = {
    ready(p, d) {
      const tabs = el('div', 'gz-tabs');
      Object.keys(MODE_NAMES).forEach((m) => {
        const b = button('gz-tab', MODE_NAMES[m], () => on.mode(m));
        b.setAttribute('aria-pressed', String(m === d.mode));
        add(tabs, b);
      });
      const help = el('div', 'gz-overlay-controls');
      helpRows().forEach((r) => add(help, helpItem('gz-overlay-row', r)));
      const med = el('div', 'gz-medals');
      d.medals.forEach((m) => {
        const x = el('span', 'gz-medal' + (d.won[m.id] ? ' won' : ''), m.icon);
        x.title = m.name + ': ' + m.desc; x.setAttribute('role', 'img');
        x.setAttribute('aria-label', m.name + (d.won[m.id] ? ', earned. ' : ', not earned. ') + m.desc);
        add(med, x);
      });
      add(p, el('h2', 'gz-overlay-title', info.title), tabs, el('p', 'gz-blurb', blurb()), help,
        table(d.table.slice(0, 3), -1, d.mode === 'daily' ? 'NO SCORES YET TODAY' : 'NO SCORES YET. BE FIRST.'), med,
        add(el('div', 'gz-row'), button('gz-btn gz-btn-main gz-go', 'PRESS START', on.start), button('gz-btn', 'SETTINGS', ui.openSettings)));
    },
    paused(p) {
      add(p, el('h2', 'gz-overlay-title', 'PAUSED'),
        button('gz-btn gz-btn-main', 'RESUME (SPACE)', on.resume),
        button('gz-btn', 'RESTART (R)', on.start),
        button('gz-btn', 'SETTINGS', ui.openSettings),
        button('gz-btn', 'QUIT TO MENU (ESC)', on.menu));
    },
    entry(p, d) {
      const row = el('div', 'gz-entry');
      ui.letters = [0, 1, 2].map((i) => {
        const up = button('gz-spin', '▲', () => on.letter(i, 1)), dn = button('gz-spin', '▼', () => on.letter(i, -1)), l = el('b');
        up.setAttribute('aria-label', 'Letter ' + (i + 1) + ' up'); dn.setAttribute('aria-label', 'Letter ' + (i + 1) + ' down');
        add(row, add(el('div'), up, l, dn));
        return l;
      });
      add(p, el('h2', 'gz-overlay-title', 'YOU MADE THE BOARD'), el('p', 'gz-overlay-score', d.score.toLocaleString('en-US')),
        el('p', 'gz-blurb', 'Sign your work.'), row, button('gz-btn gz-btn-main', 'OK', on.confirm));
      Shell.entry(d.entry);
      Shell.announce('Game over. Score ' + d.score + '. Enter your initials.');
    },
    gameover(p, d) {
      add(p, el('h2', 'gz-overlay-title', d.rank === 0 ? 'NEW RECORD!' : 'GAME OVER'),
        el('p', 'gz-overlay-score', MODE_NAMES[d.mode] + '  ' + d.score.toLocaleString('en-US')),
        table(d.table, d.rank, 'NO SCORES YET'),
        add(el('div', 'gz-row'), button('gz-btn gz-btn-main', 'PLAY AGAIN', on.start), button('gz-btn', 'MENU', on.menu)));
      if (d.rank < 0) Shell.announce('Game over. Score ' + d.score + '.');
    }
  };

  function nextToast() {
    if (toastBusy || !toasts.length) return;
    toastBusy = true;
    const m = toasts.shift(), t = ui.toast;
    t.textContent = '';
    add(t, el('span', 'gz-medal won', m.icon), add(el('div'), el('strong', '', m.name), el('small', '', m.desc)));
    t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => { toastBusy = false; nextToast(); }, 400); }, 2600);
  }

  const ITEMS = '.gz-btn'; // mode tabs are left/right, so they are not stops
  let sel = -1;
  function focusItem() { const b = ui.panel.querySelectorAll(ITEMS)[sel]; if (b) b.focus(); }

  const Shell = GZ.Shell = {
    mount(gameInfo, gameConfig, handlers) {
      info = gameInfo; config = gameConfig; on = handlers;
      document.documentElement.style.setProperty('--gz-accent', info.accent);
      const root = document.getElementById('gz-root');

      const nav = el('nav', 'gz-nav'), back = el('a', 'gz-nav-back', '← Arcade'), how = el('a', 'gz-nav-link', 'How I Did It');
      nav.setAttribute('aria-label', 'Game navigation');
      back.href = '../../index.html'; how.href = 'how-i-did-it.html';
      ui.settings = buildSettings();
      ui.mute = button('gz-mute-btn', '🔊', () => Shell.toggleMute());
      const gear = button('gz-mute-btn', '⚙️', () => ui.openSettings());
      gear.setAttribute('aria-label', 'Settings');
      add(nav, back, el('span', 'gz-nav-title', ''), add(el('div', 'gz-nav-actions'), how, gear, ui.mute));

      const stage = el('div', 'gz-stage'), source = el('canvas', 'gz-canvas'), screen = el('canvas', 'gz-canvas');
      const surface = el('div', 'gz-surface');
      surface.setAttribute('role', 'img'); surface.setAttribute('aria-label', info.title + ' game screen');
      ui.overlay = el('div', 'gz-overlay'); ui.panel = el('div', 'gz-overlay-panel');
      ui.attract = el('div', 'gz-attract', 'PRESS START'); ui.toast = el('div', 'gz-toast');
      add(ui.overlay, ui.panel);
      const crt = el('div', 'gz-crt');
      const hold = button('gz-pause', 'II', () => on.pause());
      hold.setAttribute('aria-label', 'Pause');
      add(stage, source, screen, crt, surface, ui.attract, ui.overlay, ui.toast);

      const hud = el('div', 'gz-hud'), want = config.hud || [];
      ui.chips = [['SCORE', 1], ['HI', 1], ['LIVES', want.indexOf('lives') >= 0], [config.levelName || 'LEVEL', want.indexOf('level') >= 0]].map((c) => {
        if (!c[1]) return null;
        const v = el('span', 'gz-chip-value', '0');
        add(hud, add(el('div', 'gz-chip'), el('span', 'gz-chip-label', c[0]), v));
        return v;
      });
      add(hud, hold);
      ui.touch = el('div', 'gz-touch'); ui.footer = el('div', 'gz-controls-footer');
      ui.live = el('div', 'gz-sr-only'); ui.live.setAttribute('role', 'status');
      const cab = add(el('main', 'gz-cabinet'), add(el('div', 'gz-marquee'), el('span', 'gz-marquee-title', info.title)),
        add(el('div', 'gz-bezel'), stage), hud, ui.touch, ui.footer);
      root.textContent = '';
      add(root, nav, cab, ui.live, ui.settings);

      Shell.surface = surface;
      wireSwipe(surface);
      return GZ.Video.mount(stage, source, screen);
    },
    setMode(m) { mode = m; buildTouch(); renderFooter(); },
    phase(phase, d) {
      if (ui.overlay.dataset.phase !== phase) sel = -1;
      ui.panel.textContent = '';
      ui.overlay.hidden = phase === 'playing';
      ui.overlay.dataset.phase = phase;
      document.body.dataset.phase = phase;
      if (panels[phase]) panels[phase](ui.panel, d);
      if (sel >= 0) focusItem();
    },
    /** Walk the highlight through the panel's buttons. Starts from the main one. */
    move(n) {
      const items = ui.panel.querySelectorAll(ITEMS);
      if (!items.length) return false;
      sel = Shell.selected() ? Array.prototype.indexOf.call(items, document.activeElement) : 0;
      sel = (sel + n + items.length) % items.length;
      focusItem();
      return true;
    },
    selected() { const f = document.activeElement; return f && ui.panel.contains(f) && f.matches(ITEMS) ? f : null; },
    settingsAct(a) { ui.settingsAct(a); },
    menuHidden(hide) { ui.overlay.classList.toggle('gz-away', hide); ui.attract.classList.toggle('show', hide); },
    entry(e) { ui.letters.forEach((l, i) => { l.textContent = e.name[i]; l.className = i === e.at ? 'at' : ''; }); },
    hud(v, demo) { ui.chips.forEach((c, i) => { if (c) c.textContent = demo && i !== 1 ? '-' : v[i].toLocaleString('en-US'); }); },
    toggleMute() {
      const m = !GZ.Audio.muted;
      GZ.Audio.setMuted(m); GZ.Store.set('muted', m); Shell.setMuted(m);
    },
    setMuted(m) {
      ui.mute.textContent = m ? '🔇' : '🔊';
      ui.mute.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound');
    },
    toast(m) { toasts.push(m); nextToast(); Shell.announce('Medal earned: ' + m.name); },
    announce(t) { ui.live.textContent = t; }
  };
})();

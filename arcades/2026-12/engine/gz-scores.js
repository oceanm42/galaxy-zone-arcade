/*!
 * engine/gz-scores.js (v4)
 * GZ.Store: settings, initials, top-10 tables per game per mode, medals.
 * Everything lives under gza.v4.* so scores from older locations are never
 * touched. All storage access is guarded: private browsing just means
 * nothing persists.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  const K = { scores: 'gza.v4.scores', settings: 'gza.v4.settings', player: 'gza.v4.player' };
  const SIZE = 10;
  const DEFAULTS = { muted: false, music: 0.6, sfx: 0.8, picture: 'crt', rumble: true, keys: null };
  const mem = {}; // session fallback when storage is unavailable

  function read(key) {
    try {
      const v = JSON.parse(window.localStorage.getItem(key));
      if (v && typeof v === 'object') return v;
    } catch (e) { /* unavailable or corrupt */ }
    return mem[key] || {};
  }
  function write(key, v) {
    mem[key] = v;
    try { window.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* session only */ }
  }
  function cleanList(list) {
    return (Array.isArray(list) ? list : [])
      .filter((r) => r && typeof r.s === 'number' && typeof r.n === 'string').slice(0, SIZE);
  }

  GZ.Store = {
    /** Local calendar day, e.g. "2026-12-30". Names the Daily run. */
    today() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },

    /** Top-10 rows [{n: initials, s: score}]. Daily keeps only the given day. */
    table(slug, mode, date) {
      const game = read(K.scores)[slug] || {};
      if (mode === 'daily') return game.daily && game.daily.date === date ? cleanList(game.daily.list) : [];
      return cleanList(game[mode]);
    },
    best(slug, mode, date) {
      const t = this.table(slug, mode, date);
      return t.length ? t[0].s : 0;
    },
    qualifies(slug, mode, date, score) {
      if (score <= 0) return false;
      const t = this.table(slug, mode, date);
      return t.length < SIZE || score > t[t.length - 1].s;
    },
    /** Insert a score; returns its zero-based rank, or -1 if it missed. */
    add(slug, mode, date, name, score) {
      if (!this.qualifies(slug, mode, date, score)) return -1;
      const list = this.table(slug, mode, date);
      let rank = list.findIndex((r) => score > r.s);
      if (rank < 0) rank = list.length;
      list.splice(rank, 0, { n: name, s: score });
      list.length = Math.min(list.length, SIZE);
      const all = read(K.scores);
      const game = all[slug] = all[slug] || {};
      if (mode === 'daily') game.daily = { date: date, list: list };
      else game[mode] = list;
      write(K.scores, all);
      return rank;
    },

    settings() { return Object.assign({}, DEFAULTS, read(K.settings)); },
    set(name, value) {
      const s = read(K.settings);
      s[name] = value;
      write(K.settings, s);
    },

    initials() {
      const n = read(K.player).initials;
      return /^[A-Z]{3}$/.test(n) ? n : 'SAL';
    },
    setInitials(n) {
      const p = read(K.player); p.initials = n; write(K.player, p);
    },
    recordPlay(slug) {
      const p = read(K.player);
      p.plays = p.plays || {};
      p.plays[slug] = (p.plays[slug] || 0) + 1;
      write(K.player, p);
    },
    medals(slug) {
      const m = read(K.player).medals;
      return (m && m[slug]) || {};
    },
    /** Award once. Returns true only the first time. */
    award(slug, id) {
      const p = read(K.player);
      p.medals = p.medals || {};
      const mine = p.medals[slug] = p.medals[slug] || {};
      if (mine[id]) return false;
      mine[id] = 1;
      write(K.player, p);
      return true;
    }
  };
})();

/*!
 * engine/gz-fx.js (v4)
 * GZ.FX: pooled particles, shock rings, floating text, shake, flash, hit-stop.
 * GZ.Draw: canvas text, cached halos, cached off-screen layers.
 * GZ.Sprites: pixel art from strings, baked once, drawn as images.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  const FONT = "'Press Start 2P', 'Courier New', monospace";

  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  GZ.reducedMotion = () => !!(mq && mq.matches);

  function pool(n, make) { const a = []; for (let i = 0; i < n; i++) a.push(make()); a.next = 0; return a; }
  function take(p) { const o = p[p.next]; p.next = (p.next + 1) % p.length; return o; } // round robin steals the oldest
  const parts = pool(480, () => ({ life: 0 }));
  const rings = pool(24, () => ({ life: 0 }));
  const texts = pool(28, () => ({ life: 0 }));
  const shake = { mag: 0, dur: 1, left: 0 };
  const flash = { color: '#fff', dur: 1, left: 0 };
  let stop = 0, demo = false;

  GZ.FX = {
    burst(x, y, o) {
      o = o || {};
      let n = o.count != null ? o.count : 12;
      if (GZ.reducedMotion()) n = Math.max(2, Math.ceil(n * 0.3));
      const speed = o.speed || 140, life = o.life || 0.5, size = o.size || 3;
      const colors = Array.isArray(o.color) ? o.color : [o.color || '#eaf6ff'];
      for (let i = 0; i < n; i++) {
        const p = take(parts);
        const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread || 0.6) : Math.random() * Math.PI * 2;
        const s = speed * (0.25 + Math.random() * 0.75);
        p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
        p.life = p.max = life * (0.6 + Math.random() * 0.7);
        p.size = size * (0.6 + Math.random() * 0.7);
        p.color = colors[i % colors.length];
        p.streak = !!o.streak; p.g = o.gravity || 0;
      }
    },
    ring(x, y, o) {
      o = o || {};
      const r = take(rings);
      r.x = x; r.y = y; r.color = o.color || '#fff'; r.r = o.r || 60; r.w = o.width || 3;
      r.life = r.max = o.life || 0.4;
    },
    /** The full works: hot core, streaking sparks, debris and a shock ring. */
    explode(x, y, o) {
      o = o || {};
      const k = o.scale || 1, c = o.color || '#ff8a00';
      this.burst(x, y, { color: ['#fff', '#ffe600'], count: Math.round(8 * k), speed: 90 * k, life: 0.3, size: 5 * k });
      this.burst(x, y, { color: c, count: Math.round(14 * k), speed: 260 * k, life: 0.45, size: 2.5, streak: true });
      this.burst(x, y, { color: c, count: Math.round(8 * k), speed: 120, life: 0.8, size: 3, gravity: 90 });
      this.ring(x, y, { color: c, r: 42 * k, life: 0.3 + 0.1 * k });
    },
    text(x, y, str, o) {
      o = o || {};
      const t = take(texts);
      t.x = x; t.y = y; t.str = String(str); t.color = o.color || '#ffe600'; t.size = o.size || 10;
      t.life = t.max = o.life || 0.9;
    },
    shake(mag, dur) {
      mag = mag != null ? mag : 6; dur = dur != null ? dur : 0.3;
      GZ.Input.rumble(mag / 12, dur);
      if (GZ.reducedMotion() || demo) return;
      if (shake.left > 0 && shake.mag * shake.left / shake.dur > mag) return;
      shake.mag = mag; shake.dur = shake.left = dur;
    },
    flash(color, dur) {
      if (GZ.reducedMotion() || demo) return;
      flash.color = color || '#fff'; flash.dur = flash.left = dur != null ? dur : 0.12;
    },
    /** Freeze the action for a beat so a big hit lands. */
    hitstop(sec) { if (!demo) stop = Math.max(stop, Math.min(0.15, sec)); },

    _takeStop(dt) { const s = Math.min(stop, dt); stop -= s; return s; },
    _setDemo(on) { demo = on; },
    _update(dt) {
      const drag = Math.exp(-1.9 * dt);
      for (const p of parts) if (p.life > 0) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
      }
      for (const r of rings) if (r.life > 0) r.life -= dt;
      for (const t of texts) if (t.life > 0) { t.life -= dt; t.y -= 28 * dt; }
      if (shake.left > 0) shake.left -= dt;
      if (flash.left > 0) flash.left -= dt;
    },
    _render(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) if (p.life > 0) {
        ctx.globalAlpha = Math.min(1, p.life / p.max * 1.4);
        if (p.streak) {
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
      for (const r of rings) if (r.life > 0) {
        const k = 1 - r.life / r.max;
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - k) + 0.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 - (1 - k) * (1 - k)), 0, 7); ctx.stroke();
      }
      ctx.restore();
      for (const t of texts) if (t.life > 0) {
        ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
        GZ.Draw.text(ctx, t.str, t.x, t.y, { size: t.size, color: t.color, align: 'center' });
      }
      ctx.globalAlpha = 1;
      if (flash.left > 0) {
        ctx.globalAlpha = flash.left / flash.dur * 0.45;
        ctx.fillStyle = flash.color; ctx.fillRect(-20, -20, 840, 640);
        ctx.globalAlpha = 1;
      }
    },
    _offset() {
      if (shake.left <= 0) return [0, 0];
      const m = shake.mag * shake.left / shake.dur;
      return [(Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m];
    },
    _reset() {
      [parts, rings, texts].forEach((p) => p.forEach((o) => { o.life = 0; }));
      shake.left = flash.left = stop = 0;
    }
  };

  // ---- drawing helpers ----------------------------------------------------
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const halos = {}, layers = {};
  try { document.fonts.load('16px ' + FONT).catch(() => {}); } catch (e) { /* fallback font is fine */ }

  GZ.Draw = {
    text(ctx, str, x, y, o) {
      o = o || {};
      const size = o.size || 16, color = o.color || '#eaf6ff';
      ctx.save();
      ctx.font = size + 'px ' + FONT;
      ctx.textAlign = o.align || 'left';
      ctx.fillStyle = color;
      if (o.glow) { ctx.shadowColor = color; ctx.shadowBlur = size * 0.8; }
      ctx.fillText(str, x, y);
      ctx.restore();
    },
    /** Soft additive light. Cached, so far cheaper than shadowBlur. */
    halo(ctx, x, y, r, color, alpha) {
      let h = halos[color];
      if (!h) {
        h = halos[color] = canvas(64, 64);
        const c = h.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = 0.9; c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      }
      const op = ctx.globalCompositeOperation, al = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (alpha != null ? alpha : 0.5);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(h, x - r, y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = op; ctx.globalAlpha = al; ctx.imageSmoothingEnabled = sm;
    },
    /** Draw something expensive once, then reuse it. paint(ctx) runs on first use. */
    layer(name, w, h, paint) {
      if (!layers[name]) { layers[name] = canvas(w, h); paint(layers[name].getContext('2d')); }
      return layers[name];
    }
  };

  // ---- sprites ------------------------------------------------------------
  const book = {};
  GZ.Sprites = {
    /**
     * define('bee', { pal: {y: '#ff0'}, frames: [[rows...], ...], scale: 2, mirror: true })
     * Each row is a string, one character per pixel, '.' is clear. With
     * mirror:true rows hold the left half only.
     */
    define(name, d) {
      const frames = d.frames.map((rows) => {
        const full = d.mirror ? rows.map((r) => r + r.split('').reverse().join('')) : rows;
        const w = Math.max.apply(null, full.map((r) => r.length));
        const img = canvas(w, full.length), hot = canvas(w, full.length);
        const c = img.getContext('2d'), hc = hot.getContext('2d');
        hc.fillStyle = '#fff';
        full.forEach((row, y) => {
          for (let x = 0; x < row.length; x++) {
            const col = d.pal[row[x]];
            if (!col) continue;
            c.fillStyle = col; c.fillRect(x, y, 1, 1); hc.fillRect(x, y, 1, 1);
          }
        });
        return { img: img, hot: hot };
      });
      book[name] = { frames: frames, scale: d.scale || 2 };
    },
    /** Centered draw. o: {frame, rot, scale, alpha, hot} (hot = white flash). */
    draw(ctx, name, x, y, o) {
      const s = book[name];
      if (!s) return;
      o = o || {};
      const f = s.frames[(o.frame || 0) % s.frames.length], k = s.scale * (o.scale || 1);
      const w = f.img.width * k, h = f.img.height * k;
      ctx.save();
      ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      ctx.drawImage(o.hot ? f.hot : f.img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  };
})();

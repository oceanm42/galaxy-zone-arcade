/*!
 * engine/gz-video.js (v4)
 * GZ.Video: the picture tube. Games draw on an ordinary 2D canvas; when WebGL
 * is available that canvas becomes a texture and goes through phosphor
 * persistence -> two-level bloom -> CRT composite.
 *
 * Pictures: 'crt' (curve, scanlines, bloom), 'glow' (bloom only),
 * 'plain' (the 2D canvas itself, no WebGL). Any WebGL failure, including a
 * lost context, silently lands on 'plain'.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};
  const MAX_W = 1600;
  const CURVE = 0.028;

  const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  const HEAD = 'precision mediump float; varying vec2 v;';
  const FRAG = {
    // Bright areas, held for a moment like slow phosphor.
    persist: HEAD + 'uniform sampler2D src, prev; uniform vec2 px; uniform float decay;' +
      'void main(){ vec3 c = (texture2D(src, v + px * vec2(-1., -1.)).rgb + texture2D(src, v + px * vec2(1., -1.)).rgb' +
      ' + texture2D(src, v + px * vec2(-1., 1.)).rgb + texture2D(src, v + px * vec2(1., 1.)).rgb) * .25;' +
      'float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.18, .75, l);' +
      'vec3 o = texture2D(prev, v).rgb * decay - .006; gl_FragColor = vec4(max(c, o), 1.); }',
    blur: HEAD + 'uniform sampler2D src; uniform vec2 dir;' +
      'void main(){ vec3 c = texture2D(src, v).rgb * .227;' +
      'c += (texture2D(src, v + dir * 1.385).rgb + texture2D(src, v - dir * 1.385).rgb) * .316;' +
      'c += (texture2D(src, v + dir * 3.231).rgb + texture2D(src, v - dir * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }',
    tube: HEAD + 'uniform sampler2D src, near, far; uniform float crt, lines, mask;' +
      'void main(){ vec2 q = v; if (crt > .5) { vec2 c = v * 2. - 1.; c *= 1. + ' + CURVE.toFixed(3) + ' * c.yx * c.yx; q = c * .5 + .5; }' +
      'vec3 c = texture2D(src, q).rgb;' +
      'if (crt > .5) { vec2 off = (q - .5) * .0022; c.r = texture2D(src, q + off).r; c.b = texture2D(src, q - off).b; }' +
      'c += texture2D(near, q).rgb * .55 + texture2D(far, q).rgb * .6;' +
      'if (crt > .5) { float s = .5 + .5 * cos(q.y * lines * 6.28318);' +
      'float l = clamp(dot(c, vec3(.33)), 0., 1.); c *= mix(mix(.72, .92, l), 1.06, s);' +
      'if (mask > .5) { float m = mod(gl_FragCoord.x, 3.); c *= vec3(m < 1. ? 1.07 : .95, m >= 1. && m < 2. ? 1.07 : .95, m >= 2. ? 1.07 : .95); }' +
      'vec2 e = q * (1. - q); c *= clamp(pow(e.x * e.y * 18., .22), 0., 1.);' +
      'vec2 b = smoothstep(vec2(0.), vec2(.004), q) * smoothstep(vec2(0.), vec2(.004), 1. - q); c *= b.x * b.y; }' +
      'gl_FragColor = vec4(c, 1.); }'
  };

  let source, ctx, screen, gl = null, stage;
  let picture = 'crt', broken = false;
  let progs = {}, srcTex = null, bufs = {}, flip = 0;
  let slow = 0, scaleCap = 1;

  function active() { return !!gl && !broken && picture !== 'plain'; }

  function program(frag) {
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach((s) => {
      const sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      gl.attachShader(pr, sh);
    });
    gl.bindAttribLocation(pr, 0, 'p');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    const u = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(pr, i).name; u[name] = gl.getUniformLocation(pr, name); }
    return { pr: pr, u: u };
  }
  function texture() {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function buffer(w, h) {
    const t = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t: t, f: f, w: w, h: h };
  }
  function freeBuffers() {
    Object.keys(bufs).forEach((k) => { gl.deleteTexture(bufs[k].t); gl.deleteFramebuffer(bufs[k].f); });
    bufs = {};
  }
  function initGL() {
    gl = screen.getContext('webgl', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    try {
      Object.keys(FRAG).forEach((k) => { progs[k] = program(FRAG[k]); });
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      srcTex = texture();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    } catch (e) { broken = true; }
    screen.addEventListener('webglcontextlost', (e) => { e.preventDefault(); broken = true; show(); });
  }
  function show() {
    const on = active();
    screen.hidden = !on;
    source.hidden = on;
    stage.dataset.picture = on ? picture : 'plain';
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(Math.min(MAX_W * scaleCap, r.width * dpr)));
    const h = Math.round(w * 0.75);
    if (source.width !== w || source.height !== h) {
      source.width = w; source.height = h;
      screen.width = w; screen.height = h;
      if (gl && !broken) {
        freeBuffers();
        const q = [Math.ceil(w / 4), Math.ceil(h / 4)], e = [Math.ceil(w / 10), Math.ceil(h / 10)];
        bufs = { p0: buffer(q[0], q[1]), p1: buffer(q[0], q[1]), q0: buffer(q[0], q[1]), q1: buffer(q[0], q[1]), e0: buffer(e[0], e[1]), e1: buffer(e[0], e[1]) };
      }
    }
    ctx.setTransform(w / 800, 0, 0, h / 600, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function pass(name, target, texs, set) {
    const p = progs[name];
    gl.useProgram(p.pr);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, target ? target.w : screen.width, target ? target.h : screen.height);
    Object.keys(texs).forEach((k, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texs[k]);
      gl.uniform1i(p.u[k], i);
    });
    set(p.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  GZ.Video = {
    mount(stageEl, sourceEl, screenEl) {
      stage = stageEl; source = sourceEl; screen = screenEl;
      ctx = source.getContext('2d', { alpha: false });
      initGL();
      resize();
      show();
      if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
      else window.addEventListener('resize', resize);
      return ctx;
    },
    get available() { return !!gl && !broken; },
    set(mode) { picture = mode; slow = 0; if (stage) show(); },

    /** Screen fraction -> game fraction, matching the tube's curve. */
    unwarp(u, v) {
      if (!active() || picture !== 'crt') return { x: u, y: v };
      const cx = u * 2 - 1, cy = v * 2 - 1;
      return { x: (cx * (1 + CURVE * cy * cy)) * 0.5 + 0.5, y: (cy * (1 + CURVE * cx * cx)) * 0.5 + 0.5 };
    },

    /** Engine: push the finished 2D frame through the tube. */
    present(dt) {
      if (!active()) return;
      // A machine that can't hold ~45fps gets a smaller picture, not a slower game.
      slow = Math.max(0, slow + (dt > 0.022 ? dt : -dt * 2));
      if (slow > 2.5 && scaleCap > 0.5) { scaleCap *= 0.7; slow = 0; resize(); return; }

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const b = bufs, now = flip ? b.p1 : b.p0, prev = flip ? b.p0 : b.p1;
      flip = 1 - flip;
      pass('persist', now, { src: srcTex, prev: prev.t }, (u) => {
        gl.uniform2f(u.px, 1 / source.width, 1 / source.height);
        gl.uniform1f(u.decay, Math.exp(-dt / 0.07));
      });
      const blur = (from, to, x, y) => pass('blur', to, { src: from.t }, (u) => gl.uniform2f(u.dir, x / from.w, y / from.h));
      blur(now, b.q0, 1, 0); blur(b.q0, b.q1, 0, 1);
      blur(b.q1, b.e0, 1, 0); blur(b.e0, b.e1, 0, 1);
      pass('tube', null, { src: srcTex, near: b.q1.t, far: b.e1.t }, (u) => {
        gl.uniform1f(u.crt, picture === 'crt' ? 1 : 0);
        gl.uniform1f(u.lines, Math.min(300, Math.floor(screen.height / 3)));
        gl.uniform1f(u.mask, (window.devicePixelRatio || 1) >= 2 ? 1 : 0);
      });
    }
  };
})();

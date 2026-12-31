(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.getElementById('starfield');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var w = 0, h = 0, stars = [], raf = null, visible = !document.hidden;

  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  function seed() {
    stars = [];
    var n = Math.max(50, Math.floor(w * h / 9000));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random() * .8 + .2, r: Math.random() * 1.3 + .3 });
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = .2 + s.z * .6;
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function tick() {
    if (!visible) return;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.y += s.z * .16;
      if (s.y > h) { s.y = -2; s.x = Math.random() * w; }
    }
    draw();
    raf = window.requestAnimationFrame(tick);
  }
  resize(); seed(); draw();
  if (!reduce) raf = window.requestAnimationFrame(tick);
  window.addEventListener('resize', function () { resize(); seed(); draw(); });
  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden;
    if (visible) { if (!reduce && !raf) raf = window.requestAnimationFrame(tick); }
    else if (raf) { window.cancelAnimationFrame(raf); raf = null; }
  });
})();

/*
 * tools/pixels.js: sprite rows to SVG, for cover art.
 *   const { sprite } = require('./tools/pixels.js');
 *   sprite(rows, palette, x, y, scale, { rot: 20, mirror: true })  -> '<g>...</g>', centered on x,y
 */
'use strict';
exports.sprite = function (rows, pal, x, y, scale, o) {
  o = o || {};
  const full = o.mirror ? rows.map((r) => r + r.split('').reverse().join('')) : rows;
  const w = Math.max(...full.map((r) => r.length)), h = full.length, by = {};
  full.forEach((r, j) => {
    for (let i = 0; i < r.length;) {
      let n = 1;
      while (i + n < r.length && r[i + n] === r[i]) n++;
      if (pal[r[i]]) (by[pal[r[i]]] = by[pal[r[i]]] || []).push(`M${i} ${j}h${n}v1h-${n}z`);
      i += n;
    }
  });
  return `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${scale}) translate(${-w / 2} ${-h / 2})">` +
    Object.keys(by).map((c) => `<path fill="${c}" d="${by[c].join('')}"/>`).join('') + '</g>';
};

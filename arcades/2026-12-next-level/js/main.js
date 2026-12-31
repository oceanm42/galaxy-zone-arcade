/*! js/main.js: lobby cards, rendered from the manifest and saved scores. */
(function () {
  'use strict';
  const floor = document.getElementById('floor'), Store = window.GZ.Store;
  function el(tag, cls, text) { const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; }
  // One machine waits in its crate until the visitor opens it, once.
  function opened() { return !!Store.settings().crate; }
  function crate(card) {
    const box = el('button', 'gz-card gz-crate-card'), front = el('div', 'gz-card-cover'), body = el('div', 'gz-card-body');
    front.appendChild(el('span', '', 'FRAGILE'));
    body.appendChild(el('div', 'gz-card-title', 'A crate'));
    body.appendChild(el('div', 'gz-card-inspired', 'It has my name on it. Go on, pry it open.'));
    box.type = 'button'; box.appendChild(front); box.appendChild(body);
    box.addEventListener('click', () => { Store.set('crate', true); box.replaceWith(card); card.focus(); });
    return box;
  }
  window.GZ_MANIFEST.forEach((m) => {
    const card = el('a', 'gz-card'), cover = el('img', 'gz-card-cover'), body = el('div', 'gz-card-body');
    const best = Math.max(Store.best(m.slug, 'classic'), Store.best(m.slug, 'remix')), won = Store.medals(m.slug);
    card.href = 'games/' + m.slug + '/index.html';
    card.style.setProperty('--gz-accent', m.accent);
    cover.src = 'assets/covers/' + m.slug + '.svg'; cover.alt = '';
    body.appendChild(el('div', 'gz-card-title', m.title));
    body.appendChild(el('div', 'gz-card-inspired', 'Inspired by ' + m.inspiredBy + ' (' + m.year + ')'));
    body.appendChild(el('div', 'gz-card-hiscore', 'BEST ' + (best ? best.toLocaleString('en-US') : '-') + '  MEDALS ' + m.medals.filter((x) => won[x.id]).length + '/' + m.medals.length));
    card.appendChild(cover); card.appendChild(body);
    floor.appendChild(m.secret && !opened() ? crate(card) : card);
  });
  // Arrow keys walk the cards, so the mouse stays optional.
  document.addEventListener('keydown', (e) => {
    const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
    if (!n) return;
    const cards = Array.from(floor.children), at = cards.indexOf(document.activeElement);
    e.preventDefault();
    cards[at < 0 ? 0 : (at + n + cards.length) % cards.length].focus();
  });
})();

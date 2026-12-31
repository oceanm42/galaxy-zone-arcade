// Shared navigation only. Each arcade owns its games, unlocks and saves.
(function () {
  'use strict';
  if (!('showPopover' in HTMLElement.prototype)) return;
  const root = new URL('arcades/', document.currentScript.src);
  const builds = [
    { id: '2025-08', name: 'The Original', date: 'Aug 2025' },
    { id: '2026-03', name: 'The Second Location', date: 'Mar 2026', extra: 'robotron' },
    { id: '2026-07', name: 'The Remodel', date: 'Jul 2026', extra: 'vortex' },
    { id: '2026-12-after-hours', name: 'After Hours', date: 'Dec 2026', extra: 'vortex', hash: true },
    { id: '2026-12-next-level', name: 'Next Level', date: 'Dec 2026', extra: 'vortex' }
  ];

  function mount(back, current, slug) {
    // The original fifteen cabinets share folder names across every build.
    const extra = builds.some(build => build.extra === slug);
    const versions = builds.filter(build => !extra || build.extra === slug);
    if (versions.length < 2) return;

    const wrap = document.createElement('div');
    wrap.className = 'arcade-switch';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = 'Switch Arcade ▾';
    const panel = document.createElement('div');
    panel.id = 'arcade-versions';
    panel.popover = 'auto';
    trigger.setAttribute('popovertarget', panel.id);
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Arcade versions');
    wrap.append(trigger, panel);
    back.after(wrap);

    for (const build of versions) {
      const active = build.id === current;
      const row = document.createElement(active ? 'span' : 'a');
      row.textContent = (active ? '✓ ' : '') + build.name;
      if (active) {
        row.setAttribute('aria-current', 'page');
      } else {
        const path = build.hash ? 'index.html#' + slug : 'games/' + slug + '/index.html';
        row.href = new URL(build.id + '/' + path, root).href;
      }
      const date = document.createElement('small');
      date.textContent = build.date;
      row.append(date);
      panel.append(row);
    }
    const warning = document.createElement('p');
    warning.textContent = 'Switching arcades will end your current run.';
    panel.append(warning);

    panel.addEventListener('beforetoggle', event => {
      if (event.newState !== 'open') return;
      const rect = trigger.getBoundingClientRect();
      panel.style.setProperty('--trigger-left', rect.left + 'px');
      panel.style.setProperty('--trigger-bottom', rect.bottom + 6 + 'px');
    });
  }

  // Capture before the games interpret Enter, arrows or Escape as gameplay.
  window.addEventListener('keydown', event => {
    const wrap = event.target.closest?.('.arcade-switch') ||
      document.querySelector('#arcade-versions:popover-open')?.parentElement;
    if (!wrap) return;
    const panel = wrap.querySelector('[popover]');
    const open = panel.matches(':popover-open');
    if (!open && !['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      panel.hidePopover();
      wrap.querySelector('button').focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) panel.showPopover();
      const links = Array.from(panel.querySelectorAll('a'));
      const index = links.indexOf(event.target);
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? -1 : index - 1);
      links[(next + links.length) % links.length].focus();
    }
  }, true);

  // After Hours rebuilds its navigation on every cabinet change.
  window.ArcadeSwitcher = { mount };
  const match = location.pathname.match(/\/arcades\/([^/]+)\/games\/([^/]+)\/(?:index\.html)?$/);
  if (match) {
    document.addEventListener('DOMContentLoaded', () => {
      const back = document.querySelector('#backButton, .game-nav .back-link, .gz-nav-back');
      if (back) mount(back, match[1], match[2]);
    });
  }
})();

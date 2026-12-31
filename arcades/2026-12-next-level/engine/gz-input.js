/*!
 * engine/gz-input.js (v4)
 * GZ.Input: keyboard (remappable), gamepad (with rumble), touch pads, pointer,
 * and the autopilot that plays demos. Games only use isDown / pressed / pointer.
 *
 * pressed(action) is true for exactly one update() step per physical press:
 * raw edges collect between frames and _beginStep() rotates them into a
 * snapshot for the first step of the frame.
 */
(function () {
  'use strict';
  const GZ = window.GZ = window.GZ || {};

  const ACTIONS = ['left', 'right', 'up', 'down', 'a', 'b'];
  const DEFAULT_KEYS = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    a: ['Space', 'KeyZ'], b: ['ShiftLeft', 'ShiftRight', 'KeyX']
  };
  // A second player sits on the other side of the keyboard, or on a second gamepad.
  const P2_KEYS = { left: 'KeyJ', right: 'KeyL', up: 'KeyI', down: 'KeyK', a: 'KeyO', b: 'KeyU' };
  const RESERVED = ['Escape', 'Enter', 'KeyP', 'KeyM', 'KeyR', 'Tab'];
  const ARROWS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
  const NAMES = {
    ArrowLeft: '◀', ArrowRight: '▶', ArrowUp: '▲', ArrowDown: '▼', Space: 'SPACE',
    ShiftLeft: 'SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'CTRL', AltLeft: 'ALT'
  };

  let bind = clone(DEFAULT_KEYS);
  let down = {}, just = {};        // physical key codes
  let vDown = {}, vJust = {};      // touch pads: action names
  let padDown = {}, padJust = {};  // gamepad: action names + 'start'
  let stepKeys = {}, stepActs = {}, stepPointer = false;
  let typed = null, any = false, suspended = false;
  let bot = null, botPrev = {};
  let surface = null, activePad = null, pad2 = {}, rumbleOn = true, padRepeat = 0;
  const ptr = { x: 400, y: 300, down: false, just: false };

  function clone(k) { const o = {}; ACTIONS.forEach((a) => { o[a] = k[a].slice(); }); return o; }
  function claimed(code) {
    return RESERVED.indexOf(code) >= 0 && code !== 'Tab' || code in { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1 } ||
      ACTIONS.some((a) => bind[a].indexOf(code) >= 0);
  }
  function onControl(e) {
    const sel = e.code === 'Enter' ? 'button, a, input, select' : e.code === 'Space' ? 'button, input, select' : '';
    return sel && e.target && e.target.closest && e.target.closest(sel);
  }
  function clearHeld() { down = {}; vDown = {}; ptr.down = false; }

  function onKeyDown(e) {
    if (suspended || e.metaKey || e.ctrlKey || onControl(e)) return;
    if (claimed(e.code)) e.preventDefault();
    if (e.repeat) return;
    any = true;
    just[e.code] = true;
    down[e.code] = true;
    if (/^[a-zA-Z]$/.test(e.key)) typed = e.key.toUpperCase();
    else if (e.key === 'Backspace') typed = 'BACK';
  }
  function onKeyUp(e) { down[e.code] = false; }

  function locate(e) {
    const r = surface.getBoundingClientRect();
    const p = GZ.Video.unwarp((e.clientX - r.left) / Math.max(1, r.width), (e.clientY - r.top) / Math.max(1, r.height));
    ptr.x = Math.max(0, Math.min(800, p.x * 800));
    ptr.y = Math.max(0, Math.min(600, p.y * 600));
  }

  function readPad(pad) {
    if (!pad) return {};
    const btn = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    return {
      left: btn(14) || ax < -0.4, right: btn(15) || ax > 0.4, up: btn(12) || ay < -0.4, down: btn(13) || ay > 0.4,
      a: btn(0) || btn(3) || btn(7), b: btn(1) || btn(2) || btn(6), start: btn(9)
    };
  }
  function pollPad() {
    if (!navigator.getGamepads) return;
    let pads = [];
    try { pads = Array.from(navigator.getGamepads()).filter((p) => p && p.connected); } catch (e) { return; }
    activePad = pads[0] || null;
    const now = readPad(pads[0]);
    pad2 = readPad(pads[1]);
    const t = performance.now();
    for (const k in now) {
      if (!now[k]) continue;
      if (!padDown[k]) { padJust[k] = true; any = true; padRepeat = t + 380; } else if (suspended && ARROWS[k] && t > padRepeat) { padJust[k] = true; padRepeat = t + 90; } // held direction repeats in settings, for sliders
    }
    padDown = now;
  }

  GZ.Input = {
    attach(el) {
      surface = el;
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearHeld);
      el.addEventListener('pointerdown', (e) => {
        if (suspended) return;
        locate(e); ptr.down = true; ptr.just = true; any = true;
        if (e.cancelable) e.preventDefault();
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      });
      el.addEventListener('pointermove', locate);
      const up = () => { ptr.down = false; };
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },

    isDown(action) {
      if (bot) return !!bot[action];
      return bind[action].some((c) => down[c]) || !!vDown[action] || !!padDown[action];
    },
    pressed(action) {
      if (bot) return !!bot[action] && !botPrev[action];
      return bind[action].some((c) => stepKeys[c]) || !!stepActs[action];
    },
    /** Second player, held state only: I/J/K/L + O/U, or a second gamepad. */
    isDown2(action) { return !bot && (!!down[P2_KEYS[action]] || !!pad2[action]); },
    get pointer() {
      if (bot) {
        const p = bot.pointer || { x: 400, y: 300, down: false };
        return { x: p.x, y: p.y, down: !!p.down, pressed: !!p.down && !(botPrev.pointer && botPrev.pointer.down) };
      }
      return { x: ptr.x, y: ptr.y, down: ptr.down, pressed: stepPointer };
    },

    rumble(strength, seconds) {
      if (!rumbleOn || bot || !activePad || !activePad.vibrationActuator) return;
      try {
        const r = activePad.vibrationActuator.playEffect('dual-rumble', {
          duration: Math.min(1000, seconds * 1000), strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.7)
        });
        if (r && r.catch) r.catch(() => {});
      } catch (e) { /* unsupported pad */ }
    },

    // ---- key bindings (settings panel) ----
    ACTIONS: ACTIONS,
    loadKeys(saved) {
      bind = clone(DEFAULT_KEYS);
      if (saved && ACTIONS.every((a) => Array.isArray(saved[a]) && saved[a].length)) bind = clone(saved);
    },
    keys() { return clone(bind); },
    /** Bind one key to an action. Returns an error string, or '' on success. */
    rebind(action, code) {
      if (RESERVED.indexOf(code) >= 0) return keyName(code) + ' is reserved';
      const other = ACTIONS.find((a) => a !== action && bind[a].indexOf(code) >= 0);
      if (other) {
        if (bind[other].length === 1) return keyName(code) + ' is the only key for ' + other.toUpperCase();
        bind[other] = bind[other].filter((c) => c !== code);
      }
      bind[action] = [code];
      return '';
    },
    /** The action a key is bound to; arrows always count as directions. */
    actionFor(code) {
      return ACTIONS.find((a) => ARROWS[a] === code) || ACTIONS.find((a) => bind[a].indexOf(code) >= 0) || '';
    },
    label(action) { return bind[action].filter((c) => c !== 'ShiftRight' || bind[action].indexOf('ShiftLeft') < 0).slice(0, 2).map(keyName).join('/'); },
    setRumble(on) { rumbleOn = !!on; },

    // ---- engine internals ----
    _poll: pollPad,
    _suspend(on) { suspended = on; just = {}; padJust = {}; vJust = {}; typed = null; clearHeld(); },
    _setBot(state) { botPrev = state ? (bot || {}) : {}; bot = state; },
    _hold(action, on) {
      if (on && !vDown[action]) { vJust[action] = true; any = true; }
      vDown[action] = on;
    },
    _pulse(action) { vJust[action] = true; any = true; },
    _takeKey(code) { const v = !!just[code]; just[code] = false; return v; },
    _takeStart() { const v = !!padJust.start; padJust.start = false; return v; },
    _takeTap() { const v = ptr.just; ptr.just = false; return v; },
    _takeAny() { const v = any; any = false; return v; },
    _takeTyped() { const v = typed; typed = null; return v; },
    /** Menu edge. Arrow keys always work in menus, whatever the bindings;
     *  letters is false while typing initials so WASD can be typed. */
    _takeAct(action, letters) {
      let v = !!vJust[action] || !!padJust[action];
      vJust[action] = padJust[action] = false;
      if (ARROWS[action] && this._takeKey(ARROWS[action])) v = true;
      if (letters) bind[action].forEach((c) => { if (this._takeKey(c)) v = true; });
      return v;
    },
    _beginStep(fresh) {
      if (fresh) {
        stepKeys = just; just = {};
        stepActs = Object.assign({}, vJust, padJust); vJust = {}; padJust = {};
        stepPointer = ptr.just; ptr.just = false;
        typed = null; any = false;
      } else { stepKeys = {}; stepActs = {}; stepPointer = false; }
    },
    _clearEdges() { just = {}; vJust = {}; padJust = {}; ptr.just = false; typed = null; any = false; }
  };

  function keyName(code) {
    return NAMES[code] || code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();
  }
})();

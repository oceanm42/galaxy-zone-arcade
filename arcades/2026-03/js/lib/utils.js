// ── Vector Math ──────────────────────────────────────────────

/** @returns {{x: number, y: number}} */
export const vec2 = (x = 0, y = 0) => ({ x, y });

/** @returns {{x: number, y: number}} */
export const vec2Add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });

/** @returns {{x: number, y: number}} */
export const vec2Sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

/** @returns {{x: number, y: number}} */
export const vec2Scale = (v, s) => ({ x: v.x * s, y: v.y * s });

/** @returns {number} */
export const vec2Length = (v) => Math.hypot(v.x, v.y);

/** @returns {{x: number, y: number}} Unit vector, or zero if length is 0. */
export const vec2Normalize = (v) => {
  const len = vec2Length(v);
  return len === 0 ? vec2() : { x: v.x / len, y: v.y / len };
};

/** @returns {number} */
export const vec2Dot = (a, b) => a.x * b.x + a.y * b.y;

/** @returns {number} Distance between two points. */
export const vec2Dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** @returns {number} Angle in radians from origin toward v. */
export const vec2Angle = (v) => Math.atan2(v.y, v.x);

/** @returns {{x: number, y: number}} Unit vector from angle in radians. */
export const vec2FromAngle = (angle) => ({ x: Math.cos(angle), y: Math.sin(angle) });

/** @returns {{x: number, y: number}} Linear interpolation between a and b. */
export const vec2Lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** @returns {{x: number, y: number}} Rotate v by angle (radians) around origin. */
export const vec2Rotate = (v, angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
};

// ── Math Helpers ─────────────────────────────────────────────

/** @returns {number} Linear interpolation from a to b by t. */
export const lerp = (a, b, t) => a + (b - a) * t;

/** @returns {number} Clamp value between min and max. */
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** @returns {number} Remap value from [inMin, inMax] to [outMin, outMax]. */
export const map = (value, inMin, inMax, outMin, outMax) =>
  outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);

/** @returns {number} Wrap value into range [0, max). */
export const wrap = (value, max) => ((value % max) + max) % max;

/** @returns {number} Smooth Hermite interpolation for t in [0, 1]. */
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** @returns {number} Inverse lerp — where does value fall between a and b (0..1). */
export const inverseLerp = (a, b, value) => (value - a) / (b - a);

// ── Easing Functions ─────────────────────────────────────────

/** @returns {number} */
export const easeInQuad = (t) => t * t;

/** @returns {number} */
export const easeOutQuad = (t) => t * (2 - t);

/** @returns {number} */
export const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

/** @returns {number} */
export const easeInCubic = (t) => t * t * t;

/** @returns {number} */
export const easeOutCubic = (t) => --t * t * t + 1;

/** @returns {number} */
export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 + --t * (2 * t) * (2 * t);

/** @returns {number} Overshoots then settles. */
export const easeOutBack = (t) => {
  const c = 1.70158;
  return 1 + (--t) * t * ((c + 1) * t + c);
};

/** @returns {number} Spring-like elastic settle. */
export const easeOutElastic = (t) => {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
};

/** @returns {number} Bouncing settle. */
export const easeOutBounce = (t) => {
  const n1 = 7.5625, d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
};

// ── RNG ──────────────────────────────────────────────────────

/** @returns {() => number} Seeded PRNG (mulberry32), returns values in [0, 1). */
export function seededRandom(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @returns {number} Random float in [min, max). */
export const randomRange = (min, max) => Math.random() * (max - min) + min;

/** @returns {number} Random integer in [min, max] (inclusive). */
export const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/** @returns {*} Random element from array. */
export const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** @returns {boolean} True with given probability (0..1). */
export const randomChance = (probability) => Math.random() < probability;

/** @returns {Array} Shuffled copy of array (Fisher-Yates). */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Color ────────────────────────────────────────────────────

/** @returns {string} CSS hsl() string. */
export const hslToString = (h, s, l, a = 1) =>
  a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`;

/** @returns {string} CSS rgba() string. */
export const rgbaToString = (r, g, b, a = 1) =>
  a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;

/** @returns {{r: number, g: number, b: number}} RGB object from hex string. */
export function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** @returns {string} Bright saturated neon color as hsl string. */
export const neonColor = (hue) => hslToString(hue % 360, 100, 60);

// ── Misc ─────────────────────────────────────────────────────

/** @returns {string} Number formatted with commas (e.g. 1,234,567). */
export const formatScore = (n) => Math.floor(n).toLocaleString('en-US');

/** @returns {string} Seconds formatted as M:SS or H:MM:SS. */
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (v) => String(v).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** @returns {*} Deep clone via structuredClone. */
export const deepClone = (obj) => structuredClone(obj);

/** @returns {string} Short unique-ish ID string. */
export const generateId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

# DESIGN.md — Sal's Galaxy Zone Arcade visual system

One CSS file (`css/arcade.css`) is the design system for every page: the
homepage grid, every game page's cabinet chrome, and the story pages. This
document is the rationale + the rules other agents should follow when they
touch canvas rendering or add new pages.

## Tokens (`css/arcade.css` `:root`)

| Token | Value | Use |
|---|---|---|
| `--gz-bg` | `#07070c` | Page background (near-black, not pure black) |
| `--gz-panel` | `#12121c` | Cards, chips, overlay panels |
| `--gz-cyan` | `#00f0ff` | Accent color pool |
| `--gz-magenta` | `#ff2ec4` | Accent color pool |
| `--gz-yellow` | `#ffe600` | Accent color pool |
| `--gz-lime` | `#39ff6a` | Accent color pool |
| `--gz-orange` | `#ff8a00` | Accent color pool |
| `--gz-red` | `#ff3355` | Accent color pool |
| `--gz-violet` | `#a94dff` | Accent color pool |
| `--gz-white` | `#eaf6ff` | Primary text / neutral accent |
| `--gz-accent` | per-page | Set by `GZ.Shell.mount()` from the manifest entry's `accent`; homepage cards set it per-card inline |

Font stack: `'Press Start 2P', 'Courier New', monospace` for ALL headings,
UI chrome, HUD, overlays, canvas text (`GZ.Draw.text`), and nav. Long-form
prose on story pages (`.gz-story p`) intentionally uses a secondary
`--gz-font-body` (`'Courier New', monospace`) instead — Press Start 2P
is a display/pixel face and becomes genuinely hard to read at paragraph
length and line-height. This is a deliberate, documented deviation, not an
oversight: headings inside `.gz-story` still use the display font.

## Per-game accent (from `js/games-manifest.js`)

| Slug | Accent |
|---|---|
| pac-chase | `#ffe600` |
| space-defenders | `#39ff6a` |
| asteroid-blaster | `#eaf6ff` |
| barrel-jump | `#ff8a00` |
| road-hopper | `#39ff6a` |
| galaxy-raiders | `#00f0ff` |
| brick-breaker | `#ff2ec4` |
| retro-tennis | `#eaf6ff` |
| bug-shooter | `#39ff6a` |
| city-defense | `#ff3355` |
| tunnel-hero | `#ff8a00` |
| cube-hopper | `#a94dff` |
| knight-flyer | `#ffe600` |
| star-guardian | `#00f0ff` |
| neon-cycles | `#00f0ff` |
| vortex | `#a94dff` |

## In-canvas style rules (every game's `render(g, ctx)`)

- Field background is near-black (`#07070c`/`#0a0a14` range) — the shell's
  `.gz-stage` is already `#000`, so most games can leave it showing through
  a transparent clear rather than repainting it.
- Fills are flat neon colors from the token palette above. Use the game's
  manifest `accent` for the player/primary element; pick ONE secondary neon
  for contrast (enemies, hazards, UI) rather than using every color at once.
- `shadowBlur` glow is for emphasis, sparingly: the player, projectiles,
  pickups, and the ball/puck equivalent. Background/terrain elements should
  not glow — if everything glows, nothing reads as important.
- Outlines are 1-2px, used to separate overlapping flat shapes, not to
  outline everything by default.
- Shapes are chunky and geometric — rectangles, circles, simple polygons.
  This is a "kids' cabinet in 1981" look, not a modern vector-icon look.
- ALL canvas text goes through `GZ.Draw.text` (never raw `ctx.fillText`)
  so every game's on-screen text shares font, sizing conventions, and the
  optional glow treatment.

## Cover SVG spec (`assets/covers/<slug>.svg`)

- `viewBox="0 0 400 300"`, background rect `#0a0a14`.
- One bold central emblem built from the game's accent color plus exactly
  one secondary neon color from the palette — never more than two colors
  plus background/white.
- Thin neon border frame (1.5-2px stroke, low opacity) just inside the
  edge.
- Consistent stroke weights across all 16 covers (2px major, 1.5px minor).
- No text/typography in the SVG — the card title is rendered in HTML.
- No raster images, no external references (fonts, `<image>`, filters that
  fetch anything) — pure inline SVG shapes only.
- Aim for one clear, recognizable "hero shape" per game (e.g. retro-tennis:
  two glowing paddles + a ball with a motion trail + the dashed center
  line) rather than a busy scene.

## Touch layouts (`touchLayout` in the manifest / `GZ.boot` config)

| Layout | Buttons rendered | Used by |
|---|---|---|
| `dpad-a` | 4-way pad + A | pac-chase, barrel-jump, road-hopper, tunnel-hero, cube-hopper |
| `lr-a` | left/right + A | space-defenders, galaxy-raiders, brick-breaker, knight-flyer, vortex |
| `lr-ud-a` | left/right + up/down + A | asteroid-blaster, retro-tennis, bug-shooter, star-guardian |
| `swipe` | none — swipe on canvas sets a one-shot direction action | neon-cycles |
| `aim-tap` | none — tap on canvas is just a pointer press | city-defense |

All touch buttons are ≥48px square, semi-transparent, positioned in normal
document flow below/flanking the canvas stage (never overlapping it), and
only rendered under `@media (pointer: coarse)`.

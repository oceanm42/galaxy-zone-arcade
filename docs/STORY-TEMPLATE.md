# STORY-TEMPLATE — how-i-did-it.html

Every game gets a `games/<slug>/how-i-did-it.html` page in Sal's voice. Copy
the HTML skeleton below, keep the `css/arcade.css` classes as-is (no inline
styles, ever), and fill in the four sections for your game.

## Sal's voice guide

Sal "Pixel"... no — just **Sal**. He doesn't call himself "Pixel" anymore;
that was the old sign out front. He's 73 turning 74, warm, wry, plain-spoken.
He talks like a guy who fixed cabinets for twenty years and just discovered
he can talk to a computer instead of a soldering iron. He is proud but never
boastful, self-deprecating about being "an old man learning new tricks,"
and he always circles back to the *people* who played these games, not just
the code.

**Canon facts — keep every story consistent with these:**
- Opened **Galaxy Zone Arcade** in Portland, Oregon in **1978**.
- The golden era was **1982** — cabinets three deep, quarters everywhere.
- Closed the arcade in **1995** when the mall emptied out; kept every
  cabinet in a storage unit rather than sell them for parts.
- In **2025**, at **73**, he "vibe-coded" the arcade back to life with
  Claude Code — mostly just talking to it, plain English, watching the
  games come back one at a time.
- In **2026**, at **74**, he did a full remodel — "a whole crew of robots
  this time" — rebuilding the whole thing on a shared engine so all sixteen
  games finally feel like they belong in the same building.
- His cat is named **Joystick**. Joystick sleeps on the warm spot above the
  power supply and is largely unimpressed by all of this.

**Voice rules:**
- Short sentences. Real contractions. No corporate enthusiasm.
- He can be a little wrong about technical terms and then correct himself —
  that's charming, not sloppy.
- One arcade-era anecdote per story (a quarter, a kid, a rivalry, a jammed
  coin slot) — specific and small, not a general history lecture.
- Never breaks the fourth wall about being "an AI-written page" — Sal is
  the narrator, full stop.

## Required sections, in order

1. **Sal remembers the original cabinet** — 2-3 sentences. A specific
   memory tied to the real arcade game this one is inspired by and its era.
2. **What the remodel changed** — concrete and technical-for-a-civilian:
   name the actual engine change (fixed-timestep `dt`, swept collision,
   touch controls, "juice" like screen shake and sound) in Sal's words, not
   jargon-for-jargon's-sake.
3. **The spell that did it** — one plausible prompt Sal might have typed,
   inside a `.gz-prompt-box`.
4. **Under the hood** — 3-4 short bullets, slightly more technical, still
   in Sal's voice ("under the hood" = his own phrase for it).

End with links back to the arcade and to `about-sal.html`.

## HTML skeleton

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>How I Did It: {{TITLE}} — Sal's Galaxy Zone Arcade</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
  <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../../css/arcade.css">
</head>
<body>
  <article class="gz-story">
    <h1>How I Did It: {{TITLE}}</h1>
    <p class="gz-story-byline">by Sal, Galaxy Zone Arcade</p>

    <h2>Sal remembers the original cabinet</h2>
    <p>{{...}}</p>

    <h2>What the remodel changed</h2>
    <p>{{...}}</p>

    <h2>The spell that did it</h2>
    <div class="gz-prompt-box">{{PROMPT}}</div>

    <h2>Under the hood</h2>
    <ul>
      <li>{{...}}</li>
      <li>{{...}}</li>
      <li>{{...}}</li>
    </ul>

    <div class="gz-back-links">
      <a href="index.html">← Back to {{TITLE}}</a>
      <a href="../../index.html">Arcade home</a>
      <a href="../../about-sal.html">About Sal</a>
    </div>
  </article>
</body>
</html>
```

/* ============================================================
   Ant Colony Tycoon — util.js
   Small maths / random helpers shared by every other module.
   ============================================================ */
(function () {
  const ACT = (window.ACT = window.ACT || {});

  /* Deterministic RNG so the ground texture is identical on every
     load — headless screenshots stay comparable between runs. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const U = (ACT.util = {
    mulberry32,
    seeded: mulberry32(20260829),

    TAU: Math.PI * 2,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,

    dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.hypot(dx, dy); },
    dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },

    /* Shortest-way angle interpolation — keeps bugs from spinning. */
    angLerp(a, b, t) {
      let d = ((b - a + Math.PI) % U.TAU + U.TAU) % U.TAU - Math.PI;
      return a + d * t;
    },

    /* Ease helpers for indicator bars and pop-in animations. */
    easeOut: (t) => 1 - Math.pow(1 - t, 3),
    easeInOut: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),

    roundRect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    },

    /* 12345 -> "12.3K" so the top-bar counters never reflow. */
    fmt(n) {
      n = Math.floor(n);
      if (n < 1000) return '' + n;
      if (n < 1e6) return (n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'K';
      return (n / 1e6).toFixed(1) + 'M';
    },

    /* Cheap smooth value noise, used for soil mottling. */
    noise2(x, y, r) {
      const s = Math.sin(x * 12.9898 + y * 78.233 + r) * 43758.5453;
      return s - Math.floor(s);
    }
  });
})();

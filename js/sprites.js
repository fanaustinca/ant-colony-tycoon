/* ============================================================
   Ant Colony Tycoon — sprites.js
   A colony ends up thousands of ants deep, and drawing forty-odd
   canvas paths per ant per frame does not survive that (600 live
   ants measured at 19fps). So each caste is baked once into a short
   strip of gait frames and blitted afterwards.

   Three things matter for fill rate, and all three are easy to get
   wrong:
     - bake close to the size actually drawn, or every ant pays for
       downsampling a sprite far bigger than its footprint;
     - crop each frame to its ink, since a legs-and-antennae bounding
       box is mostly transparent and blending empty pixels is not free;
     - fold the world matrix into one setTransform per ant instead of
       pushing and popping the canvas state stack.

   Enemies stay on the live vector path — there are only ever a
   handful, and they keep their bite and haze animation.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util;

  /* The leg cycle repeats every 2pi and the antennae every 4pi/3, so a
     strip has to span 4pi to loop without a visible pop. */
  const SPAN = Math.PI * 4, N = 16;
  const PAY_S = 10;

  const SP = (ACT.sprites = { K: 1, N, SPAN, unit: {}, pay: {}, built: false });

  /* Draw, then shrink the canvas to the pixels that actually got ink. */
  function bakeOne(half, draw, K) {
    const px = Math.max(2, Math.ceil(half * K) * 2);
    const c = document.createElement('canvas');
    c.width = px; c.height = px;
    const g = c.getContext('2d');
    g.setTransform(K, 0, 0, K, px / 2, px / 2);
    draw(g);

    const d = g.getImageData(0, 0, px, px).data;
    let x0 = px, y0 = px, x1 = -1, y1 = -1;
    for (let y = 0; y < px; y++) {
      for (let x = 0; x < px; x++) {
        if (d[(y * px + x) * 4 + 3] > 2) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return { c, ox: -px / 2, oy: -px / 2 };

    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const t = document.createElement('canvas');
    t.width = w; t.height = h;
    t.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
    /* offset of the cropped image relative to the sprite centre */
    return { c: t, ox: x0 - px / 2, oy: y0 - px / 2 };
  }

  function bakeStrip(half, draw, K) {
    const out = [];
    for (let i = 0; i < N; i++) out.push(bakeOne(half, (g) => draw(g, (i / N) * SPAN), K));
    return out;
  }

  /* Bake just above the size the ants are actually drawn at, so no ant
     pays to downsample a sprite several times its footprint. */
  SP.neededK = function (worldScale) { return U.clamp(worldScale * 1.15, .8, 3); };

  SP.build = function (worldScale) {
    const K = SP.neededK(worldScale || 1);
    /* a rebuild is only worth it once the mismatch would show */
    if (SP.built && Math.abs(K - SP.K) / SP.K < .25) return;
    SP.K = K;

    for (const key of ACT.UNIT_ORDER) {
      const d = ACT.UNITS[key], s = d.size;
      SP.unit[key] = d.kind === 'tarantula'
        ? bakeStrip(s * 7.7, (g, ph) => ACT.bugs.tarantula(g, { x: 0, y: 0, ang: 0, size: s, phase: ph }), K)
        : bakeStrip(s * 5.0, (g, ph) => ACT.bugs.ant(g, {
            x: 0, y: 0, ang: 0, size: s, phase: ph,
            pal: ACT.bugs.PAL[d.pal], warrior: d.warrior
          }), K);
    }
    for (const kind of ['leaf', 'shroom', 'dew']) {
      SP.pay[kind] = bakeOne(PAY_S * 3.4,
        (g) => ACT.bugs.payload(g, 0, 0, PAY_S, kind, 0), K);
    }
    SP.built = true;
  };

  /* One ant: one setTransform, one drawImage. `wt` carries the world
     transform — S = fit scale x dpr, OX/OY its device-pixel offset. */
  SP.draw = function (g, a, wt) {
    const set = SP.unit[a.key];
    if (!set) return;
    let i = Math.floor((a.phase / SPAN) * N) % N;
    if (i < 0) i += N;
    const f = set[i];

    const S = wt.S, k = a.jit / SP.K;
    const c = Math.cos(a.ang), s = Math.sin(a.ang);
    const ac = S * c * k, as = S * s * k;
    g.setTransform(ac, as, -as, ac, S * a.x + wt.OX, S * a.y + wt.OY);
    g.drawImage(f.c, f.ox, f.oy);

    if (a.carry) {
      const p = SP.pay[a.carry];
      const sz = a.def.size * a.jit, m = (sz / PAY_S) / SP.K;
      const off = 3.75 * sz, bob = Math.sin(a.phase * 2) * sz * .06;
      const px = a.x + c * off - s * bob, py = a.y + s * off + c * bob;
      const mc = S * c * m, ms = S * s * m;
      g.setTransform(mc, ms, -ms, mc, S * px + wt.OX, S * py + wt.OY);
      g.drawImage(p.c, p.ox, p.oy);
    }
  };
})();

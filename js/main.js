/* ============================================================
   Ant Colony Tycoon — main.js
   Canvas sizing, render order and the frame loop.

   Layout rule: the world is authored at 1280x720 and letterboxed
   with "contain" so nothing important is ever cropped, while the
   soil is drawn with "cover" so the screen is still full-bleed.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util, S = ACT.state;
  const W = ACT.W, H = ACT.H, COLONY = ACT.COLONY;

  const cv = document.getElementById('game');
  const g = cv.getContext('2d', { alpha: false });
  let ground = null, cw = 0, ch = 0, dpr = 1, fit = { s: 1, ox: 0, oy: 0 };
  const list = [];
  const byY = (a, b) => a.y - b.y;
  function setWorld() {
    g.setTransform(fit.s * dpr, 0, 0, fit.s * dpr, fit.ox * dpr, fit.oy * dpr);
  }

  /* The two UI bars are opaque, so the fit has to reserve their
     height: the play band is centred in what is actually left over,
     and only scales down when the bars would otherwise cover it. */
  const BAR_TOP = 62;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth; ch = window.innerHeight;
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);

    const barBot = cw < 820 ? 120 : 114;
    const availH = Math.max(140, ch - BAR_TOP - barBot);
    const bandTop = ACT.BAND.t - 40, bandBot = ACT.BAND.b + 44;
    const s = Math.min(cw / W, ch / H, availH / (bandBot - bandTop));
    const oy = (BAR_TOP + availH / 2) - ((bandTop + bandBot) / 2) * s;
    fit = { s, ox: (cw - W * s) / 2, oy };
    /* re-bake only when the window change is big enough to show */
    if (ACT.sprites.built) ACT.sprites.build(s * dpr);
  }
  window.addEventListener('resize', resize);

  /* ---------- drawing helpers ------------------------------ */
  /* The chip icons are the same procedural art as the piles they
     label, shrunk down — no font dependency, no emoji tofu. */
  function miniIcon(kind, x, y, t) {
    g.save(); g.translate(x, y);
    if (kind === 'leaf') ACT.art.leaf(g, -9, 2, -.28, 19, 96);
    else if (kind === 'shroom') { g.scale(.42, .42); ACT.art.mushroom(g, 0, 22, 1, 0); }
    else if (kind === 'dew') { g.scale(.5, .5); ACT.art.droplet(g, 0, 2, 1, t, 0); }
    else {
      g.fillStyle = '#8a6238';
      g.beginPath(); g.ellipse(0, 0, 9, 7, 0, 0, U.TAU); g.fill();
      g.fillStyle = '#120b04';
      g.beginPath(); g.ellipse(0, 0, 6.2, 4.6, 0, 0, U.TAU); g.fill();
    }
    g.restore();
  }

  function pileTag(x, y, kind, name, infinite) {
    g.save(); g.translate(x, y);
    g.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
    const label = name + (infinite ? '   \u221E' : '');
    const tw = g.measureText(label).width;
    const w = tw + 46;
    g.fillStyle = 'rgba(20,13,6,.74)';
    U.roundRect(g, -w / 2, -15, w, 28, 10); g.fill();
    g.strokeStyle = 'rgba(255,207,107,.34)'; g.lineWidth = 1.2;
    U.roundRect(g, -w / 2, -15, w, 28, 10); g.stroke();
    miniIcon(kind, -w / 2 + 16, -1, S.t);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.8)'; g.fillText(label, -w / 2 + 30, 0);
    g.fillStyle = '#ffe6bb'; g.fillText(label, -w / 2 + 30, -1);
    g.restore();
  }

  function drawEffects() {
    for (const e of S.fx) {
      const k = 1 - e.age / e.life;
      if (e.kind === 'text') {
        const y = e.y + e.vy * e.age * (1 - e.age / e.life * .4);
        const sz = e.big ? 21 : 15;
        g.font = '700 ' + sz + 'px "Trebuchet MS", system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.globalAlpha = Math.min(1, k * 1.7);
        const off = e.icon ? sz * .42 : 0;
        g.fillStyle = 'rgba(0,0,0,.8)'; g.fillText(e.text, e.x - off + 1.5, y + 1.5);
        g.fillStyle = e.col; g.fillText(e.text, e.x - off, y);
        if (e.icon) {
          const iw = g.measureText(e.text).width;
          g.save(); g.translate(e.x - off + iw / 2 + sz * .62, y); g.scale(sz / 26, sz / 26);
          miniIcon(e.icon, 0, 0, S.t); g.restore();
        }
        g.globalAlpha = 1;
      } else if (e.kind === 'spark') {
        g.globalAlpha = k;
        g.fillStyle = e.col;
        g.beginPath(); g.arc(e.x, e.y, 2.1 * k + .6, 0, U.TAU); g.fill();
        g.globalAlpha = 1;
      } else if (e.kind === 'dust') {
        g.globalAlpha = k * .4;
        g.fillStyle = '#8a6a42';
        g.beginPath(); g.arc(e.x, e.y, e.r * (2 - k), 0, U.TAU); g.fill();
        g.globalAlpha = 1;
      }
    }
  }

  function drawFoe(o) {
    {
      const d = o.def.draw;
      if (o.dying > 0) { g.globalAlpha = Math.max(0, o.dying / .55); }
      if (d === 'centipede') ACT.bugs.centipede(g, { size: o.def.size, phase: o.phase, segs: o.segs, bite: o.bite });
      else ACT.bugs[d](g, { x: o.x, y: o.y, ang: o.ang, size: o.def.size, phase: o.phase, bite: o.bite });
      g.globalAlpha = 1;
    }
  }

  function render() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#221709';
    g.fillRect(0, 0, cw, ch);

    /* soil, cover-scaled so there are never black bars */
    if (ground) {
      const sc = Math.max(cw / W, ch / H);
      g.drawImage(ground, (cw - W * sc) / 2, (ch - H * sc) / 2, W * sc, H * sc);
    }

    setWorld();

    /* a warm pool of light over the nest to anchor the composition */
    const lit = g.createRadialGradient(COLONY.x, COLONY.y - 30, 30, COLONY.x, COLONY.y, 430);
    lit.addColorStop(0, 'rgba(255,214,140,.13)');
    lit.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = lit;
    g.fillRect(0, 0, W, H);

    const P = ACT.PILES;
    ACT.art.leafPile(g, P[0].x, P[0].y, S.t, P[0].bob);
    ACT.art.shroomPile(g, P[1].x, P[1].y, S.t, P[1].bob);
    ACT.art.dewPile(g, P[2].x, P[2].y, S.t, P[2].bob);
    ACT.art.colony(g, COLONY.x, COLONY.y, COLONY.r, S.t, S.nest);

    pileTag(P[0].x, P[0].y - 82, 'leaf', P[0].name, true);
    pileTag(P[1].x, P[1].y - 82, 'shroom', P[1].name, true);
    pileTag(P[2].x, P[2].y - 92, 'dew', P[2].name, true);
    pileTag(COLONY.x, COLONY.y - 96, 'colony', 'Colony Hole', false);

    /* painter's algorithm: everything sorted by ground contact.
       The list is reused between frames — allocating a few thousand
       element array every frame is pure GC churn. */
    let n = 0;
    for (const a of S.ants) list[n++] = a;
    for (const f of S.foes) { f.isFoe = true; list[n++] = f; }
    list.length = n;
    list.sort(byY);

    const wt = { S: fit.s * dpr, OX: fit.ox * dpr, OY: fit.oy * dpr };
    for (let i = 0; i < n; i++) {
      const o = list[i];
      if (o.isFoe) { setWorld(); drawFoe(o); }
      else ACT.sprites.draw(g, o, wt);
    }
    setWorld();

    drawEffects();

    /* floating health bars — bosses always, others only when hurt */
    for (const f of S.foes) {
      if (f.dying > 0) continue;
      const frac = Math.max(0, f.hp / f.maxhp);
      if (f.boss) {
        /* flip below the boss when there is no headroom, and keep the
           labelled bar clear of the world edges */
        const above = f.y - f.def.size * 6.4 - 16;
        const y = above < 128 ? f.y + f.def.size * 6.0 + 26 : above;
        const x = U.clamp(f.x, 74, W - 74);
        ACT.bugs.healthBar(g, x, y, 116, frac, f.disp, f.def.name, '#ffb3a0');
      } else if (frac < .999) {
        ACT.bugs.healthBar(g, f.x, f.y - f.def.size * 5 - 10, 46, frac, f.disp, null);
      }
    }
  }

  /* ---------- boot ----------------------------------------- */
  let last = 0, started = false;
  function frame(ts) {
    let dt = Math.min(.05, (ts - last) / 1000 || 0);
    last = ts;
    /* An ad is a hard stop: no waves land while the player cannot
       see the screen, and a backgrounded tab must not bank time. */
    if (ACT.poki.adPlaying || document.hidden) dt = 0;
    /* cheat.speed() runs whole extra ticks rather than stretching one,
       so the simulation never takes a step big enough to tunnel */
    const sp = (ACT.dev && ACT.dev.speed) || 1;
    if (sp >= 1) { const n = Math.min(8, Math.round(sp)); for (let i = 0; i < n; i++) ACT.update(dt); }
    else ACT.update(dt * sp);
    ACT.tickUI(dt);
    render();
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  function boot() {
    resize();
    ground = ACT.art.buildGround(W, H);
    ACT.sprites.build(fit.s * dpr);

    ACT.startColony();
    ACT.refreshUI(true);

    requestAnimationFrame(frame);

    ACT.poki.init().then(() => {
      ACT.poki.gameLoadingFinished();
      if (!started) { started = true; ACT.poki.gameplayStart(); }
      const l = document.getElementById('loader');
      l.classList.add('gone');
      setTimeout(() => l.remove(), 500);
      ACT.toast(ACT.icons.at('ant', 16) + ' Your ants are foraging \u2014 recruit more below');
    });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else window.addEventListener('DOMContentLoaded', boot);
})();

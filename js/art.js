/* ============================================================
   Ant Colony Tycoon — art.js
   The static world: soil, the colony hole and the three
   infinite resource piles. Everything is drawn procedurally;
   the ground is baked once into an offscreen canvas because
   it is a few thousand speckles and must not cost a frame.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util;
  const art = (ACT.art = {});

  /* ---------- soil ---------------------------------------- */
  art.buildGround = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const R = U.mulberry32(90210);

    /* base earth, lit slightly from the upper left */
    const base = g.createRadialGradient(w * .42, h * .34, 40, w * .5, h * .5, w * .78);
    base.addColorStop(0, '#6b4d2c');
    base.addColorStop(.45, '#553a20');
    base.addColorStop(1, '#33230f');
    g.fillStyle = base; g.fillRect(0, 0, w, h);

    /* broad damp patches */
    for (let i = 0; i < 70; i++) {
      const x = R() * w, y = R() * h, r = 60 + R() * 190;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = R() < .5;
      rg.addColorStop(0, dark ? 'rgba(38,25,10,.30)' : 'rgba(126,94,54,.20)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    /* grit — the thing that actually reads as dirt */
    for (let i = 0; i < 26000; i++) {
      const x = R() * w, y = R() * h, s = .5 + R() * 1.9;
      const v = R();
      g.fillStyle = v < .34 ? 'rgba(26,17,7,.55)'
        : v < .68 ? 'rgba(146,110,64,.34)'
          : 'rgba(198,160,104,.22)';
      g.fillRect(x, y, s, s * (.6 + R() * .8));
    }

    /* coarse gravel with a lit facet and a cast shadow */
    for (let i = 0; i < 190; i++) {
      const x = R() * w, y = R() * h, rx = 2.5 + R() * 6.5, ry = rx * (.6 + R() * .35);
      const a = R() * Math.PI;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.32)';
      g.beginPath(); g.ellipse(1.4, 1.6, rx, ry, 0, 0, U.TAU); g.fill();
      const st = g.createLinearGradient(-rx, -ry, rx, ry);
      const tone = 96 + R() * 60;
      st.addColorStop(0, `rgb(${tone + 46},${tone + 32},${tone + 12})`);
      st.addColorStop(1, `rgb(${tone - 44},${tone - 40},${tone - 34})`);
      g.fillStyle = st;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, U.TAU); g.fill();
      g.restore();
    }

    /* dry twigs */
    for (let i = 0; i < 22; i++) {
      const x = R() * w, y = R() * h, a = R() * U.TAU, len = 22 + R() * 62;
      g.save(); g.translate(x, y); g.rotate(a);
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(len * .5, 6, len, 3); g.stroke();
      g.strokeStyle = '#6a4c2a'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .5, 4, len, 1); g.stroke();
      g.strokeStyle = 'rgba(190,152,96,.55)'; g.lineWidth = .9;
      g.beginPath(); g.moveTo(2, -.8); g.quadraticCurveTo(len * .5, 3, len - 3, .2); g.stroke();
      g.restore();
    }

    /* sparse dry grass tufts around the rim of the arena */
    for (let i = 0; i < 46; i++) {
      const edge = R();
      const x = R() * w;
      const y = edge < .5 ? R() * h * .17 : h - R() * h * .17;
      art.grassTuft(g, x, y, .7 + R() * .7, R);
    }

    /* vignette so the UI bars have something to sit against */
    const vg = g.createRadialGradient(w * .5, h * .5, h * .34, w * .5, h * .5, h * .96);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.58)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    return c;
  };

  art.grassTuft = function (g, x, y, s, R) {
    const n = 4 + Math.floor(R() * 4);
    g.save(); g.translate(x, y); g.scale(s, s);
    for (let i = 0; i < n; i++) {
      const lean = (R() - .5) * 34, hgt = 16 + R() * 26;
      g.strokeStyle = R() < .5 ? 'rgba(112,110,52,.85)' : 'rgba(142,126,64,.75)';
      g.lineWidth = 1.7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(lean * .4, -hgt * .6, lean, -hgt); g.stroke();
    }
    g.restore();
  };

  /* ---------- the colony hole ------------------------------ */
  art.colony = function (g, x, y, r, t, life) {
    g.save(); g.translate(x, y);

    /* excavated spoil ring */
    const mound = g.createRadialGradient(-r * .2, -r * .25, r * .5, 0, 0, r * 2.05);
    mound.addColorStop(0, 'rgba(122,90,50,.0)');
    mound.addColorStop(.52, 'rgba(134,100,56,.85)');
    mound.addColorStop(.78, 'rgba(96,70,38,.7)');
    mound.addColorStop(1, 'rgba(70,50,26,0)');
    g.fillStyle = mound;
    g.beginPath(); g.ellipse(0, 0, r * 2.05, r * 1.6, 0, 0, U.TAU); g.fill();

    /* crumbs on the mound */
    const R = U.mulberry32(4242);
    for (let i = 0; i < 120; i++) {
      const a = R() * U.TAU, rr = r * (1.05 + R() * .95);
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr * .78;
      g.fillStyle = R() < .5 ? 'rgba(52,36,16,.6)' : 'rgba(176,138,84,.5)';
      g.fillRect(px, py, 1 + R() * 2.6, 1 + R() * 2.2);
    }

    /* the shaft itself */
    g.fillStyle = '#2b1e0e';
    g.beginPath(); g.ellipse(0, 0, r, r * .78, 0, 0, U.TAU); g.fill();
    const pit = g.createRadialGradient(0, -r * .12, r * .05, 0, 0, r);
    pit.addColorStop(0, '#000000');
    pit.addColorStop(.55, '#0d0803');
    pit.addColorStop(1, '#3a2812');
    g.fillStyle = pit;
    g.beginPath(); g.ellipse(0, 0, r * .93, r * .72, 0, 0, U.TAU); g.fill();

    /* lit lower lip + shadowed upper lip */
    g.strokeStyle = 'rgba(214,172,108,.5)'; g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(0, 0, r * .96, r * .75, 0, .18, Math.PI - .18); g.stroke();
    g.strokeStyle = 'rgba(20,12,4,.7)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, 0, r * .96, r * .75, 0, Math.PI + .16, U.TAU - .16); g.stroke();

    /* health of the nest shown as a faint ember glow in the shaft */
    const pulse = .5 + .5 * Math.sin(t * 2.2);
    const glow = g.createRadialGradient(0, r * .1, 0, 0, r * .1, r * .8);
    glow.addColorStop(0, `rgba(255,168,60,${.16 + .08 * pulse})`);
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = glow;
    g.beginPath(); g.ellipse(0, 0, r * .9, r * .7, 0, 0, U.TAU); g.fill();

    /* damage ring when the nest is being chewed on */
    if (life < 1) {
      g.strokeStyle = `rgba(226,71,47,${.35 + .25 * pulse})`;
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, 0, r * 1.5, r * 1.2, 0, -Math.PI / 2, -Math.PI / 2 + U.TAU * life);
      g.stroke();
    }
    g.restore();
  };

  /* ---------- leaves --------------------------------------- */
  function leaf(g, x, y, ang, len, hue) {
    g.save(); g.translate(x, y); g.rotate(ang);
    const w = len * .42;
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.beginPath();
    g.moveTo(2, 3); g.quadraticCurveTo(len * .5, -w + 3, len + 2, 3);
    g.quadraticCurveTo(len * .5, w + 3, 2, 3); g.fill();

    const grd = g.createLinearGradient(0, -w, len, w);
    grd.addColorStop(0, `hsl(${hue},52%,44%)`);
    grd.addColorStop(.45, `hsl(${hue - 4},58%,33%)`);
    grd.addColorStop(1, `hsl(${hue + 8},48%,22%)`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, 0); g.quadraticCurveTo(len * .5, -w, len, 0);
    g.quadraticCurveTo(len * .5, w, 0, 0); g.fill();

    g.strokeStyle = 'rgba(18,38,12,.55)'; g.lineWidth = 1; g.stroke();

    /* midrib + side veins */
    g.strokeStyle = `hsla(${hue + 14},44%,68%,.62)`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .97, 0); g.stroke();
    g.lineWidth = .8; g.strokeStyle = `hsla(${hue + 14},40%,64%,.42)`;
    for (let i = 1; i <= 5; i++) {
      const px = len * (i / 6.4);
      const sp = w * (1 - Math.abs(i / 6.4 - .42)) * .78;
      g.beginPath(); g.moveTo(px, 0); g.quadraticCurveTo(px + len * .1, -sp * .5, px + len * .18, -sp * .78); g.stroke();
      g.beginPath(); g.moveTo(px, 0); g.quadraticCurveTo(px + len * .1, sp * .5, px + len * .18, sp * .78); g.stroke();
    }
    /* waxy sheen */
    const sh = g.createLinearGradient(len * .1, -w * .7, len * .6, 0);
    sh.addColorStop(0, 'rgba(255,255,255,.20)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh;
    g.beginPath(); g.moveTo(len * .06, -.6);
    g.quadraticCurveTo(len * .45, -w * .82, len * .8, -.6);
    g.quadraticCurveTo(len * .45, -w * .3, len * .06, -.6); g.fill();
    g.restore();
  }
  art.leaf = leaf;

  art.leafPile = function (g, x, y, t, bob) {
    g.save(); g.translate(x, y + Math.sin(t * 1.6) * .8 + bob);
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.beginPath(); g.ellipse(4, 24, 74, 21, 0, 0, U.TAU); g.fill();
    const R = U.mulberry32(777);
    for (let i = 0; i < 15; i++) {
      const a = R() * U.TAU;
      const rr = 12 + R() * 46;
      leaf(g, Math.cos(a) * rr - 26, Math.sin(a) * rr * .5 + 12 - i * 1.5,
        a * .8 + Math.sin(t * .6 + i) * .02, 46 + R() * 30, 84 + R() * 34);
    }
    g.restore();
  };

  /* ---------- mushrooms ------------------------------------ */
  function mushroom(g, x, y, s, tilt) {
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(tilt);
    g.fillStyle = 'rgba(0,0,0,.32)';
    g.beginPath(); g.ellipse(3, 3, 20, 6, 0, 0, U.TAU); g.fill();

    /* stipe */
    const st = g.createLinearGradient(-7, 0, 7, 0);
    st.addColorStop(0, '#c8b193'); st.addColorStop(.4, '#f0e2cc');
    st.addColorStop(1, '#9d8467');
    g.fillStyle = st;
    g.beginPath();
    g.moveTo(-5.4, 2); g.quadraticCurveTo(-7, -10, -4.4, -20);
    g.lineTo(4.4, -20); g.quadraticCurveTo(7, -10, 5.4, 2);
    g.quadraticCurveTo(0, 5, -5.4, 2); g.fill();
    g.strokeStyle = 'rgba(80,60,40,.5)'; g.lineWidth = .8; g.stroke();
    /* annulus */
    g.fillStyle = 'rgba(214,190,158,.9)';
    g.beginPath(); g.ellipse(0, -13, 6.6, 2.1, 0, 0, U.TAU); g.fill();

    /* gills under the cap */
    g.fillStyle = '#8d6a52';
    g.beginPath(); g.ellipse(0, -20, 18.5, 5.6, 0, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(58,38,26,.6)'; g.lineWidth = .75;
    for (let i = -7; i <= 7; i++) {
      const gx = i * 2.4;
      g.beginPath(); g.moveTo(gx * .18, -21.4);
      g.lineTo(gx, -20 + Math.cos(i / 8) * 4.6); g.stroke();
    }

    /* cap */
    const cap = g.createRadialGradient(-6, -30, 2, 0, -22, 25);
    cap.addColorStop(0, '#e8763f');
    cap.addColorStop(.5, '#c2521f');
    cap.addColorStop(1, '#7d2f11');
    g.fillStyle = cap;
    g.beginPath();
    g.moveTo(-20, -20);
    g.bezierCurveTo(-21, -38, 21, -38, 20, -20);
    g.quadraticCurveTo(0, -14.6, -20, -20);
    g.fill();
    g.strokeStyle = 'rgba(56,20,8,.6)'; g.lineWidth = 1; g.stroke();

    /* warts + specular */
    g.fillStyle = 'rgba(250,238,214,.86)';
    const pts = [[-11, -27, 3], [-2, -31, 3.6], [8, -27.5, 2.7], [14, -22.6, 1.9], [-16, -22.4, 1.8], [3, -22.6, 2.1]];
    for (const p of pts) { g.beginPath(); g.ellipse(p[0], p[1], p[2], p[2] * .78, 0, 0, U.TAU); g.fill(); }
    const spec = g.createLinearGradient(-14, -34, 4, -24);
    spec.addColorStop(0, 'rgba(255,255,255,.34)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = spec;
    g.beginPath(); g.ellipse(-8, -29, 9, 4.6, -.5, 0, U.TAU); g.fill();
    g.restore();
  }
  art.mushroom = mushroom;

  art.shroomPile = function (g, x, y, t, bob) {
    g.save(); g.translate(x, y + bob);
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath(); g.ellipse(0, 22, 72, 19, 0, 0, U.TAU); g.fill();
    const set = [[-46, 20, .78, -.14], [40, 22, .72, .16], [-16, 26, 1.12, -.03],
                 [18, 14, .92, .07], [-34, 6, .6, -.2], [6, 30, .66, .12], [46, 6, .5, .22]];
    for (let i = 0; i < set.length; i++) {
      const m = set[i];
      mushroom(g, m[0], m[1], m[2], m[3] + Math.sin(t * .8 + i) * .012);
    }
    /* spore motes */
    for (let i = 0; i < 7; i++) {
      const p = (t * .3 + i / 7) % 1;
      g.fillStyle = `rgba(238,214,178,${.34 * (1 - p)})`;
      g.beginPath();
      g.arc(-30 + i * 11 + Math.sin(t + i) * 5, 4 - p * 42, 1.5, 0, U.TAU); g.fill();
    }
    g.restore();
  };

  /* ---------- honeydew ------------------------------------- */
  function droplet(g, x, y, s, t, i) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const wob = Math.sin(t * 1.7 + i) * .5;

    g.fillStyle = 'rgba(84,52,8,.36)';
    g.beginPath(); g.ellipse(2.5, 13.5, 12.5, 3.6, 0, 0, U.TAU); g.fill();

    /* teardrop: a full round belly with a drawn-out tip */
    g.beginPath();
    g.moveTo(0, -19 - wob);
    g.bezierCurveTo(4.5, -13, 11.5, -4.5, 11.5, 2);
    g.arc(0, 2, 11.5, 0, Math.PI);
    g.bezierCurveTo(-11.5, -4.5, -4.5, -13, 0, -19 - wob);
    g.closePath();
    const grd = g.createRadialGradient(-4, -2, .5, 1, 3, 15);
    grd.addColorStop(0, 'rgba(255,240,186,.98)');
    grd.addColorStop(.34, 'rgba(255,196,71,.97)');
    grd.addColorStop(.76, 'rgba(226,148,24,.96)');
    grd.addColorStop(1, 'rgba(146,78,6,.94)');
    g.fillStyle = grd; g.fill();
    g.strokeStyle = 'rgba(255,226,150,.6)'; g.lineWidth = .9; g.stroke();

    /* light refracted through the drop pools at the bottom */
    const cau = g.createRadialGradient(1, 8, 0, 1, 8, 8.5);
    cau.addColorStop(0, 'rgba(255,232,150,.75)');
    cau.addColorStop(1, 'rgba(255,214,110,0)');
    g.fillStyle = cau;
    g.beginPath(); g.ellipse(1, 8, 8, 4.2, 0, 0, U.TAU); g.fill();

    /* two speculars — the thing that says "wet" */
    g.fillStyle = 'rgba(255,252,232,.92)';
    g.beginPath(); g.ellipse(-4.4, -3.2, 2.6, 4.2, -.42, 0, U.TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.beginPath(); g.ellipse(4.8, 5.2, 1.5, 1.1, .35, 0, U.TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.beginPath(); g.ellipse(-.6, -14.5, .9, 1.6, 0, 0, U.TAU); g.fill();
    g.restore();
  }
  art.droplet = droplet;

  art.dewPile = function (g, x, y, t, bob) {
    g.save(); g.translate(x, y + bob);
    g.fillStyle = 'rgba(52,30,4,.42)';
    g.beginPath(); g.ellipse(3, 24, 74, 21, 0, 0, U.TAU); g.fill();

    /* the sticky pool the drops are welling out of */
    const pool = g.createRadialGradient(-16, 12, 4, 0, 20, 70);
    pool.addColorStop(0, 'rgba(255,214,112,.96)');
    pool.addColorStop(.55, 'rgba(226,150,28,.94)');
    pool.addColorStop(1, 'rgba(140,76,6,.9)');
    g.fillStyle = pool;
    g.beginPath(); g.ellipse(0, 20, 68, 19, 0, 0, U.TAU); g.fill();
    g.strokeStyle = 'rgba(255,236,168,.55)'; g.lineWidth = 1.3; g.stroke();
    const gloss = g.createLinearGradient(-44, 9, 24, 24);
    gloss.addColorStop(0, 'rgba(255,255,255,.45)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gloss;
    g.beginPath(); g.ellipse(-22, 14, 28, 6.6, -.1, 0, U.TAU); g.fill();
    g.fillStyle = 'rgba(255,246,206,.5)';
    g.beginPath(); g.ellipse(30, 24, 12, 3, .1, 0, U.TAU); g.fill();

    const set = [[-42, 4, .74], [-14, -10, 1.12], [22, -2, .94], [48, 12, .6]];
    for (let i = 0; i < set.length; i++) droplet(g, set[i][0], set[i][1], set[i][2], t, i * 1.7);

    /* a drop pulling loose from the pool */
    const drip = (t * .5) % 1;
    g.save(); g.globalAlpha = .9;
    droplet(g, 8, -26 + drip * 26, .32, t, 3);
    g.restore();
    g.restore();
  };
})();

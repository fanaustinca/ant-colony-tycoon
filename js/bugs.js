/* ============================================================
   Ant Colony Tycoon — bugs.js
   Every creature is drawn procedurally in its own local space,
   nose pointing along +x, so the world code only has to supply
   a position, a heading and a gait phase.

   Shared vocabulary for a limb: attach -> knee -> foot, where the
   knee is thrown outboard of the straight line so the joint reads
   from directly above, which is how you actually see an insect leg.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util, TAU = U.TAU;
  const bugs = (ACT.bugs = {});

  function shadow(g, rx, ry, a) {
    g.fillStyle = 'rgba(0,0,0,' + (a || .3) + ')';
    g.beginPath(); g.ellipse(1.5, 2.5, rx, ry, 0, 0, TAU); g.fill();
  }

  /* A jointed leg. `w` is femur width; tibia tapers to a claw. */
  function limb(g, ax, ay, angle, len, w, side, col, dark, bend) {
    const kAng = angle + side * (bend === undefined ? .44 : bend);
    const kx = ax + Math.cos(kAng) * len * .58, ky = ay + Math.sin(kAng) * len * .58;
    const fx = ax + Math.cos(angle) * len, fy = ay + Math.sin(angle) * len;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = dark; g.lineWidth = w * 1.5;
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.stroke();
    g.lineWidth = w * .7;
    g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    return [fx, fy, kx, ky];
  }

  /* A spider leg: coxa out, femur up-and-over, tibia down, tarsus
     hooked forward. Four points, so the joints actually read. */
  function spiderLeg(g, ax, ay, ang, len, w, side, col, hi, dark) {
    const p = [[ax, ay]];
    const a1 = ang + side * .62, a2 = ang + side * .04, a3 = ang - side * .62;
    p.push([p[0][0] + Math.cos(a1) * len * .40, p[0][1] + Math.sin(a1) * len * .40]);
    p.push([p[1][0] + Math.cos(a2) * len * .38, p[1][1] + Math.sin(a2) * len * .38]);
    p.push([p[2][0] + Math.cos(a3) * len * .30, p[2][1] + Math.sin(a3) * len * .30]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = dark; g.lineWidth = w * 1.55;
    g.beginPath(); g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(p[i][0], p[i][1]);
    g.stroke();
    const wid = [w, w * .82, w * .5];
    const cols = [hi, col, dark];
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = cols[i]; g.lineWidth = wid[i];
      g.beginPath(); g.moveTo(p[i][0], p[i][1]); g.lineTo(p[i + 1][0], p[i + 1][1]); g.stroke();
    }
    /* setae */
    g.strokeStyle = 'rgba(122,78,42,.85)'; g.lineWidth = w * .16;
    for (let i = 0; i < 2; i++) {
      for (let b = 1; b <= 4; b++) {
        const tt = b / 5;
        const bx = p[i][0] + (p[i + 1][0] - p[i][0]) * tt;
        const by = p[i][1] + (p[i + 1][1] - p[i][1]) * tt;
        const na = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) + side * 1.5;
        g.beginPath(); g.moveTo(bx, by);
        g.lineTo(bx + Math.cos(na) * w * 1.3, by + Math.sin(na) * w * 1.3); g.stroke();
      }
    }
    return p;
  }

  /* ================= ANT ==================================== */
  const ANT_TILT = [.66, .04, -.6];
  const ANT_AX = [1.12, .28, -.5];
  const ANT_LEN = [3.0, 3.3, 3.75];

  bugs.ant = function (g, o) {
    const s = o.size, p = o.pal, ph = o.phase;
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    shadow(g, s * 2.9, s * 1.5, .28);

    /* --- six legs, alternating tripod gait ------------------ */
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        const grp = (i + k) % 2;
        const sw = Math.sin(ph + grp * Math.PI);
        const ang = side * (Math.PI / 2 - ANT_TILT[i] - sw * .3);
        const lift = Math.max(0, sw);
        limb(g, ANT_AX[i] * s, side * s * .72, ang,
          ANT_LEN[i] * s * (1 - lift * .1), s * .25, side,
          lift > .35 ? p.legHi : p.leg, p.dark);
      }
    }

    /* --- gaster --------------------------------------------- */
    g.fillStyle = p.body;
    g.beginPath(); g.ellipse(-2.5 * s, 0, s * 2.05, s * 1.62, -.06, 0, TAU); g.fill();
    g.strokeStyle = p.dark; g.lineWidth = s * .16; g.stroke();
    /* tergite banding */
    g.strokeStyle = p.dark; g.lineWidth = s * .1; g.globalAlpha = .5;
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.ellipse(-2.5 * s + i * s * .62, 0, s * .28, s * 1.5, 0, -1.1, 1.1);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = p.hi;
    g.beginPath(); g.ellipse(-2.9 * s, -s * .58, s * .82, s * .44, -.4, 0, TAU); g.fill();

    /* --- petiole (the two little waist nodes) ---------------- */
    g.fillStyle = p.body;
    g.beginPath(); g.ellipse(-1.1 * s, 0, s * .34, s * .3, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(-.62 * s, 0, s * .3, s * .26, 0, 0, TAU); g.fill();

    /* --- mesosoma ------------------------------------------- */
    g.fillStyle = p.body;
    g.beginPath(); g.ellipse(.4 * s, 0, s * 1.42, s * .95, 0, 0, TAU); g.fill();
    g.strokeStyle = p.dark; g.lineWidth = s * .15; g.stroke();
    g.fillStyle = p.hi;
    g.beginPath(); g.ellipse(.25 * s, -s * .3, s * .82, s * .3, -.1, 0, TAU); g.fill();

    /* --- head ----------------------------------------------- */
    const hx = 2.25 * s;
    g.fillStyle = p.head;
    g.beginPath(); g.ellipse(hx, 0, s * 1.12, s * 1.0, 0, 0, TAU); g.fill();
    g.strokeStyle = p.dark; g.lineWidth = s * .15; g.stroke();
    g.fillStyle = p.hi;
    g.beginPath(); g.ellipse(hx - s * .1, -s * .38, s * .6, s * .24, -.16, 0, TAU); g.fill();

    /* compound eyes */
    g.fillStyle = '#100a04';
    for (const sd of [-1, 1]) {
      g.beginPath(); g.ellipse(hx + s * .34, sd * s * .68, s * .3, s * .24, sd * .4, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.ellipse(hx + s * .4, -s * .74, s * .09, s * .07, 0, 0, TAU); g.fill();

    /* mandibles — open when this ant is biting something */
    const bite = o.bite ? Math.abs(Math.sin(ph * 2.4)) * .5 : 0;
    g.strokeStyle = p.mand || p.dark; g.lineWidth = s * (o.warrior ? .3 : .2);
    g.lineCap = 'round';
    for (const sd of [-1, 1]) {
      const sp = sd * (s * .48 + bite * s * .5);
      g.beginPath();
      g.moveTo(hx + s * .9, sp * .8);
      g.quadraticCurveTo(hx + s * (o.warrior ? 1.9 : 1.55), sp, hx + s * (o.warrior ? 2.15 : 1.7), sp * .25);
      g.stroke();
    }

    /* elbowed antennae: scape out, funiculus kinked, always waving */
    g.strokeStyle = p.leg; g.lineWidth = s * .15;
    for (const sd of [-1, 1]) {
      const wav = Math.sin(ph * 1.5 + (sd > 0 ? 0 : 1.9)) * .26;
      const bx = hx + s * .78, by = sd * s * .42;
      const a1 = sd * (.62 + wav), a2 = sd * (1.25 + wav * 1.4);
      const ex = bx + Math.cos(a1) * s * 1.15, ey = by + Math.sin(a1) * s * 1.15;
      g.beginPath();
      g.moveTo(bx, by); g.lineTo(ex, ey);
      g.lineTo(ex + Math.cos(a2) * s * .95, ey + Math.sin(a2) * s * .95);
      g.stroke();
    }

    /* payload rides above the head */
    if (o.carry) bugs.payload(g, hx + s * 1.5, 0, s, o.carry, o.t || 0);
    g.restore();
  };

  bugs.payload = function (g, x, y, s, kind, t) {
    g.save(); g.translate(x, y + Math.sin(t * 8) * s * .06);
    if (kind === 'leaf') ACT.art.leaf(g, -s * .7, 0, -.5, s * 2.2, 96);
    else if (kind === 'shroom') { g.rotate(.5); ACT.art.mushroom(g, 0, s * .5, s * .046, 0); }
    else ACT.art.droplet(g, 0, s * .1, s * .062, t, 0);
    g.restore();
  };

  /* Palettes: caste is mostly told by silhouette and colour. */
  bugs.PAL = {
    worker: { body: '#5d3218', head: '#4a2611', hi: 'rgba(214,150,86,.34)', leg: '#6b3d1c', legHi: '#8d5527', dark: '#2b1508' },
    super: { body: '#7c4a13', head: '#6a3d0d', hi: 'rgba(255,206,122,.44)', leg: '#96601c', legHi: '#c08430', dark: '#3a2205', mand: '#c9922f' },
    war: { body: '#3d1d0c', head: '#6f2011', hi: 'rgba(226,120,72,.34)', leg: '#4e2611', legHi: '#7a3d1c', dark: '#1b0a03', mand: '#8e2a13' },
    enemyAnt: { body: '#2f2f38', head: '#26262e', hi: 'rgba(150,160,190,.3)', leg: '#3b3b46', legHi: '#565663', dark: '#111116' }
  };

  /* ================= TARANTULA ============================== */
  bugs.tarantula = function (g, o) {
    const s = o.size, ph = o.phase;
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.beginPath(); g.ellipse(2, 3.5, s * 4.4, s * 3.6, 0, 0, TAU); g.fill();

    /* eight legs, alternating diagonal pairs, span well past the body */
    const TILT = [1.02, .40, -.28, -.92];
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        const grp = (i + k) % 2;
        const sw = Math.sin(ph * .85 + grp * Math.PI);
        const ang = side * (Math.PI / 2 - TILT[i] - sw * .2);
        const len = [6.0, 6.8, 6.6, 6.1][i] * s * (1 - Math.max(0, sw) * .06);
        spiderLeg(g, (1.15 - i * .72) * s, side * s * .85, ang, len, s * .34, side,
          '#553420', '#7a4e2b', '#0d0703');
      }
    }

    /* pedipalps — short, held forward, easy to mistake for a 5th pair */
    for (const sd of [-1, 1]) {
      spiderLeg(g, 1.9 * s, sd * s * .55, sd * (Math.PI / 2 - 1.16), s * 2.6, s * .26, sd,
        '#5c3a24', '#7d5030', '#120a05');
    }

    /* opisthosoma: dense, matte, with a rust dorsal patch */
    const ab = g.createRadialGradient(-2.35 * s, -s * .75, s * .25, -2.35 * s, 0, s * 2.5);
    ab.addColorStop(0, '#553720'); ab.addColorStop(.45, '#2c190d');
    ab.addColorStop(1, '#120a04');
    g.fillStyle = ab;
    g.beginPath(); g.ellipse(-2.35 * s, 0, s * 2.05, s * 1.7, 0, 0, TAU); g.fill();
    /* urticating hairs: irregular strokes over the silhouette edge */
    g.lineCap = 'round';
    for (let i = 0; i < 76; i++) {
      const a = (i / 76) * TAU + Math.sin(i * 3.1) * .04;
      const r0 = s * (1.62 + Math.sin(i * 2.3) * .1);
      const r1 = r0 + s * (.16 + Math.abs(Math.sin(i * 1.7)) * .26);
      g.strokeStyle = i % 3 ? 'rgba(104,64,32,.75)' : 'rgba(150,94,48,.6)';
      g.lineWidth = s * .07;
      g.beginPath();
      g.moveTo(-2.35 * s + Math.cos(a) * r0, Math.sin(a) * r0 * .83);
      g.lineTo(-2.35 * s + Math.cos(a) * r1, Math.sin(a) * r1 * .83);
      g.stroke();
    }
    g.fillStyle = 'rgba(186,104,48,.32)';
    g.beginPath(); g.ellipse(-2.65 * s, -s * .45, s * 1.2, s * .75, -.25, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,224,186,.12)';
    g.beginPath(); g.ellipse(-2.9 * s, -s * .95, s * .8, s * .32, -.35, 0, TAU); g.fill();

    /* pedicel */
    g.fillStyle = '#1d1007';
    g.beginPath(); g.ellipse(-.5 * s, 0, s * .5, s * .48, 0, 0, TAU); g.fill();

    /* cephalothorax + fovea */
    const ct = g.createRadialGradient(.95 * s, -s * .6, s * .2, .8 * s, 0, s * 2.0);
    ct.addColorStop(0, '#66422a'); ct.addColorStop(.55, '#33200f');
    ct.addColorStop(1, '#170d05');
    g.fillStyle = ct;
    g.beginPath(); g.ellipse(.8 * s, 0, s * 1.6, s * 1.4, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(14,8,3,.32)'; g.lineWidth = s * .07;
    for (let i = 0; i < 5; i++) {
      const a = -.95 + i * .48;
      g.beginPath(); g.moveTo(.5 * s, 0);
      g.lineTo(.5 * s + Math.cos(a) * s * 1.7, Math.sin(a) * s * 1.55);
      g.stroke();
    }
    g.strokeStyle = 'rgba(10,6,2,.9)'; g.lineWidth = s * .16;
    g.beginPath(); g.moveTo(.15 * s, 0); g.lineTo(1.0 * s, 0); g.stroke();
    g.fillStyle = 'rgba(214,166,112,.16)';
    g.beginPath(); g.ellipse(1.0 * s, -s * .68, s * .9, s * .36, -.16, 0, TAU); g.fill();

    /* eight eyes clustered on the carapace rise */
    g.fillStyle = '#050300';
    const eyes = [[2.0, -.5, .17], [2.0, -.16, .14], [2.0, .16, .14], [2.0, .5, .17],
                  [1.74, -.35, .11], [1.74, -.02, .1], [1.74, .3, .1], [1.58, .0, .09]];
    for (const e of eyes) { g.beginPath(); g.ellipse(e[0] * s, e[1] * s, s * e[2], s * e[2] * .86, 0, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,240,214,.5)';
    g.beginPath(); g.arc(2.04 * s, -.54 * s, s * .05, 0, TAU); g.fill();

    /* chelicerae with fangs, splayed when it strikes */
    const bite = o.bite ? Math.abs(Math.sin(ph * 3)) * .45 : .05;
    for (const sd of [-1, 1]) {
      g.save(); g.translate(2.2 * s, sd * s * .48); g.rotate(sd * (.2 + bite * .5));
      const ch = g.createLinearGradient(0, -s * .5, 0, s * .5);
      ch.addColorStop(0, '#4a2e1a'); ch.addColorStop(1, '#1a0e05');
      g.fillStyle = ch;
      U.roundRect(g, -s * .55, -s * .45, s * 1.35, s * .9, s * .38); g.fill();
      g.strokeStyle = '#0b0602'; g.lineWidth = s * .12; g.stroke();
      g.strokeStyle = '#100803'; g.lineWidth = s * .2; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s * .62, sd * s * .08);
      g.quadraticCurveTo(s * 1.15, sd * s * .34, s * 1.2, sd * s * -.06);
      g.stroke();
      g.strokeStyle = '#c9ab84'; g.lineWidth = s * .1;
      g.beginPath();
      g.moveTo(s * .74, sd * s * .12);
      g.quadraticCurveTo(s * 1.12, sd * s * .3, s * 1.16, sd * s * -.02);
      g.stroke();
      g.restore();
    }
    g.restore();
  };

  /* ================= BEETLE (armoured) ====================== */
  bugs.beetle = function (g, o) {
    const s = o.size, ph = o.phase;
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    shadow(g, s * 3.1, s * 2.0, .34);

    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, grp = (i + k) % 2;
        const sw = Math.sin(ph + grp * Math.PI);
        const ang = side * (Math.PI / 2 - [.6, 0, -.6][i] - sw * .26);
        limb(g, (1.0 - i * .85) * s, side * s * .8, ang, 2.1 * s, s * .3, side, '#3b3226', '#120e08');
      }
    }

    /* elytra */
    const el = g.createLinearGradient(-2.6 * s, -1.8 * s, 1.2 * s, 1.8 * s);
    el.addColorStop(0, '#4d4232'); el.addColorStop(.35, '#2b2418');
    el.addColorStop(.6, '#151009'); el.addColorStop(1, '#3a3122');
    g.fillStyle = el;
    g.beginPath(); g.ellipse(-1.0 * s, 0, s * 2.45, s * 1.95, 0, 0, TAU); g.fill();
    g.strokeStyle = '#0d0a05'; g.lineWidth = s * .16; g.stroke();
    /* seam + punctate striae */
    g.strokeStyle = 'rgba(8,6,3,.95)'; g.lineWidth = s * .14;
    g.beginPath(); g.moveTo(-3.4 * s, 0); g.lineTo(.9 * s, 0); g.stroke();
    g.strokeStyle = 'rgba(10,8,4,.55)'; g.lineWidth = s * .08;
    for (const sd of [-1, 1]) for (let i = 1; i <= 3; i++) {
      g.beginPath();
      g.ellipse(-1.0 * s, 0, s * (2.3 - i * .0), s * (i * .45), 0,
        sd > 0 ? .18 : Math.PI + .18, sd > 0 ? Math.PI - .18 : TAU - .18);
      g.stroke();
    }
    /* the hard specular streak that says "armour" */
    const sp = g.createLinearGradient(-2.4 * s, -1.5 * s, -.4 * s, -.2 * s);
    sp.addColorStop(0, 'rgba(226,214,178,.42)'); sp.addColorStop(1, 'rgba(226,214,178,0)');
    g.fillStyle = sp;
    g.beginPath(); g.ellipse(-1.5 * s, -s * 1.05, s * 1.35, s * .48, -.22, 0, TAU); g.fill();

    /* pronotum + head + horn */
    g.fillStyle = '#241d12';
    U.roundRect(g, .8 * s, -1.35 * s, 1.5 * s, 2.7 * s, s * .5); g.fill();
    g.strokeStyle = '#0d0a05'; g.lineWidth = s * .14; g.stroke();
    g.fillStyle = 'rgba(214,198,160,.2)';
    U.roundRect(g, 1.0 * s, -1.15 * s, 1.1 * s, .7 * s, s * .3); g.fill();
    g.fillStyle = '#1a150c';
    g.beginPath(); g.ellipse(2.5 * s, 0, s * .82, s * .92, 0, 0, TAU); g.fill();
    g.strokeStyle = '#0b0804'; g.lineWidth = s * .2; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(3.0 * s, 0); g.quadraticCurveTo(4.3 * s, -.1 * s, 3.9 * s, -.9 * s); g.stroke();
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.moveTo(3.0 * s, sd * s * .5);
      g.quadraticCurveTo(4.0 * s, sd * s * .9, 4.5 * s, sd * s * .5); g.stroke();
    }
    g.fillStyle = '#06030a';
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(2.7 * s, sd * s * .62, s * .22, s * .18, 0, 0, TAU); g.fill(); }
    g.restore();
  };

  /* ================= STINK BUG ============================== */
  bugs.stinkbug = function (g, o) {
    const s = o.size, ph = o.phase;
    g.save(); g.translate(o.x, o.y);

    /* the haze: layered, drifting, unmistakably noxious */
    const puff = .86 + .14 * Math.sin(ph * 1.3);
    const hz = g.createRadialGradient(0, 0, s * 1.4, 0, 0, s * 7.6 * puff);
    hz.addColorStop(0, 'rgba(164,206,86,.34)');
    hz.addColorStop(.4, 'rgba(126,172,66,.2)');
    hz.addColorStop(1, 'rgba(104,146,54,0)');
    g.fillStyle = hz;
    g.beginPath(); g.arc(0, 0, s * 7.6 * puff, 0, TAU); g.fill();
    for (let i = 0; i < 6; i++) {
      const a = ph * .45 + i * (TAU / 6);
      const rr = s * (3.6 + Math.sin(ph * 1.1 + i * 1.7) * .9);
      g.fillStyle = `rgba(188,222,124,${.1 + .06 * Math.sin(ph * 1.4 + i)})`;
      g.beginPath();
      g.ellipse(Math.cos(a) * rr, Math.sin(a) * rr * .82, s * 1.9, s * 1.3, a, 0, TAU);
      g.fill();
    }
    /* rising stink wisps */
    g.strokeStyle = 'rgba(198,228,140,.35)'; g.lineWidth = s * .12; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const t0 = (ph * .35 + i / 3) % 1;
      const wx = (i - 1) * s * 1.6;
      g.globalAlpha = .5 * (1 - t0);
      g.beginPath();
      g.moveTo(wx, -s * 2.4 - t0 * s * 4);
      g.quadraticCurveTo(wx + s * .8, -s * 3.2 - t0 * s * 4, wx, -s * 4.0 - t0 * s * 4);
      g.stroke();
    }
    g.globalAlpha = 1;

    g.rotate(o.ang);
    shadow(g, s * 3.0, s * 2.2, .32);

    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, grp = (i + k) % 2;
        const sw = Math.sin(ph + grp * Math.PI);
        const ang = side * (Math.PI / 2 - [.62, .02, -.6][i] - sw * .28);
        limb(g, (.9 - i * .95) * s, side * s * 1.15, ang, 2.9 * s, s * .26, side, '#8a8752', '#231f0d');
      }
    }

    /* pentatomid shield, mottled and heavily punctate */
    const bd = g.createLinearGradient(-2.6 * s, -2.2 * s, 1.8 * s, 2.2 * s);
    bd.addColorStop(0, '#7e8244'); bd.addColorStop(.4, '#565a2b');
    bd.addColorStop(.75, '#3f4420'); bd.addColorStop(1, '#2b2f14');
    g.fillStyle = bd;
    g.beginPath();
    g.moveTo(1.75 * s, -1.5 * s);
    g.quadraticCurveTo(2.5 * s, -1.9 * s, 2.15 * s, -1.05 * s);   /* shoulder spur */
    g.quadraticCurveTo(2.7 * s, 0, 2.15 * s, 1.05 * s);
    g.quadraticCurveTo(2.5 * s, 1.9 * s, 1.75 * s, 1.5 * s);
    g.lineTo(-1.3 * s, 2.15 * s);
    g.quadraticCurveTo(-3.3 * s, .95 * s, -3.2 * s, 0);
    g.quadraticCurveTo(-3.3 * s, -.95 * s, -1.3 * s, -2.15 * s);
    g.closePath(); g.fill();
    g.strokeStyle = '#1e2109'; g.lineWidth = s * .2; g.stroke();

    const R = U.mulberry32(31337);
    for (let i = 0; i < 70; i++) {
      const px = (R() * 5.0 - 3.1) * s, py = (R() * 4.0 - 2.0) * s;
      g.fillStyle = R() < .6 ? 'rgba(26,30,10,.55)' : 'rgba(158,164,96,.4)';
      g.beginPath(); g.arc(px, py, s * .1, 0, TAU); g.fill();
    }
    /* hemelytra fold + scutellum */
    g.strokeStyle = 'rgba(24,28,10,.7)'; g.lineWidth = s * .13;
    g.beginPath(); g.moveTo(1.1 * s, -1.35 * s); g.lineTo(-2.4 * s, -.75 * s); g.stroke();
    g.beginPath(); g.moveTo(1.1 * s, 1.35 * s); g.lineTo(-2.4 * s, .75 * s); g.stroke();
    const sc = g.createLinearGradient(.9 * s, 0, -2.6 * s, 0);
    sc.addColorStop(0, '#8d9151'); sc.addColorStop(1, '#5a5e2c');
    g.fillStyle = sc;
    g.beginPath();
    g.moveTo(.85 * s, -1.05 * s); g.lineTo(.85 * s, 1.05 * s); g.lineTo(-1.95 * s, 0);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,34,12,.85)'; g.lineWidth = s * .13; g.stroke();
    g.fillStyle = 'rgba(226,222,152,.5)';
    g.beginPath(); g.arc(-1.55 * s, 0, s * .17, 0, TAU); g.fill();
    /* pale banded connexivum along the rim */
    g.strokeStyle = 'rgba(226,220,152,.5)'; g.lineWidth = s * .16;
    g.beginPath();
    g.moveTo(1.7 * s, 1.5 * s); g.lineTo(-1.3 * s, 2.1 * s);
    g.quadraticCurveTo(-3.1 * s, .95 * s, -3.1 * s, 0);
    g.quadraticCurveTo(-3.1 * s, -.95 * s, -1.3 * s, -2.1 * s);
    g.lineTo(1.7 * s, -1.5 * s);
    g.stroke();
    /* banded margin ticks, the pentatomid tell */
    g.strokeStyle = 'rgba(48,42,14,.75)'; g.lineWidth = s * .16;
    for (let i = 0; i < 7; i++) {
      const a = -1.15 + i * .38;
      const r = 2.35, rx = -.9 * s + Math.cos(a) * r * s * .95;
      g.beginPath();
      g.moveTo(rx, Math.sin(a) * r * s * .92);
      g.lineTo(rx - Math.cos(a) * s * .3, Math.sin(a) * r * s * .92 - Math.sin(a) * s * .3);
      g.stroke();
    }

    /* head, eyes, five-segment antennae */
    g.fillStyle = '#585c2a';
    g.beginPath();
    g.moveTo(2.05 * s, -.85 * s); g.lineTo(3.4 * s, -.32 * s);
    g.lineTo(3.4 * s, .32 * s); g.lineTo(2.05 * s, .85 * s); g.closePath(); g.fill();
    g.strokeStyle = '#1e2109'; g.lineWidth = s * .14; g.stroke();
    g.fillStyle = '#1a0f06';
    for (const sd of [-1, 1]) {
      g.beginPath(); g.ellipse(2.3 * s, sd * s * .9, s * .28, s * .24, 0, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.arc(2.36 * s, -.96 * s, s * .08, 0, TAU); g.fill();
    for (const sd of [-1, 1]) {
      const wav = Math.sin(ph * 1.4 + sd) * .22;
      g.strokeStyle = '#3f4419'; g.lineWidth = s * .17; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(3.2 * s, sd * s * .28);
      g.lineTo(4.4 * s, sd * (s * .85 + wav * s));
      g.lineTo(5.5 * s, sd * (s * .62 + wav * s * 1.7));
      g.stroke();
      g.strokeStyle = '#c9cf82'; g.lineWidth = s * .15;
      g.beginPath();
      g.moveTo(4.4 * s, sd * (s * .85 + wav * s));
      g.lineTo(4.9 * s, sd * (s * .74 + wav * s * 1.3)); g.stroke();
    }
    g.restore();
  };

  /* ================= SCORPION =============================== */
  bugs.scorpion = function (g, o) {
    const s = o.size, ph = o.phase;
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    shadow(g, s * 3.4, s * 2.2, .34);

    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, grp = (i + k) % 2;
        const sw = Math.sin(ph * 1.1 + grp * Math.PI);
        const ang = side * (Math.PI / 2 - [.62, .2, -.24, -.66][i] - sw * .24);
        limb(g, (.7 - i * .55) * s, side * s * .7, ang, 2.4 * s, s * .22, side, '#8a5a22', '#2e1b06');
      }
    }

    /* metasoma arcing up over the back, telson last */
    const curl = .28 + (o.bite ? .34 * Math.abs(Math.sin(ph * 3)) : .1 * Math.sin(ph));
    let tx = -2.0 * s, ty = 0, ta = Math.PI;
    for (let i = 0; i < 6; i++) {
      const w = s * (.66 - i * .06);
      ta -= curl;
      tx += Math.cos(ta) * s * .92; ty += Math.sin(ta) * s * .92;
      const seg = g.createLinearGradient(tx, ty - w, tx, ty + w);
      seg.addColorStop(0, '#c08a3a'); seg.addColorStop(.5, '#8a5a22'); seg.addColorStop(1, '#4a2f0c');
      g.fillStyle = seg;
      g.save(); g.translate(tx, ty); g.rotate(ta);
      g.beginPath(); g.ellipse(0, 0, s * .62, w, 0, 0, TAU); g.fill();
      g.strokeStyle = '#2e1b06'; g.lineWidth = s * .1; g.stroke();
      g.restore();
    }
    /* telson + aculeus */
    g.save(); g.translate(tx, ty); g.rotate(ta);
    g.fillStyle = '#a8701f';
    g.beginPath(); g.ellipse(s * .3, 0, s * .62, s * .48, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2a1704'; g.lineWidth = s * .12;
    g.beginPath(); g.stroke();
    g.fillStyle = '#1d1004';
    g.beginPath();
    g.moveTo(s * .8, -s * .3); g.quadraticCurveTo(s * 2.0, -s * .1, s * 1.5, s * .55);
    g.quadraticCurveTo(s * 1.1, s * .1, s * .8, s * .28); g.fill();
    g.restore();

    /* body */
    const bd = g.createLinearGradient(-2 * s, -1.4 * s, 1.5 * s, 1.4 * s);
    bd.addColorStop(0, '#c9903f'); bd.addColorStop(.5, '#8a5a22'); bd.addColorStop(1, '#442b0b');
    g.fillStyle = bd;
    g.beginPath(); g.ellipse(-.9 * s, 0, s * 1.8, s * 1.25, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2e1b06'; g.lineWidth = s * .14; g.stroke();
    g.strokeStyle = 'rgba(46,27,6,.6)'; g.lineWidth = s * .08;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(-.9 * s + i * s * .6, -s * 1.1);
      g.lineTo(-.9 * s + i * s * .6, s * 1.1); g.stroke();
    }
    g.fillStyle = '#6b4318';
    g.beginPath(); g.ellipse(1.1 * s, 0, s * 1.1, s * 1.05, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2e1b06'; g.lineWidth = s * .12; g.stroke();
    g.fillStyle = '#0d0702';
    g.beginPath(); g.ellipse(1.3 * s, -s * .22, s * .16, s * .14, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(1.3 * s, s * .22, s * .16, s * .14, 0, 0, TAU); g.fill();

    /* pedipalps with chelae, snapping when it attacks */
    const snap = o.bite ? Math.abs(Math.sin(ph * 3.4)) * .5 : .12;
    for (const sd of [-1, 1]) {
      g.strokeStyle = '#8a5a22'; g.lineWidth = s * .32; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(1.6 * s, sd * s * .7);
      g.lineTo(2.8 * s, sd * s * 1.5);
      g.lineTo(4.0 * s, sd * s * 1.1); g.stroke();
      g.save(); g.translate(4.0 * s, sd * s * 1.1); g.rotate(sd * -.35);
      g.fillStyle = '#a8701f';
      g.beginPath(); g.ellipse(s * .5, 0, s * .8, s * .46, 0, 0, TAU); g.fill();
      g.strokeStyle = '#2e1b06'; g.lineWidth = s * .1; g.stroke();
      g.strokeStyle = '#8a5a22'; g.lineWidth = s * .2;
      g.beginPath();
      g.moveTo(s * 1.1, -s * .1);
      g.quadraticCurveTo(s * 2.1, -s * (.35 + snap), s * 2.3, -s * (.05 + snap * 1.4)); g.stroke();
      g.beginPath();
      g.moveTo(s * 1.1, s * .12);
      g.quadraticCurveTo(s * 2.1, s * (.4 + snap * .3), s * 2.3, s * (.1 + snap * .2)); g.stroke();
      g.restore();
    }
    g.restore();
  };

  /* ================= PRAYING MANTIS ========================= */
  bugs.mantis = function (g, o) {
    const s = o.size, ph = o.phase;
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath(); g.ellipse(2, 3, s * 4.2, s * 2.0, 0, 0, TAU); g.fill();

    /* four walking legs, long and thin */
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1, grp = (i + k) % 2;
        const sw = Math.sin(ph + grp * Math.PI);
        const ang = side * (Math.PI / 2 - [.22, -.6][i] - sw * .28);
        limb(g, (-1.1 - i * 1.3) * s, side * s * .55, ang, 3.8 * s, s * .24, side, '#79ac52', '#22380f', .62);
      }
    }

    /* abdomen: tapered and segmented, wings folded over it */
    const ab = g.createLinearGradient(-5.6 * s, -1.4 * s, -1.4 * s, 1.4 * s);
    ab.addColorStop(0, '#456e2c'); ab.addColorStop(.45, '#78ad52');
    ab.addColorStop(1, '#395c22');
    g.fillStyle = ab;
    g.beginPath();
    g.moveTo(-1.2 * s, -1.15 * s);
    g.quadraticCurveTo(-4.4 * s, -1.25 * s, -6.0 * s, -.18 * s);
    g.quadraticCurveTo(-6.3 * s, 0, -6.0 * s, .18 * s);
    g.quadraticCurveTo(-4.4 * s, 1.25 * s, -1.2 * s, 1.15 * s);
    g.closePath(); g.fill();
    g.strokeStyle = '#22380f'; g.lineWidth = s * .13; g.stroke();
    /* tergite creases */
    g.strokeStyle = 'rgba(34,56,15,.45)'; g.lineWidth = s * .09;
    for (let i = 0; i < 6; i++) {
      const px = -1.6 * s - i * .75 * s, hh = s * (1.05 - i * .13);
      g.beginPath(); g.moveTo(px, -hh); g.quadraticCurveTo(px - s * .3, 0, px, hh); g.stroke();
    }
    /* tegmen (forewing) with a pale costal edge and visible venation */
    g.fillStyle = 'rgba(168,206,124,.62)';
    g.beginPath();
    g.moveTo(-1.0 * s, -.95 * s);
    g.quadraticCurveTo(-4.0 * s, -1.5 * s, -5.6 * s, -.25 * s);
    g.quadraticCurveTo(-3.6 * s, .35 * s, -1.0 * s, .1 * s);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(226,244,196,.75)'; g.lineWidth = s * .13;
    g.beginPath();
    g.moveTo(-1.0 * s, -.95 * s);
    g.quadraticCurveTo(-4.0 * s, -1.5 * s, -5.6 * s, -.25 * s); g.stroke();
    g.strokeStyle = 'rgba(58,94,34,.5)'; g.lineWidth = s * .06;
    for (let i = 0; i < 7; i++) {
      const t0 = i / 7;
      g.beginPath();
      g.moveTo(-1.2 * s - t0 * 4.2 * s, -.85 * s - t0 * .3 * s);
      g.lineTo(-1.4 * s - t0 * 4.0 * s, .1 * s - t0 * .3 * s); g.stroke();
    }
    /* cerci */
    g.strokeStyle = '#4d7a30'; g.lineWidth = s * .12;
    for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(-5.9 * s, sd * s * .12);
      g.lineTo(-6.9 * s, sd * s * .45); g.stroke();
    }

    /* elongated prothorax with the characteristic waist */
    const pr = g.createLinearGradient(0, -s * .6, 0, s * .6);
    pr.addColorStop(0, '#8fc167'); pr.addColorStop(.5, '#6d9c47'); pr.addColorStop(1, '#3f6626');
    g.fillStyle = pr;
    g.beginPath();
    g.moveTo(-1.3 * s, -.62 * s);
    g.quadraticCurveTo(.2 * s, -.34 * s, 1.65 * s, -.7 * s);
    g.quadraticCurveTo(2.0 * s, 0, 1.65 * s, .7 * s);
    g.quadraticCurveTo(.2 * s, .34 * s, -1.3 * s, .62 * s);
    g.closePath(); g.fill();
    g.strokeStyle = '#22380f'; g.lineWidth = s * .13; g.stroke();
    g.strokeStyle = 'rgba(216,240,182,.55)'; g.lineWidth = s * .1;
    g.beginPath(); g.moveTo(-1.0 * s, -.22 * s); g.lineTo(1.4 * s, -.34 * s); g.stroke();

    /* raptorial forelegs, folded in the classic prayer, snapping on attack */
    const strike = o.bite ? Math.pow(Math.abs(Math.sin(ph * 2.4)), 2) : 0;
    for (const sd of [-1, 1]) {
      g.save();
      const cx = 1.5 * s, cy = sd * s * .48;
      /* coxa+femur forward */
      const fa = sd * (.72 - strike * .5);
      const fx = cx + Math.cos(fa) * s * 2.3, fy = cy + Math.sin(fa) * s * 2.3;
      g.strokeStyle = '#2b4715'; g.lineWidth = s * .58; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(fx, fy); g.stroke();
      g.strokeStyle = '#7fb356'; g.lineWidth = s * .42;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(fx, fy); g.stroke();
      g.strokeStyle = 'rgba(224,244,192,.5)'; g.lineWidth = s * .12;
      g.beginPath(); g.moveTo(cx + Math.cos(fa) * s * .4, cy + Math.sin(fa) * s * .4 - s * .12);
      g.lineTo(fx - Math.cos(fa) * s * .4, fy - Math.sin(fa) * s * .4 - s * .12); g.stroke();
      /* tibia folds back against the femur, opens when striking */
      const ta = fa + sd * (2.15 - strike * 1.75);
      const tx = fx + Math.cos(ta) * s * 2.0, ty = fy + Math.sin(ta) * s * 2.0;
      g.strokeStyle = '#2b4715'; g.lineWidth = s * .40;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();
      g.strokeStyle = '#93c86a'; g.lineWidth = s * .28;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();
      /* the spine rows that make the trap */
      g.strokeStyle = '#f2f6d8'; g.lineWidth = s * .09;
      const na = Math.atan2(ty - fy, tx - fx) - sd * Math.PI / 2;
      for (let i = 1; i <= 6; i++) {
        const t0 = i / 7;
        const px = fx + (tx - fx) * t0, py = fy + (ty - fy) * t0;
        g.beginPath(); g.moveTo(px, py);
        g.lineTo(px + Math.cos(na) * s * .34, py + Math.sin(na) * s * .34); g.stroke();
      }
      const fa2 = Math.atan2(fy - cy, fx - cx) - sd * Math.PI / 2;
      for (let i = 1; i <= 5; i++) {
        const t0 = i / 6;
        const px = cx + (fx - cx) * t0, py = cy + (fy - cy) * t0;
        g.beginPath(); g.moveTo(px, py);
        g.lineTo(px + Math.cos(fa2) * s * .3, py + Math.sin(fa2) * s * .3); g.stroke();
      }
      /* tarsus */
      g.strokeStyle = '#5d8a3a'; g.lineWidth = s * .16;
      g.beginPath(); g.moveTo(tx, ty);
      g.lineTo(tx + Math.cos(ta + sd * .5) * s * .8, ty + Math.sin(ta + sd * .5) * s * .8); g.stroke();
      g.restore();
    }

    /* triangular head that tracks its target */
    g.save(); g.translate(2.3 * s, 0); g.rotate(Math.sin(ph * .7) * .2);
    g.fillStyle = '#84b85a';
    g.beginPath();
    g.moveTo(-.55 * s, -1.15 * s);
    g.quadraticCurveTo(.5 * s, -1.25 * s, 1.05 * s, -.6 * s);
    g.quadraticCurveTo(1.35 * s, 0, 1.05 * s, .6 * s);
    g.quadraticCurveTo(.5 * s, 1.25 * s, -.55 * s, 1.15 * s);
    g.closePath(); g.fill();
    g.strokeStyle = '#22380f'; g.lineWidth = s * .13; g.stroke();
    for (const sd of [-1, 1]) {
      const ey = g.createRadialGradient(.15 * s, sd * s * .82, s * .06, .3 * s, sd * s * .86, s * .56);
      ey.addColorStop(0, '#f4f8dc'); ey.addColorStop(.55, '#c6dc90'); ey.addColorStop(1, '#4f6d2c');
      g.fillStyle = ey;
      g.beginPath(); g.ellipse(.25 * s, sd * s * .84, s * .52, s * .44, sd * .34, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(34,56,15,.6)'; g.lineWidth = s * .08; g.stroke();
      g.fillStyle = '#14200a';
      g.beginPath(); g.arc(.4 * s, sd * s * .88, s * .15, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.beginPath(); g.arc(.48 * s, sd * s * .8, s * .06, 0, TAU); g.fill();
    }
    /* three ocelli + palps */
    g.fillStyle = '#3f6626';
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(.55 * s, i * s * .22, s * .07, 0, TAU); g.fill(); }
    g.strokeStyle = '#6a9a42'; g.lineWidth = s * .11; g.lineCap = 'round';
    for (const sd of [-1, 1]) {
      const wav = Math.sin(ph * 1.6 + sd * 1.4) * .3;
      g.beginPath(); g.moveTo(.9 * s, sd * s * .38);
      g.quadraticCurveTo(2.4 * s, sd * (s * .95 + wav * s), 3.6 * s, sd * (s * .5 + wav * s * 2));
      g.stroke();
    }
    g.restore();
    g.restore();
  };

  /* ================= CENTIPEDE ============================== */
  /* The body follows a chain of trailing points, so it snakes on
     its own instead of being one rigid rotated sprite. */
  bugs.centipede = function (g, o) {
    const s = o.size, ph = o.phase, segs = o.segs;
    if (!segs || segs.length < 2) return;
    const n = segs.length;

    for (let i = n - 1; i >= 0; i--) {
      const p = segs[i];
      const nx = i > 0 ? segs[i - 1] : p;
      const a = Math.atan2(nx.y - p.y, nx.x - p.x) || 0;
      const taper = Math.sin(Math.min(1, (i + .6) / n) * Math.PI * .92);
      const w = s * (.72 + 1.05 * taper);

      g.save(); g.translate(p.x, p.y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.26)';
      g.beginPath(); g.ellipse(1.6, 2.6, w * 1.3, w * .95, 0, 0, TAU); g.fill();

      /* one leg pair per segment, rippling as a metachronal wave */
      for (const sd of [-1, 1]) {
        const sw = Math.sin(ph * 1.5 - i * .58 + (sd > 0 ? 0 : Math.PI));
        const ang = sd * (Math.PI / 2 - .3 - sw * .46);
        limb(g, 0, sd * w * .6, ang, w * 3.0, s * .22, sd, '#f0ae54', '#4e2404', .5);
      }
      /* the long trailing ultimate legs */
      if (i === n - 1) {
        for (const sd of [-1, 1]) {
          limb(g, -w * .6, sd * w * .4, sd * (Math.PI / 2 + 1.05), w * 4.2, s * .2, sd, '#f0ae54', '#4e2404', .3);
        }
      }

      /* overlapping tergite plate */
      const gr = g.createLinearGradient(0, -w, 0, w);
      gr.addColorStop(0, '#f0ac54'); gr.addColorStop(.4, '#cf7420');
      gr.addColorStop(.75, '#9a4a0e'); gr.addColorStop(1, '#66300a');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(w * .95, -w * .82);
      g.quadraticCurveTo(w * 1.25, 0, w * .95, w * .82);
      g.quadraticCurveTo(0, w * 1.12, -w * .95, w * .78);
      g.quadraticCurveTo(-w * 1.15, 0, -w * .95, -w * .78);
      g.quadraticCurveTo(0, -w * 1.12, w * .95, -w * .82);
      g.closePath(); g.fill();
      g.strokeStyle = '#4e2404'; g.lineWidth = s * .16; g.stroke();
      /* leading edge shadow, so plates read as overlapping */
      g.strokeStyle = 'rgba(60,26,4,.45)'; g.lineWidth = s * .2;
      g.beginPath();
      g.moveTo(w * .92, -w * .78); g.quadraticCurveTo(w * 1.2, 0, w * .92, w * .78); g.stroke();
      g.fillStyle = 'rgba(255,228,172,.34)';
      g.beginPath(); g.ellipse(0, -w * .48, w * .66, w * .24, 0, 0, TAU); g.fill();

      /* head segment */
      if (i === 0) {
        const hd = g.createRadialGradient(w * .7, -w * .3, w * .2, w * .8, 0, w * 1.5);
        hd.addColorStop(0, '#d2691a'); hd.addColorStop(1, '#7c3606');
        g.fillStyle = hd;
        g.beginPath(); g.ellipse(w * .85, 0, w * 1.22, w * 1.0, 0, 0, TAU); g.fill();
        g.strokeStyle = '#4a1f04'; g.lineWidth = s * .16; g.stroke();
        g.fillStyle = '#120802';
        for (const sd of [-1, 1]) {
          g.beginPath(); g.ellipse(w * 1.25, sd * w * .46, w * .22, w * .18, 0, 0, TAU); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,.4)';
        g.beginPath(); g.arc(w * 1.3, -w * .5, w * .07, 0, TAU); g.fill();
        /* forcipules — the venom claws */
        const bite = o.bite ? Math.abs(Math.sin(ph * 3)) * .6 : .12;
        for (const sd of [-1, 1]) {
          g.strokeStyle = '#3a1703'; g.lineWidth = s * .34; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(w * 1.7, sd * w * .5);
          g.quadraticCurveTo(w * 2.7, sd * w * (.95 + bite), w * 3.1, sd * w * (.2 + bite));
          g.stroke();
          g.strokeStyle = '#7c3606'; g.lineWidth = s * .18;
          g.beginPath();
          g.moveTo(w * 1.7, sd * w * .5);
          g.quadraticCurveTo(w * 2.6, sd * w * (.9 + bite), w * 2.95, sd * w * (.25 + bite));
          g.stroke();
        }
        /* long segmented antennae */
        g.strokeStyle = '#cf7420'; g.lineWidth = s * .17; g.lineCap = 'round';
        for (const sd of [-1, 1]) {
          const wav = Math.sin(ph * 2 + sd) * .34;
          g.beginPath(); g.moveTo(w * 1.75, sd * w * .3);
          g.bezierCurveTo(w * 3.0, sd * (w * 1.0 + wav * w),
            w * 4.2, sd * (w * .6 + wav * w * 2),
            w * 5.0, sd * (w * 1.1 + wav * w * 2.4));
          g.stroke();
        }
      }
      g.restore();
    }
  };

  /* ================= FLOATING HEALTH BAR ==================== */
  bugs.healthBar = function (g, x, y, w, frac, disp, label, tint) {
    const h = 9;
    g.save(); g.translate(x - w / 2, y);
    g.fillStyle = 'rgba(0,0,0,.62)';
    U.roundRect(g, -2, -2, w + 4, h + 4, 6); g.fill();
    g.strokeStyle = 'rgba(255,207,107,.5)'; g.lineWidth = 1.2;
    U.roundRect(g, -2, -2, w + 4, h + 4, 6); g.stroke();

    /* the lagging white "damage" bar behind the live one */
    g.fillStyle = 'rgba(255,255,255,.34)';
    U.roundRect(g, 0, 0, w * disp, h, 4); g.fill();

    const gr = g.createLinearGradient(0, 0, w, 0);
    if (frac > .5) { gr.addColorStop(0, '#9ee06a'); gr.addColorStop(1, '#4fae2f'); }
    else if (frac > .25) { gr.addColorStop(0, '#ffd166'); gr.addColorStop(1, '#e89a1c'); }
    else { gr.addColorStop(0, '#ff8a6a'); gr.addColorStop(1, '#c62a12'); }
    g.fillStyle = gr;
    U.roundRect(g, 0, 0, Math.max(0, w * frac), h, 4); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)';
    U.roundRect(g, 1, 1, Math.max(0, w * frac - 2), h * .42, 3); g.fill();

    /* segment ticks */
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo(w * i / 4, 0); g.lineTo(w * i / 4, h); g.stroke();
    }
    if (label) {
      g.font = '700 11px "Trebuchet MS", system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.fillStyle = 'rgba(0,0,0,.8)';
      g.fillText(label, w / 2 + 1, -5 + 1);
      g.fillStyle = tint || '#ffd9a0';
      g.fillText(label, w / 2, -5);
    }
    g.restore();
  };
})();

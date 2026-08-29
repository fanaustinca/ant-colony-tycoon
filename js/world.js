/* ============================================================
   Ant Colony Tycoon — world.js
   The simulation: economy, ant AI, enemy waves and combat.
   Nothing in here touches the DOM; ui.js reads this state.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util;

  /* Design-space: everything is authored against 1280x720 and
     letterboxed to fit, so the layout is identical in a headless
     1280x720 shot and on a phone. */
  const W = (ACT.W = 1280), H = (ACT.H = 720);
  const COLONY = (ACT.COLONY = { x: 640, y: 356, r: 54 });

  /* Creatures stay inside this band so nothing important ever ends
     up under the top bar or the recruitment bar. */
  const BAND = (ACT.BAND = { l: 30, r: W - 30, t: 100, b: 584 });
  function pen(e) {
    if (!e.entered) {
      if (e.x > BAND.l && e.x < BAND.r && e.y > BAND.t && e.y < BAND.b) e.entered = true;
      return;
    }
    e.x = U.clamp(e.x, BAND.l, BAND.r);
    e.y = U.clamp(e.y, BAND.t, BAND.b);
  }

  const PILES = (ACT.PILES = [
    { res: 'leaf', x: 244, y: 208, r: 78, icon: '\u{1F343}', name: 'Leaves', bob: 0 },
    { res: 'shroom', x: 1036, y: 208, r: 76, icon: '\u{1F344}', name: 'Mushrooms', bob: 0 },
    { res: 'dew', x: 640, y: 522, r: 74, icon: '\u{1F36F}', name: 'Honeydew', bob: 0 }
  ]);

  /* ---------- unit catalogue ------------------------------- */
  const UNITS = (ACT.UNITS = {
    worker: {
      key: 'worker', name: 'Worker', kind: 'ant', pal: 'worker',
      cost: { leaf: 250 },
      size: 3.3, speed: 96, hp: 30, dmg: 4, range: 22, atk: 1.0,
      carry: 10, harvest: .9
    },
    super: {
      key: 'super', name: 'Super Worker', kind: 'ant', pal: 'super',
      cost: { leaf: 900, shroom: 400 },
      size: 4.0, speed: 140, hp: 55, dmg: 8, range: 24, atk: 1.0,
      carry: 38, harvest: .7
    },
    war: {
      key: 'war', name: 'War Ant', kind: 'ant', pal: 'war', warrior: true,
      cost: { shroom: 700, dew: 500 },
      size: 4.4, speed: 96, hp: 150, dmg: 20, range: 30, atk: .8
    },
    tarantula: {
      key: 'tarantula', name: 'Tarantula', kind: 'tarantula', warrior: true,
      cost: { leaf: 2500, shroom: 1800, dew: 1400 },
      size: 5.6, speed: 76, hp: 520, dmg: 62, range: 44, atk: 1.1
    }
  });
  ACT.UNIT_ORDER = ['worker', 'super', 'war', 'tarantula'];

  /* ---------- enemy catalogue ------------------------------ */
  const FOES = (ACT.FOES = {
    beetle: { key: 'beetle', name: 'Armored Beetle', draw: 'beetle', hp: 130, dmg: 10, speed: 26, size: 5.0, range: 30, atk: 1.2, bounty: { leaf: 45, shroom: 15 } },
    stinkbug: { key: 'stinkbug', name: 'Stink Bug', draw: 'stinkbug', hp: 95, dmg: 7, speed: 32, size: 4.6, range: 34, atk: 1.3, aura: 26, bounty: { leaf: 30, dew: 20 } },
    scorpion: { key: 'scorpion', name: 'Sand Scorpion', draw: 'scorpion', hp: 320, dmg: 26, speed: 34, size: 5.2, range: 40, atk: 1.2, boss: true, bounty: { shroom: 120, dew: 90 } },
    mantis: { key: 'mantis', name: 'Praying Mantis', draw: 'mantis', hp: 520, dmg: 34, speed: 40, size: 5.4, range: 54, atk: .95, boss: true, bounty: { leaf: 260, shroom: 180, dew: 120 } },
    centipede: { key: 'centipede', name: 'Giant Centipede', draw: 'centipede', hp: 760, dmg: 28, speed: 52, size: 4.6, range: 42, atk: .7, boss: true, segs: 13, bounty: { leaf: 320, shroom: 240, dew: 220 } }
  });

  /* ---------- state ---------------------------------------- */
  const S = (ACT.state = {
    t: 0,
    res: { leaf: 400, shroom: 0, dew: 0 },
    owned: { worker: 0, super: 0, war: 0, tarantula: 0 },
    ants: [],
    foes: [],
    fx: [],
    nest: 1,             // colony integrity 0..1
    wave: 1,
    waveIn: 34,
    raids: 0,
    paused: false,
    nextId: 1
  });

  /* Flat pricing: a worker costs the same at ant 10 and ant 10,000.
     Income is linear in colony size, so growth compounds instead of
     grinding to a halt against an exponential price curve. */
  ACT.cost = function (key) { return UNITS[key].cost; };
  ACT.canAfford = function (c) {
    for (const r in c) if (S.res[r] < c[r]) return false;
    return true;
  };
  ACT.antCount = function () { return S.ants.length; };
  ACT.power = function () {
    let p = 0;
    for (const a of S.ants) p += a.def.hp * .25 + a.def.dmg * 2 + (a.def.warrior ? 20 : 4);
    return Math.round(p);
  };

  /* ---------- effects -------------------------------------- */
  const FX_CAP = 180;
  function fx(o) {
    if (S.fx.length >= FX_CAP) S.fx.shift();
    o.age = 0; o.life = o.life || 1; S.fx.push(o); return o;
  }
  /* One float per delivery reads well at 20 ants and is a blizzard
     at 2000, so sample them once the colony gets big. */
  function crowded() { return S.ants.length > 90; }
  const RES_COL = (ACT.RES_COL = { leaf: '#9ee06a', shroom: '#f0dcc0', dew: '#ffd166' });
  ACT.floatText = function (x, y, text, col, big, icon) {
    fx({ kind: 'text', x, y, vy: -34, text, col: col || '#ffe6bb', life: 1.35, big: !!big, icon });
  };
  ACT.spark = function (x, y, col, n) {
    for (let i = 0; i < (n || 6); i++) {
      const a = Math.random() * U.TAU, sp = U.rand(40, 130);
      fx({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col: col || '#ffcf6b', life: U.rand(.28, .5) });
    }
  };
  function dust(x, y) {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * U.TAU;
      fx({ kind: 'dust', x, y, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, r: U.rand(3, 8), life: U.rand(.5, .9) });
    }
  }

  /* ---------- recruiting ----------------------------------- */
  /* `scatter` places the ant somewhere along its commute instead of
     at the hole — a hundred ants spawned on one spot is a brown blob,
     the same hundred spread over their trails is a working colony. */
  ACT.spawnAnt = function (key, silent, scatter) {
    const d = UNITS[key];
    const a = Math.random() * U.TAU, rr = COLONY.r * U.rand(.2, .7);
    const ant = {
      id: S.nextId++, key, def: d,
      x: COLONY.x + Math.cos(a) * rr, y: COLONY.y + Math.sin(a) * rr * .8, entered: true,
      ang: a, phase: Math.random() * U.TAU,
      hp: d.hp, maxhp: d.hp,
      state: d.warrior ? 'guard' : 'out',
      pile: PILES[S.ants.filter(x => !x.def.warrior).length % 3],
      timer: 0, carry: null, carryAmt: 0, atkCd: 0, target: null,
      orbit: Math.random() * U.TAU, slow: 0, jit: U.rand(.88, 1.12)
    };
    if (scatter) {
      if (d.warrior) {
        const rr = 100 + (ant.id % 7) * 21;
        ant.x = COLONY.x + Math.cos(ant.orbit) * rr;
        ant.y = COLONY.y + Math.sin(ant.orbit) * rr * .72;
      } else {
        const p = ant.pile, t = Math.random();
        ant.x = U.lerp(COLONY.x, p.x, t) + U.rand(-20, 20);
        ant.y = U.lerp(COLONY.y, p.y, t) + U.rand(-16, 16);
        if (Math.random() < .5) {
          ant.state = 'home';
          ant.carry = p.res; ant.carryAmt = d.carry;
          ant.ang = Math.atan2(COLONY.y - ant.y, COLONY.x - ant.x);
        } else {
          ant.ang = Math.atan2(p.y - ant.y, p.x - ant.x);
        }
      }
      ant.phase = Math.random() * U.TAU;
    }
    S.ants.push(ant);
    if (!silent) { dust(ant.x, ant.y); }
    return ant;
  };

  ACT.buy = function (key) {
    const c = ACT.cost(key);
    const free = !!(ACT.dev && ACT.dev.freeBuy);
    if (!free && !ACT.canAfford(c)) return false;
    if (!free) for (const r in c) S.res[r] -= c[r];
    S.owned[key]++;
    const a = ACT.spawnAnt(key);
    ACT.floatText(a.x, a.y - 26, UNITS[key].name + ' ready', '#9ee06a');
    ACT.poki.event && ACT.poki.event('recruit', { unit: key });
    return true;
  };

  ACT.grant = function (r, n) { S.res[r] += n; };

  /* The opening position: a working colony, not four ants and a hole. */
  ACT.START = { worker: 100, war: 4 };
  ACT.startColony = function () {
    for (const key in ACT.START) {
      for (let i = 0; i < ACT.START[key]; i++) { ACT.spawnAnt(key, true, true); S.owned[key]++; }
    }
  };

  /* ---------- wave director -------------------------------- */
  function spawnFoe(key, mult) {
    const d = FOES[key];
    const edge = U.randInt(0, 2);
    let x, y;
    if (edge === 0) { x = U.rand(120, W - 120); y = -70; }
    else if (edge === 1) { x = W + 80; y = U.rand(BAND.t, BAND.b); }
    else { x = -80; y = U.rand(BAND.t, BAND.b); }
    const hp = Math.round(d.hp * mult);
    const f = {
      id: S.nextId++, key, def: d, x, y,
      ang: Math.atan2(COLONY.y - y, COLONY.x - x),
      phase: Math.random() * U.TAU,
      hp, maxhp: hp, disp: 1, dmg: d.dmg * (.7 + mult * .3),
      atkCd: 0, target: null, boss: !!d.boss, bite: false, dying: 0, entered: false
    };
    if (d.segs) {
      f.segs = [];
      for (let i = 0; i < d.segs; i++) f.segs.push({ x, y });
    }
    S.foes.push(f);
    return f;
  }
  ACT.spawnFoe = spawnFoe;

  function launchWave() {
    const w = S.wave;
    const mult = 1 + (w - 1) * .22;
    const n = Math.min(1 + Math.floor(w * .4), 5);
    for (let i = 0; i < n; i++) {
      const key = w < 3 ? 'beetle' : U.pick(['beetle', 'beetle', 'stinkbug']);
      setTimeout(() => { if (!S.paused) spawnFoe(key, mult); }, i * 900);
    }
    if (w % 4 === 0) {
      const boss = w % 12 === 0 ? 'centipede' : w % 8 === 0 ? 'mantis' : 'scorpion';
      spawnFoe(boss, mult * 1.15);
      ACT.toast && ACT.toast(ACT.icons.at('warn', 15) + ' ' + FOES[boss].name + ' incoming!');
    }
    ACT.toast && ACT.toast(ACT.icons.at('ant', 16) + ' Wave ' + w + ' \u2014 defend the nest');
    S.wave++;
  }
  ACT.launchWave = launchWave;

  /* ---------- helpers -------------------------------------- */
  function steer(e, tx, ty, dt, speed) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
    const sp = speed * (e.slow > 0 ? .6 : 1);
    e.x += (dx / d) * sp * dt;
    e.y += (dy / d) * sp * dt;
    e.ang = U.angLerp(e.ang, Math.atan2(dy, dx), Math.min(1, dt * 9));
    e.phase += dt * (5 + sp * .1);
    return d;
  }
  function nearestFoe(x, y, maxD) {
    let best = null, bd = maxD * maxD;
    for (const f of S.foes) {
      if (f.dying) continue;
      const d = U.dist2(x, y, f.x, f.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }
  function nearestAnt(x, y, maxD) {
    let best = null, bd = maxD * maxD;
    for (const a of S.ants) {
      const d = U.dist2(x, y, a.x, a.y);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }

  function killAnt(a, i) {
    S.ants.splice(i, 1);
    if (!crowded() || Math.random() < .2) {
      ACT.spark(a.x, a.y, '#c76a3a', 8);
      ACT.floatText(a.x, a.y - 14, 'KO', '#ff9a72');
    }
    /* Defeated units always come back — the colony rebuilds them. */
    S.pending = S.pending || [];
    S.pending.push({ key: a.key, at: S.t + 7 });
  }

  /* ---------- main tick ------------------------------------ */
  ACT.update = function (dt) {
    if (S.paused) { S.t += dt * 0; return; }
    S.t += dt;

    /* respawn queue */
    if (S.pending && S.pending.length) {
      for (let i = S.pending.length - 1; i >= 0; i--) {
        if (S.t >= S.pending[i].at) {
          const r = S.pending.splice(i, 1)[0];
          const a = ACT.spawnAnt(r.key);
          if (!crowded()) ACT.floatText(a.x, a.y - 24, 'respawned', '#9ee06a');
        }
      }
    }

    /* waves */
    if (!(ACT.dev && ACT.dev.peace)) {
      S.waveIn -= dt;
      if (S.waveIn <= 0) { launchWave(); S.waveIn = Math.max(30, 48 - S.wave * .6); }
    }

    /* nest slowly heals */
    if (S.nest < 1) S.nest = Math.min(1, S.nest + dt * .012);

    for (const p of PILES) p.bob *= Math.pow(.06, dt);

    /* ---- ants ---- */
    for (let i = S.ants.length - 1; i >= 0; i--) {
      const a = S.ants[i];
      if (a.hp <= 0) { killAnt(a, i); continue; }
      a.slow = Math.max(0, a.slow - dt);
      a.atkCd -= dt;
      a.bite = false;

      const foe = nearestFoe(a.x, a.y, a.def.warrior ? 520 : 96);

      if (foe && (a.def.warrior || U.dist(a.x, a.y, foe.x, foe.y) < 70)) {
        const d = steer(a, foe.x, foe.y, dt, a.def.speed);
        if (d < a.def.range + foe.def.size * 3) {
          a.bite = true;
          if (a.atkCd <= 0) {
            a.atkCd = a.def.atk;
            foe.hp -= a.def.dmg;
            ACT.spark(foe.x, foe.y, '#ffd166', 4);
            if (foe.hp <= 0 && !foe.dying) foe.dying = .55;
          }
        }
      } else if (a.def.warrior) {
        /* patrol a slow ring around the nest */
        a.orbit += dt * .35;
        const rr = 100 + (a.id % 7) * 21;
        steer(a, COLONY.x + Math.cos(a.orbit) * rr, COLONY.y + Math.sin(a.orbit) * rr * .72, dt, a.def.speed * .5);
      } else {
        /* forage loop: nest -> pile -> nest */
        if (a.state === 'out') {
          const p = a.pile;
          const d = steer(a, p.x, p.y, dt, a.def.speed);
          if (d < p.r * .62) { a.state = 'harvest'; a.timer = a.def.harvest; }
        } else if (a.state === 'harvest') {
          a.timer -= dt;
          a.phase += dt * 9;
          a.ang = U.angLerp(a.ang, Math.atan2(a.pile.y - a.y, a.pile.x - a.x), dt * 6);
          if (a.timer <= 0) {
            a.carry = a.pile.res;
            a.carryAmt = a.def.carry;
            a.pile.bob = 3;
            if (!crowded() || Math.random() < .1) {
              ACT.spark(a.x, a.y - 6, a.carry === 'leaf' ? '#9ee06a' : a.carry === 'shroom' ? '#e6c9a8' : '#ffc94d', 4);
            }
            a.state = 'home';
          }
        } else if (a.state === 'home') {
          const d = steer(a, COLONY.x, COLONY.y, dt, a.def.speed * .92);
          if (d < COLONY.r * .8) {
            S.res[a.carry] += a.carryAmt;
            ACT.bumped && ACT.bumped(a.carry);
            if (Math.random() < Math.min(1, 40 / S.ants.length)) {
              ACT.floatText(COLONY.x + U.rand(-78, 78), COLONY.y + U.rand(-30, 6),
                '+' + a.carryAmt, RES_COL[a.carry], false, a.carry);
            }
            a.carry = null;
            a.pile = PILES[(PILES.indexOf(a.pile) + 1 + (a.id % 2)) % 3];
            a.state = 'out';
          }
        }
      }
      pen(a);
    }

    /* ---- enemies ---- */
    for (let i = S.foes.length - 1; i >= 0; i--) {
      const f = S.foes[i];
      f.phase += dt * 3.4;
      f.disp = U.lerp(f.disp, Math.max(0, f.hp / f.maxhp), Math.min(1, dt * 3.2));

      if (f.dying > 0) {
        f.dying -= dt;
        if (f.dying <= 0) {
          const b = f.def.bounty || {};
          let row = 0;
          for (const r in b) {
            const amt = Math.round(b[r] * (1 + S.wave * .06));
            S.res[r] += amt;
            ACT.floatText(f.x, f.y - 20 - row * 20, '+' + amt, RES_COL[r], true, r);
            ACT.bumped && ACT.bumped(r);
            row++;
          }
          ACT.spark(f.x, f.y, '#ff9a4a', 16);
          dust(f.x, f.y);
          if (f.boss) ACT.toast && ACT.toast(ACT.icons.at('trophy', 15) + ' ' + f.def.name + ' defeated!');
          S.foes.splice(i, 1);
        }
        continue;
      }

      f.atkCd -= dt;
      f.bite = false;

      /* stink bug haze corrodes nearby ants */
      if (f.def.aura) {
        for (const a of S.ants) {
          if (U.dist2(a.x, a.y, f.x, f.y) < Math.pow(f.def.aura * 3.4, 2)) {
            if (!(ACT.dev && ACT.dev.god)) a.hp -= dt * 4;
            a.slow = .5;
          }
        }
      }

      const prey = nearestAnt(f.x, f.y, 260);
      const tx = prey ? prey.x : COLONY.x, ty = prey ? prey.y : COLONY.y;
      const reach = f.def.range + (prey ? prey.def.size * 3 : COLONY.r);
      const d = U.dist(f.x, f.y, tx, ty);
      if (d > reach) steer(f, tx, ty, dt, f.def.speed);
      else {
        f.ang = U.angLerp(f.ang, Math.atan2(ty - f.y, tx - f.x), dt * 6);
        f.phase += dt * 4;
        f.bite = true;
        if (f.atkCd <= 0) {
          f.atkCd = f.def.atk;
          if (prey) {
            if (!(ACT.dev && ACT.dev.god)) prey.hp -= f.dmg;
            ACT.spark(prey.x, prey.y, '#e2472f', 5);
          } else {
            S.nest = Math.max(0, S.nest - f.dmg * .0012);
            /* raiders help themselves to the stores */
            for (const r in S.res) S.res[r] = Math.max(0, S.res[r] - Math.ceil(S.res[r] * .004));
            ACT.spark(COLONY.x + U.rand(-30, 30), COLONY.y + U.rand(-20, 20), '#e2472f', 4);
            if (S.nest <= 0) collapse();
          }
        }
      }

      pen(f);

      /* the centipede's body chases its own head */
      if (f.segs) {
        f.segs[0].x = f.x; f.segs[0].y = f.y;
        const gap = f.def.size * 2.1;
        for (let k = 1; k < f.segs.length; k++) {
          const p = f.segs[k - 1], c = f.segs[k];
          const dx = c.x - p.x, dy = c.y - p.y, dd = Math.hypot(dx, dy) || 1;
          if (dd > gap) { c.x = p.x + dx / dd * gap; c.y = p.y + dy / dd * gap; }
        }
      }
    }

    /* ---- effects ---- */
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const e = S.fx[i];
      e.age += dt;
      if (e.age >= e.life) { S.fx.splice(i, 1); continue; }
      if (e.vx !== undefined) { e.x += e.vx * dt; e.vx *= Math.pow(.12, dt); }
      if (e.vy !== undefined) { e.y += e.vy * dt; e.vy *= Math.pow(.4, dt); }
    }
  };

  function collapse() {
    S.raids++;
    S.nest = .65;
    let lost = '';
    for (const r in S.res) {
      const l = Math.floor(S.res[r] * .18);
      S.res[r] -= l;
      if (l) lost += (lost ? '  ' : '') + '-' + U.fmt(l);
    }
    for (const f of S.foes) if (!f.dying) f.dying = .5;
    ACT.toast && ACT.toast(ACT.icons.at('warn', 15) + ' The nest was raided! ' + lost);
    ACT.floatText(COLONY.x, COLONY.y - 40, 'RAIDED', '#ff7a5a', true);
  }
})();

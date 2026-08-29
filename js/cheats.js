/* ============================================================
   Ant Colony Tycoon — cheats.js
   Dev console. Open F12 and type cheat.help().

   Every hook this leans on is written defensively on the game side
   (`ACT.dev && ACT.dev.x`), so deleting this one <script> tag from
   index.html strips the whole cheat surface for a release build.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util, S = ACT.state;

  /* flags the simulation reads */
  const dev = (ACT.dev = {
    freeBuy: false,
    god: false,
    peace: false,
    speed: 1,
    forceWin: null
  });

  const RES = { leaf: 'Leaves', shroom: 'Mushrooms', dew: 'Honeydew' };
  const say = (msg, col) =>
    console.log('%c' + msg, 'color:' + (col || '#ffcf6b') + ';font-weight:bold');
  const warn = (msg) => console.log('%c' + msg, 'color:#ff8a6a;font-weight:bold');

  function refresh() { ACT.refreshUI && ACT.refreshUI(true); }

  function unitKey(t) {
    if (!t) return null;
    const k = String(t).toLowerCase();
    const map = {
      w: 'worker', worker: 'worker', workers: 'worker',
      s: 'super', super: 'super', superworker: 'super', 'super worker': 'super',
      war: 'war', warant: 'war', 'war ant': 'war', soldier: 'war',
      t: 'tarantula', tarantula: 'tarantula', spider: 'tarantula'
    };
    return map[k] || (ACT.UNITS[k] ? k : null);
  }
  function foeKey(t) {
    const k = String(t || '').toLowerCase().replace(/[\s_-]/g, '');
    const map = {
      beetle: 'beetle', bug: 'stinkbug', stinkbug: 'stinkbug', stink: 'stinkbug',
      scorpion: 'scorpion', mantis: 'mantis', prayingmantis: 'mantis',
      centipede: 'centipede', worm: 'centipede'
    };
    return map[k] || (ACT.FOES[k] ? k : null);
  }

  const cheat = (window.cheat = {

    /* ---------- materials ---------- */
    give(n) {
      n = n === undefined ? 10000 : Math.max(0, Math.floor(n));
      for (const r in RES) ACT.grant(r, n), ACT.bumped(r);
      refresh();
      say('+' + U.fmt(n) + ' of each resource');
      return cheat;
    },
    leaves(n) { return one('leaf', n); },
    shrooms(n) { return one('shroom', n); },
    dew(n) { return one('dew', n); },
    rich() { return cheat.set(1e9); },
    broke() { return cheat.set(0); },
    set(n) {
      n = Math.max(0, Math.floor(n || 0));
      for (const r in RES) { S.res[r] = n; ACT.bumped(r); }
      refresh();
      say('all resources set to ' + U.fmt(n));
      return cheat;
    },

    /* ---------- units ---------- */
    add(type, n) {
      const key = unitKey(type);
      if (!key) return warn('unknown unit "' + type + '" — try worker, super, war, tarantula'), cheat;
      n = Math.max(1, Math.floor(n || 1));
      for (let i = 0; i < n; i++) { ACT.spawnAnt(key, i > 40, n > 20); S.owned[key]++; }
      refresh();
      say('+' + n + ' ' + ACT.UNITS[key].name + '  (colony: ' + ACT.antCount() + ')');
      return cheat;
    },
    army(n) {
      n = Math.max(1, Math.floor(n || 100));
      for (const key of ACT.UNIT_ORDER) for (let i = 0; i < n; i++) { ACT.spawnAnt(key, true, true); S.owned[key]++; }
      refresh();
      say(n + ' of every caste  (colony: ' + ACT.antCount() + ')');
      return cheat;
    },
    free(on) {
      dev.freeBuy = on === undefined ? !dev.freeBuy : !!on;
      refresh();
      say('free recruiting ' + (dev.freeBuy ? 'ON — cards cost nothing' : 'off'));
      return cheat;
    },
    kill(n) {
      n = n === undefined ? S.ants.length : Math.floor(n);
      let k = 0;
      while (k < n && S.ants.length) { S.ants[U.randInt(0, S.ants.length - 1)].hp = -1; k++; }
      say(k + ' ants KO’d — they respawn on their own');
      return cheat;
    },

    /* ---------- enemies ---------- */
    foe(type, n) {
      const key = foeKey(type);
      if (!key) return warn('unknown enemy — try beetle, stinkbug, scorpion, mantis, centipede'), cheat;
      n = Math.max(1, Math.floor(n || 1));
      for (let i = 0; i < n; i++) ACT.spawnFoe(key, 1 + (S.wave - 1) * .22);
      say('+' + n + ' ' + ACT.FOES[key].name);
      return cheat;
    },
    boss(type) { return cheat.foe(type || U.pick(['scorpion', 'mantis', 'centipede'])); },
    wave(n) {
      if (n !== undefined) { S.wave = Math.max(1, Math.floor(n)); refresh(); }
      say('wave ' + S.wave + ' — next in ' + Math.ceil(S.waveIn) + 's');
      return cheat;
    },
    nextwave() { S.waveIn = 0; say('wave incoming'); return cheat; },
    clear() {
      const n = S.foes.length;
      for (const f of S.foes) if (!f.dying) f.dying = .4;
      say(n + ' enemies cleared');
      return cheat;
    },
    peace(on) {
      dev.peace = on === undefined ? !dev.peace : !!on;
      say('wave spawning ' + (dev.peace ? 'PAUSED' : 'resumed'));
      return cheat;
    },
    god(on) {
      dev.god = on === undefined ? !dev.god : !!on;
      say('god mode ' + (dev.god ? 'ON — ants take no damage' : 'off'));
      return cheat;
    },

    /* ---------- flow ---------- */
    speed(x) {
      dev.speed = U.clamp(x === undefined ? 1 : +x || 1, .1, 8);
      say('sim speed x' + dev.speed);
      return cheat;
    },
    win() { dev.forceWin = true; say('next battle: forced WIN'); return cheat; },
    lose() { dev.forceWin = false; say('next battle: forced LOSS'); return cheat; },
    fair() { dev.forceWin = null; say('battle outcome back to 75% win'); return cheat; },
    battle() { ACT.battle.open(); return cheat; },
    supplies() {
      const scale = 40 + S.wave * 26;
      const drop = { leaf: scale * 2.6, shroom: scale * 1.4, dew: scale };
      for (const r in drop) { ACT.grant(r, Math.round(drop[r])); ACT.bumped(r); }
      refresh();
      say('supply drop granted (no ad)');
      return cheat;
    },
    nest(v) {
      S.nest = U.clamp(v === undefined ? 1 : +v, 0, 1);
      say('nest integrity ' + Math.round(S.nest * 100) + '%');
      return cheat;
    },

    /* ---------- inspection ---------- */
    stats() {
      console.table({
        Leaves: { value: Math.floor(S.res.leaf) },
        Mushrooms: { value: Math.floor(S.res.shroom) },
        Honeydew: { value: Math.floor(S.res.dew) },
        Ants: { value: S.ants.length },
        Respawning: { value: (S.pending || []).length },
        Enemies: { value: S.foes.length },
        Wave: { value: S.wave },
        'Next wave (s)': { value: Math.ceil(S.waveIn) },
        'Nest %': { value: Math.round(S.nest * 100) },
        Power: { value: ACT.power() },
        Effects: { value: S.fx.length }
      });
      console.table(S.owned);
      return cheat;
    },
    fps(frames) {
      const want = frames || 90, t = [];
      let last = performance.now();
      say('measuring ' + want + ' frames…');
      (function tick() {
        const now = performance.now();
        t.push(now - last); last = now;
        if (t.length < want) return requestAnimationFrame(tick);
        t.sort((a, b) => a - b);
        const med = t[t.length >> 1];
        say('median ' + med.toFixed(1) + 'ms  ≈' + Math.round(1000 / med) +
          'fps   p95 ' + t[Math.floor(t.length * .95)].toFixed(1) + 'ms   ants ' +
          S.ants.length + '  enemies ' + S.foes.length, '#9ee06a');
      })();
      return cheat;
    },
    reset() {
      S.ants.length = 0; S.foes.length = 0; S.fx.length = 0; S.pending = [];
      for (const k in S.owned) S.owned[k] = 0;
      S.res = { leaf: 400, shroom: 0, dew: 0 };
      S.wave = 1; S.waveIn = 34; S.nest = 1;
      ACT.startColony();
      refresh();
      say('colony reset to a fresh start');
      return cheat;
    },

    help() {
      say('\u{1F41C}  ANT COLONY TYCOON — dev console');
      console.table([
        { call: 'cheat.give(n)', does: 'grant n of every resource (default 10000)' },
        { call: 'cheat.leaves(n) / .shrooms(n) / .dew(n)', does: 'grant one resource' },
        { call: 'cheat.set(n) / .rich() / .broke()', does: 'set every resource to n / 1e9 / 0' },
        { call: 'cheat.add(type, n)', does: 'recruit free: worker, super, war, tarantula' },
        { call: 'cheat.army(n)', does: 'n of every caste at once' },
        { call: 'cheat.free()', does: 'toggle: recruitment cards cost nothing' },
        { call: 'cheat.kill(n)', does: 'KO n ants to watch them respawn' },
        { call: 'cheat.foe(type, n)', does: 'spawn beetle/stinkbug/scorpion/mantis/centipede' },
        { call: 'cheat.boss()', does: 'spawn a random boss' },
        { call: 'cheat.wave(n) / .nextwave()', does: 'set the wave number / trigger one now' },
        { call: 'cheat.clear() / .peace()', does: 'kill all enemies / stop wave spawning' },
        { call: 'cheat.god()', does: 'toggle: ants take no damage' },
        { call: 'cheat.speed(x)', does: 'simulation speed 0.1 to 8' },
        { call: 'cheat.win() / .lose() / .fair()', does: 'force the next battle result' },
        { call: 'cheat.battle() / .supplies()', does: 'open a battle / free supply drop' },
        { call: 'cheat.nest(v)', does: 'set nest integrity 0 to 1' },
        { call: 'cheat.stats() / .fps() / .reset()', does: 'dump state / measure frames / restart' }
      ]);
      say('calls chain: cheat.rich().army(50).god().speed(4)', '#9ee06a');
      return cheat;
    }
  });

  function one(res, n) {
    n = n === undefined ? 10000 : Math.floor(n);
    ACT.grant(res, n); ACT.bumped(res); refresh();
    say('+' + U.fmt(n) + ' ' + RES[res]);
    return cheat;
  }

  say('\u{1F41C} Ant Colony Tycoon dev console ready — type  cheat.help()');
})();

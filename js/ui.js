/* ============================================================
   Ant Colony Tycoon — ui.js
   DOM layer: counters, recruitment cards, toasts, rewarded ad.
   The canvas never draws UI chrome, so text stays crisp at any
   resolution and the bars read cleanly in a headless screenshot.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util, S = ACT.state;
  const $ = (s) => document.querySelector(s);
  const ICON = (k, px) => ACT.icons.at(k, px || 13);

  /* paint every [data-ic] placeholder in the markup */
  for (const el of document.querySelectorAll('[data-ic]')) el.innerHTML = ACT.icons[el.dataset.ic];
  const CHIP = { leaf: $('#resLeaf'), shroom: $('#resShroom'), dew: $('#resDew') };

  /* ---------- little unit portraits ------------------------ */
  ACT.portrait = function (cv, kind, palKey) {
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    g.translate(cv.width / 2, cv.height / 2);
    const s = cv.width / 92;
    g.scale(s, s);

    if (kind === 'unknown') {
      g.fillStyle = 'rgba(255,207,107,.16)';
      g.beginPath(); g.arc(0, 0, 30, 0, U.TAU); g.fill();
      g.fillStyle = 'rgba(255,207,107,.75)';
      g.font = '700 42px "Trebuchet MS", system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', 0, 2);
      g.restore(); return;
    }
    const o = {
      x: 0, y: 0, ang: -.32, phase: 1.1, size: kind === 'tarantula' ? 6.2 : 7.4,
      pal: ACT.bugs.PAL[palKey || 'worker'], warrior: kind === 'war' || kind === 'tarantula'
    };
    if (kind === 'tarantula') { o.size = 5.6; ACT.bugs.tarantula(g, o); }
    else ACT.bugs.ant(g, o);
    g.restore();
  };

  /* ---------- toasts --------------------------------------- */
  const toastBox = $('#toasts');
  ACT.toast = function (msg) {
    const d = document.createElement('div');
    d.className = 'toast'; d.innerHTML = msg;
    toastBox.appendChild(d);
    while (toastBox.children.length > 4) toastBox.removeChild(toastBox.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 420); }, 2600);
  };

  ACT.bumped = function (r) {
    const c = CHIP[r]; if (!c) return;
    c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  };

  /* ---------- recruitment cards ---------------------------- */
  const cards = [...document.querySelectorAll('.card')];
  for (const c of cards) {
    const key = c.dataset.unit;
    ACT.portrait(c.querySelector('canvas'), key,
      key === 'war' ? 'war' : key === 'super' ? 'super' : 'worker');
    c.addEventListener('click', () => tryBuy(key, c));
  }

  function tryBuy(key, card) {
    if (ACT.buy(key)) {
      card.classList.remove('buy'); void card.offsetWidth; card.classList.add('buy');
      refresh(true);
    } else {
      ACT.toast('Not enough resources for a ' + ACT.UNITS[key].name);
    }
  }

  document.addEventListener('keydown', (e) => {
    const i = '1234'.indexOf(e.key);
    if (i >= 0) { const k = ACT.UNIT_ORDER[i]; tryBuy(k, cards[i]); }
    if (e.key === 'b' || e.key === 'B') ACT.battle.open();
  });

  /* ---------- rewarded ad ---------------------------------- */
  const adBtn = $('#adBtn');
  let adCool = 0;
  adBtn.addEventListener('click', () => {
    if (adCool > 0 || ACT.battle.busy) return;
    adBtn.disabled = true;
    ACT.poki.rewardedBreak((ok) => {
      /* No SDK present (local preview) still pays out, so the loop
         is testable; on Poki `ok` is false when the ad was skipped. */
      const paid = ok || !ACT.poki.available;
      if (paid) {
        const scale = 40 + S.wave * 26;
        const drop = { leaf: Math.round(scale * 2.6), shroom: Math.round(scale * 1.4), dew: Math.round(scale) };
        let msg = ACT.icons.at('box', 15) + ' Supply drop: ';
        for (const r in drop) { ACT.grant(r, drop[r]); ACT.bumped(r); msg += ' ' + ICON(r, 14) + '+' + U.fmt(drop[r]) + ' '; }
        ACT.toast(msg);
        ACT.floatText(ACT.COLONY.x, ACT.COLONY.y - 46, 'SUPPLY DROP', '#7fd0ff', true);
        ACT.spark(ACT.COLONY.x, ACT.COLONY.y, '#7fd0ff', 20);
        adCool = 45;
      } else {
        ACT.toast('Ad skipped — no supplies this time');
        adCool = 8;
      }
      ACT.poki.gameplayStart();
      refresh(true);
    });
  });

  /* ---------- battle wiring -------------------------------- */
  $('#battleBtn').addEventListener('click', () => ACT.battle.open());
  $('#modalBtn').addEventListener('click', () => ACT.battle.close());

  /* ---------- per-frame refresh ---------------------------- */
  const nums = {
    leaf: CHIP.leaf.querySelector('.num'),
    shroom: CHIP.shroom.querySelector('.num'),
    dew: CHIP.dew.querySelector('.num')
  };
  let shown = { leaf: -1, shroom: -1, dew: -1 };

  function costHTML(c) {
    let h = '';
    for (const r in c) h += '<span>' + ICON(r, 14) + U.fmt(c[r]) + '</span>';
    return h;
  }

  let lastCost = ['', '', '', ''];
  function refresh(force) {
    for (const r in nums) {
      const v = Math.floor(S.res[r]);
      if (v !== shown[r]) { shown[r] = v; nums[r].textContent = U.fmt(v); }
    }
    for (let i = 0; i < cards.length; i++) {
      const key = cards[i].dataset.unit;
      const c = ACT.cost(key);
      const h = costHTML(c);
      if (force || h !== lastCost[i]) {
        cards[i].querySelector('.cost').innerHTML = h;
        cards[i].querySelector('.own').textContent = 'x' + S.owned[key];
        lastCost[i] = h;
      }
      cards[i].classList.toggle('poor', !ACT.canAfford(c));
    }
    $('#colonyChip').innerHTML = 'Colony<b>' + ACT.antCount() + ' ants</b>';
    $('#waveChip').innerHTML = 'Wave<b>' + S.wave + '</b>';
  }
  ACT.refreshUI = refresh;

  ACT.tickUI = function (dt) {
    if (adCool > 0) {
      adCool -= dt;
      if (adCool <= 0) {
        adCool = 0; adBtn.disabled = false;
        adBtn.querySelector('.t2').textContent = 'Watch & earn';
      } else {
        adBtn.querySelector('.t2').textContent = 'Ready in ' + Math.ceil(adCool) + 's';
      }
    }
    refresh(false);
  };

  refresh(true);
})();

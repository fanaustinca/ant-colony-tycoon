/* ============================================================
   Ant Colony Tycoon — battle.js
   The multiplayer button is a UI simulation: it looks for a live
   opponent, never finds one in this prototype, and falls back to
   a "Colony Bot". You win 75% of those, and a win takes half of
   the opponent's stockpile. Losses only cost time — knocked-out
   ants respawn automatically.
   ============================================================ */
(function () {
  const ACT = window.ACT, U = ACT.util;

  const WIN_RATE = .75;
  const BOT_NAME = 'Colony Bot';

  const B = (ACT.battle = { busy: false });

  const $ = (s) => document.querySelector(s);
  const veil = () => $('#veil');

  function setBar(pct, ms) {
    const f = $('#barfill');
    f.style.transition = 'width ' + (ms || 250) + 'ms linear';
    f.style.width = pct + '%';
  }

  function knockout(n) {
    const S = ACT.state;
    S.pending = S.pending || [];
    for (let i = 0; i < n && S.ants.length; i++) {
      const idx = U.randInt(0, S.ants.length - 1);
      const a = S.ants.splice(idx, 1)[0];
      S.pending.push({ key: a.key, at: S.t + U.rand(2.5, 6) });
      ACT.spark(a.x, a.y, '#c76a3a', 6);
    }
  }

  /* Opponent stockpile scales off your own power so the reward
     always feels proportional to the colony you actually built. */
  function makeOpponent(power) {
    return {
      name: BOT_NAME,
      power: Math.round(power * U.rand(.72, 1.24) + U.rand(40, 120)),
      res: {
        leaf: Math.round(power * U.rand(2.6, 4.4) + U.rand(120, 280)),
        shroom: Math.round(power * U.rand(1.4, 2.6) + U.rand(60, 160)),
        dew: Math.round(power * U.rand(1.0, 2.0) + U.rand(40, 120))
      }
    };
  }

  B.open = function () {
    if (B.busy) return;
    B.busy = true;
    ACT.poki.gameplayStop();

    const myPower = ACT.power();
    veil().classList.add('on');
    $('#barfill').style.background = 'linear-gradient(90deg,#8ed06a,#ffcf6b)';
    $('#mTitle').style.color = '';
    $('#mTitle').textContent = 'Finding a colony';
    $('#mSub').innerHTML = 'Searching the anthill network<span class="dots"></span>';
    $('#mFoeName').textContent = '???';
    $('#mFoePw').textContent = 'Power ?';
    $('#mMePw').textContent = 'Power ' + U.fmt(myPower);
    $('#spoils').innerHTML = '';
    $('#modalBtn').style.display = 'none';
    ACT.portrait($('#mMe'), ACT.state.owned.tarantula > 0 ? 'tarantula' : 'war', 'war');
    ACT.portrait($('#mFoe'), 'unknown');
    setBar(0, 0);
    requestAnimationFrame(() => setBar(64, 2100));

    setTimeout(() => {
      /* no live opponent in reach — take the bot */
      const foe = makeOpponent(myPower);
      $('#mTitle').textContent = 'Match found';
      $('#mSub').textContent = 'No player online — matched with ' + BOT_NAME;
      $('#mFoeName').textContent = foe.name;
      $('#mFoePw').textContent = 'Power ' + U.fmt(foe.power);
      ACT.portrait($('#mFoe'), 'war', 'enemyAnt');
      setBar(100, 900);
      setTimeout(() => resolve(foe, myPower), 1100);
    }, 2300);
  };

  function resolve(foe, myPower) {
    const forced = ACT.dev ? ACT.dev.forceWin : null;
    const won = forced === null || forced === undefined
      ? Math.random() < WIN_RATE : !!forced;
    const sp = $('#spoils');
    $('#barfill').style.background = won
      ? 'linear-gradient(90deg,#8ed06a,#ffcf6b)'
      : 'linear-gradient(90deg,#a52411,#e2472f)';
    $('#mTitle').innerHTML = won
      ? ACT.icons.at('trophy', 20) + ' Victory!'
      : ACT.icons.at('swords', 19) + ' Defeat';
    $('#mTitle').style.color = won ? '#9ee06a' : '#ff8a6a';
    $('#mSub').textContent = won
      ? 'Your ants overran ' + foe.name + ' and hauled home half their stores.'
      : foe.name + ' held the line. Your fallen ants are already regrouping.';

    if (won) {
      let html = '';
      const icons = (r) => ACT.icons.at(r, 16);
      for (const r in foe.res) {
        const half = Math.floor(foe.res[r] / 2);      /* half the opponent's stockpile */
        ACT.grant(r, half);
        html += icons(r) + ' <b>+' + U.fmt(half) + '</b>&nbsp;&nbsp;&nbsp;';
        ACT.bumped(r);
      }
      sp.innerHTML = html + '<div style="font-size:11.5px;color:#9d8358;margin-top:6px;letter-spacing:1px">' +
        'HALF OF ' + foe.name.toUpperCase() + '&rsquo;S STOCKPILE</div>';
      ACT.toast(ACT.icons.at('trophy', 15) + ' Raid won \u2014 spoils delivered to the nest');
      ACT.floatText(ACT.COLONY.x, ACT.COLONY.y - 54, 'VICTORY', '#9ee06a', true);
      ACT.spark(ACT.COLONY.x, ACT.COLONY.y, '#ffcf6b', 24);
    } else {
      const lost = Math.max(1, Math.floor(ACT.state.ants.length * .3));
      knockout(lost);
      sp.innerHTML = '<b>' + lost + '</b> ants knocked out &mdash; ' +
        '<span style="color:#9ee06a">they respawn automatically</span>' +
        '<div style="font-size:11.5px;color:#9d8358;margin-top:6px;letter-spacing:1px">NO RESOURCES LOST</div>';
      ACT.toast('Defeat — your ants are respawning');
    }

    ACT.poki.event('multiplayer_result', { win: won, power: myPower });
    const btn = $('#modalBtn');
    btn.textContent = 'Continue';
    btn.style.display = 'inline-block';
  }

  B.close = function () {
    /* Interstitial on the way out of the battle screen: a natural
       break, which is exactly where Poki wants commercialBreak(). */
    const finish = () => {
      veil().classList.remove('on');
      B.busy = false;
      ACT.poki.gameplayStart();
    };
    ACT.poki.commercialBreak(finish);
  };
})();

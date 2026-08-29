# Ant Colony Tycoon — front-end prototype

A 2D surface-view ant colony tycoon. Everything is drawn procedurally on an
HTML5 canvas — no image assets, no fonts to load, no network requests — so the
whole thing is a handful of small files that run from any static host.

    index.html          shell, CSS3 UI (top bar, bottom action bar, modal)
    js/util.js          maths, seeded RNG, number formatting
    js/icons.js         inline SVG icon set (used instead of emoji — see below)
    js/poki.js          safe Poki SDK wrapper; no-ops when the SDK is absent
    js/art.js           soil, colony hole, leaf / mushroom / honeydew piles
    js/bugs.js          creature anatomy: ants, tarantula, beetle, stink bug,
                        scorpion, mantis, centipede, floating health bars
    js/world.js         economy, ant AI, enemy waves, combat
    js/battle.js        multiplayer matchmaking simulation
    js/ui.js            DOM layer: counters, recruit cards, toasts, rewarded ad
    js/main.js          canvas sizing, render order, frame loop
    artlab.html         dev page: every creature and pile drawn large, for
                        eyeballing the art without playing

## Running it

Serve the folder over HTTP (LocalStorage and the SDK both dislike `file://`):

    python3 -m http.server 8231     # then open http://localhost:8231/

## What is implemented

**Surface view.** A central colony hole with three infinite resource piles
around it — leaves, mushrooms, honeydew. The world is authored at 1280x720 and
letterboxed with "contain" so nothing is ever cropped, while the soil is drawn
"cover" so the screen stays full-bleed at any aspect ratio.

**Foraging.** Workers walk nest → pile → nest on a loop, carry a visible
payload, and deposit into the counters. They rotate between the three piles so
all three currencies move. Super Workers are faster and carry far more.

**Combat.** Waves arrive from off screen on a timer and escalate; every third
wave brings a boss (scorpion → mantis → centipede). War Ants and Tarantulas
patrol a ring around the nest, intercept, and fight. Stink bugs emit a haze that
corrodes and slows ants standing in it. If enemies reach an undefended nest they
chew on colony integrity and skim the stores; at zero the nest is raided (you
lose 18% of the stockpile) and rebuilds — a soft fail, not a game over.

**Defeated ants always come back.** Every KO — from a wave or from a lost
multiplayer battle — is queued and respawns at the colony hole automatically.

**Multiplayer (simulated).** The ⚔️ button searches the "anthill network",
finds nobody, and falls back to a Colony Bot whose stockpile scales off your own
colony power. You win 75% of those, and a win transfers **half** the opponent's
stockpile. A loss knocks out 30% of your ants — which then respawn — and costs
no resources.

**Free Supplies.** A rewarded-video button on a 45s cooldown. Payout scales with
your wave, so it stays relevant late.

Keyboard: `1`–`4` recruit, `B` opens a battle.

## Poki integration

`js/poki.js` is a thin wrapper that routes to `window.PokiSDK` when it exists and
becomes a no-op when it does not, so the game runs identically on localhost and
on Poki. To go live, uncomment the one commented-out `<script>` tag in
`index.html`:

    <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>

Hooks already wired:

| SDK call              | Where it fires                                        |
|-----------------------|-------------------------------------------------------|
| `init()`              | boot, before the first frame is shown                 |
| `gameLoadingFinished()` | as soon as the canvas has drawn                     |
| `gameplayStart()`     | after load, after an ad, after leaving the battle modal |
| `gameplayStop()`      | when the battle modal or a rewarded ad opens          |
| `commercialBreak()`   | leaving the battle result screen (a natural break)    |
| `rewardedBreak()`     | the 📺 Free Supplies button, opt-in only              |
| `customEvent()`       | recruits and multiplayer results                      |

Other Poki-facing details handled here:

* **No audio at all**, so there is nothing to mute during a break.
* The simulation is frozen (`dt = 0`) while an ad is playing or the tab is
  hidden, so waves cannot land off screen and a backgrounded tab banks no time.
* Zero external requests: no fonts, no CDNs, no images. Only the SDK tag talks
  to the network.
* **No emoji anywhere.** Emoji render as tofu boxes wherever the platform has no
  emoji font — a headless preview, some Android webviews, plenty of Linux boxes.
  Every icon is inline SVG (`js/icons.js`) or the same procedural art as the
  piles it labels, so the UI is identical everywhere.
* Interstitials never fire on first load, only after a completed battle.

## Tuning knobs

* Unit cost / speed / carry / HP: the `UNITS` table at the top of `js/world.js`.
  Costs scale as `base * growth^owned`.
* Enemy stats and bounties: the `FOES` table just below it.
* Wave cadence and boss rotation: `launchWave()` in `js/world.js`.
* Win rate and spoils split: `WIN_RATE` and `resolve()` in `js/battle.js`.
* Rewarded payout and cooldown: the `#adBtn` handler in `js/ui.js`.

## Headless preview

The layout is fixed-composition and the art is deterministic (the soil uses a
seeded RNG), so screenshots are stable between runs. Nothing in the render loop
depends on fonts or images being ready.

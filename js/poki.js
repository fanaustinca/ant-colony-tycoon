/* ============================================================
   Ant Colony Tycoon — poki.js
   Thin, always-safe wrapper around the Poki SDK.

   To go live on Poki, uncomment the SDK <script> tag in index.html:
     <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>
   Everything below then routes to the real SDK automatically; with no
   SDK present the calls become no-ops so the game runs anywhere.
   ============================================================ */
(function () {
  const ACT = (window.ACT = window.ACT || {});

  const Poki = (ACT.poki = {
    available: false,
    initialised: false,
    inGameplay: false,
    adPlaying: false,
    _sdk() { return typeof window.PokiSDK !== 'undefined' ? window.PokiSDK : null; },

    /* Resolve once the SDK is ready (or immediately when absent). */
    init() {
      const sdk = this._sdk();
      if (!sdk) {
        this.initialised = true;
        return Promise.resolve(false);
      }
      this.available = true;
      try {
        // sdk.setDebug(true); // uncomment while testing locally
        return sdk.init()
          .then(() => { this.initialised = true; return true; })
          .catch(() => { this.initialised = true; return false; });
      } catch (e) {
        this.initialised = true;
        return Promise.resolve(false);
      }
    },

    /* Call as soon as the first frame is drawable. */
    gameLoadingFinished() {
      const sdk = this._sdk();
      try { if (sdk) sdk.gameLoadingFinished(); } catch (e) {}
    },

    /* --- REQUIRED HOOKS ------------------------------------------------ */
    /* Player is actively playing (a level is running). */
    gameplayStart() {
      if (this.inGameplay) return;
      this.inGameplay = true;
      const sdk = this._sdk();
      try { if (sdk) sdk.gameplayStart(); } catch (e) {}
    },

    /* Player stopped playing: level ended, paused, shop opened, ad about to run. */
    gameplayStop() {
      if (!this.inGameplay) return;
      this.inGameplay = false;
      const sdk = this._sdk();
      try { if (sdk) sdk.gameplayStop(); } catch (e) {}
    },

    /* Interstitial between levels. `done` always fires, ad or not. */
    commercialBreak(done) {
      const finish = () => { this.adPlaying = false; if (done) done(); };
      const sdk = this._sdk();
      const wasPlaying = this.inGameplay;
      this.gameplayStop();
      if (!sdk) { finish(); return; }
      this.adPlaying = true;
      try {
        sdk.commercialBreak(() => { /* muted during the break */ })
          .then(finish)
          .catch(finish);
      } catch (e) { finish(); }
      void wasPlaying;
    },

    /* Optional opt-in rewarded video: done(success). */
    rewardedBreak(done) {
      const sdk = this._sdk();
      this.gameplayStop();
      if (!sdk) { if (done) done(false); return; }
      this.adPlaying = true;
      try {
        sdk.rewardedBreak()
          .then((ok) => { this.adPlaying = false; if (done) done(!!ok); })
          .catch(() => { this.adPlaying = false; if (done) done(false); });
      } catch (e) { this.adPlaying = false; if (done) done(false); }
    },

    /* Custom analytics events (safe no-op without the SDK). */
    event(name, data) {
      const sdk = this._sdk();
      try { if (sdk && sdk.customEvent) sdk.customEvent(name, data || {}); } catch (e) {}
    }
  });

  void Poki;
})();

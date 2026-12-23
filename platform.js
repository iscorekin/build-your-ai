// Browser-only by default. Inject window.SiliconHost before init to add an SDK.
(() => {
  'use strict';

  const KEY = 'silicon.v1';
  const WRITE_INTERVAL = 5000;
  const FAILED = Symbol('unavailable');
  let host, boot, hooks = {}, loaded = false, readOnly = false, ready = false;
  let requested = false, reported = false, paused = false, muted = false;
  let externalPause = false, externalMute = false, inAd = false, hiddenPage = false, blurred = false;
  let localKey = KEY, revision = 0, upload = false, pending, writing = false, timer;

  async function bounded(request, ms) {
    let handle;
    try {
      return await Promise.race([
        request(),
        new Promise(resolve => { handle = setTimeout(() => resolve(FAILED), ms); })
      ]);
    } catch {
      return FAILED;
    } finally {
      clearTimeout(handle);
    }
  }

  function tell(method, ...args) {
    try { Promise.resolve(host?.[method]?.(...args)).catch(() => {}); }
    catch { /* Optional host services cannot interrupt play. */ }
  }

  function valid(entry) {
    return Number.isSafeInteger(entry?.revision) && entry.revision >= 0 &&
      entry.data && typeof entry.data === 'object' && !Array.isArray(entry.data);
  }

  function local() {
    if (!localKey) return null;
    try {
      const entry = JSON.parse(window.localStorage.getItem(localKey));
      return valid(entry) ? entry : null;
    } catch { return null; }
  }

  function put(json) {
    if (!localKey) return;
    try { window.localStorage.setItem(localKey, json); }
    catch { /* Some sandboxed frames block localStorage. */ }
  }

  // One in flight and one replaceable snapshot. Keep local commits synchronous.
  async function flush() {
    if (writing || !pending) return;
    clearTimeout(timer);
    timer = null;
    writing = true;
    const job = pending;
    pending = null;
    try {
      await host.save(KEY, JSON.parse(job.json));
    } catch {
      if (!pending && !job.retry) pending = { ...job, retry: true };
    } finally {
      writing = false;
      if (pending) schedule(paused || pending.immediate);
    }
  }

  function schedule(immediate) {
    if (!pending || writing) return;
    if (immediate) flush();
    else if (!timer) timer = setTimeout(flush, WRITE_INTERVAL);
  }

  function save(data, force = false) {
    if (!loaded || readOnly) return;
    const entry = { revision: Math.max(revision + 1, Date.now()), data };
    let json;
    try {
      if (!valid(entry)) return;
      json = JSON.stringify(entry);
    } catch { return; }
    revision = entry.revision;
    put(json);
    if (!upload) return;
    pending = { json, immediate: force || pending?.immediate };
    schedule(force || paused);
  }

  // Keep both copies intact if either was written by another game version.
  // Revision order alone must not overwrite an unreadable cloud snapshot.
  const incompatible=data=>data?.state?.version!==undefined && ![1,2,3].includes(data.state.version);
  async function restore() {
    let entry = local();
    if (incompatible(entry?.data)) return entry.data;
    if (typeof host?.load === 'function') {
      const remote = await bounded(async () => {
        const value = await host.load(KEY);
        if (value === null) return null;
        const copy = JSON.parse(JSON.stringify(value));
        return valid(copy) ? copy : FAILED;
      }, 4000);
      if (incompatible(remote?.data)) return remote.data;
      // Only null means "no cloud save". Never replace an unread profile.
      const verified = remote === null || valid(remote);
      upload = verified && typeof host.save === 'function';
      if (localKey && !entry && !valid(remote)) {
        const primary = localKey;
        localKey += ':unverified';
        entry = local();
        if (incompatible(entry?.data)) return entry.data;
        if (verified) localKey = primary;
      }
      if (valid(remote) && (!entry || remote.revision >= entry.revision)) {
        entry = remote;
      } else if (entry && upload) {
        pending = { json: JSON.stringify(entry) };
        schedule(true);
      }
    }
    if (!entry) return null;
    revision = entry.revision;
    put(JSON.stringify(entry));
    return entry.data;
  }

  function report() {
    const next = ready && requested && !paused;
    if (next === reported) return;
    reported = next;
    tell('playing', next);
  }

  function sync() {
    if (!ready) return;
    const shouldPause = document.hidden || hiddenPage || blurred || externalPause || inAd;
    const shouldMute = shouldPause || externalMute;
    if (muted !== shouldMute) {
      muted = shouldMute;
      hooks.mute?.(muted);
    }
    if (paused !== shouldPause) {
      paused = shouldPause;
      hooks.pause?.(paused);
    }
    if (paused) flush();
    report();
  }

  function listen() {
    const resume = () => { blurred = false; sync(); };
    window.addEventListener('blur', () => { blurred = true; sync(); });
    window.addEventListener('focus', resume);
    window.addEventListener('pagehide', () => { hiddenPage = true; sync(); });
    window.addEventListener('pageshow', () => { hiddenPage = false; resume(); });
    // Touching a canvas in an embedded mobile browser need not fire focus.
    window.addEventListener('pointerdown', resume, true);
    document.addEventListener('visibilitychange', sync);
  }

  async function start(options) {
    hooks = options;
    listen();
    const adapter = window.SiliconHost;
    const query = new URLSearchParams(window.location.search);
    if (!adapter && query.get('demo') === '1') localKey = KEY + ':demo';
    if (!adapter && query.get('demo') === '2') localKey = KEY + ':demo2';
    // Some hosts own both persistence and language selection, including guests.
    const exclusive = adapter?.exclusive === true;
    if (exclusive) localKey = null;
    let meta;
    if (adapter) {
      const control = {
        pause(value) { if (meta !== FAILED) { externalPause = !!value; sync(); } },
        mute(value) { if (meta !== FAILED) { externalMute = !!value; sync(); } }
      };
      meta = await bounded(() => adapter.init?.(control), 5000);
      if (meta === FAILED) {
        externalPause = externalMute = false;
        if (!exclusive) localKey += ':offline';
      } else {
        host = adapter;
        if (!exclusive) localKey += ':user:' + JSON.stringify(String(meta?.profile ?? 'guest'));
      }
    }
    const lang = exclusive ? meta?.lang :
      query.get('lang') || meta?.lang || window.navigator?.language;
    api.lang = String(lang || '').toLowerCase().match(/^[a-z]{2,3}(?=[_-]|$)/)?.[0] || 'ru';
    const data = await restore();
    loaded = true;
    readOnly = incompatible(data);
    return data;
  }

  // An adapter can withdraw the offer when this particular host lacks rewarded video.
  function canReward() {
    if (!ready || paused || typeof host?.ad !== 'function') return false;
    try { return host.canReward === undefined || host.canReward() === true; }
    catch { return false; }
  }

  async function ad(kind) {
    if (!ready || paused || !['rewarded', 'interstitial'].includes(kind) || typeof host?.ad !== 'function') return false;
    if (kind === 'rewarded' && !canReward()) return false;
    inAd = true;
    sync();
    try {
      return await bounded(() => host.ad(kind), 180000) === true;
    } finally {
      inAd = false;
      hooks.adClosed?.();
      sync();
    }
  }

  const api = window.SiliconPlatform = {
    lang: 'ru', incompatible,
    init(options = {}) { return boot ||= start(options); },
    save,
    ready() {
      if (!loaded || ready) return;
      ready = true;
      tell('ready');
      sync();
    },
    playing(active) { requested = !!active; report(); },
    event(name, data = {}) { tell('event', name, data); },
    score(value) { if (Number.isFinite(value)) tell('score', value); },
    canReward, ad
  };
})();

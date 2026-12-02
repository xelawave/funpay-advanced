(() => {
  'use strict';

  const { repository, autoKey, catalogKey, isVersion, compareVersions, archiveName } = globalThis.fpaReleaseInfo;
  const alarm = 'fpa-check-for-updates';
  const day = 24 * 60 * 60_000;
  let inFlight;
  let schedule = Promise.resolve();

  async function listReleases() {
    const versions = new Set();
    const signal = AbortSignal.timeout(15_000);
    for (let page = 1; ; page += 1) {
      const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=100&page=${page}`, {
        headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit', redirect: 'error', signal
      });
      if (response.status === 429 || response.status === 403) throw new Error('rate');
      if (response.status === 404) throw new Error('unavailable');
      if (!response.ok) throw new Error('network');
      const releases = await response.json();
      if (!Array.isArray(releases)) throw new Error('network');
      for (const release of releases) {
        const tag = release?.tag_name;
        if (release?.draft || release?.prerelease || typeof tag !== 'string' || !tag.startsWith('v')) continue;
        const version = tag.slice(1);
        if (isVersion(version) && Array.isArray(release.assets)
          && release.assets.some(asset => asset?.name === archiveName(version) && asset.state === 'uploaded')) {
          versions.add(version);
        }
      }
      if (!response.headers.get('Link')?.includes('rel="next"')) break;
    }
    return [...versions].sort((a, b) => compareVersions(b, a));
  }

  async function saveCheck() {
    const { [catalogKey]: previous } = await chrome.storage.local.get(catalogKey);
    let catalog;
    try {
      const versions = await listReleases();
      const time = Date.now();
      catalog = { versions, checkedAt: time, attemptedAt: time };
    } catch (error) {
      const code = ['rate', 'unavailable'].includes(error.message) ? error.message : 'network';
      catalog = { ...previous, attemptedAt: Date.now(), error: code };
    }
    await chrome.storage.local.set({ [catalogKey]: catalog });
    return catalog;
  }

  function check() {
    inFlight ??= saveCheck().finally(() => { inFlight = undefined; });
    return inFlight;
  }

  function syncAlarm() {
    schedule = schedule.then(async () => {
      const settings = await chrome.storage.local.get([autoKey, catalogKey]);
      if (settings[autoKey] !== true) {
        await chrome.alarms.clear(alarm);
        return;
      }
      if (!await chrome.alarms.get(alarm)) {
        await chrome.alarms.create(alarm, { periodInMinutes: day / 60_000 });
      }
      const last = settings[catalogKey]?.attemptedAt ?? 0;
      if (Date.now() - last >= day) check().catch(() => {});
    }).catch(error => console.warn('FunPay Advanced: update schedule', error.message));
  }

  chrome.runtime.onInstalled.addListener(syncAlarm);
  chrome.runtime.onStartup.addListener(syncAlarm);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[autoKey]) syncAlarm();
  });
  chrome.alarms.onAlarm.addListener(async event => {
    if (event.name !== alarm) return;
    try {
      const { [autoKey]: enabled } = await chrome.storage.local.get(autoKey);
      if (enabled === true) await check();
    } catch (error) {
      console.warn('FunPay Advanced: update check', error.message);
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.type !== 'fpa-check-updates' || sender.id !== chrome.runtime.id
      || !sender.tab || sender.frameId !== 0 || !sender.url) return;
    const url = new URL(sender.url);
    if (!['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)
      || !/^\/(?:[a-z]{2}\/)?account\/settings\/?$/i.test(url.pathname)) return;
    check().then(catalog => reply({ ok: true, catalog }), () => reply({ ok: false }));
    return true;
  });
})();

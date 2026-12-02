(() => {
  'use strict';

  const alarm = 'fpa-auto-raise';
  const setting = 'fpaAutoRaise';
  const schedule = 'fpaAutoRaiseSchedule';
  const minute = 60_000;
  const refreshInterval = 30 * minute;
  const retryInterval = 15 * minute;
  let running;
  let lastTab;
  let alarmUpdate = Promise.resolve();

  async function send(tab, config, action, params = {}) {
    return chrome.tabs.sendMessage(tab, { type: alarm, action, config, ...params }, { frameId: 0 });
  }

  async function findTab(config, preferred) {
    const tabs = (await chrome.tabs.query({})).filter(tab => !tab.discarded && !tab.frozen);
    const ids = tabs.map(tab => tab.id);
    const first = ids.includes(preferred) ? preferred : lastTab;
    if (ids.includes(first)) {
      const ready = await send(first, config, 'probe').catch(() => false);
      if (ready) return first;
    }

    try {
      return await Promise.any(ids.filter(id => id !== first).map(async id => {
        if (await send(id, config, 'probe')) return id;
        throw new Error('No matching FunPay session');
      }));
    } catch {
      return null;
    }
  }

  async function run(preferred) {
    const stored = await chrome.storage.local.get([setting, schedule]);
    const config = stored[setting];
    if (!config?.enabled) return;
    const state = stored[schedule]?.account === config.account ? stored[schedule] : {
      account: config.account, nodes: [], deadlines: {}, games: {}, refreshAt: 0, next: 0
    };
    if (state.next > Date.now() && (state.status !== 'tab' || preferred === undefined)) return;

    const save = () => chrome.storage.local.set({ [schedule]: state });
    const tab = await findTab(config, preferred);
    if (tab === null) {
      state.status = 'tab';
      state.next = Date.now() + minute;
      return save();
    }
    lastTab = tab;

    try {
      if (state.refreshAt <= Date.now()) {
        state.status = 'checking';
        await save();
        const result = await send(tab, config, 'discover');
        if (result?.status !== 'ready') {
          state.status = result?.status ?? 'error';
          state.next = Date.now() + (result?.delay ?? retryInterval);
          return save();
        }
        state.nodes = result.nodes;
        state.deadlines = Object.fromEntries(state.nodes.map(node => [node, state.deadlines[node] ?? 0]));
        state.games = Object.fromEntries(Object.entries(state.games).filter(([, time]) => time > Date.now()));
        state.refreshAt = Date.now() + refreshInterval;
      }

      const node = [...state.nodes].sort((a, b) => state.deadlines[a] - state.deadlines[b])[0];
      if (node && state.deadlines[node] <= Date.now()) {
        // Keep this attempt from being repeated immediately if the worker or tab closes mid-request.
        state.status = 'checking';
        state.next = Date.now() + retryInterval;
        await save();
        const result = await send(tab, config, 'raise', { node, nodes: state.nodes, games: state.games });
        if (!result) throw new Error('FunPay tab closed');
        const now = Date.now();
        const deadline = now + result.delay;
        state.status = result.status;
        for (const affected of result.nodes ?? [node]) state.deadlines[affected] = deadline;
        if (result.game) state.games[result.game] = deadline;
        if (result.status === 'raised') state.lastRaise = now;
        if (result.status === 'limited' || result.status === 'session') {
          state.next = deadline;
          return save();
        }
      } else {
        state.status = node ? 'waiting' : 'empty';
      }

      const earliest = state.nodes.reduce((next, id) => Math.min(next, state.deadlines[id]), state.refreshAt);
      state.next = Math.max(Date.now() + 10_000, earliest);
      await save();
    } catch {
      state.status = 'error';
      state.next = Date.now() + retryInterval;
      await save();
    }
  }

  function tick(preferred) {
    if (!running) running = run(preferred).finally(() => { running = undefined; });
    return running;
  }

  async function syncAlarm() {
    const { [setting]: config } = await chrome.storage.local.get(setting);
    if (!config?.enabled) await chrome.alarms.clear(alarm);
    else if (!await chrome.alarms.get(alarm)) await chrome.alarms.create(alarm, { periodInMinutes: 1 });
  }

  function scheduleAlarmUpdate() {
    alarmUpdate = alarmUpdate.then(syncAlarm).catch(error => {
      console.warn('FunPay Advanced: auto-raise alarm update failed', error.message);
    });
  }

  chrome.alarms.onAlarm.addListener(event => {
    if (event.name === alarm) tick().catch(() => {});
  });
  chrome.runtime.onInstalled.addListener(scheduleAlarmUpdate);
  chrome.runtime.onStartup.addListener(scheduleAlarmUpdate);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[setting]) scheduleAlarmUpdate();
  });
  chrome.runtime.onMessage.addListener((message, sender) => {
    if (message?.type !== 'fpa-auto-raise-tab' || sender.frameId !== 0 || !sender.tab || !sender.url) return;
    const { origin } = new URL(sender.url);
    if (!['https://funpay.com', 'https://www.funpay.com'].includes(origin)) return;
    tick(sender.tab.id).catch(() => {});
  });
})();

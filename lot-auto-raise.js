(() => {
  'use strict';

  const type = 'fpa-auto-raise';
  const setting = 'fpaAutoRaise';
  const minute = 60_000;
  const retry = 15 * minute;
  const defaultCooldown = 4 * 60 * minute;
  const prefix = location.pathname.match(/^\/[a-z]{2}(?=\/)/i)?.[0] ?? '';
  const categoryPath = /^\/(?:[a-z]{2}\/)?lots\/([1-9]\d*)(?:\/trade)?\/?$/i;
  const id = value => /^[1-9]\d*$/.test(String(value)) ? String(value) : null;
  const parser = new DOMParser();

  function appData(doc) {
    try {
      const data = JSON.parse(doc.body?.dataset.appData ?? '{}');
      return ((Array.isArray(data) ? data[0] : data) ?? {});
    } catch {
      return {};
    }
  }

  const account = id(appData(document).userId);
  if (!account) return;

  function request(path, options) {
    return fetch(new URL(`${prefix}${path}`, location.origin), {
      credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12_000), ...options
    });
  }

  function retryAfter(response) {
    const after = response.headers.get('Retry-After')?.trim();
    if (!after) return 0;
    const now = Date.now();
    const until = /^\d+$/.test(after) ? now + Number(after) * 1000 : Date.parse(after);
    return Number.isFinite(new Date(until).getTime()) ? Math.max(0, until - now) : 0;
  }

  function messageWait(text) {
    if (typeof text !== 'string') return 0;
    const message = parser.parseFromString(text, 'text/html').body.textContent;
    if (!/подожд|попробуйте.*через|можно.*через|зачека|очіку|через|wait|try again|available in/i.test(message)) return 0;
    const units = [
      [/^(?:days?|день|дня|дней|дні|днів|доба|діб)$/iu, 24 * 60 * minute],
      [/^(?:hours?|hrs?|h|час(?:а|ов)?|ч|годин[аи]?|год)$/iu, 60 * minute],
      [/^(?:minutes?|mins?|m|минут[аыу]?|мин|хвилин[аиу]?|хв)$/iu, minute],
      [/^(?:seconds?|secs?|s|секунд[аыу]?|сек|с)$/iu, 1000]
    ];
    let wait = 0;
    for (const [, count, unit] of message.matchAll(/(\d+(?:[.,]\d+)?)\s*([\p{L}]+)/gu)) {
      const duration = units.find(([pattern]) => pattern.test(unit))?.[1];
      if (duration) wait += Number(count.replace(',', '.')) * duration;
    }
    return Number.isFinite(wait) ? wait : 0;
  }

  function serverDelay(response, json) {
    const wait = Number(json?.wait) * 1000;
    return Math.max(retryAfter(response), Number.isFinite(wait) ? wait : 0, messageWait(json?.msg));
  }

  async function loadPage(path) {
    const response = await request(path);
    if (response.status === 429) return { status: 'limited', delay: Math.max(retry, retryAfter(response)) };
    if (response.status === 401) return { status: 'session', delay: minute };
    if (!response.ok) return { status: 'error', delay: retry };
    const doc = parser.parseFromString(await response.text(), 'text/html');
    if (id(appData(doc).userId) !== account) return { status: 'session', delay: minute };
    return { doc };
  }

  async function discover() {
    const page = await loadPage(`/users/${account}/`);
    if (!page.doc) return page;
    const nodes = new Set();
    for (const group of page.doc.querySelectorAll('#content .offer')) {
      if (!group.querySelector('.showcase-table a.tc-item:not(.warning)')) continue;
      for (const link of group.querySelectorAll('a.btn-plus[href], .offer-list-title h3 a[href]')) {
        const url = new URL(link.getAttribute('href'), location.origin);
        if (url.origin !== location.origin) continue;
        const node = url.pathname.match(categoryPath)?.[1];
        if (node) nodes.add(node);
      }
    }
    return { status: 'ready', nodes: [...nodes] };
  }

  async function isEnabled(config) {
    const { [setting]: current } = await chrome.storage.local.get(setting);
    return current?.enabled && current.account === account && current.revision === config.revision;
  }

  async function submit(config, button, nodes) {
    if (id(appData(document).userId) !== account || !await isEnabled(config)) return { status: 'stopped', delay: minute };
    const { game, node, token } = button;
    const body = new URLSearchParams({ game_id: game, node_id: node });
    for (const chosen of nodes) body.append('node_ids[]', chosen);
    const headers = { 'X-Requested-With': 'XMLHttpRequest' };
    if (typeof token === 'string' && token) headers['X-CSRF-Token'] = token;
    const response = await request('/lots/raise', { method: 'POST', headers, body });
    const json = await response.json().catch(() => null);
    const delay = serverDelay(response, json);
    if (response.status === 429) return { status: 'limited', delay: Math.max(retry, delay) };
    if (response.status === 401) return { status: 'session', delay: minute };
    if (!response.ok || !json) return { status: 'error', delay: Math.max(retry, delay) };
    if (!json.error && typeof json.modal === 'string' && json.modal) return { modal: json.modal };
    const affected = nodes.length ? nodes : [node];
    const confirmed = typeof json.msg === 'string' && /успешно поднят|успішно піднят|successfully (?:raised|moved up)/i.test(json.msg);
    if (json.success === true || (!json.error && !json.url && (json.error === false || confirmed))) {
      return { status: 'raised', delay: delay || defaultCooldown, game, nodes: affected };
    }
    if (delay) return { status: 'waiting', delay, game, nodes: affected };
    if (json.url) return { status: 'waiting', delay: defaultCooldown, game, nodes: affected };
    return { status: 'error', delay: retry };
  }

  async function raise({ config, node, nodes, games }) {
    if (!id(node) || !await isEnabled(config)) return { status: 'stopped', delay: minute };
    const page = await loadPage(`/lots/${node}/trade`);
    if (!page.doc) return page;
    const native = page.doc.querySelector(`.js-lot-raise[data-game][data-node="${node}"]`);
    const game = id(native?.dataset.game);
    if (!game) return { status: 'unavailable', delay: retry };
    const remaining = (games[game] ?? 0) - Date.now();
    if (remaining > 0) return { status: 'waiting', delay: remaining };

    const button = { game, node, token: appData(page.doc)['csrf-token'] };
    const result = await submit(config, button, []);
    if (!result.modal) return result;
    const dialog = parser.parseFromString(result.modal, 'text/html');
    const choices = [...dialog.querySelectorAll('input[type="checkbox"][name="node_ids[]"], .checkbox input[type="checkbox"]')];
    const selected = [...new Set(choices.filter(input => !input.disabled && nodes.includes(input.value)).map(input => input.value))];
    if (selected.length) {
      const confirmation = await submit(config, button, selected);
      if (!confirmation.modal) return confirmation;
    }
    return { status: 'unavailable', delay: retry };
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.type !== type || sender.id !== chrome.runtime.id || message.config?.account !== account) return;
    if (message.action === 'probe') {
      reply(true);
      return;
    }
    const operation = message.action === 'discover' ? discover : message.action === 'raise' ? raise : null;
    if (!operation) return;
    operation(message).catch(() => ({ status: 'error', delay: retry })).then(reply);
    return true;
  });

  function notify() {
    chrome.runtime.sendMessage({ type: `${type}-tab` }).catch(() => {});
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[setting]?.newValue?.account === account && changes[setting].newValue.enabled) notify();
  });
  chrome.storage.local.get(setting).then(({ [setting]: config }) => {
    if (config?.enabled && config.account === account) notify();
  }).catch(() => {});
})();

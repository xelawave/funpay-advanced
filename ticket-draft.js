(() => {
  'use strict';

  const supportUrl = 'https://support.funpay.com/tickets/new/1';
  const mainOrigins = ['https://funpay.com', 'https://www.funpay.com'];
  const settingsPath = /^\/(?:[a-z]{2}\/)?account\/settings\/?$/;
  const idPattern = /^[A-Z\d]{8}$/;
  const maxOrders = 500;
  const ttl = 30 * 60_000;
  const draftKey = tabId => 'fpaTicketDraft:' + tabId;
  let queueWrite = Promise.resolve();

  function validQueue(queue) {
    const validOrderId = id => typeof id === 'string' && idPattern.test(id);
    return queue && (queue.cursor === null || typeof queue.cursor === 'string')
      && Array.isArray(queue.pending) && queue.pending.every(order => validOrderId(order?.id))
      && Array.isArray(queue.batch) && queue.batch.length <= maxOrders
      && queue.batch.every(order => validOrderId(order?.id) && ['first', 'second'].includes(order.group))
      && Array.isArray(queue.sent) && queue.sent.every(validOrderId)
      && Array.isArray(queue.skipped) && queue.skipped.every(validOrderId)
      && Number.isSafeInteger(queue.completed) && queue.completed >= 0
      && (queue.mode === undefined || ['normal', 'neural'].includes(queue.mode))
      && (queue.preparing === undefined || typeof queue.preparing === 'boolean')
      && typeof queue.draftOpened === 'boolean';
  }

  async function orderQueue({ account, action, queue, revision, username }, sender) {
    if (!/^[1-9]\d*$/.test(account ?? '')) return { ok: false };
    const key = 'fpaTicketQueue:' + account;
    if (action === 'read') {
      await queueWrite;
      const stored = await chrome.storage.local.get(key);
      return { ok: true, queue: stored[key] };
    }
    if (!Number.isSafeInteger(revision) || revision < 0 || !['save', 'open'].includes(action)
      || (action === 'save' && !validQueue(queue))) return { ok: false };
    const save = queueWrite.then(async () => {
      const { [key]: current } = await chrome.storage.local.get(key);
      if ((current?.revision ?? 0) !== revision) return { ok: false, conflict: true, queue: current };
      if (action === 'open') return openDraft(current, key, username, sender);
      const next = { ...queue, revision: revision + 1 };
      await chrome.storage.local.set({ [key]: next });
      return { ok: true, queue: next };
    });
    queueWrite = save.catch(() => {});
    return save;
  }

  async function openDraft(queue, queueKey, name, sender) {
    if (!Array.isArray(queue?.batch) || queue.batch.length > maxOrders
      || queue.batch.some(order => !['first', 'second'].includes(order?.group))) return { ok: false };
    const first = queue.batch.filter(order => order.group === 'first').map(order => order.id);
    const second = queue.batch.filter(order => order.group === 'second').map(order => order.id);
    const ids = [...first, ...second];
    if (!ids.length || ids.some(id => typeof id !== 'string' || !idPattern.test(id))
      || new Set(ids).size !== ids.length) return { ok: false };

    const username = typeof name === 'string' ? name.trim().slice(0, 80) : '';
    const orderNumber = ids.map(id => '#' + id).join(', ');
    const comment = [
      'Здравствуйте! Прошу рассмотреть следующие заказы.',
      '1. Заказы на подтверждение' + (first.length ? '\n' + first.map(id => '#' + id).join('\n') : ''),
      '2. Заказы с проблемами' + (second.length ? '\n' + second.map(id => '#' + id).join('\n') : '')
    ].join('\n\n');

    const tab = await chrome.tabs.create({ url: 'about:blank', windowId: sender.tab.windowId });
    const key = draftKey(tab.id);
    try {
      await chrome.storage.session.set({ [key]: { username, orderNumber, comment, expires: Date.now() + ttl } });
      await chrome.tabs.update(tab.id, { url: supportUrl });
      const next = { ...queue, draftOpened: true, revision: queue.revision + 1 };
      await chrome.storage.local.set({ [queueKey]: next });
      return { ok: true, queue: next };
    } catch (error) {
      await chrome.storage.session.remove(key).catch(() => {});
      await chrome.tabs.remove(tab.id).catch(() => {});
      throw error;
    }
  }

  async function readDraft(tabId) {
    const key = draftKey(tabId);
    const { [key]: draft } = await chrome.storage.session.get(key);
    if (!draft) return { ok: false };
    if (draft.expires <= Date.now()) {
      await chrome.storage.session.remove(key);
      return { ok: false };
    }
    return { ok: true, draft };
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (!['fpa-ticket-draft', 'fpa-ticket-queue'].includes(message?.type) || sender.id !== chrome.runtime.id
      || !sender.url || !sender.tab || sender.frameId !== 0) return;
    const url = new URL(sender.url);
    let operation;
    if (mainOrigins.includes(url.origin) && settingsPath.test(url.pathname)) {
      if (message.type === 'fpa-ticket-queue') operation = orderQueue(message, sender);
    } else if (message.type === 'fpa-ticket-draft' && url.origin + url.pathname.replace(/\/$/, '') === supportUrl) {
      if (message.action === 'read') operation = readDraft(sender.tab.id);
      if (message.action === 'finish') operation = chrome.storage.session.remove(draftKey(sender.tab.id)).then(() => ({ ok: true }));
    }
    if (!operation) return;
    operation.then(reply, () => reply({ ok: false }));
    return true;
  });

  chrome.tabs.onRemoved.addListener(tabId => chrome.storage.session.remove(draftKey(tabId)).catch(() => {}));
})();

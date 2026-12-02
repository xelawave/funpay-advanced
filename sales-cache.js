'use strict';

const salesPath = /^\/(?:[a-z]{2}\/)?orders\/trade\/?$/;
const settingsPath = /^\/(?:[a-z]{2}\/)?account\/settings\/?$/;
const storeName = 'archives';
const generationKey = 'generation';
let openedDatabase;

function validRecords(records) {
  return Array.isArray(records) && records.every(order => typeof order?.number === 'string' && order.number.length
    && (order.day === null || Number.isSafeInteger(order.day))
    && ['paid', 'closed', 'refunded', 'other'].includes(order.status)
    && (order.total == null || (typeof order.total.amount === 'string' && /^\d+$/.test(order.total.amount)
      && typeof order.total.unit === 'string' && order.total.unit.length)));
}

function openDatabase() {
  if (!openedDatabase) {
    openedDatabase = new Promise((resolve, reject) => {
      const request = indexedDB.open('fpa-sales-history', 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      openedDatabase = undefined;
      throw error;
    });
  }
  return openedDatabase;
}

function mergeRecent(saved, update) {
  if (!saved || saved.day < update.day) return update;
  if (saved.day > update.day) return saved;
  if (saved.from >= update.from) return update;

  const fresh = new Set(update.records.map(order => order.number));
  const older = saved.records.filter(order => order.day !== null && order.day < update.from && !fresh.has(order.number));
  return { day: update.day, from: saved.from, records: [...update.records, ...older] };
}

async function accessArchive(message) {
  const database = await openDatabase();
  const { action, scope } = message;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, action === 'read' ? 'readonly' : 'readwrite');
    const store = transaction.objectStore(storeName);
    let result = { ok: true };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error);

    if (action === 'reset') {
      const generation = crypto.randomUUID();
      store.clear();
      store.put(generation, generationKey);
      result.generation = generation;
      return;
    }

    const key = `sales:${scope}`;
    const recentKey = `recent:${scope}`;
    const version = store.get(generationKey);
    version.onsuccess = () => {
      const generation = version.result ?? 'initial';
      if (action === 'save' && message.generation !== generation) {
        result = { ok: false };
        return;
      }
      const current = action === 'read' || message.archive ? store.get(key) : null;
      const recent = store.get(recentKey);
      recent.onsuccess = () => {
        if (action === 'read') {
          result = { ok: true, generation, archive: current.result ?? null, recent: recent.result ?? null };
          return;
        }
        if (message.archive && !(current.result?.before > message.archive.before)) {
          store.put(message.archive, key);
          result.archiveSaved = true;
        }
        if (message.recent) {
          result.recent = mergeRecent(recent.result, message.recent);
          store.put(result.recent, recentKey);
        }
      };
    };
  });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'fpa-sales-archive' || sender.id !== chrome.runtime.id
    || sender.frameId !== 0 || !sender.tab || !sender.url) return;
  const url = new URL(sender.url);
  if (!['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)) return;

  if (message.action === 'reset') {
    if (!settingsPath.test(url.pathname)) return;
  } else {
    if (!salesPath.test(url.pathname) || typeof message.scope !== 'string' || !message.scope) return;
    if (message.action !== 'read') {
      const { archive, recent } = message;
      if (message.action !== 'save' || (!archive && !recent)) return;
      if (archive && (!Number.isSafeInteger(archive.before) || !validRecords(archive.records))) return;
      if (recent && (!Number.isSafeInteger(recent.day) || !Number.isSafeInteger(recent.from)
        || recent.from > recent.day || !validRecords(recent.records))) return;
    }
  }

  accessArchive(message).then(async result => {
    if (message.action === 'reset') {
      await chrome.storage.local.set({ salesArchiveGeneration: result.generation });
    }
    reply(result);
  }).catch(() => reply({ ok: false }));
  return true;
});

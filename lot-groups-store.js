(() => {
  'use strict';

  const numericId = value => typeof value === 'string' && /^[1-9]\d*$/.test(value);
  const groupId = value => typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value);
  const lotRef = lot => numericId(lot?.id) && numericId(lot.node);
  const empty = { revision: 0, groups: [], nodes: [] };
  let write = Promise.resolve();
  let inventoryWrite = Promise.resolve();

  function validState(state) {
    return Array.isArray(state?.nodes) && state.nodes.every(numericId)
      && Array.isArray(state.groups) && state.groups.every(group => groupId(group?.id)
        && typeof group.name === 'string' && group.name.trim() === group.name && group.name.length > 0 && group.name.length <= 80
        && Array.isArray(group.lots) && group.lots.every(lotRef));
  }

  async function request({ account, action, state, revision, group, lots }) {
    if (!numericId(account)) return { ok: false };
    const key = `fpaLotGroups:${account}`;
    async function read() {
      const { [key]: saved } = await chrome.storage.local.get(key);
      return saved ?? empty;
    }
    if (action === 'read') {
      await write;
      return { ok: true, state: await read() };
    }
    if (action === 'add') {
      if (!groupId(group) || !Array.isArray(lots) || !lots.length || !lots.every(lotRef)) return { ok: false };
    } else if (action !== 'save' || !Number.isSafeInteger(revision) || !validState(state)) {
      return { ok: false };
    }
    const operation = write.then(async () => {
      const current = await read();
      if (action === 'add') {
        const index = current.groups.findIndex(entry => entry.id === group);
        if (index < 0) return { ok: false };
        const destination = current.groups[index];
        const merged = new Map(destination.lots.map(lot => [lot.id, lot]));
        const previousSize = merged.size;
        for (const { id, node } of lots) {
          if (!merged.has(id)) merged.set(id, { id, node });
        }
        const added = merged.size - previousSize;
        if (!added) return { ok: true, added, state: current };
        const groups = current.groups.slice();
        groups[index] = { ...destination, lots: [...merged.values()] };
        const next = { ...current, groups, revision: current.revision + 1 };
        await chrome.storage.local.set({ [key]: next });
        return { ok: true, added, state: next };
      }
      if (revision !== current.revision) return { ok: false, conflict: true, state: current };
      const previousLots = new Map(current.groups.map(group => [group.id, new Set(group.lots.map(lot => `${lot.id}:${lot.node}`))]));
      if (state.groups.some(group => group.lots.some(lot => !previousLots.get(group.id)?.has(`${lot.id}:${lot.node}`)))) return { ok: false };
      const next = { groups: state.groups, nodes: [...new Set(state.nodes)], revision: revision + 1 };
      await chrome.storage.local.set({ [key]: next });
      return { ok: true, state: next };
    });
    write = operation.catch(() => {});
    return operation;
  }

  function updateInventory({ account, node, offers, name, checkedAt, profile, invalidatedAt }) {
    if (!numericId(account)) return { ok: false };
    const discovery = Array.isArray(profile) && profile.every(item => numericId(item?.[0]) && typeof item[1] === 'string');
    const snapshot = numericId(node) && typeof name === 'string' && Array.isArray(offers)
      && offers.every(lot => numericId(lot?.id) && lot.node === node && typeof lot.name === 'string'
        && typeof lot.price === 'string' && typeof lot.active === 'boolean');
    const invalidate = numericId(node) && Number.isFinite(invalidatedAt);
    if ((!discovery && !snapshot && !invalidate) || ((discovery || snapshot) && !Number.isFinite(checkedAt))) return { ok: false };
    const key = `fpaLotInventory:${account}`;
    const operation = inventoryWrite.then(async () => {
      const { [key]: saved = {} } = await chrome.storage.local.get(key);
      const categories = saved.categories ?? {};
      let changed = false;
      if (discovery && checkedAt >= (saved.profile?.checkedAt ?? 0)) {
        saved.profile = { nodes: profile, checkedAt };
        changed = true;
      }
      if (snapshot && checkedAt >= (categories[node]?.checkedAt ?? 0)) {
        categories[node] = { ...categories[node], checkedAt, name, offers };
        changed = true;
      }
      if (invalidate && invalidatedAt > (categories[node]?.invalidatedAt ?? 0)) {
        categories[node] = { ...categories[node], invalidatedAt };
        changed = true;
      }
      if (changed) {
        saved.categories = categories;
        await chrome.storage.local.set({ [key]: saved });
      }
      return snapshot ? { ok: true, snapshot: { categories: { [node]: categories[node] } } } : { ok: true };
    });
    inventoryWrite = operation.catch(() => {});
    return operation;
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (!['fpa-lot-groups', 'fpa-lot-inventory'].includes(message?.type) || sender.id !== chrome.runtime.id
      || !sender.tab || !sender.url || sender.frameId !== 0) return;
    const url = new URL(sender.url);
    if (!['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)) return;
    const settings = /^\/(?:[a-z]{2}\/)?account\/settings\/?$/i.test(url.pathname);
    const nativeLot = /^\/(?:[a-z]{2}\/)?lots\/(?:[1-9]\d*\/trade|offerEdit|offer)\/?$/i.test(url.pathname);
    const profile = /^\/(?:[a-z]{2}\/)?users\/([1-9]\d*)\/?$/i.exec(url.pathname);
    if (message.type === 'fpa-lot-inventory') {
      if (!settings && !nativeLot) return;
    } else if (message.action === 'add') {
      const editor = /^\/(?:[a-z]{2}\/)?lots\/offerEdit\/?$/i.test(url.pathname);
      if (!Array.isArray(message.lots) || (!editor && profile?.[1] !== message.account)) return;
      if (editor && !message.lots.every(lot => lot?.id === url.searchParams.get('offer'))) return;
    } else if (!settings) {
      return;
    }
    const operation = message.type === 'fpa-lot-groups' ? request(message) : Promise.resolve(updateInventory(message));
    operation.then(reply, () => reply({ ok: false }));
    return true;
  });
})();

'use strict';

importScripts('sales-cache.js', 'raise-scheduler.js', 'ai-connection.js', 'ai-provider.js', 'ticket-draft.js');
importScripts('lot-groups-store.js');
importScripts('release-info.js', 'updates-worker.js');

async function openDraftTabs(origin, path, node, ids, windowId) {
  let opened = 0;
  for (const id of new Set(ids)) {
    const url = new URL(`${path}offerEdit`, origin);
    url.searchParams.set('node', node);
    url.hash = `fpa-copy-${id}`;
    try {
      await chrome.tabs.create({ url: url.href, windowId, active: opened === 0 });
      opened += 1;
    } catch {
      // Report how many tabs were opened if Chrome could not open all of them.
    }
  }
  return { opened };
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'fpa-open-lot-drafts' || sender.frameId !== 0 || !sender.url || !sender.tab) return;
  const url = new URL(sender.url);
  if (!['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)) return;
  const trade = url.pathname.match(/^(\/(?:[a-z]{2}\/)?lots\/)([1-9]\d*)\/trade\/?$/i);
  if (!trade || !Array.isArray(message.ids) || !message.ids.every(id => typeof id === 'string' && /^[1-9]\d*$/.test(id))) return;
  openDraftTabs(url.origin, trade[1], trade[2], message.ids, sender.tab.windowId).then(reply);
  return true;
});

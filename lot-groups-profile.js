(() => {
  'use strict';

  const { accountId, categoryId, offerId } = globalThis.fpaLotOffers;
  const account = accountId(document);
  const profile = /^\/(?:[a-z]{2}\/)?users\/([1-9]\d*)\/?$/i.exec(location.pathname);
  const content = document.querySelector('#content');
  if (!content || !account || profile?.[1] !== account) return;

  const { offerCheckbox, categoryCheckbox, selectionArea, protectRow, syncChecked, createPicker } = globalThis.fpaLotGroupControls;
  const rows = new Map();
  const categories = new Map();
  const sections = '#content .offer';
  const picker = createPicker(account, () => [...rows.values()]
    .filter(lot => lot.input.checked && lot.input.isConnected));
  picker.element.classList.add('fpa-lot-group-picker--profile');

  function offerFromRow(row) {
    let url;
    try {
      url = new URL(row.href);
    } catch {
      return null;
    }
    if (!['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)) return null;
    const endpoint = /^\/(?:[a-z]{2}\/)?lots\/(offer|offerEdit)\/?$/i.exec(url.pathname)?.[1]?.toLowerCase();
    if (!endpoint) return null;
    return offerId(row.dataset.offer) || offerId(url.searchParams.get(endpoint === 'offer' ? 'id' : 'offer'));
  }

  function sync() {
    let active = false;
    for (const { input, lots } of categories.values()) {
      const checked = lots.filter(lot => lot.input.checked).length;
      syncChecked(input, checked, lots.length);
      active ||= checked > 0;
    }
    picker.element.hidden = !active;
    picker.sync();
  }

  function mount() {
    if (accountId(document) !== account) return;
    for (const [row] of rows) if (!row.isConnected) rows.delete(row);
    for (const [section] of categories) if (!section.isConnected) categories.delete(section);
    for (const section of document.querySelectorAll(sections)) {
      const links = section.querySelectorAll('.offer-list-title a[href], a.btn-plus[href]');
      const node = Array.from(links, link => categoryId(link.href)).find(Boolean);
      if (!node) continue;
      const lots = [];
      for (const row of section.querySelectorAll('a.tc-item[href]')) {
        if (!rows.has(row)) {
          const id = offerFromRow(row);
          const cell = row.querySelector('.tc-desc') ?? row.querySelector('.tc-desc-text');
          if (!cell || !id) continue;
          const input = offerCheckbox(cell.textContent.trim() || `#${id}`, sync);
          const badges = document.createElement('span');
          cell.classList.add('fpa-lot-select-cell');
          cell.prepend(selectionArea(input));
          cell.append(badges);
          protectRow(row, input, () => !picker.element.hidden);
          rows.set(row, { id, node, input });
          picker.showBadges(badges, id);
        }
        lots.push(rows.get(row));
      }
      if (!lots.length && !categories.has(section)) continue;
      let selection = categories.get(section);
      if (!selection || !selection.input.isConnected) {
        const title = section.querySelector('.offer-list-title');
        const heading = title?.querySelector('h2, h3, h4') ?? title;
        const name = heading?.textContent.trim() || '';
        const input = categoryCheckbox(name, () => {
          for (const lot of selection.lots) lot.input.checked = input.checked;
          sync();
        });
        selection = { input, lots };
        (heading ?? section).prepend(selectionArea(input));
        categories.set(section, selection);
      }
      selection.lots = lots;
      selection.input.disabled = !lots.length;
    }
    if (rows.size && !picker.element.isConnected) {
      rows.keys().next().value.closest('.offer').before(picker.element);
    }
    sync();
  }

  mount();
  new MutationObserver(records => {
    const selector = '.offer, a.tc-item[href]';
    if (records.some(record => [...record.addedNodes, ...record.removedNodes]
      .some(node => node.matches?.(selector) || node.querySelector?.(selector)))) mount();
  }).observe(content, { childList: true, subtree: true });
})();

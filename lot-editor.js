(() => {
  'use strict';

  const root = document.documentElement;
  const commissionAttribute = 'data-fpa-lot-commission';
  const buyerPriceAttribute = 'data-fpa-lot-buyer-price';
  const sellerSelector = 'input[name="price"]:not([type="hidden"]), input[name="fields[price]"]:not([type="hidden"])';
  const tableSelector = '.table-buyers-prices';
  const locale = root.lang.toLowerCase().split('-')[0];
  const translations = {
    ru: {
      buyer: 'Цена для покупателя', commission: 'Комиссия FunPay',
      empty: 'Сначала укажите цену за 1 шт.', unavailable: 'Нет цены для покупателя в этой валюте.',
      commissionWithPayment: 'Комиссия с учётом способа оплаты',
      commissionUnavailable: 'Нет данных о комиссии.'
    },
    en: {
      buyer: 'Buyer price', commission: 'FunPay commission',
      empty: 'Enter the price per unit first.', unavailable: 'No buyer price in this currency.',
      commissionWithPayment: 'Commission including payment fees',
      commissionUnavailable: 'Commission data unavailable.'
    },
    uk: {
      buyer: 'Ціна для покупця', commission: 'Комісія FunPay',
      empty: 'Спочатку вкажіть ціну за 1 шт.', unavailable: 'Немає ціни для покупця в цій валюті.',
      commissionWithPayment: 'Комісія з урахуванням способу оплати',
      commissionUnavailable: 'Немає даних про комісію.'
    }
  };
  const language = Object.hasOwn(translations, locale) ? locale : 'en';
  const text = translations[language];
  const percent = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const editors = new Map();
  let sequence = 0;

  const { inputAmount, formCurrency, readQuotes, sellerValue, preferredQuote, setPrice } = globalThis.fpaLotPrices;

  function createEditor(seller, group) {
    const { form } = seller;
    const listeners = new AbortController();
    const { signal } = listeners;
    const id = `fpa-lot-buyer-price-${++sequence}`;
    const commission = document.createElement('p');
    commission.className = 'fpa-lot-commission text-muted';
    const buyerGroup = document.createElement('div');
    buyerGroup.className = 'form-group fpa-lot-buyer-price';
    buyerGroup.innerHTML = `
      <label for="${id}"></label>
      <div class="has-feedback fpa-lot-buyer-control">
        <input class="form-control" id="${id}" type="text" inputmode="decimal" autocomplete="off" aria-describedby="${id}-hint">
        <span class="form-control-feedback" aria-hidden="true"></span>
      </div>
      <span class="text-muted fpa-lot-buyer-hint" id="${id}-hint"></span>
    `;
    buyerGroup.querySelector('label').textContent = text.buyer;
    const buyer = buyerGroup.querySelector('input');
    const unit = buyerGroup.querySelector('.form-control-feedback');
    const hint = buyerGroup.querySelector('.fpa-lot-buyer-hint');
    group.append(commission);
    group.after(buyerGroup);

    let current;
    let reference;
    let pending;

    function render() {
      const sellerAmount = inputAmount(seller.value);
      const currency = formCurrency(seller, group);
      const quote = current?.seller === sellerAmount && current.currency === currency ? current : null;
      const fee = quote?.balance ?? quote?.buyer;
      const difference = fee && fee.amount - sellerAmount;
      const commissionLabel = quote?.balance ? text.commission : text.commissionWithPayment;
      commission.hidden = root.getAttribute(commissionAttribute) !== 'true';
      buyerGroup.hidden = root.getAttribute(buyerPriceAttribute) !== 'true';
      commission.textContent = fee && difference >= -1e-8
        ? `${commissionLabel} — ${percent.format(Math.max(0, difference) / fee.amount * 100)}%`
        : text.commissionUnavailable;
      commission.title = fee?.method ?? '';
      unit.textContent = currency;
      const usable = reference?.currency === currency;
      buyer.disabled = seller.disabled || seller.readOnly || !usable;
      hint.textContent = usable ? reference.buyer.method : sellerAmount ? text.unavailable : text.empty;
      if (document.activeElement !== buyer) {
        if (quote) buyer.value = quote.buyer.amount.toFixed(quote.buyer.precision);
        else if (!sellerAmount || !usable) buyer.value = '';
      }
    }

    function syncQuote() {
      const sellerAmount = inputAmount(seller.value);
      const currency = formCurrency(seller, group);
      const quotes = readQuotes(form, currency);
      const method = preferredQuote(quotes);
      const balance = quotes.find(quote => /^(?:(?:з\s+)?баланс|(?:funpay\s+)?balance)(?:\s|$)/i.test(quote.method));
      current = sellerAmount && method ? { seller: sellerAmount, buyer: method, balance, currency } : null;
      if (current) reference = current;
      const request = pending;
      pending = null;
      if (request && current?.seller === request.seller
        && Math.abs(method.amount - request.target) > 0.5 * 10 ** -method.precision) {
        // Account for the rounding applied by the native price table.
        setPrice(seller, sellerValue(seller, request.target, method.amount / sellerAmount));
      }
      render();
    }

    buyer.addEventListener('input', () => {
      const target = inputAmount(buyer.value);
      if (!target || buyer.disabled) return;
      const value = sellerValue(seller, target, reference.buyer.amount / reference.seller);
      pending = { target, seller: inputAmount(value) };
      if (!setPrice(seller, value)) pending = null;
    }, { signal });
    buyer.addEventListener('blur', render, { signal });
    buyer.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      buyer.blur();
    }, { signal });

    function onSellerInput() {
      if (document.activeElement === seller) pending = null;
      render();
    }
    seller.addEventListener('input', onSellerInput, { signal });
    seller.addEventListener('change', onSellerInput, { signal });

    const quotesObserver = new MutationObserver(records => {
      const tableChanged = records.some(record =>
        record.target.parentElement?.closest(tableSelector) || record.target.closest?.(tableSelector)
        || [...record.addedNodes, ...record.removedNodes].some(node =>
          node.matches?.(tableSelector) || node.querySelector?.(tableSelector)));
      if (tableChanged) syncQuote();
      else if (records.some(record => record.target === seller)) render();
    });
    quotesObserver.observe(form, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['disabled', 'readonly']
    });

    const sizeObserver = new ResizeObserver(([entry]) => {
      const width = entry.target.getBoundingClientRect().width;
      if (width > 0) buyerGroup.style.setProperty('--fpa-lot-price-width', `${width}px`);
    });
    sizeObserver.observe(seller);
    syncQuote();

    return {
      render,
      dispose() {
        listeners.abort();
        quotesObserver.disconnect();
        sizeObserver.disconnect();
        commission.remove();
        buyerGroup.remove();
      }
    };
  }

  function scanEditors() {
    for (const [seller, editor] of editors) {
      if (seller.isConnected && seller.form) continue;
      editor.dispose();
      editors.delete(seller);
    }
    for (const seller of document.querySelectorAll(sellerSelector)) {
      const group = seller.closest('.form-group');
      const { form } = seller;
      if (!form || !group || editors.has(seller)) continue;
      if (!form.closest('.modal-offer-editor') && !form.querySelector(tableSelector)
        && !/\/(?:lots\/offer(?:Edit|Save)|offer\/(?:edit|save))(?:[/?#]|$)/i.test(form.action)) continue;
      editors.set(seller, createEditor(seller, group));
    }
  }

  const editorObserver = new MutationObserver(records => {
    const selector = `form, ${sellerSelector}, ${tableSelector}`;
    if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
      node.matches?.(selector) || node.querySelector?.(selector)))) scanEditors();
  });

  function syncSettings() {
    const enabled = root.getAttribute(commissionAttribute) === 'true' || root.getAttribute(buyerPriceAttribute) === 'true';
    if (enabled) {
      editorObserver.observe(document.body, { childList: true, subtree: true });
      scanEditors();
      for (const editor of editors.values()) editor.render();
    } else {
      editorObserver.disconnect();
      for (const editor of editors.values()) editor.dispose();
      editors.clear();
    }
  }

  new MutationObserver(syncSettings).observe(root, { attributeFilter: [commissionAttribute, buyerPriceAttribute] });
  syncSettings();
})();

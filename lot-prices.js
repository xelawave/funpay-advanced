(() => {
  'use strict';

  const tableSelector = '.table-buyers-prices';

  function readAmount(value) {
    const compact = value.trim().replace(/\s/g, '');
    if (!/^(?:\d[\d.,]*|[.,]\d+)$/.test(compact)) return null;
    const point = Math.max(compact.lastIndexOf('.'), compact.lastIndexOf(','));
    const number = point < 0 ? Number(compact)
      : Number(`${compact.slice(0, point).replace(/[.,]/g, '')}.${compact.slice(point + 1)}`);
    return Number.isFinite(number) && number > 0 ? number : null;
  }

  function inputAmount(value) {
    const trimmed = value.trim();
    return /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(trimmed) ? readAmount(trimmed) : null;
  }

  function decimalPlaces(value) {
    const [mantissa, exponent = '0'] = value.toLowerCase().split('e');
    return Math.max(0, (mantissa.match(/[.,](\d+)$/)?.[1].length ?? 0) - Number(exponent));
  }

  function readCurrency(value) {
    if (/\$|\bUSD\b|доллар|долар|dollar/i.test(value)) return '$';
    if (/€|\bEUR\b|евро|євро|euro/i.test(value)) return '€';
    if (/₽|\bRUB\b|руб|ruble|rouble|¤/i.test(value)) return '₽';
    return '';
  }

  function formCurrency(seller, group) {
    return readCurrency(seller.dataset.currency || seller.dataset.unit || '')
      || readCurrency(group.querySelector('.form-control-feedback, .input-group-addon, .unit')?.textContent ?? '')
      || readCurrency(seller.ownerDocument.querySelector('.menu-item-currencies')?.textContent ?? '');
  }

  function readQuotes(form, currency) {
    if (!currency) return [];
    const table = form.querySelector(tableSelector);
    return [...(table?.rows ?? [])].flatMap(row => {
      const price = row.cells.length > 1 ? row.cells[row.cells.length - 1].textContent : '';
      if (readCurrency(price) !== currency) return [];
      const value = price.match(/\d(?:[\d.,\s]*\d)?/)?.[0] ?? '';
      const amount = readAmount(value);
      if (amount === null) return [];
      const method = row.cells[0].textContent.replace(/\s+/g, ' ').trim();
      return [{ amount, method, precision: Math.min(8, Math.max(2, decimalPlaces(value))) }];
    });
  }

  function sellerValue(seller, target, ratio, requestedPrecision = 0) {
    const configuredStep = seller.getAttribute('step') ?? (seller.type === 'number' ? '1' : 'any');
    const step = Number(configuredStep);
    const stepped = Number.isFinite(step) && step > 0;
    const min = seller.min === '' ? NaN : Number(seller.min);
    const max = seller.max === '' ? Infinity : Number(seller.max);
    const base = stepped && Number.isFinite(min) ? min : stepped ? Number(seller.getAttribute('value')) || 0 : 0;
    const decimals = stepped ? Math.max(decimalPlaces(String(step)), decimalPlaces(String(base)), decimalPlaces(String(max)))
      : Math.max(2, decimalPlaces(seller.value.trim()), requestedPrecision, decimalPlaces(String(min)), decimalPlaces(String(max)));
    const precision = Math.min(decimals, 8);
    const scale = 10 ** precision;
    const increment = stepped ? Math.round(step * scale) : 1;
    if (!increment) return '';
    const start = Math.round(base * scale);
    const bottom = Math.max(1, Number.isFinite(min) ? Math.round(min * scale) : 1);
    const first = Math.ceil((bottom - start) / increment);
    const last = Number.isFinite(max) ? Math.floor((Math.round(max * scale) - start) / increment) : Infinity;
    if (first > last) return '';
    const ticks = Math.round((target / ratio * scale - start) / increment);
    const bounded = (start + Math.min(last, Math.max(first, ticks)) * increment) / scale;
    if (!Number.isFinite(bounded)) return '';
    return bounded.toFixed(precision).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
  }

  function preferredQuote(quotes) {
    return quotes.find(quote => /\bRU\b/i.test(quote.method) && /карт|card/i.test(quote.method)) ?? quotes[0];
  }

  function setPrice(seller, value) {
    if (!value || inputAmount(seller.value) === inputAmount(value)) return false;
    seller.value = value;
    seller.dispatchEvent(new Event('input', { bubbles: true }));
    seller.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  globalThis.fpaLotPrices = { inputAmount, readCurrency, formCurrency, readQuotes, sellerValue, preferredQuote, setPrice };
})();

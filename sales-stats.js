(() => {
  'use strict';

  const salesPath = /^\/(?:[a-z]{2}\/)?orders\/trade\/?$/;
  if (!salesPath.test(location.pathname)) return;

  const salesHeading = /^(?:мои продажи|мої продажі|my sales)$/i;
  const content = document.querySelector('#content');
  const filters = content?.querySelector('.orders-filter');
  const heading = content?.querySelector('h1');
  if (!filters && !salesHeading.test(heading?.textContent.trim())) return;

  const language = document.documentElement.lang.toLowerCase().split('-')[0];
  const translations = {
    ru: {
      title: 'Статистика', period: 'Период', periods: ['Сегодня', 'Вчера', '7 дней', '30 дней', 'Всё время'],
      refresh: 'Обновить данные', loading: 'Загружаем историю продаж…', readOrders: 'Прочитано заказов',
      metrics: ['Всего заказов', 'Сумма продаж', 'Средний чек', 'Закрыто', 'Ожидают подтверждения', 'Возвраты',
        'Уникальные покупатели', 'Самый активный покупатель', 'Самая дорогая продажа', 'Популярный товар', 'Популярная категория'],
      error: 'Не удалось загрузить статистику продаж.', retry: 'Повторить',
      waiting: 'FunPay попросил подождать. Загрузка продолжится автоматически.',
      limited: 'FunPay временно ограничил запросы. Повторите позже.', session: 'Войдите в FunPay и обновите страницу.',
      partial: 'Показана загруженная часть истории.',
      missingDates: 'Заказы без точной даты учтены в периоде «Всё время».',
      missingAmounts: 'Для части заказов сумма недоступна. Денежные показатели могут быть неполными.'
    },
    en: {
      title: 'Sales overview', period: 'Period', periods: ['Today', 'Yesterday', '7 days', '30 days', 'All time'],
      refresh: 'Refresh data', loading: 'Loading sales history…', readOrders: 'Orders read',
      metrics: ['Total orders', 'Sales total', 'Average order', 'Closed', 'Awaiting confirmation', 'Refunds',
        'Unique buyers', 'Most active buyer', 'Largest sale', 'Top product', 'Top category'],
      error: 'Could not load sales statistics.', retry: 'Retry',
      waiting: 'FunPay asked to wait. Loading will resume automatically.',
      limited: 'FunPay temporarily limited requests. Try again later.', session: 'Sign in to FunPay and reload the page.',
      partial: 'Only the loaded part of the history is shown.',
      missingDates: 'Orders without an exact date are included in All time.',
      missingAmounts: 'Some order amounts are unavailable. Monetary figures may be incomplete.'
    },
    uk: {
      title: 'Статистика', period: 'Період', periods: ['Сьогодні', 'Вчора', '7 днів', '30 днів', 'Весь час'],
      refresh: 'Оновити дані', loading: 'Завантажуємо історію продажів…', readOrders: 'Прочитано замовлень',
      metrics: ['Усього замовлень', 'Сума продажів', 'Середній чек', 'Закрито', 'Очікують підтвердження', 'Повернення',
        'Унікальні покупці', 'Найактивніший покупець', 'Найдорожчий продаж', 'Популярний товар', 'Популярна категорія'],
      error: 'Не вдалося завантажити статистику продажів.', retry: 'Повторити',
      waiting: 'FunPay попросив зачекати. Завантаження продовжиться автоматично.',
      limited: 'FunPay тимчасово обмежив запити. Спробуйте пізніше.', session: 'Увійдіть до FunPay та оновіть сторінку.',
      partial: 'Показано завантажену частину історії.',
      missingDates: 'Замовлення без точної дати враховано в періоді «Весь час».',
      missingAmounts: 'Суми деяких замовлень недоступні. Грошові показники можуть бути неповними.'
    }
  };
  const locale = Object.hasOwn(translations, language) ? language : 'en';
  const labels = translations[locale];

  const { dayLength, todayInMoscow, orderDay } = globalThis.fpaOrderDates;
  const { accountId } = globalThis.fpaTicketOrders;
  const pageAccount = accountId(document);

  const currencySymbols = new Map([['USD', '$'], ['EUR', '€'], ['RUB', '₽'], ['¤', '₽'], ['РУБ.', '₽']]);
  const currencyNames = new Map([
    ['$', '$'], ['€', '€'], ['₽', '₽'],
    ['доллары', '$'], ['долари', '$'], ['dollars', '$'], ['us dollars', '$'],
    ['евро', '€'], ['євро', '€'], ['euros', '€'],
    ['рубли', '₽'], ['рублі', '₽'], ['rubles', '₽'], ['roubles', '₽']
  ]);
  const statusClasses = new Map([['text-success', 'closed'], ['text-primary', 'paid'], ['text-warning', 'refunded']]);
  const amountDigits = 8;
  const moneyScale = 10n ** BigInt(amountDigits);
  const centScale = moneyScale / 100n;
  const numbers = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: amountDigits });
  const salesUrl = new URL(location.pathname.replace(/\/$/, ''), location.origin);
  const periods = [[0, 0], [1, 1], [6, 0], [29, 0], [Infinity, 0]];

  function archiveCutoff(today) {
    const date = new Date(today * dayLength);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() - 3;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)) / dayLength;
  }

  function orderAmount(value) {
    const suffix = /^(\d[\d\s.,]*)\s*([\p{Sc}\p{L}][\p{Sc}\p{L}.\s]*)$/u.exec(value);
    const prefix = /^([\p{Sc}\p{L}][\p{Sc}\p{L}.\s]*?)\s*(\d[\d\s.,]*)$/u.exec(value);
    const price = (suffix?.[1] ?? prefix?.[2])?.replace(/\s/g, '');
    if (!price) return null;
    const decimalPoint = Math.max(price.lastIndexOf('.'), price.lastIndexOf(','));
    const whole = decimalPoint < 0 ? price : price.slice(0, decimalPoint).replace(/[.,]/g, '');
    const fraction = decimalPoint < 0 ? '' : price.slice(decimalPoint + 1);
    if (fraction.length > amountDigits) return null;

    const unit = (suffix?.[2] ?? prefix[1]).trim().toUpperCase();
    return {
      amount: BigInt(whole) * moneyScale + BigInt(fraction.padEnd(amountDigits, '0')),
      unit: currencySymbols.get(unit) ?? unit
    };
  }

  function cleanText(element) {
    return element?.textContent.replace(/\s+/g, ' ').trim() ?? '';
  }

  function archiveScope(root) {
    const userId = accountId(root);
    if (!userId) return null;

    const currencyMenu = root.querySelector('.menu-item-currencies');
    const legacyCurrency = cleanText(currencyMenu?.querySelector(':scope > a, :scope > button'));
    if (legacyCurrency) return JSON.stringify([userId, locale, legacyCurrency]);
    const selectedCurrency = cleanText(currencyMenu).toLowerCase();
    const unit = currencyNames.get(selectedCurrency) ?? currencySymbols.get(selectedCurrency.toUpperCase());
    if (unit) return JSON.stringify([userId, locale, unit]);
    for (const price of root.querySelectorAll('.tc-item .tc-price')) {
      const total = orderAmount(cleanText(price));
      if (total) return JSON.stringify([userId, locale, total.unit]);
    }
    return null;
  }

  function decodeOrders(snapshot) {
    for (const order of snapshot?.records ?? []) {
      if (order.total) order.total.amount = BigInt(order.total.amount);
    }
    return snapshot;
  }

  function encodeOrders(records) {
    return records.map(order => order.total
      ? { ...order, total: { ...order.total, amount: order.total.amount.toString() } }
      : order);
  }

  async function readArchive(root, signal) {
    const scope = archiveScope(root);
    if (!scope) return null;
    try {
      const result = await chrome.runtime.sendMessage({ type: 'fpa-sales-archive', action: 'read', scope });
      signal.throwIfAborted();
      if (!result?.ok) return null;

      const { generation, archive, recent } = result;
      return { scope, generation, archive: decodeOrders(archive), recent: decodeOrders(recent) };
    } catch {
      return null;
    }
  }

  function readBatch(root, responseDay, firstPage) {
    const scope = root.querySelector('#content') ?? root;
    const table = scope.querySelector('.orders-table, .dyn-table-body, .dyn-table');
    const rows = [...(table ?? scope).querySelectorAll('a.tc-item')];
    const nextField = [...root.querySelectorAll('input[name="continue"]')].at(-1);
    const heading = scope.querySelector('h1');
    const salesPage = firstPage && (scope.querySelector('.orders-filter') || salesHeading.test(heading?.textContent.trim()));
    if (!table && !nextField && !rows.length && !salesPage) {
      throw new Error('Sales history is unavailable');
    }

    const records = rows.map(row => {
      const orderLink = row.getAttribute('href')?.match(/\/orders\/([A-Z\d]+)\/?(?:[?#]|$)/i);
      const number = (cleanText(row.querySelector('.tc-order')).replace(/^#\s*/, '') || orderLink?.[1])?.toUpperCase();
      const statusLabel = row.querySelector('.tc-status');
      if (!number) throw new Error('Missing order number');

      const date = row.querySelector('.tc-date-time');
      const time = date?.querySelector('time');
      const day = orderDay(time?.dateTime || time?.dataset.timestamp || date?.dataset.timestamp || cleanText(date), responseDay);
      const statusClass = [...(statusLabel?.classList ?? [])].find(name => statusClasses.has(name));
      let status = statusClasses.get(statusClass) ?? 'other';
      if (!statusLabel) {
        if (row.classList.contains('warning')) status = 'refunded';
        else if (row.classList.contains('info')) status = 'paid';
        else status = 'closed';
      }
      if (status === 'refunded' || status === 'other') return { number, day, status };

      const total = orderAmount(cleanText(row.querySelector('.tc-price')));
      const buyerNode = row.querySelector('.tc-user .media-user-name') ?? row.querySelector('.tc-user');
      const buyer = cleanText(buyerNode);
      const profile = row.querySelector('.tc-user[data-href], .tc-user [data-href*="/users/"], .tc-user a[href*="/users/"]');
      const profilePath = profile?.dataset.href ?? profile?.getAttribute('href');
      const buyerId = profilePath?.match(/\/users\/(\d+)(?:[/?#]|$)/)?.[1] ?? buyer.toLowerCase();
      const description = row.querySelector('.order-desc, .tc-desc');
      const categoryNode = description?.querySelector('.text-muted');
      const productNode = description?.querySelector('.tc-desc-text') ?? description?.querySelector(':scope > div:not(.text-muted)');
      const product = cleanText(productNode ?? (categoryNode ? null : description));
      return { number, day, status, total, buyer, buyerId, product, category: cleanText(categoryNode) };
    });

    const cursor = nextField?.value.trim();
    const next = cursor && cursor !== '0' ? cursor : null;
    if (next && !records.length) throw new Error('Empty page with a continuation cursor');

    const pagingForm = nextField?.form;
    const fields = firstPage && pagingForm ? new FormData(pagingForm) : undefined;
    return { records, next, fields };
  }

  const panel = document.createElement('section');
  panel.id = 'fpa-sales-stats';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'fpa-sales-title');
  panel.innerHTML = `
    <div class="fpa-sales-header">
      <h2 id="fpa-sales-title"></h2>
      <div class="fpa-sales-controls">
        <button class="btn btn-primary fpa-sales-refresh" type="button"></button>
        <select class="form-control fpa-sales-period"></select>
      </div>
    </div>
    <div class="fpa-sales-summary" aria-live="polite" hidden>
      <dl class="fpa-sales-primary"></dl>
      <dl class="fpa-sales-details"></dl>
      <p class="fpa-sales-note" hidden></p>
    </div>
    <div class="fpa-sales-feedback" hidden>
      <span role="status"></span>
      <button class="btn btn-default fpa-sales-retry" type="button" hidden></button>
    </div>
  `;

  const summary = panel.querySelector('.fpa-sales-summary');
  const note = summary.querySelector('.fpa-sales-note');
  const periodSelect = panel.querySelector('.fpa-sales-period');
  const refresh = panel.querySelector('.fpa-sales-refresh');
  const feedback = panel.querySelector('.fpa-sales-feedback');
  const status = feedback.querySelector('[role="status"]');
  const retry = feedback.querySelector('button');
  const primary = summary.querySelector('.fpa-sales-primary');
  const details = summary.querySelector('.fpa-sales-details');
  const metricValues = labels.metrics.map((label, index) => {
    const metric = document.createElement('div');
    const title = document.createElement('dt');
    const value = document.createElement('dd');
    title.textContent = label;
    metric.append(title, value);
    (index < 3 ? primary : details).append(metric);
    return value;
  });
  panel.querySelector('h2').textContent = labels.title;
  periodSelect.setAttribute('aria-label', labels.period);
  labels.periods.forEach((label, index) => periodSelect.add(new Option(label, String(index))));
  refresh.textContent = labels.refresh;
  retry.textContent = labels.retry;

  let referenceDay = todayInMoscow();
  let initialRoot = location.search ? null : document;
  let next;
  let pagingFields;
  let requestUrl = salesUrl;
  let retryState;
  let lastDatedDay = Infinity;
  let activeLoad;
  let cache;
  const visitedCursors = new Set();
  const orders = new Map();

  function needsPage() {
    if (next === undefined) return true;
    if (!next) return false;
    const [offset] = periods[periodSelect.selectedIndex];
    const cutoff = offset === Infinity && cache?.archive ? cache.archive.before : referenceDay - offset;
    return lastDatedDay >= cutoff;
  }

  function canUseRecent() {
    if (cache?.recent?.day !== referenceDay) return false;
    const [offset] = periods[periodSelect.selectedIndex];
    const cutoff = offset === Infinity ? cache.archive?.before ?? -Infinity : referenceDay - offset;
    return cache.recent.from <= cutoff;
  }

  function* availableOrders(saved = false) {
    const fresh = saved ? new Map(cache.recent.records.map(order => [order.number, order])) : orders;
    yield* fresh.values();
    if (!saved && next === null) return;
    for (const order of cache?.archive?.records ?? []) {
      if (!fresh.has(order.number)) yield order;
    }
  }

  async function saveHistory(signal) {
    if (!cache) return;
    const before = archiveCutoff(referenceDay);
    // The archive can advance only once the server pages reach its previous boundary.
    const reachedArchive = cache.archive && lastDatedDay < cache.archive.before;
    let archive;
    if (!next || reachedArchive) {
      const records = [...availableOrders()].filter(order => order.day === null || order.day < before);
      archive = { before, records: encodeOrders(records) };
    }
    const from = next ? Math.max(before, lastDatedDay + 1) : before;
    const records = [...orders.values()].filter(order => order.day === null || order.day >= from);
    const recent = { day: referenceDay, from, records: encodeOrders(records) };
    const { scope, generation } = cache;
    try {
      const result = await chrome.runtime.sendMessage({ type: 'fpa-sales-archive', action: 'save', scope, generation, archive, recent });
      signal.throwIfAborted();
      if (!result?.ok) return;
      if (result.archiveSaved) cache.archive = decodeOrders(archive);
      cache.recent = decodeOrders(result.recent);
    } catch {
      // Statistics are still available in this tab if the browser cannot save the archive.
    }
  }

  class HistoryRequestError extends Error {
    constructor(status, messageKey = 'error') {
      super(`Sales history request returned HTTP ${status}`);
      this.messageKey = messageKey;
    }
  }

  function retryDelay(response, attempt) {
    const value = response.headers.get('Retry-After')?.trim() ?? '';
    const now = Date.now();
    const retryAt = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
    if (Number.isFinite(new Date(retryAt).getTime())) return Math.max(650, retryAt - now);
    return 1500 * 2 ** attempt;
  }

  function wait(delay, signal) {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', abort);
        resolve();
      }, delay);
      signal.addEventListener('abort', abort, { once: true });
    });
  }

  async function requestHistory(firstPage, body, signal) {
    for (let attempt = 0; ; attempt += 1) {
      signal.throwIfAborted();
      const pause = (retryState?.until ?? 0) - Date.now();
      if (pause > 12_000) throw retryState.error;
      if (pause > 0) {
        renderProgress(labels.waiting);
        await wait(pause, signal);
      }
      signal.throwIfAborted();
      if (!needsPage()) return null;

      const response = await fetch(requestUrl, {
        method: firstPage ? 'GET' : 'POST', body, credentials: 'same-origin',
        headers: firstPage ? undefined : { 'X-Requested-With': 'XMLHttpRequest' },
        redirect: firstPage ? 'follow' : 'error', cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)])
      });
      signal.throwIfAborted();
      if (response.ok) {
        retryState = undefined;
        return response;
      }

      const code = response.status;
      const challenge = response.headers.get('cf-mitigated') === 'challenge';
      const message = code === 429 ? 'limited' : !challenge && [401, 403].includes(code) ? 'session' : 'error';
      const error = new HistoryRequestError(code, message);
      if (![429, 502, 503, 504].includes(code) || challenge) throw error;

      const delay = retryDelay(response, attempt);
      retryState = { until: Date.now() + delay, error };
      if (attempt >= 2 || delay > 12_000) throw error;
    }
  }

  async function loadPage(signal) {
    const firstPage = next === undefined;
    const cursor = next;
    let root = initialRoot;
    if (!root) {
      const body = firstPage ? undefined : new URLSearchParams(pagingFields);
      if (body) body.set('continue', cursor);
      const response = await requestHistory(firstPage, body, signal);
      signal.throwIfAborted();
      if (!response) return;
      const url = new URL(response.url);
      if (url.origin !== location.origin || !salesPath.test(url.pathname)) {
        if (url.origin === location.origin && /\/account\/login\/?$/.test(url.pathname)) throw new HistoryRequestError(401, 'session');
        throw new Error('Unexpected sales history destination');
      }
      const markup = await response.text();
      signal.throwIfAborted();
      requestUrl = url;
      if (!firstPage && !markup.trim()) {
        next = null;
        return;
      }
      root = new DOMParser().parseFromString(markup, 'text/html');
      if ((firstPage || root.body.hasAttribute('data-app-data')) && accountId(root) !== pageAccount) {
        throw new HistoryRequestError(401, 'session');
      }
    }

    const batch = readBatch(root, todayInMoscow(), firstPage);
    if (batch.next && (batch.next === cursor || visitedCursors.has(batch.next))) throw new Error('Repeated sales history cursor');

    if (firstPage && (root !== document || cache === undefined)) {
      const loadedCache = await readArchive(root, signal);
      signal.throwIfAborted();
      cache = loadedCache;
    }
    for (const record of batch.records) {
      if (record.day !== null) lastDatedDay = record.day;
      if (!orders.has(record.number)) orders.set(record.number, record);
    }
    initialRoot = null;
    if (firstPage) pagingFields = batch.fields;
    if (cursor) visitedCursors.add(cursor);
    next = batch.next;
  }

  function recordFrequency(entries, key, label = key) {
    if (!key || !label) return;
    const entry = entries.get(key) ?? { label, count: 0 };
    entry.count += 1;
    entries.set(key, entry);
  }

  function mostFrequent(entries) {
    let best;
    for (const entry of entries.values()) {
      if (!best || entry.count > best.count) best = entry;
    }
    return best?.label ?? '—';
  }

  function formatMoney(amount, unit) {
    const decimal = `${amount / moneyScale}.${String(amount % moneyScale).padStart(amountDigits, '0')}`;
    return `${money.format(decimal)}\u00a0${unit}`;
  }

  function renderTotals(saved = false) {
    const [start, end] = periods[periodSelect.selectedIndex].map(offset => referenceDay - offset);
    const buyers = new Map();
    const products = new Map();
    const categories = new Map();
    const currencies = new Map();
    const count = { closed: 0, paid: 0, refunded: 0, other: 0 };
    let missingDates = false;
    let missingAmounts = false;
    const history = Number.isFinite(start)
      ? saved ? cache.recent.records : orders.values()
      : availableOrders(saved);
    for (const order of history) {
      if (order.day === null && Number.isFinite(start)) {
        missingDates = true;
        continue;
      }
      if (order.day !== null && (order.day < start || order.day > end)) continue;
      count[order.status] += 1;
      if (order.status !== 'closed' && order.status !== 'paid') continue;

      recordFrequency(buyers, order.buyerId, order.buyer);
      recordFrequency(products, order.product);
      recordFrequency(categories, order.category);
      if (!order.total) {
        missingAmounts = true;
        continue;
      }

      const { unit, amount } = order.total;
      const group = currencies.get(unit) ?? { closed: 0n, paid: 0n, largest: 0n, count: 0 };
      group[order.status] += amount;
      group.count += 1;
      if (amount > group.largest) group.largest = amount;
      currencies.set(unit, group);
    }

    const groups = [...currencies];
    const totals = groups.map(([unit, { closed, paid }]) => formatMoney(closed + paid, unit));
    const averages = groups.map(([unit, group]) => {
      const divisor = BigInt(group.count) * centScale;
      const cents = (group.closed + group.paid + divisor / 2n) / divisor;
      return formatMoney(cents * centScale, unit);
    });
    const largest = groups.map(([unit, { largest }]) => formatMoney(largest, unit));
    const statusTotal = status => {
      const amounts = groups.filter(([, group]) => group[status] > 0n)
        .map(([unit, group]) => formatMoney(group[status], unit));
      const number = numbers.format(count[status]);
      return amounts.length ? `${number} (${amounts.join(' · ')})` : number;
    };
    const values = [
      numbers.format(count.closed + count.paid + count.refunded + count.other),
      totals.join(' · ') || (missingAmounts ? '—' : numbers.format(0)), averages.join(' · ') || '—',
      statusTotal('closed'), statusTotal('paid'), numbers.format(count.refunded),
      numbers.format(buyers.size), mostFrequent(buyers), largest.join(' · ') || '—',
      mostFrequent(products), mostFrequent(categories)
    ];
    metricValues.forEach((element, index) => { element.textContent = values[index]; });
    metricValues.at(-2).title = values.at(-2);
    note.textContent = [missingDates && labels.missingDates, missingAmounts && labels.missingAmounts].filter(Boolean).join(' ');
    note.hidden = !note.textContent;
    feedback.hidden = true;
    summary.hidden = false;
  }

  function renderProgress(message = labels.loading) {
    status.textContent = `${message} ${labels.readOrders} — ${numbers.format(orders.size)}`;
  }

  function renderLoading() {
    summary.hidden = true;
    feedback.hidden = false;
    retry.hidden = true;
    renderProgress();
  }

  function resetHistory(today) {
    referenceDay = today;
    initialRoot = null;
    next = undefined;
    pagingFields = undefined;
    requestUrl = salesUrl;
    lastDatedDay = Infinity;
    cache = undefined;
    orders.clear();
    visitedCursors.clear();
  }

  async function update({ refreshData = false } = {}) {
    if (panel.hidden) return;
    if (activeLoad) {
      if (needsPage()) renderLoading();
      else renderTotals();
      return;
    }

    const today = todayInMoscow();
    if (today !== referenceDay) resetHistory(today);

    if (!refreshData && canUseRecent()) {
      renderTotals(true);
      return;
    }
    if (!needsPage()) {
      renderTotals();
      return;
    }

    const load = new AbortController();
    const { signal } = load;
    activeLoad = load;
    refresh.disabled = true;

    try {
      if (!refreshData && cache === undefined) {
        const saved = await readArchive(document, signal);
        signal.throwIfAborted();
        cache = saved;
        if (canUseRecent()) {
          renderTotals(true);
          return;
        }
      }
      do {
        renderLoading();
        while (needsPage()) {
          await loadPage(signal);
          signal.throwIfAborted();
          if (needsPage()) {
            renderProgress();
            await wait(650, signal);
          }
        }
        renderTotals();
        await saveHistory(signal);
        signal.throwIfAborted();
      } while (needsPage());
    } catch (error) {
      if (signal.aborted) return;
      if (needsPage()) {
        const message = labels[error.messageKey ?? 'error'];
        const hasRecords = orders.size || cache?.archive?.records.length;
        if (hasRecords) renderTotals();
        feedback.hidden = false;
        status.textContent = hasRecords ? `${labels.partial} ${message}` : message;
        retry.hidden = false;
        console.warn('FunPay Advanced:', error.message);
      } else {
        renderTotals();
      }
    } finally {
      if (activeLoad === load) {
        activeLoad = undefined;
        refresh.disabled = false;
      }
    }
  }

  periodSelect.addEventListener('change', () => update());
  refresh.addEventListener('click', () => {
    if (activeLoad || panel.hidden) return;
    resetHistory(todayInMoscow());
    update({ refreshData: true });
  });

  retry.addEventListener('click', () => update({ refreshData: true }));
  if (filters) filters.after(panel);
  else heading.after(panel);

  const root = document.documentElement;
  function stopLoading() {
    activeLoad?.abort();
    activeLoad = undefined;
    refresh.disabled = false;
  }

  function syncVisibility() {
    const enabled = root.dataset.fpaSalesStats === 'enabled';
    if (enabled === !panel.hidden) return;
    panel.hidden = !enabled;
    if (enabled) {
      if (location.hash === '#fpa-sales-stats') panel.scrollIntoView();
      update();
    } else {
      stopLoading();
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !Object.hasOwn(changes, 'salesArchiveGeneration')) return;
    stopLoading();
    resetHistory(todayInMoscow());
    update();
  });
  new MutationObserver(syncVisibility).observe(root, { attributeFilter: ['data-fpa-sales-stats'] });
  syncVisibility();
})();

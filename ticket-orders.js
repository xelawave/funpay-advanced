(() => {
  'use strict';

  const { dayLength, todayInMoscow, orderDay } = globalThis.fpaOrderDates;
  const orderPath = /^\/(?:[a-z]{2}\/)?orders\/([A-Z\d]{8})\/?$/i;
  const salesPath = /^\/(?:[a-z]{2}\/)?orders\/trade\/?$/;
  const paid = /^(?:оплачен|оплачений|сплачено|сплачений|paid|awaiting confirmation|ожидает подтверждения|очікує підтвердження)$/i;
  const paymentMessage = /оплати[лв]|оплач[еє]|поступила оплата|сплати[лв]|сплач[еє]|\bpaid\b|payment (?:received|confirmed)/i;
  const historyPath = '/chat/history';
  const maxHistoryPages = 12;
  const maxLimit = 500;
  const maxMessages = 120;
  const maxMessageLength = 400;
  const defaultRetryDelay = 5_000;
  const moscowOffset = 3 * 3_600_000;
  const clean = node => node?.textContent.replace(/\s+/g, ' ').trim() ?? '';
  const userId = value => /^[1-9]\d*$/.test(String(value ?? '')) ? String(value) : null;
  const clockPattern = /(?:^|\s|,)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap]m))?(?=\W|$)/i;

  function accountId(doc) {
    try {
      const data = JSON.parse(doc.body?.dataset.appData ?? '{}');
      return userId((Array.isArray(data) ? data[0] : data)?.userId);
    } catch {
      return null;
    }
  }

  function orderId(href) {
    if (!href) return null;
    try {
      const url = new URL(href, location.origin);
      return url.origin === location.origin ? orderPath.exec(url.pathname)?.[1].toUpperCase() ?? null : null;
    } catch {
      return null;
    }
  }

  function timeRange(value, today, fallbackDay) {
    if (!value) return null;
    if (/^\d{10}(?:\d{3})?$/.test(value)) {
      const time = Number(value) * (value.length === 10 ? 1000 : 1);
      return { start: time, end: time };
    }
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) {
      const iso = value.replace(' ', 'T');
      const time = Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + '+03:00');
      if (Number.isFinite(time)) return { start: time, end: time };
    }
    const onlyClock = /^\d{1,2}:\d{2}/.test(value);
    const day = onlyClock ? fallbackDay : orderDay(value, today);
    if (day === null) return null;
    const match = clockPattern.exec(value);
    const dayStart = day * dayLength - moscowOffset;
    if (!match) return { start: dayStart, end: dayStart + dayLength - 1 };
    const [, hourText, minute, second, meridiem] = match;
    let hour = Number(hourText);
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      hour = hour % 12 + (meridiem.toLowerCase() === 'pm' ? 12 : 0);
    }
    if (hour > 23 || Number(minute) > 59 || Number(second) > 59) return null;
    const start = dayStart + (hour * 3600 + Number(minute) * 60 + Number(second ?? 0)) * 1000;
    return { start, end: start + (second === undefined ? 59_999 : 999) };
  }

  function readTime(cell, today, fallbackDay = null) {
    if (!cell) return null;
    const time = cell.matches('time') ? cell : cell.querySelector('time');
    const label = [...cell.childNodes].map(node => node.textContent.trim()).filter(Boolean).join(' ');
    for (const value of [time?.dateTime, time?.dataset.timestamp, cell.dataset.timestamp,
      cell.getAttribute('title'), cell.dataset.originalTitle, label]) {
      const range = timeRange(value?.trim(), today, fallbackDay);
      if (range) return range;
    }
    return null;
  }

  function wait(delay, signal) {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const cancel = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', cancel);
        resolve();
      }, delay);
      signal.addEventListener('abort', cancel, { once: true });
    });
  }

  function retryDeadline(response) {
    const now = Date.now();
    const value = response.headers.get('Retry-After')?.trim() ?? '';
    const deadline = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
    if (Number.isFinite(new Date(deadline).getTime())) return Math.max(now + 1000, deadline);
    return now + defaultRetryDelay;
  }

  async function createRequester(account, signal, onPause, onRequest) {
    const key = `fpaTicketRetryAt:${account}`;
    const saved = await chrome.storage.local.get(key).catch(() => ({}));
    let retryAt = Number.isFinite(saved[key]) ? saved[key] : 0;
    let nextAt = 0;
    return async (url, options) => {
      for (let attempt = 0; ; attempt += 1) {
        if (retryAt > Date.now()) {
          onPause(retryAt);
          while (retryAt > Date.now()) await wait(Math.min(retryAt - Date.now(), 2_147_483_647), signal);
        }
        if (nextAt > Date.now()) await wait(nextAt - Date.now(), signal);
        signal.throwIfAborted();
        onRequest();
        const response = await fetch(url, {
          ...options, signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)])
        });
        nextAt = Date.now() + 650;
        if (response.status !== 429) return response;
        retryAt = retryDeadline(response);
        await chrome.storage.local.set({ [key]: retryAt }).catch(() => {});
        if (attempt >= 2) throw Object.assign(new Error('rate'), { retryAt });
      }
    };
  }

  async function fetchPage(request, url, { body, path, account, fragment = false }) {
    const response = await request(url, {
      method: body ? 'POST' : 'GET', body, credentials: 'same-origin',
      headers: body ? { 'X-Requested-With': 'XMLHttpRequest' } : undefined,
      redirect: body ? 'error' : 'follow', cache: 'no-store'
    });
    const final = new URL(response.url);
    if ([401, 403].includes(response.status) || /\/account\/login\/?$/.test(final.pathname)) throw new Error('session');
    if (!response.ok || final.origin !== location.origin || !path(final.pathname)) throw new Error('read');
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    if ((!fragment || html.body.hasAttribute('data-app-data')) && accountId(html) !== account) throw new Error('session');
    return html;
  }

  function salesReader(account, request) {
    const prefix = location.pathname.match(/^\/[a-z]{2}(?=\/account\/)/)?.[0] ?? '';
    const url = new URL(prefix + '/orders/trade?state=paid', location.origin);
    const nextField = doc => [...doc.querySelectorAll('input[name="continue"]')].at(-1);
    let fields;

    async function read(cursor) {
      let body;
      if (cursor) {
        if (!fields) await read('');
        body = new URLSearchParams(fields);
        body.set('continue', cursor);
      }

      const doc = await fetchPage(request, url, { body, path: p => salesPath.test(p), account, fragment: Boolean(body) });
      const table = doc.querySelector('.orders-table, .dyn-table-body, .dyn-table');
      if (!body && !table && !doc.querySelector('.orders-filter')) throw new Error('read');
      const rows = (table ?? doc).querySelectorAll('a.tc-item[href]');
      const today = todayInMoscow();
      const cutoff = Date.now() - dayLength;
      const orders = new Map();
      for (const row of rows) {
        const status = row.querySelector('.tc-status');
        const active = status ? paid.test(clean(status)) || status.classList.contains('text-primary') : row.classList.contains('info');
        const href = row.getAttribute('href');
        const id = orderId(href);
        if (!active || !id || orders.has(id)) continue;
        const placed = readTime(row.querySelector('.tc-date-time'), today, today);
        if (!placed || placed.end >= cutoff) continue;
        const buyerNode = row.querySelector('.tc-user .media-user-name') ?? row.querySelector('.tc-user');
        const buyerLink = row.querySelector('.tc-user[data-href], .tc-user [data-href*="/users/"], .tc-user a[href*="/users/"]');
        const buyerPath = buyerLink?.dataset.href ?? buyerLink?.getAttribute('href') ?? '';
        const description = row.querySelector('.order-desc') ?? row.querySelector('.tc-desc');
        const title = description?.querySelector('.tc-desc-text') ?? description?.querySelector(':scope > div:not(.text-muted)');
        const titleText = clean(title ?? (description?.querySelector('.text-muted') ? null : description));
        orders.set(id, {
          id, path: new URL(href, location.origin).pathname,
          placed, buyer: /\/users\/(\d+)(?:[/?#]|$)/.exec(buyerPath)?.[1] ?? null,
          buyerName: clean(buyerNode).slice(0, 100),
          title: titleText.slice(0, 500), price: clean(row.querySelector('.tc-price')).slice(0, 60)
        });
      }
      const next = nextField(doc);
      if (!body) fields = new URLSearchParams(next?.form ? new FormData(next.form) : []);
      const value = next?.value.trim();
      const continuation = value && value !== '0' ? value : null;
      if (continuation && (!rows.length || continuation === cursor)) throw new Error('read');
      return { orders: [...orders.values()], next: continuation };
    }
    return read;
  }

  function profileId(link) {
    return /\/users\/(\d+)(?:[/?#]|$)/.exec(link?.getAttribute('href') ?? '')?.[1] ?? null;
  }

  function redact(text) {
    if (/^(?:\d[\s-]?){4,8}$/.test(text)) return '[code]';
    return text.replace(/https?:\/\/\S+/gi, '[link]')
      .replace(/((?:\b(?:otp|pin|(?:verification |login )?code)|(?:код|пин-код|пін-код)(?:\s+(?:доступа|входа|подтверждения|підтвердження))?)\s*[:=—-]?\s*)(\d(?:[ -]?\d){3,7})(?![ -]?\d)/giu, '$1[code]')
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}\s*[|:]\s*[^|\s]+/gi, '[credential]')
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[email]')
      .replace(/(?:password|passcode|token|пароль|токен|логин|код доступа)\s*[:=]\s*\S+/gi, '[credential]')
      .replace(/#[a-z\d]{8}\b/gi, '[order]').replace(/[a-z\d_-]{20,}/gi, '[id]');
  }

  function messageId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  function orderReferences(item, text) {
    const ids = [...item.querySelectorAll('a[href]')].map(link => orderId(link.getAttribute('href'))).filter(Boolean);
    for (const match of text.toUpperCase().matchAll(/#([A-Z\d]{8})\b/g)) ids.push(match[1]);
    return ids;
  }

  function readMessage(item, { id, author, dated }, today) {
    const system = author === '0' || item.matches('.chat-msg-widget, .chat-msg-system')
      || Boolean(item.querySelector('.chat-msg-author-label.label-primary, .chat-msg-body .alert, .chat-msg-body [role="alert"]'));
    const authorLink = item.querySelector('.chat-msg-author-link, .media-user-name a[href]');
    const authorName = clean(authorLink || item.querySelector('.chat-msg-author-name'));
    const text = system ? clean(item) : clean(item.querySelector('.chat-msg-text'));
    const time = readTime(item.querySelector('.chat-msg-date, time'), today, dated);
    const refs = orderReferences(item, text);
    return {
      id: messageId(id ?? item.id.match(/^message-(\d+)$/)?.[1] ?? item.dataset.messageId ?? item.dataset.id),
      system, refs, time, text,
      author: userId(author) ?? profileId(authorLink) ?? userId(item.dataset.authorId ?? item.dataset.userId),
      authorName,
      payment: system && refs.length > 0 && paymentMessage.test(text),
      role: item.matches('.chat-msg-author-color-buyer') || item.querySelector('.chat-msg-author-color-buyer') ? 'buyer'
        : item.matches('.chat-msg-author-color-seller') || item.querySelector('.chat-msg-author-color-seller') ? 'seller' : null,
      heading: Boolean(authorLink || authorName || item.matches('.chat-msg-with-head')),
      attached: Boolean(item.querySelector('.chat-img, .chat-img-link, a[download]'))
    };
  }

  function pageMessages(list, today) {
    let dated = null;
    return [...list.querySelectorAll('.chat-message-list-date, .chat-msg-item')].flatMap(item => {
      if (item.matches('.chat-message-list-date')) {
        dated = orderDay(clean(item), today);
        return [];
      }
      return [readMessage(item, { dated }, today)];
    });
  }

  function buyerInNode(name, account) {
    const participants = /^users-([1-9]\d*)-([1-9]\d*)$/.exec(name ?? '')?.slice(1);
    return participants?.includes(account) ? participants.find(person => person !== account) ?? null : null;
  }

  async function olderMessages(node, cursor, account, buyer, today, request) {
    const url = new URL(historyPath, location.origin);
    url.searchParams.set('node', node);
    url.searchParams.set('last_message', String(cursor));
    const response = await request(url, {
      credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
    });
    if ([401, 403].includes(response.status)) throw new Error('session');
    if (!response.ok) throw new Error('dialog');
    const { chat } = await response.json();
    const other = buyerInNode(chat?.node?.name, account);
    if (!other || (buyer && other !== buyer) || (userId(node) && String(chat.node.id) !== node)
      || !Array.isArray(chat.messages)) throw new Error('dialog');
    const page = [];
    for (const item of chat.messages) {
      const id = messageId(item.id);
      if (!id || id >= cursor || typeof item.html !== 'string') continue;
      const doc = new DOMParser().parseFromString(item.html, 'text/html');
      page.push(readMessage(doc.querySelector('.chat-msg-item') ?? doc.body, { id, author: String(item.author), dated: null }, today));
    }
    page.sort((a, b) => a.id - b.id);
    return { page, buyer: other, empty: chat.messages.length === 0 };
  }

  function startOfOrder(entries, order) {
    const payment = entries.findIndex(entry => entry.payment && entry.refs.includes(order.id));
    if (payment >= 0) return payment + 1;
    if (!order.placed) return -1;
    const before = entries.findLastIndex(entry => entry.time && entry.time.end < order.placed.start);
    if (before < 0) return -1;
    const unclear = entries.slice(before + 1).some(entry => !entry.system && (entry.text || entry.attached)
      && (!entry.time || entry.time.start <= order.placed.end));
    return unclear ? -1 : before + 1;
  }

  function extractMessages(entries, start, order, buyer, buyerName, seller, sellerName) {
    const messages = [];
    let previousRole;
    let currentOrder = true;
    for (const entry of entries.slice(start)) {
      if (entry.system) {
        previousRole = null;
        if (entry.payment) currentOrder = entry.refs.includes(order.id);
        continue;
      }
      const name = entry.authorName.toLowerCase();
      let role = entry.role;
      if (!role && entry.author) role = entry.author === buyer ? 'buyer' : entry.author === seller ? 'seller' : null;
      if (!role && name) role = name === buyerName ? 'buyer' : name === sellerName ? 'seller' : null;
      if (!role && entry.author && buyer) role = 'other';
      if (!role && !entry.heading) role = previousRole;
      previousRole = role;
      if (!currentOrder && !entry.refs.includes(order.id)) continue;
      if ((!entry.text && !entry.attached) || role === 'other') continue;
      if (!role) throw new Error('dialog');
      if (!entry.text && role === 'seller') continue;

      const safeText = entry.text ? redact(entry.text) : '[attachment]';
      for (let offset = 0; offset < safeText.length; offset += maxMessageLength) {
        const part = safeText.slice(offset, offset + maxMessageLength).trim();
        if (part) messages.push({ role, text: part });
      }
    }
    if (!messages.some(message => message.role === 'buyer')) return [];
    if (messages.length > maxMessages) throw new Error('dialog');
    return messages;
  }

  async function conversation(order, request) {
    const account = accountId(document);
    if (!account) throw new Error('session');
    const doc = await fetchPage(request, new URL(order.path, location.origin), { account, path: p => orderPath.exec(p)?.[1].toUpperCase() === order.id });
    const list = doc.querySelector('#content .chat-message-list, .chat .chat-message-list');
    if (!list) throw new Error('dialog');
    const chat = list.closest('.chat, .chat-full');
    const header = chat?.querySelector('.chat-header .media-user-name, .chat-full-header .media-user-name');
    const buyerName = (order.buyerName || clean(header?.querySelector('a') ?? header)).toLowerCase();
    const sellerName = clean(doc.querySelector('.navbar .user-link-name')).toLowerCase();
    let buyer = order.buyer ?? userId(chat?.dataset.buyer) ?? profileId(header?.querySelector('a[href]'))
      ?? buyerInNode(chat?.dataset.name, account);
    const formNode = chat?.querySelector('input[name="node"]')?.value;
    const chatName = buyerInNode(chat?.dataset.name, account) ? chat.dataset.name
      : buyerInNode(formNode, account) ? formNode
        : buyer && buyer !== account ? 'users-' + [account, buyer].sort((a, b) => Number(a) - Number(b)).join('-') : null;
    const node = userId(chat?.dataset.id) ?? userId(chat?.dataset.node) ?? userId(formNode) ?? chatName;
    const today = todayInMoscow();
    let entries = pageMessages(list, today);
    let start = startOfOrder(entries, order);
    const firstId = entries.find(entry => entry.id)?.id;
    let cursor = firstId ?? Number.MAX_SAFE_INTEGER;

    for (let count = 0; start < 0 && node && cursor && count < maxHistoryPages; count++) {
      const result = await olderMessages(node, cursor, account, buyer, today, request);
      buyer = result.buyer;
      if (!result.page.length) {
        if (result.empty && !entries.length) return [];
        break;
      }
      entries = cursor === Number.MAX_SAFE_INTEGER ? result.page : [...result.page, ...entries];
      cursor = result.page[0].id;
      start = startOfOrder(entries, order);
    }
    if (start < 0) throw new Error('dialog');
    return extractMessages(entries, start, order, buyer, buyerName, account, sellerName);
  }

  globalThis.fpaTicketOrders = { accountId, createRequester, salesReader, conversation, maxLimit };
})();

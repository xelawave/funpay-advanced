(() => {
  'use strict';

  const translations = {
    ru: {
      reveal: 'Показать скрытые данные', error: 'Не удалось сохранить настройку. Попробуйте ещё раз.',
      people: 'Пользователи', conversation: 'Переписка и поддержка', commerce: 'Заказы и продажи',
      identities: 'Ники и имена', avatars: 'Аватары', profile: 'Данные профиля и активность',
      messages: 'Сообщения, превью и заметки', attachments: 'Вложения', support: 'Данные заявок в поддержке',
      orderIds: 'Номера и ссылки на заказы', lotDetails: 'Названия лотов и статусы заказов',
      dates: 'Даты и время', money: 'Цены, суммы и баланс', counts: 'Счётчики и статистика', deliveries: 'Выданные товары и коды',
      tabTitle: 'Приватный режим — FunPay'
    },
    en: {
      reveal: 'Reveal hidden details', error: 'Could not save the setting. Please try again.',
      people: 'Users', conversation: 'Conversations and support', commerce: 'Orders and sales',
      identities: 'Usernames and names', avatars: 'Avatars', profile: 'Profile details and activity',
      messages: 'Messages, previews and notes', attachments: 'Attachments', support: 'Support ticket details',
      orderIds: 'Order numbers and links', lotDetails: 'Offer titles and order statuses',
      dates: 'Dates and times', money: 'Prices, amounts and balance', counts: 'Counts and statistics', deliveries: 'Delivered goods and codes',
      tabTitle: 'Privacy mode — FunPay'
    },
    uk: {
      reveal: 'Показати приховані дані', error: 'Не вдалося зберегти налаштування. Спробуйте ще раз.',
      people: 'Користувачі', conversation: 'Листування й підтримка', commerce: 'Замовлення й продажі',
      identities: 'Ніки та імена', avatars: 'Аватари', profile: 'Дані профілю й активність',
      messages: 'Повідомлення, прев’ю та нотатки', attachments: 'Вкладення', support: 'Дані заявок у підтримці',
      orderIds: 'Номери й посилання на замовлення', lotDetails: 'Назви лотів і стани замовлень',
      dates: 'Дати й час', money: 'Ціни, суми й баланс', counts: 'Лічильники й статистика', deliveries: 'Видані товари й коди',
      tabTitle: 'Приватний режим — FunPay'
    }
  };

  const groups = {
    people: ['identities', 'avatars', 'profile'],
    conversation: ['messages', 'attachments', 'support'],
    commerce: ['orderIds', 'lotDetails', 'dates', 'money', 'counts', 'deliveries']
  };
  const categories = Object.values(groups).flat();
  const filterKey = category => 'fpaPrivacy-' + category;
  const keys = categories.map(filterKey);
  const root = document.documentElement;
  const masks = new Map();
  const options = {};
  const changes = new Set();
  const controlSelector = 'input, textarea, select';
  const mediaSelector = 'img, svg, video, canvas, iframe';
  const compactNumberSelector = '.badge, .label, .balance';
  const revealDuration = 8000;
  const revealAnimationDuration = 260;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const isActive = () => root.dataset.fpaPrivacy === 'on';
  const isCategoryEnabled = category => {
    const value = options[filterKey(category)];
    return value !== 'none' && value !== false;
  };
  const currentLabels = () => {
    const locale = root.lang.toLowerCase().split('-')[0];
    return Object.hasOwn(translations, locale) ? translations[locale] : translations.en;
  };

  const identityRules = '.user-link-name, .media-user-name, .chat-msg-author-link, .chat-msg-author-name, .contact-item-name, .contact-item-title, .contact-item-user, .tc-user:not(:has(.media-user-name)), .profile-header h1, .profile-header .username, .review-user, .chat-msg-author-color-buyer > a, .chat-msg-author-color-seller > a';
  const orderLinkRules = 'a:is([href*="/orders/"]):not(.tc-item, [href*="/orders/trade"], [href*="/orders/purchase"], :has(.tc-desc)):not(.navbar a)';
  const mainRules = [
    ['identities', identityRules + ', .orders-filter input[name="buyer"], .orders-filter input[name="seller"]'],
    ['identities', 'a[href*="/users/"]:not(.navbar [data-toggle], :has(.avatar, .avatar-photo, img, svg, .media-user-name, .user-link-name), .chat-msg-author-link)'],
    ['avatars', '.avatar-photo, .avatar:not(:has(.avatar-photo)), .user-link-photo, .contact-item-photo, .fpa-chat-avatar, .media-user .media-left img, .chat-header .media-left img, .chat-full-header .media-left img'],
    ['profile', '.media-user-info, .media-user-reviews, .user-link-desc, .user-online, .profile-header .param-item, .profile-header .text-muted, .chat-detail .param-item, .chat-detail .param-item-value, .chat-detail:not(:has(.param-item, .param-item-value)):not(.chat-detail:has(.chat-form, .chat-message-list))'],
    ['messages', '.chat-msg-text, .contact-item-message, .chat-msg-system .alert, .chat-msg-widget .alert, .chat-msg-body > .alert, .fpa-ticket-note, .chat-form textarea, .chat-form input.form-control, .chat-form [contenteditable="true"]'],
    ['attachments', '.chat-img, .chat-img-link, .chat a[download], .chat-full a[download], .chat-attachments, .chat-form-attachments, .chat-form input[type="file"]'],
    ['orderIds', orderLinkRules],
    ['orderIds', '.order-id, .order-number, .tc-order, .orders-filter input[name*="order"], .orders-filter input[name="id"]'],
    ['lotDetails', '.order-desc, .tc-desc-text, .tc-item .tc-desc:not(:has(.order-desc, .tc-desc-text)), .fpa-ticket-order-title, .order-description, .offer-description, .form-offer-editor :is(input, textarea)[name^="fields"]'],
    ['lotDetails', '.tc-status, .order-status, .order-detail .label'],
    ['dates', '.tc-date-time, .chat-msg-date, .contact-item-time, .chat-message-list-date .inside, .chat-header time, .chat-full-header time, .order-date, .order-time, .profile-header time'],
    ['money', '.tc-price, .tc-finance :is(.tc-amount, .tc-balance, .tc-sum), .order-price, .payment-amount, .account-balance, .user-balance, .navbar a:is([href*="/finance"], [href*="/account/balance"]) :is(.badge, .label, .balance), .form-offer-editor input[name="price"], .fpa-lot-price-trigger, .fpa-lot-inline-editor input'],
    ['counts', '.navbar a:is([href*="/orders/"], [href$="/orders"], [href*="/chat"]) :is(.badge, .label), .fpa-sales-primary dd, .fpa-sales-details dd, .fpa-sales-note, [data-ticket-progress]'],
    ['deliveries', '.order-secrets-box, .order-delivery, .order-content, .paid-goods']
  ];

  const orderRules = [
    ['orderIds', '#content h1'],
    ['lotDetails', '#content .param-item > :is(div, p, dd):last-child']
  ];
  const profileRules = [
    ['identities', '#content h1, #content .username'],
    ['profile', '#content .param-item, #content .review-text, #content .profile-description, #content input:is([type="email"], [type="tel"], [name="username"], [name="login"], [name="email"])']
  ];
  const supportRules = [
    ['identities', '[name="ticket[fields][1]"], .ticket-author, .comment-author'],
    ['orderIds', '[name="ticket[fields][2]"], a[href*="funpay.com/orders/"]'],
    ['attachments', '.ticket-attachments, .note-editable img, a[download], input[type="file"]'],
    ['dates', '.ticket-date, .ticket-comment time, .ticket-message time'],
    ['support', 'main h1, .ticket-title, .ticket-subject, .ticket-description, .ticket-message-text, .ticket-comment-text, .ticket-comment .comment-text, .note-editable, [role="textbox"][contenteditable="true"], textarea[name*="comment"], input[name*="subject"], .fpa-support-draft textarea']
  ];
  const explicitCategories = ['identities', 'orderIds', 'money', 'dates', 'counts', 'lotDetails'];

  let loaded = false;
  let settings;
  let observed = false;
  let sourceTitle;
  let maskedTitle;

  function pagePath() {
    return location.pathname.replace(/^\/[a-z]{2}(?=\/|$)/i, '');
  }

  function rulesForPage() {
    if (location.hostname === 'support.funpay.com') return [...mainRules, ...supportRules];
    const path = pagePath();
    if (/^\/orders\/[a-z0-9]{8}\/?$/i.test(path) && !/^\/orders\/purchase\/?$/i.test(path)) return [...mainRules, ...orderRules];
    if (/^\/(?:users|account)(?:\/|$)/i.test(path)) return [...mainRules, ...profileRules];
    return mainRules;
  }

  function valueOf(node) {
    if (node.matches('input, textarea, select')) return node.value;
    return node.textContent.trim();
  }

  function setAttribute(node, name, value) {
    if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }

  function firstTextRect(node) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      const start = text.data.search(/\S/);
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(text, start);
      range.setEnd(text, start + 1);
      const bounds = range.getBoundingClientRect();
      if (bounds.width && bounds.height) return bounds;
    }
    return null;
  }

  function fitMask(node, record) {
    if (!record.fitText) return;
    const bounds = node.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const style = getComputedStyle(node);
    const fontSize = parseFloat(style.fontSize);
    const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.25;
    const textBounds = firstTextRect(node);
    const x = textBounds ? Math.max(0, textBounds.left - bounds.left - parseFloat(style.borderLeftWidth)) : parseFloat(style.paddingLeft);
    const y = textBounds ? Math.max(0, textBounds.top - bounds.top - parseFloat(style.borderTopWidth) - (lineHeight - textBounds.height) / 2) : parseFloat(style.paddingTop);
    node.style.setProperty('--fpa-mask-offset-x', `${x}px`);
    node.style.setProperty('--fpa-mask-offset-y', `${y}px`);
    record.offsetX = x;
    record.offsetY = y;
    record.fitted = true;
  }

  function conceal(node, record) {
    const labels = currentLabels();
    const title = node.getAttribute('title');
    if (title !== null) {
      record.title = title;
      node.removeAttribute('title');
    }
    const label = node.getAttribute('aria-label');
    if (label !== record.maskLabel) record.label = label;
    record.maskLabel = labels.reveal;
    setAttribute(node, 'aria-label', record.maskLabel);
    if (node.tabIndex < 0) setAttribute(node, 'tabindex', '0');
    setAttribute(node, 'data-fpa-mask', 'blur');
  }

  function restoreAttribute(node, name, value) {
    if (value === null) node.removeAttribute(name);
    else setAttribute(node, name, value);
  }

  function uncover(node, record) {
    node.removeAttribute('data-fpa-mask');
    if (node.getAttribute('aria-label') === record.maskLabel) restoreAttribute(node, 'aria-label', record.label);
    if (record.title !== null && !node.hasAttribute('title')) setAttribute(node, 'title', record.title);
    if (node.getAttribute('tabindex') === '0') restoreAttribute(node, 'tabindex', record.tabIndex);
    record.maskLabel = null;
  }

  function clearMask(node, record) {
    clearTimeout(record.timer);
    clearRevealAnimation(node, record);
    uncover(node, record);
    node.removeAttribute('data-fpa-mask-position');
    node.removeAttribute('data-fpa-mask-media');
    node.style.removeProperty('--fpa-mask-offset-x');
    node.style.removeProperty('--fpa-mask-offset-y');
    masks.delete(node);
  }

  function clearRevealAnimation(node, record) {
    if (!record.transition) return;
    clearTimeout(record.transition);
    record.transition = undefined;
    node.removeAttribute('data-fpa-mask-revealing');
    node.style.removeProperty('--fpa-reveal-x');
    node.style.removeProperty('--fpa-reveal-y');
    node.style.removeProperty('--fpa-reveal-end');
  }

  function rehide() {
    for (const [node, record] of masks) {
      if (!record.timer) continue;
      clearTimeout(record.timer);
      record.timer = undefined;
      clearRevealAnimation(node, record);
      conceal(node, record);
    }
  }

  function reveal(node, record, event) {
    uncover(node, record);
    if (!reducedMotion.matches) {
      const bounds = node.getBoundingClientRect();
      const pointer = event.type === 'click' && event.detail > 0;
      const x = pointer ? Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)) : bounds.width / 2;
      const y = pointer ? Math.max(0, Math.min(bounds.height, event.clientY - bounds.top)) : bounds.height / 2;
      node.style.setProperty('--fpa-reveal-x', `${Math.max(0, x - (record.offsetX ?? 0))}px`);
      node.style.setProperty('--fpa-reveal-y', `${Math.max(0, y - (record.offsetY ?? 0))}px`);
      node.style.setProperty('--fpa-reveal-end', `${Math.hypot(bounds.width, bounds.height) + 14}px`);
      node.setAttribute('data-fpa-mask-revealing', record.control || record.media ? 'surface' : 'layer');
      record.transition = setTimeout(() => clearRevealAnimation(node, record), revealAnimationDuration);
    }
    record.timer = setTimeout(() => {
      record.timer = undefined;
      clearRevealAnimation(node, record);
      if (node.isConnected && isActive()) conceal(node, record);
    }, revealDuration);
  }

  function addCandidates(candidates, category, selector) {
    if (!isCategoryEnabled(category)) return;
    for (const node of document.querySelectorAll(selector)) {
      if (!candidates.has(node)) candidates.set(node, category);
    }
  }

  function scan(refit = false) {
    const candidates = new Map();
    for (const [category, selector] of rulesForPage()) addCandidates(candidates, category, selector);
    for (const category of explicitCategories) {
      addCandidates(candidates, category, '[data-fpa-private="' + category + '"]');
    }
    for (const [node, category] of candidates) {
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (candidates.get(ancestor) !== category) continue;
        candidates.delete(node);
        break;
      }
    }
    for (const [node, record] of masks) {
      if (!candidates.has(node)) clearMask(node, record);
    }
    for (const [node, category] of candidates) {
      const value = valueOf(node);
      const control = node.matches(controlSelector);
      const media = node.matches(mediaSelector);
      if (!value && !media && !['avatars', 'attachments'].includes(category)) {
        const previous = masks.get(node);
        if (previous) clearMask(node, previous);
        continue;
      }
      let record = masks.get(node);
      const unchanged = record?.value === value && record?.category === category;
      if (unchanged && record.timer) continue;
      if (record && !unchanged) {
        clearMask(node, record);
        record = undefined;
      }
      if (!record) {
        const compact = (category === 'money' || category === 'counts') && node.matches(compactNumberSelector);
        const fitText = !control && !media && category !== 'avatars' && !compact;
        record = {
          category, value, control, media, fitText, title: null,
          tabIndex: node.getAttribute('tabindex'), label: node.getAttribute('aria-label'), maskLabel: null
        };
        masks.set(node, record);
        if (!control && !media && getComputedStyle(node).position === 'static') node.setAttribute('data-fpa-mask-position', '');
        if (media || category === 'avatars' || category === 'attachments') node.setAttribute('data-fpa-mask-media', '');
      }
      if (refit || !record.fitted) fitMask(node, record);
      conceal(node, record);
    }
  }

  function syncTitle() {
    const pending = !root.hasAttribute('data-fpa-privacy') || (isActive() && !loaded);
    const hideTitle = pending || (isActive() && ['identities', 'orderIds', 'support'].some(isCategoryEnabled));
    if (hideTitle) {
      const title = currentLabels().tabTitle;
      if (!document.head?.querySelector('title') || document.title === title) return;
      if (document.title !== maskedTitle) sourceTitle = document.title;
      maskedTitle = title;
      document.title = title;
    } else if (maskedTitle !== undefined) {
      if (document.title === maskedTitle && sourceTitle !== undefined) document.title = sourceTitle;
      sourceTitle = maskedTitle = undefined;
    }
  }

  const titleObserver = new MutationObserver(syncTitle);
  const pageObserver = new MutationObserver(records => {
    if (!isActive()) return;
    const changed = records.some(({ type, target, attributeName }) => {
      if (type !== 'attributes' || !target.hasAttribute('data-fpa-mask')) return true;
      if (attributeName === 'aria-label') return target.getAttribute('aria-label') !== masks.get(target)?.maskLabel;
      if (attributeName === 'title') return target.hasAttribute('title');
      return true;
    });
    if (changed) scan();
  });

  function sync() {
    syncTitle();
    if (!isActive()) {
      pageObserver.disconnect();
      observed = false;
      for (const [node, record] of masks) clearMask(node, record);
      root.removeAttribute('data-fpa-mask-ready');
      return;
    }
    if (!loaded || !document.body) return;
    scan(true);
    root.setAttribute('data-fpa-mask-ready', '');
    if (!observed) {
      pageObserver.observe(document.body, {
        childList: true, subtree: true, characterData: true, attributes: true,
        attributeFilter: ['class', 'href', 'title', 'aria-label', 'value', 'hidden', 'data-fpa-private']
      });
      observed = true;
    }
  }

  function renderSettings() {
    if (!settings) return;
    for (const input of settings) {
      input.checked = isCategoryEnabled(input.name);
      input.disabled = !loaded;
    }
  }

  function mountSettings(panel) {
    const labels = currentLabels();
    const row = category => `
      <label class="fpa-card-item fpa-settings-row fpa-switch-row fpa-setting-toggle" data-privacy-filter="${category}">
        <span class="fpa-setting-title">${labels[category]}</span>
        <input class="fpa-switch" type="checkbox" role="switch" name="${category}">
      </label>`;
    const group = name => `
      <section aria-labelledby="fpa-privacy-${name}">
        <h3 class="fpa-settings-group-title" id="fpa-privacy-${name}">${labels[name]}</h3>
        <div class="fpa-settings-card">${groups[name].map(row).join('')}</div>
      </section>`;
    panel.innerHTML = `
      <div class="fpa-settings-cards fpa-settings-cards--split">
        <div class="fpa-settings-cards">${group('people')}${group('conversation')}</div>
        ${group('commerce')}
      </div>
      <p class="fpa-error" role="alert"></p>`;
    settings = [...panel.querySelectorAll('input.fpa-switch')];
    const error = panel.querySelector(':scope > [role="alert"]');
    panel.addEventListener('change', async event => {
      const { name, checked } = event.target;
      if (!categories.includes(name)) return;
      if (!event.isTrusted) return renderSettings();
      error.textContent = '';
      try {
        await chrome.storage.local.set({ [filterKey(name)]: checked ? 'blur' : 'none' });
      } catch {
        error.textContent = labels.error;
      } finally {
        renderSettings();
      }
    });
    renderSettings();
  }

  function maskedTarget(event) {
    return isActive() && event.target instanceof Element ? event.target.closest('[data-fpa-mask]') : null;
  }

  function protect(event) {
    const target = maskedTarget(event);
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const record = masks.get(target);
    if (event.isTrusted && record && ['click', 'keydown'].includes(event.type)) reveal(target, record, event);
  }

  window.addEventListener('click', protect, true);
  window.addEventListener('auxclick', protect, true);
  window.addEventListener('contextmenu', protect, true);
  window.addEventListener('dragstart', protect, true);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') rehide();
    else if (event.key === 'Enter' || event.key === ' ') protect(event);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rehide();
  });
  document.addEventListener('input', () => {
    if (isActive()) scan();
  }, true);

  function observeTitle() {
    if (document.head) titleObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    syncTitle();
  }
  new MutationObserver(observeTitle).observe(root, { childList: true });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-fpa-privacy', 'data-fpa-theme', 'lang'] });
  window.addEventListener('resize', () => {
    if (isActive() && loaded) scan(true);
  });
  observeTitle();
  window.navigation?.addEventListener('currententrychange', sync);
  document.addEventListener('DOMContentLoaded', sync, { once: true });

  chrome.storage.onChanged.addListener((diff, area) => {
    if (area !== 'local') return;
    let updated = false;
    for (const key of keys) {
      if (!Object.hasOwn(diff, key)) continue;
      changes.add(key);
      options[key] = diff[key].newValue;
      updated = true;
    }
    if (!updated) return;
    sync();
    renderSettings();
  });

  chrome.storage.local.get(keys).then(saved => {
    for (const key of keys) if (!changes.has(key)) options[key] = saved[key];
  }).catch(() => {}).finally(() => {
    loaded = true;
    sync();
    renderSettings();
  });

  globalThis.fpaPrivacy = { mountSettings };
})();

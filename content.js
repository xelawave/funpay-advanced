(() => {
  'use strict';

  const preferences = {
    theme: { choices: Object.keys(globalThis.fpaThemeSchemes), saved: 'light', attribute: 'data-fpa-theme' },
    chatLayout: { choices: ['classic', 'bubbles', 'bubbles-no-avatars'], saved: 'classic', attribute: 'data-fpa-chat-layout' },
    privacyMode: { choices: [false, true], attribute: 'data-fpa-privacy' },
    privacyShortcut: { choices: [true, false], saved: true, attribute: 'data-fpa-privacy-shortcut' },
    salesStats: { choices: [true, false], saved: true, attribute: 'data-fpa-sales-stats' },
    lotCommission: { choices: [false, true], saved: false, attribute: 'data-fpa-lot-commission' },
    lotBuyerPrice: { choices: [false, true], saved: false, attribute: 'data-fpa-lot-buyer-price' }
  };
  const advancedHash = '#funpay-advanced';
  const improvementsHash = '#funpay-advanced-improvements';
  const aiHash = '#funpay-advanced-ai';
  const updatesHash = '#funpay-advanced-updates';
  const ticketsHash = '#funpay-advanced-tickets';
  const privacyHash = '#funpay-advanced-privacy';
  const lotVisibilityHash = '#funpay-advanced-lot-visibility';
  const privacyIcon = `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z"/><path class="fpa-privacy-check" d="m9 12 2 2 4-4"/>
  </svg>`;
  const sections = new Map([
    [advancedHash, 'appearance'], [improvementsHash, 'improvements'],
    ['#funpay-advanced-statistics', 'improvements'], ['#funpay-advanced-lots', 'improvements'],
    [aiHash, 'ai'], [updatesHash, 'updates'], [ticketsHash, 'tickets'], [privacyHash, 'privacy'], [lotVisibilityHash, 'lotVisibility']
  ]);
  const settingsPath = /^\/(?:[a-z]{2}\/)?account\/settings\/?$/;
  const autoRaiseSetting = 'fpaAutoRaise';
  const autoRaiseSchedule = 'fpaAutoRaiseSchedule';
  const autoRaiseStates = {
    checking: 'running', raised: 'running', waiting: 'waiting', empty: 'waiting',
    tab: 'waiting', session: 'waiting', limited: 'waiting', unavailable: 'waiting', stopped: 'waiting',
    error: 'error'
  };
  const translations = {
    ru: {
      tools: 'Инструменты', settings: 'Настройки', section: 'Раздел Advanced', nativeSettings: 'Настройки FunPay',
      tickets: 'Тикеты', lotVisibility: 'Скрытие лотов',
      appearance: 'Оформление', theme: 'Тема сайта', updates: 'Обновления',
      light: 'Светлая', warm: 'Тёплая светлая', dark: 'Тёмная', navy: 'Тёмно-синяя', oled: 'OLED', contrast: 'Контрастная',
      chatLayout: 'Оформление чата', classic: 'Стандартный', bubbles: 'Мессенджер',
      'bubbles-no-avatars': 'Мессенджер без аватаров',
      privacy: 'Приватность', privacyTitle: 'Приватный режим', privacyMode: 'Включить приватный режим', privacyActivation: 'Активация',
      privacyHelp: 'Нажатие раскрывает скрытый фрагмент на 8 секунд. Esc снова скрывает данные.',
      privacyShortcut: 'Иконка быстрого переключения', privacyShortcutHelp: 'Показывает кнопку приватного режима перед «Покупками» в шапке FunPay.',
      improvements: 'Улучшения', sales: 'Продажи', showSalesStats: 'Показывать статистику на странице «Продажи»',
      lotEditor: 'Редактор лота', automation: 'Автоматизация',
      lotCommission: 'Показывать комиссию при продаже',
      lotCommissionHelp: 'Процент от цены покупателя. Может включать комиссию способа оплаты.',
      lotBuyerPrice: 'Редактировать цену для покупателя',
      lotBuyerPriceHelp: 'При вводе суммы пересчитывается «Цена за 1 шт.». Способ оплаты указан под полем.',
      autoRaise: 'Автоподнятие лотов',
      ai: 'Подключение ИИ', aiBadge: 'ИИ', connectAi: 'Подключить ИИ',
      translator: 'Перевод названия и описания',
      translatorHelp: 'Заполняет английские поля лота. При переводе русский текст отправляется выбранному ИИ-провайдеру.',
      aiUnavailable: 'Не удалось проверить настройки подключения ИИ.',
      raiseHelp: 'Поднимает активные лоты, когда это разрешает FunPay. Работает, пока открыта вкладка FunPay с этим аккаунтом.',
      raiseStatus: {
        checking: 'Проверяем предложения…', tab: 'Откройте вкладку FunPay и войдите в аккаунт.',
        session: 'Войдите в аккаунт FunPay, для которого включено автоподнятие.', empty: 'Нет активных предложений для поднятия.',
        limited: 'FunPay временно ограничил запросы.', error: 'Связаться с FunPay не удалось. Повторим автоматически.',
        unavailable: 'В категории сейчас недоступно поднятие.'
      },
      raiseStates: { loading: 'Загрузка…', off: 'Выключено', running: 'Работает', waiting: 'Ожидание', error: 'Ошибка' },
      raiseState: 'Состояние автоподнятия', lastRaise: 'Последнее поднятие', nextRaiseCheck: 'Следующая проверка',
      raiseLoadError: 'Не удалось загрузить настройки автоподнятия.',
      todayAt: time => `сегодня в ${time}`,
      resetCache: 'Очистить локальную историю продаж',
      resetCacheHelp: 'История хранится в этом браузере. После очистки её потребуется загрузить заново для периода «Всё время».',
      cacheCleared: 'Локальная история очищена.',
      cacheError: 'Не удалось очистить локальную историю. Попробуйте ещё раз.',
      saveError: 'Не удалось сохранить настройку. Попробуйте ещё раз.'
    },
    en: {
      tools: 'Tools', settings: 'Settings', section: 'Advanced section', nativeSettings: 'FunPay settings',
      tickets: 'Tickets', lotVisibility: 'Offer visibility',
      appearance: 'Appearance', theme: 'Site theme', updates: 'Updates',
      light: 'Light', warm: 'Warm light', dark: 'Dark', navy: 'Navy', oled: 'OLED', contrast: 'High contrast',
      chatLayout: 'Chat appearance', classic: 'Standard', bubbles: 'Messenger style',
      'bubbles-no-avatars': 'Messenger without avatars',
      privacy: 'Privacy', privacyTitle: 'Privacy mode', privacyMode: 'Enable privacy mode', privacyActivation: 'Activation',
      privacyHelp: 'Click a blurred item to reveal it for 8 seconds. Press Esc to hide revealed items.',
      privacyShortcut: 'Quick toggle icon', privacyShortcutHelp: 'Shows the privacy mode button before Purchases in the FunPay header.',
      improvements: 'Improvements', sales: 'Sales', showSalesStats: 'Show statistics on the sales page',
      lotEditor: 'Offer editor', automation: 'Automation',
      lotCommission: 'Show the sales commission',
      lotCommissionHelp: 'Percentage of the buyer price. It may include a payment method fee.',
      lotBuyerPrice: 'Edit the buyer price',
      lotBuyerPriceHelp: 'Entering an amount recalculates the price per unit. The payment method is shown below the field.',
      autoRaise: 'Automatically raise offers',
      ai: 'AI connection', aiBadge: 'AI', connectAi: 'Connect AI',
      translator: 'Translate title and description',
      translatorHelp: 'Fills in the English fields. Translation sends the Russian text to the selected AI provider.',
      aiUnavailable: 'Could not check the AI connection settings.',
      raiseHelp: 'Raises active offers when FunPay allows it. Keep a FunPay tab open with this account signed in.',
      raiseStatus: {
        checking: 'Checking offers…', tab: 'Open a FunPay tab and sign in.',
        session: 'Sign in to the FunPay account where you enabled auto-raise.', empty: 'No active offers to raise.',
        limited: 'FunPay has temporarily limited requests.', error: 'Could not reach FunPay. Retrying automatically.',
        unavailable: 'Raising offers is currently unavailable in this category.'
      },
      raiseStates: { loading: 'Loading…', off: 'Off', running: 'Running', waiting: 'Waiting', error: 'Error' },
      raiseState: 'Auto-raise status', lastRaise: 'Last successful raise', nextRaiseCheck: 'Next check',
      raiseLoadError: 'Could not load auto-raise settings.',
      todayAt: time => `today at ${time}`,
      resetCache: 'Clear local sales history',
      resetCacheHelp: 'History is stored in this browser. After clearing it, choose All time to download it again.',
      cacheCleared: 'Local sales history cleared.',
      cacheError: 'Could not clear local sales history. Please try again.',
      saveError: 'Could not save the setting. Please try again.'
    },
    uk: {
      tools: 'Інструменти', settings: 'Налаштування', section: 'Розділ Advanced', nativeSettings: 'Налаштування FunPay',
      tickets: 'Тікети', lotVisibility: 'Приховування лотів',
      appearance: 'Оформлення', theme: 'Тема сайту', updates: 'Оновлення',
      light: 'Світла', warm: 'Тепла світла', dark: 'Темна', navy: 'Темно-синя', oled: 'OLED', contrast: 'Контрастна',
      chatLayout: 'Оформлення чату', classic: 'Стандартний', bubbles: 'Месенджер',
      'bubbles-no-avatars': 'Месенджер без аватарів',
      privacy: 'Приватність', privacyTitle: 'Приватний режим', privacyMode: 'Увімкнути приватний режим', privacyActivation: 'Активація',
      privacyHelp: 'Натискання відкриває прихований фрагмент на 8 секунд. Esc знову приховує дані.',
      privacyShortcut: 'Іконка швидкого перемикання', privacyShortcutHelp: 'Показує кнопку приватного режиму перед «Покупками» в шапці FunPay.',
      improvements: 'Покращення', sales: 'Продажі', showSalesStats: 'Показувати статистику в продажах',
      lotEditor: 'Редактор лота', automation: 'Автоматизація',
      lotCommission: 'Показувати комісію під час продажу',
      lotCommissionHelp: 'Відсоток від ціни для покупця. Може включати комісію способу оплати.',
      lotBuyerPrice: 'Редагувати ціну для покупця',
      lotBuyerPriceHelp: 'Після введення суми ціна за одиницю перераховується. Спосіб оплати вказано під полем.',
      autoRaise: 'Автопідняття пропозицій',
      ai: 'Підключення ШІ', aiBadge: 'ШІ', connectAi: 'Підключити ШІ',
      translator: 'Переклад назви й опису',
      translatorHelp: 'Заповнює англійські поля лота. Під час перекладу російський текст надсилається вибраному ШІ-провайдеру.',
      aiUnavailable: 'Не вдалося перевірити налаштування підключення ШІ.',
      raiseHelp: 'Піднімає активні лоти, коли це дозволяє FunPay. Працює, доки відкрита вкладка FunPay із цим обліковим записом.',
      raiseStatus: {
        checking: 'Перевіряємо пропозиції…', tab: 'Відкрийте вкладку FunPay та увійдіть в обліковий запис.',
        session: 'Увійдіть в обліковий запис FunPay, для якого ввімкнено автопідняття.', empty: 'Немає активних пропозицій для підняття.',
        limited: 'FunPay тимчасово обмежив запити.', error: 'Не вдалося зв’язатися з FunPay. Повторимо автоматично.',
        unavailable: 'Підняття в цій категорії зараз недоступне.'
      },
      raiseStates: { loading: 'Завантаження…', off: 'Вимкнено', running: 'Працює', waiting: 'Очікування', error: 'Помилка' },
      raiseState: 'Стан автопідняття', lastRaise: 'Останнє підняття', nextRaiseCheck: 'Наступна перевірка',
      raiseLoadError: 'Не вдалося завантажити налаштування автопідняття.',
      todayAt: time => `сьогодні о ${time}`,
      resetCache: 'Очистити локальну історію продажів',
      resetCacheHelp: 'Історія зберігається в цьому браузері. Після очищення її потрібно завантажити знову для періоду «Весь час».',
      cacheCleared: 'Локальну історію очищено.',
      cacheError: 'Не вдалося очистити локальну історію. Спробуйте ще раз.',
      saveError: 'Не вдалося зберегти налаштування. Спробуйте ще раз.'
    }
  };

  const preferenceKeys = Object.keys(preferences);
  let settings;
  let privacyButton;

  function renderPreference(key) {
    const { pending, saved, choices, attribute } = preferences[key];
    const value = pending ?? saved;
    if (value === undefined) return;
    if (key === 'salesStats') document.documentElement.setAttribute(attribute, value ? 'enabled' : 'disabled');
    else if (key === 'privacyMode') {
      document.documentElement.setAttribute(attribute, value ? 'on' : 'off');
      updatePrivacyButton(value);
    }
    else if (value === choices[0]) document.documentElement.removeAttribute(attribute);
    else document.documentElement.setAttribute(attribute, value);

    settings?.groups[key].render(value);
  }

  function receivePreference(key, value) {
    const preference = preferences[key];
    preference.saved = preference.choices.includes(value) ? value : preference.choices[0];
    if (preference.pending === undefined) renderPreference(key);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of preferenceKeys) {
      if (!Object.hasOwn(changes, key)) continue;
      preferences[key].changes = (preferences[key].changes ?? 0) + 1;
      receivePreference(key, changes[key].newValue);
    }
  });

  chrome.storage.local.get(preferenceKeys).then((result) => {
    for (const key of preferenceKeys) {
      if (!preferences[key].changes) receivePreference(key, result[key]);
    }
  }).catch((error) => {
    renderPreference('salesStats');
    if (!preferences.privacyMode.changes) receivePreference('privacyMode', true);
    console.warn('FunPay Advanced:', error);
  });

  window.addEventListener('pagehide', event => {
    if (event.persisted) document.documentElement.removeAttribute(preferences.privacyMode.attribute);
  });

  window.addEventListener('pageshow', async event => {
    if (!event.persisted) return;
    const changes = preferences.privacyMode.changes;
    const result = await chrome.storage.local.get('privacyMode').catch(() => ({ privacyMode: true }));
    if (changes === preferences.privacyMode.changes) receivePreference('privacyMode', result.privacyMode);
    if (!document.documentElement.hasAttribute(preferences.privacyMode.attribute)) renderPreference('privacyMode');
  });

  async function selectPreference(key, value) {
    const preference = preferences[key];
    const feedback = settings?.groups[key].error;
    const saveInProgress = preference.pending !== undefined;
    preference.pending = value;
    if (feedback) feedback.textContent = '';
    renderPreference(key);
    if (saveInProgress) return;

    while (preference.pending !== undefined) {
      const next = preference.pending;
      try {
        await chrome.storage.local.set({ [key]: next });
        const current = await chrome.storage.local.get(key);
        receivePreference(key, current[key]);
      } catch (error) {
        if (feedback && preference.pending === next) feedback.textContent = settings.labels.saveError;
        console.warn('FunPay Advanced:', error);
      }

      if (preference.pending === next) preference.pending = undefined;
    }

    renderPreference(key);
  }

  function createAppearanceOptions(fieldset, key, labels) {
    const list = fieldset.querySelector('.fpa-settings-card');
    const radios = new Map();
    for (const value of preferences[key].choices) {
      const option = document.createElement('label');
      option.className = 'fpa-card-item fpa-settings-row fpa-appearance-option';
      const title = document.createElement('span');
      title.className = 'fpa-setting-title';
      title.textContent = labels[value];

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = `fpa-${key}`;
      radio.value = value;
      radio.addEventListener('change', () => selectPreference(key, value));
      radios.set(value, radio);
      option.append(title, radio);
      list.append(option);
    }

    return {
      render(value) { radios.get(value).checked = true; },
      error: fieldset.querySelector('.fpa-error')
    };
  }

  function switchLabels(group, caption, help) {
    group.querySelector('.fpa-switch-caption').textContent = caption;
    if (help) group.querySelector('.fpa-setting-help').textContent = help;
  }

  function createSwitch(group, key, caption, help) {
    switchLabels(group, caption, help);
    const input = group.querySelector('input');
    input.addEventListener('change', event => {
      if ((key === 'privacyMode' || key === 'privacyShortcut') && !event.isTrusted) {
        renderPreference(key);
        return;
      }
      selectPreference(key, input.checked);
    });
    return {
      render(value) { input.checked = value; },
      error: group.querySelector('.fpa-error')
    };
  }

  function createStatisticsToggle(group, labels) {
    group.querySelector('#fpa-cache-help').textContent = labels.resetCacheHelp;
    const toggle = createSwitch(group, 'salesStats', labels.showSalesStats);
    const reset = group.querySelector('button');
    const cacheStatus = group.querySelector('.fpa-cache-status');
    reset.textContent = labels.resetCache;
    reset.addEventListener('click', async () => {
      reset.disabled = true;
      cacheStatus.textContent = '';
      cacheStatus.classList.remove('fpa-cache-failed');
      try {
        const result = await chrome.runtime.sendMessage({ type: 'fpa-sales-archive', action: 'reset' });
        if (!result?.ok) throw new Error('Sales cache reset failed');
        cacheStatus.textContent = labels.cacheCleared;
      } catch {
        cacheStatus.classList.add('fpa-cache-failed');
        cacheStatus.textContent = labels.cacheError;
      } finally {
        reset.disabled = false;
      }
    });
    return toggle;
  }

  function mountAiTranslator(group, labels, refreshConnection) {
    const input = group.querySelector('input');
    const connect = group.querySelector('a');
    const error = group.querySelector('.fpa-error');
    switchLabels(group, labels.translator, labels.translatorHelp);
    const badge = document.createElement('span');
    badge.className = 'fpa-setting-badge';
    badge.textContent = labels.aiBadge;
    group.querySelector('.fpa-switch-caption').append(' ', badge);

    let saving = false;
    function render(result) {
      const configured = result?.ok && result.configured;
      if (!saving) input.checked = Boolean(configured && result.enabled);
      input.disabled = saving || !configured;
      connect.hidden = Boolean(configured);
      if (!result?.ok) error.textContent = labels.aiUnavailable;
      else if (error.textContent === labels.aiUnavailable) error.textContent = '';
    }

    input.addEventListener('change', async event => {
      if (!event.isTrusted || saving) return;
      saving = true;
      input.disabled = true;
      error.textContent = '';
      const result = await chrome.runtime.sendMessage({ type: 'fpa-ai', action: 'set-translator', enabled: input.checked }).catch(() => null);
      saving = false;
      if (result?.ok) render(result);
      else {
        input.checked = !input.checked;
        if (result?.code !== 'model') error.textContent = labels.saveError;
        await refreshConnection();
      }
    });
    return render;
  }

  function mountAutoRaise(group, labels, language) {
    const input = group.querySelector('input');
    const status = group.querySelector('[data-raise-status]');
    const statusDetail = group.querySelector('[data-raise-detail]');
    const lastRaise = group.querySelector('[data-last-raise]');
    const nextCheck = group.querySelector('[data-next-check]');
    const error = group.querySelector('[role="alert"]');
    const timeZone = 'Europe/Moscow';
    const date = new Intl.DateTimeFormat(language || 'en', { dateStyle: 'short', timeZone });
    const time = new Intl.DateTimeFormat(language || 'en', { timeStyle: 'short', timeZone });
    const keys = [autoRaiseSetting, autoRaiseSchedule];
    let account;
    try {
      const data = JSON.parse(document.body.dataset.appData ?? '{}');
      account = String((Array.isArray(data) ? data[0] : data)?.userId);
    } catch {
      // The page is not authenticated.
    }
    switchLabels(group, labels.autoRaise, labels.raiseHelp);
    const validAccount = /^[1-9]\d*$/.test(account ?? '');
    let current = {};
    let loadState = 'loading';
    let nextCheckTimeout;

    function formatTimestamp(timestamp, reference) {
      const clock = time.format(timestamp);
      const day = date.format(timestamp);
      return reference !== undefined && day === date.format(reference) ? labels.todayAt(clock) : `${day}, ${clock}`;
    }

    function render() {
      clearTimeout(nextCheckTimeout);
      const config = current[autoRaiseSetting];
      const enabled = validAccount && config?.account === account && config.enabled;
      const schedule = current[autoRaiseSchedule];
      const state = validAccount && schedule?.account === account ? schedule : null;
      const now = Date.now();
      const stateKey = loadState ?? (enabled ? (autoRaiseStates[state?.status] ?? 'waiting') : 'off');
      const statusText = labels.raiseStates[stateKey];
      const detailText = enabled ? (labels.raiseStatus[state?.status] ?? '') : (validAccount ? '' : labels.raiseStatus.session);
      const lastText = Number.isFinite(state?.lastRaise) && state.lastRaise > 0
        ? formatTimestamp(state.lastRaise) : '—';
      input.checked = Boolean(enabled);
      let nextText = '—';
      if (enabled && state?.status !== 'checking' && Number.isFinite(state?.next) && state.next > now) {
        nextText = formatTimestamp(state.next, now);
        nextCheckTimeout = setTimeout(render, Math.min(state.next - now, 2_147_483_647));
      }
      if (status.dataset.state !== stateKey) status.dataset.state = stateKey;
      if (status.textContent !== statusText) status.textContent = statusText;
      if (statusDetail.textContent !== detailText) statusDetail.textContent = detailText;
      if (lastRaise.textContent !== lastText) lastRaise.textContent = lastText;
      if (nextCheck.textContent !== nextText) nextCheck.textContent = nextText;
    }

    render();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      for (const key of keys) if (changes[key]) current[key] = changes[key].newValue;
      render();
    });
    chrome.storage.local.get(keys).then(result => {
      current = { ...result, ...current };
      loadState = null;
      input.disabled = !validAccount;
      render();
    }).catch(() => {
      loadState = 'error';
      error.textContent = labels.raiseLoadError;
      render();
    });

    input.addEventListener('click', event => {
      if (!event.isTrusted) event.preventDefault();
    });
    input.addEventListener('change', async event => {
      if (!event.isTrusted || !validAccount) return;
      input.disabled = true;
      error.textContent = '';
      const config = { account, enabled: input.checked, revision: crypto.randomUUID() };
      try {
        await chrome.storage.local.set({ [autoRaiseSetting]: config });
        const snapshot = await chrome.storage.local.get(autoRaiseSetting);
        current[autoRaiseSetting] = snapshot[autoRaiseSetting];
      } catch {
        error.textContent = labels.saveError;
      } finally {
        input.disabled = false;
        render();
      }
    });
  }

  function settingToggle(id, { help = true, disabled = false } = {}) {
    return `
      <label class="fpa-settings-row fpa-switch-row fpa-setting-toggle">
        <span class="fpa-setting-title fpa-switch-caption" id="${id}-caption"></span>
        <input class="fpa-switch" type="checkbox" role="switch" aria-labelledby="${id}-caption" ${help ? `aria-describedby="${id}-help"` : ''} ${disabled ? 'disabled' : ''}>
        ${help ? `<span class="fpa-setting-help" id="${id}-help"></span>` : ''}
      </label>
      <p class="fpa-error" role="alert"></p>
    `;
  }

  function createSettings(refreshConnection) {
    const language = document.documentElement.lang.toLowerCase().split('-')[0];
    const labels = translations[language] ?? translations.en;
    const page = document.createElement('main');
    page.id = 'fpa-settings';
    page.className = 'page-content';
    page.hidden = true;
    page.innerHTML = `
      <div class="container">
        <header class="fpa-header">
          <h1 tabindex="-1">Advanced</h1>
          <a href="#">${labels.nativeSettings}</a>
        </header>
        <div class="fpa-settings-layout">
          <nav class="fpa-settings-nav" aria-label="Advanced">
            <div role="group" aria-labelledby="fpa-nav-tools">
              <h2 class="fpa-settings-group-title" id="fpa-nav-tools">${labels.tools}</h2>
              <div class="fpa-settings-nav-items">
                <a href="${ticketsHash}" data-section="tickets">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 6h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4V7a1 1 0 0 1 1-1Zm11 2v1m0 2v2m0 2v1"/>
                  </svg>
                  <span></span>
                </a>
                <a href="${privacyHash}" data-section="privacy">
                  ${privacyIcon}
                  <span></span>
                </a>
                <a href="${lotVisibilityHash}" data-section="lotVisibility">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7"/>
                    <path d="M9.7 5.3A9.2 9.2 0 0 1 12 5c5.5 0 9 7 9 7a14 14 0 0 1-2 2.9M6.2 6.3A17.5 17.5 0 0 0 3 12s3.5 7 9 7a9 9 0 0 0 4.4-1.3"/>
                  </svg>
                  <span></span>
                </a>
              </div>
            </div>
            <div role="group" aria-labelledby="fpa-nav-settings">
              <h2 class="fpa-settings-group-title" id="fpa-nav-settings">${labels.settings}</h2>
              <div class="fpa-settings-nav-items">
                <a href="${advancedHash}" data-section="appearance">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="4"/>
                    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>
                  </svg>
                  <span></span>
                </a>
                <a href="${improvementsHash}" data-section="improvements">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 6h16M4 12h16M4 18h16"/>
                    <path d="M9 4v4m6 2v4m-5 2v4"/>
                  </svg>
                  <span></span>
                </a>
                <a href="${aiHash}" data-section="ai">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="7" rx="2"/>
                    <rect x="3" y="13" width="18" height="7" rx="2"/>
                    <path d="M7 7.5h.01M7 16.5h.01"/>
                  </svg>
                  <span></span>
                </a>
                <a href="${updatesHash}" data-section="updates">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 10a8 8 0 0 0-13-4L4 9m0-5v5h5m-5 5a8 8 0 0 0 13 4l3-3m0 5v-5h-5"/>
                  </svg>
                  <span></span>
                </a>
              </div>
            </div>
          </nav>
          <div class="fpa-settings-nav-mobile">
            <select class="form-control" aria-label="${labels.section}"></select>
          </div>
          <section class="fpa-settings-page" data-settings-section="tickets" aria-labelledby="fpa-tickets-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-tickets-title">${labels.tickets}</h2>
            <div class="fpa-settings-cards" data-order-confirmation></div>
          </section>
          <section class="fpa-settings-page" data-settings-section="lotVisibility" aria-labelledby="fpa-lot-visibility-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-lot-visibility-title">${labels.lotVisibility}</h2>
            <div class="fpa-settings-cards" data-lot-visibility></div>
          </section>
          <section class="fpa-settings-page" data-settings-section="privacy" aria-labelledby="fpa-privacy-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-privacy-title">${labels.privacyTitle}</h2>
            <div class="fpa-settings-cards">
              <section aria-labelledby="fpa-privacy-activation">
                <h3 class="fpa-settings-group-title" id="fpa-privacy-activation">${labels.privacyActivation}</h3>
                <div class="fpa-settings-card">
                  <div class="fpa-card-item" data-preference="privacyMode">${settingToggle('fpa-privacy-mode')}</div>
                  <div class="fpa-card-item" data-preference="privacyShortcut">${settingToggle('fpa-privacy-shortcut-option')}</div>
                </div>
              </section>
              <div class="fpa-settings-cards" data-privacy-options></div>
            </div>
          </section>
          <section class="fpa-settings-page" data-settings-section="appearance" aria-labelledby="fpa-appearance-title">
            <h2 class="fpa-settings-page-heading" id="fpa-appearance-title">${labels.appearance}</h2>
            <div class="fpa-settings-cards fpa-settings-cards--split">
              <fieldset data-preference="theme">
                <legend class="fpa-settings-group-title">${labels.theme}</legend>
                <div class="fpa-settings-card"></div>
                <p class="fpa-error" role="alert"></p>
              </fieldset>
              <fieldset data-preference="chatLayout">
                <legend class="fpa-settings-group-title">${labels.chatLayout}</legend>
                <div class="fpa-settings-card"></div>
                <p class="fpa-error" role="alert"></p>
              </fieldset>
            </div>
          </section>
          <section class="fpa-settings-page" data-settings-section="improvements" aria-labelledby="fpa-improvements-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-improvements-title">${labels.improvements}</h2>
            <div class="fpa-settings-cards fpa-settings-cards--split">
              <section aria-labelledby="fpa-sales-title" data-preference="salesStats">
                <h3 class="fpa-settings-group-title" id="fpa-sales-title">${labels.sales}</h3>
                <div class="fpa-settings-card">
                  <div class="fpa-card-item">${settingToggle('fpa-sales-stats', { help: false })}</div>
                  <div class="fpa-card-item fpa-settings-row fpa-cache-controls">
                    <p class="fpa-setting-help" id="fpa-cache-help"></p>
                    <button class="btn btn-default" type="button" aria-describedby="fpa-cache-help"></button>
                  </div>
                  <p class="fpa-cache-status" role="status"></p>
                </div>
              </section>
              <section aria-labelledby="fpa-lot-editor-title">
                <h3 class="fpa-settings-group-title" id="fpa-lot-editor-title">${labels.lotEditor}</h3>
                <div class="fpa-settings-card">
                  <div class="fpa-card-item" data-preference="lotCommission">${settingToggle('fpa-lot-commission')}</div>
                  <div class="fpa-card-item" data-preference="lotBuyerPrice">${settingToggle('fpa-lot-buyer-price')}</div>
                  <div class="fpa-card-item" data-ai-translator>
                    ${settingToggle('fpa-translator', { disabled: true })}
                    <a class="fpa-setting-link" href="${aiHash}" hidden>${labels.connectAi}</a>
                  </div>
                </div>
              </section>
              <section aria-labelledby="fpa-lot-automation-title">
                <h3 class="fpa-settings-group-title" id="fpa-lot-automation-title">${labels.automation}</h3>
                <div class="fpa-settings-card" data-auto-raise>
                  ${settingToggle('fpa-auto-raise', { disabled: true })}
                  <dl class="fpa-settings-facts">
                    <div class="fpa-setting-fact">
                      <dt>
                        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M3 12h4l3-6 4 12 3-6h4"/>
                        </svg>
                        <span>${labels.raiseState}</span>
                      </dt>
                      <dd aria-live="polite" aria-atomic="true">
                        <span class="fpa-fact-state" data-raise-status></span>
                        <span class="fpa-fact-detail" data-raise-detail></span>
                      </dd>
                    </div>
                    <div class="fpa-setting-fact">
                      <dt>
                        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                          <circle cx="12" cy="12" r="8.5"/>
                          <path d="M12 8v4l3 2"/>
                        </svg>
                        <span>${labels.lastRaise}</span>
                      </dt>
                      <dd data-last-raise></dd>
                    </div>
                    <div class="fpa-setting-fact">
                      <dt>
                        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                          <rect x="4" y="5" width="16" height="15" rx="2"/>
                          <path d="M8 3v4m8-4v4M4 10h16m-9 5h3"/>
                        </svg>
                        <span>${labels.nextRaiseCheck}</span>
                      </dt>
                      <dd data-next-check></dd>
                    </div>
                  </dl>
                </div>
              </section>
            </div>
          </section>
          <section class="fpa-settings-page" data-settings-section="ai" aria-labelledby="fpa-ai-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-ai-title">${labels.ai}</h2>
            <div class="fpa-settings-cards" data-ai-frame></div>
          </section>
          <section class="fpa-settings-page" data-settings-section="updates" aria-labelledby="fpa-updates-title" hidden>
            <h2 class="fpa-settings-page-heading" id="fpa-updates-title">${labels.updates}</h2>
            <div class="fpa-settings-cards fpa-settings-cards--split" data-update-settings></div>
          </section>
        </div>
      </div>
    `;

    const navigation = [...page.querySelectorAll('[data-section]')];
    for (const link of navigation) link.querySelector('span').textContent = labels[link.dataset.section];
    const picker = page.querySelector('.fpa-settings-nav-mobile select');
    for (const group of page.querySelectorAll('.fpa-settings-nav [role="group"]')) {
      const options = document.createElement('optgroup');
      options.label = group.querySelector('.fpa-settings-group-title').textContent;
      for (const link of group.querySelectorAll('[data-section]')) {
        options.append(new Option(labels[link.dataset.section], link.hash));
      }
      picker.append(options);
    }
    picker.addEventListener('change', () => { location.hash = picker.value; });
    mountAutoRaise(page.querySelector('[data-auto-raise]'), labels, language);
    globalThis.fpaPrivacy.mountSettings(page.querySelector('[data-privacy-options]'));
    const renderTranslator = mountAiTranslator(page.querySelector('[data-ai-translator]'), labels, refreshConnection);
    const groups = {
      theme: createAppearanceOptions(page.querySelector('[data-preference="theme"]'), 'theme', labels),
      chatLayout: createAppearanceOptions(page.querySelector('[data-preference="chatLayout"]'), 'chatLayout', labels),
      privacyMode: createSwitch(page.querySelector('[data-preference="privacyMode"]'), 'privacyMode', labels.privacyMode, labels.privacyHelp),
      privacyShortcut: createSwitch(page.querySelector('[data-preference="privacyShortcut"]'), 'privacyShortcut', labels.privacyShortcut, labels.privacyShortcutHelp),
      salesStats: createStatisticsToggle(page.querySelector('[data-preference="salesStats"]'), labels),
      lotCommission: createSwitch(page.querySelector('[data-preference="lotCommission"]'), 'lotCommission', labels.lotCommission, labels.lotCommissionHelp),
      lotBuyerPrice: createSwitch(page.querySelector('[data-preference="lotBuyerPrice"]'), 'lotBuyerPrice', labels.lotBuyerPrice, labels.lotBuyerPriceHelp)
    };
    return { page, groups, labels, navigation, picker, language, renderTranslator };
  }

  function mountAiSettings(panel, labels, language) {
    if (panel.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.className = 'fpa-ai-settings-frame';
    frame.title = labels.ai;
    const extensionOrigin = chrome.runtime.getURL('').slice(0, -1);
    frame.src = `${extensionOrigin}/ai-settings.html?lang=${encodeURIComponent(language)}`;
    window.addEventListener('message', event => {
      const height = event.data?.height;
      if (event.source !== frame.contentWindow || event.origin !== extensionOrigin
        || event.data?.type !== 'fpa-ai-frame-size' || !Number.isFinite(height)) return;
      frame.style.height = `${Math.min(1200, Math.max(200, Math.ceil(height)))}px`;
    });
    panel.append(frame);
  }

  function showSettingsPage(content) {
    const { readFeatureStatus, enabledKey, connectionKey } = globalThis.fpaAiConnection;
    let requestId = 0;
    let displayedSection;

    async function refreshConnection() {
      const section = sections.get(location.hash);
      if (!settings || !['improvements', 'tickets'].includes(section)) return;
      const request = ++requestId;
      const result = await readFeatureStatus();
      if (request !== requestId) return;
      settings.renderTranslator(result);
      settings.renderTicketConnection?.(result);
    }

    function syncPage() {
      const section = sections.get(location.hash);
      if (!section) {
        displayedSection = undefined;
        if (settings && !settings.page.hidden) {
          const hadFocus = settings.page.contains(document.activeElement);
          settings.page.hidden = true;
          content.removeAttribute('data-fpa-settings-hidden');
          const heading = hadFocus && content.querySelector('h1');
          if (heading) {
            if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
          }
        }
        return;
      }

      if (!settings) {
        settings = createSettings(refreshConnection);
        content.after(settings.page);
      }
      for (const link of settings.navigation) {
        if (link.dataset.section === section) {
          link.setAttribute('aria-current', 'page');
          settings.picker.value = link.hash;
        } else link.removeAttribute('aria-current');
      }
      for (const panel of settings.page.querySelectorAll('[data-settings-section]')) {
        panel.hidden = panel.dataset.settingsSection !== section;
        if (!panel.hidden && section === 'ai') mountAiSettings(panel.querySelector('[data-ai-frame]'), settings.labels, settings.language);
        if (!panel.hidden && section === 'updates') {
          globalThis.fpaUpdateSettings.mount(panel.querySelector('[data-update-settings]'), settings.language);
        }
        if (!panel.hidden && section === 'lotVisibility') {
          globalThis.fpaLotVisibility.mount(panel.querySelector('[data-lot-visibility]'), settings.language);
        }
        if (!panel.hidden && section === 'tickets' && !settings.renderTicketConnection) {
          settings.renderTicketConnection = globalThis.fpaTicketConfirmation?.mount(
            panel.querySelector('[data-order-confirmation]'), settings.language, aiHash
          );
        }
      }
      refreshConnection();
      if (settings.page.hidden) {
        for (const key of preferenceKeys) renderPreference(key);
        content.setAttribute('data-fpa-settings-hidden', '');
        settings.page.hidden = false;
        settings.page.querySelector('h1').focus({ preventScroll: true });
      }
      if (displayedSection !== section) window.scrollTo(0, 0);
      displayedSection = section;
    }

    window.addEventListener('hashchange', syncPage);
    window.addEventListener('focus', refreshConnection);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && (changes[enabledKey] || changes[connectionKey])) refreshConnection();
    });
    syncPage();
  }

  function updatePrivacyButton(enabled) {
    privacyButton?.setAttribute('aria-pressed', String(enabled));
  }

  function createPrivacyShortcut(navbar) {
    const language = document.documentElement.lang.toLowerCase().split('-')[0];
    const labels = translations[language] ?? translations.en;
    const item = document.createElement('li');
    item.className = 'fpa-privacy-shortcut-item';
    privacyButton = document.createElement('button');
    privacyButton.className = 'btn fpa-privacy-shortcut';
    privacyButton.type = 'button';
    privacyButton.title = labels.privacyTitle;
    privacyButton.setAttribute('aria-label', labels.privacyTitle);
    privacyButton.innerHTML = privacyIcon;
    updatePrivacyButton(document.documentElement.dataset.fpaPrivacy === 'on');
    privacyButton.addEventListener('click', event => {
      const mode = document.documentElement.dataset.fpaPrivacy;
      if (event.isTrusted && mode) selectPreference('privacyMode', mode === 'off');
    });
    item.append(privacyButton);

    let referenceLink;
    const sizeObserver = new ResizeObserver(([entry]) => {
      const height = entry.borderBoxSize?.[0]?.blockSize;
      if (height) item.style.setProperty('--fpa-navbar-link-height', `${height}px`);
    });

    return () => {
      const links = [...navbar.querySelectorAll('.navbar-nav > li > a[href]')].filter(link => link.origin === location.origin);
      const purchases = links.find(link => /^\/(?:[a-z]{2}\/)?orders(?:\/purchases?)?\/?$/i.test(link.pathname));
      const sales = links.find(link => /^\/(?:[a-z]{2}\/)?orders\/trade\/?$/i.test(link.pathname));
      const link = purchases ?? sales;
      const anchor = link?.parentElement;
      if (!anchor) item.remove();
      else if (anchor.previousElementSibling !== item) anchor.before(item);
      if (link === referenceLink) return;
      sizeObserver.disconnect();
      referenceLink = link;
      if (link) sizeObserver.observe(link, { box: 'border-box' });
    };
  }

  function addAdvanced(navbar) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.id = 'fpa-advanced';
    link.textContent = 'Advanced';
    item.append(link);
    const placeShortcut = createPrivacyShortcut(navbar);

    function placeButton() {
      const links = navbar.querySelectorAll('.dropdown-menu > li > a[href*="account/settings"]:not(#fpa-advanced)');
      for (const settingsLink of links) {
        if (settingsLink.origin !== location.origin || !settingsPath.test(settingsLink.pathname)) continue;

        const destination = new URL(settingsLink.href);
        destination.hash = advancedHash;
        link.href = destination.href;
        const settingsItem = settingsLink.parentElement;
        if (settingsItem.nextElementSibling !== item) settingsItem.after(item);
        return;
      }

      item.remove();
    }

    function placeNavigation() {
      placeButton();
      placeShortcut();
    }

    placeNavigation();
    new MutationObserver(placeNavigation).observe(navbar, { childList: true, subtree: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.querySelector('.navbar-default');
    if (navbar) addAdvanced(navbar);
    if (globalThis.fpaAiConnection && settingsPath.test(location.pathname)) {
      const content = document.querySelector('#content');
      if (content) showSettingsPage(content);
    }
  }, { once: true });
})();

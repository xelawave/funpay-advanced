(() => {
  'use strict';

  const language = new URLSearchParams(location.search).get('lang');
  const translations = {
    ru: {
      heading: 'Подключение ИИ', connection: 'Подключение', provider: 'Провайдер API', address: 'Адрес API', token: 'Ключ API',
      configure: 'Настроить', collapse: 'Свернуть', noModel: 'Модель не выбрана', noProvider: 'Провайдер не указан',
      showToken: 'Показать ключ API', hideToken: 'Скрыть ключ API',
      model: 'Модель по умолчанию', selectModel: 'Выберите модель', loadModels: 'Загрузить модели', loading: 'Загружаем модели…', loaded: 'Модели загружены.',
      checkApi: 'Проверить API', checking: 'Проверяем API…', checked: 'API доступен. Модели загружены.',
      allow: 'Подтвердите доступ к API в окне браузера.',
      save: 'Применить', saved: 'Настройки сохранены.', retry: 'Повторить загрузку'
    },
    en: {
      heading: 'AI connection', connection: 'Connection', provider: 'API provider', address: 'API address', token: 'API key',
      configure: 'Configure', collapse: 'Collapse', noModel: 'No model selected', noProvider: 'No provider configured',
      showToken: 'Show API key', hideToken: 'Hide API key',
      model: 'Default model', selectModel: 'Choose a model', loadModels: 'Load models', loading: 'Loading models…', loaded: 'Models loaded.',
      checkApi: 'Test API', checking: 'Testing API…', checked: 'API is reachable. Models loaded.',
      allow: 'Approve API access in the browser prompt.',
      save: 'Apply', saved: 'Settings saved.', retry: 'Retry loading'
    },
    uk: {
      heading: 'Підключення ШІ', connection: 'Підключення', provider: 'Провайдер API', address: 'Адреса API', token: 'Ключ API',
      configure: 'Налаштувати', collapse: 'Згорнути', noModel: 'Модель не вибрано', noProvider: 'Провайдера не вказано',
      showToken: 'Показати ключ API', hideToken: 'Приховати ключ API',
      model: 'Модель за замовчуванням', selectModel: 'Виберіть модель', loadModels: 'Завантажити моделі', loading: 'Завантажуємо моделі…', loaded: 'Моделі завантажено.',
      checkApi: 'Перевірити API', checking: 'Перевіряємо API…', checked: 'API доступний. Моделі завантажено.',
      allow: 'Підтвердьте доступ до API у вікні браузера.',
      save: 'Застосувати', saved: 'Налаштування збережено.', retry: 'Завантажити знову'
    }
  };
  const locale = Object.hasOwn(translations, language) ? language : 'en';
  const labels = translations[locale];
  const { parseBaseUrl, errorLabel } = globalThis.fpaAiConnection;
  const form = document.querySelector('form');
  const fieldset = form.querySelector('fieldset');
  const configure = document.querySelector('#configure-provider');
  const providerSettings = document.querySelector('#provider-settings');
  const connectionModel = document.querySelector('#connection-model');
  const connectionProvider = document.querySelector('#connection-provider');
  const base = document.querySelector('#provider-url');
  const token = document.querySelector('#provider-token');
  const toggleToken = document.querySelector('#toggle-token');
  const model = document.querySelector('#provider-model');
  const load = document.querySelector('#load-models');
  const check = document.querySelector('#check-api');
  const providerStatus = document.querySelector('#provider-status');
  let saved;
  let models = [];
  let tokenBaseUrl;

  document.documentElement.lang = locale;
  document.title = labels.heading;
  for (const element of document.querySelectorAll('[data-label]')) element.textContent = labels[element.dataset.label];
  load.setAttribute('aria-label', labels.loadModels);
  load.title = labels.loadModels;
  document.querySelector('#ai-page-heading').hidden = window.parent !== window;

  function setTokenVisibility(visible) {
    token.type = visible ? 'text' : 'password';
    const label = visible ? labels.hideToken : labels.showToken;
    toggleToken.setAttribute('aria-label', label);
    toggleToken.title = label;
  }

  setTokenVisibility(false);
  toggleToken.addEventListener('click', () => setTokenVisibility(token.type === 'password'));
  window.addEventListener('blur', () => setTokenVisibility(false));

  function applyTheme(theme) {
    const schemes = globalThis.fpaThemeSchemes;
    if (typeof theme === 'string' && Object.hasOwn(schemes, theme) && schemes[theme]) document.documentElement.dataset.fpaTheme = theme;
    else delete document.documentElement.dataset.fpaTheme;
  }

  chrome.storage.local.get('theme').then(({ theme }) => applyTheme(theme)).catch(() => {});
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.theme) applyTheme(changes.theme.newValue);
  });

  new ResizeObserver(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'fpa-ai-frame-size', height: form.getBoundingClientRect().height }, '*');
    }
  }).observe(form);

  function send(action, data) {
    return chrome.runtime.sendMessage({ type: 'fpa-ai', action, ...data });
  }

  function showStatus(status, text, error = false) {
    status.toggleAttribute('data-error', error);
    status.textContent = text;
  }

  function showError(status, code) {
    showStatus(status, errorLabel(locale, code), true);
  }

  function renderConnection() {
    connectionModel.textContent = saved?.model || labels.noModel;
    const provider = parseBaseUrl(saved?.baseUrl);
    connectionProvider.textContent = provider ? new URL(provider.baseUrl).host : labels.noProvider;
  }

  renderConnection();
  configure.addEventListener('click', () => {
    if (!saved) {
      loadSettings({ expand: true });
      return;
    }
    const expanded = providerSettings.hidden;
    providerSettings.hidden = !expanded;
    configure.setAttribute('aria-expanded', String(expanded));
    configure.textContent = expanded ? labels.collapse : labels.configure;
    showStatus(providerStatus, '');
    if (!expanded) setTokenVisibility(false);
  });

  function setModels(choices, selected = '') {
    models = choices;
    model.replaceChildren(new Option(labels.selectModel, ''), ...models.map(id => new Option(id, id)));
    model.value = models.includes(selected) ? selected : '';
    model.disabled = !models.length;
  }

  function connectionChanged() {
    setModels([]);
    showStatus(providerStatus, '');
  }

  base.addEventListener('input', () => {
    const url = parseBaseUrl(base.value)?.baseUrl;
    if (token.value && tokenBaseUrl && url !== tokenBaseUrl) {
      token.value = '';
      tokenBaseUrl = undefined;
      setTokenVisibility(false);
    }
    connectionChanged();
  });
  token.addEventListener('input', () => {
    tokenBaseUrl = parseBaseUrl(base.value)?.baseUrl;
    connectionChanged();
  });

  async function requestModels(event) {
    if (!event.isTrusted) return;
    const provider = parseBaseUrl(base.value);
    if (!provider) return showError(providerStatus, 'url');
    const testing = event.currentTarget === check;
    const selected = model.value || (provider.baseUrl === saved?.baseUrl ? saved.model : '');
    tokenBaseUrl = provider.baseUrl;
    fieldset.disabled = true;
    showStatus(providerStatus, labels.allow);
    try {
      const granted = await chrome.permissions.request({ origins: provider.origins }).catch(() => false);
      if (!granted) return showError(providerStatus, 'permission');
      showStatus(providerStatus, testing ? labels.checking : labels.loading);
      const result = await send('models', { baseUrl: provider.baseUrl, token: token.value.trim() });
      if (!result?.ok) return showError(providerStatus, result?.code);
      setModels(result.models, selected);
      showStatus(providerStatus, testing ? labels.checked : labels.loaded);
    } catch {
      showError(providerStatus, 'storage');
    } finally {
      fieldset.disabled = false;
    }
  }

  load.addEventListener('click', requestModels);
  check.addEventListener('click', requestModels);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!event.isTrusted || fieldset.disabled || providerSettings.hidden) return;
    const provider = parseBaseUrl(base.value);
    const settings = {
      baseUrl: provider?.baseUrl ?? base.value.trim(), token: token.value.trim(),
      model: model.value, models
    };
    fieldset.disabled = true;
    try {
      const result = await send('save', { settings });
      if (!result?.ok) return showError(providerStatus, result?.code);
      saved = result.settings;
      base.value = saved.baseUrl;
      token.value = saved.token;
      tokenBaseUrl = saved.baseUrl;
      setTokenVisibility(false);
      renderConnection();
      showStatus(providerStatus, labels.saved);
    } catch {
      showError(providerStatus, 'storage');
    } finally {
      fieldset.disabled = false;
    }
  });

  async function loadSettings({ expand = false } = {}) {
    fieldset.disabled = true;
    showStatus(providerStatus, '');
    try {
      const result = await send('get');
      if (!result?.ok) {
        configure.textContent = labels.retry;
        showError(providerStatus, result?.code ?? 'storage');
        return;
      }
      const settings = result.settings;
      base.value = settings.baseUrl;
      token.value = settings.token;
      tokenBaseUrl = settings.baseUrl;
      setModels(settings.models, settings.model);
      saved = settings;
      renderConnection();
      providerSettings.hidden = !expand;
      configure.setAttribute('aria-expanded', String(expand));
      configure.textContent = expand ? labels.collapse : labels.configure;
    } catch {
      configure.textContent = labels.retry;
      showError(providerStatus, 'storage');
    } finally {
      fieldset.disabled = false;
    }
  }

  loadSettings();
})();

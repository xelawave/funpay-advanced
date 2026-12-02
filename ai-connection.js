(() => {
  'use strict';

  function parseBaseUrl(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value.trim());
      const loopback = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
      if ((!loopback && url.protocol !== 'https:') || url.username || url.password || url.search || url.hash) return null;
      return {
        baseUrl: `${url.origin}${url.pathname.replace(/\/+$/, '')}`,
        origins: [`${url.protocol}//${url.hostname}/*`]
      };
    } catch {
      return null;
    }
  }

  const errors = {
    ru: {
      url: 'Укажите полный HTTPS Base URL или локальный адрес localhost.', token: 'Проверьте формат токена.',
      permission: 'Разрешите доступ к адресу API при загрузке моделей.', auth: 'Провайдер отклонил запрос. Проверьте токен и доступ к модели.',
      endpoint: 'API по этому адресу не поддерживает запрос. Проверьте Base URL и версию API.',
      rate: 'Провайдер ограничил запросы. Попробуйте позже.', provider: 'Провайдер не смог выполнить запрос.',
      response: 'Провайдер вернул ответ в неподдерживаемом формате.', noModels: 'Провайдер не предоставил моделей.',
      timeout: 'Провайдер не ответил вовремя.', network: 'Не удалось подключиться к провайдеру.',
      model: 'Загрузите список моделей и выберите модель.', disabled: 'Включите ИИ-переводчик в Advanced.',
      text: 'Проверьте русское название и описание лота.', length: 'Перевод превышает длину английского поля. Выберите другую модель или сократите исходный текст.',
      storage: 'Не удалось прочитать или сохранить настройки ИИ.'
    },
    en: {
      url: 'Enter a full HTTPS Base URL or a local localhost address.', token: 'Check the token format.',
      permission: 'Allow access to the API host when loading models.', auth: 'The provider rejected the request. Check the token and model access.',
      endpoint: 'This API endpoint is unavailable. Check the Base URL and API version.',
      rate: 'The provider is limiting requests. Try again later.', provider: 'The provider could not complete the request.',
      response: 'The provider returned an unsupported response.', noModels: 'The provider returned no models.',
      timeout: 'The provider took too long to respond.', network: 'Could not reach the provider.',
      model: 'Load the model list and choose a model.', disabled: 'Enable the AI translator in Advanced.',
      text: 'Check the Russian offer title and description.', length: 'The translation exceeds the English field limit. Try a different model or shorten the source.',
      storage: 'Could not read or save the AI settings.'
    },
    uk: {
      url: 'Вкажіть повний HTTPS Base URL або локальну адресу localhost.', token: 'Перевірте формат токена.',
      permission: 'Дозвольте доступ до адреси API під час завантаження моделей.', auth: 'Провайдер відхилив запит. Перевірте токен і доступ до моделі.',
      endpoint: 'API за цією адресою не підтримує запит. Перевірте Base URL і версію API.',
      rate: 'Провайдер обмежив запити. Спробуйте пізніше.', provider: 'Провайдер не зміг виконати запит.',
      response: 'Провайдер повернув відповідь у непідтримуваному форматі.', noModels: 'Провайдер не надав моделей.',
      timeout: 'Провайдер не відповів вчасно.', network: 'Не вдалося підключитися до провайдера.',
      model: 'Завантажте список моделей і виберіть модель.', disabled: 'Увімкніть ШІ-перекладач у Advanced.',
      text: 'Перевірте російську назву й опис лота.', length: 'Переклад перевищує довжину англійського поля. Виберіть іншу модель або скоротіть вихідний текст.',
      storage: 'Не вдалося прочитати або зберегти налаштування ШІ.'
    }
  };

  function errorLabel(language, code) {
    const labels = errors[language] ?? errors.en;
    return Object.hasOwn(labels, code) ? labels[code] : labels.provider;
  }

  function readFeatureStatus() {
    return chrome.runtime.sendMessage({ type: 'fpa-ai', action: 'feature-status' }).catch(() => null);
  }

  globalThis.fpaAiConnection = {
    parseBaseUrl, errorLabel, readFeatureStatus,
    enabledKey: 'fpaAiTranslator', connectionKey: 'fpaAiConfigured'
  };
})();

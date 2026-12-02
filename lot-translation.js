(() => {
  'use strict';

  if (!/^\/(?:[a-z]{2}\/)?lots\/(?:offerEdit|offer|[1-9]\d*(?:\/trade)?)\/?$/i.test(location.pathname)) return;
  const { enabledKey, errorLabel } = globalThis.fpaAiConnection;
  const formSelector = 'form.form-offer-editor';
  const locale = document.documentElement.lang.toLowerCase().split('-')[0];
  const translations = {
    ru: {
      translate: 'Перевести название и описание', working: 'Переводим…',
      replace: 'Заменить текущий английский текст переводом?',
      ready: 'Английские поля заполнены. Проверьте перевод перед сохранением.',
      changed: 'Текст изменился во время перевода. Запустите перевод ещё раз.'
    },
    en: {
      translate: 'Translate title and description', working: 'Translating…',
      replace: 'Replace the existing English text with this translation?',
      ready: 'English fields filled in. Review the translation before saving.',
      changed: 'The text changed during translation. Please translate it again.'
    },
    uk: {
      translate: 'Перекласти назву й опис', working: 'Перекладаємо…',
      replace: 'Замінити поточний англійський текст перекладом?',
      ready: 'Англійські поля заповнено. Перевірте переклад перед збереженням.',
      changed: 'Текст змінився під час перекладу. Запустіть переклад ще раз.'
    }
  };
  const labels = translations[locale] ?? translations.en;
  const editors = new Map();
  let enabled = false;
  let preferenceChanged = false;

  function textField(form, name, language) {
    const field = form.elements.namedItem(`fields[${name}][${language}]`);
    return field?.matches?.('textarea, input:is([type="text"], :not([type]))') ? field : null;
  }

  function fieldPairs(form) {
    const pairs = [];
    for (const key of ['summary', 'desc']) {
      const source = textField(form, key, 'ru');
      const target = textField(form, key, 'en');
      if (source && target && !target.matches(':disabled, [readonly]')) pairs.push({ key, source, target });
    }
    return pairs;
  }

  function findLanguageTab(form, field) {
    const pane = field.closest('.tab-pane[id]');
    if (!pane) return;
    const selector = `#${pane.id}`;
    return [...form.querySelectorAll('[data-toggle="tab"], [data-bs-toggle="tab"]')].find(element =>
      [element.getAttribute('href'), element.dataset.target, element.dataset.bsTarget].includes(selector));
  }

  function mount(form, target) {
    const toolbar = document.createElement('div');
    toolbar.className = 'fpa-lot-translate';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-default';
    button.textContent = labels.translate;
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    toolbar.append(button, status);
    const tabs = findLanguageTab(form, target)?.closest('.nav, .nav-tabs, [role="tablist"]');
    if (tabs && form.contains(tabs)) tabs.after(toolbar);
    else form.prepend(toolbar);

    function feedback(text, error = false) {
      status.toggleAttribute('data-error', error);
      status.textContent = text;
    }

    button.addEventListener('click', async event => {
      if (!event.isTrusted || !enabled) return;
      const pairs = fieldPairs(form).filter(({ source }) => source.value.trim()).map(pair => ({
        ...pair, original: pair.source.value, previous: pair.target.value
      }));
      if (!pairs.length) return feedback(errorLabel(locale, 'text'), true);
      if (pairs.some(({ previous }) => previous.trim()) && !window.confirm(labels.replace)) return;

      button.disabled = true;
      feedback(labels.working);
      try {
        const result = await chrome.runtime.sendMessage({
          type: 'fpa-ai', action: 'translate', fields: Object.fromEntries(pairs.map(({ key, original }) => [key, original])),
          lengths: Object.fromEntries(pairs.map(({ key, target }) => [key, target.maxLength]))
        });
        if (!enabled || !toolbar.isConnected) return;
        if (!result?.ok) return feedback(errorLabel(locale, result?.code), true);
        if (pairs.some(({ source, target, original, previous }) => source.form !== form || target.form !== form
          || target.matches(':disabled, [readonly]') || source.value !== original || target.value !== previous)) {
          return feedback(labels.changed, true);
        }

        for (const { key, target } of pairs) target.value = result.fields[key];
        for (const { target } of pairs) {
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.dispatchEvent(new Event('change', { bubbles: true }));
        }
        findLanguageTab(form, pairs[0].target)?.click();
        feedback(labels.ready);
      } catch {
        feedback(errorLabel(locale, 'provider'), true);
      } finally {
        button.disabled = false;
      }
    });
    return toolbar;
  }

  function scanEditors() {
    for (const [form, toolbar] of editors) {
      if (form.isConnected && toolbar.isConnected) continue;
      editors.delete(form);
    }
    for (const form of document.querySelectorAll(formSelector)) {
      if (editors.has(form)) continue;
      const [pair] = fieldPairs(form);
      if (pair) editors.set(form, mount(form, pair.target));
    }
  }

  const observer = new MutationObserver(records => {
    if (records.some(record => record.target.closest?.(formSelector)
      || [...record.addedNodes, ...record.removedNodes].some(node => node.matches?.(formSelector) || node.querySelector?.(formSelector)))) {
      scanEditors();
    }
  });

  function sync(value) {
    enabled = value === true;
    if (enabled) {
      observer.observe(document.body, { childList: true, subtree: true });
      scanEditors();
    } else {
      observer.disconnect();
      for (const toolbar of editors.values()) toolbar.remove();
      editors.clear();
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[enabledKey]) return;
    preferenceChanged = true;
    sync(changes[enabledKey].newValue);
  });
  chrome.storage.local.get(enabledKey).then(result => {
    if (!preferenceChanged) sync(result[enabledKey]);
  }).catch(() => {});
})();

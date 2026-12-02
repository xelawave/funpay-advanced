(() => {
  'use strict';

  const { autoKey, catalogKey, releasesUrl, isVersion, compareVersions, downloadUrl } = globalThis.fpaReleaseInfo;
  const translations = {
    ru: {
      versions: 'Версии', installed: 'Установленная версия', latest: 'Последний релиз на GitHub',
      archive: 'Версия для скачивания', choose: 'Выберите версию', download: 'Скачать ZIP', github: 'Релизы на GitHub',
      install: 'Распакуйте ZIP в текущую папку расширения. В браузере нажмите «Загрузить распакованное расширение» и снова выберите эту папку.',
      checks: 'Проверка обновлений', auto: 'Проверять обновления автоматически', autoHelp: 'Ищет новые релизы на GitHub раз в сутки.',
      check: 'Проверить сейчас', checking: 'Проверяем…', checkedAt: 'Последняя успешная проверка',
      available: version => `Доступна версия ${version}.`, current: 'Установлена актуальная версия.',
      newer: 'Установленная версия новее последнего релиза на GitHub.', empty: 'Релизов с ZIP пока нет.',
      network: 'Не удалось связаться с GitHub. Попробуйте ещё раз.', unavailable: 'Репозиторий релизов пока недоступен.',
      rate: 'GitHub временно ограничил запросы. Повторите проверку позже.', storage: 'Не удалось прочитать или сохранить настройки обновлений.'
    },
    en: {
      versions: 'Versions', installed: 'Installed version', latest: 'Latest GitHub release',
      archive: 'Version to download', choose: 'Choose a version', download: 'Download ZIP', github: 'GitHub releases',
      install: 'Extract the ZIP into the current extension folder. On the browser’s extensions page, click Load unpacked and select the same folder again.',
      checks: 'Update checks', auto: 'Check for updates automatically', autoHelp: 'Checks GitHub for new releases once a day.',
      check: 'Check now', checking: 'Checking…', checkedAt: 'Last successful check',
      available: version => `Version ${version} is available.`, current: 'The installed version is up to date.',
      newer: 'The installed version is newer than the latest GitHub release.', empty: 'There are no releases with ZIP archives yet.',
      network: 'Could not reach GitHub. Try again.', unavailable: 'The release repository is currently unavailable.',
      rate: 'GitHub is limiting requests. Try checking again later.', storage: 'Could not read or save update settings.'
    },
    uk: {
      versions: 'Версії', installed: 'Встановлена версія', latest: 'Останній реліз на GitHub',
      archive: 'Версія для завантаження', choose: 'Виберіть версію', download: 'Завантажити ZIP', github: 'Релізи на GitHub',
      install: 'Розпакуйте ZIP у поточну папку розширення. У браузері натисніть «Завантажити розпаковане розширення» й знову виберіть цю папку.',
      checks: 'Перевірка оновлень', auto: 'Перевіряти оновлення автоматично', autoHelp: 'Шукає нові релізи на GitHub раз на добу.',
      check: 'Перевірити зараз', checking: 'Перевіряємо…', checkedAt: 'Остання успішна перевірка',
      available: version => `Доступна версія ${version}.`, current: 'Встановлено актуальну версію.',
      newer: 'Встановлена версія новіша за останній реліз на GitHub.', empty: 'Релізів із ZIP поки немає.',
      network: 'Не вдалося зв’язатися з GitHub. Спробуйте ще раз.', unavailable: 'Репозиторій релізів поки недоступний.',
      rate: 'GitHub тимчасово обмежив запити. Повторіть перевірку пізніше.', storage: 'Не вдалося прочитати або зберегти налаштування оновлень.'
    }
  };

  function mount(panel, language) {
    if (panel.firstElementChild) return;
    const locale = Object.hasOwn(translations, language) ? language : 'en';
    const labels = translations[locale];
    const installed = chrome.runtime.getManifest().version;
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    panel.innerHTML = `
      <section aria-labelledby="fpa-update-versions">
        <h3 class="fpa-settings-group-title" id="fpa-update-versions">${labels.versions}</h3>
        <div class="fpa-settings-card">
          <dl class="fpa-settings-facts fpa-updates-facts">
            <div class="fpa-setting-fact">
              <dt>
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linejoin="round">
                  <rect x="2.5" y="3" width="11" height="8" rx="1"/><path d="M6 13h4m-2-2v2"/>
                </svg>
                <span>${labels.installed}</span>
              </dt>
              <dd data-installed></dd>
            </div>
            <div class="fpa-setting-fact">
              <dt>
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linejoin="round">
                  <path d="M2.5 3.5h5l6 6-4.5 4.5-6.5-6Z"/><circle cx="5" cy="6" r=".65"/>
                </svg>
                <span>${labels.latest}</span>
              </dt>
              <dd data-latest>—</dd>
            </div>
          </dl>
          <div class="fpa-card-item fpa-settings-row fpa-updates-controls">
            <label for="fpa-release-version">${labels.archive}</label>
            <div class="fpa-updates-download">
              <select class="form-control" id="fpa-release-version" disabled></select>
              <a class="btn btn-primary" data-download hidden>${labels.download}</a>
            </div>
            <p class="fpa-setting-help" data-install hidden>${labels.install}</p>
            <a data-release-page target="_blank" rel="noopener noreferrer">${labels.github}</a>
          </div>
        </div>
      </section>
      <section aria-labelledby="fpa-update-checks">
        <h3 class="fpa-settings-group-title" id="fpa-update-checks">${labels.checks}</h3>
        <div class="fpa-settings-card">
          <label class="fpa-settings-row fpa-switch-row fpa-setting-toggle">
            <span class="fpa-setting-title">${labels.auto}</span>
            <input class="fpa-switch" type="checkbox" role="switch" aria-describedby="fpa-update-help" disabled>
            <span class="fpa-setting-help" id="fpa-update-help">${labels.autoHelp}</span>
          </label>
          <dl class="fpa-settings-facts fpa-updates-facts">
            <div class="fpa-setting-fact">
              <dt>
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round">
                  <circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>
                </svg>
                <span>${labels.checkedAt}</span>
              </dt>
              <dd data-checked-at>—</dd>
            </div>
          </dl>
          <div class="fpa-card-item fpa-settings-row fpa-updates-controls">
            <button class="btn btn-default" type="button" data-check>${labels.check}</button>
            <p class="fpa-setting-help fpa-updates-feedback" role="status"></p>
          </div>
        </div>
      </section>`;
    panel.querySelector('[data-installed]').textContent = installed;
    panel.querySelector('[data-release-page]').href = releasesUrl;
    const latest = panel.querySelector('[data-latest]');
    const checkedAt = panel.querySelector('[data-checked-at]');
    const select = panel.querySelector('select');
    const download = panel.querySelector('[data-download]');
    const install = panel.querySelector('[data-install]');
    const automatic = panel.querySelector('input');
    const check = panel.querySelector('[data-check]');
    const feedback = panel.querySelector('[role="status"]');
    const received = new Set();
    let catalog;
    let enabled = false;
    let checking = false;
    let saving = false;
    let error = '';

    function selectVersion() {
      const version = select.value;
      download.hidden = !isVersion(version);
      if (download.hidden) download.removeAttribute('href');
      else download.href = downloadUrl(version);
    }

    function render() {
      const versions = catalog?.versions?.filter(isVersion) ?? [];
      const first = versions[0];
      const selected = versions.includes(select.value) ? select.value : first;
      if (select.options.length !== Math.max(1, versions.length) || [...select.options].some((option, index) => option.value !== (versions[index] ?? ''))) {
        select.replaceChildren(...(versions.length ? versions.map(version => new Option(version, version)) : [new Option(labels.choose, '')]));
      }
      select.value = selected ?? '';
      select.disabled = !versions.length;
      install.hidden = !versions.length;
      latest.textContent = first ?? '—';
      checkedAt.textContent = Number.isFinite(catalog?.checkedAt) ? date.format(catalog.checkedAt) : '—';
      automatic.checked = enabled;
      selectVersion();
      const issue = error || catalog?.error;
      const order = first ? compareVersions(first, installed) : 0;
      feedback.textContent = checking ? labels.checking : issue ? labels[issue] ?? labels.network
        : first ? order > 0 ? labels.available(first) : order === 0 ? labels.current : labels.newer
          : catalog?.checkedAt ? labels.empty : '';
      feedback.toggleAttribute('data-error', !checking && Boolean(issue));
    }

    select.addEventListener('change', selectVersion);
    check.addEventListener('click', async event => {
      if (!event.isTrusted || checking) return;
      checking = check.disabled = true;
      error = '';
      render();
      try {
        const result = await chrome.runtime.sendMessage({ type: 'fpa-check-updates' });
        if (!result?.ok) throw new Error();
        catalog = result.catalog;
      } catch {
        error = 'storage';
      } finally {
        checking = check.disabled = false;
        render();
      }
    });

    automatic.addEventListener('change', async event => {
      if (!event.isTrusted || saving) return render();
      const checked = automatic.checked;
      saving = automatic.disabled = true;
      error = '';
      try {
        await chrome.storage.local.set({ [autoKey]: checked });
        enabled = checked;
      } catch {
        error = 'storage';
      } finally {
        saving = automatic.disabled = false;
        render();
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || (!changes[autoKey] && !changes[catalogKey])) return;
      if (changes[autoKey]) {
        received.add(autoKey);
        enabled = changes[autoKey].newValue === true;
      }
      if (changes[catalogKey]) {
        received.add(catalogKey);
        catalog = changes[catalogKey].newValue;
      }
      render();
    });
    chrome.storage.local.get([autoKey, catalogKey]).then(result => {
      if (!received.has(autoKey)) enabled = result[autoKey] === true;
      if (!received.has(catalogKey)) catalog = result[catalogKey];
      automatic.disabled = false;
    }).catch(() => { error = 'storage'; }).finally(render);
  }

  globalThis.fpaUpdateSettings = { mount };
})();

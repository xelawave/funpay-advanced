(() => {
  'use strict';

  const translations = {
    ru: {
      groups: 'Группы', newGroup: 'Новая группа', groupName: 'Название группы', create: 'Создать',
      rename: 'Редактировать', renameSave: 'Сохранить', deleteGroup: 'Удалить', cancel: 'Отмена',
      confirmDelete: name => `Удалить группу «${name}»? Лоты останутся на FunPay.`,
      count: n => `Лотов: ${n}`, empty: 'Пустая', hidden: 'Скрыта', listed: 'В продаже',
      partial: 'Часть лотов скрыта', checking: 'Статус не подтверждён',
      noGroups: 'Групп пока нет. Создайте группу, чтобы управлять видимостью её лотов.',
      noGroupLots: 'Добавьте лоты из своего профиля или редактора лота.', openProfile: 'Открыть профиль',
      hideGroup: 'Скрыть', showGroup: 'Вернуть', remove: 'Убрать из группы', more: 'Показать ещё', refresh: 'Обновить статусы',
      active: 'В продаже', paused: 'Скрыт', missing: 'Недоступен', old: 'Требуется обновление',
      load: 'Проверяем статусы лотов…', saving: 'Меняем видимость…', session: 'Войдите в FunPay и обновите страницу.',
      rate: 'FunPay ограничил запросы.', error: 'Не удалось выполнить действие. Попробуйте ещё раз.',
      readFailed: 'Не удалось прочитать данные FunPay.', unavailableEditor: 'Редактор лота недоступен.',
      saveFailed: 'FunPay не подтвердил сохранение.', cooling: seconds => `До следующего запроса — ${seconds} с.`,
      report: 'Отчёт', resume: 'Продолжить или повторить', updated: 'Подтверждён', already: 'Уже в нужном состоянии',
      sent: 'FunPay принял изменение, статус проверяется', unknown: 'Запрос отправлен, результат неизвестен',
      queued: 'Ещё не обработан', failedItem: 'Не выполнен',
      totals: (done, accepted, pending, failed) => `Подтверждено: ${done} · Принято без проверки: ${accepted} · Ожидают: ${pending} · Ошибки: ${failed}`,
      mismatch: 'FunPay показывает прежний статус или лот отсутствует в категории.',
      stage: { category: 'Категория лотов', editor: 'Открытие редактора', save: 'Сохранение лота', verify: 'Проверка статуса' }
    },
    en: {
      groups: 'Groups', newGroup: 'New group', groupName: 'Group name', create: 'Create',
      rename: 'Edit', renameSave: 'Save', deleteGroup: 'Delete', cancel: 'Cancel',
      confirmDelete: name => `Delete “${name}”? The offers will stay on FunPay.`,
      count: n => `Offers: ${n}`, empty: 'Empty', hidden: 'Unlisted', listed: 'Listed',
      partial: 'Some offers unlisted', checking: 'Status unconfirmed',
      noGroups: 'No groups yet. Create a group to manage the visibility of its offers.',
      noGroupLots: 'Add offers from your profile or the offer editor.', openProfile: 'Open profile',
      hideGroup: 'Unlist', showGroup: 'Relist', remove: 'Remove from group', more: 'Show more', refresh: 'Refresh statuses',
      active: 'Listed', paused: 'Unlisted', missing: 'Unavailable', old: 'Needs refresh',
      load: 'Checking offer statuses…', saving: 'Updating visibility…', session: 'Sign in to FunPay and reload the page.',
      rate: 'FunPay is limiting requests.', error: 'Could not complete the action. Please try again.',
      readFailed: 'Could not read the FunPay data.', unavailableEditor: 'The offer editor is unavailable.',
      saveFailed: 'FunPay did not confirm the save.', cooling: seconds => `Next request in ${seconds} s.`,
      report: 'Report', resume: 'Continue or retry', updated: 'Verified', already: 'Already in the requested state',
      sent: 'Accepted by FunPay, awaiting verification', unknown: 'Request sent, outcome unknown',
      queued: 'Not processed yet', failedItem: 'Could not complete',
      totals: (done, accepted, pending, failed) => `Verified: ${done} · Accepted, unverified: ${accepted} · Pending: ${pending} · Failed: ${failed}`,
      mismatch: 'FunPay shows the previous status or the offer is missing from the category.',
      stage: { category: 'Offer category', editor: 'Opening the editor', save: 'Saving the offer', verify: 'Verifying status' }
    },
    uk: {
      groups: 'Групи', newGroup: 'Нова група', groupName: 'Назва групи', create: 'Створити',
      rename: 'Редагувати', renameSave: 'Зберегти', deleteGroup: 'Видалити', cancel: 'Скасувати',
      confirmDelete: name => `Видалити групу «${name}»? Лоти залишаться на FunPay.`,
      count: n => `Лотів: ${n}`, empty: 'Порожня', hidden: 'Прихована', listed: 'У продажу',
      partial: 'Частину лотів приховано', checking: 'Статус не підтверджено',
      noGroups: 'Груп поки немає. Створіть групу, щоб керувати видимістю її лотів.',
      noGroupLots: 'Додайте лоти зі свого профілю або редактора лота.', openProfile: 'Відкрити профіль',
      hideGroup: 'Приховати', showGroup: 'Повернути', remove: 'Прибрати з групи', more: 'Показати ще', refresh: 'Оновити статуси',
      active: 'У продажу', paused: 'Прихований', missing: 'Недоступний', old: 'Потрібне оновлення',
      load: 'Перевіряємо статуси лотів…', saving: 'Змінюємо видимість…', session: 'Увійдіть до FunPay та оновіть сторінку.',
      rate: 'FunPay обмежив запити.', error: 'Не вдалося виконати дію. Спробуйте ще раз.',
      readFailed: 'Не вдалося прочитати дані FunPay.', unavailableEditor: 'Редактор лота недоступний.',
      saveFailed: 'FunPay не підтвердив збереження.', cooling: seconds => `До наступного запиту — ${seconds} с.`,
      report: 'Звіт', resume: 'Продовжити або повторити', updated: 'Підтверджено', already: 'Уже в потрібному стані',
      sent: 'Отримано відповідь FunPay, очікує перевірки', unknown: 'Запит надіслано, результат невідомий',
      queued: 'Ще не оброблено', failedItem: 'Не виконано',
      totals: (done, accepted, pending, failed) => `Підтверджено: ${done} · Прийнято без перевірки: ${accepted} · Очікують: ${pending} · Помилки: ${failed}`,
      mismatch: 'FunPay показує попередній стан або лот відсутній у категорії.',
      stage: { category: 'Категорія лотів', editor: 'Відкриття редактора', save: 'Збереження лота', verify: 'Перевірка стану' }
    }
  };
  const pageSize = 30;
  const categoryLifetime = 60_000;
  const { createClient, accountId, cooldownKey, inventoryUpdate } = globalThis.fpaLotOffers;

  const mounted = new WeakMap();

  function mount(panel, language) {
    if (panel.firstElementChild) {
      mounted.get(panel)?.();
      return;
    }
    const locale = Object.hasOwn(translations, language) ? language : 'en';
    const labels = translations[locale];
    const client = createClient(labels.error);
    const { account } = client;
    if (!account) {
      const notice = document.createElement('p');
      notice.className = 'fpa-setting-help';
      notice.textContent = labels.session;
      panel.append(notice);
      return;
    }

    const groupForm = (action, submit) => `
      <form class="fpa-settings-row fpa-lv-toolbar" data-lv-${action} hidden>
        <label>${labels.groupName}<input class="form-control" name="name" maxlength="80" required></label>
        <div class="fpa-lv-actions">
          <button class="btn btn-primary" type="submit">${submit}</button>
          <button class="btn btn-link" type="button" data-lv-action="cancel">${labels.cancel}</button>
        </div>
      </form>`;
    panel.innerHTML = `
      <section class="fpa-settings-card" aria-label="${labels.groups}">
        <div class="fpa-card-item fpa-settings-row fpa-lv-toolbar">
          <button class="btn btn-primary" type="button" data-lv-action="new" aria-expanded="false" aria-controls="fpa-lv-new-group">${labels.newGroup}</button>
          <button class="btn btn-default" type="button" data-lv-action="refresh">${labels.refresh}</button>
        </div>
        ${groupForm('create', labels.create)}
        <div class="fpa-card-item fpa-settings-row fpa-lv-status-row">
          <span class="fpa-setting-help fpa-lv-status" role="status" data-lv-status></span>
          <span class="fpa-setting-help fpa-lv-status" data-lv-cooldown></span>
        </div>
        <details class="fpa-card-item fpa-lv-report" data-lv-report hidden>
          <summary>${labels.report} <span data-lv-report-group data-fpa-private="lotDetails"></span> <span class="fpa-setting-help" role="status" data-lv-totals></span></summary>
          <button class="btn btn-default" type="button" data-lv-action="resume">${labels.resume}</button>
          <ul class="fpa-lv-list" data-lv-report-list></ul>
        </details>
        <p class="fpa-card-item fpa-settings-row fpa-setting-help" data-lv-empty hidden>${labels.noGroups}</p>
        <ul class="fpa-card-item fpa-lv-list" data-lv-groups></ul>
      </section>`;

    const find = key => panel.querySelector(`[data-lv-${key}]`);
    const create = find('create');
    create.id = 'fpa-lv-new-group';
    const groupList = find('groups');
    const status = find('status');
    const newGroup = panel.querySelector('[data-lv-action="new"]');
    const refreshButton = panel.querySelector('[data-lv-action="refresh"]');
    const resume = panel.querySelector('[data-lv-action="resume"]');
    const rows = new Map();
    const inventory = new Map();
    const key = `fpaLotGroups:${account}`;
    const inventoryKey = `fpaLotInventory:${account}`;
    const limitKey = cooldownKey(account);
    const prefix = location.pathname.match(/^\/[a-z]{2}(?=\/)/i)?.[0] ?? '';
    let state = { revision: 0, groups: [], nodes: [] };
    let busy = false;
    let loaded = false;
    let editForm;
    let cooldown = 0;
    let cooldownTimer;
    let report;

    function feedback(message = '', error = false) {
      status.textContent = message;
      status.toggleAttribute('data-error', error);
    }

    function failure(error, context = error.context, stage = error.stage) {
      if (error.retryAt) cooldown = Math.max(cooldown, error.retryAt);
      const message = {
        load: stage === 'editor' ? labels.unavailableEditor : labels.readFailed,
        save: labels.saveFailed, rate: labels.rate, session: labels.session, unknown: stage === 'save' ? '' : labels.error
      }[error.code] ?? labels.error;
      return [labels.stage[stage], context, message].filter(Boolean).join(' · ');
    }

    function acceptInventory(snapshot) {
      for (const [node, entry] of Object.entries(snapshot?.categories ?? {})) {
        const previous = inventory.get(node);
        const invalidatedAt = Math.max(entry.invalidatedAt ?? 0, previous?.invalidatedAt ?? 0);
        if (Array.isArray(entry.offers) && (entry.checkedAt > (previous?.checkedAt ?? 0) || !previous)) {
          const offers = new Map(entry.offers.map(lot => [lot.id, lot]));
          inventory.set(node, {
            ...entry, invalidatedAt, offers, stale: invalidatedAt >= entry.checkedAt
          });
        } else if (!previous) {
          inventory.set(node, { offers: new Map(), stale: true, checkedAt: 0, invalidatedAt });
        } else if (invalidatedAt >= previous.checkedAt) {
          previous.stale = true;
          previous.invalidatedAt = invalidatedAt;
        }
      }
    }

    function checkAccount() {
      if (accountId(document) !== account) throw Object.assign(new Error(labels.session), { code: 'session' });
    }

    function accept(next) {
      if (next?.revision >= state.revision) state = next;
    }

    async function store(action, fields = {}) {
      const result = await chrome.runtime.sendMessage({ type: 'fpa-lot-groups', account, action, ...fields });
      if (!result?.ok && !result?.conflict) throw new Error(labels.error);
      accept(result.state);
      return result;
    }

    async function update(change) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const next = change(state);
        const result = await store('save', { revision: state.revision, state: next });
        if (result.ok) return;
      }
      throw new Error(labels.error);
    }

    function updateGroup(id, change) {
      return update(current => {
        if (!current.groups.some(group => group.id === id)) throw new Error(labels.error);
        return { ...current, groups: current.groups.map(group => group.id === id ? change(group) : group) };
      });
    }

    const getLot = ref => inventory.get(ref.node)?.offers.get(ref.id);

    function groupLots(group) {
      return group.lots.map(ref => ({
        ...(getLot(ref) ?? { ...ref, name: `#${ref.id}` }),
        stale: inventory.get(ref.node)?.stale ?? false
      }));
    }

    function groupStatus(lots) {
      if (!lots.length) return 'empty';
      if (lots.some(lot => lot.stale || lot.active === undefined)) return 'checking';
      if (lots.every(lot => lot.active)) return 'listed';
      if (lots.every(lot => !lot.active)) return 'hidden';
      return 'partial';
    }

    function syncControls() {
      const locked = cooldown > Date.now();
      for (const control of panel.querySelectorAll('button, input')) {
        const { lvAction: action } = control.dataset;
        if (action === 'toggle' || action === 'more' || action === 'cancel') continue;
        control.disabled = busy || (locked && ['hide', 'show', 'refresh', 'resume'].includes(action));
      }
    }

    function updateCooldown() {
      clearTimeout(cooldownTimer);
      const remaining = cooldown - Date.now();
      find('cooldown').textContent = remaining > 0 ? labels.cooling(Math.ceil(remaining / 1000)) : '';
      if (remaining > 0) {
        cooldownTimer = setTimeout(() => {
          updateCooldown();
          syncControls();
        }, Math.min(1000, remaining));
      }
    }

    function offerRow(lot) {
      const item = document.createElement('li');
      item.className = 'fpa-settings-row fpa-lv-offer';
      item.dataset.lotId = lot.id;
      const detail = document.createElement('div');
      detail.className = 'fpa-lv-detail';
      const name = document.createElement(lot.active === undefined ? 'span' : 'a');
      name.className = 'fpa-setting-title';
      name.dataset.fpaPrivate = 'lotDetails';
      name.textContent = lot.name;
      if (name instanceof HTMLAnchorElement) {
        name.href = client.editUrl('offer', lot.id).href;
        name.target = '_blank';
        name.rel = 'noopener';
      }
      const caption = document.createElement('div');
      caption.className = 'fpa-lv-meta fpa-setting-help';
      if (lot.price) {
        const price = document.createElement('span');
        price.dataset.fpaPrivate = 'money';
        price.textContent = lot.price;
        caption.append(price);
      }
      const state = document.createElement('span');
      state.className = 'order-status';
      state.textContent = lot.stale ? labels.old : lot.active === undefined ? labels.missing : lot.active ? labels.active : labels.paused;
      caption.append(state);
      detail.append(name, caption);
      const remove = document.createElement('button');
      remove.className = 'btn btn-link';
      remove.type = 'button';
      remove.textContent = labels.remove;
      remove.dataset.lvAction = 'remove';
      item.append(detail, remove);
      return item;
    }

    function makeGroupRow(id) {
      const row = document.createElement('li');
      const title = `fpa-lv-name-${id}`;
      const content = `fpa-lv-offers-${id}`;
      row.dataset.lvGroup = id;
      row.innerHTML = `
        <div class="fpa-settings-row fpa-lv-group-row">
          <button class="fpa-lv-toggle" type="button" data-lv-action="toggle" aria-controls="${content}" aria-expanded="false">
            <span class="fpa-setting-title" id="${title}" data-lv-name data-fpa-private="lotDetails"></span>
            <span class="fpa-lv-meta fpa-setting-help">
              <span data-lv-count></span><span data-lv-state></span>
            </span>
          </button>
          <div class="fpa-lv-actions" role="group" aria-labelledby="${title}">
            <div class="fpa-lv-actions" data-lv-visibility-actions>
              <button class="btn btn-default" type="button" data-lv-action="hide">${labels.hideGroup}</button>
              <button class="btn btn-default" type="button" data-lv-action="show">${labels.showGroup}</button>
            </div>
            <div class="fpa-lv-actions">
              <button class="btn btn-link" type="button" data-lv-action="edit" aria-controls="fpa-lv-rename-${id}" aria-expanded="false">${labels.rename}</button>
              <button class="btn btn-link text-danger" type="button" data-lv-action="delete">${labels.deleteGroup}</button>
            </div>
          </div>
        </div>
        ${groupForm('rename', labels.renameSave)}
        <div class="fpa-lv-members" id="${content}" hidden>
          <p class="fpa-settings-row fpa-setting-help fpa-lv-empty" hidden>${labels.noGroupLots} <a href="${prefix}/users/${account}/">${labels.openProfile}</a></p>
          <ul class="fpa-lv-list"></ul>
          <button class="btn btn-link fpa-lv-more" type="button" data-lv-action="more">${labels.more}</button>
        </div>`;
      const action = name => row.querySelector(`[data-lv-action="${name}"]`);
      const records = {
        row,
        toggle: action('toggle'),
        rename: action('edit'),
        editor: row.querySelector('[data-lv-rename]'),
        visibilityActions: row.querySelector('[data-lv-visibility-actions]'),
        hide: action('hide'),
        show: action('show'),
        members: row.querySelector('.fpa-lv-members'),
        list: row.querySelector('.fpa-lv-list'),
        more: action('more'),
        limit: pageSize
      };
      records.editor.id = `fpa-lv-rename-${id}`;
      rows.set(id, records);
      groupList.append(row);
      return records;
    }

    function renderMembers(record, lots) {
      if (record.members.hidden) return;
      record.members.querySelector('.fpa-lv-empty').hidden = Boolean(lots.length);
      record.list.replaceChildren(...lots.slice(0, record.limit).map(offerRow));
      record.more.hidden = lots.length <= record.limit;
    }

    function render() {
      const groupIds = new Set(state.groups.map(group => group.id));
      for (const [id, record] of rows) {
        if (groupIds.has(id)) continue;
        if (editForm === record.editor) editForm = undefined;
        record.row.remove();
        rows.delete(id);
      }
      for (const group of state.groups) {
        const record = rows.get(group.id) ?? makeGroupRow(group.id);
        const lots = groupLots(group);
        const status = groupStatus(lots);
        record.row.dataset.state = status;
        record.row.querySelector('[data-lv-name]').textContent = group.name;
        record.row.querySelector('[data-lv-count]').textContent = labels.count(lots.length);
        record.row.querySelector('[data-lv-state]').textContent = labels[status];
        record.visibilityActions.hidden = status === 'empty';
        record.hide.hidden = status === 'empty' || status === 'hidden';
        record.show.hidden = status === 'empty' || status === 'listed';
        renderMembers(record, lots);
      }
      find('empty').hidden = !loaded || Boolean(state.groups.length);
      refreshButton.hidden = !state.groups.some(group => group.lots.length);
      renderReport();
      syncControls();
      updateCooldown();
    }

    async function run(work, start = '') {
      if (busy) return;
      busy = true;
      feedback(start);
      const focused = document.activeElement;
      const group = focused?.closest('[data-lv-group]')?.dataset.lvGroup;
      syncControls();
      try {
        checkAccount();
        await work();
      } catch (error) {
        if (error.code === 'session' && accountId(document) !== account) {
          inventory.clear();
          state = { revision: 0, groups: [], nodes: [] };
          report = undefined;
        }
        feedback(failure(error), true);
      } finally {
        busy = false;
        render();
        const inside = panel.contains(focused);
        if (panel.getClientRects().length && document.activeElement === document.body && (inside || group)) {
          const target = inside && !focused.disabled && focused.getClientRects().length
            ? focused : rows.get(group)?.toggle ?? newGroup;
          target.focus({ preventScroll: true });
        }
      }
    }

    async function readCategory(node) {
      checkAccount();
      try {
        const result = await client.readCategory(node, true);
        const name = inventory.get(node)?.name || result.name;
        const category = { name, offers: [...result.offers.values()], checkedAt: result.checkedAt };
        const reply = await inventoryUpdate(account, { node, ...category });
        acceptInventory(reply?.snapshot);
        acceptInventory({ categories: { [node]: category } });
      } catch (error) {
        const entry = inventory.get(node);
        if (entry) entry.stale = true;
        if (error.stage === undefined) error.stage = 'category';
        error.context = entry?.name || `#${node}`;
        throw error;
      }
    }

    function beforeRetry(error) {
      return error.code === 'rate' || error.code === 'session';
    }

    function refresh(force = false) {
      if (busy || !loaded || cooldown > Date.now() || !panel.getClientRects().length) return;
      const nodes = [...new Set(state.groups.flatMap(group => group.lots.map(lot => lot.node)))].filter(node => {
        const entry = inventory.get(node);
        return force || !entry?.checkedAt || entry.stale || Date.now() - entry.checkedAt >= categoryLifetime;
      });
      if (!nodes.length) return;
      return run(async () => {
        const warnings = [];
        for (const [index, node] of nodes.entries()) {
          feedback(`${labels.load} ${index + 1}/${nodes.length}`);
          try {
            await readCategory(node);
          } catch (error) {
            if (beforeRetry(error)) throw error;
            warnings.push(failure(error));
          }
        }
        feedback(warnings.join(' '), Boolean(warnings.length));
      }, labels.load);
    }

    const confirmed = item => item.state === 'updated' || item.state === 'already';
    const needsVerification = item => item.state === 'sent' || item.state === 'unknown';

    function renderReport() {
      const group = state.groups.find(group => group.id === report?.groupId);
      find('report').hidden = !group;
      if (!group) {
        report = undefined;
        return;
      }
      find('report-group').textContent = group.name;
      const done = report.items.filter(confirmed).length;
      const failed = report.items.filter(item => item.state === 'failedItem').length;
      const accepted = report.items.filter(item => item.state === 'sent').length;
      find('totals').textContent = labels.totals(done, accepted, report.items.length - done - accepted - failed, failed);
      resume.hidden = done === report.items.length;
      find('report-list').replaceChildren(...report.items.map(item => {
        const row = document.createElement('li');
        row.className = 'fpa-settings-row fpa-lv-report-item';
        const title = document.createElement('span');
        title.dataset.fpaPrivate = 'lotDetails';
        title.textContent = item.lot.name;
        const state = document.createElement('span');
        state.className = 'fpa-setting-help';
        state.textContent = [labels[item.state], item.note].filter(Boolean).join(' · ');
        row.dataset.lotResult = item.state;
        row.append(title, state);
        return row;
      }));
    }

    async function verifyBatch(batch) {
      const byNode = new Map();
      for (const item of batch.items.filter(needsVerification)) {
        if (!byNode.has(item.lot.node)) byNode.set(item.lot.node, []);
        byNode.get(item.lot.node).push(item);
      }
      for (const [node, entries] of byNode) {
        try {
          await readCategory(node);
          for (const item of entries) {
            if (inventory.get(node)?.stale) {
              item.note = labels.old;
              continue;
            }
            item.state = getLot(item.lot)?.active === batch.active ? 'updated' : 'failedItem';
            item.note = item.state === 'failedItem' ? labels.mismatch : '';
          }
        } catch (error) {
          const note = failure(error, error.context, 'verify');
          for (const item of entries) item.note = note;
          if (beforeRetry(error)) return note;
        }
      }
      return '';
    }

    async function invalidate(node) {
      const invalidatedAt = Date.now();
      const entry = inventory.get(node);
      if (entry) Object.assign(entry, { stale: true, invalidatedAt });
      await inventoryUpdate(account, { node, invalidatedAt });
    }

    function processBatch(batch, continuing) {
      return run(async () => {
        const toChange = batch.items.filter(item => !confirmed(item) && !needsVerification(item));
        let warning = continuing ? await verifyBatch(batch) : '';
        const invalidated = new Set();
        for (const [index, item] of toChange.entries()) {
          if (warning) break;
          const { lot } = item;
          feedback(`${labels.saving} ${index + 1}/${toChange.length}`);
          try {
            checkAccount();
            item.state = await client.setOfferActive(lot.id, lot.node, batch.active) ? 'sent' : 'already';
            item.note = '';
            if (item.state === 'already') {
              const known = getLot(lot);
              if (known) known.active = batch.active;
            }
          } catch (error) {
            item.note = failure(error);
            item.state = error.code === 'unknown' ? 'unknown' : beforeRetry(error) ? 'queued' : 'failedItem';
            if (beforeRetry(error)) warning = item.note;
          }
          if (needsVerification(item) && !invalidated.has(lot.node)) {
            invalidated.add(lot.node);
            await invalidate(lot.node);
          }
        }
        for (const node of invalidated) await invalidate(node);
        if (!warning) warning = await verifyBatch(batch);
        feedback(warning, Boolean(warning));
      }, labels.saving);
    }

    function changeVisibility(group, active) {
      if (busy || cooldown > Date.now() || !group.lots.length) return;
      report = { groupId: group.id, active, items: groupLots(group).map(lot => ({ lot, state: 'queued' })) };
      find('report').open = false;
      processBatch(report, false);
    }

    function closeEditor() {
      if (!editForm) return;
      const id = editForm.closest('[data-lv-group]')?.dataset.lvGroup;
      const toggle = id ? rows.get(id)?.rename : newGroup;
      toggle?.setAttribute('aria-expanded', 'false');
      editForm.hidden = true;
      editForm = undefined;
      return toggle;
    }

    function toggleEditor(form, toggle, name = '') {
      const wasOpen = editForm === form;
      closeEditor();
      if (wasOpen) return;
      editForm = form;
      form.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      const input = form.elements.name;
      input.value = name;
      input.focus();
      input.select();
    }

    panel.addEventListener('submit', async event => {
      if (!event.target.matches('[data-lv-create], [data-lv-rename]')) return;
      event.preventDefault();
      const form = event.target;
      const name = form.elements.name.value.trim();
      if (!event.isTrusted || busy || !name || form !== editForm) return;
      const id = form.closest('[data-lv-group]')?.dataset.lvGroup;
      await run(async () => {
        if (id) {
          await updateGroup(id, group => ({ ...group, name }));
        } else {
          const group = { id: crypto.randomUUID(), name, lots: [] };
          await update(current => ({ ...current, groups: [...current.groups, group] }));
        }
        closeEditor();
      });
    });

    panel.addEventListener('click', event => {
      const button = event.target.closest('button[data-lv-action]');
      if (!event.isTrusted || !button || button.disabled) return;
      const id = button.closest('[data-lv-group]')?.dataset.lvGroup;
      const group = state.groups.find(group => group.id === id);
      const record = rows.get(id);
      switch (button.dataset.lvAction) {
        case 'toggle':
          record.members.hidden = !record.members.hidden;
          record.toggle.setAttribute('aria-expanded', String(!record.members.hidden));
          if (record.members.hidden) record.list.replaceChildren();
          else {
            renderMembers(record, groupLots(group));
            syncControls();
          }
          break;
        case 'more':
          record.limit += pageSize;
          renderMembers(record, groupLots(group));
          syncControls();
          if (record.more.hidden) record.toggle.focus({ preventScroll: true });
          break;
        case 'new':
          toggleEditor(create, newGroup);
          break;
        case 'edit':
          toggleEditor(record.editor, record.rename, group.name);
          break;
        case 'cancel':
          closeEditor()?.focus();
          break;
        case 'delete':
          if (window.confirm(labels.confirmDelete(group.name))) {
            run(() => update(current => ({ ...current, groups: current.groups.filter(entry => entry.id !== id) })));
          }
          break;
        case 'hide':
        case 'show':
          changeVisibility(group, button.dataset.lvAction === 'show');
          break;
        case 'remove': {
          const lotId = button.closest('[data-lot-id]').dataset.lotId;
          run(() => updateGroup(id, entry => ({ ...entry, lots: entry.lots.filter(lot => lot.id !== lotId) })));
          break;
        }
        case 'refresh':
          refresh(true);
          break;
        case 'resume':
          if (report && cooldown <= Date.now()) processBatch(report, true);
          break;
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || accountId(document) !== account) return;
      if (changes[key]) accept(changes[key].newValue);
      if (changes[inventoryKey]) acceptInventory(changes[inventoryKey].newValue);
      if (changes[limitKey]) cooldown = Math.max(cooldown, changes[limitKey].newValue ?? 0);
      if (busy) return;
      if (changes[key] || changes[inventoryKey]) render();
      if (changes[key]) refresh();
      if (changes[limitKey]) {
        syncControls();
        updateCooldown();
      }
    });

    mounted.set(panel, () => refresh());
    window.addEventListener('focus', () => refresh());
    run(async () => {
      const stored = await chrome.storage.local.get([inventoryKey, limitKey]);
      acceptInventory(stored[inventoryKey]);
      cooldown = Math.max(cooldown, stored[limitKey] ?? 0);
      await store('read');
      loaded = true;
    }).then(() => refresh());
  }

  globalThis.fpaLotVisibility = { mount };
})();

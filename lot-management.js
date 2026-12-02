(() => {
  'use strict';

  const page = location.pathname.match(/^(\/(?:[a-z]{2}\/)?lots\/)(?:offerEdit|(\d+)\/trade)\/?$/i);
  if (!page || !document.querySelector('#content, .modal-offer-editor')) return;

  const tradeNode = page[2];
  const { inputAmount, readCurrency, formCurrency, sellerValue } = globalThis.fpaLotPrices;
  const formSelector = 'form.form-offer-editor';
  const locale = document.documentElement.lang.toLowerCase().split('-')[0];
  const translations = {
    ru: {
      duplicate: 'Дублировать', remove: 'Удалить',
      pause: 'Снять с продажи', resume: 'Вернуть в продажу',
      pausing: 'Снимаем с продажи…', resuming: 'Возвращаем в продажу…',
      paused: count => `Снято с продажи — ${count}.`, resumed: count => `Возвращено в продажу — ${count}.`,
      saleFailed: 'Не удалось изменить статус', unverified: 'Не удалось проверить статус лотов. Обновите страницу.',
      confirmDelete: count => `Удалить выбранные лоты (${count})? Отменить удаление нельзя.`,
      deleted: count => `Удалено лотов — ${count}.`, failed: 'Не удалось удалить',
      drafts: (opened, total) => `Открыто черновиков — ${opened} из ${total}.`,
      copied: 'Данные скопированы в новый лот. Проверьте черновик перед сохранением.',
      copyError: 'Не удалось заполнить копию лота.', copyChanged: 'В черновике уже есть ваши изменения. Копирование отменено.',
      changeOne: 'Изменить цену', save: 'Сохранить цену', cancel: 'Отменить', reading: 'Загружаем лот…',
      writing: 'Сохраняем цену…', removing: 'Удаляем лоты…', invalid: 'Введите цену больше нуля.',
      unavailable: 'Цена или валюта недоступна.', error: 'FunPay не подтвердил изменение.',
      changed: 'Цена изменилась на FunPay. Проверьте новое значение.'
    },
    en: {
      duplicate: 'Duplicate', remove: 'Delete',
      pause: 'Unlist', resume: 'Relist',
      pausing: 'Unlisting offers…', resuming: 'Relisting offers…',
      paused: count => `Offers unlisted — ${count}.`, resumed: count => `Offers relisted — ${count}.`,
      saleFailed: 'Could not change the status', unverified: 'Could not verify offer status. Reload the page.',
      confirmDelete: count => `Delete the selected offers (${count})? This action is permanent.`,
      deleted: count => `Offers deleted — ${count}.`, failed: 'Could not delete',
      drafts: (opened, total) => `Drafts opened — ${opened} of ${total}.`,
      copied: 'The new draft is filled in. Review it before saving.',
      copyError: 'Could not fill in the offer copy.', copyChanged: 'Copy cancelled because the draft has your edits.',
      changeOne: 'Change price', save: 'Save price', cancel: 'Cancel', reading: 'Loading offer…',
      writing: 'Saving price…', removing: 'Deleting offers…', invalid: 'Enter a price greater than zero.',
      unavailable: 'Price or currency unavailable.', error: 'FunPay did not confirm the change.',
      changed: 'The price changed on FunPay. Review the new value.'
    },
    uk: {
      duplicate: 'Дублювати', remove: 'Видалити',
      pause: 'Зняти з продажу', resume: 'Повернути в продаж',
      pausing: 'Знімаємо з продажу…', resuming: 'Повертаємо в продаж…',
      paused: count => `Знято з продажу — ${count}.`, resumed: count => `Повернено в продаж — ${count}.`,
      saleFailed: 'Не вдалося змінити статус', unverified: 'Не вдалося перевірити статус лотів. Оновіть сторінку.',
      confirmDelete: count => `Видалити вибрані лоти (${count})? Видалення не можна скасувати.`,
      deleted: count => `Видалено лотів — ${count}.`, failed: 'Не вдалося видалити',
      drafts: (opened, total) => `Відкрито чернеток — ${opened} з ${total}.`,
      copied: 'Дані скопійовано в новий лот. Перевірте чернетку перед збереженням.',
      copyError: 'Не вдалося заповнити копію лота.', copyChanged: 'Копіювання скасовано через ваші зміни в чернетці.',
      changeOne: 'Змінити ціну', save: 'Зберегти ціну', cancel: 'Скасувати', reading: 'Завантажуємо лот…',
      writing: 'Зберігаємо ціну…', removing: 'Видаляємо лоти…', invalid: 'Введіть ціну понад нуль.',
      unavailable: 'Ціна або валюта недоступна.', error: 'FunPay не підтвердив зміну.',
      changed: 'Ціна змінилася на FunPay. Перевірте нове значення.'
    }
  };
  const language = Object.hasOwn(translations, locale) ? locale : 'en';
  const labels = translations[language];
  const money = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 8, useGrouping: false });
  const mountedEditors = new WeakSet();
  const { offerId, isListed, createClient, inventoryUpdate } = globalThis.fpaLotOffers;
  const { account, readEditor, postOffer, offerPayload, withOfferLock, setOfferActive, readCategory, parseCategory } = createClient(labels.error);
  const { offerCheckbox, categoryCheckbox, selectionArea, protectRow, syncChecked,
    selectAllLabel, selectedLabel, offerGroupsLabel, createPicker } = globalThis.fpaLotGroupControls;

  function publishCategory({ name, offers, checkedAt }) {
    if (account) return inventoryUpdate(account, { node: tradeNode, name, offers: [...offers.values()], checkedAt });
  }

  function invalidateCategory(node = tradeNode) {
    if (account && node) return inventoryUpdate(account, { node, invalidatedAt: Date.now() });
  }

  function control(form, name) {
    return form.elements.namedItem(name);
  }

  function copyField(field, source) {
    const values = source.getAll(field.name);
    if (field.matches(':disabled, [readonly]')) return;
    if (field.type === 'checkbox' || field.type === 'radio') {
      field.checked = values.includes(field.value);
    } else if (field instanceof HTMLSelectElement) {
      if (![...field.options].some(option => values.includes(option.value))) return;
      for (const option of field.options) option.selected = values.includes(option.value);
    } else {
      if (!values.length) return;
      field.value = values[0];
    }
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function fillDraft(form, id, node) {
    const feedback = document.createElement('p');
    feedback.className = 'text-muted';
    feedback.setAttribute('role', 'status');
    feedback.textContent = labels.reading;
    form.prepend(feedback);
    let edited = false;
    const listeners = new AbortController();
    const markEdited = event => { if (event.isTrusted) edited = true; };
    form.addEventListener('input', markEdited, { signal: listeners.signal });
    form.addEventListener('change', markEdited, { signal: listeners.signal });

    try {
      const sourceForm = await readEditor(id, node);
      if (edited) {
        feedback.textContent = labels.copyChanged;
        return;
      }
      const source = new FormData(sourceForm);
      for (const field of form.elements) {
        if (!field.name || !field.matches('input, select, textarea') || field.matches('[type=file], [type=hidden]')) continue;
        if (control(sourceForm, field.name)
          && (field.name === 'price' || field.name === 'deactivate_after_sale' || /^fields\[(?!images\])/.test(field.name))) {
          copyField(field, source);
        }
      }
      const active = control(form, 'active');
      if (active?.type === 'checkbox' && active.checked) {
        active.checked = false;
        active.dispatchEvent(new Event('change', { bubbles: true }));
      }
      history.replaceState(history.state, '', location.pathname + location.search);
      feedback.textContent = labels.copied;
    } catch {
      feedback.textContent = labels.copyError;
    } finally {
      listeners.abort();
    }
  }

  function mountEditor(form) {
    if (tradeNode || mountedEditors.has(form) || offerId(control(form, 'offer_id')?.value)) return;
    const node = offerId(control(form, 'node_id')?.value);
    const source = location.hash.match(/^#fpa-copy-([1-9]\d*)$/)?.[1];
    if (!source || !node || new URLSearchParams(location.search).get('node') !== node) return;
    mountedEditors.add(form);
    fillDraft(form, source, node);
  }

  function readLotPrice(form, currencyFallback) {
    const seller = control(form, 'price');
    const price = seller instanceof HTMLInputElement && !seller.matches(':disabled, [readonly]') ? inputAmount(seller.value) : null;
    const currency = seller instanceof HTMLInputElement
      ? formCurrency(seller, seller.closest('.form-group') ?? form) || currencyFallback : '';
    if (!price || !currency) throw new Error(labels.unavailable);
    return { seller, price, currency };
  }

  async function savePrice(form, id, value) {
    const body = offerPayload(form, id);
    body.set('price', value);
    try {
      await postOffer(body);
    } catch (error) {
      if (error.code === 'unknown') await invalidateCategory(offerId(control(form, 'node_id')?.value));
      throw error;
    }
    await invalidateCategory(offerId(control(form, 'node_id')?.value));
  }

  async function deleteOffer(id) {
    const form = await readEditor(id, tradeNode);
    const csrf = control(form, 'csrf_token')?.value;
    if (!csrf) throw new Error(labels.error);
    try {
      await postOffer(new URLSearchParams({ offer_id: id, node_id: tradeNode, csrf_token: csrf, deleted: '1' }));
    } catch (error) {
      if (error.code === 'unknown') await invalidateCategory();
      throw error;
    }
    await invalidateCategory();
  }

  const lots = new Map();
  let toolbar;
  let actions;
  let toolbarStatus;
  let busy = false;
  let selectAll;
  let selectAllArea;
  let selectAllFallback;
  let tradeList;
  let countLabel;
  let editorPicker;
  let editorGroups;
  let editorBadges;
  let editorLot;

  function selectedLots() {
    const selected = new Map();
    for (const lot of lots.values()) {
      if (lot.row.isConnected && lot.checkbox.checked) selected.set(lot.id, lot);
    }
    return [...selected.values()];
  }

  function syncToolbar() {
    if (!toolbar) return;
    const selected = selectedLots();
    const available = [...lots.values()].filter(lot => lot.row.isConnected);
    syncChecked(selectAll, available.filter(lot => lot.checkbox.checked).length, available.length);
    selectAll.disabled = busy || !available.length;
    selectAllArea.hidden = !available.length;
    selectAllFallback.hidden = !available.length || selectAllArea.parentElement !== selectAllFallback;
    for (const lot of available) lot.checkbox.disabled = busy;
    actions.hidden = !selected.length;
    countLabel.textContent = selectedLabel(selected.length);
    toolbar.hidden = !selected.length && !toolbarStatus.textContent;
    for (const button of actions.querySelectorAll('button')) {
      const desiredStatus = button.dataset.saleActive;
      button.disabled = busy || (desiredStatus !== undefined
        && !selected.some(lot => isListed(lot.row) !== (desiredStatus === 'true')));
    }
  }

  function setBusy(value) {
    busy = value;
    syncToolbar();
  }

  function mountPriceEditor(price, lot) {
    if (!price) return;
    const display = document.createElement('span');
    const controls = '.auto-dlv-icon, [data-action], a, button, input';
    for (const child of [...price.childNodes]) {
      if (child instanceof Element && (child.matches(controls) || child.querySelector(controls))) continue;
      display.append(child);
    }
    price.prepend(display);
    if (!display.textContent.trim()) return;

    display.className = 'fpa-lot-price-trigger';
    display.setAttribute('role', 'button');
    display.setAttribute('aria-label', `${labels.changeOne} · ${lot.name}`);
    display.tabIndex = 0;

    const editor = document.createElement('span');
    editor.className = 'fpa-lot-inline-editor';
    editor.hidden = true;
    editor.innerHTML = `
      <span class="fpa-lot-inline-controls">
        <span class="fpa-lot-inline-field">
          <input type="text" inputmode="decimal" autocomplete="off">
          <span class="unit fpa-lot-inline-unit"></span>
        </span>
        <span class="fpa-lot-inline-actions">
          <button type="button">✓</button>
          <button type="button">×</button>
        </span>
      </span>
      <span class="fpa-lot-inline-status" role="status" hidden></span>`;
    display.after(editor);
    const input = editor.querySelector('input');
    const currencyLabel = editor.querySelector('.fpa-lot-inline-unit');
    const [save, cancel] = editor.querySelectorAll('button');
    const status = editor.querySelector('[role=status]');
    input.setAttribute('aria-label', `${labels.changeOne} · ${lot.name}`);
    save.title = labels.save;
    save.setAttribute('aria-label', labels.save);
    cancel.title = labels.cancel;
    cancel.setAttribute('aria-label', labels.cancel);
    let initialPrice = null;
    let saving = false;

    function showStatus(message, error = false) {
      status.textContent = message;
      status.classList.toggle('text-danger', error);
      status.hidden = !message;
      input.setAttribute('aria-invalid', String(error));
    }

    function writePrice(value, currency) {
      const unit = display.querySelector('.unit') ?? document.createElement('span');
      unit.classList.add('unit');
      unit.textContent = currency;
      display.replaceChildren(`${money.format(Number(value))} `, unit);
      price.dataset.s = value;
      lot.currency = currency;
      currencyLabel.textContent = currency;
    }

    function openEditor() {
      if (busy || !editor.hidden) return;
      const value = price.dataset.s?.trim()
        || display.textContent.match(/^\s*([\d.,\s]*\d)/)?.[1].replace(/\s/g, '') || '';
      initialPrice = inputAmount(value);
      input.value = initialPrice === null ? '' : value;
      currencyLabel.textContent = lot.currency;
      display.hidden = true;
      editor.hidden = false;
      lot.row.classList.add('fpa-lot-price-editing');
      showStatus('');
      input.focus();
      input.select();
    }

    function closeEditor() {
      editor.hidden = true;
      display.hidden = false;
      lot.row.classList.remove('fpa-lot-price-editing');
      if (lot.row.isConnected) display.focus();
    }

    async function commitPrice(amount) {
      const form = await readEditor(lot.id, tradeNode);
      const current = readLotPrice(form, lot.currency);
      if ((initialPrice !== null && current.price !== initialPrice)
        || (lot.currency && current.currency !== lot.currency)) {
        const actual = current.seller.value.replace(',', '.');
        writePrice(actual, current.currency);
        initialPrice = current.price;
        input.value = actual;
        showStatus(labels.changed, true);
        return;
      }
      const precision = input.value.trim().split(/[.,]/)[1]?.length ?? 0;
      const next = sellerValue(current.seller, amount, 1, precision);
      if (inputAmount(next) !== amount) throw new Error(labels.invalid);
      if (current.price !== amount) await savePrice(form, lot.id, next);
      writePrice(next, current.currency);
      closeEditor();
    }

    async function saveInline(event) {
      if (!event.isTrusted) return;
      if (busy || saving || editor.hidden) return;
      const amount = inputAmount(input.value);
      if (amount === null) {
        showStatus(labels.invalid, true);
        input.focus();
        return;
      }
      if (amount === initialPrice) {
        closeEditor();
        return;
      }

      saving = true;
      setBusy(true);
      input.disabled = save.disabled = cancel.disabled = true;
      showStatus(labels.writing);
      try {
        await withOfferLock(lot.id, () => commitPrice(amount));
      } catch (error) {
        showStatus(error.message, true);
      } finally {
        saving = false;
        input.disabled = save.disabled = cancel.disabled = false;
        setBusy(false);
        if (!editor.hidden) {
          input.focus();
          input.select();
        }
      }
    }

    display.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      openEditor();
    });
    display.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      openEditor();
    });
    editor.addEventListener('click', event => {
      event.stopPropagation();
      if (event.target !== input) event.preventDefault();
    });
    editor.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!saving) closeEditor();
      } else if (event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        saveInline(event);
      }
    });
    save.addEventListener('click', saveInline);
    cancel.addEventListener('click', () => { if (!saving) closeEditor(); });
  }

  async function duplicateSelected() {
    const ids = selectedLots().map(lot => lot.id);
    if (busy || !ids.length) return;
    setBusy(true);
    try {
      const result = await chrome.runtime.sendMessage({ type: 'fpa-open-lot-drafts', ids });
      toolbarStatus.textContent = labels.drafts(result?.opened ?? 0, ids.length);
    } catch {
      toolbarStatus.textContent = labels.drafts(0, ids.length);
    } finally {
      setBusy(false);
    }
  }

  async function deleteSelected() {
    const selected = selectedLots();
    if (busy || !selected.length || !window.confirm(labels.confirmDelete(selected.length))) return;
    const failures = [];
    let deleted = 0;
    setBusy(true);
    try {
      for (const [index, lot] of selected.entries()) {
        toolbarStatus.textContent = `${labels.removing} ${index + 1}/${selected.length}`;
        try {
          await withOfferLock(lot.id, () => deleteOffer(lot.id));
          for (const entry of lots.values()) {
            if (entry.id === lot.id) entry.row.remove();
          }
          deleted += 1;
        } catch (error) {
          if (error.code === 'rate' || error.code === 'session') {
            failures.push(...selected.slice(index).map(entry => entry.name));
            break;
          }
          failures.push(lot.name);
        }
      }
      toolbarStatus.textContent = labels.deleted(deleted)
        + (failures.length ? ` ${labels.failed} — ${failures.join(', ')}.` : '');
    } finally {
      setBusy(false);
    }
  }

  async function changeSaleStatus(active) {
    const selected = selectedLots().filter(lot => isListed(lot.row) !== active);
    if (busy || !selected.length) return;
    const pending = [];
    const failures = [];
    const progress = active ? labels.resuming : labels.pausing;
    let changed = 0;
    let unverified = false;
    setBusy(true);
    try {
      for (const [index, lot] of selected.entries()) {
        toolbarStatus.textContent = `${progress} ${index + 1}/${selected.length}`;
        try {
          if (await setOfferActive(lot.id, tradeNode, active)) await invalidateCategory();
          pending.push(lot);
        } catch (error) {
          if (error.code === 'unknown') {
            await invalidateCategory();
            pending.push(lot);
            continue;
          }
          if (error.code === 'rate' || error.code === 'session') {
            failures.push(...selected.slice(index).map(entry => entry.name));
            unverified = pending.length > 0;
            break;
          }
          failures.push(lot.name);
        }
      }
      if (pending.length && !unverified) {
        const category = await readCategory(tradeNode);
        const statuses = category.offers;
        await publishCategory(category);
        for (const lot of pending) {
          const listed = statuses.get(lot.id)?.active;
          if (listed !== undefined) {
            for (const entry of lots.values()) {
              if (entry.id === lot.id) entry.row.classList.toggle('warning', !listed);
            }
          }
          if (listed === active) changed += 1;
          else failures.push(lot.name);
        }
      }
    } catch {
      unverified = true;
    } finally {
      const result = active ? labels.resumed : labels.paused;
      toolbarStatus.textContent = [
        unverified ? labels.unverified : result(changed),
        failures.length ? `${labels.saleFailed} — ${failures.join(', ')}.` : ''
      ].filter(Boolean).join(' ');
      setBusy(false);
    }
  }

  function mountToolbar(list) {
    toolbar = document.createElement('div');
    toolbar.className = 'fpa-lot-price-toolbar';
    toolbar.innerHTML = `
      <div class="fpa-lot-selection-actions" hidden>
        <span class="text-muted fpa-lot-selection-count" role="status"></span>
        <button type="button" class="btn btn-default"></button>
        <button type="button" class="btn btn-default" data-sale-active="false"></button>
        <button type="button" class="btn btn-default" data-sale-active="true"></button>
        <button type="button" class="btn btn-default text-danger"></button>
      </div>
      <span class="text-muted" role="status"></span>`;
    actions = toolbar.firstElementChild;
    countLabel = actions.querySelector('[role="status"]');
    toolbarStatus = toolbar.querySelector(':scope > [role="status"]');
    const [duplicate, pause, resume, remove] = actions.querySelectorAll('button');
    duplicate.textContent = labels.duplicate;
    pause.textContent = labels.pause;
    resume.textContent = labels.resume;
    remove.textContent = labels.remove;
    duplicate.addEventListener('click', event => { if (event.isTrusted) duplicateSelected(); });
    pause.addEventListener('click', event => { if (event.isTrusted) changeSaleStatus(false); });
    resume.addEventListener('click', event => { if (event.isTrusted) changeSaleStatus(true); });
    remove.addEventListener('click', event => { if (event.isTrusted) deleteSelected(); });
    selectAll = categoryCheckbox('', () => {
      for (const lot of lots.values()) lot.checkbox.checked = selectAll.checked;
      syncToolbar();
    });
    selectAllArea = selectionArea(selectAll);
    selectAllArea.classList.add('fpa-lot-select-master');
    selectAllArea.title = selectAllLabel();
    selectAllFallback = document.createElement('label');
    selectAllFallback.className = 'fpa-lot-select-fallback';
    selectAllFallback.hidden = true;
    selectAllFallback.textContent = selectAllLabel();
    list.before(toolbar);
  }

  function placeMasterCheckbox(list) {
    const header = list.querySelector(':is(.tc-header, .tc-head) > .tc-desc')
      ?? list.querySelector(':is(.tc-header, .tc-head) > :first-child');
    if (header?.getClientRects().length) {
      header.classList.add('fpa-lot-select-header');
      if (selectAllArea.parentElement !== header) header.prepend(selectAllArea);
      selectAllFallback.hidden = true;
    } else {
      if (list.previousElementSibling !== selectAllFallback) list.before(selectAllFallback);
      if (selectAllArea.parentElement !== selectAllFallback) selectAllFallback.prepend(selectAllArea);
      selectAllFallback.hidden = selectAllArea.hidden;
    }
  }

  function mountTrade() {
    const offers = [...document.querySelectorAll('#content a.tc-item[data-offer]')].filter(row =>
      offerId(row.dataset.offer) && row.querySelector('.tc-desc, .tc-desc-text'));
    for (const [row] of lots) {
      if (!row.isConnected) lots.delete(row);
    }
    if (offers.length) {
      tradeList = offers[0].closest('.tc') ?? offers[0].parentElement;
      if (!toolbar) mountToolbar(tradeList);
      else if (!toolbar.isConnected) tradeList.before(toolbar);
      placeMasterCheckbox(tradeList);
    }
    for (const row of offers) {
      if (lots.has(row)) continue;
      const description = row.querySelector('.tc-desc-text') ?? row.querySelector('.tc-desc');
      const cell = description.closest('.tc-desc') ?? description;
      const id = row.dataset.offer;
      const name = description.textContent.trim() || `#${id}`;
      const checkbox = offerCheckbox(name, syncToolbar);
      cell.classList.add('fpa-lot-select-cell');
      cell.prepend(selectionArea(checkbox));
      protectRow(row, checkbox, () => !actions.hidden);
      const price = row.querySelector('.tc-price');
      const currency = readCurrency(price?.querySelector('.unit')?.textContent ?? '');
      const lot = { id, node: tradeNode, name, currency, checkbox, row };
      lots.set(row, lot);
      mountPriceEditor(price, lot);
    }
    syncToolbar();
  }

  function mountEditorGroups(form) {
    if (!account || !form) return;
    const id = offerId(control(form, 'offer_id')?.value);
    const node = offerId(control(form, 'node_id')?.value);
    if (!id || !node || new URLSearchParams(location.search).get('offer') !== id) return;
    if (editorLot?.form === form) return;
    editorLot = { id, node, form };
    if (!editorGroups) {
      editorPicker = createPicker(account, () => editorLot.form.isConnected ? [editorLot] : []);
      editorGroups = document.createElement('details');
      editorGroups.className = 'fpa-lot-editor-groups';
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = offerGroupsLabel();
      editorBadges = document.createElement('span');
      summary.append(title, editorBadges);
      editorGroups.append(summary, editorPicker.element);
    }
    form.before(editorGroups);
    editorPicker.showBadges(editorBadges, id);
    editorPicker.sync();
  }

  function mount() {
    if (tradeNode) mountTrade();
    else {
      document.querySelectorAll(formSelector).forEach(mountEditor);
      mountEditorGroups(document.querySelector(formSelector));
    }
  }

  if (account && tradeNode && document.querySelector('#content')) {
    publishCategory({ ...parseCategory(document, tradeNode), checkedAt: Math.floor(performance.timeOrigin) });
  } else if (account && !tradeNode) {
    document.addEventListener('submit', event => {
      if (!event.target.matches?.(formSelector)) return;
      const node = offerId(control(event.target, 'node_id')?.value);
      if (node) invalidateCategory(node);
    }, true);
  }
  mount();
  if (tradeNode) window.addEventListener('resize', () => {
    if (tradeList?.isConnected) placeMasterCheckbox(tradeList);
  });
  new MutationObserver(records => {
    const selector = tradeNode ? 'a.tc-item[data-offer], .tc-header, .tc-head' : formSelector;
    if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
      node.matches?.(selector) || node.querySelector?.(selector)))) mount();
  }).observe(document.body, { childList: true, subtree: true });
})();

(() => {
  'use strict';

  const { accountId, salesReader, conversation, maxLimit } = globalThis.fpaTicketOrders;
  const translations = {
    ru: {
      heading: 'Отправка заказов на подтверждение', mode: 'Способ обработки', normal: 'Обычный', neural: 'Нейротикеты',
      normalHelp: 'Оплаченные заказы старше 24 часов попадут в первый список.',
      neuralHelp: 'Текст переписки после оплаты передаётся выбранному ИИ-провайдеру. Если покупатель не отвечал, заказ попадёт в первый список.',
      limit: 'Заказов в партии', prepare: 'Подготовить партию', rebuild: 'Пересобрать партию', refresh: 'Проверить новые заказы', cancel: 'Отменить',
      queueHelp: 'Отправьте заявку и отметьте партию. Прогресс сохраняется.',
      progress: 'Партия {batch} · Отмечено отправленными: {sent}', done: 'Очередь пройдена · Отмечено отправленными: {sent}',
      next: 'Отметить отправленной и продолжить',
      loading: 'Загружаем оплаченные заказы…', checking: 'Проверяем диалоги', stopped: 'Подготовка отменена.',
      first: 'Список 1. Без выявленной проблемы', second: 'Список 2. Есть проблема',
      jumpProblems: 'К заказам с проблемами',
      review: 'Проверьте перед отправкой.', note: 'ИИ',
      moveFirst: 'Перенести в список 1', moveSecond: 'Перенести в список 2',
      remove: 'Удалить из заявки', empty: 'Нет заказов', noOrders: 'Нет оплаченных заказов старше 24 часов для новой партии.',
      open: 'Открыть заявку в поддержке', verify: 'Подтвердите только те заказы из первого списка, которые вы выполнили.',
      opened: 'Отправьте заявку во вкладке поддержки, затем вернитесь сюда.', openError: 'Не удалось открыть заявку. Повторите попытку.',
      draftChanged: 'Списки изменились. Откройте обновлённый черновик.',
      queue: 'Не удалось сохранить или загрузить очередь. Повторите попытку.',
      conflict: 'Очередь обновилась в другой вкладке. Показаны последние изменения.',
      session: 'Войдите в FunPay и обновите страницу.', rate: 'FunPay временно ограничил запросы. Повторите позже.',
      read: 'Не удалось прочитать оплаченные заказы.', model: 'Нейротикеты доступны после настройки ИИ.', connect: 'Подключить ИИ для нейротикетов',
      dialog: 'Диалог не удалось прочитать полностью.', uncertain: 'Из диалога неясно, есть ли проблема.',
      analysis: 'Не удалось получить ответ от ИИ-провайдера.'
    },
    en: {
      heading: 'Send orders for confirmation', mode: 'Method', normal: 'Standard', neural: 'AI tickets',
      normalHelp: 'Paid orders older than 24 hours go into the first list.',
      neuralHelp: 'Post-payment messages are sent to the selected AI provider. Orders with no buyer response go into the first list.',
      limit: 'Orders per batch', prepare: 'Prepare batch', rebuild: 'Rebuild batch', refresh: 'Check for new orders', cancel: 'Cancel',
      queueHelp: 'Submit the ticket, then mark the batch as sent. Your progress is saved.',
      progress: 'Batch {batch} · Marked as sent: {sent}', done: 'Queue complete · Marked as sent: {sent}',
      next: 'Mark as sent and continue',
      loading: 'Loading paid orders…', checking: 'Checking conversations', stopped: 'Preparation cancelled.',
      first: 'List 1. No known issue', second: 'List 2. There is an issue',
      jumpProblems: 'Go to orders with issues',
      review: 'Review before submitting.', note: 'AI',
      moveFirst: 'Move to list 1', moveSecond: 'Move to list 2',
      remove: 'Remove from ticket', empty: 'No orders', noOrders: 'No paid orders older than 24 hours for a new batch.',
      open: 'Open support ticket draft', verify: 'Only request confirmation for completed orders in the first list.',
      opened: 'Submit the ticket in the support tab, then return here.', openError: 'Could not open the ticket. Try again.',
      draftChanged: 'The lists changed. Open the updated draft.',
      queue: 'Could not load or save the queue. Try again.',
      conflict: 'The queue was updated in another tab. The latest changes are shown.',
      session: 'Sign in to FunPay and reload the page.', rate: 'FunPay temporarily limited requests. Try again later.',
      read: 'Could not read paid orders.', model: 'AI tickets are available after you set up the AI connection.', connect: 'Connect AI for tickets',
      dialog: 'Could not read the entire conversation.', uncertain: 'The conversation does not make it clear whether there is an issue.',
      analysis: 'Could not get a response from the AI provider.'
    },
    uk: {
      heading: 'Надсилання замовлень на підтвердження', mode: 'Спосіб обробки', normal: 'Звичайний', neural: 'Нейротікети',
      normalHelp: 'Оплачені замовлення віком понад 24 години потраплять до першого списку.',
      neuralHelp: 'Текст листування після оплати передається вибраному ШІ-провайдеру. Якщо покупець не відповідав, замовлення потрапить до першого списку.',
      limit: 'Замовлень у партії', prepare: 'Підготувати партію', rebuild: 'Зібрати партію заново', refresh: 'Перевірити нові замовлення', cancel: 'Скасувати',
      queueHelp: 'Надішліть заявку та позначте партію. Прогрес зберігається.',
      progress: 'Партія {batch} · Позначено надісланими: {sent}', done: 'Чергу завершено · Позначено надісланими: {sent}',
      next: 'Позначити надісланою та продовжити',
      loading: 'Завантажуємо оплачені замовлення…', checking: 'Перевіряємо діалоги', stopped: 'Підготовку скасовано.',
      first: 'Список 1. Без виявленої проблеми', second: 'Список 2. Є проблема',
      jumpProblems: 'До замовлень із проблемами',
      review: 'Перевірте перед надсиланням.', note: 'ШІ',
      moveFirst: 'Перенести до списку 1', moveSecond: 'Перенести до списку 2',
      remove: 'Видалити із заявки', empty: 'Немає замовлень', noOrders: 'Немає оплачених замовлень віком понад 24 години для нової партії.',
      open: 'Відкрити заявку в підтримці', verify: 'Попросіть підтвердити лише виконані замовлення з першого списку.',
      opened: 'Надішліть заявку у вкладці підтримки, а потім поверніться сюди.', openError: 'Не вдалося відкрити заявку. Спробуйте ще раз.',
      draftChanged: 'Списки змінилися. Відкрийте оновлену чернетку.',
      queue: 'Не вдалося зберегти або завантажити чергу. Спробуйте ще раз.',
      conflict: 'Чергу оновлено в іншій вкладці. Показано останні зміни.',
      session: 'Увійдіть до FunPay та оновіть сторінку.', rate: 'FunPay тимчасово обмежив запити. Спробуйте пізніше.',
      read: 'Не вдалося прочитати оплачені замовлення.', model: 'Нейротікети доступні після налаштування ШІ.', connect: 'Підключити ШІ для нейротікетів',
      dialog: 'Не вдалося повністю прочитати діалог.', uncertain: 'З діалогу незрозуміло, чи є проблема.',
      analysis: 'Не вдалося отримати відповідь від ШІ-провайдера.'
    }
  };

  function mount(panel, language, aiHash) {
    if (panel.firstElementChild) return;
    const labels = Object.hasOwn(translations, language) ? translations[language] : translations.en;
    panel.innerHTML = `
      <section aria-labelledby="fpa-ticket-heading">
        <h3 class="fpa-settings-group-title" id="fpa-ticket-heading">${labels.heading}</h3>
        <form class="fpa-settings-card">
          <fieldset>
            <div class="fpa-card-item fpa-settings-row fpa-ticket-fields">
              <div class="fpa-ticket-field">
                <label for="fpa-ticket-mode">${labels.mode}</label>
                <select class="form-control" id="fpa-ticket-mode" aria-describedby="fpa-ticket-mode-help">
                  <option value="normal">${labels.normal}</option>
                  <option value="neural" disabled>${labels.neural}</option>
                </select>
                <p class="fpa-setting-help" id="fpa-ticket-mode-help"></p>
                <a href="${aiHash}" data-ticket-connect-ai hidden>${labels.connect}</a>
              </div>
              <div class="fpa-ticket-field">
                <label for="fpa-ticket-limit">${labels.limit}</label>
                <input class="form-control" id="fpa-ticket-limit" type="number" inputmode="numeric" min="1" max="${maxLimit}" step="1" value="5" required aria-describedby="fpa-ticket-queue-help">
                <p class="fpa-setting-help" id="fpa-ticket-queue-help">${labels.queueHelp}</p>
              </div>
            </div>
            <div class="fpa-card-item fpa-settings-row fpa-ticket-actions">
              <p class="fpa-setting-help" data-ticket-progress tabindex="-1"></p>
              <button class="btn btn-primary" type="submit">${labels.prepare}</button>
            </div>
          </fieldset>
          <div class="fpa-settings-row fpa-ticket-progress">
            <p class="fpa-ticket-status" role="status"></p>
            <button class="btn btn-default" type="button" data-ticket-cancel hidden>${labels.cancel}</button>
          </div>
        </form>
      </section>
      <div class="fpa-settings-cards" data-ticket-results hidden>
        <button class="btn btn-default fpa-ticket-jump" type="button" data-ticket-jump hidden>${labels.jumpProblems}</button>
        <div class="fpa-ticket-lists">
          <section aria-labelledby="fpa-ticket-first">
            <h3 class="fpa-settings-group-title" id="fpa-ticket-first" tabindex="-1">${labels.first}</h3>
            <ul class="fpa-settings-card fpa-ticket-orders" data-ticket-first></ul>
          </section>
          <section aria-labelledby="fpa-ticket-second">
            <h3 class="fpa-settings-group-title" id="fpa-ticket-second" tabindex="-1">${labels.second}</h3>
            <ul class="fpa-settings-card fpa-ticket-orders" data-ticket-second></ul>
          </section>
        </div>
        <div class="fpa-ticket-footer">
          <p class="fpa-setting-help">${labels.verify}</p>
          <p class="fpa-ticket-status" role="status"></p>
          <div class="fpa-ticket-buttons">
            <button class="btn btn-primary" type="button" data-ticket-open disabled>${labels.open}</button>
            <button class="btn btn-primary" type="button" data-ticket-next hidden>${labels.next}</button>
          </div>
        </div>
      </div>
    `;
    const form = panel.querySelector('form');
    const fieldset = form.querySelector('fieldset');
    const prepare = form.querySelector('[type="submit"]');
    const mode = form.querySelector('select');
    const neuralOption = mode.querySelector('[value="neural"]');
    const connectAi = form.querySelector('[data-ticket-connect-ai]');
    const limit = form.querySelector('#fpa-ticket-limit');
    const modeHelp = form.querySelector('#fpa-ticket-mode-help');
    const progress = form.querySelector('[data-ticket-progress]');
    const cancel = form.querySelector('[data-ticket-cancel]');
    const status = form.querySelector('[role="status"]');
    const preview = panel.querySelector('[data-ticket-results]');
    const first = preview.querySelector('[data-ticket-first]');
    const second = preview.querySelector('[data-ticket-second]');
    const jump = preview.querySelector('[data-ticket-jump]');
    const open = preview.querySelector('[data-ticket-open]');
    const next = preview.querySelector('[data-ticket-next]');
    const draftStatus = preview.querySelector('[role="status"]');
    const account = accountId(document);
    const readSales = salesReader(account);
    let queue;
    let controller;
    let busy = false;
    let configured = false;

    jump.addEventListener('click', () => {
      const heading = second.previousElementSibling;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });

    function feedback(element, text, error = false) {
      delete element.dataset.fpaPrivate;
      element.toggleAttribute('data-error', error);
      element.textContent = text;
    }

    function updateModeHelp() {
      const help = mode.value === 'neural'
        ? (configured ? labels.neuralHelp : labels.model) : labels.normalHelp;
      if (modeHelp.textContent !== help) modeHelp.textContent = help;
      prepare.disabled = Boolean(queue?.draftOpened) || (mode.value === 'neural' && !configured);
    }

    function renderConnection(result) {
      configured = result?.ok && result.configured;
      neuralOption.disabled = !configured;
      connectAi.hidden = Boolean(configured);
      updateModeHelp();
    }

    function updateControls() {
      fieldset.disabled = busy;
      open.disabled = busy;
      open.classList.toggle('btn-default', Boolean(queue?.draftOpened));
      open.classList.toggle('btn-primary', !queue?.draftOpened);
      next.disabled = busy;
      next.hidden = !queue?.draftOpened;
      cancel.hidden = !controller;
      updateModeHelp();
    }

    async function requestQueue(action, values = {}) {
      if (!account || accountId(document) !== account) throw new Error('session');
      const result = await chrome.runtime.sendMessage({ type: 'fpa-ticket-queue', action, account, ...values }).catch(() => null);
      if (result?.conflict) {
        if (result.queue) {
          queue = result.queue;
          renderBatch();
          feedback(draftStatus, queue.draftOpened ? labels.opened : '');
        } else {
          await loadQueue();
        }
        throw new Error('conflict');
      }
      if (!result?.ok) throw new Error(action === 'open' ? 'openError' : 'queue');
      return result.queue;
    }

    async function loadQueue() {
      queue = await requestQueue('read') ?? {
        revision: 0, cursor: '', pending: [], batch: [], sent: [], skipped: [], completed: 0, draftOpened: false
      };
      renderBatch();
      feedback(draftStatus, queue.draftOpened ? labels.opened : '');
    }

    async function saveQueue(changes) {
      queue = await requestQueue('save', { revision: queue.revision, queue: { ...queue, ...changes } });
    }

    async function run(action, errorStatus = status, errorLabel = 'read') {
      if (busy) return;
      busy = true;
      updateControls();
      feedback(errorStatus, '');
      try {
        await action();
      } catch (error) {
        const stopped = controller?.signal.aborted;
        const target = errorStatus === draftStatus && preview.hidden ? status : errorStatus;
        feedback(target, stopped ? labels.stopped : (labels[error.message] ?? labels[errorLabel]), !stopped);
      } finally {
        busy = false;
        controller = undefined;
        updateControls();
      }
    }

    function orderButton(label, path) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-default';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
      return button;
    }

    function editOrder(event, order, group) {
      if (!event.isTrusted) return;
      const item = event.currentTarget.closest('[data-ticket-order]');
      const adjacent = item.nextElementSibling ?? item.previousElementSibling;
      const focusId = adjacent?.dataset.ticketOrder;
      const focusSelector = group ? '[data-ticket-move]' : '.fpa-ticket-remove';
      const heading = item.parentElement.previousElementSibling;
      const hadDraft = queue.draftOpened;
      run(async () => {
        const batch = group
          ? queue.batch.map(candidate => candidate.id === order.id ? { ...candidate, group } : candidate)
          : queue.batch.filter(candidate => candidate.id !== order.id);
        const skipped = group ? queue.skipped : [...queue.skipped, order.id];
        await saveQueue({ batch, skipped, draftOpened: false });

        const scroll = { top: window.scrollY, left: window.scrollX, behavior: 'instant' };
        renderBatch();
        if (event.detail === 0) {
          const target = focusId && preview.querySelector('[data-ticket-order="' + focusId + '"] ' + focusSelector);
          (target || (batch.length ? heading : progress)).focus({ preventScroll: true });
        }
        if (window.scrollY !== scroll.top || window.scrollX !== scroll.left) window.scrollTo(scroll);
        if (hadDraft) feedback(batch.length ? draftStatus : status, labels.draftChanged);
      });
    }

    function row(order) {
      const item = document.createElement('li');
      item.className = 'fpa-card-item fpa-settings-row fpa-ticket-order';
      item.dataset.ticketOrder = order.id;
      const content = document.createElement('div');
      content.className = 'fpa-ticket-order-content';
      if (order.title) {
        const title = document.createElement('div');
        title.className = 'fpa-ticket-order-title';
        title.textContent = order.title;
        title.title = order.title;
        content.append(title);
      }

      const details = document.createElement('div');
      details.className = 'fpa-ticket-order-details';
      const link = document.createElement('a');
      link.href = order.path;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = '#' + order.id;
      details.append(link);

      if (order.buyerName || order.price) {
        const metadata = document.createElement('div');
        metadata.className = 'fpa-setting-help';
        for (const [category, value] of [['identities', order.buyerName], ['money', order.price]]) {
          if (!value) continue;
          if (metadata.firstChild) metadata.append(' · ');
          const field = document.createElement('span');
          field.dataset.fpaPrivate = category;
          field.textContent = value;
          metadata.append(field);
        }
        details.append(metadata);
      }

      const actions = document.createElement('div');
      actions.className = 'fpa-ticket-order-actions';
      const toSecond = order.group === 'first';
      const move = orderButton(toSecond ? labels.moveSecond : labels.moveFirst,
        toSecond ? 'M3 8h10m-4-4 4 4-4 4' : 'M13 8H3m4-4L3 8l4 4');
      move.dataset.ticketMove = '';
      move.addEventListener('click', event => editOrder(event, order, toSecond ? 'second' : 'first'));

      const remove = orderButton(labels.remove, 'm4 4 8 8m0-8-8 8');
      remove.classList.add('fpa-ticket-remove');
      remove.addEventListener('click', event => editOrder(event, order));
      actions.append(move, remove);
      content.append(details);

      if (order.reason || (!toSecond && order.note)) {
        const note = document.createElement('p');
        note.className = 'fpa-setting-help fpa-ticket-note';
        note.toggleAttribute('data-review', Boolean(order.reason));
        note.textContent = order.reason ? labels.review + ' ' + (labels[order.reason] ?? labels.dialog)
          : labels.note + ' · ' + order.note;
        content.append(note);
      }
      item.append(content, actions);
      return item;
    }

    function fill(list, group) {
      const items = queue.batch.filter(order => order.group === group).map(row);
      if (items.length) list.replaceChildren(...items);
      else {
        const empty = document.createElement('li');
        empty.className = 'fpa-settings-row fpa-setting-help';
        empty.textContent = labels.empty;
        list.replaceChildren(empty);
      }
      const heading = list.previousElementSibling;
      const count = document.createElement('span');
      count.dataset.fpaPrivate = 'counts';
      count.textContent = items.length;
      heading.replaceChildren(labels[group] + ' · ', count);
      return items.length;
    }

    function renderBatch() {
      const exhausted = !queue.batch.length && queue.cursor === null && !queue.pending.length;
      progress.textContent = (exhausted ? labels.done : labels.progress)
        .replace('{batch}', queue.completed + 1).replace('{sent}', queue.sent.length);
      prepare.textContent = queue.batch.length ? labels.rebuild : exhausted ? labels.refresh : labels.prepare;
      preview.hidden = !queue.batch.length;
      if (!preview.hidden) {
        const firstCount = fill(first, 'first');
        const secondCount = fill(second, 'second');
        jump.hidden = !firstCount || !secondCount;
      }
      feedback(draftStatus, '');
      updateControls();
    }

    async function classify(order, signal) {
      let messages;
      try {
        messages = await conversation(order, signal);
      } catch (error) {
        signal.throwIfAborted();
        if (['session', 'rate'].includes(error.message)) throw error;
        return { group: 'first', reason: 'dialog' };
      }
      if (!messages.some(message => message.role === 'buyer')) return { group: 'first' };
      signal.throwIfAborted();
      const onAbort = Promise.withResolvers();
      const abort = () => onAbort.resolve(null);
      signal.addEventListener('abort', abort, { once: true });
      let result;
      try {
        const response = chrome.runtime.sendMessage({ type: 'fpa-ai', action: 'classify-ticket', messages, language }).catch(() => null);
        result = await Promise.race([response, onAbort.promise]);
      } finally {
        signal.removeEventListener('abort', abort);
      }
      signal.throwIfAborted();
      if (!result?.ok) return { group: 'first', reason: result?.code === 'model' ? 'model' : 'analysis' };
      if (result.result === 'uncertain') return { group: 'first', reason: 'uncertain' };
      return result.result === 'problem' ? { group: 'second', note: result.note } : { group: 'first' };
    }

    async function prepareBatch({ refresh = false } = {}) {
      const count = limit.valueAsNumber;
      const neural = mode.value === 'neural';
      if (neural) {
        renderConnection(await globalThis.fpaAiConnection.readFeatureStatus());
        if (!configured) throw new Error('model');
      }
      const candidates = [...queue.batch, ...queue.pending];
      const skipped = refresh ? [] : queue.skipped;
      const seen = new Set([...queue.sent, ...skipped, ...candidates.map(order => order.id)]);
      const visited = new Set();
      let cursor = refresh ? '' : queue.cursor;

      controller = new AbortController();
      const { signal } = controller;
      updateControls();
      feedback(status, labels.loading);
      chrome.storage.local.set({ fpaTicketLimit: count, fpaTicketMode: mode.value }).catch(() => {});

      while (candidates.length < count && cursor !== null) {
        if (visited.has(cursor)) throw new Error('read');
        visited.add(cursor);
        const page = await readSales(cursor, signal);
        for (const order of page.orders) {
          if (seen.has(order.id)) continue;
          seen.add(order.id);
          candidates.push(order);
        }
        cursor = page.next;
      }
      const batch = [];
      const orders = candidates.slice(0, count);
      for (const order of orders) {
        if (neural) {
          feedback(status, labels.checking + ' · ' + (batch.length + 1) + '/' + orders.length);
          status.dataset.fpaPrivate = 'counts';
        }
        const classification = neural ? await classify(order, signal) : { group: 'first' };
        signal.throwIfAborted();
        batch.push({ ...order, reason: null, note: '', ...classification });
      }
      signal.throwIfAborted();
      await saveQueue({ cursor, pending: candidates.slice(count), batch, skipped, draftOpened: false });
      renderBatch();
      feedback(status, batch.length ? '' : labels.noOrders);
    }

    updateModeHelp();
    mode.addEventListener('change', updateModeHelp);
    cancel.addEventListener('click', () => controller?.abort());
    run(async () => {
      const { fpaTicketLimit, fpaTicketMode } = await chrome.storage.local.get(['fpaTicketLimit', 'fpaTicketMode']).catch(() => ({}));
      if (Number.isInteger(fpaTicketLimit) && fpaTicketLimit >= 1 && fpaTicketLimit <= maxLimit) limit.value = fpaTicketLimit;
      if (fpaTicketMode === 'neural') mode.value = fpaTicketMode;
      updateModeHelp();
      await loadQueue();
    }, status, 'queue');

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!event.isTrusted || busy || queue?.draftOpened || !form.reportValidity()) return;
      run(async () => {
        if (!queue) await loadQueue();
        await prepareBatch({ refresh: queue.cursor === null && !queue.pending.length && !queue.batch.length });
      });
    });

    open.addEventListener('click', event => {
      if (!event.isTrusted || !queue?.batch.length) return;
      run(async () => {
        const username = document.querySelector('.navbar .user-link-name, .navbar .user-link .user-link-name')?.textContent.trim() ?? '';
        queue = await requestQueue('open', { revision: queue.revision, username });
        feedback(draftStatus, labels.opened);
      }, draftStatus, 'openError');
    });

    next.addEventListener('click', event => {
      if (!event.isTrusted || busy || !queue?.draftOpened || !form.reportValidity()) return;
      run(async () => {
        await saveQueue({
          sent: [...queue.sent, ...queue.batch.map(order => order.id)],
          completed: queue.completed + 1, batch: [], draftOpened: false
        });
        renderBatch();
        await prepareBatch();
      });
    });
    return renderConnection;
  }

  globalThis.fpaTicketConfirmation = { mount };
})();

(() => {
  'use strict';

  const { accountId } = globalThis.fpaLotOffers;
  const translations = {
    ru: {
      select: 'Выбрать лот', selectCategory: 'Выбрать лоты категории', selectAll: 'Выбрать все лоты',
      selected: count => `Выбрано: ${count}`, offerGroups: 'Группы лота',
      choose: 'Выберите группу', target: 'Группа для добавления',
      add: 'Добавить в группу', manage: 'Создать группу в Advanced',
      added: count => `Добавлено в группу: ${count}.`, existing: 'Все выбранные лоты уже в этой группе.',
      failed: 'Не удалось добавить лоты. Проверьте, что группа ещё существует.'
    },
    en: {
      select: 'Select offer', selectCategory: 'Select category offers', selectAll: 'Select all offers',
      selected: count => `Selected: ${count}`, offerGroups: 'Offer groups',
      choose: 'Select a group', target: 'Destination group',
      add: 'Add to group', manage: 'Create a group in Advanced',
      added: count => `Added to group: ${count}.`, existing: 'All selected offers already belong to this group.',
      failed: 'Could not add the offers. Check that the group still exists.'
    },
    uk: {
      select: 'Вибрати лот', selectCategory: 'Вибрати лоти категорії', selectAll: 'Вибрати всі лоти',
      selected: count => `Вибрано: ${count}`, offerGroups: 'Групи лота',
      choose: 'Виберіть групу', target: 'Група для додавання',
      add: 'Додати до групи', manage: 'Створити групу в Advanced',
      added: count => `Додано до групи: ${count}.`, existing: 'Усі вибрані лоти вже в цій групі.',
      failed: 'Не вдалося додати лоти. Перевірте, чи існує група.'
    }
  };

  function labels() {
    const language = document.documentElement.lang.toLowerCase().split('-')[0];
    return Object.hasOwn(translations, language) ? translations[language] : translations.en;
  }

  function membership(groups) {
    const byOffer = new Map();
    for (const group of groups) {
      for (const { id } of group.lots) {
        if (!byOffer.has(id)) byOffer.set(id, new Set());
        byOffer.get(id).add(group.name);
      }
    }
    return byOffer;
  }

  function paintBadges(holder, names = []) {
    holder.className = 'fpa-lot-group-badges';
    holder.replaceChildren(...Array.from(names, name => {
      const badge = document.createElement('span');
      badge.className = 'fpa-setting-badge fpa-lot-group-badge';
      badge.dataset.fpaPrivate = 'lotDetails';
      const label = document.createElement('span');
      label.textContent = name;
      badge.append(label);
      return badge;
    }));
    holder.hidden = !holder.childElementCount;
  }

  function checkbox(label, change) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'fpa-lot-select';
    input.setAttribute('aria-label', label);
    if (change) input.addEventListener('change', change);
    return input;
  }

  function selectionArea(input) {
    const area = document.createElement('span');
    area.className = 'fpa-lot-select-area';
    area.append(input);
    area.addEventListener('click', event => {
      event.stopPropagation();
      if (event.target !== input) {
        event.preventDefault();
        input.focus({ preventScroll: true });
        input.click();
      }
    });
    return area;
  }

  function offerCheckbox(name, change) {
    return checkbox(`${labels().select} · ${name}`, change);
  }

  function categoryCheckbox(name, change) {
    const copy = labels();
    return checkbox(name ? `${copy.selectCategory} · ${name}` : copy.selectAll, change);
  }

  function syncChecked(input, checked, total) {
    input.checked = total > 0 && checked === total;
    input.indeterminate = checked > 0 && checked < total;
  }

  function protectRow(row, input, isSelecting) {
    row.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !isSelecting()
        || event.target.closest('button, input, label, select, textarea, [role="button"], [data-fpa-mask]')) return;
      event.preventDefault();
      event.stopPropagation();
      input.focus({ preventScroll: true });
      input.click();
    });
  }

  function createPicker(account, selectedLots) {
    const copy = labels();
    const element = document.createElement('div');
    element.className = 'fpa-lot-group-picker';
    element.innerHTML = `
      <div class="fpa-lot-group-choice" hidden>
        <select class="form-control" aria-label="${copy.target}"></select>
        <button class="btn btn-default" type="button">${copy.add}</button>
      </div>
      <a class="fpa-lot-group-manage" hidden>${copy.manage}</a>
      <span class="fpa-lot-group-feedback" role="status"></span>`;
    const choice = element.firstElementChild;
    const select = choice.querySelector('select');
    const button = choice.querySelector('button');
    const manage = element.querySelector('a');
    const feedback = element.querySelector('[role="status"]');
    const prefix = location.pathname.match(/^\/[a-z]{2}(?=\/)/i)?.[0] ?? '';
    manage.href = `${prefix}/account/settings#funpay-advanced-lot-visibility`;

    const holders = new Map();
    let names = new Map();
    let revision = -1;
    let saving = false;
    const key = `fpaLotGroups:${account}`;

    function sync() {
      const locked = saving || accountId(document) !== account;
      select.disabled = locked;
      button.disabled = locked || !select.value || !selectedLots().length;
    }

    function apply(state) {
      const version = state?.revision ?? 0;
      if (version <= revision) return;
      revision = version;
      const groups = state?.groups ?? [];
      names = membership(groups);
      for (const [holder, id] of holders) {
        if (holder.isConnected) paintBadges(holder, names.get(id));
        else holders.delete(holder);
      }
      const value = select.value;
      select.replaceChildren(new Option(copy.choose, ''), ...groups.map(group => new Option(group.name, group.id)));
      select.value = groups.some(group => group.id === value) ? value : groups.length === 1 ? groups[0].id : '';
      choice.hidden = !groups.length;
      manage.hidden = Boolean(groups.length);
      sync();
    }

    select.addEventListener('change', sync);
    button.addEventListener('click', async event => {
      if (!event.isTrusted || button.disabled || accountId(document) !== account) return;
      const lots = selectedLots().map(({ id, node }) => ({ id, node }));
      if (!lots.length) return;
      saving = true;
      feedback.textContent = '';
      feedback.removeAttribute('data-error');
      sync();
      try {
        const reply = await chrome.runtime.sendMessage({
          type: 'fpa-lot-groups', account, action: 'add', group: select.value, lots
        });
        if (!reply?.ok) throw new Error();
        apply(reply.state);
        feedback.textContent = reply.added ? copy.added(reply.added) : copy.existing;
      } catch {
        feedback.textContent = copy.failed;
        feedback.setAttribute('data-error', '');
      } finally {
        saving = false;
        sync();
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[key] && accountId(document) === account) apply(changes[key].newValue);
    });
    chrome.storage.local.get(key).then(stored => apply(stored[key])).catch(() => {
      feedback.textContent = copy.failed;
      feedback.setAttribute('data-error', '');
    });

    return {
      element, sync,
      showBadges(holder, id) {
        holders.set(holder, id);
        paintBadges(holder, names.get(id));
      }
    };
  }

  globalThis.fpaLotGroupControls = {
    createPicker, offerCheckbox, categoryCheckbox, selectionArea, syncChecked, protectRow,
    selectAllLabel: () => labels().selectAll,
    selectedLabel: count => labels().selected(count),
    offerGroupsLabel: () => labels().offerGroups
  };
})();

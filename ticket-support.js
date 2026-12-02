(() => {
  'use strict';

  if (!/^\/tickets\/new\/1\/?$/.test(location.pathname) || window.top !== window) return;
  const send = action => chrome.runtime.sendMessage({ type: 'fpa-ticket-draft', action });
  const topicText = /(?:заб[ыув].*подтверд|забув.*підтверд|forgot.*confirm)/i;
  const emptyEditor = /^(?:\s|&nbsp;|<br\s*\/?>|<\/?(?:p|div)>)*$/i;

  function setValue(control, value) {
    if (!control || control.value === value) return;
    control.value = value;
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fill(draft) {
    const form = document.querySelector('[name="ticket[_token]"]')?.form
      ?? document.querySelector('form[action*="/tickets/create/1"]');
    if (!form) return false;
    const name = form.elements.namedItem('ticket[fields][1]');
    const number = form.elements.namedItem('ticket[fields][2]');
    const currentName = name?.value.trim();
    if (currentName && draft.username && currentName.toLowerCase() !== draft.username.toLowerCase()) return false;
    const seller = form.querySelector('input[name="ticket[fields][3]"][value="2"]');
    const topic = form.querySelector('select[name="ticket[fields][5]"]');
    if (!seller || !number) return false;
    const body = form.elements.namedItem('ticket[comment][body_html]');
    const editor = form.querySelector('.note-editable[contenteditable="true"], [contenteditable="true"][role="textbox"]');
    const firstId = draft.orderNumber.split(', ')[0].replace(/^#/, '');
    const orderNumber = draft.orderNumber.replace(/#/g, '');
    if ((body && !emptyEditor.test(body.value)) || (editor && !emptyEditor.test(editor.innerHTML))
      || (number.value.trim() && ![firstId, orderNumber].includes(number.value.trim().replace(/#/g, '')))) return false;
    if (!seller.checked) {
      seller.checked = true;
      seller.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const choice = [...(topic?.options ?? [])].find(option => !option.disabled && topicText.test(option.textContent));
    if (!choice) return false;
    setValue(topic, choice.value);

    if (!body || !editor || !body.isConnected || !editor.isConnected) return false;

    if (!currentName && draft.username) setValue(name, draft.username);
    if (!number.value.trim()) {
      const fits = number.maxLength < 0 || orderNumber.length <= number.maxLength;
      setValue(number, fits ? orderNumber : firstId);
      if (number.validity.patternMismatch) setValue(number, firstId);
    }

    const paragraphs = draft.comment.split('\n\n').map(section => {
      const paragraph = document.createElement('p');
      for (const [index, line] of section.split('\n').entries()) {
        if (index) paragraph.append(document.createElement('br'));
        paragraph.append(line);
      }
      return paragraph;
    });
    editor.replaceChildren(...paragraphs);
    setValue(body, editor.innerHTML);
    editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    return true;
  }

  function showDraft(draft) {
    const wrapper = document.createElement('section');
    wrapper.className = 'alert alert-warning fpa-support-draft';
    const title = document.createElement('label');
    title.htmlFor = 'fpa-support-draft';
    title.textContent = 'Черновик заявки FunPay Advanced';
    const help = document.createElement('p');
    help.textContent = 'Выберите «Продавец» и тему «Покупатель забыл подтвердить заказ». Укажите первый номер в поле заказа и вставьте текст черновика.';
    const text = document.createElement('textarea');
    text.id = title.htmlFor;
    text.className = 'form-control';
    text.rows = 8;
    text.readOnly = true;
    text.value = draft.comment;
    text.dataset.fpaPrivate = 'orderIds';
    const number = document.createElement('p');
    number.dataset.fpaPrivate = 'orderIds';
    number.textContent = draft.orderNumber.split(', ', 1)[0];
    wrapper.append(title, help, number, text);
    const form = document.querySelector('[name="ticket[_token]"]')?.form;
    if (form) form.before(wrapper);
    else (document.querySelector('main, .container') ?? document.body).prepend(wrapper);
  }

  const listeners = new AbortController();
  let edited = false;
  function rememberEdit(event) {
    const form = event.target.closest?.('form');
    if (event.isTrusted && form && (form.matches('[action*="/tickets/create/1"]')
      || form.querySelector('[name="ticket[_token]"]'))) edited = true;
  }
  for (const type of ['input', 'change']) {
    document.addEventListener(type, rememberEdit, { capture: true, signal: listeners.signal });
  }
  send('read').then(result => {
    if (!result?.ok) return listeners.abort();
    const { draft } = result;
    let timer;
    const observer = new MutationObserver(tryFill);

    function stopWatching() {
      listeners.abort();
      observer.disconnect();
      clearTimeout(timer);
    }

    function tryFill() {
      if (edited || !fill(draft)) return;
      stopWatching();
      send('finish').catch(() => {});
    }

    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['contenteditable'] });
    timer = setTimeout(() => {
      stopWatching();
      showDraft(draft);
    }, 8_000);
    tryFill();
  }).catch(() => listeners.abort());
})();

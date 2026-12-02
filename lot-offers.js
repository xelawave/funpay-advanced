(() => {
  'use strict';

  const formSelector = 'form.form-offer-editor';
  const categoryPath = /^\/(?:[a-z]{2}\/)?lots\/([1-9]\d*)(?:\/trade)?\/?$/i;
  const rowSelector = '#content a.tc-item[data-offer]';
  const offerId = value => /^[1-9]\d*$/.test(value ?? '') ? String(value) : null;
  const isListed = row => !row.classList.contains('warning');
  const cleanText = element => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';
  const cooldownKey = account => `fpaLotCooldown:${account}`;

  function inventoryUpdate(account, fields) {
    return chrome.runtime.sendMessage({ type: 'fpa-lot-inventory', account, ...fields }).catch(() => null);
  }

  function retryAt(response) {
    const now = Date.now();
    const value = response.headers.get('Retry-After')?.trim() ?? '';
    const parsed = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
    return Number.isFinite(new Date(parsed).getTime()) ? Math.max(now + 1000, parsed) : now + 60_000;
  }

  function accountId(doc) {
    try {
      const data = JSON.parse(doc.body?.dataset.appData ?? '{}');
      return offerId((Array.isArray(data) ? data[0] : data)?.userId);
    } catch {
      return null;
    }
  }

  function categoryId(value) {
    try {
      const url = new URL(value, location.origin);
      return ['https://funpay.com', 'https://www.funpay.com'].includes(url.origin)
        ? categoryPath.exec(url.pathname)?.[1] ?? null : null;
    } catch {
      return null;
    }
  }

  function createClient(errorMessage) {
    const prefix = location.pathname.match(/^\/[a-z]{2}(?=\/)/i)?.[0] ?? '';
    const lotsPath = `${prefix}/lots/`;
    const account = accountId(document);
    const parser = new DOMParser();
    const path = value => value.replace(/\/$/, '');
    const requestError = (code, message = errorMessage, details = {}) => Object.assign(new Error(message), { code, ...details });
    const limitKey = cooldownKey(account);
    let localLimit = 0;

    async function request(url, stage, options) {
      async function send() {
        await new Promise(resolve => setTimeout(resolve, 400));
        const { [limitKey]: storedLimit = 0 } = await chrome.storage.local.get(limitKey);
        const limit = Math.max(localLimit, storedLimit);
        if (limit > Date.now()) throw requestError('rate', errorMessage, { stage, retryAt: limit });
        let response;
        try {
          response = await fetch(url, {
            mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15_000), ...options
          });
        } catch {
          throw requestError(stage === 'save' ? 'unknown' : 'load', errorMessage, { stage });
        }
        if (response.status === 429) {
          localLimit = retryAt(response);
          await chrome.storage.local.set({ [limitKey]: localLimit }).catch(() => {});
          throw requestError('rate', errorMessage, { stage, retryAt: localLimit });
        }
        return response;
      }
      return navigator.locks.request(`fpa-lot-requests:${account}`, send);
    }

    function editUrl(name, id) {
      const url = new URL(`${lotsPath}offerEdit`, location.origin);
      url.searchParams.set(name, id);
      return url;
    }

    async function readPage(url, stage, matchesPath = pathname => path(pathname) === path(url.pathname)) {
      const response = await request(url, stage);
      const final = new URL(response.url);
      if (([401, 403].includes(response.status) && response.headers.get('cf-mitigated') !== 'challenge')
        || /\/account\/login\/?$/i.test(final.pathname)) {
        throw requestError('session', errorMessage, { stage });
      }
      if (!response.ok || final.origin !== url.origin || !matchesPath(final.pathname)) throw requestError('load', errorMessage, { stage });
      const doc = parser.parseFromString(await response.text(), 'text/html');
      const owner = accountId(doc);
      if (owner && account && owner !== account) throw requestError('session', errorMessage, { stage });
      return doc;
    }

    async function readEditor(id, node) {
      const doc = await readPage(editUrl('offer', id), 'editor', pathname => /^\/(?:[a-z]{2}\/)?lots\/offerEdit\/?$/i.test(pathname));
      const form = doc.querySelector(formSelector);
      if (!form || form.elements.namedItem('offer_id')?.value !== id || form.elements.namedItem('node_id')?.value !== node) {
        throw requestError('load', errorMessage, { stage: 'editor' });
      }
      return form;
    }

    function offerPayload(form, id) {
      const body = new URLSearchParams();
      for (const [key, field] of new FormData(form)) {
        if (typeof field === 'string') body.append(key, field);
      }
      if (body.getAll('offer_id').length !== 1 || body.get('offer_id') !== id || !body.get('csrf_token')
        || body.getAll('deleted').some(field => !['', '0'].includes(field))) throw requestError('save');
      return body;
    }

    async function postOffer(body) {
      const response = await request(new URL(`${lotsPath}offerSave`, location.origin), 'save', {
        method: 'POST', body, redirect: 'error', headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' }
      });
      if (response.status === 401 || response.status === 403) throw requestError('session', errorMessage, { stage: 'save' });
      if (!response.ok) throw requestError(response.status >= 500 ? 'unknown' : 'save', errorMessage, { stage: 'save' });
      const result = await response.json().catch(() => null);
      if (!result || typeof result !== 'object' || Array.isArray(result)) throw requestError('unknown', errorMessage, { stage: 'save' });
      if (result.error || Object.keys(result.errors ?? {}).length || result.success === false) {
        throw requestError('save', typeof result.error === 'string' ? result.error : errorMessage, { stage: 'save' });
      }
    }

    function withOfferLock(id, work) {
      return navigator.locks.request(`fpa-lot-edit:${account}:${id}`, () => {
        if (!account || accountId(document) !== account) throw requestError('session');
        return work();
      });
    }

    function setOfferActive(id, node, active) {
      return withOfferLock(id, async () => {
        const form = await readEditor(id, node);
        const checkbox = form.elements.namedItem('active');
        if (!(checkbox instanceof HTMLInputElement) || checkbox.type !== 'checkbox') throw requestError('save', errorMessage, { stage: 'save' });
        if (checkbox.checked === active) return false;
        if (checkbox.matches(':disabled, [readonly]')) throw requestError('save', errorMessage, { stage: 'save' });
        const body = offerPayload(form, id);
        body.set('active', active ? checkbox.value : '');
        await postOffer(body);
        return true;
      });
    }

    async function readCategory(node, requireAccount = false) {
      const checkedAt = Date.now();
      const doc = await readPage(new URL(`${lotsPath}${node}/trade`, location.origin), 'category');
      if (requireAccount && accountId(doc) !== account) throw requestError('session');
      return { ...parseCategory(doc, node), checkedAt };
    }

    function parseCategory(doc, node) {
      const content = doc.querySelector('#content');
      if (!content) throw requestError('load');
      const offers = new Map();
      for (const row of doc.querySelectorAll(rowSelector)) {
        const id = offerId(row.dataset.offer);
        if (!id) continue;
        const description = row.querySelector('.tc-desc-text') ?? row.querySelector('.tc-desc');
        offers.set(id, {
          id, node, name: cleanText(description) || `#${id}`, price: cleanText(row.querySelector('.tc-price')), active: isListed(row)
        });
      }
      return { name: cleanText(content.querySelector('h1')), offers };
    }

    return { account, editUrl, readEditor, postOffer, offerPayload, withOfferLock, setOfferActive, readCategory, parseCategory };
  }

  globalThis.fpaLotOffers = { accountId, categoryId, cooldownKey, inventoryUpdate, offerId, isListed, createClient };
})();

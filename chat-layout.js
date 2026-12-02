(() => {
  'use strict';

  const listSelector = '.chat-message-list';
  const sideAttribute = 'data-fpa-message-side';
  const modeAttribute = 'data-fpa-chat-layout';
  const avatarClass = 'fpa-chat-avatar';
  const dateSelector = '.chat-message-list-date';
  const orderPath = /^\/(?:[a-z]{2}\/)?orders\/[a-z\d]{8}\/?$/i;
  const supportProfiles = new Map();

  function isMessenger(mode) {
    return mode === 'bubbles' || mode === 'bubbles-no-avatars';
  }

  function validUserId(value) {
    return /^[1-9]\d*$/.test(value ?? '') ? String(value) : null;
  }

  function profileId(link) {
    return link?.pathname?.match(/^\/(?:[a-z]{2}\/)?users\/([1-9]\d*)\/?$/)?.[1] ?? null;
  }

  function orderSide() {
    if (!orderPath.test(location.pathname)) return null;
    const link = document.querySelector('.navbar-nav.logged > .active > a[href]');
    const path = link?.pathname.replace(/^\/[a-z]{2}(?=\/)/, '').replace(/\/$/, '');
    if (path === '/orders/trade') return 'right';
    if (path === '/orders') return 'left';
    return null;
  }

  function avatarImage(element, base = location.href) {
    if (!element) return null;
    const image = element.matches('img') ? element : element.querySelector('img');
    const background = element.style.backgroundImage.match(/^url\(["']?([^"')]+)["']?\)$/)?.[1];
    const source = image?.getAttribute('src') || background;
    if (!source) return null;

    try {
      const url = new URL(source, base);
      const funPayAsset = url.origin === location.origin || /^(?:[\w-]+\.)*sfunpay\.com$/.test(url.hostname);
      return url.protocol === 'https:' && funPayAsset ? url.href : null;
    } catch {
      return null;
    }
  }

  function supportPhoto(image) {
    return image && new URL(image).pathname !== '/img/layout/avatar.png' ? image : null;
  }

  async function loadSupportPhoto(path, id) {
    try {
      const response = await fetch(new URL(path, location.origin), {
        mode: 'same-origin', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok || profileId(new URL(response.url)) !== id) return null;
      const profile = new DOMParser().parseFromString(await response.text(), 'text/html');
      const photo = profile.querySelector('#content .avatar .avatar-photo, #content .avatar img, #content .profile-header .avatar-photo');
      return supportPhoto(avatarImage(photo, response.url));
    } catch {
      return null;
    }
  }

  function supportAvatar(author, nativeAvatar, participants, scheduleUpdate) {
    const id = profileId(author);
    const photo = supportPhoto(avatarImage(nativeAvatar))
      ?? (id && id === participants.peer ? supportPhoto(participants.peerAvatar) : null);
    if (photo || !id || author.origin !== location.origin) return photo;
    if (!supportProfiles.has(id)) {
      supportProfiles.set(id, null);
      loadSupportPhoto(author.pathname, id).then(image => {
        if (!image) return;
        supportProfiles.set(id, image);
        scheduleUpdate();
      });
    }
    return supportProfiles.get(id);
  }

  function chatParticipants(chat, currentUser, currentOrderSide, ownAvatar) {
    const own = currentUser ?? validUserId(chat.dataset.user);
    const header = chat.querySelector('.chat-header, .chat-full-header');
    const participants = chat.dataset.name?.match(/^users-([1-9]\d*)-([1-9]\d*)$/)?.slice(1);
    const peer = profileId(header?.querySelector('.media-user-name a[href]'))
      ?? (participants?.includes(own) ? participants.find(id => id !== own) : null);
    const activeContact = document.querySelector('.chat-contacts .contact-item.active');
    const contact = chat.dataset.id
      ? document.querySelector(`.chat-contacts .contact-item[data-id="${CSS.escape(chat.dataset.id)}"]`)
      : activeContact;
    const peerAvatar = avatarImage(header?.querySelector('.avatar-photo, .media-left img'))
      ?? avatarImage(contact?.querySelector('.avatar-photo, .contact-item-photo img'));

    return {
      own, peer, ownAvatar, peerAvatar, currentOrderSide,
      seller: validUserId(chat.dataset.seller), buyer: validUserId(chat.dataset.buyer)
    };
  }

  function authorSide(item, id, participants) {
    if (item.matches('.chat-msg-author-color-buyer') || item.querySelector('.chat-msg-author-color-buyer')) return 'left';
    if (item.matches('.chat-msg-author-color-seller') || item.querySelector('.chat-msg-author-color-seller')) return 'right';
    if (!id) return null;

    const { own, peer, seller, buyer, currentOrderSide } = participants;
    if (id === seller) return 'right';
    if (id === buyer) return 'left';
    if (seller && (id === own || id === peer)) return 'left';
    if (buyer && (id === own || id === peer)) return 'right';
    if (currentOrderSide) {
      if (id === own) return currentOrderSide;
      if (id === peer) return currentOrderSide === 'right' ? 'left' : 'right';
    }
    if (!orderPath.test(location.pathname) && own) return id === own ? 'right' : 'left';
    return null;
  }

  function updateMessage(item, side, showAvatar, image) {
    const previousAvatar = item.querySelector(`:scope > .${avatarClass}`);
    if (side && item.getAttribute(sideAttribute) !== side) item.setAttribute(sideAttribute, side);
    if (!side) item.removeAttribute(sideAttribute);

    if (!showAvatar) {
      previousAvatar?.remove();
      return;
    }

    const avatar = previousAvatar ?? document.createElement('span');
    if (!previousAvatar) {
      avatar.className = avatarClass;
      avatar.setAttribute('aria-hidden', 'true');
    }
    const useHeadset = side === 'support' && !image;
    avatar.classList.toggle('avatar-photo', !useHeadset);
    const icon = avatar.firstElementChild;
    if (useHeadset && !icon) {
      const headset = document.createElement('i');
      headset.className = 'fas fa-headset';
      avatar.append(headset);
    } else if (!useHeadset) {
      icon?.remove();
    }
    const background = image ? `url("${image}")` : '';
    if (avatar.style.backgroundImage !== background) avatar.style.backgroundImage = background;
    if (!previousAvatar) item.append(avatar);
  }

  function styleMessages(list, participants, showAvatars, scheduleUpdate) {
    const atBottom = list.clientHeight > 0 && list.scrollHeight - list.clientHeight - list.scrollTop < 20;
    let side = null;
    for (const item of list.children) {
      if (!item.matches('.chat-msg-item')) {
        if (item.matches(dateSelector)) side = null;
        continue;
      }

      if (item.querySelector(`:scope > ${dateSelector}`)) side = null;
      const author = item.querySelector('a.chat-msg-author-link');
      const isSupport = item.querySelector('.chat-msg-author-label.label-success');
      const isHeading = author || isSupport || item.classList.contains('chat-msg-with-head');
      const nativeAvatar = showAvatars && isHeading
        ? item.querySelector('.chat-message .avatar-photo, .chat-message .media-left img') : null;
      let image = null;
      if (isSupport) {
        side = 'support';
        if (showAvatars) image = supportAvatar(author, nativeAvatar, participants, scheduleUpdate);
      } else if (item.matches('.chat-msg-widget') || item.querySelector('.chat-msg-author-label.label-primary, .chat-msg-body > .alert')) {
        side = null;
      } else if (isHeading) {
        const id = profileId(author);
        side = author ? authorSide(item, id, participants) : null;
        if (showAvatars && side) image = avatarImage(nativeAvatar)
          ?? (id === participants.own ? participants.ownAvatar : id === participants.peer ? participants.peerAvatar : null);
      }

      updateMessage(item, side, Boolean(showAvatars && side && isHeading), image);
    }
    if (atBottom) list.scrollTop = list.scrollHeight;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const content = document.querySelector('#content');
    if (!content || (!content.querySelector(listSelector) && !orderPath.test(location.pathname)
      && !/^\/(?:[a-z]{2}\/)?chat\/?$/.test(location.pathname))) return;

    const root = document.documentElement;
    const currentUser = globalThis.fpaTicketOrders.accountId(document);
    let scheduled = false;

    function updateChats() {
      const mode = root.getAttribute(modeAttribute);
      if (!isMessenger(mode)) return;
      const showAvatars = mode === 'bubbles';
      const ownAvatar = showAvatars ? avatarImage(document.querySelector('.navbar .user-link-photo')) : null;
      const currentOrderSide = orderSide();
      for (const list of content.querySelectorAll(listSelector)) {
        const chat = list.closest('.chat, .chat-full');
        if (chat) styleMessages(list, chatParticipants(chat, currentUser, currentOrderSide, ownAvatar), showAvatars, scheduleUpdate);
      }
    }

    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        updateChats();
      });
    }

    const chatObserver = new MutationObserver(records => {
      const changed = records.some(record => !record.target.closest(`.${avatarClass}`) && (
        record.type === 'attributes'
        || [...record.addedNodes, ...record.removedNodes].some(node => !node.classList?.contains(avatarClass))
      ));
      if (changed) scheduleUpdate();
    });

    function syncMode() {
      if (isMessenger(root.getAttribute(modeAttribute))) {
        chatObserver.observe(content, {
          childList: true, subtree: true, attributes: true,
          attributeFilter: ['class', 'data-id', 'data-name', 'data-user', 'data-seller', 'data-buyer', 'href', 'src', 'style']
        });
        updateChats();
      } else {
        chatObserver.disconnect();
        content.querySelectorAll(`[${sideAttribute}]`).forEach(item => item.removeAttribute(sideAttribute));
        content.querySelectorAll(`.${avatarClass}`).forEach(avatar => avatar.remove());
      }
    }

    new MutationObserver(syncMode).observe(root, { attributeFilter: [modeAttribute] });
    syncMode();
  }, { once: true });
})();

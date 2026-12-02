(() => {
  'use strict';

  const dayLength = 86_400_000;
  const monthNumbers = new Map([
    'января січня january', 'февраля лютого february', 'марта березня march',
    'апреля квітня april', 'мая травня may', 'июня червня june',
    'июля липня july', 'августа серпня august', 'сентября вересня september',
    'октября жовтня october', 'ноября листопада november', 'декабря грудня december'
  ].flatMap((names, month) => names.split(' ').map(name => [name, month + 1])));
  const calendar = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: 'numeric', day: 'numeric'
  });

  function moscowDay(timestamp) {
    const parts = calendar.formatToParts(timestamp);
    const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return Date.UTC(year, month - 1, day) / dayLength;
  }

  function orderDay(value, today) {
    const text = value.trim().toLowerCase();
    if (/^\d{10}(?:\d{3})?$/.test(text)) return moscowDay(Number(text) * (text.length === 10 ? 1000 : 1));
    if (/^(?:сегодня|сьогодні|today)(?:[\s,]|$)|^\d{1,2}:\d{2}/u.test(text)) return today;
    if (/^(?:вчера|вчора|yesterday)(?:[\s,]|$)/u.test(text)) return today - 1;

    const currentYear = new Date(today * dayLength).getUTCFullYear();
    const iso = /^(\d{4})-(\d{2})-(\d{2})(?=[t\s,]|$)/.exec(text);
    const numeric = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}|\d{2}))?(?=[\s,]|$)/.exec(text);
    const named = /^(\d{1,2})\s+(\p{L}+)\.?(?:,?\s+(\d{4}))?(?=[\s,]|$)/u.exec(text);
    const monthFirst = /^(\p{L}+)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?(?=[\s,]|$)/u.exec(text);
    const day = Number(iso?.[3] ?? numeric?.[1] ?? named?.[1] ?? monthFirst?.[2]);
    const monthName = named?.[2] ?? monthFirst?.[1];
    const month = monthName
      ? monthNumbers.get(monthName) ?? [...monthNumbers].find(([name]) => monthName.length >= 3 && name.startsWith(monthName))?.[1]
      : Number(iso?.[2] ?? numeric?.[2]);
    const specifiedYear = iso?.[1] ?? numeric?.[3] ?? named?.[3] ?? monthFirst?.[3];
    if (!day || !month) return null;

    let year = specifiedYear ? Number(specifiedYear) : currentYear;
    if (specifiedYear?.length === 2) year += 2000;
    if (!specifiedYear && Date.UTC(year, month - 1, day) / dayLength > today) year -= 1;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    if (iso && /(?:z|[+-]\d{2}:?\d{2})$/i.test(text)) {
      const timestamp = Date.parse(text.replace(' ', 'T'));
      return Number.isFinite(timestamp) ? moscowDay(timestamp) : null;
    }
    return date.getTime() / dayLength;
  }

  globalThis.fpaOrderDates = { dayLength, todayInMoscow: () => moscowDay(Date.now()), orderDay };
})();

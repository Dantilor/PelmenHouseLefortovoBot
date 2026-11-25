export const audiences = {
  all: 'Всем',
  student: 'Студентам',
  neighbor: 'Соседям',
};

export const themes = {
  orange: 'Апельсин',
  butter: 'Крем',
  cocoa: 'Какао',
};

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export const money = value => `${Number(value).toLocaleString('ru-RU')} ₽`;
export const safeId = value => typeof value === 'string' && /^[a-z0-9-]{1,48}$/.test(value);
export const audienceName = value => Object.hasOwn(audiences, value) ? audiences[value] : audiences.all;
export const safeTheme = value => Object.hasOwn(themes, value) ? value : 'orange';

/** Ссылка на экран витрины. Хэш остаётся только в браузере и не уходит на сервер. */
export function pageLink(webBase, route) {
  const link = new URL(webBase);
  link.search = '';
  link.hash = route;
  return link.href;
}

export function startRoute(value) {
  if (typeof value !== 'string' || value.length > 160) return '';
  const [page, first, second, ...items] = value.split('_');
  if (['menu', 'game-night'].includes(page) && !first) return page;
  if (page === 'offers' && Object.hasOwn(audiences, first) && !second) return 'offers/' + first;
  if (page === 'offer' && safeId(first) && !second) return 'offer/' + first;
  if (page === 'lunch' && /^\d{3}$/.test(first || '') && ['drink', 'meal'].includes(second)
    && items.length <= 2 && items.every(safeId)) return [page, first, second, ...items].join('/');
  return '';
}

export function mediaSource(value) {
  if (typeof value !== 'string') return '';
  if (/^(?:\.\/assets\/[a-z0-9-]+\.webp)$/.test(value)) return value;
  return '';
}

export function isLive(offer, now = Date.now()) {
  return offer.state === 'published'
    && (!offer.startsAt || Date.parse(offer.startsAt) <= now)
    && (!offer.endsAt || Date.parse(offer.endsAt) > now);
}

export function shortDate(value) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }).format(new Date(value));
}

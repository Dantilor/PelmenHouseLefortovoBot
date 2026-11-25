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

export const offerActions = {
  '': 'Только условия акции',
  'game-night': 'Игры за столом · GameNight Host',
};

export const gameOfferTemplate = {
  title: 'Игровая пауза', audience: 'all', theme: 'cocoa',
  benefit: 'Задание для всей компании',
  description: 'Пока ждёте заказ, вытяните карточку и сыграйте прямо за столом. Продолжить можно в GameNight Host в Telegram.',
  action: 'game-night',
};

export const stampGoal = 5;
export const demoOffersKey = 'pelmen-house-demo-offers-v1';
export const demoClubKey = 'pelmen-house-demo-club-v1';
export const demoCodeKey = 'pelmen-house-demo-code-v1';

export const demoOffers = [
  {
    id: 'first-visit', title: 'Первый визит', audience: 'all', theme: 'orange',
    benefit: 'Купон для гостя', description: 'Откройте купон и покажите код на кассе.',
    code: 'ПЕРВЫЙ', state: 'published', startsAt: '', endsAt: '', image: '',
  },
  {
    id: 'student-break', title: 'Студенческая перемена', audience: 'student', theme: 'orange',
    benefit: 'Морс в подарок', description: 'В будни с 12:00 до 16:00 при покупке комбо. Покажи студенческий и код на кассе.',
    code: 'ПЕРЕМЕНА', state: 'published', startsAt: '', endsAt: '', image: './assets/venue1.webp',
  },
  {
    id: 'neighbor-dinner', title: 'Соседский ужин', audience: 'neighbor', theme: 'butter',
    benefit: '−10% навынос', description: 'Для жильцов дома на Красноказарменной, 15к1. Покажи код на кассе после 18:00.',
    code: 'СОСЕД', state: 'published', startsAt: '', endsAt: '', image: '',
  },
  {
    id: 'two-mors', title: 'Зови на пельмени', audience: 'all', theme: 'cocoa',
    benefit: 'Два морса в подарок', description: 'При покупке сета на двоих. Покажи код на кассе вместе с заказом.',
    code: 'НА-ДВОИХ', state: 'published', startsAt: '', endsAt: '', image: '',
  },
  {
    ...gameOfferTemplate, id: 'game-break',
    code: '', state: 'published', startsAt: '', endsAt: '', image: '',
  },
];

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export const money = value => `${Number(value).toLocaleString('ru-RU')} ₽`;
export const safeId = value => typeof value === 'string' && /^[a-z0-9-]{1,48}$/.test(value);
export const audienceName = value => Object.hasOwn(audiences, value) ? audiences[value] : audiences.all;
export const safeTheme = value => Object.hasOwn(themes, value) ? value : 'orange';

export function launchLink(webBase, miniAppLink, route) {
  if (miniAppLink) {
    const link = new URL(miniAppLink);
    link.searchParams.set('startapp', route.replaceAll('/', '_'));
    return link.href;
  }
  const link = new URL(webBase);
  link.search = '';
  link.hash = route;
  return link.href;
}

export function startRoute(value) {
  if (typeof value !== 'string' || value.length > 160) return '';
  const [page, first, second, ...items] = value.split('_');
  if (['menu', 'game-night'].includes(page) && !first) return page;
  if (page === 'pickup' && !first) return page;
  if (page === 'pickup' && first === 'order' && /^[1-9][0-9]{0,14}$/.test(second || '') && !items.length) {
    return [page, first, second].join('/');
  }
  if (page === 'offers' && Object.hasOwn(audiences, first) && !second) return 'offers/' + first;
  if (page === 'offer' && safeId(first) && !second) return 'offer/' + first;
  if (page === 'lunch' && /^\d{3}$/.test(first || '') && ['drink', 'meal'].includes(second)
    && items.length <= 2 && items.every(safeId)) return [page, first, second, ...items].join('/');
  return '';
}

export function nextClubBalance({ stamps, rewards }, type) {
  if (type === 'reward') return { stamps, rewards: Math.max(0, rewards - 1) };
  return { stamps: (stamps + 1) % stampGoal, rewards: rewards + Number(stamps + 1 === stampGoal) };
}

export function mediaSource(value) {
  if (typeof value !== 'string') return '';
  if (/^(?:\.\/assets\/[a-z0-9-]+\.webp|\/api\/media\/[a-z0-9-]+)$/.test(value)) return value;
  if (/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
  return '';
}

export function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function readDemoOffers() {
  const saved = readLocal(demoOffersKey, demoOffers);
  if (!Array.isArray(saved)) return demoOffers;
  const firstVisit = demoOffers[0];
  return saved.some(offer => offer.id === firstVisit.id) ? saved : [firstVisit, ...saved];
}

export function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isLive(offer, now = Date.now()) {
  return offer.state === 'published'
    && (!offer.startsAt || Date.parse(offer.startsAt) <= now)
    && (!offer.endsAt || Date.parse(offer.endsAt) > now);
}

export function offerState(offer, now = Date.now()) {
  if (offer.state !== 'published') return 'Черновик';
  if (offer.endsAt && Date.parse(offer.endsAt) <= now) return 'Завершена';
  if (offer.startsAt && Date.parse(offer.startsAt) > now) return 'Запланирована';
  return 'Опубликована';
}

export function fromMoscowInput(value) {
  if (!value) return '';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+03:00`);
  return Number.isFinite(date.getTime()) && toMoscowInput(date.toISOString()) === value ? date.toISOString() : null;
}

export function toMoscowInput(value) {
  if (!value) return '';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  return new Date(timestamp + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export function shortDate(value) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }).format(new Date(value));
}

export async function api(path, options = {}) {
  const response = await fetch(path, {
    method: options.method || (options.body ? 'POST' : 'GET'),
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'Не удалось выполнить запрос. Попробуйте ещё раз.');
    error.status = response.status;
    throw error;
  }
  return result;
}

export async function appConfig(path = './app-config.json') {
  try {
    return await api(path);
  } catch {
    return { demo: false, loyaltyEnabled: false };
  }
}

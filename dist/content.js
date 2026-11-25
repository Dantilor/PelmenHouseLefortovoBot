/*
  Содержимое витрины «Пельмень Хаус».
  Меняйте этот файл, чтобы обновить меню, цены и акции.
  После правок опубликуйте папку dist/ на статический хостинг (см. README.md).

  Картинки блюд лежат в assets/<id>.webp — имя файла совпадает с id позиции.
  Акции могут ссылаться на ./assets/... или оставить image пустым.
*/

/** Адрес, часы и внешние ссылки кафе */
export const cafe = {
  address: 'Красноказарменная, 15к1',
  fullAddress: 'Москва, Красноказарменная улица, 15, корпус 1, этаж 1',
  hours: '09:00–22:00',
  phone: '+7 (901) 900-17-85',
  phoneLink: 'tel:+79019001785',
  map: 'https://yandex.ru/maps/org/pelmen_khaus/65943987479/',
  directions: 'https://yandex.ru/maps/?rtext=~55.755637,37.705958&rtt=pd',
  order: 'https://pelmenhouse51.ru/0f27efdd-674c-4ea0-a1aa-83cf61f89c7d',
  source: 'https://yandex.com/maps/org/pelmen_house/65943987479/menu/',
};

/** Подписи категорий в меню */
export const categories = {
  all: 'Всё меню',
  pelmeni: 'Пельмени',
  lunch: 'Комбо',
  vareniki: 'Вареники',
  soup: 'Супы',
  drinks: 'Напитки',
  sweet: 'Завтраки',
};

/**
 * Позиции меню.
 * id — ключ картинки assets/<id>.webp
 * price — цена в рублях
 */
export const menu = [
  { id: 'classic', category: 'pelmeni', title: 'Классика жанра', caption: 'Пельмени с говядиной и свининой', price: 360 },
  { id: 'lunch', category: 'lunch', title: 'Из курятника', caption: 'Комбо с куриным бульоном и пельменями', price: 399 },
  { id: 'deer', category: 'pelmeni', title: 'Северный олень', caption: 'Пельмени с олениной', price: 490 },
  { id: 'chicken', category: 'pelmeni', title: 'Побег из курятника', caption: 'Пельмени с курицей', price: 320 },
  { id: 'lunch-light', category: 'lunch', title: 'Лёгкий обед', caption: 'Готовый обед из меню кафе', price: 299 },
  { id: 'full-meat', category: 'pelmeni', title: 'Полный фарш', caption: 'Пельмени со свининой', price: 340 },
  { id: 'tom-yum', category: 'soup', title: 'Том-ям', caption: 'Суп с рыбными пельменями', price: 490 },
  { id: 'potato', category: 'vareniki', title: 'Бульбашики', caption: 'Вареники с картошкой', price: 210 },
  { id: 'lingonade', category: 'drinks', title: 'Брусничный лимонад', caption: 'Брусника, апельсин и газированная вода', price: 190 },
  { id: 'coco', category: 'pelmeni', title: 'Коко в шубе', caption: 'Авторские пельмени с курицей', price: 420 },
  { id: 'royal', category: 'pelmeni', title: 'Царские', caption: 'Авторские пельмени с говядиной и свининой', price: 440 },
  { id: 'kola-soup', category: 'soup', title: 'Суп по-кольски', caption: 'Суп с мясными пельменями', price: 260 },
  { id: 'lunch-country', category: 'lunch', title: 'Деревенский вайб', caption: 'Комбо с картофельными варениками', price: 499 },
  { id: 'berry', category: 'vareniki', title: 'Северная ягода', caption: 'Вареники с брусникой', price: 290 },
  { id: 'mors', category: 'drinks', title: 'Ягодный морс', caption: 'Морс из брусники', price: 99 },
  { id: 'syrniki', category: 'sweet', title: 'Сырники', caption: 'Классические сырники, 2 штуки', price: 280 },
  { id: 'two', category: 'lunch', title: 'Сет на двоих S', caption: 'Сет на двоих из меню кафе', price: 1299 },
];

/**
 * Акции на витрине.
 * state: 'published' — показывать, 'draft' — скрыть.
 * startsAt / endsAt — ISO UTC, пустая строка = без ограничения.
 * code — общий промокод для кассы (не персональный).
 * action: '' или 'game-night' (кнопка к колоде «Игры за столом»).
 * image: '' или './assets/имя.webp'
 *
 * Перед показом гостям согласуйте условия и промокоды с кассой.
 */
export const offers = [
  {
    id: 'first-visit', title: 'Первый визит', audience: 'all', theme: 'orange',
    benefit: 'Купон для гостя', description: 'Откройте купон и покажите код на кассе.',
    code: 'ПЕРВЫЙ', state: 'published', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'student-break', title: 'Студенческая перемена', audience: 'student', theme: 'orange',
    benefit: 'Морс в подарок', description: 'В будни с 12:00 до 16:00 при покупке комбо. Покажи студенческий и код на кассе.',
    code: 'ПЕРЕМЕНА', state: 'published', startsAt: '', endsAt: '', image: './assets/venue1.webp', action: '',
  },
  {
    id: 'neighbor-dinner', title: 'Соседский ужин', audience: 'neighbor', theme: 'butter',
    benefit: '−10% навынос', description: 'Для жильцов дома на Красноказарменной, 15к1. Покажи код на кассе после 18:00.',
    code: 'СОСЕД', state: 'published', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'two-mors', title: 'Зови на пельмени', audience: 'all', theme: 'cocoa',
    benefit: 'Два морса в подарок', description: 'При покупке сета на двоих. Покажи код на кассе вместе с заказом.',
    code: 'НА-ДВОИХ', state: 'published', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'game-break', title: 'Игровая пауза', audience: 'all', theme: 'cocoa',
    benefit: 'Задание для всей компании',
    description: 'Пока ждёте заказ, вытяните карточку и сыграйте прямо за столом. Продолжить можно в GameNight Host в Telegram.',
    code: '', state: 'published', startsAt: '', endsAt: '', image: '', action: 'game-night',
  },
];

/** Нижняя и верхняя навигация витрины */
export const tabs = [
  ['home', 'Главная', 'home'],
  ['menu', 'Меню', 'menu'],
  ['offers', 'Акции', 'ticket'],
];

const paths = {
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/>',
  menu: '<path d="M3 12h18a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8ZM7 9c-1-1 1-2 0-4m5 4c-1-1 1-2 0-4m5 4c-1-1 1-2 0-4"/>',
  ticket: '<path d="M4 6h16a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a2.5 2.5 0 0 0 0-5V7a1 1 0 0 1 1-1Z"/><path d="M15 6v2m0 3v2m0 3v2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  north: '<path d="M6 18 18 6M7 6h11v11"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="3"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  phone: '<path d="M7 3H4a1 1 0 0 0-1 1c0 9 8 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a15 15 0 0 1-7-7l2-2-2-5Z"/>',
  gift: '<path d="M4 11v9h16v-9M3 7h18v4H3zm9 0v13M12 7H8a2.5 2.5 0 1 1 2.4-3.3L12 7Zm0 0h4a2.5 2.5 0 1 0-2.4-3.3L12 7Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sparkle: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  copy: '<rect x="7" y="7" width="13" height="13" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
  dumpling: '<path d="M3 15C4 10 7 6 12 6c4 0 5 3 8 6 2 2 1 5-1 6-5 3-12 2-15 0-1-1-1-2-1-3Z"/><path d="M6 14c2 1 4 0 5-2 2 2 4 2 6 0"/>',
  refresh: '<path d="M20 7v5h-5m4.5-.7a8 8 0 1 0-1.6 6.2"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}

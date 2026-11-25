import {
  api, appConfig, audienceName, audiences, demoClubKey, demoCodeKey, demoOffersKey, readDemoOffers,
  escapeHtml as h, isLive, launchLink, mediaSource, money, nextClubBalance, readLocal, safeId, safeTheme, saveLocal,
  shortDate, stampGoal, startRoute,
} from './core.js';
import { cafe, categories, icon, menu, tabs } from './content.js';
import { defaultLunchRoute, lunchBudgets, lunchRoute, selectLunch } from './lunch.js';
import { createTableDeck, gameCardFaces, gameNightPage, gameNightTile } from './game-night.js';
import { pickupDemoKey } from './pickup-client.js';
import { createPickupUi } from './pickup-ui.js';

const main = document.querySelector('#main');
const sheet = document.querySelector('#sheet');
const sheetContent = document.querySelector('#sheet-content');
const footer = document.querySelector('#footer');
const toast = document.querySelector('#toast');
const telegram = window.Telegram?.WebApp;
const favoritesKey = 'pelmen-house-favorites-v1';
const saved = readLocal(favoritesKey, []);
const tableDeck = createTableDeck();
const state = {
  tab: 'home', category: 'all', query: '', audience: 'all', offers: [],
  offersLoading: true, offersError: false, favorites: new Set(Array.isArray(saved) ? saved : []),
  config: { demo: false, loyaltyEnabled: false }, club: null, clubError: '', pickerResult: null,
  lunch: selectLunch(),
};

const featured = ['classic', 'lunch', 'deer'].map(id => menu.find(dish => dish.id === id));
const moscowTime = new Intl.DateTimeFormat('ru-RU', {
  hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Moscow',
});
let activeSheet = null;
let toastTimeout;
let codeTimer;
let offersRequest;
let clubRequest;
let modalOpener;
let focusNextRoute = false;
let configReady = false;
const pickup = createPickupUi({ config: () => configReady ? state.config : null, telegram });

function externalLink(url, label, className = '', iconName = 'north') {
  return `<a href="${h(url)}" class="${className}" target="_blank" rel="noopener noreferrer" data-external>${label}${iconName ? icon(iconName, 18) : ''}</a>`;
}

function button(label, action, className = 'btn btn-dark', iconName = 'arrow', value = '') {
  return `<button type="button" class="${className}" data-action="${action}" data-value="${h(value)}">${label}${iconName ? icon(iconName, 18) : ''}</button>`;
}

function navLink(id, label, className = 'text-link', arrow = true) {
  return `<a href="#${id}" class="${className}">${label}${arrow ? icon('arrow', 18) : ''}</a>`;
}

function currentHours() {
  const hour = Number(moscowTime.format(new Date()));
  return hour >= 9 && hour < 22 ? 'Открыто до 22:00' : 'Откроемся в 09:00';
}

function brandStamp(className = '') {
  return `<div class="brand-stamp ${className}" aria-hidden="true">
    <span>ПЕЛЬМЕНЬ</span>${icon('dumpling', 38)}<span>ХАУС</span>
  </div>`;
}

function sectionHeader(title, link = '') {
  return `<div class="section-heading"><h2>${title}</h2>${link}</div>`;
}

function productCard(dish, index = 0) {
  const isSaved = state.favorites.has(dish.id);
  return `<article class="product">
    <button type="button" class="product-open" data-action="dish" data-value="${dish.id}" aria-label="${h(dish.title)}, ${money(dish.price)}">
      <span class="product-image"><img src="./assets/${dish.id}.webp" alt="" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async"></span>
      <span class="product-body">
        <span class="product-name">${h(dish.title)}</span>
        <span class="product-description">${h(dish.caption)}</span>
        <span class="product-bottom"><strong>${money(dish.price)}</strong><span class="product-arrow">${icon('arrow', 19)}</span></span>
      </span>
    </button>
    <button type="button" class="favorite ${isSaved ? 'is-saved' : ''}" data-action="favorite" data-value="${dish.id}" aria-label="${isSaved ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${isSaved}">${icon('heart', 17)}</button>
  </article>`;
}

function offerCard(offer) {
  const image = mediaSource(offer.image);
  return `<article class="offer-card offer-${safeTheme(offer.theme)} ${image ? 'has-photo' : ''}">
    <button type="button" class="offer-open" data-action="offer" data-value="${h(offer.id)}">
      ${image ? `<span class="offer-photo"><img src="${h(image)}" loading="lazy" alt="" decoding="async"></span>` : `<span class="offer-doodle">${icon(offer.audience === 'neighbor' ? 'home' : 'gift', 120)}</span>`}
      <span class="offer-meta"><span>${audienceName(offer.audience)}</span>${state.config.demo ? '<span class="demo-tag">Пример акции</span>' : ''}</span>
      <span class="offer-copy"><strong>${h(offer.title)}</strong><span>${h(offer.benefit)}</span></span>
      <span class="offer-arrow">${icon('arrow', 23)}</span>
    </button>
  </article>`;
}

function homeOffers() {
  const offers = state.offers.slice(0, 2);
  return offers.length ? `<section class="home-section">
    ${sectionHeader('Повод зайти', navLink('offers', 'Все акции'))}
    <div class="offer-grid home-offers">${offers.map(offerCard).join('')}</div>
  </section>` : '';
}

function home() {
  return `<section class="hero" aria-labelledby="page-title">
    <div class="hero-copy">
      <h1 id="page-title">Горячая<br>перемена.</h1>
      <p>Пельмени, комбо и ягодный морс<br class="desktop-break"> в двух шагах от МЭИ.</p>
    </div>
    <div class="hero-art">
      <img class="hero-food" src="./assets/hero-pelmeni.webp" alt="Горячие пельмени со сметаной и укропом навынос" fetchpriority="high" width="1152" height="768">
      <div class="hero-heat" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>
    <div class="hero-actions">${navLink(defaultLunchRoute, 'Обед до 400 ₽', 'btn btn-dark hero-lunch', false)}</div>
  </section>
  <div class="home-quick">
    <a class="quick-tile quick-pickup" href="#pickup"><strong>Заберу к…</strong>${icon('arrow', 23)}</a>
    ${gameNightTile()}
  </div>
  <div class="venue-strip">
    <div class="venue-address">${icon('pin', 19)}<span>${cafe.address}</span></div>
    <div class="venue-hours">${icon('clock', 19)}<span>Ежедневно ${cafe.hours}</span></div>
    ${button('Как дойти', 'location', 'text-link venue-directions', 'north')}
  </div>

  <section class="home-section">
    ${sectionHeader('Что берём?', navLink('menu', 'Всё меню'))}
    <div class="product-grid home-products">${featured.map(productCard).join('')}</div>
  </section>

  <div id="home-offers">${homeOffers()}</div>

  <section class="home-section perk-grid" aria-label="Подбор блюда и клуб">
    <div class="perk perk-picker">
      <div class="perk-icon">${icon('menu', 29)}</div>
      <div><h2>Собери обед</h2><p>Выбери бюджет и добавь напиток. Вариантами можно поделиться с друзьями.</p></div>
      ${navLink(defaultLunchRoute, 'Выбрать обед', 'btn btn-dark')}
    </div>
    <div class="perk perk-club">
      <div class="perk-icon">${icon('club', 29)}</div>
      <div><h2>Пельмень Клуб</h2><p>${state.config.loyaltyEnabled ? 'Собирай отметки за покупки и меняй их на подарки.' : 'Сохраняй любимые блюда, чтобы быстро найти их снова.'}</p></div>
      ${navLink('club', 'Открыть клуб', 'btn btn-cream')}
    </div>
  </section>`;
}

function pageHeader(title, description, side = '') {
  return `<div class="page-heading"><div><h1 id="page-title">${title}</h1><p>${description}</p></div>${side}</div>`;
}

function chips(items, selected, action, label) {
  return `<div class="chips" role="group" aria-label="${label}">${Object.entries(items).map(([id, name]) =>
    `<button type="button" class="chip ${id === selected ? 'is-active' : ''}" data-action="${action}" data-value="${id}" aria-pressed="${id === selected}">${name}</button>`).join('')}</div>`;
}

function filterMenu() {
  const query = state.query.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const result = menu.filter(dish => (state.category === 'all' || dish.category === state.category)
    && `${dish.title} ${dish.caption}`.toLocaleLowerCase('ru').replaceAll('ё', 'е').includes(query));
  return result.length ? result.map(productCard).join('') : empty('search', 'Ничего не нашли', 'Попробуй изменить запрос или выбрать другую категорию.');
}

function menuPage() {
  return `<section class="page">
    ${pageHeader('Меню', 'Пельмени, обеды, вареники и напитки.', `<div class="menu-actions">
      ${navLink(defaultLunchRoute, 'Обед по бюджету', 'btn btn-orange')}
      ${button('Помоги выбрать', 'picker', 'btn btn-outline', 'dice')}</div>`)}
    <div class="menu-tools">
      <label class="search">${icon('search', 21)}<input id="menu-search" type="search" placeholder="Найти блюдо" aria-label="Найти блюдо" value="${h(state.query)}"></label>
      ${chips(categories, state.category, 'category', 'Категории меню')}
    </div>
    <div class="product-grid menu-products" id="menu-results" aria-live="polite">${filterMenu()}</div>
    <div class="page-note"><p>В приложении — подборка из меню кафе. Цены и наличие уточняй при заказе.</p>${externalLink(cafe.order, 'Заказать онлайн', 'text-link')}</div>
  </section>`;
}

function lunchItem(dish) {
  return `<button type="button" class="lunch-item" data-action="dish" data-value="${dish.id}">
    <img src="./assets/${dish.id}.webp" alt="" width="180" height="135">
    <span><strong>${h(dish.title)}</strong><small>${money(dish.price)}</small></span>
    ${icon('chevron', 18)}</button>`;
}

function lunchResult() {
  const { budget, options, chosen } = state.lunch;
  if (!chosen) return empty('menu', 'Поднимем бюджет?', 'Выбери другую сумму или убери напиток.');
  const left = budget - chosen.total;
  return `<div class="lunch-items">
      ${lunchItem(chosen.meal)}${chosen.drink ? lunchItem(chosen.drink) : ''}
    </div>
    <aside class="lunch-check">
      <p class="lunch-check-label">Стоимость обеда</p>
      <strong class="lunch-total">${money(chosen.total)}</strong>
      <p>${left ? `Ещё ${money(left)} в запасе` : 'Ровно в бюджет'}</p>
      <div class="lunch-check-actions">
        ${button('Позвать на обед', 'share-lunch', 'btn btn-dark', 'share')}
        ${options.length > 1 ? button('Другой вариант', 'next-lunch', 'btn btn-outline', 'refresh') : ''}
      </div>
    </aside>`;
}

function lunchPage() {
  const { budget, mode } = state.lunch;
  const choices = Object.fromEntries(lunchBudgets.map(value => [value, money(value)]));
  return `<section class="page lunch-page">
    ${pageHeader('Обед по бюджету', 'Выбери сумму и собери обед из меню кафе.')}
    <div class="lunch-controls">
      <div><span>Сколько потратим?</span>${chips(choices, String(budget), 'lunch-budget', 'Бюджет обеда')}</div>
      <div><span>Добавим напиток?</span>${chips({ drink: 'С напитком', meal: 'Только блюдо' }, mode, 'lunch-mode', 'Состав обеда')}</div>
    </div>
    <div class="lunch-result" id="lunch-result" aria-live="polite">${lunchResult()}</div>
    <div class="page-note"><p>Заказ можно сделать в кафе или на сайте.</p>${externalLink(cafe.order, 'Заказать онлайн', 'text-link')}</div>
  </section>`;
}

function setLunch(next) {
  state.lunch = next;
  history.replaceState(null, '', '#' + lunchRoute(next));
  document.querySelector('#lunch-result').innerHTML = lunchResult();
}

function empty(iconName, title, copy, action = '') {
  return `<div class="empty"><span class="empty-icon">${icon(iconName, 28)}</span><strong>${title}</strong><p>${copy}</p>${action}</div>`;
}

function filterOffers() {
  const offers = state.offers.filter(offer => state.audience === 'all' || state.audience === offer.audience);
  if (offers.length) return offers.map(offerCard).join('');
  if (state.offersLoading) return '<p class="loading" role="status">Загружаем акции…</p>';
  if (state.offersError) return empty('ticket', 'Не удалось загрузить акции', 'Проверь соединение и попробуй ещё раз.', button('Обновить', 'retry-offers', 'btn btn-outline', ''));
  if (state.offers.length) return empty('ticket', 'В этой категории пока пусто', 'Другие предложения есть во вкладке «Все акции».');
  return empty('ticket', 'Здесь скоро будут акции', 'Новые предложения появятся в этом разделе.');
}

function offersPage() {
  return `<section class="page">
    ${pageHeader('Акции', 'Предложения для студентов, соседей и гостей кафе.')}
    ${chips({ ...audiences, all: 'Все акции' }, state.audience, 'audience', 'Кому подойдёт акция')}
    <div class="offer-grid all-offers" id="offer-results" aria-live="polite">${filterOffers()}</div>
  </section>`;
}

function stamps(count, rewards) {
  return `<div class="stamps" aria-label="${count} из ${stampGoal} отметок, подарков ${rewards}">${Array.from({ length: stampGoal }, (_, i) =>
    `<span class="stamp ${i < count ? 'stamped' : ''} ${i === stampGoal - 1 ? 'stamp-last' : ''}">${icon(i < count ? 'dumpling' : i === stampGoal - 1 ? 'gift' : 'dumpling', 27)}</span>`).join('')}</div>`;
}

function clubCard() {
  if (!state.config.loyaltyEnabled) return '';
  const account = state.club;
  const needsTelegram = !state.config.demo && !telegram?.initData;
  const count = account?.stamps || 0;
  const rewards = account?.rewards || 0;
  const left = stampGoal - count;
  const status = rewards ? `Доступно подарков — ${rewards}` : `До подарка ${left} ${left === 1 ? 'отметка' : left < 5 ? 'отметки' : 'отметок'}`;
  const detail = needsTelegram ? 'Открой мини-приложение из Telegram, чтобы показать код на кассе.'
    : state.clubError ? h(state.clubError) : status;
  return `<article class="club-card">
    <div class="club-card-top">
      <div><p class="club-kicker">${state.config.demo ? 'ПРИМЕР КАРТЫ' : 'КАРТА ГОСТЯ'}</p>
        <h2>${h(state.config.loyaltyReward || 'Подарок от Хауса')}</h2><p>За ${stampGoal} отметок</p></div>
      ${brandStamp()}
    </div>
    ${stamps(count, rewards)}
    <div class="club-card-bottom"><p>${detail}</p><div class="club-actions">
      ${needsTelegram && state.config.miniAppLink ? externalLink(state.config.miniAppLink, 'В Telegram', 'btn btn-dark') : ''}
      ${!needsTelegram && account ? button('Код для отметки', 'club-code', 'btn btn-dark', 'arrow', 'stamp') : ''}
      ${!needsTelegram && rewards ? button('Получить подарок', 'club-code', 'btn btn-outline', 'gift', 'reward') : ''}
      ${!needsTelegram && state.clubError ? button('Обновить', 'reload-club', 'btn btn-outline', '') : ''}
    </div></div>
  </article>`;
}

function clubPage() {
  const favorites = menu.filter(dish => state.favorites.has(dish.id));
  return `<section class="page">
    ${pageHeader('Пельмень Клуб', state.config.loyaltyEnabled ? 'Любимые блюда и подарки за визиты.' : 'Сохраняй блюда, чтобы быстро найти их при следующем визите.')}
    <div id="club-card-wrap">${clubCard()}</div>
    <section class="home-section favorites-section">${sectionHeader('Избранное')}
      <div class="product-grid">${favorites.length ? favorites.map(productCard).join('') : empty('heart', 'Здесь будут твои любимые блюда', 'Нажми на сердечко у блюда в меню.', navLink('menu', 'Перейти в меню', 'btn btn-outline'))}</div>
    </section>
  </section>`;
}

function updateNav() {
  const current = { lunch: 'menu', 'game-night': 'home', pickup: 'home' }[state.tab] || state.tab;
  const links = (mobile = false) => tabs.map(([id, title, iconName]) =>
    `<a href="#${id}" ${id === current ? 'aria-current="page"' : ''}>${mobile ? `<span class="nav-icon">${icon(iconName, 22)}</span>` : ''}<span>${title}</span></a>`).join('');
  document.querySelector('.desktop-nav').innerHTML = links();
  document.querySelector('.bottom-nav').innerHTML = links(true);
  document.querySelector('.location-icon').innerHTML = icon('pin', 19);
  document.querySelector('.location-arrow').innerHTML = icon('north', 16);
}

function renderFooter() {
  footer.innerHTML = `<div class="footer-inner">
    <div><strong>Пельмень Хаус</strong><p>${cafe.address} · ежедневно ${cafe.hours}</p></div>
    <div class="footer-links"><a href="${cafe.phoneLink}">${cafe.phone}</a>
    ${externalLink(cafe.map, 'На карте', 'text-link')}${state.config.demo ? '<a href="./admin/">Панель кафе</a>' : ''}</div>
  </div>`;
}

function render() {
  document.body.dataset.screen = state.tab;
  main.innerHTML = ({
    home, menu: menuPage, offers: offersPage, club: clubPage, lunch: lunchPage,
    pickup: pickup.markup,
    'game-night': () => gameNightPage(tableDeck.current),
  })[state.tab]();
  updateNav();
  renderFooter();
  syncBack();
}

function drawGameCard(trigger) {
  const card = tableDeck.draw();
  trigger.innerHTML = gameCardFaces(card, true);
  trigger.setAttribute('aria-label', 'Вытянуть ещё карту');
  document.querySelector('#game-hint').textContent = 'Нажми, чтобы вытянуть следующую карту';
  document.querySelector('#game-reader').textContent = card.title + '. ' + card.prompt;
  haptic('light');
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 2600);
}

function haptic(style = 'light') {
  if (!telegram?.initData) return;
  try { telegram.HapticFeedback?.impactOccurred(style); } catch { /* browser fallback */ }
}

function syncBack() {
  if (!telegram?.initData) return;
  if (sheet.open || state.tab !== 'home') telegram.BackButton?.show();
  else telegram.BackButton?.hide();
}

function openSheet(name, title, content, image = '', value = '') {
  const alreadyOpen = sheet.open;
  if (!alreadyOpen) modalOpener = document.activeElement;
  activeSheet = { name, value };
  sheet.dataset.kind = name;
  clearInterval(codeTimer);
  sheetContent.innerHTML = `<div class="sheet-grip"></div>
    <button type="button" class="sheet-close icon-btn" data-action="close" aria-label="Закрыть">${icon('close')}</button>
    ${name === 'offer' ? '<div class="brand coupon-brand" aria-hidden="true"><img src="./assets/logo.webp" alt="" width="46" height="46"><span>пельмень<br>хаус</span></div>' : ''}
    ${image ? `<div class="sheet-image"><img src="${h(image)}" alt=""></div>` : ''}
    <div class="sheet-inner"><h2 id="sheet-title">${title}</h2>${content}</div>`;
  if (!sheet.open) sheet.showModal();
  if (alreadyOpen) (sheet.querySelector('[aria-pressed=true]') || sheet.querySelector('.sheet-close')).focus();
  document.body.classList.add('has-dialog');
  syncBack();
}

function showDish(id) {
  const dish = menu.find(item => item.id === id);
  if (!dish) return;
  const saved = state.favorites.has(id);
  openSheet('dish', h(dish.title), `<p class="sheet-copy">${h(dish.caption)}</p><strong class="sheet-price">${money(dish.price)}</strong>
    <div class="sheet-actions">
      ${button('Заберу к…', 'pickup-dish', 'btn btn-dark', 'clock', id)}
      ${externalLink(cafe.order, 'Заказать на сайте', 'btn btn-outline')}
      ${button(saved ? 'В избранном' : 'В избранное', 'favorite', `btn btn-outline sheet-favorite ${saved ? 'is-saved' : ''}`, 'heart', id)}
    </div>`, `./assets/${id}.webp`, id);
}

function offerTerms(offer) {
  return offer.endsAt ? `До ${shortDate(offer.endsAt)}, ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }).format(new Date(offer.endsAt))} МСК` : '';
}

function showOffer(id) {
  const offer = state.offers.find(item => item.id === id);
  if (!offer) {
    if (state.offersLoading) return;
    openSheet('offer-missing', 'Акция недоступна', '<p class="sheet-copy">Посмотри, какие предложения есть сейчас.</p>' + button('К акциям', 'close', 'btn btn-dark'));
    return;
  }
  const terms = offerTerms(offer);
  const game = offer.action === 'game-night';
  const image = mediaSource(offer.image);
  openSheet('offer', h(offer.title), `${offer.audience !== 'all' || terms ? `<div class="sheet-meta"><span>${audienceName(offer.audience)}</span>${terms ? `<span>${terms}</span>` : ''}</div>` : ''}
    <div class="coupon-ticket ${image ? 'coupon-ticket-photo' : ''}">
      <img src="${h(image || './assets/coupon-pelmen.webp')}" alt="" decoding="async">
      <strong>${h(offer.benefit)}</strong>
    </div>
    <p class="sheet-copy">${h(offer.description)}</p>
    ${offer.code ? `<button type="button" class="coupon-code" id="coupon-code" hidden data-action="copy-offer" data-value="${h(id)}">
      <span><small>${state.config.demo ? 'Пример кода' : 'Код для кассы'}</small><strong>${h(offer.code)}</strong></span>${icon('copy', 22)}</button>
      <button type="button" class="btn btn-dark coupon-reveal" aria-controls="coupon-code" data-action="show-coupon">Показать на кассе</button>` : ''}
    ${state.config.demo ? '<p class="notice">Пример акции для предпросмотра. Условия согласует кафе перед запуском.</p>' : ''}
    <div class="sheet-actions">${game ? navLink('game-night', 'Открыть колоду', 'btn btn-dark') : ''}
    ${button('Поделиться', 'share-offer', game || offer.code ? 'btn btn-outline' : 'btn btn-dark', 'share', id)}
    ${button('Как дойти', 'location', 'btn btn-outline', 'north')}</div>`,
    '', id);
}

function showLocation() {
  openSheet('location', 'Как нас найти', `<p class="sheet-copy">${cafe.fullAddress}.</p>
    <div class="location-details"><p>${icon('clock', 21)}<span><strong>${currentHours()}</strong><br>Ежедневно ${cafe.hours}</span></p>
    <a href="${cafe.phoneLink}">${icon('phone', 21)}${cafe.phone}</a></div>
    <div class="sheet-actions">${externalLink(cafe.directions, 'Пеший маршрут', 'btn btn-dark')}
    ${externalLink(cafe.map, 'На карте', 'btn btn-outline')}</div>`, './assets/venue2.webp');
}

const moods = {
  budget: { label: 'До 400 ₽', select: dish => dish.price <= 400 && ['pelmeni', 'lunch', 'vareniki', 'soup'].includes(dish.category) },
  filling: { label: 'Хочу сытно', select: dish => dish.category === 'lunch' && dish.id !== 'two' },
  new: { label: 'Что-то необычное', select: dish => ['deer', 'berry', 'coco', 'tom-yum', 'royal'].includes(dish.id) },
};

function showPicker(mood = '') {
  const previous = state.pickerResult;
  const options = mood ? menu.filter(moods[mood].select) : [];
  const pool = options.filter(dish => dish.id !== previous?.id);
  state.pickerResult = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  const result = state.pickerResult;
  openSheet('picker', 'Что по настроению?', `<p class="sheet-copy">Выбери, чего хочется сейчас.</p>
    ${chips(Object.fromEntries(Object.entries(moods).map(([id, mood]) => [id, mood.label])), mood, 'mood', 'Настроение')}
    ${result ? `<button type="button" class="picker-result" data-action="dish" data-value="${result.id}">
      <img src="./assets/${result.id}.webp" alt=""><span><strong>${h(result.title)}</strong><span>${money(result.price)}</span></span>${icon('arrow', 23)}</button>` : ''}`);
}

function refreshClubCard() {
  const wrap = document.querySelector('#club-card-wrap');
  if (wrap) wrap.innerHTML = clubCard();
}

function loadClub() {
  if (state.config.demo) {
    state.club = readLocal(demoClubKey, { stamps: 2, rewards: 0 });
    refreshClubCard();
    return Promise.resolve();
  }
  if (!state.config.loyaltyEnabled || !telegram?.initData) return Promise.resolve();
  if (clubRequest) return clubRequest;
  clubRequest = api('/api/club/status', { body: { initData: telegram.initData } })
    .then(result => { state.club = result; state.clubError = ''; })
    .catch(error => { state.clubError = error.message; })
    .finally(() => { clubRequest = null; refreshClubCard(); });
  return clubRequest;
}

async function showClubCode(type) {
  if (!state.club) return;
  const isReward = type === 'reward';
  const demo = state.config.demo;
  const code = demo ? { code: isReward ? '725104' : '042517', expiresAt: Date.now() + 300000, type } :
    await api('/api/club/code', { body: { initData: telegram.initData, type } });
  if (state.tab !== 'club') return;
  if (demo) saveLocal(demoCodeKey, code);
  const title = isReward ? 'Код для подарка' : 'Код для отметки';
  openSheet('club-code', title, `<p class="sheet-copy">${demo ? 'Так выглядит код для кассира.' : 'Покажи этот одноразовый код кассиру.'}</p>
    <div class="club-code" id="club-code-value">${h(code.code)}</div><p class="code-timer" id="code-timer"></p>
    ${demo ? button(isReward ? 'Отметить выдачу в демо' : 'Добавить пробную отметку', 'demo-stamp', 'btn btn-dark', 'check', type) : button('Готово', 'close', 'btn btn-dark', 'check')}`);
  const tick = () => {
    const seconds = Math.max(0, Math.ceil((code.expiresAt - Date.now()) / 1000));
    document.querySelector('#code-timer').textContent = seconds ? `Код действует ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Код истёк. Открой новый код.';
    if (!seconds) {
      document.querySelector('#club-code-value').textContent = '—';
      clearInterval(codeTimer);
    }
  };
  tick();
  codeTimer = setInterval(tick, 1000);
}

function demoStamp(type) {
  const code = readLocal(demoCodeKey, null);
  if (!code || code.type !== type || code.expiresAt <= Date.now()) throw new Error('Открой новый пробный код.');
  const next = nextClubBalance(readLocal(demoClubKey, state.club), type);
  if (!saveLocal(demoClubKey, next)) throw new Error('Пробную отметку не удалось сохранить.');
  saveLocal(demoCodeKey, null);
  state.club = next;
  sheet.close();
  refreshClubCard();
  showToast(type === 'reward' ? 'Подарок отмечен в демо' : 'Пробная отметка добавлена');
}

function changeFavorite(id) {
  if (!menu.some(dish => dish.id === id)) return;
  const selected = !state.favorites.has(id);
  if (selected) state.favorites.add(id);
  else state.favorites.delete(id);
  saveLocal(favoritesKey, Array.from(state.favorites));
  if (state.tab === 'club') main.innerHTML = clubPage();
  for (const element of document.querySelectorAll(`[data-action="favorite"][data-value="${id}"]`)) {
    element.classList.toggle('is-saved', selected);
    if (element.classList.contains('sheet-favorite')) {
      element.innerHTML = (selected ? 'В избранном' : 'В избранное') + icon('heart', 18);
    } else {
      element.setAttribute('aria-pressed', String(selected));
      element.setAttribute('aria-label', selected ? 'Убрать из избранного' : 'В избранное');
    }
  }
  haptic();
  showToast(selected ? 'В избранном' : 'Убрано из избранного');
}

async function copy(text) {
  await navigator.clipboard.writeText(text);
  showToast('Скопировано');
}

async function shareOffer(id) {
  const offer = state.offers.find(item => item.id === id);
  if (!offer) return;
  await sharePath('offer/' + id, `${offer.title} · Пельмень Хаус`);
}

async function shareLunch() {
  const { chosen } = state.lunch;
  if (!chosen) return;
  const dishes = [chosen.meal.title, chosen.drink?.title].filter(Boolean).join(' + ');
  await sharePath(lunchRoute(state.lunch), `Пойдём на обед в «Пельмень Хаус»? ${dishes} — ${money(chosen.total)}.`);
}

async function sharePath(path, text) {
  const url = launchLink(location.href, state.config.miniAppLink, path);
  if (telegram?.initData && telegram.openTelegramLink) {
    const link = new URL('https://t.me/share/url');
    link.search = new URLSearchParams({ url, text });
    telegram.openTelegramLink(link.href);
  } else if (navigator.share) {
    try { await navigator.share({ title: 'Пельмень Хаус', text, url }); }
    catch (error) { if (error.name !== 'AbortError') await copy(url); }
  } else {
    await copy(url);
  }
}

function updateFilter(button, selector, html) {
  markActive(button);
  document.querySelector(selector).innerHTML = html;
}

function markActive(button) {
  const group = button.parentElement;
  for (const chip of group.querySelectorAll('.chip')) {
    chip.classList.toggle('is-active', chip === button);
    chip.setAttribute('aria-pressed', String(chip === button));
  }
}

function readRoute() {
  const [page, id, mode, mealId, drinkId] = location.hash.slice(1).split('/');
  if (page === 'offer' && safeId(id)) return { tab: 'offers', offer: id };
  if (page === 'offers') return { tab: 'offers', audience: Object.hasOwn(audiences, id) ? id : 'all' };
  if (page === 'lunch') return { tab: 'lunch', lunch: selectLunch(id, mode, mealId, drinkId) };
  if (page === 'pickup') return { tab: 'pickup', pickup: { screen: id, id: Number(mode) } };
  if (page === 'game-night') return { tab: 'game-night' };
  return { tab: tabs.some(([key]) => key === page) ? page : 'home' };
}

function route() {
  const route = readRoute();
  if (sheet.open) sheet.close();
  state.tab = route.tab;
  if (route.audience) state.audience = route.audience;
  if (route.lunch) state.lunch = route.lunch;
  if (route.pickup) pickup.setRoute(route.pickup);
  render();
  window.scrollTo(0, 0);
  if (focusNextRoute) {
    main.focus({ preventScroll: true });
    focusNextRoute = false;
  }
  if (route.offer) showOffer(route.offer);
  if (state.tab === 'club') loadClub();
  if (state.tab === 'pickup') void pickup.refresh();
}

function refreshOffers() {
  if (!configReady) return Promise.resolve();
  if (offersRequest) return offersRequest;
  const request = state.config.demo ? Promise.resolve({ offers: readDemoOffers().filter(offer => isLive(offer)) })
    : api('/api/offers');
  offersRequest = request.then(({ offers }) => {
    const next = (offers || []).filter(offer => safeId(offer.id));
    const changed = state.offersLoading || state.offersError || JSON.stringify(next) !== JSON.stringify(state.offers);
    state.offers = next;
    state.offersError = false;
    return changed;
  }).catch(() => {
    state.offersError = true;
    state.offers = state.offers.filter(offer => isLive(offer));
    return true;
  }).then(changed => {
    state.offersLoading = false;
    if (!changed) return;
    if (state.tab === 'home') {
      document.querySelector('#home-offers').innerHTML = homeOffers();
    } else if (state.tab === 'offers') {
      document.querySelector('#offer-results').innerHTML = filterOffers();
      const deepLink = readRoute().offer;
      const currentOffer = activeSheet?.name === 'offer' ? activeSheet.value : deepLink;
      if (currentOffer && !state.offersError) showOffer(currentOffer);
    }
  }).finally(() => { offersRequest = null; });
  return offersRequest;
}

document.addEventListener('click', async event => {
  const link = event.target.closest('a');
  if (link?.classList.contains('skip-link')) {
    event.preventDefault();
    main.focus();
    return;
  }
  if (link?.hash && link.getAttribute('href')?.startsWith('#')) {
    if (location.hash !== link.hash) focusNextRoute = true;
    if (location.hash === link.hash) window.scrollTo(0, 0);
  }
  if (link?.hasAttribute('data-external') && telegram?.initData) {
    try {
      if (link.hostname === 't.me') telegram.openTelegramLink(link.href);
      else telegram.openLink(link.href);
      event.preventDefault();
    } catch { /* regular link remains available */ }
  }

  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const { action, value } = trigger.dataset;
  try {
    switch (action) {
      case 'location': showLocation(); break;
      case 'dish': showDish(value); break;
      case 'pickup-dish':
        pickup.add(value);
        sheet.close();
        focusNextRoute = true;
        location.hash = 'pickup';
        break;
      case 'offer': showOffer(value); break;
      case 'favorite': changeFavorite(value); break;
      case 'close': sheet.close(); break;
      case 'picker': showPicker(); break;
      case 'mood': showPicker(value); haptic(); break;
      case 'copy-offer': {
        const offer = state.offers.find(item => item.id === value);
        if (offer?.code) await copy(offer.code);
        break;
      }
      case 'show-coupon': {
        const code = document.querySelector('#coupon-code');
        if (code) {
          code.hidden = false;
          trigger.hidden = true;
          code.focus();
        }
        break;
      }
      case 'share-offer': await shareOffer(value); break;
      case 'share-lunch': await shareLunch(); break;
      case 'game-draw': drawGameCard(trigger); break;
      case 'share-game': await sharePath('game-night', 'Пельмени. Играем? Вытяни задание для нашей компании.'); break;
      case 'lunch-budget': setLunch(selectLunch(value, state.lunch.mode)); markActive(trigger); break;
      case 'lunch-mode': setLunch(selectLunch(state.lunch.budget, value)); markActive(trigger); break;
      case 'next-lunch': {
        const { options, chosen } = state.lunch;
        setLunch({ ...state.lunch, chosen: options[(options.indexOf(chosen) + 1) % options.length] });
        document.querySelector('[data-action="next-lunch"]')?.focus();
        haptic();
        break;
      }
      case 'category': state.category = value; updateFilter(trigger, '#menu-results', filterMenu()); break;
      case 'audience':
        state.audience = value;
        history.replaceState(null, '', value === 'all' ? '#offers' : '#offers/' + value);
        updateFilter(trigger, '#offer-results', filterOffers());
        break;
      case 'club-code':
        trigger.disabled = true;
        try { await showClubCode(value); } finally { trigger.disabled = false; }
        break;
      case 'reload-club': await loadClub(); break;
      case 'demo-stamp': demoStamp(value); break;
      case 'retry-offers': await refreshOffers(); break;
    }
  } catch (error) { showToast(error.message || 'Попробуй ещё раз'); }
});

main.addEventListener('input', event => {
  if (event.target.id !== 'menu-search') return;
  state.query = event.target.value;
  document.querySelector('#menu-results').innerHTML = filterMenu();
});

sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => {
  if (sheet.open) return;
  clearInterval(codeTimer);
  activeSheet = null;
  document.body.classList.remove('has-dialog');
  if (readRoute().offer) history.replaceState(null, '', '#offers');
  if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
  syncBack();
  if (state.tab === 'club' && !state.config.demo) loadClub();
});

function initTelegram() {
  if (!telegram?.initData) return;
  telegram.ready();
  telegram.expand();
  try {
    telegram.setHeaderColor('#f9eddf');
    telegram.setBackgroundColor('#f9eddf');
    telegram.setBottomBarColor('#f9eddf');
  } catch { /* old clients support a subset of color methods */ }
  const inset = () => {
    document.documentElement.style.setProperty('--tg-safe-bottom', `${telegram.safeAreaInset?.bottom || 0}px`);
  };
  inset();
  telegram.onEvent('safeAreaChanged', inset);
  telegram.onEvent('activated', () => {
    refreshOffers();
    if (state.tab === 'club') loadClub();
    if (state.tab === 'pickup') void pickup.refresh(true);
  });
  telegram.BackButton?.onClick(() => {
    if (sheet.open) sheet.close();
    else location.hash = 'home';
  });
  syncBack();
}

const initialStart = startRoute(telegram?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get('tgWebAppStartParam'));
const hasAppHash = /^(home|menu|offers|offer|club|lunch|game-night|pickup)(?:\/|$)/.test(location.hash.slice(1));
if (initialStart && !hasAppHash) {
  history.replaceState(null, '', '#' + initialStart);
}
window.addEventListener('hashchange', route);
pickup.bind(main);
window.addEventListener('storage', event => {
  if (state.config.demo && event.key === demoOffersKey) refreshOffers();
  if (state.config.demo && event.key === demoClubKey && state.tab === 'club') loadClub();
  if (state.config.demo && event.key === pickupDemoKey && state.tab === 'pickup') void pickup.refresh(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  refreshOffers();
  if (state.tab === 'club') loadClub();
  if (state.tab === 'pickup') void pickup.refresh(true);
});
setInterval(() => {
  if (!document.hidden) refreshOffers();
  if (!document.hidden && state.tab === 'club' && !sheet.open) loadClub();
}, 60000);

route();
initTelegram();
state.config = await appConfig();
configReady = true;
render();
await refreshOffers();
if (state.tab === 'club') loadClub();
if (state.tab === 'pickup') void pickup.refresh();

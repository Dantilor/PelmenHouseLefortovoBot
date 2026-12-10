import {
  assetUrl, audienceName, audiences, escapeHtml as h, isLive, mediaSource, money, pageLink, safeId, safeTheme,
  shortDate, siteBasePath, startRoute,
} from './core.js?v=20261210photos';
import { cafe, campaigns, categories, icon, menu, offers as contentOffers, tabs } from './content.js?v=20261210photos';
import { createPicker, moods } from './picker.js?v=20261210photos';
import { defaultLunchRoute, lunchBudgets, lunchRoute, selectLunch } from './lunch.js?v=20261210photos';
import { createTableDeck, gameCardFaces, gameNightPage, gameNightTile } from './game-night.js?v=20261210photos';

const main = document.querySelector('#main');
const sheet = document.querySelector('#sheet');
const sheetContent = document.querySelector('#sheet-content');
const footer = document.querySelector('#footer');
const toast = document.querySelector('#toast');
const tableDeck = createTableDeck();
const picker = createPicker();
let pickerMood = 'any';
let pickerBudget = 0;
let pickerDraw;
const sheetTrail = [];
const routeTrail = [];
let lastRoute = '';
let returning = false;
const state = {
  tab: 'home', category: 'all', query: '', audience: 'all',
  offers: contentOffers.filter(offer => safeId(offer.id) && isLive(offer)),
  pickerResult: null, lunch: selectLunch(),
};

const featured = ['value-combo', 'lunch', 'bright-combo'].map(id => menu.find(dish => dish.id === id));
const moscowTime = new Intl.DateTimeFormat('ru-RU', {
  hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Moscow',
});
let toastTimeout;
let modalOpener;
let focusNextRoute = false;

function externalLink(url, label, className = '', iconName = 'north') {
  return `<a href="${h(url)}" class="${className}" target="_blank" rel="noopener noreferrer">${label}${iconName ? icon(iconName, 18) : ''}</a>`;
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

function sectionHeader(title, link = '') {
  return `<div class="section-heading"><h2>${title}</h2>${link}</div>`;
}

function dishVisual(dish, className = '', loading = 'lazy') {
  return dish.image
    ? `<img class="${className}" src="${h(dish.image)}" alt="" loading="${loading}" decoding="async">`
    : `<span class="dish-art art-${dish.category} ${className}" aria-hidden="true"><small>${h(categories[dish.category])}</small>${icon(['drinks', 'hot'].includes(dish.category) ? 'sparkle' : 'dumpling', 76)}<em>хаус.</em></span>`;
}

function productCard(dish, index = 0) {
  return `<article class="product">
    <button type="button" class="product-open" data-action="dish" data-value="${dish.id}" aria-label="${h(dish.title)}, ${money(dish.price)}">
      <span class="product-image">${dishVisual(dish, '', index < 4 ? 'eager' : 'lazy')}</span>
      <span class="product-body">
        <span class="product-name">${h(dish.title)}</span>
        <span class="product-description">${h(dish.caption)}</span>
        <span class="product-bottom"><strong>${dish.prices?.length > 1 ? 'от ' : ''}${money(dish.price)}</strong><span class="product-arrow">${icon('arrow', 19)}</span></span>
      </span>
    </button>
  </article>`;
}

function offerCard(offer) {
  const image = mediaSource(offer.image);
  return `<article class="offer-card offer-${safeTheme(offer.theme)} ${image ? 'has-photo' : ''}">
    <button type="button" class="offer-open" data-action="offer" data-value="${h(offer.id)}">
      ${image ? `<span class="offer-photo"><img src="${h(image)}" loading="lazy" alt="" decoding="async"></span>` : `<span class="offer-doodle">${icon(offer.audience === 'neighbor' ? 'pin' : 'gift', 120)}</span>`}
      <span class="offer-meta"><span>${audienceName(offer.audience)}</span></span>
      <span class="offer-copy"><strong>${h(offer.title)}</strong><span>${h(offer.benefit)}</span></span>
      <span class="offer-arrow">${icon('arrow', 23)}</span>
    </button>
  </article>`;
}

function studentBanner() {
  return `<section class="student-banner" aria-label="Вкусная перемена">
    <div class="student-banner-copy"><span class="campaign-eyebrow">Твоё место в Лефортове</span><h2>Заходи<br>на вкусную<br>перемену.</h2>
      <p>Пельмени, любимый напиток и время выдохнуть. Выбирай, что тебе по вкусу.</p>
      ${navLink(defaultLunchRoute, 'Найти свой обед', 'btn btn-dark', false)}</div>
    <figure><img src="assets/student-campaign.webp" alt="Промоиллюстрация: девушка с ягодным напитком и пельменями" loading="lazy" width="1122" height="1402"></figure>
  </section>`;
}

function campaignCard(campaign) {
  const dish = menu.find(item => item.id === campaign.dishId);
  return `<article class="campaign-card"><button type="button" data-action="campaign" data-value="${campaign.id}">
    <span class="campaign-photo">${dishVisual(dish)}<b>${money(dish.price)}</b></span>
    <span class="campaign-card-copy"><span class="campaign-eyebrow">${h(campaign.eyebrow)} · набор из меню</span><strong>${h(campaign.title)}</strong><span>${h(campaign.benefit)}</span><small>Состав и условия ${icon('chevron', 16)}</small></span>
  </button></article>`;
}

function homeOffers() {
  return `<section class="home-section">${sectionHeader('Повод заглянуть', navLink('offers', 'Все предложения'))}
    ${studentBanner()}<div class="campaign-grid">${campaigns.map(campaignCard).join('')}</div></section>`;
}

function home() {
  return `<section class="hero" aria-labelledby="page-title">
    <div class="hero-copy">
      <h1 id="page-title">Горячая<br>перемена.</h1>
      <p>Пельмени, комбо и ягодный морс<br class="desktop-break"> в двух шагах от МЭИ.</p>
    </div>
    <div class="hero-art">
      <div class="hero-bowl"><img class="hero-food" src="${assetUrl('assets/hero-pelmeni-v2.webp')}" alt="Горячие пельмени со сметаной и укропом" fetchpriority="high" width="1536" height="1024">
        <div class="bowl-brand" aria-hidden="true"><img src="assets/brand-label.svg" alt=""><span>пельмень<br>хаус</span></div></div>
      <div class="hero-heat" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>
    <div class="hero-actions">${navLink(defaultLunchRoute, 'Обед от 309 ₽', 'btn btn-dark hero-lunch', false)}</div>
  </section>
  <div class="home-quick home-quick-single">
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

  <section class="home-section perk-grid" aria-label="Подбор обеда">
    <div class="perk perk-picker">
      <div class="perk-icon">${icon('menu', 29)}</div>
      <div><h2>Собери обед</h2><p>Четыре бюджета, готовые комбо и свои сочетания. Найди вкусную перемену.</p></div>
      ${navLink(defaultLunchRoute, 'Выбрать обед', 'btn btn-dark')}
    </div>
    <div class="perk perk-mood"><div class="perk-icon">${icon('dice', 29)}</div><div><h2>Не знаешь, что взять?</h2><p>Выбери настроение и бюджет. Мы найдём несколько вкусных идей.</p></div>${button('Помоги выбрать', 'picker', 'btn btn-dark', 'dice')}</div>
  </section>`;
}

function backBar() {
  return `<div class="back-bar">${button('Назад', 'back', 'back-button', 'back')}<span>Лефортово · Пельмень Хаус</span></div>`;
}

function pageHeader(title, description, side = '') {
  return `${backBar()}<div class="page-heading"><div><h1 id="page-title">${title}</h1><p>${description}</p></div>${side}</div>`;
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
    ${pageHeader('Меню', 'Твоя классика. И кое-что новое.', `<div class="menu-actions">
      ${navLink(defaultLunchRoute, 'Обед по бюджету', 'btn btn-orange')}
      ${button('Помоги выбрать', 'picker', 'btn btn-outline', 'dice')}</div>`)}
    <div class="menu-tools">
      <label class="search">${icon('search', 21)}<input id="menu-search" type="search" placeholder="Найти блюдо" aria-label="Найти блюдо" value="${h(state.query)}"></label>
      ${chips(categories, state.category, 'category', 'Категории меню')}
    </div>
    <div class="product-grid menu-products" id="menu-results" aria-live="polite">${filterMenu()}</div>
    <div class="page-note"><p>Меню сверено с карточкой кафе 10 декабря 2026. Варианты порций, цены и наличие уточняй в кафе.</p>${externalLink(cafe.source, 'Меню в Яндекс Картах', 'text-link')}</div>
  </section>`;
}

function lunchItem(dish) {
  return `<button type="button" class="lunch-item" data-action="dish" data-value="${dish.id}">
    ${dishVisual(dish)}
    <span><strong>${h(dish.title)}</strong><small class="lunch-caption">${h(dish.caption)}</small><small>${money(dish.price)}</small></span>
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
      <p class="lunch-check-label">${chosen.ready ? 'ГОТОВЫЙ НАБОР · НАПИТОК ВНУТРИ' : 'ТВОЁ СОЧЕТАНИЕ'}</p>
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
    ${pageHeader('Обед по бюджету', 'Вкусно по твоим правилам. Всё в пределах бюджета.')}
    <div class="lunch-controls">
      <div><span>Сколько потратим?</span>${chips(choices, String(budget), 'lunch-budget', 'Бюджет обеда')}</div>
      <div><span>Как соберём?</span>${chips({ combo: 'Готовые наборы', drink: 'Блюдо + напиток', meal: 'Только блюдо' }, mode, 'lunch-mode', 'Состав обеда')}</div>
    </div>
    <div class="lunch-result" id="lunch-result" aria-live="polite">${lunchResult()}</div>
    <div id="lunch-alternatives">${lunchAlternatives()}</div>
    <div class="page-note"><p>Это подбор из меню, без скидки за сочетание. Заказ — в кафе или на сайте.</p>${externalLink(cafe.order, 'Заказать онлайн', 'text-link')}</div>
  </section>`;
}

function lunchAlternatives() {
  const { options, chosen } = state.lunch;
  const start = Math.floor(Math.max(0, options.indexOf(chosen)) / 6) * 6;
  return `<section class="lunch-more"><div class="section-heading"><h2>Есть ещё варианты</h2><span>${options.length} в бюджете</span></div>
    <div class="lunch-option-grid">${options.slice(start, start + 6).map((plan, index) => `<button type="button" class="lunch-option ${plan === chosen ? 'is-selected' : ''}" data-action="choose-lunch" data-value="${start + index}" aria-pressed="${plan === chosen}">
      <span>${plan.ready ? 'Готовый набор' : plan.drink ? '+ ' + h(plan.drink.title) : h(categories[plan.meal.category])}</span><strong>${h(plan.meal.title)}</strong><b>${money(plan.total)}</b></button>`).join('')}</div></section>`;
}

function setLunch(next) {
  state.lunch = next;
  history.replaceState(null, '', '#' + lunchRoute(next));
  document.querySelector('#lunch-result').innerHTML = lunchResult();
  document.querySelector('#lunch-alternatives').innerHTML = lunchAlternatives();
}

function empty(iconName, title, copy, action = '') {
  return `<div class="empty"><span class="empty-icon">${icon(iconName, 28)}</span><strong>${title}</strong><p>${copy}</p>${action}</div>`;
}

function filterOffers() {
  const offers = state.offers.filter(offer => state.audience === 'all' || state.audience === offer.audience);
  if (offers.length) return offers.map(offerCard).join('');
  if (state.offers.length) return empty('ticket', 'В этой категории пока пусто', 'Другие предложения есть во вкладке «Все акции».');
  return empty('ticket', 'Здесь скоро будут акции', 'Новые предложения появятся в этом разделе.');
}

function offersPage() {
  return `<section class="page">
    ${pageHeader('Повод зайти', 'Для твоей перемены, вечера дома и встречи с друзьями.')}
    ${studentBanner()}
    <div class="section-heading campaign-heading"><h2>Три повода. Твой выбор.</h2></div>
    <div class="campaign-grid">${campaigns.map(campaignCard).join('')}</div>
    <p class="offers-note">Наборы по ценам меню кафе. Состав и условия — в каждой карточке. Новые акции объявим здесь после согласования.</p>
    <div class="offer-grid all-offers" id="offer-results" aria-live="polite">${state.offers.map(offerCard).join('')}</div>
  </section>`;
}

function showCampaign(id) {
  const campaign = campaigns.find(item => item.id === id);
  if (!campaign) return;
  const dish = menu.find(item => item.id === campaign.dishId);
  openSheet('campaign', h(campaign.title), `<div class="dish-detail-visual">${dishVisual(dish)}</div>
    <span class="campaign-eyebrow">${h(campaign.eyebrow)} · набор из меню</span>
    <p class="campaign-dish-name">${h(dish.title)}</p><strong class="sheet-price">${money(dish.price)}</strong>
    <p class="sheet-copy">${h(campaign.copy)}</p><h3 class="campaign-conditions-title">Состав и условия</h3>
    <ul class="campaign-conditions">${campaign.conditions.map(text => `<li>${h(text)}</li>`).join('')}</ul>
    <div class="sheet-actions">${externalLink(cafe.order, 'Заказать на сайте', 'btn btn-dark')}
    ${campaign.id === 'company-menu' ? navLink('game-night', 'Игры за столом', 'btn btn-outline', false) : ''}
    ${button('Как дойти', 'location', 'btn btn-outline', 'pin')}</div>`);
}

function updateNav() {
  const current = { lunch: 'menu', 'game-night': 'home' }[state.tab] || state.tab;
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
    ${externalLink(cafe.map, 'На карте', 'text-link')}</div>
  </div>`;
}

function render() {
  document.body.dataset.screen = state.tab;
  main.innerHTML = ({
    home, menu: menuPage, offers: offersPage, lunch: lunchPage,
    'game-night': () => backBar() + gameNightPage(tableDeck.current),
  })[state.tab]();
  updateNav();
  renderFooter();
}

function drawGameCard(trigger) {
  const card = tableDeck.draw();
  trigger.innerHTML = gameCardFaces(card, true);
  trigger.setAttribute('aria-label', 'Вытянуть ещё карту');
  document.querySelector('#game-hint').textContent = 'Нажми, чтобы вытянуть следующую карту';
  document.querySelector('#game-reader').textContent = card.title + '. ' + card.prompt;
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 2600);
}

function openSheet(name, title, content, image = '', value = '') {
  const alreadyOpen = sheet.open;
  if (alreadyOpen && sheet.dataset.kind !== name) sheetTrail.push({ kind: sheet.dataset.kind, html: sheetContent.innerHTML, scroll: sheet.scrollTop, opener: document.activeElement });
  if (!alreadyOpen) modalOpener = document.activeElement;
  sheet.dataset.kind = name;
  sheetContent.innerHTML = `<div class="sheet-grip"></div>
    <button type="button" class="sheet-back back-button" data-action="back">${icon('back', 18)}Назад</button>
    <button type="button" class="sheet-close icon-btn" data-action="close" aria-label="Закрыть">${icon('close')}</button>
    ${name === 'offer' ? `<div class="brand coupon-brand" aria-hidden="true"><img src="${assetUrl('assets/logo.webp')}" alt="" width="46" height="46"><span>пельмень<br>хаус</span></div>` : ''}
    ${image ? `<div class="sheet-image"><img src="${h(image)}" alt=""></div>` : ''}
    <div class="sheet-inner"><h2 id="sheet-title">${title}</h2>${content}</div>`;
  if (!sheet.open) sheet.showModal();
  if (alreadyOpen) (sheet.querySelector('[aria-pressed=true]') || sheet.querySelector('.sheet-close')).focus();
  document.body.classList.add('has-dialog');
}

function showDish(id) {
  const dish = menu.find(item => item.id === id);
  if (!dish) return;
  openSheet('dish', h(dish.title), `<div class="dish-detail-visual">${dishVisual(dish)}</div><p class="sheet-copy">${h(dish.caption)}</p>
    <strong class="sheet-price">${dish.prices?.length > 1 ? dish.prices.map(money).join(' / ') : money(dish.price)}</strong>
    ${dish.prices?.length > 1 ? '<p class="portion-note">В меню есть два варианта цены. Размер порции уточняй в кафе или в полном меню.</p>' : ''}
    <div class="sheet-actions">${externalLink(cafe.order, 'Заказать на сайте', 'btn btn-dark')}</div>`);
}

function offerTerms(offer) {
  return offer.endsAt ? `До ${shortDate(offer.endsAt)}, ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }).format(new Date(offer.endsAt))} МСК` : '';
}

function showOffer(id) {
  const offer = state.offers.find(item => item.id === id);
  if (!offer) {
    openSheet('offer-missing', 'Акция недоступна', '<p class="sheet-copy">Посмотри, какие предложения есть сейчас.</p>' + button('К акциям', 'close', 'btn btn-dark'));
    return;
  }
  const terms = offerTerms(offer);
  const game = offer.action === 'game-night';
  const image = mediaSource(offer.image);
  openSheet('offer', h(offer.title), `${offer.audience !== 'all' || terms ? `<div class="sheet-meta"><span>${audienceName(offer.audience)}</span>${terms ? `<span>${terms}</span>` : ''}</div>` : ''}
    <div class="coupon-ticket ${image ? 'coupon-ticket-photo' : ''}">
      <img src="${h(image || assetUrl('assets/coupon-pelmen.webp'))}" alt="" decoding="async">
      <strong>${h(offer.benefit)}</strong>
    </div>
    <p class="sheet-copy">${h(offer.description)}</p>
    ${offer.code ? `<button type="button" class="coupon-code" id="coupon-code" hidden data-action="copy-offer" data-value="${h(id)}">
      <span><small>Код для кассы</small><strong>${h(offer.code)}</strong></span>${icon('copy', 22)}</button>
      <button type="button" class="btn btn-dark coupon-reveal" aria-controls="coupon-code" data-action="show-coupon">Показать на кассе</button>` : ''}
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
    ${externalLink(cafe.map, 'На карте', 'btn btn-outline')}</div>`, assetUrl('assets/venue2.webp'));
}

function showPicker(mood = pickerMood, budget = pickerBudget, redraw = true) {
  pickerMood = Object.hasOwn(moods, mood) ? mood : 'any';
  pickerBudget = [350, 400, 500, 600].includes(Number(budget)) ? Number(budget) : 0;
  if (redraw || !pickerDraw) pickerDraw = picker.draw(pickerMood, pickerBudget);
  const { result, count } = pickerDraw;
  openSheet('picker', 'Что тебе хочется?', `<p class="sheet-copy">${moods[pickerMood].reason}.</p>
    ${chips(Object.fromEntries(Object.entries(moods).map(([id, mood]) => [id, mood.label])), pickerMood, 'mood', 'Настроение')}
    <p class="picker-label">И уложиться в…</p>
    ${chips({ 350: '350 ₽', 400: '400 ₽', 500: '500 ₽', 600: '600 ₽', any: 'Без лимита' }, pickerBudget ? String(pickerBudget) : 'any', 'picker-budget', 'Бюджет рекомендации')}
    <div class="picker-results">${result.length ? result.map(dish => `<button type="button" class="picker-result" data-action="dish" data-value="${dish.id}">
      ${dishVisual(dish)}<span><strong>${h(dish.title)}</strong><span>${money(dish.price)}</span></span>${icon('chevron', 23)}</button>`).join('') : empty('menu', 'Поменяем условия?', 'С этим бюджетом подходящих блюд нет. Выбери другую сумму или настроение.')}</div>
    <p class="portion-note">${count ? 'Подходит ' + count + ' позиций из меню. Состав и порцию можно уточнить в карточке.' : pickerMood === 'company' ? 'Сеты на компанию стоят от 789 ₽.' : 'Попробуй другой бюджет или настроение.'}</p>
    ${count > result.length ? button('Ещё идеи', 'picker-next', 'btn btn-dark', 'refresh') : ''}`);
}

function goBack() {
  if (sheet.open) {
    const previous = sheetTrail.pop();
    if (previous) {
      sheet.dataset.kind = previous.kind;
      sheetContent.innerHTML = previous.html;
      sheet.scrollTop = previous.scroll;
      (previous.opener?.isConnected ? previous.opener : sheet.querySelector('.sheet-back')).focus();
    } else sheet.close();
    return;
  }
  returning = true;
  focusNextRoute = true;
  location.hash = routeTrail.pop() || 'home';
}

async function copy(text) {
  await navigator.clipboard.writeText(text);
  showToast('Скопировано');
}

async function sharePath(path, text) {
  const url = pageLink(location.href, path);
  if (navigator.share) {
    try { await navigator.share({ title: 'Пельмень Хаус', text, url }); }
    catch (error) { if (error.name !== 'AbortError') await copy(url); }
  } else {
    await copy(url);
  }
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
  if (page === 'game-night') return { tab: 'game-night' };
  return { tab: tabs.some(([key]) => key === page) ? page : 'home' };
}

function route() {
  const currentRoute = location.hash.slice(1) || 'home';
  if (!returning && lastRoute && currentRoute !== lastRoute) routeTrail.push(lastRoute);
  returning = false;
  lastRoute = currentRoute;
  const route = readRoute();
  if (sheet.open) sheet.close();
  state.tab = route.tab;
  if (route.audience) state.audience = route.audience;
  if (route.lunch) state.lunch = route.lunch;
  render();
  window.scrollTo(0, 0);
  if (focusNextRoute) {
    main.focus({ preventScroll: true });
    focusNextRoute = false;
  }
  if (route.offer) showOffer(route.offer);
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

  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const { action, value } = trigger.dataset;
  try {
    switch (action) {
      case 'back': goBack(); break;
      case 'location': showLocation(); break;
      case 'dish': showDish(value); break;
      case 'offer': showOffer(value); break;
      case 'campaign': showCampaign(value); break;
      case 'close': sheet.close(); break;
      case 'picker': showPicker(); break;
      case 'mood': showPicker(value); break;
      case 'picker-budget': showPicker(pickerMood, Number(value)); break;
      case 'picker-next': showPicker(); break;
      case 'choose-lunch': {
        const chosen = state.lunch.options[Number(value)];
        if (chosen) { setLunch({ ...state.lunch, chosen }); document.querySelector(`[data-action="choose-lunch"][data-value="${value}"]`)?.focus(); }
        break;
      }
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
        break;
      }
      case 'category': state.category = value; updateFilter(trigger, '#menu-results', filterMenu()); break;
      case 'audience':
        state.audience = value;
        history.replaceState(null, '', value === 'all' ? '#offers' : '#offers/' + value);
        updateFilter(trigger, '#offer-results', filterOffers());
        break;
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
  sheetTrail.length = 0;
  document.body.classList.remove('has-dialog');
  if (readRoute().offer) history.replaceState(null, '', '#offers');
  if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
});

const startParam = new URLSearchParams(location.search).get('tgWebAppStartParam');
const initialStart = startRoute(startParam || '');
const hasAppHash = /^(home|menu|offers|offer|lunch|game-night)(?:\/|$)/.test(location.hash.slice(1));
if (initialStart && !hasAppHash) {
  history.replaceState(null, '', '#' + initialStart);
}
if (startParam) {
  const clean = new URL(location.href);
  clean.searchParams.delete('tgWebAppStartParam');
  clean.pathname = siteBasePath(clean.pathname);
  history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
}
window.addEventListener('hashchange', route);
route();

import { cafe, icon, menu } from './content.js';
import { escapeHtml as h, money, readLocal, saveLocal } from './core.js';
import { pickupClient } from './pickup-client.js';
import {
  isPickupKey, maxDishQuantity, maxPickupQuantity, moscowDayStart, orderLabels, pickupDate, pickupItems, pickupTime,
} from './pickup-model.js';

const cartKey = 'pelmen-house-pickup-cart';
const receiptsKey = 'pelmen-house-pickup-receipts';
const pendingKey = 'pelmen-house-pickup-pending';
const dishes = new Map(menu.map(dish => [dish.id, dish]));
const active = ['pending', 'confirmed', 'ready'];
const statusCopy = {
  pending: 'Кафе проверит заказ и подтвердит время. Статус обновится на этом экране.',
  confirmed: 'Кухня приняла заказ. Покажите номер при выдаче.',
  ready: 'Покажите номер заказа на кассе и оплатите при выдаче.',
  collected: 'Заказ выдан. Приятного аппетита!',
  cancelled: 'Заказ отменён. Можно выбрать другое время и оформить новый.',
};

const action = (name, value = '') => `data-pickup="${name}" data-value="${h(value)}"`;
const chip = (label, name, value, pressed) =>
  `<button type="button" class="pickup-chip" ${action(name, value)} aria-pressed="${pressed}">${label}</button>`;
const errorText = error => error?.status ? error.message : 'Связь прервалась. Попробуйте ещё раз.';

export function createPickupUi({ config, telegram }) {
  const storedCart = readLocal(cartKey, null);
  let cart = pickupItems(storedCart)?.items.map(({ id, quantity }) => ({ id, quantity })) || [];
  let cartStarted = Array.isArray(storedCart);
  const storedReceipts = readLocal(receiptsKey, []);
  let receipts = Array.isArray(storedReceipts) ? storedReceipts.filter(row => isPickupKey(row?.key) && row.order?.id) : [];
  let pending = readLocal(pendingKey, '');
  let screen = 'form';
  let orderId = null;
  let schedule = null;
  let selectedDay = null;
  let selectedAt = null;
  let name = '';
  let notify = false;
  let permissionPending = false;
  let allTimes = false;
  let picking = false;
  let submitting = false;
  let refreshing = false;
  let problem = '';
  let retrying = false;
  let mounted = false;

  const client = () => pickupClient(config()?.demo);
  const currentReceipt = () => receipts.find(row => row.order.id === orderId);
  const basket = () => pickupItems(cart);
  const canNotify = () => Boolean(config()?.pickupNotifications && telegram?.initData
    && (telegram.initDataUnsafe?.user?.allows_write_to_pm
      || (typeof telegram.requestWriteAccess === 'function' && telegram.isVersionAtLeast?.('6.9'))));

  function storeCart() {
    cartStarted = true;
    saveLocal(cartKey, cart);
  }

  function remember(key, order) {
    const current = receipts.find(row => row.key === key);
    if (current?.order.revision > order.revision || JSON.stringify(current?.order) === JSON.stringify(order)) return false;
    if (current) current.order = order;
    else receipts = [{ key, order }, ...receipts];
    saveLocal(receiptsKey, receipts);
    return true;
  }

  function orderPlaced(key, order) {
    remember(key, order);
    pending = '';
    saveLocal(pendingKey, '');
    cart = [];
    storeCart();
    selectedAt = null;
    schedule = null;
    name = '';
    notify = false;
    picking = false;
    if (document.querySelector('#pickup-view') && screen === 'form') {
      location.hash = `pickup/order/${order.id}`;
    }
  }

  function updateSlots(data) {
    schedule = data;
    const days = Array.from(new Set(data.slots.map(moscowDayStart)));
    if (!days.includes(selectedDay)) selectedDay = days[0] ?? null;
    const times = data.slots.filter(at => moscowDayStart(at) === selectedDay);
    if (!times.includes(selectedAt)) selectedAt = times[0] ?? null;
  }

  function editQuantity(id, change) {
    if (!dishes.has(id)) return;
    const current = cart.find(item => item.id === id)?.quantity || 0;
    const quantity = current + change;
    if (quantity < 0 || quantity > maxDishQuantity || (basket()?.count || 0) + change > maxPickupQuantity) return;
    if (!quantity) cart = cart.filter(item => item.id !== id);
    else if (!current) cart.push({ id, quantity });
    else cart.find(item => item.id === id).quantity = quantity;
    storeCart();
    problem = '';
  }

  function quantityButtons(dish, quantity) {
    return `<div class="pickup-quantity" aria-label="Количество порций">
      <button type="button" ${action('less', dish.id)} aria-label="Убрать порцию — ${h(dish.title)}">−</button>
      <output>${quantity}</output>
      <button type="button" ${action('more', dish.id)} aria-label="Добавить порцию — ${h(dish.title)}"
        ${quantity >= maxDishQuantity || basket()?.count >= maxPickupQuantity ? 'disabled' : ''}>+</button>
    </div>`;
  }

  function cartMarkup() {
    if (!cart.length) {
      return `<div class="pickup-empty"><span>${icon('menu', 28)}</span><strong>Выберите блюдо для самовывоза</strong></div>`;
    }
    return cart.map(({ id, quantity }, index) => {
      const dish = dishes.get(id);
      return `<article class="${index === 0 ? 'pickup-cover' : 'pickup-line'}">
        <img src="./assets/${id}.webp" alt="" decoding="async">
        <div class="pickup-dish-info"><div><strong>${h(dish.title)}</strong><span>${money(dish.price * quantity)}</span></div>
          ${quantityButtons(dish, quantity)}</div>
      </article>`;
    }).join('');
  }

  function menuPicker() {
    if (!picking) return '';
    return `<div class="pickup-menu">${menu.map(dish => `<button type="button" ${action('add-menu', dish.id)}
      ${(cart.find(item => item.id === dish.id)?.quantity || 0) >= maxDishQuantity || basket()?.count >= maxPickupQuantity ? 'disabled' : ''}>
      <img src="./assets/${dish.id}.webp" alt="" loading="lazy">
      <span><strong>${h(dish.title)}</strong><small>${money(dish.price)}</small></span><span aria-hidden="true">+</span>
    </button>`).join('')}</div>`;
  }

  function slotMarkup() {
    if (!schedule) return `<p class="pickup-note">${refreshing ? 'Загружаем свободное время…' : 'Время самовывоза пока недоступно.'}</p>
      <button class="btn btn-outline" type="button" ${action('refresh')}>Обновить время</button>`;
    if (!schedule.enabled) return `<p class="pickup-note">Кафе пока не принимает предзаказы.</p>`;
    if (!schedule.slots.length) return '<p class="pickup-note">На сегодня и завтра свободного времени нет.</p>';
    const days = Array.from(new Set(schedule.slots.map(moscowDayStart)));
    const times = schedule.slots.filter(at => moscowDayStart(at) === selectedDay);
    const shown = allTimes ? times : times.slice(0, 3);
    if (!allTimes && selectedAt && !shown.includes(selectedAt)) shown[shown.length - 1] = selectedAt;
    return `<div class="pickup-days" aria-label="День самовывоза">
      ${days.map(day => chip(pickupDate(day, schedule.now), 'day', day, day === selectedDay)).join('')}
      </div>
      <div class="pickup-times${allTimes ? ' pickup-times-all' : ''}" aria-label="Время по Москве">
        ${shown.map(at => chip(pickupTime(at), 'time', at, at === selectedAt)).join('')}
      </div>
      ${times.length > 3 ? `<button type="button" class="text-link pickup-more-times" ${action('all-times')} aria-expanded="${allTimes}">
        ${allTimes ? 'Свернуть' : 'Все варианты времени'} ${icon('chevron', 14)}</button>` : ''}`;
  }

  function formView() {
    const orderList = receipts.length ? '<a class="text-link pickup-history" href="#pickup/orders">Мои заказы</a>' : '';
    const total = basket()?.total || 0;
    return `<div class="pickup-heading">
      <div><h1 id="page-title">Заберу к…</h1><p>Выбери время самовывоза</p></div>
    </div>
    <form id="pickup-form" class="pickup-layout" aria-busy="${submitting}">
      <div class="pickup-basket">
        ${cartMarkup()}
        <button type="button" class="btn btn-outline pickup-menu-toggle" ${action('menu')} aria-expanded="${picking}">
          ${picking ? 'Готово' : cart.length ? 'Добавить блюдо' : 'Выбрать блюдо'} ${icon(picking ? 'check' : 'menu', 17)}
        </button>
        ${menuPicker()}
      </div>
      <div class="pickup-checkout">
        ${slotMarkup()}
        <label class="pickup-field"><span>Имя для выдачи</span><input name="pickup-name" value="${h(name)}"
          maxlength="48" autocomplete="given-name" placeholder="По желанию"></label>
        ${canNotify() ? `<button type="button" class="pickup-notify" ${action('notify')} aria-pressed="${notify}"
          ${permissionPending ? 'disabled' : ''}>${icon(notify ? 'check' : 'bell', 18)} Уведомить о готовности в Telegram</button>` : ''}
        <div class="pickup-total"><span>Итого</span><strong>${money(total)}</strong></div>
        <button type="submit" class="btn btn-dark pickup-submit" ${submitting || !total || !selectedAt ? 'disabled' : ''}>
          ${submitting ? 'Отправляем заказ…' : 'Подтвердить заказ'}
        </button>
        <p class="pickup-note">Оплата при выдаче · ${cafe.address}</p>
        ${orderList}
        ${config()?.demo ? '<p class="pickup-note pickup-demo-note">Демо. Заказ появится в панели кафе в этом браузере.</p>' : ''}
        <p class="pickup-problem" role="status" ${problem ? '' : 'hidden'}>${h(problem)}</p>
      </div>
    </form>`;
  }

  function receiptView() {
    const order = currentReceipt()?.order;
    if (!order) return `<div class="pickup-heading"><div><h1 id="page-title">Заказ</h1>
      <p>Откройте заказ на устройстве, с которого его оформили.</p></div></div>
      <a class="btn btn-dark" href="#pickup">К самовывозу</a>`;

    const badge = order.status === 'ready' ? 'pickup-ready' : '';
    const notification = {
      requested: 'Пришлём сообщение в Telegram, когда заказ будет готов.',
      queued: 'Отправляем уведомление в Telegram.',
      sending: 'Отправляем уведомление в Telegram.',
      sent: 'Уведомление отправлено в Telegram.',
      failed: 'Уведомление в Telegram не доставлено. Статус заказа актуален здесь.',
    }[order.notification] || '';
    return `<div class="pickup-heading">
      <div><h1 id="page-title">Заказ ${h(order.number)}</h1><p>${pickupDate(order.pickupAt)} в ${pickupTime(order.pickupAt)} · ${cafe.address}</p></div>
      <a class="btn btn-outline" href="#pickup/orders">Мои заказы</a>
    </div>
    <div class="pickup-receipt-layout">
      <article class="pickup-receipt ${badge}">
        <span class="pickup-receipt-icon">${icon(order.status === 'ready' ? 'check' : 'clock', 30)}</span>
        <h2 aria-live="polite">${orderLabels[order.status]}</h2><p>${statusCopy[order.status]}</p>
        ${notification ? `<p class="pickup-note">${notification}</p>` : ''}
        ${active.includes(order.status) ? `<button type="button" class="btn btn-outline" ${action('refresh')}>Обновить статус</button>` : ''}
        ${order.status === 'pending' ? `<button type="button" class="text-link pickup-cancel" ${action('cancel')} ${submitting ? 'disabled' : ''}>Отменить заказ</button>` : ''}
        ${order.status === 'confirmed' ? `<a class="text-link pickup-cancel" href="${cafe.phoneLink}">Позвонить в кафе</a>` : ''}
        <p class="pickup-problem" role="status" ${problem ? '' : 'hidden'}>${h(problem)}</p>
      </article>
      <div class="pickup-receipt-items">
        <h2>Состав заказа</h2>
        <ul>${order.items.map(item => `<li><span>${h(item.title)} × ${item.quantity}</span><strong>${money(item.unitPrice * item.quantity)}</strong></li>`).join('')}</ul>
        <div class="pickup-total"><span>К оплате при выдаче</span><strong>${money(order.total)}</strong></div>
        <a class="btn btn-dark" href="#pickup">Новый заказ</a>
      </div>
    </div>`;
  }

  function orderListView() {
    return `<div class="pickup-heading"><div><h1 id="page-title">Мои заказы</h1></div>
      <a class="btn btn-dark" href="#pickup">Новый заказ</a></div>
      <div class="pickup-order-list">${receipts.length ? receipts.map(({ order }) => `<a class="pickup-order-link" href="#pickup/order/${order.id}">
        <span><strong>${h(order.number)}</strong><small>${pickupDate(order.pickupAt)} в ${pickupTime(order.pickupAt)}</small></span>
        <span><strong>${orderLabels[order.status]}</strong><small>${money(order.total)}</small></span>${icon('chevron', 19)}
      </a>`).join('') : '<p>Здесь будут ваши предзаказы.</p>'}</div>`;
  }

  function view() {
    return { form: formView, order: receiptView, orders: orderListView }[screen]();
  }

  function redraw() {
    const root = document.querySelector('#pickup-view');
    if (!root) return;
    const old = document.activeElement;
    const wasInside = root.contains(old);
    const { pickup, value } = old?.dataset || {};
    const field = old?.getAttribute('name');
    root.innerHTML = view();
    if (wasInside && pickup) {
      [...root.querySelectorAll('[data-pickup]')].find(el =>
        el.dataset.pickup === pickup && el.dataset.value === value)?.focus({ preventScroll: true });
    } else if (wasInside && field === 'pickup-name') {
      root.querySelector('[name="pickup-name"]')?.focus({ preventScroll: true });
    }
  }

  function setRoute(next = {}) {
    screen = ['orders', 'order'].includes(next.screen) ? next.screen : 'form';
    orderId = next.id;
    problem = '';
    if (screen === 'form' && !cartStarted) {
      cart = [{ id: 'classic', quantity: 1 }];
      storeCart();
    }
  }

  async function refresh(silent = false) {
    if (!config() || refreshing || submitting || !document.querySelector('#pickup-view')) return;
    const activeScreen = screen;
    const receipt = currentReceipt();
    refreshing = true;
    let changed = false;
    if (!silent && !schedule && screen === 'form') redraw();
    try {
      if (activeScreen === 'form') {
        if (isPickupKey(pending) && !retrying) {
          retrying = true;
          try {
            orderPlaced(pending, await client().order(pending));
            return;
          } catch (error) {
            if (error.status !== 404) throw error;
          } finally { retrying = false; }
        }
        const data = await client().slots();
        if (activeScreen === screen) {
          changed = schedule?.enabled !== data.enabled || schedule?.slots.join() !== data.slots.join();
          updateSlots(data);
        }
      } else if (activeScreen === 'order' && receipt) {
        changed = remember(receipt.key, await client().order(receipt.key));
      } else if (activeScreen === 'orders') {
        for (const row of receipts.filter(row => active.includes(row.order.status))) {
          try {
            changed = remember(row.key, await client().order(row.key)) || changed;
          } catch (error) {
            if (error.status !== 404) throw error;
          }
        }
      }
      if (!silent && activeScreen === screen) problem = '';
    } catch (error) {
      if (!silent && activeScreen === screen) problem = errorText(error);
    } finally {
      refreshing = false;
      if (activeScreen === screen && (changed || !silent)) redraw();
    }
  }

  async function place() {
    if (submitting || !basket() || !selectedAt) return;
    submitting = true;
    problem = '';
    redraw();
    try {
      pending = isPickupKey(pending) ? pending : crypto.randomUUID();
      saveLocal(pendingKey, pending);
      const order = await client().place({
        key: pending, items: cart, pickupAt: selectedAt, name,
        notify, ...(notify ? { initData: telegram.initData } : {}),
      });
      orderPlaced(pending, order);
    } catch (error) {
      if (error.status >= 400 && error.status < 500) {
        pending = '';
        saveLocal(pendingKey, '');
      }
      if (error.status === 409) {
        try { updateSlots(await client().slots()); } catch { /* Keep the error from placing the order. */ }
        selectedAt = null;
      }
      problem = errorText(error);
    } finally {
      submitting = false;
      redraw();
    }
  }

  async function cancel() {
    const receipt = currentReceipt();
    if (!receipt || submitting) return;
    submitting = true;
    problem = '';
    redraw();
    try {
      remember(receipt.key, await client().cancel(receipt.key));
    } catch (error) {
      problem = errorText(error);
    } finally {
      submitting = false;
      redraw();
    }
  }

  function notifyPermission() {
    if (notify) {
      notify = false;
    } else if (telegram.initDataUnsafe?.user?.allows_write_to_pm) {
      notify = true;
    } else {
      permissionPending = true;
      try {
        telegram.requestWriteAccess(allowed => {
          notify = allowed === true;
          permissionPending = false;
          redraw();
        });
      } catch {
        permissionPending = false;
        problem = 'Уведомления не удалось включить. Статус будет виден здесь.';
      }
    }
  }

  function bind(root) {
    if (mounted) return;
    mounted = true;
    root.addEventListener('input', event => {
      if (event.target.name === 'pickup-name') name = event.target.value;
    });
    root.addEventListener('submit', event => {
      if (event.target.id !== 'pickup-form') return;
      event.preventDefault();
      void place();
    });
    root.addEventListener('click', event => {
      const control = event.target.closest('[data-pickup]');
      if (!control || submitting) return;
      const { pickup, value } = control.dataset;
      switch (pickup) {
        case 'less': editQuantity(value, -1); break;
        case 'more': editQuantity(value, 1); break;
        case 'add-menu': editQuantity(value, 1); picking = false; break;
        case 'menu': picking = !picking; break;
        case 'day':
          selectedDay = Number(value);
          selectedAt = schedule.slots.find(at => moscowDayStart(at) === selectedDay) ?? null;
          allTimes = false;
          break;
        case 'time': selectedAt = Number(value); break;
        case 'all-times': allTimes = !allTimes; break;
        case 'notify': notifyPermission(); break;
        case 'refresh': void refresh(); return;
        case 'cancel': void cancel(); return;
      }
      redraw();
    });
    setInterval(() => {
      if (!document.hidden && screen === 'order' && active.includes(currentReceipt()?.order.status)) void refresh(true);
    }, 9_000);
  }

  return { markup: () => `<section class="page pickup-page" id="pickup-view">${view()}</section>`,
    setRoute, refresh, bind, add: id => editQuantity(id, 1) };
}

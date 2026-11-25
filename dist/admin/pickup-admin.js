import { escapeHtml as h, money } from '../core.js';
import { icon } from '../content.js';
import { pickupClient, pickupDemoKey } from '../pickup-client.js';
import { orderLabels, orderSteps, pickupDate, pickupTime } from '../pickup-model.js';

const done = ['collected', 'cancelled'];
const nextLabels = { confirmed: 'Принять', ready: 'Готов к выдаче', collected: 'Выдать', cancelled: 'Отменить' };

export function createPickupAdmin(root, config, expireSession) {
  const client = pickupClient(config.demo);
  let data = null;
  let fetching = false;
  let mutation = 0;
  let busy = false;
  let archive = false;
  let problem = '';
  let message = '';

  const panel = () => root.querySelector('#kitchen-panel');

  function settingsMarkup(settings) {
    if (!settings) return '';
    return `<form class="admin-panel kitchen-settings" id="pickup-settings-form">
      <label class="kitchen-switch"><input type="checkbox" name="enabled" ${settings.enabled ? 'checked' : ''}> Принимать предзаказы</label>
      <label><span>Подготовка, мин</span><input name="lead" type="number" min="5" max="120" required value="${settings.leadMinutes}"></label>
      <label><span>Заказов на интервал</span><input name="capacity" type="number" min="1" max="30" required value="${settings.capacity}"></label>
      <button class="btn btn-dark" type="submit">Сохранить</button>
    </form>`;
  }

  function card(order) {
    const notification = {
      sent: 'Сообщение в Telegram отправлено',
      failed: 'Сообщение в Telegram не доставлено',
      queued: 'Уведомление в очереди',
      sending: 'Уведомление отправляется',
    }[order.notification];
    return `<article class="admin-panel kitchen-order" data-status="${order.status}">
      <div class="kitchen-order-header">
        <div><h2>${h(order.number)}</h2><p>${pickupDate(order.pickupAt)} · ${pickupTime(order.pickupAt)} МСК${order.name ? ' · ' + h(order.name) : ''}</p></div>
        <span class="kitchen-status">${orderLabels[order.status]}</span>
      </div>
      <ul class="kitchen-items">${order.items.map(item =>
        `<li><span>${h(item.title)} × ${item.quantity}</span><span>${money(item.unitPrice * item.quantity)}</span></li>`).join('')}</ul>
      <div class="kitchen-total"><span>К оплате при выдаче</span><strong>${money(order.total)}</strong></div>
      ${notification ? `<p class="form-hint">${notification}</p>` : ''}
      <div class="kitchen-actions">${orderSteps[order.status].map(next => `<button type="button"
        class="btn ${next === 'cancelled' ? 'btn-outline' : 'btn-dark'}" data-kitchen="status"
        data-id="${order.id}" data-next="${next}" data-revision="${order.revision}" ${busy ? 'disabled' : ''}>
        ${nextLabels[next]}
      </button>`).join('')}</div>
    </article>`;
  }

  function listMarkup() {
    if (!data) return '<p>Загружаем заказы…</p>';
    const orders = data.orders.filter(order => done.includes(order.status) === archive);
    return orders.length ? orders.map(card).join('') : `<div class="admin-panel kitchen-empty">${icon('clock', 24)}
      <p>${archive ? 'Выданные и отменённые заказы появятся здесь.' : 'Новые предзаказы появятся здесь.'}</p>
    </div>`;
  }

  function markup() {
    return `<section class="kitchen-panel" id="kitchen-panel">
      ${config.demo ? '<p class="notice">Демо. Заказы с витрины в этом браузере можно принять, подготовить и выдать.</p>' : ''}
      <div id="kitchen-settings">${settingsMarkup(data?.settings)}</div>
      <div class="kitchen-toolbar">
        <div class="chips">
          <button type="button" class="chip ${archive ? '' : 'is-active'}" data-kitchen="active" aria-pressed="${!archive}">В работе</button>
          <button type="button" class="chip ${archive ? 'is-active' : ''}" data-kitchen="archive" aria-pressed="${archive}">Архив</button>
        </div>
        <button type="button" class="text-link" data-kitchen="refresh">${icon('refresh', 18)} Обновить</button>
      </div>
      <p class="admin-status kitchen-message" id="kitchen-message" role="status" hidden></p>
      <div class="kitchen-grid" id="kitchen-list">${listMarkup()}</div>
    </section>`;
  }

  function redraw() {
    if (!panel()) return;
    const form = root.querySelector('#kitchen-settings');
    if (!form.firstElementChild && data) form.innerHTML = settingsMarkup(data.settings);
    const current = document.activeElement;
    const activeButton = current?.dataset.kitchen === 'status' && root.contains(current) ? current.dataset : null;
    root.querySelector('#kitchen-list').innerHTML = listMarkup();
    if (activeButton) {
      [...root.querySelectorAll('[data-kitchen="status"]')].find(button =>
        button.dataset.id === activeButton.id && button.dataset.next === activeButton.next)?.focus({ preventScroll: true });
    }
    for (const tab of root.querySelectorAll('[data-kitchen="active"], [data-kitchen="archive"]')) {
      const selected = (tab.dataset.kitchen === 'archive') === archive;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-pressed', String(selected));
    }
    const status = root.querySelector('#kitchen-message');
    status.textContent = problem || message;
    status.hidden = !status.textContent;
    status.dataset.error = String(Boolean(problem));
  }

  function fail(error) {
    if (error.status === 401) expireSession();
    else problem = error.status ? error.message : 'Связь прервалась. Попробуйте ещё раз.';
  }

  async function refresh(show = false) {
    if (!panel() || fetching || busy) return;
    fetching = true;
    const before = mutation;
    try {
      const next = await client.queue();
      if (mutation !== before) return;
      const changed = JSON.stringify(next) !== JSON.stringify(data);
      data = next;
      if (show || changed) {
        problem = '';
        redraw();
      }
    } catch (error) {
      fail(error);
      redraw();
    } finally { fetching = false; }
  }

  async function update(callback) {
    if (busy) return;
    busy = true;
    mutation += 1;
    problem = '';
    message = '';
    try {
      await callback();
      message = 'Изменения сохранены.';
    } catch (error) { fail(error); }
    finally {
      busy = false;
      redraw();
    }
  }

  root.addEventListener('submit', event => {
    if (event.target.id !== 'pickup-settings-form') return;
    event.preventDefault();
    if (busy) return;
    const submit = event.submitter;
    const fields = new FormData(event.target);
    if (submit) submit.disabled = true;
    void update(async () => {
      const settings = await client.settings({
        enabled: fields.has('enabled'), leadMinutes: Number(fields.get('lead')), capacity: Number(fields.get('capacity')),
      });
      data.settings = settings;
    }).finally(() => { if (submit) submit.disabled = false; });
  });

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-kitchen]');
    if (!button) return;
    const { kitchen, id, next, revision } = button.dataset;
    if (kitchen === 'refresh') { void refresh(true); return; }
    if (kitchen === 'active' || kitchen === 'archive') {
      archive = kitchen === 'archive';
      redraw();
      return;
    }
    if (kitchen === 'status' && !busy) {
      void update(async () => {
        const order = await client.status(Number(id), next, Number(revision));
        data.orders = data.orders.map(previous => previous.id === order.id ? order : previous);
      }).then(() => refresh());
      redraw();
    }
  });

  window.addEventListener('storage', event => {
    if (config.demo && event.key === pickupDemoKey) void refresh();
  });
  setInterval(() => { if (!document.hidden) void refresh(); }, 8_000);
  return { markup, refresh };
}

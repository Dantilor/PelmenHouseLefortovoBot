import {
  api, appConfig, audienceName, audiences, demoClubKey, demoCodeKey, demoOffersKey, readDemoOffers,
  escapeHtml as h, fromMoscowInput, gameOfferTemplate, launchLink, mediaSource, nextClubBalance, offerActions, offerState, readLocal, saveLocal,
  shortDate, stampGoal, themes, toMoscowInput,
} from '../core.js';
import { icon } from '../content.js';
import { createPickupAdmin } from './pickup-admin.js';

const root = document.querySelector('#admin-root');
const config = await appConfig('../app-config.json');
const state = { offers: [], editing: '', imageData: '', removeImage: false, loadingImage: false, saving: false };
let staffReady = false;
const pickup = createPickupAdmin(root, config, () => {
  staffReady = false;
  renderLogin('Сессия завершилась. Войдите снова.');
});
const qrLinks = {
  menu: { label: 'Меню', title: 'Что берём?', route: 'menu' },
  student: { label: 'Студентам', title: 'Акции студентам', route: 'offers/student' },
  neighbor: { label: 'Соседям', title: 'Акции соседям', route: 'offers/neighbor' },
  game: { label: 'Игры за столом', title: 'Пельмени. Играем?', route: 'game-night' },
};

function status(id, message, error = false) {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = message;
  element.dataset.error = String(error);
  element.hidden = !message;
}

function header(copy, right = '') {
  return `<div class="admin-title"><div><h1>Панель кафе</h1><p>${copy}</p></div>${right}</div>`;
}

function renderLogin(error = '') {
  root.innerHTML = header('Вход для команды «Пельмень Хаус».') + `<section class="admin-panel admin-login">
    <h2>Войти</h2><form class="admin-form" id="login-form">
      <label><span>Пароль панели</span><input type="password" name="password" autocomplete="current-password" required></label>
      <button type="submit" class="btn btn-dark">Войти ${icon('arrow', 17)}</button>
      <p class="admin-status" id="login-status" role="status" hidden></p>
    </form></section>`;
  status('login-status', error, Boolean(error));
}

function listMarkup() {
  return state.offers.length ? state.offers.map(offer => `<button type="button" class="admin-offer" data-action="edit" data-id="${h(offer.id)}" aria-pressed="${offer.id === state.editing}">
    <span><strong>${h(offer.title)}</strong><small>${h(offerState(offer))} · ${audienceName(offer.audience)}${offer.startsAt ? ' · с ' + shortDate(offer.startsAt) : ''}</small></span>
    ${icon('chevron', 17)}</button>`).join('') : '<p class="notice">Акций пока нет. Создайте первую.</p>';
}

function selectOptions(options, value) {
  return Object.entries(options).map(([key, title]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${title}</option>`).join('');
}

function mediaForAdmin(value) {
  const safe = mediaSource(value);
  return safe.startsWith('./assets/') ? '.' + safe : safe;
}

function photoMarkup(value) {
  const image = mediaForAdmin(value);
  return image ? `<img src="${h(image)}" alt="Фото акции"><button class="text-link" type="button" data-action="remove-photo">Убрать фото</button>` : '';
}

function formMarkup(offer) {
  const showQr = offer.state === 'published' && offerState(offer) !== 'Завершена';
  return `<section class="admin-panel" aria-labelledby="editor-title">
    <div class="panel-top"><h2 id="editor-title">${offer.id ? 'Редактировать акцию' : 'Новая акция'}</h2>
    ${showQr ? `<button type="button" class="btn btn-orange" data-action="offer-qr" data-id="${h(offer.id)}">${icon('qr', 17)} QR акции</button>` : ''}</div>
    <form class="admin-form" id="offer-form">
      <label><span>Название</span><input name="title" maxlength="80" required value="${h(offer.title)}" placeholder="Студенческая перемена"></label>
      <label><span>Что получает гость</span><input name="benefit" maxlength="80" required value="${h(offer.benefit)}" placeholder="Морс в подарок"></label>
      <label><span>Условия</span><textarea name="description" maxlength="1600" rows="3" required placeholder="Когда действует акция и что нужно показать на кассе">${h(offer.description)}</textarea></label>
      <div class="field-grid">
        <label><span>Для кого</span><select name="audience">${selectOptions(audiences, offer.audience)}</select></label>
        <label><span>Цвет карточки</span><select name="theme">${selectOptions(themes, offer.theme)}</select></label>
      </div>
      <label><span>Промокод, если нужен</span><input name="code" maxlength="32" value="${h(offer.code)}" placeholder="ПЕРЕМЕНА"></label>
      <label><span>Кнопка в акции</span><select name="action">${selectOptions(offerActions, offer.action || '')}</select></label>
      <div class="field-grid">
        <label><span>Начало, МСК</span><input name="startsAt" type="datetime-local" value="${h(toMoscowInput(offer.startsAt))}"></label>
        <label><span>Окончание, МСК</span><input name="endsAt" type="datetime-local" value="${h(toMoscowInput(offer.endsAt))}"></label>
      </div>
      <p class="form-hint">Пустые даты оставляют акцию открытой по срокам.</p>
      <label class="upload-field"><span>Фото акции</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <div class="admin-photo" id="admin-photo">${photoMarkup(offer.image)}</div>
      <div class="form-buttons">
        <button type="submit" value="published" class="btn btn-dark">${offer.state === 'published' ? 'Сохранить и опубликовать' : 'Опубликовать'} ${icon('arrow', 17)}</button>
        <button type="submit" value="draft" class="btn btn-outline">Сохранить черновик</button>
        ${offer.state === 'published' ? '<button type="button" class="text-link" data-action="unpublish">Снять с публикации</button>' : ''}
      </div>
      <p class="admin-status" id="form-status" role="status" hidden></p>
    </form>
  </section>`;
}

function qrPanel() {
  return `<section class="admin-panel qr-panel" aria-labelledby="qr-panel-title">
    <h2 id="qr-panel-title">QR для гостей</h2>
    <p>Скачайте плакат для стойки или листовки.</p>
    <div class="qr-links">${Object.entries(qrLinks).map(([key, link]) =>
    `<button type="button" class="btn btn-outline" data-action="open-qr" data-id="${key}">${icon('qr', 17)} ${link.label}</button>`).join('')}</div>
  </section>`;
}

async function openQr({ title, route }) {
  const url = launchLink(new URL('../', location.href), config.miniAppLink, route);
  const dialog = document.querySelector('#qr-dialog');
  dialog.innerHTML = `<div class="qr-inner">
    <button type="button" class="sheet-close icon-btn" data-action="close-qr" aria-label="Закрыть">${icon('close')}</button>
    <h2 id="qr-title">${h(title)}</h2>
    ${config.demo ? '<p class="form-hint">Этот QR открывает закрытое демо.</p>' : ''}
    <canvas class="qr-poster" aria-label="Предпросмотр плаката с QR-кодом" hidden></canvas>
    <label class="qr-url"><span>Ссылка для гостей</span><input readonly value="${h(url)}"></label>
    <div class="form-buttons">
      <button type="button" class="btn btn-dark" data-action="download-qr" disabled>Скачать плакат PNG</button>
      <button type="button" class="btn btn-outline" data-action="copy-qr">${icon('copy', 17)} Копировать ссылку</button>
    </div>
    <p class="admin-status" id="qr-status" role="status">Готовим QR…</p>
  </div>`;
  const canvas = dialog.querySelector('canvas');
  dialog.showModal();
  try {
    const { drawPoster } = await import('./qr-poster.js');
    await drawPoster(canvas, url, title);
    if (!canvas.isConnected) return;
    canvas.hidden = false;
    dialog.querySelector('[data-action="download-qr"]').disabled = false;
    status('qr-status', '');
  } catch {
    if (canvas.isConnected) status('qr-status', 'Не удалось создать плакат. Ссылку можно скопировать.', true);
  }
}

function cashierMarkup() {
  if (!config.loyaltyEnabled) return '';
  return `<section class="cashier" aria-labelledby="cashier-title">
    <div><h2 id="cashier-title">Кассир · Пельмень Клуб</h2><p>После покупки или выдачи подарка введите одноразовый код с экрана гостя.</p></div>
    <form class="admin-form" id="cashier-form">
      <label><span>Код гостя</span><input name="code" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required></label>
      <button type="submit" class="btn btn-cream">Подтвердить</button>
      <p class="admin-status" id="cashier-status" role="status" hidden></p>
    </form>
  </section>`;
}

function renderPanel(message = '') {
  const kitchen = location.hash === '#orders';
  const navigation = `<nav class="admin-tabs" aria-label="Разделы панели">
    <a href="#offers" class="chip ${kitchen ? '' : 'is-active'}" ${kitchen ? '' : 'aria-current="page"'}>Акции и клуб</a>
    <a href="#orders" class="chip ${kitchen ? 'is-active' : ''}" ${kitchen ? 'aria-current="page"' : ''}>Самовывоз</a>
  </nav>`;
  const selected = state.offers.find(offer => offer.id === state.editing) || {};
  root.innerHTML = header(kitchen ? 'Очередь заказов на самовывоз.' : 'Акции на витрине и отметки за визиты.',
    config.demo ? '' : '<button type="button" class="btn btn-outline" data-action="logout">Выйти</button>')
    + navigation
    + (kitchen ? pickup.markup() :
      (config.demo ? '<p class="notice">Демо-панель. Публикации появляются на витрине в этом браузере. Гости увидят общие акции после запуска сервера.</p>' : '')
    + `<div class="admin-layout">
      <aside class="admin-side"><section class="admin-panel"><div class="panel-top"><h2>Акции</h2><button type="button" class="btn btn-orange" data-action="new">Создать</button></div>
      <div class="admin-list" id="admin-list">${listMarkup()}</div>
      <button type="button" class="btn btn-outline admin-game-template" data-action="game-template">${icon('dice', 17)} Шаблон с GameNight Host</button>
      </section>${qrPanel()}</aside>
      <div id="editor">${formMarkup(selected)}</div>
    </div>${cashierMarkup()}
    <dialog class="sheet qr-dialog" id="qr-dialog" aria-labelledby="qr-title"></dialog>`);
  if (kitchen) void pickup.refresh();
  status('form-status', message);
}

async function loadOffers() {
  state.offers = config.demo ? readDemoOffers() : (await api('/api/admin/offers')).offers;
  if (!Array.isArray(state.offers)) state.offers = [];
}

function openEditor(id, focus = true, template = {}) {
  state.editing = id;
  state.imageData = '';
  state.removeImage = false;
  state.loadingImage = false;
  document.querySelector('#admin-list').innerHTML = listMarkup();
  document.querySelector('#editor').innerHTML = formMarkup(state.offers.find(offer => offer.id === id) || template);
  if (focus) document.querySelector('#offer-form input[name=title]').focus();
}

function readOffer(form, stage) {
  const values = new FormData(form);
  const startsAt = fromMoscowInput(values.get('startsAt'));
  const endsAt = fromMoscowInput(values.get('endsAt'));
  if (startsAt === null || endsAt === null || (startsAt && endsAt && startsAt >= endsAt)) {
    throw new Error('Проверьте даты. Окончание должно быть позже начала.');
  }
  const selected = state.offers.find(offer => offer.id === state.editing);
  const text = name => values.get(name).trim();
  if (!text('title') || !text('benefit') || !text('description')) throw new Error('Заполните название, выгоду и условия.');
  return {
    id: selected?.id, revision: selected?.revision, title: text('title'), benefit: text('benefit'),
    description: text('description'), code: text('code'), audience: text('audience'), theme: text('theme'), action: text('action'),
    startsAt, endsAt, state: stage, imageData: state.imageData || undefined, removeImage: state.removeImage,
  };
}

async function persistOffer(fields) {
  if (config.demo) {
    const latest = readDemoOffers();
    const previous = latest.find(offer => offer.id === fields.id);
    if (fields.id && (!previous || previous.revision !== fields.revision)) throw new Error('Акция обновилась в другой вкладке. Перезагрузите панель.');
    const { imageData, removeImage, ...values } = fields;
    const saved = {
      ...values, id: previous?.id || crypto.randomUUID(),
      image: imageData || (removeImage ? '' : previous?.image || ''),
      revision: (previous?.revision || 0) + 1,
    };
    const offers = [saved, ...latest.filter(offer => offer.id !== saved.id)];
    if (!saveLocal(demoOffersKey, offers)) throw new Error('В демо закончилось место для фото. Попробуйте убрать фото из старой акции.');
    state.offers = offers;
    return saved;
  }
  return (await api('/api/admin/offers', { body: fields })).offer;
}

async function saveOffer(fields) {
  state.saving = true;
  try {
    const offer = await persistOffer(fields);
    state.offers = [offer, ...state.offers.filter(item => item.id !== offer.id)];
    openEditor(offer.id, false);
    status('form-status', offer.state === 'draft' ? 'Черновик сохранён. На витрине акция скрыта.' : offerState(offer) + '.');
  } finally {
    state.saving = false;
  }
}

async function optimizePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 18 * 1024 * 1024) {
    throw new Error('Выберите JPEG, PNG или WebP размером до 18 МБ.');
  }
  const url = URL.createObjectURL(file);
  try {
    const source = new Image();
    source.src = url;
    await source.decode();
    const scale = Math.min(1, 1100 / Math.max(source.naturalWidth, source.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff6e8';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL('image/jpeg', 0.8);
    if (data.length > 490_000) data = canvas.toDataURL('image/jpeg', 0.62);
    if (data.length > 540_000) throw new Error('Выберите фото меньшего размера.');
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function redeem(code) {
  if (!config.demo) return api('/api/admin/redeem', { body: { code } });
  const demoCode = readLocal(demoCodeKey, null);
  if (!demoCode || demoCode.code !== code || demoCode.expiresAt <= Date.now()) {
    throw new Error('Откройте действующий пробный код во вкладке «Клуб».');
  }
  const next = nextClubBalance(readLocal(demoClubKey, { stamps: 2, rewards: 0 }), demoCode.type);
  if (!saveLocal(demoClubKey, next)) throw new Error('Не удалось сохранить пробную отметку.');
  saveLocal(demoCodeKey, null);
  return { ...next, action: demoCode.type };
}

root.addEventListener('change', async event => {
  const input = event.target;
  if (input.name !== 'photo' || !input.files?.length) return;
  const file = input.files[0];
  const form = input.form;
  state.loadingImage = true;
  status('form-status', 'Готовим фотографию…');
  try {
    const data = await optimizePhoto(file);
    if (!form.isConnected || input.files[0] !== file) return;
    state.imageData = data;
    state.removeImage = false;
    document.querySelector('#admin-photo').innerHTML = photoMarkup(data);
    status('form-status', 'Фото готово к сохранению.');
  } catch (error) {
    if (form.isConnected && input.files[0] === file) status('form-status', error.message || 'Фото не удалось открыть.', true);
  } finally {
    if (form.isConnected && input.files[0] === file) state.loadingImage = false;
  }
});

root.addEventListener('submit', async event => {
  const form = event.target;
  if (!['login-form', 'offer-form', 'cashier-form'].includes(form.id)) return;
  event.preventDefault();
  if (form.id === 'offer-form' && state.saving) return;
  const trigger = event.submitter;
  if (trigger) trigger.disabled = true;
  try {
    if (form.id === 'login-form') {
      await api('/api/admin/login', { body: { password: new FormData(form).get('password') } });
      await loadOffers();
      staffReady = true;
      renderPanel();
    } else if (form.id === 'offer-form') {
      if (state.loadingImage) throw new Error('Подождите, пока подготовится фото.');
      await saveOffer(readOffer(form, trigger?.value || 'published'));
    } else if (form.id === 'cashier-form') {
      const result = await redeem(new FormData(form).get('code').trim());
      form.reset();
      status('cashier-status', result.action === 'reward'
        ? 'Выдача подарка подтверждена.' : `Отметка добавлена. У гостя ${result.stamps} из ${stampGoal} отметок и ${result.rewards} доступных подарков.`);
    }
  } catch (error) {
    const target = form.id.replace('-form', '-status');
    status(target === 'offer-status' ? 'form-status' : target, error.message, true);
  } finally {
    if (trigger) trigger.disabled = false;
  }
});

root.addEventListener('click', async event => {
  if (event.target.id === 'qr-dialog') event.target.close();
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const { action, id } = trigger.dataset;
  if (state.saving) return;
  try {
    if (action === 'edit' || action === 'new') openEditor(id || '');
    if (action === 'game-template') openEditor('', true, gameOfferTemplate);
    if (action === 'open-qr' && Object.hasOwn(qrLinks, id)) await openQr(qrLinks[id]);
    if (action === 'offer-qr') {
      const selected = state.offers.find(offer => offer.id === id);
      if (selected) await openQr({ title: selected.title, route: 'offer/' + selected.id });
    }
    if (action === 'close-qr') document.querySelector('#qr-dialog').close();
    if (action === 'copy-qr') {
      const input = document.querySelector('.qr-url input');
      try {
        await navigator.clipboard.writeText(input.value);
        status('qr-status', 'Ссылка скопирована.');
      } catch {
        input.select();
        status('qr-status', 'Скопируйте выделенную ссылку.');
      }
    }
    if (action === 'download-qr') {
      const { downloadPoster } = await import('./qr-poster.js');
      downloadPoster(document.querySelector('.qr-poster'));
    }
    if (action === 'remove-photo') {
      state.imageData = '';
      state.removeImage = true;
      state.loadingImage = false;
      document.querySelector('[name=photo]').value = '';
      document.querySelector('#admin-photo').innerHTML = '';
    }
    if (action === 'unpublish') {
      trigger.disabled = true;
      const selected = state.offers.find(offer => offer.id === state.editing);
      if (selected) await saveOffer({ ...selected, state: 'draft' });
    }
    if (action === 'logout') {
      await api('/api/admin/logout', { body: {} });
      staffReady = false;
      state.offers = [];
      state.editing = '';
      renderLogin();
    }
  } catch (error) {
    status('form-status', error.message, true);
  } finally {
    trigger.disabled = false;
  }
});

window.addEventListener('hashchange', () => { if (staffReady) renderPanel(); });

try {
  await loadOffers();
  staffReady = true;
  renderPanel();
} catch (error) {
  renderLogin(error.status === 401 ? '' : error.message);
} finally {
  root.setAttribute('aria-busy', 'false');
}

import { createHash } from 'node:crypto';
import { launchLink } from './dist/core.js';
import { cafe } from './dist/content.js';
import {
  isPickupKey, moscowDayStart, orderSteps, pickupDefaults, pickupItems, pickupName, pickupDate,
  pickupOrderNumber, pickupSettings, pickupSlots, pickupTime,
} from './dist/pickup-model.js';

const minute = 60_000;
const day = 24 * 60 * minute;

export function createPickupService({ db, transaction, HttpError, telegramUser, telegramToken, miniAppLink, publicOrigin }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pickup_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      enabled INTEGER NOT NULL, lead_minutes INTEGER NOT NULL, capacity INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pickup_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_hash TEXT NOT NULL UNIQUE,
      guest_name TEXT NOT NULL, pickup_at INTEGER NOT NULL, items TEXT NOT NULL,
      total INTEGER NOT NULL, status TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      telegram_id TEXT, notification TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, notify_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS pickup_orders_slot ON pickup_orders(pickup_at, status);
    CREATE INDEX IF NOT EXISTS pickup_orders_outbox ON pickup_orders(notification, notify_at);
  `);
  db.prepare('INSERT OR IGNORE INTO pickup_settings VALUES (1, ?, ?, ?)')
    .run(Number(pickupDefaults.enabled), pickupDefaults.leadMinutes, pickupDefaults.capacity);

  const byKey = db.prepare('SELECT * FROM pickup_orders WHERE request_hash = ?');
  const byId = db.prepare('SELECT * FROM pickup_orders WHERE id = ?');
  const slotsQuery = db.prepare(`
    SELECT pickup_at AS at, COUNT(*) AS count FROM pickup_orders
    WHERE status != 'cancelled' AND pickup_at >= ? AND pickup_at < ?
    GROUP BY pickup_at
  `);
  const nextNotification = db.prepare(`
    SELECT * FROM pickup_orders WHERE status = 'ready' AND notification = 'queued'
      AND notify_at <= ? ORDER BY notify_at, id LIMIT 1
  `);
  const lockNotification = db.prepare(`
    UPDATE pickup_orders SET notification = 'sending', notify_at = ?, attempts = attempts + 1
    WHERE id = ? AND status = 'ready' AND notification = 'queued'
  `);
  const finishNotification = db.prepare(`
    UPDATE pickup_orders SET notification = ?, telegram_id = ?, notify_at = ?
    WHERE id = ? AND notification = 'sending'
  `);
  const activeOrders = db.prepare(`
    SELECT * FROM pickup_orders WHERE status IN ('pending', 'confirmed', 'ready') ORDER BY pickup_at, id
  `);
  const recentOrders = db.prepare(`
    SELECT * FROM pickup_orders WHERE status IN ('collected', 'cancelled') ORDER BY updated_at DESC, id DESC LIMIT 200
  `);
  let draining = false;

  const keyHash = key => createHash('sha256').update(key.toLowerCase()).digest('hex');
  const view = row => ({
    id: row.id,
    number: pickupOrderNumber(row.id),
    name: row.guest_name,
    pickupAt: row.pickup_at,
    items: JSON.parse(row.items),
    total: row.total,
    status: row.status,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    notification: row.notification,
  });

  function settings() {
    const row = db.prepare('SELECT enabled, lead_minutes, capacity FROM pickup_settings WHERE id = 1').get();
    return { enabled: Boolean(row.enabled), leadMinutes: row.lead_minutes, capacity: row.capacity };
  }

  function available(config = settings(), now = Date.now()) {
    const start = moscowDayStart(now);
    const counts = new Map(slotsQuery.all(start, start + 2 * day).map(({ at, count }) => [at, count]));
    return pickupSlots(config, counts, now);
  }

  function slots() {
    const config = settings();
    const now = Date.now();
    return { enabled: config.enabled, slots: available(config, now), now };
  }

  function guestOrder(key) {
    const row = isPickupKey(key) ? byKey.get(keyHash(key)) : undefined;
    if (!row) throw new HttpError(404, 'Заказ не найден.');
    return row;
  }

  function notificationRecipient(body) {
    if (!telegramToken || body.notify !== true) return null;
    try {
      return String(telegramUser(body.initData).id);
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  }

  function create(body) {
    if (!isPickupKey(body.key)) throw new HttpError(400, 'Обновите экран заказа и попробуйте ещё раз.');
    const hash = keyHash(body.key);
    return transaction(() => {
      const saved = byKey.get(hash);
      if (saved) return view(saved);

      const config = settings();
      const now = Date.now();
      if (!config.enabled) throw new HttpError(409, 'Кафе пока не принимает предзаказы.');
      const basket = pickupItems(body.items);
      const name = pickupName(body.name);
      if (!basket || name === null) throw new HttpError(400, 'Проверьте блюда, количество и имя.');
      if (!Number.isSafeInteger(body.pickupAt) || !available(config, now).includes(body.pickupAt)) {
        throw new HttpError(409, 'Это время уже недоступно. Выберите другое.');
      }

      const recipient = notificationRecipient(body);
      const result = db.prepare(`
        INSERT INTO pickup_orders
          (request_hash, guest_name, pickup_at, items, total, status, created_at, updated_at, telegram_id, notification)
        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
      `).run(hash, name, body.pickupAt, JSON.stringify(basket.items), basket.total, now, now,
        recipient, recipient ? 'requested' : 'off');
      return view(byId.get(result.lastInsertRowid));
    });
  }

  function changeStatus(row, status) {
    const now = Date.now();
    let { telegram_id: recipient, notification, notify_at: next } = row;
    if (status === 'ready' && notification === 'requested') {
      notification = 'queued';
      next = now;
    }
    if (['cancelled', 'collected'].includes(status) && ['requested', 'queued'].includes(notification)) {
      notification = 'off';
      recipient = null;
      next = null;
    }
    db.prepare(`
      UPDATE pickup_orders SET status = ?, revision = revision + 1, updated_at = ?,
        telegram_id = ?, notification = ?, notify_at = ? WHERE id = ?
    `).run(status, now, recipient, notification, next, row.id);
    return view(byId.get(row.id));
  }

  function cancel(key) {
    return transaction(() => {
      const row = guestOrder(key);
      if (row.status === 'cancelled') return view(row);
      if (row.status !== 'pending') throw new HttpError(409, 'Заказ уже приняла кухня. Свяжитесь с кафе.');
      return changeStatus(row, 'cancelled');
    });
  }

  function staffStatus(id, { status, revision }) {
    const order = transaction(() => {
      const row = byId.get(id);
      if (!row) throw new HttpError(404, 'Заказ не найден.');
      if (row.status === status) return view(row);
      if (revision !== row.revision || !orderSteps[row.status].includes(status)) {
        throw new HttpError(409, 'Заказ уже изменился. Обновите очередь.');
      }
      return changeStatus(row, status);
    });
    if (order.notification === 'queued') void drain().catch(() => {});
    return order;
  }

  function updateSettings(body) {
    const next = pickupSettings(body);
    if (!next) throw new HttpError(400, 'Укажите время подготовки от 5 до 120 минут и лимит от 1 до 30 заказов.');
    db.prepare('UPDATE pickup_settings SET enabled = ?, lead_minutes = ?, capacity = ? WHERE id = 1')
      .run(Number(next.enabled), next.leadMinutes, next.capacity);
    return next;
  }

  function queue() {
    const orders = [...activeOrders.all(), ...recentOrders.all()].map(view);
    return { orders, settings: settings() };
  }

  async function sendReady(row) {
    const now = Date.now();
    const message = {
      chat_id: row.telegram_id,
      text: `Пельмень Хаус · заказ ${pickupOrderNumber(row.id)} готов. Самовывоз ${pickupDate(row.pickup_at, now).toLowerCase()} в ${pickupTime(row.pickup_at)}. ${cafe.address}. Оплата при выдаче.`,
    };
    if (miniAppLink || publicOrigin) {
      message.reply_markup = { inline_keyboard: [[{
        text: 'Открыть заказ',
        url: launchLink(publicOrigin || miniAppLink, miniAppLink, 'pickup/order/' + row.id),
      }]] };
    }
    try {
      const response = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(7_000),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.ok === true) {
        finishNotification.run('sent', null, null, row.id);
        return;
      }
      const current = byId.get(row.id);
      if (current.status === 'ready' && row.attempts < 2 && result?.ok === false
        && (response.status === 429 || response.status >= 500)) {
        const delay = Math.max(15, Math.min(180, Number(result.parameters?.retry_after) || 30)) * 1000;
        finishNotification.run('queued', row.telegram_id, Date.now() + delay, row.id);
        return;
      }
    } catch { /* A lost response cannot confirm whether Telegram accepted the message. */ }
    finishNotification.run('failed', null, null, row.id);
  }

  async function drain() {
    if (!telegramToken || draining) return;
    draining = true;
    try {
      db.prepare(`
        UPDATE pickup_orders SET notification = 'failed', telegram_id = NULL, notify_at = NULL
        WHERE notification = 'sending' AND notify_at <= ?
      `).run(Date.now());
      for (let count = 0; count < 12; count += 1) {
        const row = transaction(() => {
          const now = Date.now();
          const next = nextNotification.get(now);
          if (!next) return null;
          return lockNotification.run(now + minute, next.id).changes ? next : null;
        });
        if (!row) break;
        await sendReady(row);
      }
    } finally {
      draining = false;
    }
  }

  if (telegramToken) {
    setInterval(() => { void drain().catch(() => {}); }, 15_000).unref();
  }
  return { slots, create, cancel, guest: key => view(guestOrder(key)), staffStatus, updateSettings, queue };
}

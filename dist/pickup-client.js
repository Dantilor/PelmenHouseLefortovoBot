import { api, readLocal, saveLocal } from './core.js';
import {
  isPickupKey, orderSteps, pickupDefaults, pickupItems, pickupName, pickupOrderNumber, pickupSettings, pickupSlots,
} from './pickup-model.js';

export const pickupDemoKey = 'pelmen-house-demo-pickup-v1';

const error = (status, message) => Object.assign(new Error(message), { status });

function demoData() {
  const data = readLocal(pickupDemoKey, null);
  return data && Array.isArray(data.orders) && data.settings
    ? data : { orders: [], settings: { ...pickupDefaults, enabled: true } };
}

function updateDemo(change) {
  const data = demoData();
  const result = change(data);
  if (!saveLocal(pickupDemoKey, data)) throw error(503, 'Браузер не сохранил тестовый заказ.');
  return result;
}

function demoSlots({ settings, orders }, now) {
  const counts = new Map();
  for (const { order } of orders) {
    if (order.status !== 'cancelled') counts.set(order.pickupAt, (counts.get(order.pickupAt) || 0) + 1);
  }
  return { enabled: settings.enabled, slots: pickupSlots(settings, counts, now), now };
}

function demoPlace(data, body) {
  if (!isPickupKey(body.key)) throw error(400, 'Обновите экран заказа и попробуйте ещё раз.');
  const existing = data.orders.find(row => row.key === body.key);
  if (existing) return existing.order;
  const now = Date.now();
  if (!data.settings.enabled) throw error(409, 'Кафе пока не принимает предзаказы.');
  if (!demoSlots(data, now).slots.includes(body.pickupAt)) {
    throw error(409, 'Это время уже недоступно. Выберите другое.');
  }
  const basket = pickupItems(body.items);
  const name = pickupName(body.name);
  if (!basket || name === null) throw error(400, 'Проверьте блюда, количество и имя.');
  const id = (data.orders.at(-1)?.order.id || 0) + 1;
  const order = {
    id, number: pickupOrderNumber(id), name, pickupAt: body.pickupAt, items: basket.items, total: basket.total,
    status: 'pending', revision: 1, createdAt: now, updatedAt: now, notification: 'off',
  };
  data.orders.push({ key: body.key, order });
  return order;
}

function demoOrder(data, key) {
  const order = data.orders.find(row => row.key === key)?.order;
  if (!order) throw error(404, 'Заказ не найден.');
  return order;
}

function demoChange(order, status, revision) {
  if (order.status === status) return order;
  if (order.revision !== revision || !orderSteps[order.status].includes(status)) {
    throw error(409, 'Заказ уже изменился. Обновите очередь.');
  }
  Object.assign(order, { status, revision: order.revision + 1, updatedAt: Date.now() });
  return order;
}

const demoPickup = {
  slots: async () => demoSlots(demoData(), Date.now()),
  place: async body => updateDemo(data => demoPlace(data, body)),
  order: async key => demoOrder(demoData(), key),
  cancel: async key => updateDemo(data => {
    const order = demoOrder(data, key);
    if (!['pending', 'cancelled'].includes(order.status)) throw error(409, 'Заказ уже приняла кухня. Свяжитесь с кафе.');
    return demoChange(order, 'cancelled', order.revision);
  }),
  queue: async () => {
    const { settings, orders } = demoData();
    return { settings, orders: orders.map(row => row.order) };
  },
  settings: async value => updateDemo(data => {
    const settings = pickupSettings(value);
    if (!settings) throw error(400, 'Проверьте время подготовки и лимит заказов.');
    data.settings = settings;
    return settings;
  }),
  status: async (id, status, revision) => updateDemo(data => {
    const order = data.orders.find(row => row.order.id === id)?.order;
    if (!order) throw error(404, 'Заказ не найден.');
    return demoChange(order, status, revision);
  }),
};

const auth = key => ({ Authorization: 'Bearer ' + key });
const livePickup = {
  slots: () => api('/api/pickup/slots'),
  place: async body => (await api('/api/pickup/orders', { body })).order,
  order: async key => (await api('/api/pickup/order', { headers: auth(key) })).order,
  cancel: async key => (await api('/api/pickup/cancel', { method: 'POST', headers: auth(key) })).order,
  queue: () => api('/api/admin/pickup'),
  settings: async body => (await api('/api/admin/pickup/settings', { body })).settings,
  status: async (id, status, revision) =>
    (await api('/api/admin/pickup/orders/' + id, { body: { status, revision } })).order,
};

export function pickupClient(demo) {
  return demo ? demoPickup : livePickup;
}

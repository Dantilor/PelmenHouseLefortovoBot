import { cafe, menu } from './content.js';

const minute = 60_000;
const day = 24 * 60 * minute;
const moscowOffset = 3 * 60 * minute;
const interval = 15;
const [opens, closes] = cafe.hours.split('–').map(time => {
  const [hour, minutes] = time.split(':').map(Number);
  return hour * 60 + minutes;
});
const dishes = new Map(menu.map(dish => [dish.id, dish]));
const timeFormat = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Moscow',
});
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', timeZone: 'Europe/Moscow',
});

export const pickupDefaults = { enabled: false, leadMinutes: 15, capacity: 4 };
export const maxPickupQuantity = 20;
export const maxDishQuantity = 10;

export const orderLabels = {
  pending: 'Ждём подтверждения',
  confirmed: 'Кухня готовит',
  ready: 'Готов к выдаче',
  collected: 'Выдан',
  cancelled: 'Отменён',
};

export const orderSteps = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['ready', 'cancelled'],
  ready: ['collected', 'cancelled'],
  collected: [],
  cancelled: [],
};

export function moscowDayStart(at) {
  return Math.floor((at + moscowOffset) / day) * day - moscowOffset;
}

export function pickupTime(at) {
  return timeFormat.format(at);
}

export function pickupDate(at, now = Date.now()) {
  const delta = moscowDayStart(at) - moscowDayStart(now);
  if (delta === 0) return 'Сегодня';
  if (delta === day) return 'Завтра';
  return dateFormat.format(at);
}

export function pickupOrderNumber(id) {
  return 'ПХ-' + String(id).padStart(4, '0');
}

export function isPickupKey(value) {
  return typeof value === 'string'
    && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

export function pickupSettings(value) {
  if (typeof value.enabled !== 'boolean'
    || !Number.isInteger(value.leadMinutes) || value.leadMinutes < 5 || value.leadMinutes > 120
    || !Number.isInteger(value.capacity) || value.capacity < 1 || value.capacity > 30) return null;
  return { enabled: value.enabled, leadMinutes: value.leadMinutes, capacity: value.capacity };
}

export function pickupSlots(settings, reservations = new Map(), now = Date.now()) {
  if (!settings.enabled) return [];
  const slots = [];
  const today = moscowDayStart(now);
  const fromOpening = Math.ceil((opens + settings.leadMinutes) / interval) * interval;
  const earliest = now + settings.leadMinutes * minute;
  for (const start of [today, today + day]) {
    for (let offset = fromOpening; offset < closes; offset += interval) {
      const at = start + offset * minute;
      if (at >= earliest && (reservations.get(at) || 0) < settings.capacity) slots.push(at);
    }
  }
  return slots;
}

export function pickupItems(value) {
  if (!Array.isArray(value) || !value.length || value.length > menu.length) return null;
  const items = [];
  const seen = new Set();
  let total = 0;
  let count = 0;
  for (const entry of value) {
    const dish = dishes.get(entry?.id);
    const quantity = entry?.quantity;
    if (!dish || seen.has(dish.id) || !Number.isInteger(quantity)
      || quantity < 1 || quantity > maxDishQuantity) return null;
    seen.add(dish.id);
    count += quantity;
    total += dish.price * quantity;
    items.push({ id: dish.id, title: dish.title, unitPrice: dish.price, quantity });
  }
  return count <= maxPickupQuantity ? { items, total, count } : null;
}

export function pickupName(value = '') {
  if (typeof value !== 'string' || /[\x00-\x1f\x7f]/u.test(value)) return null;
  const name = value.trim();
  return name.length <= 48 ? name : null;
}

// Сквозная проверка сервера на временной базе. Запуск: npm test
// Telegram API подменён (scripts/mock-telegram.mjs), реальный токен не нужен.
import { spawn } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = mkdtempSync(join(tmpdir(), 'pelmen-test-'));
const log = join(dataDir, 'telegram.jsonl');
const port = 3100 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${port}`;
const token = '123456:TEST_TOKEN_FOR_LOCAL_CHECKS';
const password = 'test-password-1234567';
const failChat = '777';
const env = {
  ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dataDir, ADMIN_PASSWORD: password,
  TELEGRAM_BOT_TOKEN: token, CLUB_ID_SECRET: 'x'.repeat(40), LOYALTY_REWARD: 'Ягодный морс',
  MINI_APP_LINK: 'https://t.me/pelmen_test_bot', PUBLIC_ORIGIN: base,
  MOCK_TELEGRAM_LOG: log, MOCK_TELEGRAM_FAIL_CHAT: failChat,
};
delete env.NODE_OPTIONS;

let child;
let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok ? '' : ' ' + detail}`);
}

async function start() {
  child = spawn(process.execPath, ['--no-warnings', '--import', './scripts/mock-telegram.mjs', 'server.mjs'], { cwd: root, env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', chunk => { if (String(chunk).includes('открыт')) resolve(); });
    child.on('exit', code => reject(new Error('Сервер завершился с кодом ' + code)));
  });
}
async function stop() {
  child.removeAllListeners('exit');
  const closed = new Promise(resolve => child.once('exit', resolve));
  child.kill();
  await closed;
}

let cookie = '';
async function call(path, { method, body, headers = {}, raw } = {}) {
  const response = await fetch(base + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = response.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  if (raw) return response;
  return { status: response.status, data: await response.json().catch(() => ({})) };
}
const auth = key => ({ Authorization: 'Bearer ' + key });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function initData(id) {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'AAH' + id,
    user: JSON.stringify({ id, first_name: 'Тест', allows_write_to_pm: true }),
  });
  params.sort();
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', secret).update([...params].map(([k, v]) => `${k}=${v}`).join('\n')).digest('hex');
  params.set('hash', hash);
  return params.toString();
}
const messages = () => existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function main() {
  await start();

  // Базовые адреса
  check('/health', (await call('/health')).data.ok === true);
  const config = (await call('/app-config.json')).data;
  check('/app-config.json', config.loyaltyEnabled && config.pickupNotifications && config.miniAppLink === env.MINI_APP_LINK && !JSON.stringify(config).includes(token));
  for (const page of ['/', '/admin/', '/admin', '/index.html']) {
    const response = await call(page, { raw: true, headers: {} });
    check('страница ' + page, response.status === 200 || (page === '/admin' && response.status === 308) || response.status === 200);
  }
  check('/.env недоступен', (await call('/.env')).status === 404);
  check('server.mjs недоступен', (await call('/server.mjs')).status === 404);
  check('обход пути закрыт', (await call('/..%2fserver.mjs')).status === 404);
  check('API панели закрыт без входа', (await call('/api/admin/pickup')).status === 401);
  check('неверный пароль', (await call('/api/admin/login', { body: { password: 'wrong-wrong-wrong-1' } })).status === 401);
  check('чужой Origin отклонён', (await call('/api/admin/login', { body: { password }, headers: { Origin: 'https://evil.example' } })).status === 403);
  check('вход в панель', (await call('/api/admin/login', { body: { password } })).data.ok === true && cookie.startsWith('ph_staff='));
  const staffCookie = cookie;

  // Предзаказы
  const guestCookie = '';
  const asGuest = async (...args) => { cookie = guestCookie; const result = await call(...args); cookie = staffCookie; return result; };
  check('приём выключен по умолчанию', (await asGuest('/api/pickup/slots')).data.enabled === false);
  const key1 = randomUUID();
  const closed = await asGuest('/api/pickup/orders', { body: { key: key1, items: [{ id: 'classic', quantity: 1 }], pickupAt: Date.now() + 3_600_000 } });
  check('заказ при выключенном приёме отклонён', closed.status === 409);
  check('неверные настройки отклонены', (await call('/api/admin/pickup/settings', { body: { enabled: true, leadMinutes: 1, capacity: 1 } })).status === 400);
  check('включение приёма', (await call('/api/admin/pickup/settings', { body: { enabled: true, leadMinutes: 15, capacity: 1 } })).data.settings.enabled === true);
  const slots = (await asGuest('/api/pickup/slots')).data;
  check('есть свободные слоты', slots.enabled && slots.slots.length > 0, JSON.stringify(slots).slice(0, 200));
  const [slotA, slotB] = slots.slots;
  check('слоты кратны 15 минутам', slots.slots.every(at => (at / 60_000) % 15 === 0));
  const places = { key: key1, name: 'Анна', items: [{ id: 'classic', quantity: 2 }, { id: 'mors', quantity: 1 }], pickupAt: slotA, total: 1, notify: false };
  const placed = await asGuest('/api/pickup/orders', { body: places });
  check('создан заказ с номером', placed.status === 200 && /^ПХ-\d{4}$/.test(placed.data.order.number));
  check('сумма считается на сервере', placed.data.order.total === 360 * 2 + 99, 'total=' + placed.data.order.total);
  const again = await asGuest('/api/pickup/orders', { body: places });
  check('повторная отправка не создаёт дубль', again.data.order?.id === placed.data.order.id);
  check('лимит интервала', (await asGuest('/api/pickup/orders', { body: { ...places, key: randomUUID() } })).status === 409);
  check('неизвестное блюдо отклонено', (await asGuest('/api/pickup/orders', { body: { ...places, key: randomUUID(), pickupAt: slotB, items: [{ id: 'nope', quantity: 1 }] } })).status === 400);
  check('слишком большое количество отклонено', (await asGuest('/api/pickup/orders', { body: { ...places, key: randomUUID(), pickupAt: slotB, items: [{ id: 'classic', quantity: 11 }] } })).status === 400);
  check('время вне сетки отклонено', (await asGuest('/api/pickup/orders', { body: { ...places, key: randomUUID(), pickupAt: slotB + 1000 } })).status === 409);
  check('слот после заказа занят', !(await asGuest('/api/pickup/slots')).data.slots.includes(slotA));
  check('гость видит заказ по ключу', (await asGuest('/api/pickup/order', { headers: auth(key1) })).data.order.status === 'pending');
  check('чужой ключ не открывает заказ', (await asGuest('/api/pickup/order', { headers: auth(randomUUID()) })).status === 404);

  // Отмена гостем до принятия
  const cancelled = await asGuest('/api/pickup/cancel', { method: 'POST', headers: auth(key1) });
  check('гость отменил заказ до принятия', cancelled.data.order?.status === 'cancelled');
  check('слот освободился после отмены', (await asGuest('/api/pickup/slots')).data.slots.includes(slotA));

  // Жизненный цикл на кухне
  const key2 = randomUUID();
  const order2 = (await asGuest('/api/pickup/orders', { body: { key: key2, name: 'Борис', items: [{ id: 'deer', quantity: 1 }], pickupAt: slotA, notify: true, initData: initData(555) } })).data.order;
  check('заказ с уведомлением создан', order2.notification === 'requested');
  const queue = (await call('/api/admin/pickup')).data;
  check('заказ виден кухне', queue.orders.some(order => order.id === order2.id && order.status === 'pending'));
  check('пропуск шага запрещён', (await call('/api/admin/pickup/orders/' + order2.id, { body: { status: 'ready', revision: order2.revision } })).status === 409);
  const confirmed = (await call('/api/admin/pickup/orders/' + order2.id, { body: { status: 'confirmed', revision: order2.revision } })).data.order;
  check('кухня приняла', confirmed.status === 'confirmed');
  check('устаревшая версия отклонена', (await call('/api/admin/pickup/orders/' + order2.id, { body: { status: 'ready', revision: order2.revision } })).status === 409);
  check('отмена гостем после принятия запрещена', (await asGuest('/api/pickup/cancel', { method: 'POST', headers: auth(key2) })).status === 409);
  check('сообщений до готовности нет', messages().length === 0);
  const ready = (await call('/api/admin/pickup/orders/' + order2.id, { body: { status: 'ready', revision: confirmed.revision } })).data.order;
  check('готов к выдаче', ready.status === 'ready');
  for (let i = 0; i < 30 && !messages().length; i += 1) await sleep(100);
  const sent = messages();
  check('уведомление ушло через Bot API', sent.length === 1 && sent[0].method === 'sendMessage' && sent[0].body.chat_id === '555', JSON.stringify(sent));
  check('в уведомлении ссылка на заказ', sent[0]?.body.reply_markup?.inline_keyboard?.[0]?.[0]?.url === `https://t.me/pelmen_test_bot?startapp=pickup_order_${order2.id}`, sent[0]?.body.reply_markup?.inline_keyboard?.[0]?.[0]?.url);
  await sleep(200);
  check('статус уведомления sent', (await asGuest('/api/pickup/order', { headers: auth(key2) })).data.order.notification === 'sent');
  const collected = (await call('/api/admin/pickup/orders/' + order2.id, { body: { status: 'collected', revision: ready.revision } })).data.order;
  check('заказ выдан', collected.status === 'collected');
  check('выданный заказ в архиве', (await call('/api/admin/pickup')).data.orders.some(order => order.id === order2.id && order.status === 'collected'));

  // Ошибка уведомления не ломает статус
  const key3 = randomUUID();
  const order3 = (await asGuest('/api/pickup/orders', { body: { key: key3, items: [{ id: 'chicken', quantity: 1 }], pickupAt: slotB, notify: true, initData: initData(Number(failChat)) } })).data.order;
  let step = (await call('/api/admin/pickup/orders/' + order3.id, { body: { status: 'confirmed', revision: order3.revision } })).data.order;
  step = (await call('/api/admin/pickup/orders/' + order3.id, { body: { status: 'ready', revision: step.revision } })).data.order;
  let seen;
  for (let i = 0; i < 40; i += 1) {
    seen = (await asGuest('/api/pickup/order', { headers: auth(key3) })).data.order;
    if (seen.notification === 'failed') break;
    await sleep(100);
  }
  check('при ошибке Telegram статус заказа доступен', seen.status === 'ready' && seen.notification === 'failed', JSON.stringify(seen));
  const forged = await asGuest('/api/pickup/orders', { body: { key: randomUUID(), items: [{ id: 'mors', quantity: 1 }], pickupAt: (await asGuest('/api/pickup/slots')).data.slots.at(-1), notify: true, initData: initData(9).replace(/hash=[a-f0-9]+/, 'hash=' + '0'.repeat(64)) } });
  check('подделанный initData не включает уведомления', forged.data.order?.notification === 'off', JSON.stringify(forged.data));

  // Акции
  const draft = await call('/api/admin/offers', { body: { title: 'Тестовая акция', benefit: 'Морс в подарок', description: 'Условия теста', code: 'ТЕСТ', audience: 'all', theme: 'orange', state: 'draft', startsAt: '', endsAt: '', action: '', imageData: png } });
  check('черновик с фото сохранён', draft.status === 200 && draft.data.offer.image.startsWith('/api/media/'), JSON.stringify(draft.data));
  const offer = draft.data.offer;
  check('черновик не виден гостям', !(await asGuest('/api/offers')).data.offers.some(item => item.id === offer.id));
  check('фото черновика скрыто от гостей', (await asGuest(offer.image, { raw: true })).status === 404);
  check('фото черновика видно кассе', (await call(offer.image, { raw: true })).status === 200);
  check('не-изображение отклонено', (await call('/api/admin/offers', { body: { ...offer, imageData: 'data:image/png;base64,AAAA' } })).status === 415);
  const published = await call('/api/admin/offers', { body: { ...offer, state: 'published', imageData: undefined } });
  check('акция опубликована', published.data.offer?.state === 'published', JSON.stringify(published.data));
  const live = (await asGuest('/api/offers')).data.offers.find(item => item.id === offer.id);
  check('акция на витрине с фото', Boolean(live?.image) && (await asGuest(live.image, { raw: true })).status === 200);
  const future = new Date(Date.now() + 86_400_000).toISOString();
  const later = new Date(Date.now() + 2 * 86_400_000).toISOString();
  const scheduled = await call('/api/admin/offers', { body: { ...published.data.offer, startsAt: future, endsAt: later } });
  check('запланированная акция не показана', scheduled.status === 200 && !(await asGuest('/api/offers')).data.offers.some(item => item.id === offer.id));
  check('окончание раньше начала отклонено', (await call('/api/admin/offers', { body: { ...scheduled.data.offer, startsAt: later, endsAt: future } })).status === 400);
  check('устаревшая версия акции отклонена', (await call('/api/admin/offers', { body: { ...scheduled.data.offer, revision: 1 } })).status === 409);
  const reopened = await call('/api/admin/offers', { body: { ...scheduled.data.offer, startsAt: '', endsAt: '' } });
  check('акция снова на витрине', (await asGuest('/api/offers')).data.offers.some(item => item.id === offer.id));
  const unpublished = await call('/api/admin/offers', { body: { ...reopened.data.offer, state: 'draft' } });
  check('акция снята с публикации', unpublished.status === 200 && !(await asGuest('/api/offers')).data.offers.some(item => item.id === offer.id));
  await call('/api/admin/offers', { body: { ...unpublished.data.offer, state: 'published' } });

  // Карта гостя
  const subjectData = initData(4242);
  check('карта: без подписи отказ', (await asGuest('/api/club/status', { body: { initData: 'user=%7B%22id%22%3A1%7D' } })).status === 401);
  check('карта: статус', (await asGuest('/api/club/status', { body: { initData: subjectData } })).data.stamps === 0);
  const stampCode = (await asGuest('/api/club/code', { body: { initData: subjectData, type: 'stamp' } })).data.code;
  check('код отметки выдан', /^\d{6}$/.test(stampCode));
  check('кассир подтвердил код', (await call('/api/admin/redeem', { body: { code: stampCode } })).data.stamps === 1);
  check('код одноразовый', (await call('/api/admin/redeem', { body: { code: stampCode } })).status === 404);

  // Перезапуск: данные сохраняются
  await stop();
  cookie = '';
  await start();
  await call('/api/admin/login', { body: { password } });
  const after = (await call('/api/admin/pickup')).data;
  check('после перезапуска заказы сохранены', after.orders.length >= 3 && after.settings.enabled === true);
  check('после перезапуска акция сохранена', (await call('/api/admin/offers')).data.offers.some(item => item.id === offer.id));
  check('после перезапуска гость видит заказ', (await call('/api/pickup/order', { headers: auth(key2) })).data.order?.status === 'collected');
  check('после перезапуска карта сохранена', (await call('/api/club/status', { body: { initData: initData(4242) } })).data.stamps === 1);
  await stop();
}

try {
  await main();
} catch (error) {
  failures.push(String(error.stack || error));
  console.error(error);
  try { child?.kill(); } catch { /* уже остановлен */ }
} finally {
  await sleep(300);
  try { rmSync(dataDir, { recursive: true, force: true }); } catch { /* временная папка */ }
}
console.log(`\nПройдено проверок: ${passed}. Ошибок: ${failures.length}.`);
if (failures.length) {
  console.log(failures.join('\n'));
  process.exit(1);
}

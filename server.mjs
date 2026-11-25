import { createHmac, createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { audiences, isLive, nextClubBalance, offerActions, safeId, themes } from './dist/core.js';
import { createPickupService } from './pickup-server.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const web = resolve(root, 'dist');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const publicOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : '';
const dataDir = resolve(process.env.DATA_DIR || resolve(root, 'data'));
const staffPassword = process.env.ADMIN_PASSWORD || '';
const telegramToken = process.env.TELEGRAM_BOT_TOKEN || '';
const clubIdSecret = process.env.CLUB_ID_SECRET || '';
const loyaltyReward = process.env.LOYALTY_REWARD?.trim() || '';
const miniAppLink = process.env.MINI_APP_LINK?.trim() || '';
const loyaltyEnabled = Boolean(staffPassword && telegramToken && clubIdSecret && loyaltyReward);

if (staffPassword && staffPassword.length < 14) throw new Error('ADMIN_PASSWORD должен содержать хотя бы 14 символов.');
if (clubIdSecret && clubIdSecret.length < 32) throw new Error('CLUB_ID_SECRET должен содержать хотя бы 32 символа.');
if (loyaltyReward.length > 80) throw new Error('Название подарка в LOYALTY_REWARD ограничено 80 символами.');
if (miniAppLink && !/^https:\/\/t\.me\/[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)?$/.test(miniAppLink)) {
  throw new Error('MINI_APP_LINK должен быть ссылкой https://t.me/имя_бота или https://t.me/имя_бота/приложение.');
}

mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(resolve(dataDir, 'pelmen-house.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY, content TEXT NOT NULL, updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS offer_media (
    id TEXT PRIMARY KEY REFERENCES offers(id) ON DELETE CASCADE,
    mime TEXT NOT NULL, bytes BLOB NOT NULL
  );
  CREATE TABLE IF NOT EXISTS club_members (
    subject TEXT PRIMARY KEY, stamps INTEGER NOT NULL, rewards INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS club_codes (
    code TEXT PRIMARY KEY, subject TEXT NOT NULL, action TEXT NOT NULL,
    expires_at INTEGER NOT NULL, used_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS club_codes_subject ON club_codes(subject, action);
  CREATE INDEX IF NOT EXISTS club_codes_expires ON club_codes(expires_at);
`);

const minute = 60_000;
const sessions = new Map();
const loginFailures = new Map();
const sessionAge = 8 * 60 * minute;
const cookieName = 'ph_staff';
const hash = value => createHash('sha256').update(value).digest();
const expectedPassword = hash(staffPassword);
const signingKey = createHmac('sha256', 'WebAppData').update(telegramToken).digest();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readJson(request, limit = 16_384) {
  if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new HttpError(415, 'Отправьте данные в формате JSON.');
  }
  if (Number(request.headers['content-length']) > limit) throw new HttpError(413, 'Файл слишком большой.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new HttpError(413, 'Файл слишком большой.');
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new HttpError(400, 'Данные запроса не удалось прочитать.');
  }
}

function checkOrigin(request) {
  const origin = request.headers.origin;
  const ownOrigin = publicOrigin || `http://${request.headers.host}`;
  if ((origin && origin !== ownOrigin) || request.headers['sec-fetch-site'] === 'cross-site') {
    throw new HttpError(403, 'Откройте панель с адреса приложения.');
  }
}

function sessionId(request) {
  const cookie = request.headers.cookie?.split(';').find(part => part.trim().startsWith(cookieName + '='));
  return cookie?.trim().slice(cookieName.length + 1) || '';
}

function signedIn(request) {
  const id = sessionId(request);
  const expiry = sessions.get(id);
  if (!expiry) return false;
  if (expiry > Date.now()) return true;
  sessions.delete(id);
  return false;
}

function setCookie(response, value, age) {
  const secure = publicOrigin.startsWith('https://') ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${cookieName}=${value}; Max-Age=${age}; Path=/api; HttpOnly; SameSite=Strict${secure}`);
}

async function signIn(request, response) {
  if (!staffPassword) throw new HttpError(503, 'Владелец ещё не настроил пароль панели.');
  const { password } = await readJson(request, 2048);
  const now = Date.now();
  const ip = request.socket.remoteAddress;
  for (const [address, record] of loginFailures) {
    if (record.until <= now) loginFailures.delete(address);
  }
  const record = loginFailures.get(ip) || { count: 0, until: now + 10 * minute };
  if (record.count >= 12) throw new HttpError(429, 'Слишком много попыток. Повторите через несколько минут.');
  if (typeof password !== 'string' || !timingSafeEqual(hash(password), expectedPassword)) {
    record.count += 1;
    loginFailures.set(ip, record);
    throw new HttpError(401, 'Проверьте пароль.');
  }
  loginFailures.delete(ip);
  for (const [id, expiry] of sessions) {
    if (expiry <= now) sessions.delete(id);
  }
  sessions.delete(sessionId(request));
  const id = randomBytes(32).toString('base64url');
  sessions.set(id, now + sessionAge);
  setCookie(response, id, sessionAge / 1000);
  return { ok: true };
}

const allOffers = db.prepare(`
  SELECT offers.content, offer_media.id AS media_id
  FROM offers LEFT JOIN offer_media ON offer_media.id = offers.id
  ORDER BY offers.updated_at DESC, offers.id
`);

function offerRow(row) {
  return { ...JSON.parse(row.content), image: row.media_id ? '/api/media/' + row.media_id : '' };
}

function field(body, key, limit, required = false) {
  const value = typeof body[key] === 'string' ? body[key].trim() : '';
  if (value.length > limit || (required && !value)) {
    throw new HttpError(400, 'Проверьте обязательные поля и длину текста.');
  }
  return value;
}

function optionalDate(body, key) {
  const value = field(body, key, 24);
  if (!value) return '';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    throw new HttpError(400, 'Проверьте даты акции.');
  }
  return value;
}

function imageBytes(value) {
  if (!value) return null;
  const match = typeof value === 'string' && /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new HttpError(415, 'Загрузите фото в JPEG, PNG или WebP.');
  const [, type, base64] = match;
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length > 2 * 1024 * 1024) throw new HttpError(413, 'Размер фото должен быть до 2 МБ.');
  const signatures = {
    jpeg: () => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    png: () => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    webp: () => bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
  };
  if (!signatures[type]()) throw new HttpError(415, 'Формат фотографии не удалось прочитать.');
  return { mime: 'image/' + type, bytes };
}

function saveOffer(body) {
  const image = imageBytes(body.imageData);
  const id = body.id || randomBytes(8).toString('hex');
  const action = body.action ?? '';
  if (!safeId(id)) throw new HttpError(400, 'Неверный номер акции.');
  if (!Object.hasOwn(audiences, body.audience) || !Object.hasOwn(themes, body.theme)
      || !['published', 'draft'].includes(body.state)) {
    throw new HttpError(400, 'Проверьте аудиторию, оформление и статус акции.');
  }
  if (typeof action !== 'string' || !Object.hasOwn(offerActions, action)) {
    throw new HttpError(400, 'Проверьте кнопку акции.');
  }
  const startsAt = optionalDate(body, 'startsAt');
  const endsAt = optionalDate(body, 'endsAt');
  if (startsAt && endsAt && startsAt >= endsAt) throw new HttpError(400, 'Окончание должно быть позже начала.');
  const fields = {
    id, title: field(body, 'title', 80, true), benefit: field(body, 'benefit', 80, true),
    description: field(body, 'description', 1600, true), code: field(body, 'code', 32),
    audience: body.audience, theme: body.theme, state: body.state, startsAt, endsAt, action,
  };
  return transaction(() => {
    const previous = db.prepare('SELECT content FROM offers WHERE id = ?').get(id);
    if (body.id && !previous) throw new HttpError(404, 'Акция не найдена.');
    const revision = previous ? JSON.parse(previous.content).revision : 0;
    if (previous && body.revision !== revision) throw new HttpError(409, 'Акция уже обновлена. Откройте свежую версию и внесите изменения.');
    const offer = { ...fields, revision: revision + 1 };
    db.prepare(`
      INSERT INTO offers (id, content, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at
    `).run(id, JSON.stringify(offer), Date.now());
    if (image) {
      db.prepare(`
        INSERT INTO offer_media (id, mime, bytes) VALUES (?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET mime = excluded.mime, bytes = excluded.bytes
      `).run(id, image.mime, image.bytes);
    } else if (body.removeImage) {
      db.prepare('DELETE FROM offer_media WHERE id = ?').run(id);
    }
    const hasImage = db.prepare('SELECT id FROM offer_media WHERE id = ?').get(id);
    return { ...offer, image: hasImage ? '/api/media/' + id : '' };
  });
}

function serveMedia(request, response, id) {
  const row = db.prepare(`
    SELECT content, mime, bytes FROM offer_media JOIN offers USING (id) WHERE id = ?
  `).get(id);
  if (!row || (!isLive(JSON.parse(row.content)) && !signedIn(request))) {
    throw new HttpError(404, 'Фото не найдено.');
  }
  response.writeHead(200, {
    'Content-Type': row.mime, 'Content-Length': row.bytes.length, 'Cache-Control': 'no-store',
  });
  response.end(request.method === 'HEAD' ? undefined : row.bytes);
}

function telegramUser(initData) {
  const invalid = () => new HttpError(401, 'Откройте мини-приложение из Telegram заново.');
  if (typeof initData !== 'string' || initData.length > 12_000) throw invalid();
  const params = new URLSearchParams(initData);
  const keys = [...params.keys()];
  const receivedHash = params.get('hash');
  const authDate = Number(params.get('auth_date'));
  const now = Math.floor(Date.now() / 1000);
  if (keys.length !== new Set(keys).size || !/^[a-f0-9]{64}$/i.test(receivedHash || '')
      || !Number.isInteger(authDate) || authDate < now - 86_400 || authDate > now + 120) throw invalid();

  params.delete('hash');
  params.sort();
  const check = [...params].map(([key, value]) => `${key}=${value}`).join('\n');
  const expected = createHmac('sha256', signingKey).update(check).digest();
  if (!timingSafeEqual(expected, Buffer.from(receivedHash, 'hex'))) throw invalid();

  let user;
  try { user = JSON.parse(params.get('user')); } catch { throw invalid(); }
  if (!Number.isSafeInteger(user?.id) || user.id <= 0) throw invalid();
  return user;
}

function telegramSubject(initData) {
  const user = telegramUser(initData);
  return createHmac('sha256', clubIdSecret).update('pelmen-house:' + user.id).digest('hex');
}

function clubStatus(subject) {
  const member = db.prepare('SELECT stamps, rewards FROM club_members WHERE subject = ?').get(subject);
  return member || { stamps: 0, rewards: 0 };
}

function issueCode(subject, type) {
  if (type !== 'stamp' && type !== 'reward') throw new HttpError(400, 'Неизвестный вид кода.');
  return transaction(() => {
    if (type === 'reward' && clubStatus(subject).rewards === 0) throw new HttpError(409, 'Подарок пока недоступен.');
    const now = Date.now();
    db.prepare('DELETE FROM club_codes WHERE expires_at < ?').run(now - 60 * minute);
    const current = db.prepare(`
      SELECT code, expires_at AS expiresAt FROM club_codes
      WHERE subject = ? AND action = ? AND expires_at > ? AND used_at IS NULL
    `).get(subject, type, now);
    if (current) return current;
    const expiresAt = now + 5 * minute;
    const insert = db.prepare('INSERT OR IGNORE INTO club_codes (code, subject, action, expires_at) VALUES (?, ?, ?, ?)');
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = String(randomInt(1_000_000)).padStart(6, '0');
      if (insert.run(code, subject, type, expiresAt).changes === 1) return { code, expiresAt };
    }
    throw new HttpError(503, 'Код не удалось создать. Попробуйте ещё раз.');
  });
}

function redeemCode(code) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) throw new HttpError(400, 'Введите шесть цифр с экрана гостя.');
  return transaction(() => {
    const now = Date.now();
    const entry = db.prepare(`
      SELECT subject, action FROM club_codes WHERE code = ? AND expires_at > ? AND used_at IS NULL
    `).get(code, now);
    if (!entry) throw new HttpError(404, 'Код уже использован, истёк или введён неверно.');
    const { stamps, rewards } = clubStatus(entry.subject);
    if (entry.action === 'reward' && !rewards) throw new HttpError(409, 'У гостя нет доступного подарка.');
    const next = nextClubBalance({ stamps, rewards }, entry.action);
    db.prepare('UPDATE club_codes SET used_at = ? WHERE code = ?').run(now, code);
    db.prepare(`
      INSERT INTO club_members (subject, stamps, rewards) VALUES (?, ?, ?)
      ON CONFLICT(subject) DO UPDATE SET stamps = excluded.stamps, rewards = excluded.rewards
    `).run(entry.subject, next.stamps, next.rewards);
    return { ...next, action: entry.action };
  });
}

function requireStaff(request) {
  if (!signedIn(request)) throw new HttpError(401, 'Войдите в панель кафе.');
}

const pickup = createPickupService({ db, transaction, HttpError, telegramUser, telegramToken, miniAppLink, publicOrigin });

function pickupKey(request) {
  const auth = request.headers.authorization;
  return typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
}

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8',
};

async function serveStatic(request, response, path) {
  if (path === '/admin') {
    response.writeHead(308, { Location: '/admin/' });
    response.end();
    return;
  }
  const name = decodeURIComponent(path.endsWith('/') ? path + 'index.html' : path);
  const file = resolve(web, '.' + name);
  const type = mime[extname(file)];
  if (!file.startsWith(web + sep) || !type) throw new HttpError(404, 'Страница не найдена.');
  let content;
  try { content = await readFile(file); } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') throw new HttpError(404, 'Страница не найдена.');
    throw error;
  }
  response.writeHead(200, {
    'Content-Type': type, 'Content-Length': content.length,
    'Cache-Control': name.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache',
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

async function handle(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' https://telegram.org; style-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const method = request.method;
  const reading = method === 'GET' || method === 'HEAD';
  if (!reading) checkOrigin(request);

  if (method === 'GET' && path === '/health') return send(response, 200, { ok: true });
  if (method === 'GET' && path === '/app-config.json') {
    return send(response, 200, {
      demo: false, loyaltyEnabled, loyaltyReward: loyaltyEnabled ? loyaltyReward : '', miniAppLink,
      pickupNotifications: Boolean(telegramToken),
    });
  }
  if (method === 'GET' && path === '/api/offers') {
    const offers = allOffers.all().map(offerRow).filter(offer => isLive(offer));
    return send(response, 200, { offers });
  }
  const mediaMatch = /^\/api\/media\/([a-z0-9-]{1,48})$/.exec(path);
  if (reading && mediaMatch) return serveMedia(request, response, mediaMatch[1]);

  if (method === 'GET' && path === '/api/pickup/slots') return send(response, 200, pickup.slots());
  if (method === 'POST' && path === '/api/pickup/orders') {
    return send(response, 200, { order: pickup.create(await readJson(request)) });
  }
  if (method === 'GET' && path === '/api/pickup/order') {
    return send(response, 200, { order: pickup.guest(pickupKey(request)) });
  }
  if (method === 'POST' && path === '/api/pickup/cancel') {
    return send(response, 200, { order: pickup.cancel(pickupKey(request)) });
  }

  if (method === 'POST' && path === '/api/admin/login') return send(response, 200, await signIn(request, response));
  if (path.startsWith('/api/admin/')) {
    requireStaff(request);
    if (method === 'POST' && path === '/api/admin/logout') {
      sessions.delete(sessionId(request));
      setCookie(response, '', 0);
      return send(response, 200, { ok: true });
    }
    if (method === 'GET' && path === '/api/admin/offers') {
      return send(response, 200, { offers: allOffers.all().map(offerRow) });
    }
    if (method === 'POST' && path === '/api/admin/offers') {
      const offer = saveOffer(await readJson(request, 3 * 1024 * 1024));
      return send(response, 200, { offer });
    }
    if (method === 'POST' && path === '/api/admin/redeem') {
      if (!loyaltyEnabled) throw new HttpError(503, 'Программа отметок ещё не подключена.');
      const { code } = await readJson(request);
      return send(response, 200, redeemCode(code));
    }
    if (method === 'GET' && path === '/api/admin/pickup') return send(response, 200, pickup.queue());
    if (method === 'POST' && path === '/api/admin/pickup/settings') {
      return send(response, 200, { settings: pickup.updateSettings(await readJson(request)) });
    }
    const pickupMatch = /^\/api\/admin\/pickup\/orders\/([1-9][0-9]{0,14})$/.exec(path);
    if (method === 'POST' && pickupMatch) {
      return send(response, 200, { order: pickup.staffStatus(Number(pickupMatch[1]), await readJson(request)) });
    }
  }

  if (method === 'POST' && ['/api/club/status', '/api/club/code'].includes(path)) {
    if (!loyaltyEnabled) throw new HttpError(503, 'Программа отметок ещё не подключена.');
    const body = await readJson(request);
    const subject = telegramSubject(body.initData);
    const result = path.endsWith('/status') ? clubStatus(subject) : issueCode(subject, body.type);
    return send(response, 200, result);
  }
  if (path.startsWith('/api/')) throw new HttpError(404, 'Действие не найдено.');
  if (!reading) throw new HttpError(405, 'Метод запроса не поддерживается.');
  return serveStatic(request, response, path);
}

const server = createServer({ requestTimeout: 30_000, headersTimeout: 12_000 }, (request, response) => {
  handle(request, response).catch(error => {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    const status = error.status || (error instanceof URIError ? 400 : 500);
    if (status === 500) console.error(error);
    send(response, status, { error: status === 500 ? 'На сервере произошла ошибка.' : error.message });
  });
});

server.listen(port, host, () => {
  console.log(`Пельмень Хаус открыт на http://${host}:${server.address().port}`);
});

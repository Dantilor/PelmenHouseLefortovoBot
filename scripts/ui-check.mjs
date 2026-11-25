// Проверка интерфейса в headless Edge/Chrome на временных серверах. Запуск: npm run test:ui
// Нужен установленный Edge или Chrome (EDGE_PATH задаёт путь вручную).
// Для чтения QR нужен jsQR: npm i jsqr в любую временную папку и JSQR_PATH=<папка>/node_modules/jsqr/dist/jsQR.js
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const shots = process.env.SHOTS_DIR || join(tmpdir(), 'pelmen-shots');
mkdirSync(shots, { recursive: true });
const token = '123456:TEST_TOKEN_FOR_LOCAL_CHECKS';
const password = 'ui-test-password-123456';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0; const failures = [];
const check = (name, ok, detail = '') => { if (ok) passed++; else failures.push(name + ' ' + detail); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok ? '' : ' ' + detail}`); };

const edgePath = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!edgePath) throw new Error('Не найден Edge или Chrome. Задайте EDGE_PATH.');
const jsQR = process.env.JSQR_PATH ? (await import(pathToFileURL(process.env.JSQR_PATH).href)).default : null;

const servers = [];
async function startServer(port, extra = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'pelmen-ui-'));
  const log = join(dataDir, 'tg.jsonl');
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dataDir, ADMIN_PASSWORD: password, TELEGRAM_BOT_TOKEN: token,
    CLUB_ID_SECRET: 'y'.repeat(40), LOYALTY_REWARD: 'Ягодный морс', PUBLIC_ORIGIN: base, MOCK_TELEGRAM_LOG: log, ...extra };
  delete env.MINI_APP_LINK; Object.assign(env, extra);
  const child = spawn(process.execPath, ['--no-warnings', '--import', './scripts/mock-telegram.mjs', 'server.mjs'], { cwd: project, env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(res => child.stdout.on('data', c => String(c).includes('открыт') && res()));
  const server = { base, dataDir, log, child };
  servers.push(server);
  const login = await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  server.cookie = login.headers.get('set-cookie').split(';')[0];
  server.api = async (path, body) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Cookie: server.cookie }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  return server;
}

const profile = mkdtempSync(join(tmpdir(), 'edge-'));
const edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch('http://127.0.0.1:9333/json/version'); break; } catch { await sleep(200); } }

function initData(id) {
  const params = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'AAH' + id, user: JSON.stringify({ id, first_name: 'Гость' }) });
  params.sort();
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', secret).update([...params].map(([k, v]) => `${k}=${v}`).join('\n')).digest('hex'));
  return params.toString();
}
const stub = (data, user, start) => `(() => { const calls = []; const handlers = {}; window.__tg = { calls, handlers };
 const WebApp = { initData: ${JSON.stringify(data)}, initDataUnsafe: { user: ${JSON.stringify(user)}, start_param: ${JSON.stringify(start || undefined)} }, version: '8.0', platform: 'android',
  isVersionAtLeast: () => true, ready() { calls.push('ready'); }, expand() { calls.push('expand'); },
  setHeaderColor(c) { calls.push('header:' + c); }, setBackgroundColor(c) { calls.push('bg:' + c); }, setBottomBarColor(c) { calls.push('bottom:' + c); },
  safeAreaInset: { top: 0, bottom: 34, left: 0, right: 0 }, onEvent(n, f) { handlers[n] = f; }, offEvent() {},
  BackButton: { show() { calls.push('back:show'); }, hide() { calls.push('back:hide'); }, onClick(f) { handlers.back = f; } },
  HapticFeedback: { impactOccurred() {} }, requestWriteAccess(cb) { calls.push('requestWriteAccess'); setTimeout(() => { WebApp.initDataUnsafe.user.allows_write_to_pm = true; cb(true); }, 10); },
  openLink(u) { calls.push('openLink:' + u); }, openTelegramLink(u) { calls.push('openTelegramLink:' + u); } };
 window.Telegram = { WebApp }; })();`;

const external = new Set();
async function newPage({ width, height = 800, telegram = null, reduced = false, base }) {
  const target = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const waiting = new Map(); const events = [];
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id && waiting.has(m.id)) { const { res, rej } = waiting.get(m.id); waiting.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
    if (m.method === 'Network.requestWillBeSent') { const u = m.params.request.url; if (!/^(https?:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(u)) external.add(u); }
    if (m.method === 'Fetch.requestPaused') {
      if (m.params.request.url.includes('telegram.org')) send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body: Buffer.from(telegram ? stub(telegram.data, telegram.user, telegram.start) : '').toString('base64') }).catch(() => {});
      else send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    }
    if (m.method === 'Runtime.exceptionThrown') events.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.push('CONSOLE ' + m.params.args.map(a => a.value || a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) events.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Log.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*telegram.org*' }] });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 600 });
  if (reduced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const page = {
    send, events, base,
    async goto(url) { await send('Page.navigate', { url }); await sleep(300); await page.waitFor('document.readyState === "complete"'); await sleep(500); },
    async eval(expr) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed: ' + expr); return r.result.value; },
    async waitFor(expr, timeout = 6000) { const end = Date.now() + timeout; while (Date.now() < end) { try { if (await page.eval(expr)) return true; } catch { /* переход */ } await sleep(100); } return false; },
    async shot(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(shots, name + '.png'), Buffer.from(r.data, 'base64')); },
    async tap(selector, label = selector) {
      const info = await page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { ok: !!top && (top === el || el.contains(top)), inside: r.left >= 0 && r.right <= innerWidth, disabled: el.disabled === true }; })()`);
      if (!info) { check('нажатие: ' + label, false, 'элемент не найден'); return false; }
      const good = info.ok && info.inside && !info.disabled;
      if (!good) check('доступность: ' + label, false, JSON.stringify(info));
      await page.eval(`document.querySelector(${JSON.stringify(selector)}).click()`);
      await sleep(250);
      return good;
    },
    set: (selector, value) => page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`),
    text: sel => page.eval(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? null`),
    async close() { ws.close(); await fetch('http://127.0.0.1:9333/json/close/' + target.id).catch(() => {}); },
  };
  return page;
}

async function adminLogin(page) {
  await page.goto(page.base + '/admin/');
  await page.eval(`(() => { const i = document.querySelector('input[type=password]'); i.value = ${JSON.stringify(password)}; i.form.requestSubmit(); })()`);
  return page.waitFor('!!document.querySelector("#offer-form")');
}

// Читает QR с изображения (dataURL) и возвращает текст
async function decodeQr(page, dataUrl) {
  if (!jsQR) return null;
  const raw = await page.eval(`(async () => { const img = new Image(); img.src = ${JSON.stringify(dataUrl)}; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
    return { w: c.width, h: c.height, b64: btoa(s) }; })()`);
  const bytes = Buffer.from(raw.b64, 'base64');
  const result = jsQR(new Uint8ClampedArray(bytes.buffer, bytes.byteOffset, bytes.length), raw.w, raw.h);
  return result?.data ?? null;
}

const openQrCanvas = async (page, selector) => {
  await page.tap(selector, 'QR: ' + selector);
  await page.waitFor('!document.querySelector(".qr-poster").hidden && !document.querySelector("[data-action=download-qr]").disabled', 8000);
  return page.eval('document.querySelector(".qr-poster").toDataURL("image/png")');
};

try {
  const A = await startServer(3201);
  await A.api('/api/admin/pickup/settings', { enabled: true, leadMinutes: 15, capacity: 4 });

  // ===== 1. Горизонтальная прокрутка всей страницы =====
  const routes = ['home', 'menu', 'offers', 'club', 'lunch/400/drink', 'pickup', 'pickup/orders', 'game-night'];
  for (const width of [320, 360, 390, 430]) {
    const p = await newPage({ width, height: 800, base: A.base });
    await p.goto(A.base + '/');
    for (const route of routes) {
      await p.eval(`location.hash = ${JSON.stringify(route)}`);
      await sleep(500);
      const m = await p.eval(`(() => {
        window.scrollTo(300, 0);
        const doc = document.documentElement;
        const clipped = el => { for (let a = el.parentElement; a && a !== document.body && a !== doc; a = a.parentElement) {
          const o = getComputedStyle(a).overflowX; if (o !== 'visible') { const r = a.getBoundingClientRect(); return r.left >= -3 && r.right <= innerWidth + 3; } } return false; };
        const bad = [...document.querySelectorAll('main *, .site-header *, .bottom-nav *, footer *')].filter(e => { const r = e.getBoundingClientRect();
          return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !clipped(e); }).slice(0, 4).map(e => (e.className?.baseVal ?? e.className) || e.tagName);
        const scrollers = [...document.querySelectorAll('main *')].filter(e => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).length;
        const footer = document.querySelector('#footer').getBoundingClientRect(); const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
        window.scrollTo(0, 1e6);
        const f2 = document.querySelector('#footer').getBoundingClientRect(); const navVisible = getComputedStyle(document.querySelector('.bottom-nav')).display !== 'none';
        return { scrollX: window.scrollX, sw: doc.scrollWidth, bw: document.body.scrollWidth, iw: innerWidth, bad, scrollers, footerHiddenByNav: navVisible && f2.bottom > document.querySelector('.bottom-nav').getBoundingClientRect().top + 1 };
      })()`);
      check(`${width}px #${route}: страница не прокручивается вбок`, m.scrollX === 0 && m.sw <= m.iw && m.bw <= m.iw, JSON.stringify(m));
      check(`${width}px #${route}: нет неожиданно выступающих элементов`, !m.bad.length, JSON.stringify(m.bad));
      check(`${width}px #${route}: подвал не закрыт нижней панелью`, !m.footerHiddenByNav, '');
      if (route === 'home') check(`${width}px: карусель блюд прокручивается внутри себя`, m.scrollers > 0 || width >= 700, 'scrollers=' + m.scrollers);
      if (width === 320 || width === 390) await p.shot(`r${width}-${route.replaceAll('/', '-')}`);
    }
    check(`${width}px: нет ошибок JS`, !p.events.length, p.events.join('; '));
    await p.close();
  }

  // ===== 2. Акция с фото через панель =====
  const admin = await newPage({ width: 1100, height: 1000, base: A.base });
  check('панель: вход', await adminLogin(admin));
  await admin.tap('[data-action=new]', 'Создать');
  const moscow = ms => new Date(Date.now() + ms + 3 * 3600_000).toISOString().slice(0, 16);
  await admin.set('[name=title]', 'Фото-проверка');
  await admin.set('[name=benefit]', 'Морс в подарок');
  await admin.set('[name=description]', 'Покажи код на кассе при заказе пельменей.');
  await admin.set('[name=code]', 'ФОТО-ТЕСТ');
  await admin.set('[name=audience]', 'student');
  await admin.set('[name=startsAt]', moscow(-3600_000));
  await admin.set('[name=endsAt]', moscow(30 * 3600_000));
  const doc = await admin.send('DOM.getDocument');
  const input = await admin.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '[name=photo]' });
  await admin.send('DOM.setFileInputFiles', { nodeId: input.nodeId, files: [join(project, 'dist/assets/venue1.webp')] });
  check('панель: фото подготовлено', await admin.waitFor('document.querySelector("#form-status").innerText.includes("Фото готово")', 8000), await admin.text('#form-status'));
  check('панель: предпросмотр фото', await admin.eval('document.querySelector("#admin-photo img")?.src.startsWith("data:image/jpeg")'));
  await admin.tap('button[type=submit][value=published]', 'Опубликовать');
  check('панель: акция опубликована', await admin.waitFor('document.querySelector("#form-status").innerText.includes("Опубликована")', 6000), await admin.text('#form-status'));
  const offer = (await A.api('/api/admin/offers')).data.offers.find(o => o.title === 'Фото-проверка');
  check('сервер: акция с фото сохранена', offer?.state === 'published' && offer.image.startsWith('/api/media/') && offer.startsAt && offer.endsAt, JSON.stringify(offer));
  check('панель: акция в списке и есть «QR акции»', await admin.eval('document.querySelector("#admin-list").innerText.includes("Фото-проверка") && !!document.querySelector("[data-action=offer-qr]")'));
  await admin.shot('admin-offer');

  // Витрина
  const guest = await newPage({ width: 390, height: 800, base: A.base });
  await guest.goto(A.base + '/#home');
  check('витрина: акция на главной', await guest.waitFor('document.querySelector("#home-offers")?.innerText.includes("Фото-проверка")'));
  await guest.eval('location.hash = "offers"');
  check('витрина: карточка с фото', await guest.waitFor('document.querySelector(".offer-card .offer-photo img")?.naturalWidth > 0'));
  await guest.shot('storefront-offers');
  await guest.tap('.offer-open', 'карточка акции');
  check('витрина: открыта акция', await guest.waitFor('document.querySelector("#sheet-title")?.innerText === "Фото-проверка"'));
  const sheetText = await guest.text('#sheet-content');
  check('витрина: выгода, условия, срок по МСК', sheetText.includes('Морс в подарок') && sheetText.includes('Покажи код на кассе') && sheetText.includes('МСК') && sheetText.includes('Студентам'), sheetText);
  check('витрина: фото в купоне', await guest.eval('document.querySelector(".coupon-ticket img")?.naturalWidth > 0 && document.querySelector(".coupon-ticket img").src.includes("/api/media/")'));
  await guest.tap('[data-action=show-coupon]', 'Показать на кассе');
  check('витрина: код показан', (await guest.text('#coupon-code')).includes('ФОТО-ТЕСТ'));
  await guest.shot('storefront-offer-sheet');
  await guest.eval('document.querySelector("#sheet").close()');
  await guest.tap('[data-action=audience][data-value=neighbor]', 'фильтр «Соседям»');
  check('витрина: фильтр скрывает акцию для студентов', !(await guest.text('#offer-results')).includes('Фото-проверка'));

  // Плакат: скачивание PNG
  const downloads = mkdtempSync(join(tmpdir(), 'ph-dl-'));
  await admin.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads, eventsEnabled: true });
  await admin.tap('[data-action=offer-qr]', 'QR акции');
  check('QR: плакат нарисован', await admin.waitFor('!document.querySelector(".qr-poster").hidden && !document.querySelector("[data-action=download-qr]").disabled', 8000));
  const expectedUrl = `${A.base}/#offer/${offer.id}`;
  check('QR: ссылка в окне', (await admin.eval('document.querySelector(".qr-url input").value')) === expectedUrl);
  await admin.shot('qr-dialog');
  await admin.tap('[data-action=download-qr]', 'Скачать плакат PNG');
  const file = join(downloads, 'pelmen-house-qr.png');
  for (let i = 0; i < 50 && !existsSync(file); i++) await sleep(100);
  const png = existsSync(file) ? readFileSync(file) : null;
  check('QR: файл PNG скачан', !!png && png.subarray(1, 4).toString() === 'PNG');
  check('QR: размер 1200 × 1500', !!png && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 1500, png ? `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}` : '');
  if (png) copyShot(file, join(shots, 'qr-offer-poster.png'));
  const decoded = png ? await decodeQr(admin, 'data:image/png;base64,' + png.toString('base64')) : null;
  if (jsQR) {
    check('QR: код читается и содержит ссылку на акцию', decoded === expectedUrl, String(decoded));
    const scanned = await newPage({ width: 390, height: 800, base: A.base });
    await scanned.goto(decoded);
    check('QR: ссылка открывает именно эту акцию', await scanned.waitFor('document.querySelector("#sheet-title")?.innerText === "Фото-проверка"', 8000));
    await scanned.close();
  } else console.log('SKIP QR-декодер не подключён (JSQR_PATH)');

  // Остальные плакаты ведут на свои экраны
  const posters = [['menu', '#menu'], ['student', '#offers/student'], ['neighbor', '#offers/neighbor'], ['game', '#game-night']];
  for (const [key, hash] of posters) {
    await admin.eval('document.querySelector("#qr-dialog")?.close()');
    const data = await openQrCanvas(admin, `[data-action=open-qr][data-id=${key}]`);
    const url = await decodeQr(admin, data);
    if (!jsQR) continue;
    check(`QR «${key}» ведёт на ${hash}`, url === A.base + '/' + hash, String(url));
    const s = await newPage({ width: 390, height: 800, base: A.base });
    await s.goto(url);
    check(`QR «${key}»: экран открывается`, (await s.eval('location.hash')) === hash && (await s.text('h1')) !== null);
    await s.close();
  }
  check('панель/витрина: нет ошибок JS', !admin.events.length && !guest.events.length, [...admin.events, ...guest.events].join('; '));

  // Снятие с публикации
  await admin.eval('document.querySelector("#qr-dialog")?.close()');
  await admin.tap('[data-action=unpublish]', 'Снять с публикации');
  await admin.waitFor('document.querySelector("#form-status").innerText.includes("Черновик")');
  await guest.eval('location.hash = "home"; location.hash = "offers"');
  await guest.eval('document.dispatchEvent(new Event("visibilitychange"))');
  check('витрина: после снятия акции нет', await guest.waitFor('!document.querySelector("#offer-results")?.innerText.includes("Фото-проверка") && !document.querySelector(".offer-card")', 6000) || !(await guest.text('#main')).includes('Фото-проверка'));

  // ===== 3. Ссылка Main Mini App: QR ведёт в Telegram и открывает акцию =====
  const B = await startServer(3202, { MINI_APP_LINK: 'https://t.me/pelmen_test_bot' });
  const created = await B.api('/api/admin/offers', { title: 'QR Telegram', benefit: 'Тест', description: 'Условия', code: '', audience: 'all', theme: 'orange', state: 'published', startsAt: '', endsAt: '', action: '' });
  const adminB = await newPage({ width: 1100, height: 1000, base: B.base });
  await adminLogin(adminB);
  const dataB = await openQrCanvas(adminB, '[data-action=offer-qr]');
  const urlB = await decodeQr(adminB, dataB);
  const wanted = `https://t.me/pelmen_test_bot?startapp=offer_${created.data.offer.id}`;
  if (jsQR) check('QR с MINI_APP_LINK ведёт в Telegram', urlB === wanted, String(urlB));
  const param = new URL(wanted).searchParams.get('startapp');
  const tg = await newPage({ width: 390, height: 800, base: B.base, telegram: { data: initData(1), user: { id: 1, first_name: 'Гость' }, start: param } });
  await tg.goto(B.base + '/');
  check('Telegram startapp открывает акцию из QR', await tg.waitFor('document.querySelector("#sheet-title")?.innerText === "QR Telegram"', 8000));
  await tg.close(); await adminB.close();

  await guest.close(); await admin.close();
} catch (e) {
  failures.push(String(e.stack || e)); console.error(e);
} finally {
  edge.kill();
  for (const s of servers) s.child.kill();
  await sleep(800);
  for (const d of [profile, ...servers.map(s => s.dataDir)]) try { rmSync(d, { recursive: true, force: true }); } catch { /* временная папка */ }
}
console.log(`\nПройдено: ${passed}. Ошибок: ${failures.length}`);
if (failures.length) { console.log(failures.join('\n')); process.exit(1); }

function copyShot(from, to) { writeFileSync(to, readFileSync(from)); }


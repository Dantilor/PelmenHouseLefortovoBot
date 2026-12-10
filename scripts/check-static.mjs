// Проверка статической витрины: синтаксис, отсутствие запрещённых API, сетевые запросы только к своему origin.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const port = 8765;
const base = `http://127.0.0.1:${port}`;
let passed = 0; const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed += 1; else failures.push(`${name}${detail ? ' — ' + detail : ''}`);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok ? '' : ' — ' + detail}`);
};

const banned = [
  /localStorage/i, /sessionStorage/i, /document\.cookie/i, /Telegram\.WebApp/i,
  /initDataUnsafe/i, /\binitData\b/, /navigator\.geolocation/i,
  /google-analytics|googletagmanager|gtag\(|ym\(|metrika|facebook\.net|pixel/i,
  /fetch\s*\(/, /XMLHttpRequest/, /WebSocket\s*\(/, /api\.telegram\.org/i,
];
const allowedExternalHosts = new Set(['yandex.ru', 'yandex.com', 'pelmenhouse51.ru', 't.me']);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

for (const file of ['content.js', 'core.js', 'app.js', 'lunch.js', 'game-night.js', 'picker.js', 'index.html', 'styles.css', 'game-night.css']) {
  check(`файл dist/${file}`, existsSync(join(dist, file)));
}
check('workflow GitHub Pages', existsSync(join(root, '.github/workflows/pages.yml')));
check('панель admin отсутствует', !existsSync(join(dist, 'admin')));
check('pickup-модули отсутствуют', !existsSync(join(dist, 'pickup-ui.js')) && !existsSync(join(dist, 'pickup.css')));
const indexHtml = readFileSync(join(dist, 'index.html'), 'utf8');
check('index задаёт base для подпапки', /document\.write\('<base href="'/.test(indexHtml));

for (const file of walk(dist).filter(path => /\.(js|html|css)$/.test(path))) {
  const text = readFileSync(file, 'utf8');
  const rel = file.slice(dist.length + 1).replaceAll('\\', '/');
  for (const pattern of banned) {
    const hit = text.match(pattern);
    check(`${rel}: нет ${pattern}`, !hit, hit?.[0]);
  }
}

for (const file of ['app.js', 'core.js', 'lunch.js', 'game-night.js', 'picker.js', 'content.js']) {
  const result = spawnSync(process.execPath, ['--check', join(dist, file)], { cwd: root, encoding: 'utf8' });
  check(`синтаксис ${file}`, result.status === 0, (result.stderr || '').trim());
}

const content = await import(pathToFileURL(join(dist, 'content.js')).href);
check('меню не пустое', Array.isArray(content.menu) && content.menu.length > 0);
check('акции описаны в content.js', Array.isArray(content.offers) && content.offers.length > 0);
check('есть опубликованные акции', content.offers.some(offer => offer.state === 'published'));
for (const dish of content.menu) {
  check(`визуал ${dish.id}`, !dish.image || existsSync(join(dist, dish.image)));
  check(`цена ${dish.id}`, Number.isSafeInteger(dish.price) && dish.price > 0);
}
check('шрифты локальные', existsSync(join(dist, 'assets', 'fonts.css')) && existsSync(join(dist, 'assets', 'rubik-cyrillic.woff2')));

check('нет Telegram WebApp SDK', !indexHtml.includes('telegram-web-app.js'));
check('нет сторонних скриптов в index.html', ![...indexHtml.matchAll(/<script[^>]+src=["']([^"']+)/g)].some(([, src]) => /^https?:/i.test(src)));
check('нет сторонних стилей в index.html', ![...indexHtml.matchAll(/<link[^>]+href=["']([^"']+)/g)].some(([, href]) => /^https?:/i.test(href)));

const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((resolve, reject) => {
  server.stdout.on('data', chunk => { if (String(chunk).includes('витрина')) resolve(); });
  server.on('exit', code => reject(new Error('сервер завершился: ' + code)));
  setTimeout(() => reject(new Error('таймаут запуска')), 5000);
});

const pages = ['/', '/index.html', '/app.js', '/content.js', '/styles.css', '/assets/logo.webp', '/assets/brand-label.svg', '/assets/hero-pelmeni-v2.webp', '/assets/fonts.css'];
for (const path of pages) {
  const response = await fetch(base + path);
  check(`HTTP ${path}`, response.ok, String(response.status));
}

const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (edgePath) {
  const profile = mkdtempSync(join(tmpdir(), 'ph-static-'));
  const edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=9344', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 40; i += 1) {
    try { await fetch('http://127.0.0.1:9344/json/version'); break; } catch { await new Promise(r => setTimeout(r, 150)); }
  }
  const target = await (await fetch('http://127.0.0.1:9344/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve));
  let id = 0; const waiting = new Map(); const requests = []; const events = [];
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const current = ++id; waiting.set(current, { resolve, reject });
    ws.send(JSON.stringify({ id: current, method, params }));
  });
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && waiting.has(message.id)) {
      const { resolve, reject } = waiting.get(message.id); waiting.delete(message.id);
      message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result);
    }
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    if (message.method === 'Runtime.exceptionThrown') events.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  });
  await send('Network.enable'); await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: base + '/' });
  await new Promise(r => setTimeout(r, 1800));
  const title = await send('Runtime.evaluate', { expression: 'document.querySelector("h1")?.innerText || ""', returnByValue: true });
  check('главная отрисована', String(title.result.value).includes('Горячая'), title.result.value);
  await send('Page.navigate', { url: base + '/#offers' });
  await new Promise(r => setTimeout(r, 800));
  const offers = await send('Runtime.evaluate', { expression: 'document.querySelector("#offer-results")?.innerText || ""', returnByValue: true });
  check('акции на витрине', String(offers.result.value).includes('Первый визит') || String(offers.result.value).includes('акци'), offers.result.value);
  await send('Page.navigate', { url: base + '/#lunch/400/drink' });
  await new Promise(r => setTimeout(r, 800));
  const lunch = await send('Runtime.evaluate', { expression: 'document.querySelector("#lunch-result")?.innerText || ""', returnByValue: true });
  check('обед по бюджету без сохранения', String(lunch.result.value).includes('₽'), lunch.result.value);
  const storage = await send('Runtime.evaluate', {
    expression: '({ ls: localStorage.length, ss: sessionStorage.length, cookie: document.cookie })',
    returnByValue: true,
  });
  check('localStorage пуст', storage.result.value.ls === 0, JSON.stringify(storage.result.value));
  check('sessionStorage пуст', storage.result.value.ss === 0, JSON.stringify(storage.result.value));
  check('cookies пусты', storage.result.value.cookie === '', storage.result.value.cookie);
  const foreign = [...new Set(requests)].filter(url => {
    if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return false;
    try { return !allowedExternalHosts.has(new URL(url).hostname.replace(/^www\./, '')); }
    catch { return true; }
  });
  check('сетевые запросы только к своему origin (и клики по разрешённым ссылкам)', foreign.length === 0, foreign.join(', '));
  check('нет ошибок JS', events.length === 0, events.join('; '));
  const fragmentSent = requests.some(url => url.includes('#') && new URL(url).hash);
  check('фрагмент URL не уходит в HTTP-запросах', !fragmentSent, requests.filter(u => u.includes('#')).join(', '));

  // Подпапка как на GitHub Pages: /pelmen-house/
  server.kill();
  await new Promise(r => setTimeout(r, 400));
  const subPort = port + 1;
  const subBase = `http://127.0.0.1:${subPort}`;
  const subPrefix = '/pelmen-house';
  const subServer = spawn(process.execPath, ['scripts/serve.mjs'], {
    cwd: root, env: { ...process.env, PORT: String(subPort), BASE_PATH: subPrefix }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    subServer.stdout.on('data', chunk => { if (String(chunk).includes('витрина')) resolve(); });
    subServer.on('exit', code => reject(new Error('сервер подпапки: ' + code)));
    setTimeout(() => reject(new Error('таймаут подпапки')), 5000);
  });
  requests.length = 0; events.length = 0;
  await send('Page.navigate', { url: subBase + subPrefix });
  await new Promise(r => setTimeout(r, 1500));
  const redirected = await send('Runtime.evaluate', { expression: 'location.pathname + "|" + (document.querySelector("base")?.href || "") + "|" + (document.querySelector("h1")?.innerText || "")', returnByValue: true });
  const [subPath, subHref, subTitle] = String(redirected.result.value).split('|');
  check('подпапка: редирект на завершающий слэш', subPath === subPrefix + '/', subPath);
  check('подпапка: base указывает на /pelmen-house/', subHref.includes(subPrefix + '/'), subHref);
  check('подпапка: главная отрисована', subTitle.includes('Горячая'), subTitle);
  const hero = await send('Runtime.evaluate', { expression: 'document.querySelector(".hero-food")?.currentSrc || document.querySelector(".hero-food")?.src || ""', returnByValue: true });
  check('подпапка: картинка героя из /pelmen-house/assets/', String(hero.result.value).includes(subPrefix + '/assets/hero-pelmeni-v2.webp'), hero.result.value);
  await send('Page.navigate', { url: subBase + subPrefix + '/#menu' });
  await new Promise(r => setTimeout(r, 900));
  const menuOk = await send('Runtime.evaluate', { expression: 'location.hash === "#menu" && !!document.querySelector("#menu-results .product")', returnByValue: true });
  check('подпапка: переход в меню', menuOk.result.value === true);
  const subForeign = [...new Set(requests)].filter(url => {
    if (url.startsWith(subBase) || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return false;
    try { return !allowedExternalHosts.has(new URL(url).hostname.replace(/^www\./, '')); }
    catch { return true; }
  });
  check('подпапка: нет чужих сетевых запросов', subForeign.length === 0, subForeign.join(', '));
  check('подпапка: нет ошибок JS', events.length === 0, events.join('; '));
  subServer.kill();

  ws.close();
  edge.kill();
  await new Promise(r => setTimeout(r, 400));
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* временная папка */ }
} else {
  console.log('SKIP браузерная проверка сети: Edge/Chrome не найден');
  server.kill();
}

await new Promise(r => setTimeout(r, 300));
console.log(`\nПройдено: ${passed}. Ошибок: ${failures.length}`);
if (failures.length) {
  console.log(failures.join('\n'));
  process.exit(1);
}

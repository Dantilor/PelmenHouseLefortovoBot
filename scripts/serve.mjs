import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const port = Number(process.env.PORT || 8080);
// Для проверки GitHub Pages: BASE_PATH=/имя-репозитория  (без завершающего слэша)
const basePath = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
};

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (basePath) {
      if (pathname === basePath) {
        response.writeHead(308, { Location: basePath + '/' + url.search });
        response.end();
        return;
      }
      if (!pathname.startsWith(basePath + '/') && pathname !== basePath) {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end('Не найдено');
        return;
      }
      pathname = pathname.slice(basePath.length) || '/';
    }
    const name = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    const file = resolve(root, '.' + name);
    const type = mime[extname(file)];
    if (!file.startsWith(root + sep) || !type) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Не найдено');
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': name.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(error.code === 'ENOENT' ? 'Не найдено' : 'Ошибка сервера');
  }
}).listen(port, '127.0.0.1', () => {
  const prefix = basePath || '';
  console.log(`Статическая витрина: http://127.0.0.1:${port}${prefix}/`);
});

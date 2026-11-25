import qrcode from '../vendor/qrcode.js';

export function qrMatrix(url) {
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  return code;
}

function splitLines(ctx, title, maxWidth) {
  const lines = [''];
  for (const word of title.split(/\s+/)) {
    const last = lines.at(-1);
    const line = last ? last + ' ' + word : word;
    if (last && ctx.measureText(line).width > maxWidth) lines.push(word);
    else lines[lines.length - 1] = line;
  }
  return lines;
}

function drawTitle(ctx, title, center, top) {
  for (let size = 89; size >= 36; size -= 3) {
    ctx.font = `900 ${size}px Rubik, Arial, sans-serif`;
    const lines = splitLines(ctx, title, 1000);
    if (lines.length <= 2 && lines.every(line => ctx.measureText(line).width <= 1000)) {
      lines.forEach((line, index) => ctx.fillText(line, center, top + index * (size + 5)));
      return;
    }
  }
  ctx.fillText(title, center, top, 1000);
}

function drawCode(ctx, code, center, top, width) {
  const modules = code.getModuleCount();
  const step = Math.floor(width / (modules + 8));
  const size = step * (modules + 8);
  const left = Math.floor(center - size / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(left, top, size, size);
  ctx.fillStyle = '#17110e';
  for (let row = 0; row < modules; row += 1) {
    for (let column = 0; column < modules; column += 1) {
      if (code.isDark(row, column)) {
        ctx.fillRect(left + (column + 4) * step, top + (row + 4) * step, step, step);
      }
    }
  }
}

export async function drawPoster(canvas, url, title) {
  const width = 1200;
  const height = 1500;
  const logo = new Image();
  logo.src = new URL('../assets/logo.webp', import.meta.url).href;
  await Promise.allSettled([
    logo.decode(),
    document.fonts.load('900 89px Rubik', 'Пельмень Хаус ' + title),
    document.fonts.load('700 39px Inter', 'Наведи камеру Красноказарменная'),
  ]);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffac32';
  ctx.fillRect(0, 0, width, 435);
  ctx.fillRect(0, 1448, width, 52);
  ctx.fillStyle = '#291913';
  ctx.textBaseline = 'top';

  if (logo.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(107, 115, 43, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(logo, 64, 72, 86, 86);
    ctx.restore();
  }
  ctx.font = '900 44px Rubik, Arial, sans-serif';
  ctx.fillText('пельмень', 167, 72);
  ctx.fillText('хаус.', 167, 110);
  ctx.textAlign = 'center';
  drawTitle(ctx, title, width / 2, 206);

  drawCode(ctx, qrMatrix(url), width / 2, 511, 720);
  ctx.fillStyle = '#291913';
  ctx.font = '700 42px Inter, Arial, sans-serif';
  ctx.fillText('Наведи камеру, чтобы открыть', width / 2, 1270, 1040);
  ctx.font = '600 33px Inter, Arial, sans-serif';
  ctx.fillText('Красноказарменная, 15к1 · Лефортово', width / 2, 1342, 1040);
}

export function downloadPoster(canvas) {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'pelmen-house-qr.png';
  link.click();
}

// Тестовая подмена Telegram Bot API. Подключается только в scripts/smoke-test.mjs через --import.
import { appendFileSync } from 'node:fs';

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url || input);
  if (!url.startsWith('https://api.telegram.org/bot')) return realFetch(input, init);
  const body = JSON.parse(init.body);
  if (process.env.MOCK_TELEGRAM_LOG) appendFileSync(process.env.MOCK_TELEGRAM_LOG, JSON.stringify({ method: url.split('/').at(-1), body }) + '\n');
  const failing = String(body.chat_id) === process.env.MOCK_TELEGRAM_FAIL_CHAT;
  const payload = failing ? { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } : { ok: true, result: { message_id: 1 } };
  return new Response(JSON.stringify(payload), { status: failing ? 403 : 200, headers: { 'Content-Type': 'application/json' } });
};

import { test } from 'node:test';
import { equal, ok, rejects } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { telegram } from '../../server/telegram.js';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('пока Форму пробуют свои, поисковики её не показывают', () => ok(/^\/\*\n(?: {2}.+\n)* {2}X-Robots-Tag: noindex$/m.test(read('client/site/_headers'))));
test('отказ Телеграма приходит словами, но без адреса, в котором лежит ключ', async () => {
  globalThis.fetch = async () => Response.json({ ok: false, description: 'Unauthorized' }); await rejects(telegram({ TELEGRAM_BOT_TOKEN: '1:СЕКРЕТ' }, 'getMe', {}), e => { equal(e.message, 'Телеграм, getMe: Unauthorized'); return true });
});
test('ключей нет ни в настройках, ни в приложении', () => { for (const f of ['wrangler.jsonc', 'client/host.js', 'client/ask.js', 'client/phone.js']) ok(!/\d{8,}:[\w-]{30,}|sk-or-|STORAGE_KEY"\s*:/.test(read(f)), f); ok(/\.dev\.vars/.test(read('.gitignore'))) });

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const hmac = (key, text) => createHmac('sha256', key).update(text).digest();

/** Подпись Телеграма: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app. Возвращает номер человека или null. */
export function telegramId(initData, token, now, maxAge = 86_400) {
  const f = new URLSearchParams(initData), hash = f.get('hash') ?? '';
  // Без ключа бота подпись сделал бы кто угодно
  if (!token || !/^[0-9a-f]{64}$/.test(hash)) return null;
  f.delete('hash');
  const text = [...f.keys()].sort().map(k => `${k}=${f.get(k)}`).join('\n');
  if (!timingSafeEqual(hmac(hmac('WebAppData', token), text), Buffer.from(hash, 'hex'))) return null;
  if (!(now - Number(f.get('auth_date')) <= maxAge)) return null;
  const id = JSON.parse(f.get('user') ?? 'null')?.id;
  return Number.isSafeInteger(id) ? id : null;
}

/** Имя человека в нашей базе. По нему номер Телеграма не узнать без секрета сервера. */
export const personOf = (id, secret) => hmac(secret, `person ${id}`).toString('base64url');

/** Телеграм присылает это слово с каждым сообщением боту: так сервер отличает его от чужих. */
export const botSecret = token => hmac(token, 'forma webhook').toString('hex');

export const hashOf = link => createHash('sha256').update(link).digest('base64url');

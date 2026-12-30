import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const TAG = 16, IV = 12;

/** Записи лежат в базе зашифрованными, ключ от них хранится отдельно, в секрете сервера: этого требуют правила ботов Телеграма (4.4). */
export class Vault {
  /** Ключ свой у каждого человека, а запись привязана к своему имени: переставить её на чужое место нельзя. */
  constructor(secret, who) {
    if (!(secret?.length >= 32)) throw new Error('STORAGE_KEY не задан или короче 32 знаков');
    this.key = createHmac('sha256', secret).update(`data ${who}`).digest();
  }

  seal(name, value) {
    const iv = randomBytes(IV), c = createCipheriv('aes-256-gcm', this.key, iv);
    c.setAAD(Buffer.from(name));
    return Buffer.concat([iv, c.update(JSON.stringify(value), 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
  }

  open(name, text) {
    const b = Buffer.from(text, 'base64'), d = createDecipheriv('aes-256-gcm', this.key, b.subarray(0, IV));
    d.setAAD(Buffer.from(name));
    d.setAuthTag(b.subarray(b.length - TAG));
    return JSON.parse(Buffer.concat([d.update(b.subarray(IV, b.length - TAG)), d.final()]).toString('utf8'));
  }
}

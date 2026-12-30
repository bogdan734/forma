import { need } from './refuse.js';

// Что записывается одним нажатием на виджете
const snack = k => ({ t: 'f', n: 'Перекус', k, p: 0, f: 0, c: 0 }), TAP = { water: { t: 'h', ml: 250 }, k50: snack(50), k200: snack(200), k500: snack(500) };

/** Нажатие на виджете. undo отменяет последнее, пока не сделано следующее. Отдаёт нажатие, которое теперь можно отменить. */
export async function press(store, what, day) {
  if (what === 'undo') { const { tap } = await store.about(); if (!tap) return; await store.write({ [tap.id]: null }); return store.note(me => ({ ...me, tap: undefined })) }
  need(Object.hasOwn(TAP, what)); const at = Date.now(), id = `${TAP[what].t}-${at.toString(36)}${crypto.randomUUID().slice(0, 4)}`;
  const tap = { id, day }; await store.write({ [id]: { ...TAP[what], id, day, at } }); await store.note(me => ({ ...me, tap })); return tap;
}

// Номера не меняются: новый адрес заменит прежние кнопки, а не добавит вторые
const KEYS = [
  ['5b0f4c1e-7a35-4b7e-9a55-0c1f5d1a2e01', 'water', 'Вода +250 мл', 'bitsies_water', 'Записано: 250 мл воды'],
  ['5b0f4c1e-7a35-4b7e-9a55-0c1f5d1a2e02', 'k200', 'Перекус +200 ккал', 'bitsies_hamburger', 'Записано: перекус на 200 ккал'],
  ['5b0f4c1e-7a35-4b7e-9a55-0c1f5d1a2e03', 'undo', 'Отменить', 'bitsies_cancel', 'Последнее нажатие отменено'],
];
/** Готовые кнопки для Android. Вид файла задаёт программа HTTP Shortcuts: https://github.com/Waboodoo/HTTP-Shortcuts */
export const buttons = home => ({ version: 90, compatibilityVersion: 90, categories: [{ id: '5b0f4c1e-7a35-4b7e-9a55-0c1f5d1a2e00', name: 'Форма', shortcuts: KEYS.map(([id, what, name, iconName, successMessage]) => ({
  id, name, iconName, iconBackground: 'FFD02E', method: 'POST', url: `${home}/${what}`, launcherShortcut: true, quickSettingsTileShortcut: true, responseHandling: { uiType: 'toast', successOutput: 'message', successMessage, failureOutput: 'simple' },
})) }] });

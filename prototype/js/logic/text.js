// Числа и слова по-русски
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0 };
const n1 = v => (Math.round(v * 10) / 10).toLocaleString('ru-RU');
const n2 = v => (Math.round(v * 100) / 100).toLocaleString('ru-RU');
/** Изменение со знаком: «+1,5», «−2», «0». */
const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v));
const kc = v => Math.round(v).toLocaleString('ru-RU');
const pl = (n, a) => { const x = Math.abs(n) % 100, y = x % 10; return a[x > 4 && x < 21 ? 2 : y === 1 ? 0 : y > 1 && y < 5 ? 1 : 2] };
const cnt = (n, a) => `${n} ${pl(n, a)}`;
const MIN = ['минута', 'минуты', 'минут'], EXS = ['упражнение', 'упражнения', 'упражнений'], SETS = ['подход', 'подхода', 'подходов'], DAYS = ['день', 'дня', 'дней'];
/** Срок словами: «5 дней», «3 недели», «месяц», «2 года». */
const ago = days => {
  const [n, a] = days < 14 ? [days, DAYS] : days < 28 ? [days / 7, ['неделя', 'недели', 'недель']] : days < 345 ? [days / 30.4, ['месяц', 'месяца', 'месяцев']] : [days / 365, ['год', 'года', 'лет']], k = Math.round(n);
  return k === 1 ? a[0] : cnt(k, a);
};

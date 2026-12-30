// Даты местные, строкой ГГГГ-ММ-ДД. Журнал: записи по видам и дням.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
const sum = (a, k) => a.reduce((s, e) => s + (+e[k] || 0), 0);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const memo = f => { const got = new Map(); return (a, b) => { const k = a + '|' + b; let v = got.get(k); if (v === undefined) got.set(k, v = f(a, b)); return v } };
const dateOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) };
// Один план спрашивает о сдвигах дней тысячи раз, а телефон и сервер считают его часто
const shift = memo((s, n) => { const d = dateOf(s); d.setDate(d.getDate() + n); return iso(d) });
const gap = memo((a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5));
const monday = s => shift(s, -((dateOf(s).getDay() + 6) % 7));

function mkLog(prof, ev) {
  const by = {};
  // my: число, которое человек назвал сам. Оно важнее числа с телефона
  for (const e of Object.values(ev)) (by[e.t] ??= []).push(e.my ? { ...e, ...e.my } : e);
  for (const a of Object.values(by)) a.sort((x, y) => x.day === y.day ? x.at - y.at : x.day < y.day ? -1 : 1);
  const list = (t, d) => d ? (by[t] || []).filter(e => e.day === d) : by[t] || [];
  // Утренняя отметка важнее всего. sl: сон с телефона кусками, ночь и дневной
  const ck = d => ev['c-' + d], phone = d => list('p', d)[0], slept = d => { const v = Object.values(phone(d)?.sl || {}); return ck(d)?.sleep ?? phone(d)?.sleep ?? (v.length ? Math.round(v.reduce((s, h) => s + h, 0) * 10) / 10 : undefined) };
  let kgs; const byDay = () => kgs ??= [...list('c'), ...list('p').filter(e => !ck(e.day)?.kg)].filter(e => e.kg).sort((a, b) => a.day < b.day ? -1 : 1);
  return { prof, ev, list, ck, phone, slept, kgs: byDay, steps: d => phone(d)?.steps, plan: d => ev['w-' + d] || {}, before: (t, d) => list(t).filter(e => e.day < d) };
}

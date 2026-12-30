// Сон, вес и шаги: число на день одно, поэтому новая запись меняет прежнюю, а не ложится рядом
export const FACT = ['sleep', 'kg', 'steps'];
const read = (doc, k) => doc.t === 'c' ? doc[k] : doc.my?.[k], write = (doc, k, v) => doc.t === 'c' ? { ...doc, [k]: v } : { ...doc, my: { ...doc.my, [k]: v } };

/** Записать число: в утреннюю отметку, если она есть, иначе рядом с числами телефона. Отдаёт, что вернуть при отмене, или null, если такое число там уже стоит. */
export async function setFact(store, k, v, day) {
  const c = 'c-' + day, p = 'p-' + day; let back;
  await store.edit([c, p], was => {
    const doc = k !== 'steps' && was[c] || was[p] || { t: 'p', id: p, day, at: Date.now() }, old = read(doc, k);
    back = old === v ? null : { id: doc.id, k, v, old }; return back ? { [doc.id]: write(doc, k, v) } : {};
  });
  return back;
}
/** Вернуть прежнее, если с тех пор это число не меняли. */
export const undoFact = (store, { id, k, v, old }) => store.edit([id], was => was[id] && read(was[id], k) === v ? { [id]: write(was[id], k, old) } : {});

/** Отказ с понятным кодом: его увидит приложение. Всё остальное считается ошибкой сервера. */
export class Refuse extends Error { constructor(status, code) { super(code); this.status = status } }
export const need = (ok, code = 'bad_request') => { if (!ok) throw new Refuse(400, code) };

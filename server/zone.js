const day = timeZone => new Intl.DateTimeFormat('sv-SE', { timeZone });
export const isZone = tz => { try { return typeof tz === 'string' && !!day(tz) } catch { return false } };
/** Какой день сейчас у человека. */
export const dayOf = tz => day(tz ?? 'UTC').format(new Date());

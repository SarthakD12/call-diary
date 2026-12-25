// Times. Always India time, as text like "2026-12-25 17:05:09", the way the helper writes them.
export const MINUTE = 6e4, HOUR = 36e5, DAY = 864e5;
const INDIA = 330 * MINUTE;

export const stamp = (ms) => new Date(ms + INDIA).toISOString().slice(0, 19).replace('T', ' ');
export const dayOf = (ms) => stamp(ms).slice(0, 10);
export const clockOf = (ms) => stamp(ms).slice(11, 16);
export const weekday = (ms) => new Date(ms + INDIA).getUTCDay(); // 0 is Sunday

/** Milliseconds of such a text, or 0 if it is not one. */
export function msOf(text) {
  const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)(?::(\d\d))?$/.exec(text || '');
  return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - INDIA : 0;
}
export const minutes = (clock) => +clock.slice(0, 2) * 60 + +clock.slice(3, 5);
export const clock12 = (clock) => (+clock.slice(0, 2) % 12 || 12) + ':' + clock.slice(3, 5) + (+clock.slice(0, 2) < 12 ? ' AM' : ' PM');
/** "5 PM", or "5:30 PM" when it is not a full hour. */
export const clockShort = (clock) => clock12(clock).replace(':00', '');

// What the page's address may ask for. Anything that makes no sense counts as left out, and numbers are kept within bounds.
import { isDate } from "./sim/sun.js";

export function numberIn(params, key, otherwise, least = -Infinity, most = Infinity) {
  const text = params.get(key)?.trim(), n = text ? Number(text) : NaN;
  return Number.isFinite(n) ? Math.min(most, Math.max(least, n)) : otherwise;
}
export const oneOf = (params, key, list) => (list.includes(params.get(key)) ? params.get(key) : null);
/** A date as 2026-10-01, or null. */
export function dateIn(params, key) {
  const [, y, m, d] = (/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(params.get(key)) ?? []).map(Number), date = { y, m, d };
  return isDate(date) ? date : null;
}
/** A time as 15:44 or 15:44.5, in minutes, or null. */
export function clockIn(params, key) {
  const [, h, m = 0] = /^(\d{1,2})(?::(\d{1,2}(?:\.\d+)?))?$/.exec(params.get(key)) ?? [];
  return h === undefined ? null : h * 60 + +m;
}
/** Everybody asked for as dog-0,stranger-2. `kinds` gives how many there are of each. */
export function companyIn(params, key, kinds) {
  return (params.get(key) ?? "").split(",").map((one) => one.split("-")).filter(([type]) => Object.hasOwn(kinds, type)).slice(0, 4)
    .map(([type, n]) => ({ type, who: Number.isInteger(+n) && +n >= 0 ? +n % kinds[type] : 0 }));
}

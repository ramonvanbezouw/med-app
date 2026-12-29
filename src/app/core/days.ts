import { lang, tr } from './i18n';

/** A calendar day as YYYY-MM-DD, in local time. Sorts and compares as text. */
export type Day = string;

const DAY_MS = 86_400_000;

export function toDay(d: Date): Day {
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getFullYear(), 4)}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Midday, so daylight saving changes can't move the result to another day. */
export function fromDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

function utc(day: Day): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(day: Day, n: number): Day {
  return new Date(utc(day) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Days from `a` to `b`; negative when `b` is earlier. */
export function daysBetween(a: Day, b: Day): number {
  return Math.round((utc(b) - utc(a)) / DAY_MS);
}

/** Adds months, staying on the last day of a shorter month. */
export function addMonths(day: Day, n: number): Day {
  const [y, m, d] = day.split('-').map(Number);
  const month = y * 12 + (m - 1) + n;
  const last = lastDayOfMonth(Math.floor(month / 12), (month % 12) + 1);
  return `${String(Math.floor(month / 12)).padStart(4, '0')}-${String((month % 12) + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(day: Day): number {
  return (new Date(utc(day)).getUTCDay() + 6) % 7;
}

/** The seven days, Monday to Sunday, of the week `day` is in. */
export function weekOf(day: Day): Day[] {
  const monday = addDays(day, -weekday(day));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** Two or three letters of a weekday, from 0 = Monday. */
export function shortWeekday(i: number): string {
  const name = tr(WEEKDAYS[i]);
  return lang() === 'nl' ? name.slice(0, 2).toLowerCase() : name.slice(0, 3);
}
/** "Dec", from 0 = January. */
export function shortMonth(i: number): string {
  return lang() === 'nl' && i === 2 ? 'mrt' : tr(MONTHS[i]).slice(0, 3);
}

/** "Friday 25 December" */
export function longDay(day: Day): string {
  const [, m, d] = day.split('-').map(Number);
  return `${tr(WEEKDAYS[weekday(day)])} ${d} ${tr(MONTHS[m - 1])}`;
}

/** "25 Dec", with the year when it isn't the year of `today`. */
export function shortDay(day: Day, today: Day): string {
  const [y, m, d] = day.split('-').map(Number);
  const text = `${d} ${shortMonth(m - 1)}`;
  return day.slice(0, 4) === today.slice(0, 4) ? text : `${text} ${y}`;
}

/** "21 to 27 December" or "28 December to 3 January" */
export function weekRange(days: readonly Day[]): string {
  const [, m1, d1] = days[0].split('-').map(Number);
  const [, m2, d2] = days[days.length - 1].split('-').map(Number);
  const first = m1 === m2 ? d1 : `${d1} ${tr(MONTHS[m1 - 1])}`;
  return tr('{0} to {1}', first, `${d2} ${tr(MONTHS[m2 - 1])}`);
}

/** Today, yesterday, or a short date. */
export function relativeDay(day: Day, today: Day): string {
  const n = daysBetween(day, today);
  return n === 0 ? tr('Today') : n === 1 ? tr('Yesterday') : shortDay(day, today);
}

/** The time of a moment on the clock here, as HH:MM. */
export function toTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

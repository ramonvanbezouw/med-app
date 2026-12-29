import { Day, MONTHS, addDays, addMonths, lastDayOfMonth, shortMonth } from './days';
import { Pack } from './models';
import { count, tr } from './i18n';

/** Show a warning this many days before a package has to be used. */
export const WARN_DAYS = 14;

/** The last day the printed date allows: a printed month counts through its last day. */
export function printedLimit(expires: string): Day {
  if (expires.length > 7) return expires;
  const [y, m] = expires.split('-').map(Number);
  return `${expires}-${lastDayOfMonth(y, m)}`;
}

export function openedLimit(pack: Pack): Day | null {
  if (!pack.opened || !pack.within) return null;
  const { n, unit } = pack.within;
  return unit === 'months'
    ? addMonths(pack.opened, n)
    : addDays(pack.opened, unit === 'weeks' ? n * 7 : n);
}

export interface UseBy {
  day: Day;
  /** What decides: the date on the package, or the period after opening. */
  reason: 'printed' | 'opened';
}

/** The earliest date counts. */
export function useBy(pack: Pack): UseBy | null {
  const printed = pack.expires ? printedLimit(pack.expires) : null;
  const opened = openedLimit(pack);
  if (opened && (!printed || opened < printed)) return { day: opened, reason: 'opened' };
  return printed ? { day: printed, reason: 'printed' } : null;
}

export function pastUseBy(pack: Pack, today: Day): boolean {
  const u = useBy(pack);
  return !!u && u.day < today;
}

export function needsAttention(pack: Pack, today: Day): boolean {
  const u = useBy(pack);
  return !pack.trashed && !!u && u.day <= addDays(today, WARN_DAYS);
}

/** Soonest use-by first, packages without a date last. */
export function byUseBy(a: Pack, b: Pack): number {
  return (useBy(a)?.day ?? '9999').localeCompare(useBy(b)?.day ?? '9999');
}

/** For the packages of one medicine: opened ones first, the emptiest on top, then by use-by date. */
export function byInUse(a: Pack, b: Pack): number {
  return (
    Number(!!b.opened) - Number(!!a.opened) || (a.opened ? a.level - b.level : 0) || byUseBy(a, b)
  );
}

/** "March 2027" for a printed month, "5 January 2027" for a day. */
export function dateText(date: string, short = false): string {
  const [y, m, d] = date.split('-').map(Number);
  const month = short ? shortMonth(m - 1) : tr(MONTHS[m - 1]);
  return d ? `${d} ${month} ${y}` : `${month} ${y}`;
}

/** The date that counts, written as printed when the printed date decides. */
export function useByText(pack: Pack, short = false): string {
  const u = useBy(pack);
  if (!u) return tr('No date');
  return dateText(u.reason === 'printed' ? pack.expires! : u.day, short);
}

/** The places every list starts with. They are stored in English, and shown in either language. */
export const PLACES = ['Home', 'Work bag'] as const;
export function placeText(place: string): string {
  const known = PLACES.find((p) => p === place);
  return known ? tr(known) : place;
}
/** What to store for a place that was typed in. */
export function placeOf(text: string): string {
  return PLACES.find((p) => tr(p).toLowerCase() === text.trim().toLowerCase()) ?? text.trim();
}

/** The package added last, trashed ones too. Older ones have no time of adding: the latest expiry then. */
export function lastAdded(packs: readonly Pack[]): Pack | undefined {
  const key = (p: Pack) => `${p.added ?? ''}|${p.expires ?? ''}`;
  return [...packs].sort((a, b) => key(b).localeCompare(key(a)))[0];
}

/** An unopened package, with what stays the same from one box to the next taken from `like`. */
export function newPack(medId: string, like?: Pack): Pack {
  return {
    id: crypto.randomUUID(),
    medId,
    place: like?.place ?? 'Home',
    brand: like?.brand ?? '',
    expires: null,
    opened: null,
    within: like?.within ?? null,
    level: 2,
    trashed: null,
    added: new Date().toISOString(),
  };
}

/** Packages of the same brand together. Keeps the order: the brand of the first package comes first. */
export function byBrand(packs: readonly Pack[]): Pack[][] {
  const brands = new Map<string, Pack[]>();
  for (const p of packs) {
    const key = p.brand.trim().toLowerCase();
    const same = brands.get(key);
    if (same) same.push(p);
    else brands.set(key, [p]);
  }
  return [...brands.values()];
}

/** Unopened packages with the same details, to show as one with a number. An opened one is on its own. */
export function stacks(packs: readonly Pack[]): Pack[][] {
  const stacks = new Map<string, Pack[]>();
  for (const p of packs) {
    const key = p.opened
      ? p.id
      : JSON.stringify([
          p.medId,
          p.place.trim().toLowerCase(),
          p.brand.trim().toLowerCase(),
          p.expires,
          p.within?.n,
          p.within?.unit,
          p.level,
          p.trashed,
        ]);
    const same = stacks.get(key);
    if (same) same.push(p);
    else stacks.set(key, [p]);
  }
  return [...stacks.values()];
}

/** "1 package", "3 packages". */
export function countText(packs: readonly Pack[]): string {
  return count(packs.length, 'package', 'packages');
}

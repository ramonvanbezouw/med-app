import { Day, toDay, toTime } from './days';
import { Text, tr } from './i18n';

export const MED_TYPES = [
  'topical',
  'pill',
  'liquid',
  'spray',
  'inhaler',
  'eye',
  'ear',
  'patch',
  'injection',
  'teeth',
] as const;
export type MedType = (typeof MED_TYPES)[number];

/** What something is for, in the order the lists show it. */
export const CATEGORIES = ['medicine', 'supplement', 'care'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, { one: Text; more: Text }> = {
  medicine: { one: 'Medicine', more: 'Medicines' },
  supplement: { one: 'Supplement', more: 'Supplements' },
  care: { one: 'Body care', more: 'Body care' },
};

export type LiquidUnit = 'ml' | 'drops';

/** Loose moments of a day instead of clock times, in the order Today shows them. */
export const MOMENTS = ['any', 'morning', 'lunch', 'dinner', 'bedtime'] as const;
export type Moment = (typeof MOMENTS)[number];
export const MOMENT_LABEL: Record<Moment, Text> = {
  any: 'Any time',
  morning: 'Morning',
  lunch: 'Lunchtime',
  dinner: 'Dinner',
  bedtime: 'Bedtime',
};

export const SHAPES = [
  'round',
  'oval',
  'capsule',
  'caplet',
  'diamond',
  'drops',
  'bottle',
  'tube',
  'jar',
  'spray',
  'inhaler',
  'eye',
  'ear',
  'patch',
  'syringe',
  'toothbrush',
  'floss',
  'pick',
] as const;
export type Shape = (typeof SHAPES)[number];

export interface Look {
  shape: Shape;
  /** Two colors from the palette, as #RRGGBB. */
  a: string;
  b: string;
  /** Up to two characters on the shape. */
  text: string;
  /** Color of the characters, or left out to pick a readable one automatically. */
  ink?: string;
}

/** `days` days of `amount` for every chosen moment. An amount of 0 is a pause. */
export interface Step {
  amount: number;
  days: number;
  /** Taper only, with its own schedule per step. Without it, `amount` goes for all moments. */
  doses?: Partial<Record<Moment, number>>;
  /** Taper only: once every so many days, counted from the start of the step. */
  every?: number;
  /** Taper only: on these days of the week, instead of `every`. */
  weekdays?: number[];
}

/** `needed` plans nothing: used whenever you like, or not at all when `extra` is off. */
export type PlanKind = 'daily' | 'weekdays' | 'alternating' | 'taper' | 'needed';

/**
 * A schedule from a certain day on. A medicine keeps its earlier plans, so changing a
 * schedule never rewrites what was planned (and taken or missed) before.
 */
export interface Plan {
  /** First day this plan counts. */
  from: Day;
  /** The day the steps of an alternating or tapering plan are counted from. */
  start: Day;
  kind: PlanKind;
  /** Chosen moments, with the amount for daily and weekday plans. */
  doses: Partial<Record<Moment, number>>;
  /** 0 = Monday … 6 = Sunday, for `weekdays`. */
  weekdays: number[];
  /** For `alternating` (repeats) and `taper` (runs once). */
  steps: Step[];
  /** Taper only: carry on with the last step instead of stopping after it. */
  keepLast: boolean;
  /**
   * Doses are a suggestion: never missed, and not part of the day's progress. Missing in plans
   * from before 0.2.0; read it with `isOptional`.
   */
  optional?: boolean;
  /**
   * Set when `from` was in the past already: the day keeping track began. Doses before it that
   * aren't logged are unknown, not missed.
   */
  tracked?: Day;
}

export interface Med {
  id: string;
  type: MedType;
  /** Missing in medicines from before 0.19.0; read it with `categoryOf`. */
  category?: Category;
  /** The user's own order within the category. Without one it comes last, by name. */
  order?: number;
  name: string;
  /** A shorter or friendlier name, shown instead of `name` when there is one. */
  nickname?: string;
  strength: string;
  notes: string;
  unit: LiquidUnit;
  look: Look;
  /** Oldest first. */
  plans: Plan[];
  /** Can be logged any number of times, next to or instead of a schedule. */
  extra: boolean;
  /** Amount logged for each extra use. */
  extraAmount: number;
  /** No longer in use from this day on. */
  stopped: Day | null;
}

/** The name to show for a medicine. */
export function callName(med: Pick<Med, 'name' | 'nickname'>): string {
  return med.nickname || med.name;
}

export function categoryOf(med: Pick<Med, 'category'>): Category {
  return med.category ?? 'medicine';
}

/** The order of every list: by category, then the user's own order, then by name. */
export function byOrder(a: Med, b: Med): number {
  return (
    CATEGORIES.indexOf(categoryOf(a)) - CATEGORIES.indexOf(categoryOf(b)) ||
    (a.order ?? Number.MAX_VALUE) - (b.order ?? Number.MAX_VALUE) ||
    callName(a).localeCompare(callName(b))
  );
}

/** Puts rows under the name of their category. Without other categories, no name is needed. */
export function byCategory<T extends { med: Med }>(
  rows: readonly T[],
): { category: Category; title: string; rows: T[] }[] {
  const groups = CATEGORIES.map((category) => ({
    category,
    title: tr(CATEGORY_LABEL[category].more),
    rows: rows.filter((r) => categoryOf(r.med) === category),
  })).filter((g) => g.rows.length);
  if (groups.length === 1 && groups[0].category === 'medicine') groups[0].title = '';
  return groups;
}

export type Level = 0 | 1 | 2;
export const LEVEL_LABEL: Record<Level, Text> = { 0: 'Almost empty', 1: 'Half', 2: 'Full' };

export type Period = 'days' | 'weeks' | 'months';

/** One box, bottle or tube of a medicine. */
export interface Pack {
  id: string;
  medId: string;
  place: string;
  brand: string;
  /** YYYY-MM when only a month is printed, else a day. */
  expires: string | null;
  opened: Day | null;
  within: { n: number; unit: Period } | null;
  level: Level;
  trashed: Day | null;
  /** When it was added (ISO). Packages from before 0.8.0 don't have it. */
  added?: string;
}

export type DoseStatus = 'taken' | 'skipped';

/** Something logged by the user. A missed dose is never stored: it is a planned dose without a log. */
export interface Log {
  id: string;
  medId: string;
  day: Day;
  /** The planned moment, or null for an extra use. */
  moment: Moment | null;
  status: DoseStatus;
  amount: number;
  /** Body parts, or the left or right eye or ear. */
  spots: string[];
  /**
   * When it was used, as HH:MM, or null when that isn't known. Missing in logs from before
   * 0.2.0; read it with `timeOf`.
   */
  time?: string | null;
  /** When it was logged (ISO). */
  at: string;
}

/** The time of use. Older logs only know when they were logged, which counts on the same day. */
export function timeOf(log: Log): string | null {
  if (log.time !== undefined) return log.time;
  const at = new Date(log.at);
  return toDay(at) === log.day ? toTime(at) : null;
}

/** A dose has one log at most, so its id follows from what it is for. */
export function doseId(medId: string, day: Day, moment: Moment): string {
  return `${medId}|${day}|${moment}`;
}

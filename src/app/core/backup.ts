import { Day } from './days';
import {
  CATEGORIES,
  LEVEL_LABEL,
  Log,
  MED_TYPES,
  MOMENTS,
  Med,
  Pack,
  Plan,
  SHAPES,
  Step,
} from './models';

/** Everything the user has entered. */
export interface BackupData {
  meds: Med[];
  packs: Pack[];
  logs: Log[];
}
export interface Backup extends BackupData {
  /** The app's name before 0.25.0, kept so that older backups can still be restored. */
  app: 'doosje';
  format: 1;
  /** When it was made (ISO). */
  savedAt: string;
}

export function backupName(today: Day): string {
  return `smeerbeer-backup-${today}.json`;
}

export function makeBackup(data: BackupData, now: Date): Backup {
  return { app: 'doosje', format: 1, savedAt: now.toISOString(), ...data };
}

/* ---- Checks: a file with anything broken in it is refused as a whole ---- */
type Obj = Record<string, unknown>;
type Check = (v: unknown) => boolean;

const text: Check = (v) => typeof v === 'string';
const id: Check = (v) => typeof v === 'string' && v.length > 0;
const bool: Check = (v) => typeof v === 'boolean';
const amount: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const whole: Check = (v) => Number.isInteger(v) && (v as number) >= 1;
const oneOf =
  (...options: readonly unknown[]): Check =>
  (v) =>
    options.includes(v);
const orNull =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const listOf =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isObj(v) && Object.entries(fields).every(([k, check]) => check(v[k]));
const color: Check = (v) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v);
const instant: Check = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const time: Check = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** A date that exists, so not 30 February. */
const day: Check = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};
const dayOrMonth: Check = (v) =>
  day(v) || (typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v));

const doses: Check = (v) =>
  isObj(v) && Object.entries(v).every(([m, n]) => oneOf(...MOMENTS)(m) && amount(n));
const weekdays = listOf(oneOf(0, 1, 2, 3, 4, 5, 6));
const step = shape({
  amount,
  days: whole,
  // Only for tapering, since 0.26.0.
  doses: (v) => v === undefined || doses(v),
  every: (v) => v === undefined || whole(v),
  weekdays: (v) => v === undefined || weekdays(v),
} satisfies Record<keyof Step, Check>);

const plan = shape({
  from: day,
  start: day,
  kind: oneOf('daily', 'weekdays', 'alternating', 'taper', 'needed'),
  doses,
  weekdays,
  steps: listOf(step),
  keepLast: bool,
  // Plans from before 0.2.0 don't have it.
  optional: (v) => v === undefined || bool(v),
  tracked: (v) => v === undefined || day(v),
} satisfies Record<keyof Plan, Check>);

const med = shape({
  id,
  type: oneOf(...MED_TYPES),
  // Medicines from before 0.19.0 don't have these.
  category: (v) => v === undefined || oneOf(...CATEGORIES)(v),
  order: (v) => v === undefined || amount(v),
  name: text,
  // Medicines from before 0.5.0 don't have it.
  nickname: (v) => v === undefined || text(v),
  strength: text,
  notes: text,
  unit: oneOf('ml', 'drops'),
  look: shape({
    shape: oneOf(...SHAPES),
    a: color,
    b: color,
    text,
    ink: (v) => v === undefined || color(v),
  }),
  plans: (v) => listOf(plan)(v) && (v as unknown[]).length > 0,
  extra: bool,
  extraAmount: amount,
  stopped: orNull(day),
} satisfies Record<keyof Med, Check>);

const pack = shape({
  id,
  medId: id,
  place: text,
  brand: text,
  expires: orNull(dayOrMonth),
  opened: orNull(day),
  within: orNull(shape({ n: whole, unit: oneOf('days', 'weeks', 'months') })),
  level: oneOf(...Object.keys(LEVEL_LABEL).map(Number)),
  trashed: orNull(day),
  added: (v) => v === undefined || instant(v),
} satisfies Record<keyof Pack, Check>);

const log = shape({
  id,
  medId: id,
  day,
  moment: orNull(oneOf(...MOMENTS)),
  status: oneOf('taken', 'skipped'),
  amount,
  spots: listOf(text),
  // Logs from before 0.2.0 have no time of their own.
  time: (v) => v === undefined || v === null || time(v),
  at: instant,
} satisfies Record<keyof Log, Check>);

const backup = shape({
  app: oneOf('doosje'),
  format: oneOf(1),
  savedAt: instant,
  meds: listOf(med),
  packs: listOf(pack),
  logs: listOf(log),
});

/** Reads a backup file, or returns null when it isn't a complete one. */
export function parseBackup(content: string): Backup | null {
  try {
    const v: unknown = JSON.parse(content);
    return backup(v) ? (v as Backup) : null;
  } catch {
    return null;
  }
}

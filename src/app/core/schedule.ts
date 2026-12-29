import { Day, addDays, daysBetween, shortDay, shortWeekday, weekday } from './days';
import { TYPES, isCounted, spotsText } from './med-types';
import { DoseStatus, Log, MOMENTS, MOMENT_LABEL, Med, Moment, Plan, Step, doseId } from './models';
import { count, lang, tr } from './i18n';

/** `optional` is an optional dose without a log, on any day. */
export type SlotStatus = DoseStatus | 'missed' | 'open' | 'optional';

/** One planned dose on one day. */
export interface Slot {
  med: Med;
  day: Day;
  moment: Moment;
  /** What was logged, or else what is planned. */
  amount: number;
  planned: number;
  /** Also true once it is logged. */
  optional: boolean;
  status: SlotStatus;
  log: Log | null;
}

export function planOn(med: Med, day: Day): Plan | null {
  if (med.stopped && day >= med.stopped) return null;
  return med.plans.filter((p) => p.from <= day).at(-1) ?? null;
}

/** The plan to show and edit: the newest one, even when it starts later. */
export function latestPlan(med: Med): Plan {
  return med.plans[med.plans.length - 1];
}

/** Plans from before 0.2.0 have no choice of their own, and follow whether there can be extra uses. */
export function isOptional(med: Pick<Med, 'extra'>, plan: Plan): boolean {
  return plan.kind !== 'needed' && (plan.optional ?? med.extra);
}

/** Neither planned nor used whenever you like: it waits for a schedule. */
export function isUnscheduled(med: Med): boolean {
  return !med.extra && latestPlan(med).kind === 'needed';
}

export function stepsLength(steps: readonly Step[]): number {
  return steps.reduce((n, s) => n + s.days, 0);
}

/** Index of the step `day` falls in, or -1 before the start and after the end. */
export function stepIndex(plan: Plan, day: Day): number {
  const total = stepsLength(plan.steps);
  let n = daysBetween(plan.start, day);
  if (n < 0 || total === 0) return -1;
  if (plan.kind === 'alternating') n %= total;
  for (let i = 0; i < plan.steps.length; i++) {
    n -= plan.steps[i].days;
    if (n < 0) return i;
  }
  return plan.keepLast ? plan.steps.length - 1 : -1;
}

export function stepStart(plan: Pick<Plan, 'start' | 'steps'>, i: number): Day {
  return addDays(plan.start, stepsLength(plan.steps.slice(0, i)));
}

const positive = (doses: Plan['doses']): Plan['doses'] =>
  Object.fromEntries(Object.entries(doses).filter(([, n]) => n > 0));

/** The doses of a step on a day it is due. */
export function stepDoses(plan: Pick<Plan, 'doses'>, s: Step): Plan['doses'] {
  return s.doses ?? Object.fromEntries(Object.keys(plan.doses).map((m) => [m, s.amount]));
}

/** How much a step comes to in a week, to compare steps by. */
export function perWeek(plan: Pick<Plan, 'doses'>, s: Step): number {
  const day = Object.values(stepDoses(plan, s)).reduce((a, b) => a + b, 0);
  return day * (s.weekdays ? s.weekdays.length : 7 / (s.every ?? 1));
}

/** "every day", "every other day", "Mon and Thu" */
export function stepRhythm(s: Step): string {
  if (s.weekdays) return list([...s.weekdays].sort().map(shortWeekday));
  const n = s.every ?? 1;
  if (n === 1) return tr('every day');
  return n === 2 ? tr('every other day') : tr('every {0} days', n);
}

/** "2 weeks" or "10 days" */
export function daysText(n: number): string {
  return n % 7 ? count(n, 'day', 'days') : count(n / 7, 'week', 'weeks');
}

/** "1 tablet, morning and dinner" */
export function stepWhat(
  med: Pick<Med, 'type' | 'unit' | 'look'>,
  plan: Pick<Plan, 'doses'>,
  s: Step,
): string {
  const doses = positive(stepDoses(plan, s));
  const used = MOMENTS.filter((m) => doses[m]);
  if (!used.length) return tr('None');
  const names = used.map((m) => tr(MOMENT_LABEL[m]).toLowerCase());
  if (!isCounted(med)) return capital(list(names));
  const same = used.every((m) => doses[m] === doses[used[0]]);
  return same
    ? `${amountText(med, doses[used[0]]!)}, ${list(names)}`
    : list(used.map((m, i) => `${num(doses[m]!)} ${names[i]}`));
}
/** "2 tablets a day" for a daily step that is counted, else how often. */
export function stepShort(med: Med, plan: Plan, s: Step): string {
  if (!isCounted(med) || s.weekdays || (s.every ?? 1) > 1) return stepRhythm(s);
  const total = Object.values(stepDoses(plan, s)).reduce((a, b) => a + b, 0);
  return total ? tr('{0} a day', amountText(med, total)) : tr('none');
}
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The step a tapering medicine is in on a day, and whether it starts that day. */
export function taperStep(
  med: Med,
  day: Day,
): { n: number; of: number; isNew: boolean; step: Step } | null {
  const plan = planOn(med, day);
  // Once it stays at the last step, there are no more steps to count.
  if (plan?.kind !== 'taper' || day >= stepStart(plan, plan.steps.length)) return null;
  const i = stepIndex(plan, day);
  if (i < 0) return null;
  return {
    n: i + 1,
    of: plan.steps.length,
    isNew: i > 0 && stepStart(plan, i) === day,
    step: plan.steps[i],
  };
}

/** Planned amount per moment on a day. */
export function planned(plan: Plan, day: Day): Partial<Record<Moment, number>> {
  if (plan.kind === 'needed' || day < plan.start) return {};
  if (plan.kind === 'daily') return plan.doses;
  if (plan.kind === 'weekdays') return plan.weekdays.includes(weekday(day)) ? plan.doses : {};
  const at = stepIndex(plan, day);
  const step = plan.steps[at];
  if (plan.kind === 'taper' && step?.doses) {
    const nth = daysBetween(stepStart(plan, at), day);
    const due = step.weekdays
      ? step.weekdays.includes(weekday(day))
      : nth % (step.every ?? 1) === 0;
    return due ? positive(step.doses) : {};
  }
  const amount = step?.amount ?? 0;
  if (amount <= 0) return {};
  return Object.fromEntries(Object.keys(plan.doses).map((m) => [m, amount]));
}

/**
 * The planned doses of a medicine on a day, plus doses that were logged under a schedule
 * that has changed since, so a change never hides something already taken.
 */
export function slotsOn(med: Med, day: Day, today: Day, logs: ReadonlyMap<string, Log>): Slot[] {
  const plan = planOn(med, day);
  const doses = plan ? planned(plan, day) : {};
  const optional = !!plan && isOptional(med, plan);
  const slots: Slot[] = [];
  for (const moment of MOMENTS) {
    const log = logs.get(doseId(med.id, day, moment)) ?? null;
    const amount = log?.amount ?? doses[moment];
    if (amount === undefined) continue;
    const known = day >= (plan?.tracked ?? '');
    const unlogged = optional ? 'optional' : day < today && known ? 'missed' : 'open';
    const goal = doses[moment] ?? amount;
    slots.push({
      med,
      day,
      moment,
      amount,
      planned: goal,
      optional,
      status: log?.status ?? unlogged,
      log,
    });
  }
  return slots;
}

/**
 * Puts a new plan in place. Days that already passed stay as they were, unless `past` asks to plan
 * them too, from the start of the plan on.
 */
export function withPlan(
  plans: readonly Plan[],
  next: Omit<Plan, 'from' | 'tracked'>,
  today: Day,
  past = false,
): Plan[] {
  if (past && next.start < today) {
    const first = plans.find((p) => p.kind !== 'needed');
    const tracked = first?.tracked ?? first?.from ?? today;
    return [
      ...plans.filter((p) => p.from < next.start),
      { ...next, from: next.start, ...(tracked > next.start ? { tracked } : {}) },
    ];
  }
  const from = next.start > today ? next.start : today;
  // A plan that only starts later leaves the current one running until then.
  const keep = plans.filter((p) => (from > today ? p.from <= today : p.from < today));
  return [...keep, { ...next, from }];
}

/** Whether two plans would produce the same doses. */
export function samePlan(a: Omit<Plan, 'from'>, b: Omit<Plan, 'from'>): boolean {
  const key = (p: Omit<Plan, 'from'>) =>
    JSON.stringify([
      p.start,
      p.kind,
      // The steps of a taper have their own doses.
      p.kind === 'taper' || MOMENTS.map((m) => p.doses[m] ?? null),
      p.weekdays,
      p.steps.map((s) => {
        if (p.kind !== 'taper') return [s.amount, s.days];
        const doses = stepDoses(p, s);
        const days = s.weekdays ? [...s.weekdays].sort() : (s.every ?? 1);
        return [s.days, days, MOMENTS.map((m) => doses[m] ?? null)];
      }),
      p.keepLast,
      p.optional ?? false,
    ]);
  return key(a) === key(b);
}

const list = (parts: string[]) =>
  parts.length < 2
    ? (parts[0] ?? '')
    : `${parts.slice(0, -1).join(', ')} ${tr('and')} ${parts[parts.length - 1]}`;

function moments(plan: Plan): string {
  const names = MOMENTS.filter((m) => plan.doses[m] !== undefined).map((m) => tr(MOMENT_LABEL[m]));
  return list(names.map((n, i) => (i ? n.toLowerCase() : n)));
}

export function everyOtherDay(plan: Plan): boolean {
  const [a, b] = plan.steps;
  return plan.steps.length === 2 && a.days === 1 && b.days === 1 && a.amount > 0 && b.amount === 0;
}

/** "Morning, every day" or "Step 2 of 3, every other day" */
export function describe(med: Med, today: Day): string {
  if (med.stopped && today >= med.stopped) return tr('Stopped {0}', shortDay(med.stopped, today));
  const plan = latestPlan(med);
  if (plan.kind === 'needed') return tr(med.extra ? 'As needed' : 'No schedule yet');
  const when = moments(plan);
  const optional = isOptional(med, plan) ? `, ${tr('optional')}` : '';
  let how: string;
  switch (plan.kind) {
    case 'daily':
      how = tr('every day');
      break;
    case 'weekdays':
      how = list([...plan.weekdays].sort().map(shortWeekday));
      break;
    case 'alternating':
      how = everyOtherDay(plan) ? tr('every other day') : tr('alternating');
      break;
    case 'taper': {
      const total = stepsLength(plan.steps);
      const n = daysBetween(plan.start, today) + 1;
      if (n < 1) return tr('Tapering off, from {0}', shortDay(plan.start, today)) + optional;
      if (n > total && !plan.keepLast)
        return tr('Finished tapering {0}', shortDay(addDays(plan.start, total - 1), today));
      const at = stepIndex(plan, today);
      const short = stepShort(med, plan, plan.steps[at]);
      return n > total
        ? tr('Tapered off to {0}', short) + optional
        : `${tr('Step {0} of {1}', at + 1, plan.steps.length)}, ${short}${optional}`;
    }
  }
  const starts = plan.start > today ? `, ${tr('from {0}', shortDay(plan.start, today))}` : '';
  return `${when}, ${how}${starts}${optional}`;
}

/** The schedule, and whether there can be extra uses. */
export function describeUse(med: Med, today: Day): string {
  const text = describe(med, today);
  const extra = med.extra && !med.stopped && latestPlan(med).kind !== 'needed';
  return extra ? `${text}, ${tr('plus extra')}` : text;
}

/** 1.5 → "1.5", or "1,5" in Dutch, without float noise. */
export function num(n: number): string {
  const text = String(Math.round(n * 1000) / 1000);
  return lang() === 'nl' ? text.replace('.', ',') : text;
}

/** The unit a dose is counted in. Topicals have none: applying it is the dose. */
export function unitOf(med: Pick<Med, 'type' | 'unit' | 'look'>, n: number): string {
  const { units } = TYPES[med.type];
  if (units) return tr(units[n > 1 ? 1 : 0]);
  if (med.type === 'topical') return '';
  if (med.type === 'liquid') return med.unit === 'ml' ? 'ml' : tr(n === 1 ? 'drop' : 'drops');
  if (med.look.shape === 'capsule') return tr(n > 1 ? 'capsules' : 'capsule');
  return tr(n > 1 ? 'tablets' : 'tablet');
}

export function amountText(med: Pick<Med, 'type' | 'unit' | 'look'>, n: number): string {
  if (med.type === 'topical') return tr('Routine');
  const count = isCounted(med) ? n : 1;
  return `${num(count)} ${unitOf(med, count)}`;
}

/** Whether less was used than planned. */
export function isPartial(s: Slot): boolean {
  return s.status === 'taken' && isCounted(s.med) && s.amount < s.planned;
}

/** "2 tablets", or "1 of 2 tablets" when less was used. */
export function doseText(s: Slot): string {
  return isPartial(s)
    ? tr('{0} of {1}', num(s.amount), amountText(s.med, s.planned))
    : amountText(s.med, s.amount);
}

/** What a use was: how much, where, or both. */
export function logText(med: Med, log: Log, amount = amountText(med, log.amount)): string {
  if (!log.spots.length) return amount;
  const where = spotsText(log.spots);
  return isCounted(med) ? `${amount}, ${where.toLowerCase()}` : where;
}

/** Starts a stopped medicine again. The days it was stopped stay free of missed doses. */
export function resumed(med: Med, today: Day): Med {
  if (!med.stopped) return med;
  if (med.stopped >= today) return { ...med, stopped: null };
  const last = latestPlan(med);
  const pause: Plan = {
    from: med.stopped,
    start: med.stopped,
    kind: 'needed',
    doses: {},
    weekdays: [],
    steps: [],
    keepLast: false,
  };
  return {
    ...med,
    stopped: null,
    plans: [
      ...med.plans.filter((p) => p.from < med.stopped!),
      pause,
      { ...last, from: last.start > today ? last.start : today },
    ],
  };
}

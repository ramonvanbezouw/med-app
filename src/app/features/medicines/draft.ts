import { Day } from '../../core/days';
import { isCounted } from '../../core/med-types';
import {
  Look,
  MOMENTS,
  categoryOf,
  Med,
  MedType,
  Moment,
  Plan,
  PlanKind,
  Shape,
  Step,
} from '../../core/models';
import {
  isOptional,
  isUnscheduled,
  latestPlan,
  perWeek,
  samePlan,
  stepDoses,
  withPlan,
} from '../../core/schedule';
import { Text, tr } from '../../core/i18n';
import { PALETTE } from '../../shared/colors';

/** `none` is a medicine without a schedule that can't be used whenever you like either. */
export type DraftKind = PlanKind | 'none';

/** What the add and edit screens work on: a medicine with one plan, without its history. */
export type Draft = Omit<Med, 'plans' | 'id' | 'stopped'> &
  Required<Omit<Plan, 'from' | 'kind' | 'tracked'>> & {
    kind: DraftKind;
    /** With a start in the past: whether the schedule counts for the days since then too. */
    past: boolean;
  };

export const SHAPES_FOR: Record<MedType, { shape: Shape; label: Text }[]> = {
  pill: [
    { shape: 'round', label: 'Round' },
    { shape: 'oval', label: 'Oval' },
    { shape: 'capsule', label: 'Capsule' },
    { shape: 'caplet', label: 'Caplet' },
    { shape: 'diamond', label: 'Diamond' },
  ],
  liquid: [
    { shape: 'drops', label: 'Drops|shape' },
    { shape: 'bottle', label: 'Bottle' },
  ],
  topical: [
    { shape: 'tube', label: 'Tube' },
    { shape: 'jar', label: 'Jar' },
  ],
  spray: [{ shape: 'spray', label: 'Spray' }],
  inhaler: [{ shape: 'inhaler', label: 'Inhaler' }],
  eye: [
    { shape: 'eye', label: 'Eye' },
    { shape: 'drops', label: 'Drops|shape' },
    { shape: 'bottle', label: 'Bottle' },
  ],
  ear: [
    { shape: 'ear', label: 'Ear' },
    { shape: 'drops', label: 'Drops|shape' },
    { shape: 'bottle', label: 'Bottle' },
  ],
  patch: [{ shape: 'patch', label: 'Patch' }],
  injection: [{ shape: 'syringe', label: 'Syringe' }],
  teeth: [
    { shape: 'pick', label: 'Interdental' },
    { shape: 'floss', label: 'Floss' },
    { shape: 'toothbrush', label: 'Toothbrush' },
  ],
};

const [white, yellow, orange, red, pink, purple, blue, lightBlue, teal, mint, , grey] = PALETTE.map(
  (c) => c.hex,
);
export const LOOK_FOR: Record<MedType, Look> = {
  pill: { shape: 'round', a: yellow, b: orange, text: '' },
  liquid: { shape: 'drops', a: teal, b: mint, text: '' },
  spray: { shape: 'spray', a: blue, b: lightBlue, text: '' },
  topical: { shape: 'tube', a: purple, b: pink, text: '' },
  inhaler: { shape: 'inhaler', a: teal, b: grey, text: '' },
  eye: { shape: 'eye', a: white, b: blue, text: '' },
  ear: { shape: 'ear', a: orange, b: lightBlue, text: '' },
  patch: { shape: 'patch', a: mint, b: teal, text: '' },
  injection: { shape: 'syringe', a: pink, b: red, text: '' },
  teeth: { shape: 'pick', a: blue, b: mint, text: '' },
};

export function newDraft(today: Day): Draft {
  return {
    type: 'pill',
    category: 'medicine',
    name: '',
    nickname: '',
    strength: '',
    notes: '',
    unit: 'drops',
    look: LOOK_FOR.pill,
    extra: false,
    extraAmount: 1,
    start: today,
    kind: 'daily',
    doses: { morning: 1 },
    weekdays: [0, 1, 2, 3, 4],
    steps: [],
    keepLast: false,
    optional: false,
    past: false,
  };
}

export function draftOf(med: Med): Draft {
  const { plans: _, id: __, stopped: ___, ...rest } = med;
  const { from: ____, tracked: _____, ...plan } = latestPlan(med);
  return {
    ...rest,
    ...plan,
    // From before 0.26.0, all steps had the same moments.
    steps:
      plan.kind === 'taper'
        ? plan.steps.map((s) => ({ ...s, doses: stepDoses(plan, s) }))
        : plan.steps,
    kind: isUnscheduled(med) ? 'none' : plan.kind,
    optional: isOptional(med, latestPlan(med)),
    past: false,
  };
}

/** The amounts of something that is just used: once, or not at all. */
function uncounted(s: Step): Step {
  const once = (n: number) => Math.min(n, 1);
  const doses =
    s.doses && Object.fromEntries(Object.entries(s.doses).map(([m, n]) => [m, once(n)]));
  return { ...s, amount: once(s.amount), ...(doses && { doses }) };
}

/** Another type starts with its own shape, colors, usual category and usual extra uses. */
export function withType(d: Draft, type: MedType): Draft {
  if (type === d.type) return d;
  return {
    ...d,
    type,
    category: type === 'teeth' ? 'care' : d.type === 'teeth' ? 'medicine' : d.category,
    look: { ...d.look, ...LOOK_FOR[type], text: d.look.text },
    extra: type === 'topical' || (d.extra && d.type !== 'topical'),
    steps: isCounted({ type }) ? d.steps : d.steps.map(uncounted),
  };
}

/** Starts from the schedule there was. The steps after it are for the user to fill in. */
function firstSteps(d: Draft): Step[] {
  const doses = Object.keys(d.doses).length ? d.doses : { morning: 1 };
  const step: Step = { amount: 1, days: 7, doses, every: 1 };
  return [step, { ...step }];
}

export function withKind(d: Draft, kind: DraftKind, today: Day): Draft {
  if (kind === d.kind) return d;
  const steps =
    kind === 'alternating'
      ? [
          { amount: 1, days: 1 },
          { amount: 0, days: 1 },
        ]
      : kind === 'taper'
        ? firstSteps(d)
        : [];
  return { ...d, kind, steps, start: today };
}

export function toggleMoment(d: Draft, moment: Moment): Draft {
  const doses = { ...d.doses };
  if (doses[moment] !== undefined) delete doses[moment];
  else doses[moment] = Object.values(d.doses)[0] ?? 1;
  return { ...d, doses };
}

/** What still has to be filled in for the schedule, or an empty text. */
export function scheduleProblem(d: Draft): string {
  if (d.kind === 'none') return '';
  if (d.kind === 'needed')
    return isCounted(d) && d.extraAmount <= 0 ? tr('Fill in an amount above zero.') : '';
  if (d.kind === 'taper') {
    const i = d.steps.findIndex((s) => !Object.keys(s.doses ?? d.doses).length);
    if (i >= 0) return tr('Pick at least one moment for step {0}.', i + 1);
    const j = d.steps.findIndex((s) => s.weekdays && !s.weekdays.length);
    if (j >= 0) return tr('Pick at least one day for step {0}.', j + 1);
    if (!d.steps.some((s) => perWeek(d, s) > 0))
      return tr('At least one step needs an amount above zero.');
    return extraProblem(d);
  }
  const moments = MOMENTS.filter((m) => d.doses[m] !== undefined);
  if (!moments.length) return tr('Pick at least one moment.');
  if (d.kind === 'weekdays' && !d.weekdays.length) return tr('Pick at least one day.');
  if (d.kind === 'daily' || d.kind === 'weekdays') {
    if (moments.some((m) => d.doses[m]! <= 0)) return tr('Fill in an amount above zero.');
  } else if (!d.steps.some((s) => s.amount > 0)) {
    return tr('At least one step needs an amount above zero.');
  }
  return extraProblem(d);
}

function extraProblem(d: Draft): string {
  return d.extra && isCounted(d) && d.extraAmount <= 0
    ? tr('Fill in an amount above zero for extra uses.')
    : '';
}

/** Turns the draft into a medicine. An unchanged schedule keeps its plan as it was. */
export function toMed(d: Draft, id: string, today: Day, existing?: Med): Med {
  const { type, name, nickname, strength, notes, unit, look, extraAmount } = d;
  const kind = d.kind === 'none' ? 'needed' : d.kind;
  const category = categoryOf(d);
  // In another category it starts at the end.
  const order = existing && categoryOf(existing) === category ? existing.order : undefined;
  const needed = kind === 'needed';
  const started = existing && latestPlan(existing).start;
  const plan: Omit<Plan, 'from' | 'tracked'> = {
    // Without moments, an unused start date can't make it look different, or make it wait.
    start: needed ? (started && started < today ? started : today) : d.start,
    kind,
    doses: needed ? {} : d.doses,
    weekdays: d.kind === 'weekdays' ? [...d.weekdays].sort() : [],
    steps: d.kind === 'alternating' || d.kind === 'taper' ? d.steps : [],
    keepLast: d.kind === 'taper' && d.keepLast,
    optional: !needed && d.optional,
  };
  // Written down per plan, so switching extra uses on or off leaves past days alone.
  const earlier = existing?.plans.map((p) => ({ ...p, optional: isOptional(existing, p) })) ?? [];
  const last = earlier.at(-1);
  const past = !needed && d.past;
  const same = !!last && samePlan(last, plan) && !(past && last.from > plan.start);
  const plans = same ? earlier : withPlan(earlier, plan, today, past);
  return {
    id,
    type,
    category,
    ...(order !== undefined && { order }),
    name: name.trim(),
    nickname: nickname?.trim() ?? '',
    strength: strength.trim(),
    notes: notes.trim(),
    unit,
    look: { ...look, text: look.text.trim() },
    extra: d.kind === 'needed' || (d.kind !== 'none' && d.extra),
    extraAmount,
    plans,
    stopped: existing?.stopped ?? null,
  };
}

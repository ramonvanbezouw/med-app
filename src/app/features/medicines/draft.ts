import { Day } from '../../core/days';
import { Look, MOMENTS, Med, MedType, Moment, Plan, Shape } from '../../core/models';
import { isOptional, latestPlan, samePlan, withPlan } from '../../core/schedule';
import { PALETTE } from '../../shared/colors';

/** What the add and edit screens work on: a medicine with one plan, without its history. */
export type Draft = Omit<Med, 'plans' | 'id' | 'stopped'> & Required<Omit<Plan, 'from'>>;

export const SHAPES_FOR: Record<MedType, { shape: Shape; label: string }[]> = {
  pill: [
    { shape: 'round', label: 'Round' },
    { shape: 'oval', label: 'Oval' },
    { shape: 'capsule', label: 'Capsule' },
    { shape: 'caplet', label: 'Caplet' },
    { shape: 'diamond', label: 'Diamond' },
  ],
  liquid: [
    { shape: 'drops', label: 'Drops' },
    { shape: 'bottle', label: 'Bottle' },
  ],
  topical: [
    { shape: 'tube', label: 'Tube' },
    { shape: 'jar', label: 'Jar' },
  ],
};

const [, yellow, orange, , pink, purple, , , teal, mint] = PALETTE.map((c) => c.hex);
export const LOOK_FOR: Record<MedType, Look> = {
  pill: { shape: 'round', a: yellow, b: orange, text: '' },
  liquid: { shape: 'drops', a: teal, b: mint, text: '' },
  topical: { shape: 'tube', a: purple, b: pink, text: '' },
};

export function newDraft(today: Day): Draft {
  return {
    type: 'pill',
    name: '',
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
    // Only counts with `extra`, so switching that on makes the schedule optional.
    optional: true,
  };
}

export function draftOf(med: Med): Draft {
  const { plans: _, id: __, stopped: ___, ...rest } = med;
  const { from: ____, ...plan } = latestPlan(med);
  const required = med.extra && plan.kind !== 'needed' && !isOptional(med, latestPlan(med));
  return { ...rest, ...plan, optional: !required };
}

/** Another type starts with its own shape, colors and usual extra uses. */
export function withType(d: Draft, type: MedType): Draft {
  if (type === d.type) return d;
  return {
    ...d,
    type,
    look: { ...d.look, ...LOOK_FOR[type], text: d.look.text },
    extra: type === 'topical' || (d.extra && d.type !== 'topical'),
    // Tapering counts amounts, which a topical doesn't have.
    kind: type === 'topical' && d.kind === 'taper' ? 'daily' : d.kind,
    steps: [],
  };
}

export function withKind(d: Draft, kind: Plan['kind'], today: Day): Draft {
  if (kind === d.kind) return d;
  const steps =
    kind === 'alternating'
      ? [
          { amount: 1, days: 1 },
          { amount: 0, days: 1 },
        ]
      : kind === 'taper'
        ? [3, 2, 1].map((amount) => ({ amount, days: 3 }))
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
  if (d.kind === 'needed')
    return d.type !== 'topical' && d.extraAmount <= 0 ? 'Fill in an amount above zero.' : '';
  const moments = MOMENTS.filter((m) => d.doses[m] !== undefined);
  if (!moments.length) return 'Pick at least one moment.';
  if (d.kind === 'weekdays' && !d.weekdays.length) return 'Pick at least one day.';
  if (d.kind === 'daily' || d.kind === 'weekdays') {
    if (moments.some((m) => d.doses[m]! <= 0)) return 'Fill in an amount above zero.';
  } else if (!d.steps.some((s) => s.amount > 0)) {
    return 'At least one step needs an amount above zero.';
  }
  if (d.extra && d.type !== 'topical' && d.extraAmount <= 0)
    return 'Fill in an amount above zero for extra uses.';
  return '';
}

/** Turns the draft into a medicine. An unchanged schedule keeps its plan as it was. */
export function toMed(d: Draft, id: string, today: Day, existing?: Med): Med {
  const { type, name, strength, notes, unit, look, extraAmount } = d;
  const needed = d.kind === 'needed';
  const plan: Omit<Plan, 'from'> = {
    // As needed has no moments, so an unused start date can't make it look different.
    start: needed ? (existing ? latestPlan(existing).start : today) : d.start,
    kind: d.kind,
    doses: needed ? {} : d.doses,
    weekdays: d.kind === 'weekdays' ? [...d.weekdays].sort() : [],
    steps: d.kind === 'alternating' || d.kind === 'taper' ? d.steps : [],
    keepLast: d.kind === 'taper' && d.keepLast,
    optional: !needed && d.extra && d.optional,
  };
  // Written down per plan, so switching extra uses on or off leaves past days alone.
  const earlier = existing?.plans.map((p) => ({ ...p, optional: isOptional(existing, p) })) ?? [];
  const plans =
    earlier.length && samePlan(earlier[earlier.length - 1], plan)
      ? earlier
      : withPlan(earlier, plan, today);
  return {
    id,
    type,
    name: name.trim(),
    strength: strength.trim(),
    notes: notes.trim(),
    unit,
    look: { ...look, text: look.text.trim() },
    extra: needed || d.extra,
    extraAmount,
    plans,
    stopped: existing?.stopped ?? null,
  };
}

import {
  draftOf,
  newDraft,
  scheduleProblem,
  toMed,
  toggleMoment,
  withKind,
  withType,
} from './draft';

const today = '2026-12-25';
const base = { ...newDraft(today), name: ' Vitamin D3 ' };

it('keeps the plan as it was when only the name changes', () => {
  const med = toMed(base, 'm', '2026-12-01');
  const edited = toMed({ ...draftOf(med), name: 'D3' }, 'm', today, med);
  expect(med.name).toBe('Vitamin D3');
  expect(edited.plans).toEqual(med.plans);
});

it('adds a plan from today when the schedule changes', () => {
  const med = toMed({ ...base, start: '2026-12-01' }, 'm', '2026-12-01');
  const edited = toMed(toggleMoment(draftOf(med), 'dinner'), 'm', today, med);
  expect(edited.plans.map((p) => p.from)).toEqual(['2026-12-01', today]);
});

it('starts a new taper today, not when the old schedule started', () => {
  const med = toMed({ ...base, start: '2026-06-01' }, 'm', '2026-06-01');
  expect(withKind(draftOf(med), 'taper', today).start).toBe(today);
});

it('makes an as-needed medicine loggable at any time, without planned moments', () => {
  const med = toMed(withKind(base, 'needed', today), 'm', today);
  expect(med.extra).toBe(true);
  expect(med.plans[0].doses).toEqual({});
});

it('takes a medicine off its schedule from today, and puts it back on later', () => {
  const med = toMed({ ...base, start: '2026-12-01', extra: true }, 'm', '2026-12-01');
  // The newest plan only starts later; no schedule counts right away.
  const later = toMed({ ...draftOf(med), start: '2027-01-10' }, 'm', today, med);
  for (const from of [med, later]) {
    const off = toMed(withKind(draftOf(from), 'none', today), 'm', today, from);
    expect(off.extra).toBe(false);
    expect(off.plans.map((p) => [p.from, p.kind])).toEqual([
      ['2026-12-01', 'daily'],
      [today, 'needed'],
    ]);
    expect(draftOf(off).kind).toBe('none');
    expect(toMed(draftOf(off), 'm', '2026-12-28', off)).toEqual(off);
  }
  const off = toMed(withKind(base, 'none', today), 'm', today);
  const needed = toMed(withKind(draftOf(off), 'needed', today), 'm', today, off);
  expect(needed.extra).toBe(true);
  expect(draftOf(needed).kind).toBe('needed');
});

it('keeps an optional schedule and extra uses apart, and changes them from today', () => {
  // As stored before plans had the setting.
  const med = toMed({ ...base, start: '2026-12-01' }, 'm', '2026-12-01');
  const { optional: _, ...old } = med.plans[0];
  const on = toMed({ ...draftOf(med), optional: true }, 'm', today, { ...med, plans: [old] });
  expect(on.plans.map((p) => [p.from, p.optional])).toEqual([
    ['2026-12-01', false],
    [today, true],
  ]);
  expect(on.extra).toBe(false);
  expect(toMed({ ...draftOf(med), extra: true }, 'm', today, med).plans).toEqual(med.plans);
  const required = toMed({ ...draftOf(on), optional: false }, 'm', today, on);
  expect(required.plans.at(-1)).toMatchObject({ from: today, optional: false });
  expect(draftOf(required).optional).toBe(false);
});

it('gives topicals extra uses, and keeps a taper', () => {
  const d = withType(withKind(base, 'taper', today), 'topical');
  expect(d).toMatchObject({ extra: true, kind: 'taper' });
});

it('keeps the steps of a taper for another type, with amounts only where they count', () => {
  const taper = withKind({ ...base, doses: { morning: 2 } }, 'taper', today);
  expect(withType(taper, 'inhaler').steps[0].doses).toEqual({ morning: 2 });
  const patch = withType(taper, 'patch');
  expect(patch).toMatchObject({ extra: false, kind: 'taper' });
  expect(patch.steps[0].doses).toEqual({ morning: 1 });
  expect(scheduleProblem({ ...withType(base, 'injection'), doses: { morning: 1 } })).toBe('');
});

it('puts something for teeth under body care, until another type is picked', () => {
  const teeth = withType(base, 'teeth');
  expect(teeth.category).toBe('care');
  expect(withType(teeth, 'pill').category).toBe('medicine');
  expect(withType({ ...base, category: 'supplement' }, 'liquid').category).toBe('supplement');
});

it('names what is missing', () => {
  expect(scheduleProblem(base)).toBe('');
  expect(scheduleProblem({ ...base, doses: {} })).toContain('moment');
  expect(scheduleProblem({ ...base, doses: { morning: 0 } })).toContain('above zero');
  expect(scheduleProblem({ ...base, kind: 'weekdays', weekdays: [] })).toContain('day');
});

it('only plans days that passed when asked, also for a start that was saved before', () => {
  const med = toMed({ ...base, start: '2026-12-01' }, 'm', today);
  expect(med.plans.map((p) => p.from)).toEqual([today]);
  expect(toMed(draftOf(med), 'm', today, med).plans).toEqual(med.plans);
  const past = toMed({ ...draftOf(med), past: true }, 'm', today, med);
  expect(past.plans.map((p) => [p.from, p.tracked])).toEqual([['2026-12-01', today]]);
  // Saving once more without a change keeps it.
  expect(toMed(draftOf(past), 'm', today, past).plans).toEqual(past.plans);
});

it('keeps its place in the list, unless it moves to another category', () => {
  const med = { ...toMed(base, 'm', today), order: 3 };
  expect(toMed({ ...draftOf(med), name: 'D3' }, 'm', today, med).order).toBe(3);
  const moved = toMed({ ...draftOf(med), category: 'care' }, 'm', today, med);
  expect(moved.category).toBe('care');
  expect(moved.order).toBeUndefined();
});

it('leaves a taper from an earlier version as it was when nothing in it changes', () => {
  const med = toMed(base, 'm', today);
  med.plans = [
    {
      ...med.plans[0],
      kind: 'taper',
      doses: { morning: 1, dinner: 1 },
      steps: [2, 1].map((amount) => ({ amount, days: 3 })),
    },
  ];
  const d = draftOf(med);
  expect(d.steps.map((s) => s.doses)).toEqual([
    { morning: 2, dinner: 2 },
    { morning: 1, dinner: 1 },
  ]);
  expect(toMed({ ...d, notes: 'x' }, 'm', '2026-12-29', med).plans).toEqual(med.plans);
  d.steps[1] = { ...d.steps[1], every: 2 };
  expect(toMed(d, 'm', '2026-12-29', med).plans).toHaveLength(2);
});

it('asks for what is missing in a step of a taper', () => {
  const d = withKind(base, 'taper', today);
  expect(scheduleProblem(d)).toBe('');
  const [a, b] = d.steps;
  expect(scheduleProblem({ ...d, steps: [a, { ...b, doses: {} }] })).toContain('moment for step 2');
  expect(scheduleProblem({ ...d, steps: [{ ...a, weekdays: [] }, b] })).toContain('day for step 1');
  expect(scheduleProblem({ ...d, steps: [{ ...a, doses: { morning: 0 } }] })).toContain(
    'above zero',
  );
});

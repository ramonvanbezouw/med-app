import { Log, Med, Plan, doseId } from './models';
import {
  amountText,
  describe as text,
  describeUse,
  doseText,
  planOn,
  resumed,
  samePlan,
  slotsOn,
  stepIndex,
  withPlan,
} from './schedule';

const plan = (p: Partial<Plan>): Plan => ({
  from: '2026-12-01',
  start: '2026-12-01',
  kind: 'daily',
  doses: { morning: 1 },
  weekdays: [],
  steps: [],
  keepLast: false,
  ...p,
});
const med = (m: Partial<Med>): Med => ({
  id: 'm',
  type: 'pill',
  name: 'Test',
  strength: '',
  notes: '',
  unit: 'ml',
  look: { shape: 'round', a: '#FFFFFF', b: '#4C8FE0', text: '' },
  plans: [plan({})],
  extra: false,
  extraAmount: 1,
  stopped: null,
  ...m,
});
const log = (l: Partial<Log>): Log => ({
  id: doseId('m', l.day!, l.moment ?? 'morning'),
  medId: 'm',
  day: '',
  moment: 'morning',
  status: 'taken',
  amount: 1,
  spots: [],
  at: '',
  ...l,
});
const day = (m: Med, d: string, today = '2026-12-25', logs: Log[] = []) =>
  slotsOn(m, d, today, new Map(logs.map((l) => [l.id, l]))).map(
    (s) => `${s.moment} ${s.amount} ${s.status}`,
  );

describe('slotsOn', () => {
  it('is open today, missed once the day is over, and empty before the medicine was added', () => {
    expect(day(med({}), '2026-12-25')).toEqual(['morning 1 open']);
    expect(day(med({}), '2026-12-24')).toEqual(['morning 1 missed']);
    expect(day(med({}), '2026-11-30')).toEqual([]);
  });

  it('shows what was logged', () => {
    const logs = [log({ day: '2026-12-24', status: 'skipped' })];
    expect(day(med({}), '2026-12-24', undefined, logs)).toEqual(['morning 1 skipped']);
  });

  it('knows when less was used than planned', () => {
    const m = med({ plans: [plan({ doses: { morning: 2 } })] });
    const logs = [log({ day: '2026-12-24', amount: 1 }), log({ day: '2026-12-23', amount: 2 })];
    const text = (d: string) =>
      doseText(slotsOn(m, d, '2026-12-25', new Map(logs.map((l) => [l.id, l])))[0]);
    expect(text('2026-12-24')).toBe('1 of 2 tablets');
    expect(text('2026-12-23')).toBe('2 tablets');
    expect(text('2026-12-25')).toBe('2 tablets');
  });

  it('plans certain days only (25 December 2026 is a Friday)', () => {
    const m = med({
      plans: [plan({ kind: 'weekdays', weekdays: [4], doses: { morning: 1, bedtime: 2 } })],
    });
    expect(day(m, '2026-12-25')).toEqual(['morning 1 open', 'bedtime 2 open']);
    expect(day(m, '2026-12-26')).toEqual([]);
  });

  it('repeats an alternating pattern, with an amount of zero as a pause', () => {
    const m = med({
      plans: [
        plan({
          kind: 'alternating',
          steps: [
            { amount: 1, days: 1 },
            { amount: 0, days: 1 },
          ],
        }),
      ],
    });
    expect(day(m, '2026-12-25')).toHaveLength(1);
    expect(day(m, '2026-12-26')).toHaveLength(0);
    expect(day(m, '2026-12-27')).toHaveLength(1);
  });

  it('steps down a taper and stops after it, or keeps the last dose', () => {
    const steps = [3, 2, 1].map((amount) => ({ amount, days: 3 }));
    const taper = plan({ kind: 'taper', steps, start: '2026-12-20', from: '2026-12-20' });
    const m = med({ plans: [taper] });
    expect(day(m, '2026-12-22')).toEqual(['morning 3 missed']);
    expect(day(m, '2026-12-23')).toEqual(['morning 2 missed']);
    expect(day(m, '2026-12-28')).toEqual(['morning 1 open']);
    expect(day(m, '2026-12-29')).toEqual([]);
    expect(stepIndex({ ...taper, keepLast: true }, '2027-06-01')).toBe(2);
    expect(text(m, '2026-12-25')).toBe('Step 2 of 3, 2 tablets a day');
  });

  it('gives each step of a taper its own moments and rhythm', () => {
    const steps = [
      { amount: 1, days: 7, doses: { morning: 1, dinner: 1 } },
      { amount: 1, days: 7, doses: { dinner: 1 }, every: 2 },
      { amount: 1, days: 14, doses: { dinner: 1 }, weekdays: [0, 3] },
    ];
    const taper = plan({
      kind: 'taper',
      doses: {},
      steps,
      start: '2026-12-22',
      from: '2026-12-22',
    });
    const m = med({ plans: [taper] });
    const planned = (d: string) => day(m, d, '2026-12-22').length;
    expect(day(m, '2026-12-22', '2026-12-22')).toEqual(['morning 1 open', 'dinner 1 open']);
    // Every other day, counted from the first day of the step.
    expect(['2026-12-29', '2026-12-30', '2026-12-31'].map(planned)).toEqual([1, 0, 1]);
    // From Tuesday 5 January on: Mondays and Thursdays.
    expect(['2027-01-05', '2027-01-07', '2027-01-11', '2027-01-18'].map(planned)).toEqual([
      0, 1, 1, 1,
    ]);
    expect(planned('2027-01-21')).toBe(0);
    expect(text(m, '2026-12-30')).toBe('Step 2 of 3, every other day');
    expect(text(m, '2027-01-06')).toBe('Step 3 of 3, Mon and Thu');
    expect(text(m, '2027-01-20')).toBe('Steps finished 18 Jan');
    const kept = med({ plans: [{ ...taper, keepLast: true }] });
    expect(day(kept, '2027-03-01', '2027-03-01')).toEqual(['dinner 1 open']);
    expect(text(kept, '2027-03-01')).toBe('Steps finished, now Mon and Thu');
  });

  it('keeps past days and logged doses when the schedule changes', () => {
    const before = med({});
    const plans = withPlan(before.plans, plan({ doses: { bedtime: 2 } }), '2026-12-25');
    const m = med({ plans });
    expect(day(m, '2026-12-24')).toEqual(['morning 1 missed']);
    expect(day(m, '2026-12-25')).toEqual(['bedtime 2 open']);
    expect(day(m, '2026-12-25', undefined, [log({ day: '2026-12-25' })])).toEqual([
      'morning 1 taken',
      'bedtime 2 open',
    ]);
  });
});

describe('optional schedules', () => {
  it('never misses a dose, also without extra uses', () => {
    const m = med({ plans: [plan({ optional: true })] });
    expect(day(m, '2026-12-24')).toEqual(['morning 1 optional']);
    expect(describeUse(m, '2026-12-25')).toBe('Morning, every day, optional');
  });

  it('follows extra uses for plans from before the choice existed', () => {
    expect(day(med({ extra: true }), '2026-12-24')).toEqual(['morning 1 optional']);
    expect(day(med({ extra: true }), '2026-12-25')).toEqual(['morning 1 optional']);
    expect(text(med({ extra: true }), '2026-12-25')).toBe('Morning, every day, optional');
    const required = med({ extra: true, plans: [plan({ optional: false })] });
    expect(day(required, '2026-12-24')).toEqual(['morning 1 missed']);
    expect(describeUse(required, '2026-12-25')).toBe('Morning, every day, plus extra');
  });

  it('still shows what was logged', () => {
    const logs = [log({ day: '2026-12-24' })];
    expect(day(med({ extra: true }), '2026-12-24', undefined, logs)).toEqual(['morning 1 taken']);
  });
});

describe('withPlan', () => {
  it('lets the current plan run until a later start, and replaces one that had not started', () => {
    const today = '2026-12-25';
    const once = withPlan([plan({})], plan({ start: '2027-01-10' }), today);
    expect(once.map((p) => p.from)).toEqual(['2026-12-01', '2027-01-10']);
    const twice = withPlan(once, plan({ start: '2027-01-15' }), today);
    expect(twice.map((p) => p.from)).toEqual(['2026-12-01', '2027-01-15']);
    expect(planOn(med({ plans: twice }), '2027-01-12')?.from).toBe('2026-12-01');
  });

  it('does not mark days before today when a schedule started earlier', () => {
    const plans = withPlan([], plan({ start: '2026-12-20' }), '2026-12-25');
    expect(day(med({ plans }), '2026-12-24')).toEqual([]);
  });

  it('plans days that passed when asked, without calling them missed', () => {
    const today = '2026-12-25';
    const plans = withPlan([], plan({ start: '2026-12-20' }), today, true);
    const m = med({ plans });
    expect(day(m, '2026-12-19')).toEqual([]);
    expect(day(m, '2026-12-20')).toEqual(['morning 1 open']);
    expect(day(m, '2026-12-24', undefined, [log({ day: '2026-12-24' })])).toEqual([
      'morning 1 taken',
    ]);
    // From the day it was added on, it is known.
    expect(day(m, '2026-12-25', '2026-12-26')).toEqual(['morning 1 missed']);
  });

  it('keeps missed doses missed when an existing schedule gets an earlier start', () => {
    const added = plan({ from: '2026-12-22', start: '2026-12-22' });
    const plans = withPlan([added], plan({ start: '2026-12-20' }), '2026-12-25', true);
    const m = med({ plans });
    expect(plans).toHaveLength(1);
    expect(day(m, '2026-12-21')).toEqual(['morning 1 open']);
    expect(day(m, '2026-12-22')).toEqual(['morning 1 missed']);
    // And again, with a start that is earlier still.
    const again = withPlan(plans, plan({ start: '2026-12-10' }), '2026-12-25', true);
    expect(day(med({ plans: again }), '2026-12-21')).toEqual(['morning 1 open']);
    expect(day(med({ plans: again }), '2026-12-22')).toEqual(['morning 1 missed']);
  });

  it('sees plans with the same doses as equal, whatever the order they were picked in', () => {
    expect(
      samePlan(
        plan({ doses: { morning: 1, dinner: 2 } }),
        plan({ doses: { dinner: 2, morning: 1 } }),
      ),
    ).toBe(true);
    expect(samePlan(plan({}), plan({ doses: { morning: 2 } }))).toBe(false);
  });
});

describe('stopping', () => {
  it('plans nothing from that day, and no missed doses for the break after starting again', () => {
    const m = med({ stopped: '2026-12-20' });
    expect(day(m, '2026-12-19')).toEqual(['morning 1 missed']);
    expect(day(m, '2026-12-20')).toEqual([]);
    const again = resumed(m, '2026-12-25');
    expect(day(again, '2026-12-19')).toEqual(['morning 1 missed']);
    expect(day(again, '2026-12-22')).toEqual([]);
    expect(day(again, '2026-12-25')).toEqual(['morning 1 open']);
  });
});

it('writes amounts in the unit of the medicine', () => {
  expect(amountText(med({}), 0.5)).toBe('0.5 tablet');
  expect(amountText(med({ look: { ...med({}).look, shape: 'capsule' } }), 2)).toBe('2 capsules');
  expect(amountText(med({ type: 'liquid', unit: 'drops' }), 20)).toBe('20 drops');
  expect(amountText(med({ type: 'spray' }), 1)).toBe('1 spray');
  expect(amountText(med({ type: 'spray' }), 2)).toBe('2 sprays');
  expect(amountText(med({ type: 'inhaler' }), 2)).toBe('2 puffs');
  expect(amountText(med({ type: 'patch' }), 3)).toBe('1 patch');
  expect(amountText(med({ type: 'teeth' }), 1)).toBe('1 use');
  expect(amountText(med({ type: 'topical' }), 1)).toBe('Routine');
});

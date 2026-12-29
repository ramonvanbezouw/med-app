import { makeBackup, parseBackup } from './backup';
import { Log, Med, Pack, timeOf } from './models';

const med: Med = {
  id: 'm',
  type: 'pill',
  name: 'Test',
  strength: '',
  notes: '',
  unit: 'ml',
  look: { shape: 'round', a: '#FFFFFF', b: '#4C8FE0', text: '' },
  plans: [
    {
      from: '2026-12-01',
      start: '2026-12-01',
      kind: 'taper',
      doses: { morning: 1 },
      weekdays: [],
      steps: [
        { amount: 0.5, days: 3 },
        { amount: 1, days: 14, doses: { morning: 1 }, weekdays: [0, 3] },
      ],
      keepLast: false,
    },
  ],
  extra: false,
  extraAmount: 1,
  stopped: null,
};
const pack: Pack = {
  id: 'p',
  medId: 'm',
  place: 'Home',
  brand: '',
  expires: '2027-03',
  opened: null,
  within: { n: 4, unit: 'weeks' },
  level: 0,
  trashed: null,
};
const log: Log = {
  id: 'l',
  medId: 'm',
  day: '2026-12-25',
  moment: null,
  status: 'taken',
  amount: 1,
  spots: [],
  time: '08:15',
  at: '2026-12-25T09:00:00.000Z',
};
const now = new Date('2026-12-25T12:00:00Z');
const read = (data: object) =>
  parseBackup(
    JSON.stringify({ ...makeBackup({ meds: [med], packs: [pack], logs: [log] }, now), ...data }),
  );

describe('parseBackup', () => {
  it('keeps the category and order, and refuses ones that do not exist', () => {
    const sorted: Med = { ...med, category: 'supplement', order: 2 };
    expect(read({ meds: [sorted] })?.meds).toEqual([sorted]);
    expect(read({ meds: [{ ...med, category: 'food' }] })).toBeNull();
    expect(read({ meds: [{ ...med, order: 'first' }] })).toBeNull();
  });
  it('reads back what was saved, also logs without a time from before 0.2.0', () => {
    expect(read({})).toMatchObject({ meds: [med], packs: [pack], logs: [log] });
    const { time: _, ...old } = log;
    expect(read({ logs: [old] })?.logs).toEqual([old]);
  });

  it('refuses the whole file when one thing is broken', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('null')).toBeNull();
    expect(read({ app: 'cogito' })).toBeNull();
    expect(read({ logs: undefined })).toBeNull();
    expect(read({ meds: [{ ...med, plans: [] }] })).toBeNull();
    expect(read({ meds: [{ ...med, look: { ...med.look, a: 'red' } }] })).toBeNull();
    expect(read({ meds: [{ ...med, look: { ...med.look, ink: 'red' } }] })).toBeNull();
    expect(read({ packs: [{ ...pack, expires: '2027-13' }] })).toBeNull();
    expect(read({ logs: [{ ...log, day: '2026-02-30' }] })).toBeNull();
    expect(read({ logs: [{ ...log, time: '25:00' }] })).toBeNull();
  });
});

describe('timeOf', () => {
  const at = new Date(2026, 11, 25, 9, 5).toISOString();
  it('uses the moment of logging for older logs, but only on the same day', () => {
    expect(timeOf({ ...log, time: undefined, at })).toBe('09:05');
    expect(timeOf({ ...log, time: undefined, at, day: '2026-12-24' })).toBeNull();
    expect(timeOf({ ...log, time: null, at })).toBeNull();
  });
});

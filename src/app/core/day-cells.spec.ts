import { dayCells } from './day-cells';
import { Day } from './days';
import { Log, Med } from './models';
import { Slot } from './schedule';

const med = { name: 'Test', type: 'topical', extra: true } as Med;
const days = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'];
const cells = (planned: Partial<Record<Day, Slot['status']>> = {}) =>
  dayCells(
    {
      today: (() => '2026-12-25') as never,
      slots: (_, day) =>
        planned[day] ? [{ med, day, status: planned[day], amount: 1, planned: 1 } as Slot] : [],
      extras: (_, day) => Array<Log>(day === '2026-12-24' ? 3 : 0),
    },
    med,
    days,
  ).map((c) => [c.dot, c.text, c.plus]);

describe('dayCells', () => {
  it('shows as-needed uses as a full circle, and a dash up to today without any', () => {
    expect(cells()).toEqual([
      ['none', '', 0],
      ['all', '3', 0],
      ['none', '', 0],
      [null, '', 0],
    ]);
  });
  it('shows extra uses next to a planned dose', () => {
    expect(cells({ '2026-12-24': 'taken', '2026-12-26': 'open' })).toEqual([
      ['none', '', 0],
      ['all', '', 3],
      ['none', '', 0],
      ['open', '', 0],
    ]);
  });
});

import { addMonths, toDay, weekOf, weekRange } from './days';
import { Pack } from './models';
import {
  byBrand,
  byInUse,
  byUseBy,
  lastAdded,
  needsAttention,
  newPack,
  stacks,
  useBy,
  useByText,
} from './packs';

const pack = (p: Partial<Pack>): Pack => ({
  id: 'p',
  medId: 'm',
  place: 'Home',
  brand: '',
  expires: null,
  opened: null,
  within: null,
  level: 2,
  trashed: null,
  ...p,
});

describe('useBy', () => {
  it('lets a printed month count through its last day', () => {
    expect(useBy(pack({ expires: '2027-02' }))).toEqual({ day: '2027-02-28', reason: 'printed' });
    expect(useByText(pack({ expires: '2027-02' }))).toBe('February 2027');
  });

  it('takes the earliest of the printed date and the period after opening', () => {
    const opened = { opened: '2026-12-08', within: { n: 4, unit: 'weeks' } } as const;
    expect(useBy(pack({ expires: '2027-09', ...opened }))).toEqual({
      day: '2027-01-05',
      reason: 'opened',
    });
    expect(useBy(pack({ expires: '2026-12-31', ...opened }))?.reason).toBe('printed');
    expect(useBy(pack({ within: { n: 4, unit: 'weeks' } }))).toBeNull();
  });

  it('warns two weeks ahead, but not for trashed packages', () => {
    const p = pack({ expires: '2027-01-08' });
    expect(needsAttention(p, '2026-12-24')).toBe(false);
    expect(needsAttention(p, '2026-12-25')).toBe(true);
    expect(needsAttention({ ...p, trashed: '2026-12-25' }, '2026-12-25')).toBe(false);
  });

  it('sorts packages without a date last', () => {
    const list = [pack({}), pack({ expires: '2028-01' }), pack({ expires: '2027-01' })];
    expect(list.sort(byUseBy).map((p) => p.expires)).toEqual(['2027-01', '2028-01', null]);
  });
});

describe('days', () => {
  it('stays inside shorter months', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28');
  });

  it('takes the local day, and weeks from Monday', () => {
    expect(toDay(new Date(2026, 11, 25, 23, 59))).toBe('2026-12-25');
    const week = weekOf('2027-01-03');
    expect(week[0]).toBe('2026-12-28');
    expect(weekRange(week)).toBe('28 December to 3 January');
  });
});

describe('a next package', () => {
  it('follows the one added last, and older ones by their date', () => {
    const old = [pack({ id: 'a', expires: '2027-03' }), pack({ id: 'b', expires: '2028-01' })];
    expect(lastAdded(old)?.id).toBe('b');
    const newer = pack({ id: 'c', expires: '2026-12', added: '2026-12-26T10:00:00.000Z' });
    expect(lastAdded([newer, ...old])?.id).toBe('c');
    expect(lastAdded([])).toBeUndefined();
  });

  it('keeps the brand, place and period, but not the dates, level or trash mark', () => {
    const within = { n: 4, unit: 'weeks' } as const;
    const like = pack({
      place: 'Work bag',
      brand: 'House brand',
      within,
      expires: '2027-03',
      opened: '2026-12-01',
      level: 0,
      trashed: '2026-12-20',
    });
    const next = newPack('m', like);
    expect(next).toMatchObject({ place: 'Work bag', brand: 'House brand', within, level: 2 });
    expect([next.expires, next.opened, next.trashed]).toEqual([null, null, null]);
    expect(next.id).not.toBe(like.id);
  });
});

describe('byBrand', () => {
  it('puts a brand together, in the order of its first package', () => {
    const list = [
      pack({ id: 'a', brand: 'One' }),
      pack({ id: 'b', brand: '' }),
      pack({ id: 'c', brand: 'one ' }),
    ];
    expect(byBrand(list).map((b) => b.map((p) => p.id))).toEqual([['a', 'c'], ['b']]);
  });
});

describe('byInUse', () => {
  it('puts opened packages first, the emptiest on top', () => {
    const opened = '2026-12-01';
    const list = [
      pack({ id: 'new', expires: '2027-01' }),
      pack({ id: 'full', expires: '2027-02', opened }),
      pack({ id: 'low', expires: '2028-01', opened, level: 0 }),
      pack({ id: 'half', expires: '2027-06', opened, level: 1 }),
      pack({ id: 'newer', expires: '2027-03', level: 1 }),
    ];
    expect(list.sort(byInUse).map((p) => p.id)).toEqual(['low', 'half', 'full', 'new', 'newer']);
  });
});

describe('stacks', () => {
  it('puts unopened packages with the same details together', () => {
    const list = [
      pack({ id: 'open', expires: '2027-01', opened: '2026-12-01' }),
      pack({ id: 'a', expires: '2027-01' }),
      pack({ id: 'later', expires: '2027-02' }),
      pack({ id: 'b', expires: '2027-01' }),
      pack({ id: 'bag', expires: '2027-01', place: 'Work bag' }),
      pack({ id: 'half', expires: '2027-01', level: 1 }),
      pack({ id: 'open2', expires: '2027-01', opened: '2026-12-01' }),
    ];
    expect(stacks(list).map((s) => s.map((p) => p.id))).toEqual([
      ['open'],
      ['a', 'b'],
      ['later'],
      ['bag'],
      ['half'],
      ['open2'],
    ]);
  });
});

import { Med, byCategory, byOrder } from './models';

const med = (name: string, m: Partial<Med> = {}) => ({ name, ...m }) as Med;
const names = (meds: Med[]) => meds.sort(byOrder).map((m) => m.name);

describe('byOrder', () => {
  it('goes by category, then the own order, then by name', () => {
    expect(
      names([
        med('Sunscreen', { category: 'care', order: 0 }),
        med('Zinc', { category: 'supplement', order: 0 }),
        med('Iron', { category: 'supplement', order: 1 }),
        med('Biotin', { category: 'supplement' }),
        med('B', { category: 'medicine' }),
        med('A'),
      ]),
    ).toEqual(['A', 'B', 'Zinc', 'Iron', 'Biotin', 'Sunscreen']);
  });
});

describe('byCategory', () => {
  it('names the groups, unless there are only medicines', () => {
    const [a, b] = [{ med: med('A') }, { med: med('B', { category: 'care' }) }];
    expect(byCategory([a]).map((g) => g.title)).toEqual(['']);
    expect(byCategory([b]).map((g) => g.title)).toEqual(['Body care']);
    expect(byCategory([a, b]).map((g) => g.title)).toEqual(['Medicines', 'Body care']);
  });
});

import { longDay, shortDay, shortMonth, weekRange } from './days';
import { count, setLang, tr } from './i18n';
import { spotsText } from './med-types';
import { Med } from './models';
import { NL } from './nl';
import { dateText, placeOf, placeText } from './packs';
import { amountText, describe as describePlan, stepRhythm } from './schedule';

const pill = {
  type: 'pill',
  look: { shape: 'round' },
  plans: [
    {
      from: '2026-12-01',
      start: '2026-12-01',
      kind: 'daily',
      doses: { morning: 1, bedtime: 1 },
      weekdays: [],
      steps: [],
    },
  ],
} as unknown as Med;

describe('Dutch', () => {
  beforeEach(() => setLang('nl'));
  afterEach(() => setLang('en'));

  it('fills in values, also in another order', () => {
    expect(tr('Step {0} of {1}', 2, 3)).toBe('Stap 2 van 3');
    expect(tr('{0} for {1}', '2 tabletten', '3 dagen')).toBe('3 dagen 2 tabletten');
    expect(tr('Log {0}', '$& {1}')).toBe('Noteer $& {1}');
    expect(count(1, 'day', 'days')).toBe('1 dag');
  });

  it('has the same values to fill in as the English texts', () => {
    const values = (s: string) => [...new Set(s.match(/\{\d\}/g))].sort();
    for (const [en, nl] of Object.entries(NL)) expect(values(nl), en).toEqual(values(en));
  });

  it('writes dates and amounts the Dutch way', () => {
    expect(longDay('2026-12-25')).toBe('Vrijdag 25 december');
    expect(shortDay('2026-03-05', '2026-12-25')).toBe('5 mrt');
    expect(Array.from({ length: 12 }, (_, i) => shortMonth(i)).join(' ')).toBe(
      'jan feb mrt apr mei jun jul aug sep okt nov dec',
    );
    expect(weekRange(['2026-12-28', '2027-01-03'])).toBe('28 december t/m 3 januari');
    expect(dateText('2027-03')).toBe('maart 2027');
    expect(amountText(pill, 1.5)).toBe('1,5 tabletten');
    expect(stepRhythm({ amount: 1, days: 7, weekdays: [3, 0] })).toBe('ma en do');
    expect(describePlan(pill, '2026-12-25')).toBe('Ochtend en voor het slapen, elke dag');
  });

  it('shows stored body parts in Dutch', () => {
    expect(spotsText(['Left ankle', 'Lower back'])).toBe('Linkerenkel, onderrug');
    expect(spotsText(['Right knee', 'Belly', 'Left knee'])).toBe('Knieën, buik');
    expect(spotsText(['Upper back', 'Lower back'])).toBe('Rug');
    expect(spotsText(['Left eye', 'Right eye'])).toBe('Beide ogen');
    expect(spotsText(['Left ear'])).toBe('Linkeroor');
  });

  it('keeps storing the usual places in English', () => {
    expect(placeText('Work bag')).toBe('Werktas');
    expect(placeText('Badkamer')).toBe('Badkamer');
    expect(placeOf(' thuis ')).toBe('Home');
    expect(placeOf(' Badkamer ')).toBe('Badkamer');
  });
});

it('hides in English what tells two texts apart', () => {
  expect(tr('Back|body')).toBe('Back');
});

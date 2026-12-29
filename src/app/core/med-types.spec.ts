import { BODY_AREAS } from '../shared/body-shape';
import { setLang } from './i18n';
import { doneText, spotName, spotsText } from './med-types';

const names = BODY_AREAS.map((a) => a.name);
const leg = (side: string) =>
  ['thigh', 'knee', 'lower leg', 'ankle', 'foot'].map((p) => `${side} ${p}`);
const arm = (side: string) => ['upper arm', 'elbow', 'forearm', 'hand'].map((p) => `${side} ${p}`);

it('finds a word that fits all types', () => {
  expect(doneText([{ type: 'pill' }, { type: 'liquid' }])).toBe('taken');
  expect(doneText([{ type: 'topical' }, { type: 'teeth' }])).toBe('used');
  expect(doneText([{ type: 'pill' }, { type: 'topical' }])).toBe('done');
});

describe('spotsText', () => {
  it('lists separate places', () => {
    expect(spotsText(['Left ankle', 'Lower back'])).toBe('Left ankle, lower back');
    expect(spotsText(['Left knee', 'Right ankle'])).toBe('Left knee, right ankle');
    expect(spotsText([])).toBe('');
  });

  it('names both sides at once, in the place of the first', () => {
    expect(spotsText(['Right knee', 'Belly', 'Left knee'])).toBe('Knees, belly');
    expect(spotsText(['Belly', 'Left foot', 'Right foot'])).toBe('Belly, feet');
    expect(spotsText(['Left lower leg', 'Right lower leg'])).toBe('Lower legs');
    expect(spotsText(['Left eye', 'Right eye'])).toBe('Both eyes');
  });

  it('names a whole leg, arm or back', () => {
    expect(spotsText(leg('Left'))).toBe('Left leg');
    expect(spotsText([...leg('Left'), 'Right knee'])).toBe('Left leg, right knee');
    expect(spotsText([...leg('Right'), ...leg('Left')])).toBe('Legs');
    expect(spotsText([...arm('Right'), 'Right shoulder'])).toBe('Right arm, right shoulder');
    expect(spotsText(['Upper back', 'Lower back'])).toBe('Back');
  });

  it('keeps the parts when a leg is not fully covered', () => {
    expect(spotsText(['Left thigh', 'Left knee', 'Left lower leg', 'Left ankle'])).toBe(
      'Left thigh, left knee, left lower leg, left ankle',
    );
  });

  it('knows every part of the figure', () => {
    for (const s of ['Left', 'Right'])
      expect(names).toEqual(expect.arrayContaining([...leg(s), ...arm(s)]));
    expect(spotsText(names)).toBe('Head, neck, chest, belly, back, shoulders, arms, legs');
  });
});

it('has a Dutch name for every part of the figure', () => {
  setLang('nl');
  expect(names.filter((n) => spotName(n) === n)).toEqual([]);
  expect(spotsText(names)).toBe('Hoofd, nek, borst, buik, rug, schouders, armen, benen');
  setLang('en');
});

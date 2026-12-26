import { Med, MedType } from './models';

/** What is asked about the place of a use: body parts, a single one, or which side. */
export type Where = 'spots' | 'spot' | 'eye' | 'ear';

interface TypeInfo {
  label: string;
  /** One and more of what a dose is counted in, except for pills and liquids. */
  units?: [string, string];
  /** Whether a use has an amount. If not, using it is the dose. */
  counted: boolean;
  where?: Where;
  /** Whether it is swallowed, so taken instead of used. */
  taken?: boolean;
  /** An example of a strength. */
  strength: string;
}

/** Everything that differs between the types of medicine, in the order they are offered. */
export const TYPES: Record<MedType, TypeInfo> = {
  pill: { label: 'Pill', counted: true, taken: true, strength: '25 µg' },
  liquid: { label: 'Liquid', counted: true, taken: true, strength: '20 mg/ml' },
  topical: { label: 'Topical', counted: false, where: 'spots', strength: '1%' },
  spray: { label: 'Nasal spray', units: ['spray', 'sprays'], counted: true, strength: '50 µg' },
  inhaler: { label: 'Inhaler', units: ['puff', 'puffs'], counted: true, strength: '100 µg' },
  eye: {
    label: 'Eye drops',
    units: ['drop', 'drops'],
    counted: true,
    where: 'eye',
    strength: '1 mg/ml',
  },
  ear: {
    label: 'Ear drops',
    units: ['drop', 'drops'],
    counted: true,
    where: 'ear',
    strength: '1 mg/ml',
  },
  patch: {
    label: 'Patch',
    units: ['patch', 'patches'],
    counted: false,
    where: 'spot',
    strength: '10 mg',
  },
  injection: {
    label: 'Injection',
    units: ['injection', 'injections'],
    counted: false,
    where: 'spot',
    strength: '40 mg',
  },
};

type OfType = Pick<Med, 'type'>;

export const isCounted = (med: OfType) => TYPES[med.type].counted;
export const whereOf = (med: OfType): Where | null => TYPES[med.type].where ?? null;
/** Which of two sides is asked for, or null. */
export function sideOf(med: OfType): 'eye' | 'ear' | null {
  const where = whereOf(med);
  return where === 'eye' || where === 'ear' ? where : null;
}
/** Whether its uses are places on the body figure. */
export const onBody = (med: OfType) => !!whereOf(med) && !sideOf(med);
export const usedText = (med: OfType) => (TYPES[med.type].taken ? 'Took it' : 'Used it');

/** The names stored in a log for a side, or for both. */
export function sides(what: 'eye' | 'ear'): { label: string; spots: string[] }[] {
  const [left, right] = [`Left ${what}`, `Right ${what}`];
  return [
    { label: 'Left', spots: [left] },
    { label: 'Right', spots: [right] },
    { label: 'Both', spots: [left, right] },
  ];
}

/** "Left ankle, lower back", or "Both eyes" */
export function spotsText(spots: readonly string[]): string {
  for (const what of ['eye', 'ear'])
    if (spots.length === 2 && spots.every((s) => s.endsWith(` ${what}`))) return `Both ${what}s`;
  return spots.map((s, i) => (i ? s.toLowerCase() : s)).join(', ');
}

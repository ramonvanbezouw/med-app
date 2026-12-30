import { Med, MedType } from './models';
import { Text, lang, tr } from './i18n';
import { NL_PARTS, NL_SPOTS } from './nl';

/** What is asked about the place of a use: body parts, a single one, or which side. */
export type Where = 'spots' | 'spot' | 'eye' | 'ear';

interface TypeInfo {
  label: Text;
  /** One and more of what a dose is counted in, except for pills and liquids. */
  units?: [Text, Text];
  /** Whether a use has an amount. If not, using it is the dose. */
  counted: boolean;
  where?: Where;
  /** Whether it is swallowed, so taken instead of used. */
  taken?: boolean;
  /** Whether it comes in sizes instead of strengths. */
  size?: boolean;
  /** An example of a strength or size. */
  strength: string;
}

/** Everything that differs between the types of medicine, in the order they are offered. */
export const TYPES: Record<MedType, TypeInfo> = {
  topical: { label: 'Topical', counted: false, where: 'spots', strength: '1%' },
  pill: { label: 'Pill', counted: true, taken: true, strength: '25 µg' },
  liquid: { label: 'Liquid', counted: true, taken: true, strength: '20 mg/ml' },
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
  teeth: {
    label: 'Teeth',
    units: ['use', 'uses'],
    counted: false,
    size: true,
    strength: '0.5 mm',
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
/** The word for having had them: "done" when it isn't the same for all. */
export function doneText(meds: readonly OfType[]): string {
  const taken = meds.filter((m) => TYPES[m.type].taken).length;
  if (taken) return tr(taken === meds.length ? 'taken' : 'done');
  return tr(meds.every((m) => m.type === 'topical') ? 'used|topical' : 'used');
}
export function usedText(med: OfType): string {
  if (TYPES[med.type].taken) return tr('Took it');
  return tr(med.type === 'topical' ? 'Used it|topical' : 'Used it');
}

/** The names stored in a log for a side, or for both. */
export function sides(what: 'eye' | 'ear'): { label: Text; spots: string[] }[] {
  const [left, right] = [`Left ${what}`, `Right ${what}`];
  return [
    { label: 'Left', spots: [left] },
    { label: 'Right', spots: [right] },
    { label: 'Both', spots: [left, right] },
  ];
}

/** Parts that together have a name of their own. The shoulder isn't needed for a whole arm. */
const LIMBS: Record<string, string[]> = {
  arm: ['upper arm', 'elbow', 'forearm', 'hand'],
  leg: ['thigh', 'knee', 'lower leg', 'ankle', 'foot'],
};
const plural = (part: string) => (part === 'foot' ? 'feet' : `${part}s`);

/** Body parts in as few names as possible: "Left leg" for all of its parts, "Knees" for both. */
function shortened(spots: readonly string[]): string[] {
  let names = [...new Set(spots)];
  /** Puts one name in the place of the first of these parts, if all of them are there. */
  const join = (parts: string[], name: string) => {
    if (!parts.every((p) => names.includes(p))) return;
    const at = names.findIndex((n) => parts.includes(n));
    names[at] = name;
    names = names.filter((n) => !parts.includes(n));
  };
  for (const [limb, parts] of Object.entries(LIMBS))
    for (const side of ['Left', 'Right'])
      join(
        parts.map((p) => `${side} ${p}`),
        `${side} ${limb}`,
      );
  join(['Upper back', 'Lower back'], 'Back');
  for (const name of [...names]) {
    const part = name.match(/^Left (.+)$/)?.[1];
    if (!part) continue;
    const both = plural(part);
    join([name, `Right ${part}`], both[0].toUpperCase() + both.slice(1));
  }
  return names;
}

/** The name to show for a body part or side, which is stored in English. */
export function spotName(name: string): string {
  if (lang() !== 'nl') return name;
  const [, side, part] = name.match(/^(Left|Right) (.+)$/) ?? [];
  return part in NL_PARTS
    ? (side === 'Left' ? 'Linker' : 'Rechter') + NL_PARTS[part]
    : (NL_SPOTS[name] ?? name);
}
const BOTH = { eye: 'Both eyes', ear: 'Both ears' } as const;

/** "Left ankle, lower back", "Knees", or "Both eyes" */
export function spotsText(spots: readonly string[]): string {
  for (const what of ['eye', 'ear'] as const)
    if (spots.length === 2 && spots.every((s) => s.endsWith(` ${what}`))) return tr(BOTH[what]);
  return shortened(spots)
    .map(spotName)
    .map((s, i) => (i ? s.toLowerCase() : s))
    .join(', ');
}

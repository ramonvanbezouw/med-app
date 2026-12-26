/** The twelve icon colors. Stored with each medicine as #RRGGBB. */
export const PALETTE = [
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#FBE08A', name: 'Yellow' },
  { hex: '#FFC199', name: 'Orange' },
  { hex: '#F69C9B', name: 'Red' },
  { hex: '#F8B7D6', name: 'Pink' },
  { hex: '#CAB3F5', name: 'Purple' },
  { hex: '#9DB9F7', name: 'Blue' },
  { hex: '#B8E2FB', name: 'Light blue' },
  { hex: '#93D6CB', name: 'Teal' },
  { hex: '#BFECC4', name: 'Mint' },
  { hex: '#D7B998', name: 'Brown' },
  { hex: '#BFC7D4', name: 'Grey' },
] as const;
/** What the automatic letter color uses on light backgrounds. */
export const BLACK = '#141A2E';

/** Letter colors: deeper than the palette, because soft letters don't read on soft colors. */
export const INKS = [
  { hex: BLACK, name: 'Black' },
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#8A6100', name: 'Yellow' },
  { hex: '#B3480E', name: 'Orange' },
  { hex: '#A81E38', name: 'Red' },
  { hex: '#B8336A', name: 'Pink' },
  { hex: '#6B3391', name: 'Purple' },
  { hex: '#2348A6', name: 'Blue' },
  { hex: '#1B6E9E', name: 'Sky blue' },
  { hex: '#0F7259', name: 'Teal' },
  { hex: '#3B7D46', name: 'Green' },
  { hex: '#6B432C', name: 'Brown' },
  { hex: '#4C586A', name: 'Grey' },
] as const;

/** The palette from before 0.2.0, in the order of the one above. */
const EARLIER = [
  '#FFFFFF',
  '#F2C230',
  '#E8862E',
  '#D9483B',
  '#E07AA8',
  '#8E63CE',
  '#4C8FE0',
  '#A5CDF7',
  '#2A9D8F',
  '#8FDACD',
  '#A8642A',
  '#7E8A97',
];

/** A color from the earlier palette becomes its successor; any other stays as it is. */
export function currentColor(hex: string): string {
  return PALETTE[EARLIER.indexOf(hex.toUpperCase())]?.hex ?? hex;
}

function rgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** White or near-black, whichever stays readable on all the given colors. */
export function textOn(...backgrounds: string[]): string {
  const worst = (c: string) => Math.min(...backgrounds.map((b) => contrast(c, b)));
  return worst('#FFFFFF') > worst(BLACK) ? '#FFFFFF' : BLACK;
}

/** `amount` of `a` mixed into `b`. */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v * amount + y[i] * (1 - amount))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

export const isLight = (hex: string) => luminance(hex) > 0.8;

/** The color that stands for a medicine in dots and circles: never the near-white one. */
export function mainColor(look: { a: string; b: string }): string {
  return isLight(look.a) && !isLight(look.b) ? look.b : look.a;
}

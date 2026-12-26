/** The twelve icon colors. Stored with each medicine as #RRGGBB. */
export const PALETTE = [
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#FFDC6B', name: 'Yellow' },
  { hex: '#FF9F57', name: 'Orange' },
  { hex: '#E9616B', name: 'Red' },
  { hex: '#FFB9D8', name: 'Pink' },
  { hex: '#A884E6', name: 'Purple' },
  { hex: '#5F8FEF', name: 'Blue' },
  { hex: '#A8DDF9', name: 'Light blue' },
  { hex: '#35AFA2', name: 'Teal' },
  { hex: '#B9E89B', name: 'Mint' },
  { hex: '#AD7B56', name: 'Brown' },
  { hex: '#97A1B3', name: 'Grey' },
] as const;
/** What the automatic letter color uses on light backgrounds. */
export const BLACK = '#141A2E';

/** Letter colors: deeper than the palette, so letters stay readable on it. */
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

/** The palettes of earlier versions, each in the order of the one above. */
const EARLIER = [
  // before 0.2.0
  [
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
  ],
  // 0.2.0 up to the version that brought the current one
  [
    '#FFFFFF',
    '#FBE08A',
    '#FFC199',
    '#F69C9B',
    '#F8B7D6',
    '#CAB3F5',
    '#9DB9F7',
    '#B8E2FB',
    '#93D6CB',
    '#BFECC4',
    '#D7B998',
    '#BFC7D4',
  ],
];

/** A color from an earlier palette becomes its successor; any other stays as it is. */
export function currentColor(hex: string): string {
  const at = EARLIER.map((p) => p.indexOf(hex.toUpperCase())).find((i) => i >= 0);
  return at === undefined ? hex : PALETTE[at].hex;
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

export const isLight = (hex: string) => luminance(hex) > 0.8;

/** The color that stands for a medicine in dots and circles: never the near-white one. */
export function mainColor(look: { a: string; b: string }): string {
  return isLight(look.a) && !isLight(look.b) ? look.b : look.a;
}

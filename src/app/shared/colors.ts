/** The twelve icon colors. Stored with each medicine as #RRGGBB. */
export const PALETTE = [
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#F2C230', name: 'Yellow' },
  { hex: '#E8862E', name: 'Orange' },
  { hex: '#D9483B', name: 'Red' },
  { hex: '#E07AA8', name: 'Pink' },
  { hex: '#8E63CE', name: 'Purple' },
  { hex: '#4C8FE0', name: 'Blue' },
  { hex: '#A5CDF7', name: 'Light blue' },
  { hex: '#2A9D8F', name: 'Teal' },
  { hex: '#8FDACD', name: 'Mint' },
  { hex: '#A8642A', name: 'Brown' },
  { hex: '#7E8A97', name: 'Grey' },
] as const;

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
  return worst('#FFFFFF') > worst('#141A2E') ? '#FFFFFF' : '#141A2E';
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

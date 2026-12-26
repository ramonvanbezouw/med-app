import { PALETTE, currentColor } from './colors';

it('gives colors of the earlier palettes their successor, and leaves the rest alone', () => {
  expect(currentColor('#D9483B')).toBe(PALETTE.find((c) => c.name === 'Red')!.hex);
  expect(currentColor('#f69c9b')).toBe(PALETTE.find((c) => c.name === 'Red')!.hex);
  for (const { hex } of PALETTE) expect(currentColor(hex)).toBe(hex);
  expect(currentColor('#123456')).toBe('#123456');
});

import { CHEERS, Cheer } from './cheer';

describe('Cheer', () => {
  it('shows every line, but never the same one twice in a row', () => {
    const cheer = new Cheer();
    const seen = Array.from({ length: 200 }, () => {
      cheer.show();
      return cheer.line();
    });
    expect(new Set(seen)).toEqual(new Set(CHEERS));
    expect(seen.some((line, i) => line === seen[i - 1])).toBe(false);
    cheer.clear();
    expect(cheer.line()).toBeNull();
  });
});

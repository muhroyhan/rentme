import { isNonEmpty } from './example.pure';

describe('isNonEmpty', () => {
  it('is true for a non-blank string', () => {
    expect(isNonEmpty('rentme')).toBe(true);
  });

  it('is false for an empty or whitespace-only string', () => {
    expect(isNonEmpty('   ')).toBe(false);
  });
});

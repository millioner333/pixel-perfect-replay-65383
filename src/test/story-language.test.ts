import { describe, expect, it } from 'vitest';
import { languageOf } from '@/lib/story-language';
describe('Language selection', () => {
  it('selects Russian when requested', () => { expect(languageOf('ru')).toBe('ru'); });
  it('selects English when requested', () => { expect(languageOf('en')).toBe('en'); });
  it('keeps the English default for absent or unsupported languages', () => {
    expect(languageOf(undefined)).toBe('en'); expect(languageOf('fr')).toBe('en');
  });
});

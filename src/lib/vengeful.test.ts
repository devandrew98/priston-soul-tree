import { describe, expect, it } from 'vitest';
import { speechMap } from './vengeful';

describe('speechMap', () => {
  it('spells out the level and Hard mode for the voice', () => {
    expect(speechMap('Crystal Nest [H] (118)', 'pt')).toBe('Crystal Nest Hard, nível 118');
    expect(speechMap('Railway of Chaos (80)', 'en')).toBe('Railway of Chaos, level 80');
  });
  it('leaves maps without a level alone', () => {
    expect(speechMap('Ruinen Village', 'pt')).toBe('Ruinen Village');
  });
});

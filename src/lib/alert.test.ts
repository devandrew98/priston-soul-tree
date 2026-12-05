import { describe, expect, it } from 'vitest';
import { parseVolume } from './alert';

describe('parseVolume', () => {
  it('uses full volume when nothing valid is stored', () => {
    expect(parseVolume(null)).toBe(100);
    expect(parseVolume('')).toBe(100);
    expect(parseVolume('abc')).toBe(100);
  });

  it('keeps the chosen value, including mute', () => {
    expect(parseVolume('0')).toBe(0);
    expect(parseVolume('45')).toBe(45);
  });

  it('stays between 0 and 100, in whole numbers', () => {
    expect(parseVolume('-5')).toBe(0);
    expect(parseVolume('250')).toBe(100);
    expect(parseVolume('33.6')).toBe(34);
  });
});

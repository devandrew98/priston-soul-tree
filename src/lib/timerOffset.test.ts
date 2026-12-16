import { describe, expect, it } from 'vitest';
import { MAX_OFFSET, parseOffset, shiftNow } from './timerOffset';

describe('parseOffset', () => {
  it('reads whole seconds, positive or negative', () => {
    expect(parseOffset('12')).toBe(12);
    expect(parseOffset('-30')).toBe(-30);
  });
  it('treats missing or broken values as no adjustment', () => {
    for (const bad of [null, '', ' ', 'abc', '1.5', 'NaN']) expect(parseOffset(bad)).toBe(0);
  });
  it('keeps the value inside the limit', () => {
    expect(parseOffset('999999')).toBe(MAX_OFFSET);
    expect(parseOffset('-999999')).toBe(-MAX_OFFSET);
  });
});

describe('shiftNow', () => {
  const now = new Date('2026-12-16T10:00:00Z');
  it('moves the clock forward when ahead, so the countdown ends sooner', () => {
    expect(shiftNow(now, 15).toISOString()).toBe('2026-12-16T10:00:15.000Z');
  });
  it('moves it back when behind, and leaves it alone at zero', () => {
    expect(shiftNow(now, -10).toISOString()).toBe('2026-12-16T09:59:50.000Z');
    expect(shiftNow(now, 0).getTime()).toBe(now.getTime());
  });
});

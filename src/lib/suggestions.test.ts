import { describe, expect, it } from 'vitest';
import { MAX_AUTHOR, MAX_LEN, checkSuggestion, sendErrorKind } from './suggestions';

describe('suggestions', () => {
  it('rejects empty and too short text, ignoring surrounding spaces', () => {
    expect(checkSuggestion('', '')).toEqual({ ok: false, reason: 'short' });
    expect(checkSuggestion('   oi   ', '')).toEqual({ ok: false, reason: 'short' });
    expect(checkSuggestion('123456789', '').ok).toBe(false);
    expect(checkSuggestion('1234567890', '').ok).toBe(true);
  });

  it('rejects text over the limit and accepts exactly the limit', () => {
    expect(checkSuggestion('a'.repeat(MAX_LEN), '').ok).toBe(true);
    expect(checkSuggestion('a'.repeat(MAX_LEN + 1), '')).toEqual({ ok: false, reason: 'long' });
  });

  it('trims the message and cuts the nickname', () => {
    const r = checkSuggestion('  uma ideia boa para o site  ', `  ${'x'.repeat(MAX_AUTHOR + 10)}  `);
    expect(r).toEqual({ ok: true, message: 'uma ideia boa para o site', author: 'x'.repeat(MAX_AUTHOR) });
  });

  it('classifies send errors', () => {
    expect(sendErrorKind('limite de envios por dia atingido')).toBe('limit');
    expect(sendErrorKind('muitos envios ao mesmo tempo, tente de novo em instantes')).toBe('limit');
    expect(sendErrorKind('Could not find the function public.suggestion_send in the schema cache')).toBe('missing');
    expect(sendErrorKind('network down')).toBe('other');
  });
});

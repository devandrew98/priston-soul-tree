// Suggestion box rules shared by the Home form and the tests. Keep the limits in step with supabase/54_suggestions.sql.
export const MIN_LEN = 10;
export const MAX_LEN = 1000;
export const MAX_AUTHOR = 40;

export type SuggestionCheck =
  | { ok: true; message: string; author: string }
  | { ok: false; reason: 'short' | 'long' };

/** Trims the text and checks its length. The optional nickname is trimmed and cut to the limit. */
export function checkSuggestion(message: string, author: string): SuggestionCheck {
  const msg = message.trim();
  if (msg.length < MIN_LEN) return { ok: false, reason: 'short' };
  if (msg.length > MAX_LEN) return { ok: false, reason: 'long' };
  return { ok: true, message: msg, author: author.trim().slice(0, MAX_AUTHOR) };
}

/** What kind of failure a send error is, so the form can say something useful. */
export function sendErrorKind(message: string): 'limit' | 'missing' | 'other' {
  if (/limite|muitos envios/i.test(message)) return 'limit';
  if (/suggestion_send|schema cache|could not find the function/i.test(message)) return 'missing';
  return 'other';
}

/** Window event that opens the suggestion window (listened to by SuggestionsWidget). */
export const OPEN_SUGGESTIONS_EVENT = 'pz-open-suggestions';
export const openSuggestions = () => window.dispatchEvent(new Event(OPEN_SUGGESTIONS_EVENT));

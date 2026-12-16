// Manual adjustment of the timers, like the Overlay: if the game server runs ahead of or behind the
// official time, the player moves each timer (boss, fury, vengeful) by some seconds. Kept in this browser.
export type TimerKey = 'boss' | 'fury' | 'vengeful';

/** The most a timer can be moved, in seconds (same limit as the Overlay). */
export const MAX_OFFSET = 3600;

const storageKey = (key: TimerKey) => `pz-timer-offset-${key}`;

/** Reads a saved value; anything that isn't a whole number of seconds in range counts as no adjustment. */
export function parseOffset(raw: string | null): number {
  const n = Number(raw);
  if (raw === null || raw.trim() === '' || !Number.isInteger(n)) return 0;
  return Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, n));
}

/** Positive = ahead ("adiantar": the countdown ends sooner); negative = behind. */
export const shiftNow = (now: Date, offsetSec: number) => new Date(now.getTime() + offsetSec * 1000);

export function loadOffset(key: TimerKey): number {
  try { return parseOffset(localStorage.getItem(storageKey(key))); } catch { return 0; }
}

export function saveOffset(key: TimerKey, seconds: number) {
  try {
    if (seconds) localStorage.setItem(storageKey(key), String(seconds));
    else localStorage.removeItem(storageKey(key));
  } catch { /* storage blocked: the adjustment just lasts until the page closes */ }
}

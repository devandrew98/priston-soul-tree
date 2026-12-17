// Suggestion box, always one click away: a tab on the right edge of every page opens a window with the form.
// On the Home it also opens by itself, once per browser, after a short while (never again once seen).
import { useEffect, useRef, useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { useI18n } from '../lib/i18n';
import { BACKEND_ENABLED } from '../lib/market/supabase';
import { OPEN_SUGGESTIONS_EVENT } from '../lib/suggestions';
import { SG_TXT, SuggestionForm } from './SuggestionForm';

const SEEN_KEY = 'pz-suggestions-popup-seen';
const AUTO_DELAY_MS = 25_000;

const seenBefore = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ } };

export function SuggestionsWidget({ autoOpen }: { autoOpen: boolean }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const show = (how: string) => { markSeen(); setOpen(true); trackEvent(`suggestions:open_${how}`); };

  // The Home banner (and anything else) asks to open the window with an event.
  useEffect(() => {
    const on = () => show('banner');
    window.addEventListener(OPEN_SUGGESTIONS_EVENT, on);
    return () => window.removeEventListener(OPEN_SUGGESTIONS_EVENT, on);
  }, []);

  // Opens by itself once, a while after the Home is shown, unless the visitor has already seen the window.
  useEffect(() => {
    if (!autoOpen || !BACKEND_ENABLED || seenBefore()) return;
    const id = window.setTimeout(() => { if (!seenBefore()) show('auto'); }, AUTO_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [autoOpen]);

  // While open: Esc closes, the page behind does not scroll, focus starts on the close button.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!BACKEND_ENABLED) return null;
  return (
    <>
      <button type="button" className="sgw-tab" onClick={() => show('tab')} aria-label={SG_TXT.title[lang]}>
        {SG_TXT.title[lang]}
      </button>
      {open && (
        <div className="hp-back" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="sgw-win" role="dialog" aria-modal="true" aria-label={SG_TXT.title[lang]}>
            <button type="button" ref={closeBtn} className="hp-x" onClick={() => setOpen(false)} aria-label={SG_TXT.close[lang]} title={SG_TXT.close[lang]}>✕</button>
            <h2 className="sgw-title">{SG_TXT.title[lang]}</h2>
            <p className="sgw-intro">{SG_TXT.intro[lang]}</p>
            <SuggestionForm onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

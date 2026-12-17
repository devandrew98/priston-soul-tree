import { useI18n } from '../lib/i18n';
import { BACKEND_ENABLED } from '../lib/market/supabase';
import { openSuggestions } from '../lib/suggestions';

const TXT = {
  title: { pt: 'Tem uma ideia para o PristonZONE?', en: 'Got an idea for PristonZONE?' },
  body: { pt: 'Conte o que você quer ver no site ou o que pode melhorar. Só a administração lê.', en: 'Tell us what you would like to see on the site or what could be better. Only the administration reads it.' },
  cta: { pt: 'Enviar sugestão', en: 'Send a suggestion' },
} as const;

/** Home banner that opens the suggestion window (SuggestionsWidget). */
export function HomeSuggestions() {
  const { lang } = useI18n();
  if (!BACKEND_ENABLED) return null;
  return (
    <section className="sgb" aria-label={TXT.title[lang]}>
      <span className="sgb-ico" aria-hidden="true">💡</span>
      <div className="sgb-text">
        <b>{TXT.title[lang]}</b>
        <span>{TXT.body[lang]}</span>
      </div>
      <button type="button" className="mk-btn primary" onClick={openSuggestions}>{TXT.cta[lang]}</button>
    </section>
  );
}

import { useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { useI18n } from '../lib/i18n';
import { MAX_AUTHOR, MAX_LEN, MIN_LEN, checkSuggestion, sendErrorKind } from '../lib/suggestions';
import { sendSuggestion } from '../lib/suggestionsApi';

export const SG_TXT = {
  title: { pt: '💡 Sugestões', en: '💡 Suggestions' },
  intro: {
    pt: 'Tem uma ideia do que adicionar ou melhorar no PristonZONE? Escreva aqui. Só a administração do site lê as mensagens.',
    en: 'Have an idea of what to add or improve on PristonZONE? Write it here. Only the site administration reads the messages.',
  },
  message: { pt: 'Sua sugestão', en: 'Your suggestion' },
  placeholder: { pt: 'Ex.: seria legal ter uma calculadora de…', en: 'E.g. it would be nice to have a calculator for…' },
  author: { pt: 'Seu apelido no jogo (opcional)', en: 'Your in-game nickname (optional)' },
  send: { pt: 'Enviar sugestão', en: 'Send suggestion' },
  sending: { pt: 'Enviando…', en: 'Sending…' },
  thanks: { pt: 'Obrigado! Sua sugestão foi enviada.', en: 'Thank you! Your suggestion was sent.' },
  another: { pt: 'Enviar outra', en: 'Send another' },
  close: { pt: 'Fechar', en: 'Close' },
  short: { pt: `Escreva pelo menos ${MIN_LEN} caracteres.`, en: `Write at least ${MIN_LEN} characters.` },
  limit: { pt: 'Você já enviou várias sugestões hoje. Tente de novo amanhã.', en: 'You already sent several suggestions today. Try again tomorrow.' },
  missing: { pt: 'A caixa de sugestões ainda não está ativa.', en: 'The suggestion box is not active yet.' },
  other: { pt: 'Não foi possível enviar agora. Tente de novo em instantes.', en: 'Could not send right now. Please try again shortly.' },
} as const;

/** The suggestion form. Only the administrator can read what is sent (Admin > Sugestões). */
export function SuggestionForm({ onClose }: { onClose?: () => void }) {
  const { lang } = useI18n();
  const T = (k: keyof typeof SG_TXT) => SG_TXT[k][lang];
  const [message, setMessage] = useState('');
  const [author, setAuthor] = useState('');
  const [trap, setTrap] = useState(''); // hidden field: real people leave it empty
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const c = checkSuggestion(message, author);
    if (!c.ok) { setErr(T('short')); return; }
    setErr('');
    if (trap) { setDone(true); return; } // a bot filled the hidden field: pretend it worked
    setBusy(true);
    try {
      await sendSuggestion(c.message, c.author, lang);
      trackEvent('home:suggestion_sent');
      setDone(true);
      setMessage('');
    } catch (ex) {
      setErr(T(sendErrorKind(ex instanceof Error ? ex.message : String(ex))));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="sg-done">
        <p>✅ {T('thanks')}</p>
        <div className="sg-done-btns">
          <button type="button" className="mk-btn sm" onClick={() => setDone(false)}>{T('another')}</button>
          {onClose && <button type="button" className="mk-btn sm primary" onClick={onClose}>{T('close')}</button>}
        </div>
      </div>
    );
  }

  return (
    <form className="sg-form" onSubmit={submit} noValidate>
      <label className="sg-field">
        <span>{T('message')}</span>
        <textarea value={message} rows={5} maxLength={MAX_LEN} placeholder={T('placeholder')} onChange={(e) => setMessage(e.target.value)} />
        <small className="sg-count">{message.length}/{MAX_LEN}</small>
      </label>
      <label className="sg-field">
        <span>{T('author')}</span>
        <input value={author} maxLength={MAX_AUTHOR} onChange={(e) => setAuthor(e.target.value)} />
      </label>
      <input className="sg-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
      {err && <p className="sg-err" role="alert">{err}</p>}
      <button type="submit" className="mk-btn primary" disabled={busy}>{busy ? T('sending') : T('send')}</button>
    </form>
  );
}

// Admin > Sugestões: the messages visitors left in the Home suggestion box. Only administrators can load them (the database checks it).
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { BACKEND_ENABLED } from '../../lib/market/supabase';
import { deleteSuggestion, fetchSuggestions, setSuggestionRead, type Suggestion } from '../../lib/suggestionsApi';
import { Loading } from '../Loading';

const TXT = {
  hint: { pt: 'Mensagens enviadas pela caixa de sugestões da Home. Só administradores veem esta lista.', en: 'Messages sent through the Home suggestion box. Only administrators can see this list.' },
  fNew: { pt: 'Novas', en: 'New' },
  fAll: { pt: 'Todas', en: 'All' },
  empty: { pt: 'Nenhuma sugestão por aqui.', en: 'No suggestions here.' },
  anon: { pt: 'Anônimo', en: 'Anonymous' },
  markRead: { pt: 'Marcar como lida', en: 'Mark as read' },
  markNew: { pt: 'Marcar como nova', en: 'Mark as new' },
  del: { pt: 'Apagar', en: 'Delete' },
  ask: { pt: 'Apagar esta sugestão para sempre?', en: 'Delete this suggestion for good?' },
  yes: { pt: 'Sim, apagar', en: 'Yes, delete' },
  no: { pt: 'Cancelar', en: 'Cancel' },
  notReady: { pt: 'Ainda não está ativo: rode o arquivo supabase/54_suggestions.sql no Supabase.', en: 'Not active yet: run supabase/54_suggestions.sql in Supabase.' },
  noBackend: { pt: 'Sem conexão com o banco neste ambiente.', en: 'No database connection in this environment.' },
} as const;

export function SuggestionsAdmin({ onChanged }: { onChanged?: () => void }) {
  const { lang } = useI18n();
  const T = (k: keyof typeof TXT) => TXT[k][lang];
  const [rows, setRows] = useState<Suggestion[] | null>(null);
  const [err, setErr] = useState('');
  const [onlyNew, setOnlyNew] = useState(true);
  const [delId, setDelId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!BACKEND_ENABLED) { setErr(TXT.noBackend[lang]); return; }
    fetchSuggestions()
      .then((r) => { setRows(r); setErr(''); })
      .catch((e: { message?: string }) => setErr(/suggestions_list|schema cache|could not find/i.test(e?.message ?? '') ? TXT.notReady[lang] : (e?.message ?? 'erro')));
  }, [lang]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); setDelId(null); load(); onChanged?.(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  const shown = (rows ?? []).filter((s) => !onlyNew || !s.read);
  const newCount = (rows ?? []).filter((s) => !s.read).length;
  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div className="sgadm">
      <p className="mk-muted">{T('hint')}</p>
      {err && <p className="mk-warn">{err}</p>}
      {!rows && !err && <Loading />}
      {rows && (
        <>
          <div className="mk-admin-userfilters">
            <button type="button" className={onlyNew ? 'on' : ''} onClick={() => setOnlyNew(true)}>{T('fNew')} ({newCount})</button>
            <button type="button" className={!onlyNew ? 'on' : ''} onClick={() => setOnlyNew(false)}>{T('fAll')} ({rows.length})</button>
          </div>
          {shown.length === 0 && <p className="mk-muted">{T('empty')}</p>}
          <div className="sgadm-list">
            {shown.map((s) => (
              <article key={s.id} className={`sr-card sgadm-item ${s.read ? 'read' : 'new'}`}>
                <header className="sgadm-head">
                  <b>{s.author || T('anon')}</b>
                  {s.lang && <span title={s.lang === 'pt' ? 'Português' : 'English'}>{s.lang === 'pt' ? '🇧🇷' : '🇬🇧'}</span>}
                  <span className="mk-muted">{when(s.createdAt)}</span>
                  {!s.read && <span className="mk-flag contrib">{T('fNew')}</span>}
                </header>
                <p className="sgadm-msg">{s.message}</p>
                <div className="sgadm-acts">
                  <button type="button" className="mk-btn sm" disabled={busy} onClick={() => act(() => setSuggestionRead(s.id, !s.read))}>{s.read ? T('markNew') : T('markRead')}</button>
                  {delId === s.id ? (
                    <span className="mk-admin-delask" role="alert">
                      <span>{T('ask')}</span>
                      <button type="button" className="mk-btn sm danger" disabled={busy} onClick={() => act(() => deleteSuggestion(s.id))}>{T('yes')}</button>
                      <button type="button" className="mk-btn sm" disabled={busy} onClick={() => setDelId(null)}>{T('no')}</button>
                    </span>
                  ) : (
                    <button type="button" className="mk-btn sm danger" disabled={busy} onClick={() => setDelId(s.id)}>🗑 {T('del')}</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

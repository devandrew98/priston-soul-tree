// Admin (Site): hide or show the links of the "Ferramentas" menu. Select the tools, then click Ocultar or Mostrar.
// Hiding only removes the link from the menu; the tool still opens for anyone who has its address.
import { useEffect, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { TOOL_MENU_EVENT, TOOL_TABS, fetchHiddenTools, setToolsShown } from '../../lib/toolMenu';
import { Loading } from '../Loading';

const LINKS = TOOL_TABS.filter((x) => !x.hidden);

export function ToolMenuAdmin() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState<Set<string> | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { fetchHiddenTools().then(setHidden).catch((e) => { setHidden(new Set()); setErr(String(e?.message ?? e)); }); }, []);

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const apply = async (shown: boolean) => {
    if (!hidden || picked.size === 0) return;
    setBusy(true); setErr('');
    try {
      const next = await setToolsShown([...picked], shown, hidden);
      setHidden(next);
      setPicked(new Set());
      window.dispatchEvent(new CustomEvent(TOOL_MENU_EVENT, { detail: [...next] }));
    } catch (e) { setErr(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e)); }
    finally { setBusy(false); }
  };

  const hiddenCount = hidden ? LINKS.filter((x) => hidden.has(x.id)).length : 0;
  return (
    <section className="sr-card ht-card">
      <h3 className="mk-h2">🧰 Links do menu Ferramentas</h3>
      <p className="mk-muted">Marque as ferramentas e clique em <b>Ocultar</b> para tirar o link do menu, ou em <b>Mostrar</b> para colocá-lo de volta. A ferramenta continua abrindo para quem tiver o endereço dela.</p>
      {hidden === null ? <Loading inline /> : (
        <>
          <div className="tm-list">
            {LINKS.map((x) => {
              const off = hidden.has(x.id);
              return (
                <label key={x.id} className={`tm-row ${picked.has(x.id) ? 'picked' : ''} ${off ? 'off' : ''}`}>
                  <input type="checkbox" checked={picked.has(x.id)} onChange={() => toggle(x.id)} />
                  <span className="tm-name"><span className="topnav-ico">{x.icon}</span> {t(x.key)}</span>
                  <span className={`mk-mktoggle-status ${off ? 'off' : 'on'}`}>{off ? '🙈 Oculto' : '✅ Aparece no menu'}</span>
                </label>
              );
            })}
          </div>
          <div className="ht-actions">
            <button type="button" className="mk-btn danger" disabled={busy || picked.size === 0} onClick={() => void apply(false)}>🙈 Ocultar{picked.size ? ` (${picked.size})` : ''}</button>
            <button type="button" className="mk-btn primary" disabled={busy || picked.size === 0} onClick={() => void apply(true)}>✅ Mostrar{picked.size ? ` (${picked.size})` : ''}</button>
            <button type="button" className="mk-btn sm tm-all" disabled={busy} onClick={() => setPicked(picked.size === LINKS.length ? new Set() : new Set(LINKS.map((x) => x.id)))}>
              {picked.size === LINKS.length ? 'Desmarcar todas' : 'Marcar todas'}
            </button>
            <span className="mk-muted">{hiddenCount === 0 ? 'Nenhuma ferramenta oculta' : `${hiddenCount} oculta${hiddenCount > 1 ? 's' : ''}`}</span>
          </div>
        </>
      )}
      {err && <p className="mk-warn" role="alert">{err}</p>}
    </section>
  );
}

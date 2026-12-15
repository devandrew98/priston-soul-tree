// Small pieces shared by the farm counter screens.
import type { ReactNode } from 'react';
import { formatGold, formatNum, formatPct, formatDuration, RARITY_COLOR, RARITY_NAME, RARITY_ORDER, sessionStats, type FarmSession } from '../../lib/farm/farm';
import type { Lang } from '../../lib/i18n';

export const pick = (lang: Lang, pt: string, en: string) => (lang === 'pt' ? pt : en);

/** A whole-number field that shows thousands separators while typing (10.000.000) and reports the plain number. */
export function MoneyField({ label, value, onChange, placeholder }: { label: string; value: number; onChange: (v: number) => void; placeholder?: string }) {
  return (
    <label className="mk-field">
      <span>{label}</span>
      <input
        type="text" inputMode="numeric" placeholder={placeholder ?? '0'}
        value={value ? Math.round(value).toLocaleString('pt-BR') : ''}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ''); onChange(d ? Number(d) : 0); }}
        onFocus={(e) => e.target.select()}
      />
    </label>
  );
}

/** A decimal field (EXP in %). Keeps the text while typing so "1," or "1.5" aren't rewritten under the player's fingers. */
export function DecimalField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="mk-field">
      <span>{label}</span>
      <input
        type="text" inputMode="decimal" defaultValue={value ? String(value).replace('.', ',') : ''} placeholder="0,00"
        onChange={(e) => { const n = Number(e.target.value.replace(',', '.')); onChange(Number.isFinite(n) && n >= 0 ? n : 0); }}
        onFocus={(e) => e.target.select()}
      />
    </label>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'gold' | 'green' | 'purple' }) {
  return (
    <div className={`fm-stat ${tone ?? ''}`}>
      <div className="fm-stat-l">{label}</div>
      <div className="fm-stat-v">{value}</div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="fm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fm-modal" role="dialog" aria-label={title}>
        <div className="fm-modal-h"><h3>{title}</h3><button type="button" className="fm-x" onClick={onClose} aria-label="×">✕</button></div>
        <div className="fm-modal-b">{children}</div>
        {footer && <div className="fm-modal-f">{footer}</div>}
      </div>
    </div>
  );
}

/** The report of one session: used right after finishing and when opening a past session. */
export function Report({ session, lang }: { session: FarmSession; lang: Lang }) {
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const st = sessionStats(session);
  const rarities = RARITY_ORDER.filter((r) => st.rarityCounts[r] > 0);
  return (
    <div className="fm-report">
      <div className="fm-report-t">{session.mapName}</div>
      <div className="fm-report-s">{session.characterName}{session.characterClass ? ` · ${session.characterClass}` : ''}{session.characterLevel ? ` · Lv. ${session.characterLevel}` : ''}</div>
      <div className="fm-stats">
        <Stat label={T('Duração', 'Duration')} value={formatDuration(st.durationMs)} />
        <Stat label={T('EXP ganho', 'EXP gained')} value={formatPct(st.expGained)} tone="purple" />
        <Stat label="EXP/h" value={formatPct(st.expPerHour)} tone="purple" />
        {st.expTotalGained !== 0 && <Stat label={T('EXP total ganho', 'Total EXP gained')} value={formatNum(st.expTotalGained)} tone="purple" />}
        {st.expTotalGained !== 0 && <Stat label={T('EXP total/h', 'Total EXP/h')} value={formatNum(st.expTotalPerHour, 1)} tone="purple" />}
        <Stat label={T('Gold bruto', 'Raw gold')} value={formatGold(st.goldGained)} tone="gold" />
        <Stat label="Gold/h" value={formatGold(st.goldPerHour)} tone="gold" />
        <Stat label="Drops" value={formatNum(st.totalDrops)} />
        <Stat label="Drops/h" value={formatNum(st.dropsPerHour, 1)} />
        <Stat label={T('Valor estimado', 'Estimated value')} value={formatGold(st.estimatedValue)} tone="green" />
        <Stat label={T('Valor/h', 'Value/h')} value={formatGold(st.valuePerHour)} tone="green" />
      </div>
      {rarities.length > 0 && (
        <>
          <h4 className="fm-sub">{T('Drops por raridade', 'Drops by rarity')}</h4>
          <div className="fm-badges">
            {rarities.map((r) => <span key={r} className="fm-badge" style={{ borderColor: RARITY_COLOR[r], color: RARITY_COLOR[r] }}>{RARITY_NAME[r][lang]}: {st.rarityCounts[r]}</span>)}
          </div>
        </>
      )}
      {session.drops.length > 0 && (
        <>
          <h4 className="fm-sub">{T('Drops individuais', 'Individual drops')}</h4>
          <div className="fm-scroll">
            <table className="fm-table">
              <thead><tr><th>{T('Item', 'Item')}</th><th>{T('Raridade', 'Rarity')}</th><th>{T('Qtd.', 'Qty')}</th><th>{T('Valor', 'Value')}</th></tr></thead>
              <tbody>
                {session.drops.map((d) => (
                  <tr key={d.id}><td>{d.name}</td><td style={{ color: RARITY_COLOR[d.rarity] }}>{RARITY_NAME[d.rarity][lang]}</td><td>{d.quantity}</td><td>{formatGold(d.quantity * d.estimatedValue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {session.notes && (<><h4 className="fm-sub">{T('Observações', 'Notes')}</h4><p className="fm-notes">{session.notes}</p></>)}
    </div>
  );
}

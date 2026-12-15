// The "Farm" tab: start a session, the running clock, and the finish form.
import { useEffect, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import {
  FARM_MAPS, RARITY_NAME, RARITY_ORDER, TOGGLES, activeElapsed, formatStopwatch, newId,
  type ActiveFarm, type DropEntry, type DropRarity, type FarmSession as Session, type FarmSetup, type FinishInput, type ToggleKey,
} from '../../lib/farm/farm';
import { DecimalField, Modal, MoneyField, pick } from './FarmShared';

export function StartForm({ last, onStart }: { last: Session | null; onStart: (s: FarmSetup) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [name, setName] = useState(last?.characterName ?? '');
  const [cls, setCls] = useState(last?.characterClass ?? '');
  const [level, setLevel] = useState(last?.characterLevel ?? '');
  const [mapName, setMapName] = useState(last?.mapName ?? '');
  const [expStart, setExpStart] = useState(0);
  const [expStartTotal, setExpStartTotal] = useState(0);
  const [goldStart, setGoldStart] = useState(0);
  const [partyMode, setPartyMode] = useState<'solo' | 'party'>('solo');
  const [toggles, setToggles] = useState<Partial<Record<ToggleKey, boolean>>>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(false);

  const flip = (k: ToggleKey) => setToggles((t) => ({ ...t, [k]: !t[k] }));
  const submit = () => {
    if (!name.trim() || !mapName) { setError(true); return; }
    onStart({ characterName: name.trim(), characterClass: cls.trim(), characterLevel: level.trim(), mapName, partyMode, toggles, notes: notes.trim(), expStart, expStartTotal, goldStart });
  };
  const chips = (group: 'effect' | 'party') => (
    <div className="fm-chips">
      {TOGGLES.filter((t) => t.group === group).map((t) => (
        <button key={t.key} type="button" className={`fm-chip ${toggles[t.key] ? 'on' : ''}`} aria-pressed={!!toggles[t.key]} onClick={() => flip(t.key)}>
          <i />{t[lang]}
        </button>
      ))}
    </div>
  );

  return (
    <div className="fm-form">
      <h2 className="mk-h2">{T('Iniciar sessão de farm', 'Start a farm session')}</h2>
      <div className="fm-grid2">
        <section className="sr-card fm-box">
          <h3>{T('Personagem', 'Character')}</h3>
          <label className="mk-field"><span>{T('Nome', 'Name')}</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></label>
          <label className="mk-field"><span>{T('Classe', 'Class')}</span><input value={cls} onChange={(e) => setCls(e.target.value)} maxLength={30} /></label>
          <label className="mk-field"><span>Level</span><input value={level} onChange={(e) => setLevel(e.target.value)} maxLength={6} placeholder="14x" /></label>
        </section>
        <section className="sr-card fm-box">
          <h3>{T('Mapa e sessão', 'Map and session')}</h3>
          <label className="mk-field"><span>{T('Mapa', 'Map')}</span>
            <select value={mapName} onChange={(e) => setMapName(e.target.value)}>
              <option value="">{T('— Selecione um mapa —', '— Select a map —')}</option>
              {FARM_MAPS.map((m) => <option key={m.name} value={m.name}>{m.name} (Lv. {m.level})</option>)}
            </select>
          </label>
          <DecimalField label={T('EXP inicial (%)', 'Starting EXP (%)')} value={expStart} onChange={setExpStart} />
          <MoneyField label={T('EXP inicial total', 'Total starting EXP')} value={expStartTotal} onChange={setExpStartTotal} />
          <MoneyField label={T('Gold inicial', 'Starting gold')} value={goldStart} onChange={setGoldStart} />
        </section>
      </div>

      <section className="sr-card fm-box fm-wide">
        <h3>{T('Opcional', 'Optional')}</h3>
        <label className="mk-field"><span>Party / Solo</span>
          <select value={partyMode} onChange={(e) => setPartyMode(e.target.value as 'solo' | 'party')}>
            <option value="solo">Solo</option><option value="party">Party</option>
          </select>
        </label>
        {chips('effect')}
      </section>
      <section className="sr-card fm-box fm-wide"><h3>{T('Buffs de party', 'Party buffs')}</h3>{chips('party')}</section>
      <section className="sr-card fm-box fm-wide">
        <h3>{T('Observações', 'Notes')}</h3>
        <label className="mk-field"><input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} /></label>
      </section>

      {error && <p className="fm-error" role="alert">{T('Preencha o nome do personagem e escolha o mapa para iniciar.', 'Fill in the character name and pick the map to start.')}</p>}
      <button type="button" className="mk-btn primary fm-start" onClick={submit}>▶ {T('INICIAR FARM', 'START FARM')}</button>
    </div>
  );
}

export function ActiveView({ active, onPause, onResume, onCancel, onFinish }: {
  active: ActiveFarm; onPause: () => void; onResume: () => void; onCancel: () => void; onFinish: (f: FinishInput) => void;
}) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [now, setNow] = useState(Date.now());
  const [finishing, setFinishing] = useState(false);
  const paused = active.pausedAt != null;
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const on = TOGGLES.filter((t) => active.toggles[t.key]);

  return (
    <div className="fm-active">
      <div className={`fm-status ${paused ? 'paused' : 'running'}`}>{paused ? `⏸ ${T('PAUSADO', 'PAUSED')}` : `⚔ ${T('FARMANDO', 'FARMING')}`}</div>
      <div className="fm-active-map">{active.mapName}</div>
      <div className="fm-clock" role="timer" aria-live="off">{formatStopwatch(activeElapsed(active, now))}</div>
      <div className="fm-active-char">
        {T('Personagem', 'Character')}: <b>{active.characterName}</b>
        {active.characterClass && <> · {T('Classe', 'Class')}: <b>{active.characterClass}</b></>}
        {active.characterLevel && <> · Level: <b>{active.characterLevel}</b></>}
      </div>
      <div className="fm-tags">
        <span>{active.partyMode === 'party' ? 'Party' : 'Solo'}</span>
        {on.map((t) => <span key={t.key}>{t[lang]}</span>)}
      </div>
      <div className="fm-actions">
        {paused ? <button type="button" className="mk-btn primary" onClick={onResume}>▶ {T('Retomar', 'Resume')}</button> : <button type="button" className="mk-btn" onClick={onPause}>⏸ {T('Pausar', 'Pause')}</button>}
        <button type="button" className="mk-btn primary" onClick={() => setFinishing(true)}>⏹ {T('Finalizar', 'Finish')}</button>
        <button type="button" className="mk-btn danger" onClick={() => { if (window.confirm(T('Cancelar esta sessão sem salvar? Os dados não serão registrados no histórico.', 'Cancel this session without saving? It will not be added to the history.'))) onCancel(); }}>{T('Cancelar farm', 'Cancel farm')}</button>
      </div>
      <p className="fm-keep">{T('O farm continua contando mesmo se você fechar esta página (fica salvo neste navegador).', 'The farm keeps counting even if you close this page (it is saved in this browser).')}</p>
      {finishing && <FinishModal onClose={() => setFinishing(false)} onSubmit={(f) => { setFinishing(false); onFinish(f); }} />}
    </div>
  );
}

function FinishModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (f: FinishInput) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [expFinal, setExpFinal] = useState(0);
  const [expFinalTotal, setExpFinalTotal] = useState(0);
  const [goldFinal, setGoldFinal] = useState(0);
  const [totalDrops, setTotalDrops] = useState('');
  const [drops, setDrops] = useState<DropEntry[]>([]);
  const upd = (id: string, p: Partial<DropEntry>) => setDrops((d) => d.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const named = drops.filter((d) => d.name.trim());
  // Without a typed total, the listed drops are the total.
  const total = totalDrops.trim() === '' ? named.reduce((a, d) => a + d.quantity, 0) : Math.max(0, Number.parseInt(totalDrops, 10) || 0);

  return (
    <Modal
      title={T('Finalizar farm', 'Finish farm')} onClose={onClose}
      footer={<><button type="button" className="mk-btn" onClick={onClose}>{T('Voltar', 'Back')}</button>
        <button type="button" className="mk-btn primary" onClick={() => onSubmit({ expFinal, expFinalTotal, goldFinal, totalDrops: total, drops: named.map((d) => ({ ...d, name: d.name.trim() })) })}>{T('FINALIZAR FARM', 'FINISH FARM')}</button></>}
    >
      <div className="fm-grid2">
        <DecimalField label={T('EXP final (%)', 'Final EXP (%)')} value={expFinal} onChange={setExpFinal} />
        <MoneyField label={T('EXP final total', 'Total final EXP')} value={expFinalTotal} onChange={setExpFinalTotal} />
        <MoneyField label={T('Gold final', 'Final gold')} value={goldFinal} onChange={setGoldFinal} />
        <label className="mk-field"><span>{T('Quantidade total de drops', 'Total drops')}</span>
          <input inputMode="numeric" value={totalDrops} placeholder={String(named.reduce((a, d) => a + d.quantity, 0))} onChange={(e) => setTotalDrops(e.target.value.replace(/\D/g, ''))} onFocus={(e) => e.target.select()} />
        </label>
      </div>
      <h4 className="fm-sub">{T('Drops individuais (opcional)', 'Individual drops (optional)')}</h4>
      {drops.length === 0 && <p className="fm-empty">{T('Nenhum drop individual registrado ainda.', 'No individual drops added yet.')}</p>}
      {drops.map((d) => (
        <div className="fm-drop" key={d.id}>
          <input placeholder={T('Item', 'Item')} value={d.name} maxLength={60} onChange={(e) => upd(d.id, { name: e.target.value })} />
          <select value={d.rarity} onChange={(e) => upd(d.id, { rarity: e.target.value as DropRarity })}>
            {RARITY_ORDER.map((r) => <option key={r} value={r}>{RARITY_NAME[r][lang]}</option>)}
          </select>
          <input className="fm-qty" type="number" min={1} value={d.quantity} onChange={(e) => upd(d.id, { quantity: Math.max(1, Math.floor(Number(e.target.value)) || 1) })} />
          <input inputMode="numeric" placeholder={T('Valor unid.', 'Unit value')} value={d.estimatedValue ? d.estimatedValue.toLocaleString('pt-BR') : ''} onChange={(e) => { const x = e.target.value.replace(/\D/g, ''); upd(d.id, { estimatedValue: x ? Number(x) : 0 }); }} />
          <button type="button" className="fm-x" title={T('Remover', 'Remove')} onClick={() => setDrops((l) => l.filter((x) => x.id !== d.id))}>✕</button>
        </div>
      ))}
      <button type="button" className="mk-btn sm fm-add" onClick={() => setDrops((l) => [...l, { id: newId(), name: '', quantity: 1, rarity: 'common', estimatedValue: 0 }])}>{T('+ Adicionar drop', '+ Add drop')}</button>
    </Modal>
  );
}

// The farm counter's other tabs: History, Maps (analysis + comparison), Goals and Charts.
import { useMemo, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import {
  RARITY_COLOR, RARITY_NAME, RARITY_ORDER, aggregateMap, formatCompact, formatDuration, formatGold, formatNum, formatPct, goalProgress, groupByMap, newId, sessionStats,
  type FarmGoal, type FarmSession, type GoalType, type MapAggregate,
} from '../../lib/farm/farm';
import { Modal, Report, Stat, pick } from './FarmShared';

type Props = { sessions: FarmSession[] };
const dateOf = (ms: number, lang: string) => new Date(ms).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' });

// --- History ----------------------------------------------------------------------

type SortKey = 'date' | 'map' | 'expH' | 'goldH' | 'valueH' | 'dropsH';

export function HistoryView({ sessions, onDelete }: Props & { onDelete: (id: string) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [sort, setSort] = useState<SortKey>('date');
  const [dir, setDir] = useState<1 | -1>(-1);
  const [fMap, setFMap] = useState('');
  const [fChar, setFChar] = useState('');
  const [fClass, setFClass] = useState('');
  const [fMode, setFMode] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const uniq = (f: (s: FarmSession) => string) => Array.from(new Set(sessions.map(f).filter(Boolean))).sort();
  const rows = useMemo(() => {
    const list = sessions
      .filter((s) => (!fMap || s.mapName === fMap) && (!fChar || s.characterName === fChar) && (!fClass || s.characterClass === fClass) && (!fMode || s.partyMode === fMode))
      .map((s) => ({ s, st: sessionStats(s) }));
    const val = (x: (typeof list)[number]) => (sort === 'date' ? x.s.startedAt : sort === 'expH' ? x.st.expPerHour : sort === 'goldH' ? x.st.goldPerHour : sort === 'valueH' ? x.st.valuePerHour : x.st.dropsPerHour);
    return list.sort((a, b) => (sort === 'map' ? a.s.mapName.localeCompare(b.s.mapName) * dir : (val(a) - val(b)) * dir));
  }, [sessions, sort, dir, fMap, fChar, fClass, fMode]);

  const th = (k: SortKey, label: string) => (
    <th><button type="button" className={`fm-sort ${sort === k ? 'on' : ''}`} onClick={() => { if (sort === k) setDir((d) => (d === 1 ? -1 : 1)); else { setSort(k); setDir(-1); } }}>{label}{sort === k ? (dir === 1 ? ' ▲' : ' ▼') : ''}</button></th>
  );
  const shown = sessions.find((s) => s.id === open) ?? null;

  if (!sessions.length) return <p className="fm-empty">{T('Nenhuma sessão registrada ainda. Inicie um farm na aba Farm.', 'No sessions yet. Start a farm in the Farm tab.')}</p>;
  const sel = (v: string, set: (x: string) => void, all: string, opts: string[]) => (
    <select value={v} onChange={(e) => set(e.target.value)}><option value="">{all}</option>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select>
  );
  return (
    <>
      <div className="fm-filters">
        {sel(fMap, setFMap, T('Todos os mapas', 'All maps'), uniq((s) => s.mapName))}
        {sel(fChar, setFChar, T('Todos os personagens', 'All characters'), uniq((s) => s.characterName))}
        {sel(fClass, setFClass, T('Todas as classes', 'All classes'), uniq((s) => s.characterClass))}
        <select value={fMode} onChange={(e) => setFMode(e.target.value)}><option value="">{T('Solo e Party', 'Solo and Party')}</option><option value="solo">Solo</option><option value="party">Party</option></select>
      </div>
      <div className="fm-scroll">
        <table className="fm-table fm-hist">
          <thead><tr>{th('date', T('Data', 'Date'))}{th('map', T('Mapa', 'Map'))}<th>{T('Personagem', 'Character')}</th><th>{T('Duração', 'Duration')}</th>{th('expH', 'EXP/h')}{th('goldH', 'Gold/h')}{th('valueH', T('Valor/h', 'Value/h'))}{th('dropsH', 'Drops/h')}<th /></tr></thead>
          <tbody>
            {rows.map(({ s, st }) => (
              <tr key={s.id} onClick={() => setOpen(s.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(s.id)}>
                <td>{dateOf(s.startedAt, lang)}</td><td>{s.mapName}</td><td>{s.characterName}</td><td>{formatDuration(st.durationMs)}</td>
                <td>{formatPct(st.expPerHour)}</td><td>{formatCompact(st.goldPerHour)}</td><td>{formatCompact(st.valuePerHour)}</td><td>{formatNum(st.dropsPerHour, 1)}</td>
                <td><button type="button" className="fm-x" title={T('Excluir sessão', 'Delete session')} onClick={(e) => { e.stopPropagation(); if (window.confirm(T('Excluir esta sessão do histórico? Essa ação não pode ser desfeita.', 'Delete this session from the history? This cannot be undone.'))) onDelete(s.id); }}>🗑</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="fm-empty">{T('Nenhuma sessão com esses filtros.', 'No sessions match these filters.')}</p>}
      {shown && <Modal title={T('Relatório da sessão', 'Session report')} onClose={() => setOpen(null)}><Report session={shown} lang={lang} /></Modal>}
    </>
  );
}

// --- Maps: one map's numbers + side-by-side comparison ----------------------------------

export function MapsView({ sessions }: Props) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const byMap = useMemo(() => groupByMap(sessions), [sessions]);
  const names = useMemo(() => Array.from(byMap.keys()).sort(), [byMap]);
  const [map, setMap] = useState('');
  const [skip, setSkip] = useState<Set<string>>(new Set());

  if (!names.length) return <p className="fm-empty">{T('Registre ao menos uma sessão para ver as estatísticas do mapa.', 'Record at least one session to see map statistics.')}</p>;
  const cur = names.includes(map) ? map : names[0];
  const agg = aggregateMap(byMap.get(cur)!)!;
  const compared = names.filter((n) => !skip.has(n)).map((n) => aggregateMap(byMap.get(n)!)!);

  const rows: { label: string; get: (a: MapAggregate) => number; fmt: (v: number) => string }[] = [
    { label: 'EXP/h', get: (a) => a.avgExpPerHour, fmt: (v) => formatPct(v) },
    { label: 'Gold/h', get: (a) => a.avgGoldPerHour, fmt: formatCompact },
    { label: T('Valor/h', 'Value/h'), get: (a) => a.avgValuePerHour, fmt: formatCompact },
    { label: 'Drops/h', get: (a) => a.avgDropsPerHour, fmt: (v) => formatNum(v, 1) },
  ];

  const mini = (title: string, s: FarmSession | null) => {
    if (!s) return null;
    const st = sessionStats(s);
    return <div className="fm-mini"><b>{title}</b><span>{dateOf(s.startedAt, lang)} · {formatDuration(st.durationMs)}</span><span>{formatCompact(st.goldPerHour)} gold/h · {formatCompact(st.valuePerHour)} {T('valor/h', 'value/h')}</span></div>;
  };

  return (
    <>
      <h2 className="mk-h2">{T('Análise de mapa', 'Map analysis')}</h2>
      <label className="mk-field fm-pick"><span>{T('Selecione um mapa', 'Pick a map')}</span>
        <select value={cur} onChange={(e) => setMap(e.target.value)}>{names.map((n) => <option key={n} value={n}>{n}</option>)}</select>
      </label>
      <div className="fm-stats">
        <Stat label={T('Total de sessões', 'Sessions')} value={agg.sessionCount} />
        <Stat label={T('Tempo total de farm', 'Total farm time')} value={formatDuration(agg.totalFarmingMs)} />
        <Stat label={T('EXP/hora (média)', 'EXP/hour (avg)')} value={formatPct(agg.avgExpPerHour)} tone="purple" />
        <Stat label={T('Gold/hora (média)', 'Gold/hour (avg)')} value={formatGold(agg.avgGoldPerHour)} tone="gold" />
        <Stat label={T('Valor estimado/hora (média)', 'Est. value/hour (avg)')} value={formatGold(agg.avgValuePerHour)} tone="green" />
        <Stat label={T('Drops/hora (média)', 'Drops/hour (avg)')} value={formatNum(agg.avgDropsPerHour, 1)} />
      </div>
      {agg.sessionCount < 3 && <p className="fm-hint">{T('Poucas sessões registradas: os números mudam conforme você farma mais.', 'Few sessions recorded: the numbers will change as you farm more.')}</p>}
      {(agg.best || agg.worst) && <div className="fm-minis">{mini(T('MELHOR SESSÃO', 'BEST SESSION'), agg.best)}{mini(T('PIOR SESSÃO', 'WORST SESSION'), agg.worst)}</div>}

      <h2 className="mk-h2 fm-mt">{T('Comparar mapas', 'Compare maps')}</h2>
      {names.length < 2 ? <p className="fm-empty">{T('Registre sessões em pelo menos dois mapas diferentes para compará-los.', 'Record sessions on at least two different maps to compare them.')}</p> : (
        <>
          <p className="fm-hint">{T('Comparação baseada só nas sessões que você registrou: não é a taxa de drop real do mapa.', 'Based only on the sessions you recorded: it is not the real drop rate of the map.')}</p>
          <div className="fm-checks">
            {names.map((n) => (
              <label key={n}><input type="checkbox" checked={!skip.has(n)} onChange={() => setSkip((p) => { const x = new Set(p); if (x.has(n)) x.delete(n); else x.add(n); return x; })} />{n}</label>
            ))}
          </div>
          {compared.length > 0 && (
            <div className="fm-scroll">
              <table className="fm-table fm-cmp">
                <thead><tr><th />{compared.map((a) => <th key={a.mapName}>{a.mapName}<small>{a.sessionCount} {T('sessões', 'sessions')}</small></th>)}</tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const top = Math.max(...compared.map(r.get));
                    return <tr key={r.label}><th>{r.label}</th>{compared.map((a) => <td key={a.mapName} className={compared.length > 1 && r.get(a) === top && top > 0 ? 'best' : ''}>{r.fmt(r.get(a))}</td>)}</tr>;
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}

// --- Goals ------------------------------------------------------------------

export function GoalsView({ sessions, goals, onSave, onDelete }: Props & { goals: FarmGoal[]; onSave: (g: FarmGoal) => void; onDelete: (id: string) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [adding, setAdding] = useState(false);
  const unit = (t: GoalType) => (t === 'gold' ? 'gold' : t === 'exp' ? '% EXP' : 'h');
  const val = (t: GoalType, v: number) => (t === 'gold' ? formatGold(v) : t === 'exp' ? formatPct(v) : formatNum(v, 1));
  const hours = (h: number) => formatDuration(h * 3_600_000);

  return (
    <>
      <div className="fm-row"><h2 className="mk-h2">{T('Metas de farm', 'Farm goals')}</h2><button type="button" className="mk-btn primary sm" onClick={() => setAdding(true)}>{T('+ Nova meta', '+ New goal')}</button></div>
      {goals.length === 0 && <p className="fm-empty">{T('Nenhuma meta criada ainda.', 'No goals yet.')}</p>}
      <div className="fm-goals">
        {goals.map((g) => {
          const p = goalProgress(g, sessions);
          return (
            <article key={g.id} className={`sr-card fm-goal ${p.done ? 'done' : ''}`}>
              <div className="fm-row">
                <b>{g.label || (g.type === 'gold' ? 'Gold' : g.type === 'exp' ? 'EXP' : T('Tempo de farm', 'Farm time'))}</b>
                <button type="button" className="fm-x" title={T('Excluir meta', 'Delete goal')} onClick={() => onDelete(g.id)}>🗑</button>
              </div>
              <div className="fm-sub2">{[g.mapFilter, g.characterFilter].filter(Boolean).join(' · ') || T('Todos os mapas e personagens', 'All maps and characters')}</div>
              <div className="fm-bar" role="progressbar" aria-valuenow={Math.round(p.pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${p.pct}%` }} /></div>
              <div className="fm-goal-n">{val(g.type, p.current)} / {val(g.type, g.target)} {unit(g.type)} <b>({p.pct.toFixed(0)}%)</b></div>
              <div className="fm-sub2">{p.done ? T('Meta concluída! 🎉', 'Goal reached! 🎉') : p.remainingHours == null ? T('Ainda sem dados suficientes para estimar', 'Not enough data to estimate yet') : `${T('Tempo estimado restante', 'Estimated time left')}: ${hours(p.remainingHours)}`}</div>
            </article>
          );
        })}
      </div>
      {adding && <GoalModal sessions={sessions} onClose={() => setAdding(false)} onSave={(g) => { onSave(g); setAdding(false); }} />}
    </>
  );
}

function GoalModal({ sessions, onClose, onSave }: Props & { onClose: () => void; onSave: (g: FarmGoal) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [type, setType] = useState<GoalType>('gold');
  const [target, setTarget] = useState('1000000');
  const [label, setLabel] = useState('');
  const [map, setMap] = useState('');
  const [char, setChar] = useState('');
  const maps = Array.from(new Set(sessions.map((s) => s.mapName))).sort();
  const chars = Array.from(new Set(sessions.map((s) => s.characterName))).sort();
  const n = Number(target.replace(',', '.'));
  const ok = Number.isFinite(n) && n > 0;
  return (
    <Modal title={T('Nova meta', 'New goal')} onClose={onClose}
      footer={<><button type="button" className="mk-btn" onClick={onClose}>{T('Cancelar', 'Cancel')}</button>
        <button type="button" className="mk-btn primary" disabled={!ok} onClick={() => onSave({ id: newId(), type, target: n, label: label.trim(), mapFilter: map || null, characterFilter: char || null, createdAt: Date.now() })}>{T('Salvar meta', 'Save goal')}</button></>}>
      <label className="mk-field"><span>{T('Tipo de meta', 'Goal type')}</span>
        <select value={type} onChange={(e) => setType(e.target.value as GoalType)}><option value="gold">Gold</option><option value="exp">EXP (%)</option><option value="time">{T('Tempo de farm (horas)', 'Farm time (hours)')}</option></select></label>
      <label className="mk-field"><span>{T('Nome da meta', 'Goal name')}</span><input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} /></label>
      <label className="mk-field"><span>{T('Objetivo', 'Target')}</span><input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, ''))} /></label>
      <label className="mk-field"><span>{T('Restringir ao mapa', 'Only this map')}</span>
        <select value={map} onChange={(e) => setMap(e.target.value)}><option value="">{T('Todos os mapas', 'All maps')}</option>{maps.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
      <label className="mk-field"><span>{T('Restringir ao personagem', 'Only this character')}</span>
        <select value={char} onChange={(e) => setChar(e.target.value)}><option value="">{T('Todos os personagens', 'All characters')}</option>{chars.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
    </Modal>
  );
}

// --- Charts -------------------------------------------------------------------

const RANGES = [{ id: 7, pt: '7 dias', en: '7 days' }, { id: 30, pt: '30 dias', en: '30 days' }, { id: 90, pt: '90 dias', en: '90 days' }, { id: 0, pt: 'Todo o período', en: 'All time' }];

function Bars({ title, items, fmt, color = 'var(--gold)' }: { title: string; items: { label: string; value: number }[]; fmt: (v: number) => string; color?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <section className="sr-card fm-chart">
      <h3>{title}</h3>
      <div className="fm-bars">
        {items.map((i, k) => (
          <div className="fm-barrow" key={`${i.label}-${k}`} title={`${i.label}: ${fmt(i.value)}`}>
            <span className="fm-bl">{i.label}</span>
            <span className="fm-bt"><i style={{ width: `${Math.max(2, (Math.max(i.value, 0) / max) * 100)}%`, background: color }} /></span>
            <span className="fm-bv">{fmt(i.value)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ChartsView({ sessions }: Props) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [range, setRange] = useState(30);
  const list = useMemo(() => {
    const from = range ? Date.now() - range * 86_400_000 : 0;
    return sessions.filter((s) => s.startedAt >= from).sort((a, b) => a.startedAt - b.startedAt);
  }, [sessions, range]);

  const stats = list.map((s) => ({ s, st: sessionStats(s), label: new Date(s.startedAt).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-GB', { day: '2-digit', month: '2-digit' }) }));
  const per = (f: (x: (typeof stats)[number]) => number) => stats.map((x) => ({ label: `${x.label} ${x.s.mapName}`, value: f(x) }));
  const timeByMap = Array.from(groupByMap(list)).map(([label, l]) => ({ label, value: l.reduce((a, s) => a + s.durationMs, 0) / 3_600_000 })).sort((a, b) => b.value - a.value);
  let g = 0, v = 0;
  const accGold = stats.map((x) => ({ label: x.label, value: (g += x.st.goldGained) }));
  const accValue = stats.map((x) => ({ label: x.label, value: (v += x.st.estimatedValue) }));
  const rarity = RARITY_ORDER.map((r) => ({ r, value: list.reduce((a, s) => a + sessionStats(s).rarityCounts[r], 0) })).filter((x) => x.value > 0);

  return (
    <>
      <div className="fm-ranges" role="group">
        {RANGES.map((r) => <button key={r.id} type="button" className={range === r.id ? 'on' : ''} onClick={() => setRange(r.id)}>{r[lang]}</button>)}
      </div>
      {list.length === 0 ? <p className="fm-empty">{T('Sem dados no período selecionado.', 'No data in the selected period.')}</p> : (
        <div className="fm-charts">
          <Bars title={T('EXP/hora por sessão', 'EXP/hour per session')} items={per((x) => x.st.expPerHour)} fmt={(n) => formatPct(n)} color="#b06be0" />
          <Bars title={T('Gold/hora por sessão', 'Gold/hour per session')} items={per((x) => x.st.goldPerHour)} fmt={formatCompact} />
          <Bars title={T('Valor estimado/hora por sessão', 'Estimated value/hour per session')} items={per((x) => x.st.valuePerHour)} fmt={formatCompact} color="#4caf6a" />
          <Bars title={T('Drops/hora por sessão', 'Drops/hour per session')} items={per((x) => x.st.dropsPerHour)} fmt={(n) => formatNum(n, 1)} color="#4a9fe0" />
          <Bars title={T('Tempo de farm por mapa (horas)', 'Farm time per map (hours)')} items={timeByMap} fmt={(n) => formatNum(n, 1)} />
          <Bars title={T('Gold acumulado', 'Cumulative gold')} items={accGold} fmt={formatCompact} />
          <Bars title={T('Valor acumulado dos drops', 'Cumulative drop value')} items={accValue} fmt={formatCompact} color="#4caf6a" />
          {rarity.length > 0 && (
            <section className="sr-card fm-chart">
              <h3>{T('Distribuição de raridades', 'Rarity distribution')}</h3>
              <div className="fm-badges">{rarity.map((x) => <span key={x.r} className="fm-badge" style={{ borderColor: RARITY_COLOR[x.r], color: RARITY_COLOR[x.r] }}>{RARITY_NAME[x.r][lang]}: {x.value}</span>)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

// Farm counter: time your farms, see the report, and compare maps, characters and goals.
// Same tool as the farm calculator of the PristonZONE Overlay; the data stays in this browser.
import { useEffect, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import {
  FARM_KEY, finishFarm, loadFarm, parseFarmData, pauseFarm, resumeFarm, saveFarm, startFarm, type FarmData, type FarmGoal, type FarmSession, type FarmSetup, type FinishInput,
} from '../../lib/farm/farm';
import { ActiveView, StartForm } from './FarmSession';
import { ChartsView, GoalsView, HistoryView, MapsView } from './FarmViews';
import { Modal, Report, pick } from './FarmShared';

const TABS = [
  { id: 'farm', pt: '⚔ Farm', en: '⚔ Farm' },
  { id: 'history', pt: '📋 Histórico', en: '📋 History' },
  { id: 'maps', pt: '🗺 Mapas', en: '🗺 Maps' },
  { id: 'goals', pt: '🎯 Metas', en: '🎯 Goals' },
  { id: 'charts', pt: '📊 Gráficos', en: '📊 Charts' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function FarmCounter() {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => pick(lang, pt, en);
  const [tab, setTab] = useState<TabId>('farm');
  const [data, setData] = useState<FarmData>(loadFarm);
  const [justDone, setJustDone] = useState<FarmSession | null>(null);

  const update = (next: FarmData) => { setData(next); saveFarm(next); };

  // Another tab of the browser changed the farm (e.g. paused it): follow it.
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === FARM_KEY) setData(parseFarmData(e.newValue)); };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const onFinish = (f: FinishInput) => {
    const { data: next, session } = finishFarm(data, f);
    update(next);
    setJustDone(session);
  };
  const lastSession = data.sessions[0] ?? null;

  return (
    <div className="fm">
      <h1 className="mk-h1">⚔ {T('Contador de Farm', 'Farm Counter')}</h1>
      <p className="fm-intro">{T('Marque o tempo do seu farm e veja quanto EXP, gold e drops você faz por hora em cada mapa. Os dados ficam salvos só neste navegador.', 'Time your farm and see how much EXP, gold and drops you make per hour on each map. The data is saved only in this browser.')}</p>

      <nav className="qt-tabs fm-tabs" role="tablist">
        {TABS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} className={tab === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>{x[lang]}{x.id === 'farm' && data.active ? ' ●' : ''}</button>)}
      </nav>

      {tab === 'farm' && (data.active
        ? <ActiveView active={data.active} onPause={() => update(pauseFarm(data))} onResume={() => update(resumeFarm(data))} onCancel={() => update({ ...data, active: null })} onFinish={onFinish} />
        : <StartForm last={lastSession} onStart={(s: FarmSetup) => update(startFarm(data, s))} />)}
      {tab === 'history' && <HistoryView sessions={data.sessions} onDelete={(id) => update({ ...data, sessions: data.sessions.filter((s) => s.id !== id) })} />}
      {tab === 'maps' && <MapsView sessions={data.sessions} />}
      {tab === 'goals' && <GoalsView sessions={data.sessions} goals={data.goals} onSave={(g: FarmGoal) => update({ ...data, goals: [g, ...data.goals] })} onDelete={(id) => update({ ...data, goals: data.goals.filter((g) => g.id !== id) })} />}
      {tab === 'charts' && <ChartsView sessions={data.sessions} />}

      {justDone && <Modal title={T('Relatório da sessão', 'Session report')} onClose={() => setJustDone(null)} footer={<button type="button" className="mk-btn primary" onClick={() => setJustDone(null)}>{T('Fechar', 'Close')}</button>}><Report session={justDone} lang={lang} /></Modal>}
    </div>
  );
}

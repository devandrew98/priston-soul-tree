// "Adjust the timer": move one timer ahead of / behind the official time by some seconds.
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { HelpTip } from './HelpTip';
import { MAX_OFFSET, loadOffset, saveOffset, shiftNow, type TimerKey } from '../lib/timerOffset';

/** The page clock (ticks every second) already shifted by this timer's adjustment. */
export function useTimerClock(key: TimerKey) {
  const [tick, setTick] = useState(() => new Date());
  const [offset, setOffsetState] = useState(() => loadOffset(key));
  useEffect(() => {
    const id = setInterval(() => setTick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const setOffset = (v: number) => {
    const n = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, Math.round(v)));
    setOffsetState(n);
    saveOffset(key, n);
    setTick(new Date());
  };
  const now = useMemo(() => shiftNow(tick, offset), [tick, offset]);
  return { now, offset, setOffset };
}

export function TimerOffsetControl({ offset, setOffset }: { offset: number; setOffset: (v: number) => void }) {
  const { lang } = useI18n();
  const T = (pt: string, en: string) => (lang === 'pt' ? pt : en);
  const seconds = Math.abs(offset);
  const ahead = offset >= 0;
  return (
    <div className={`to ${offset ? 'on' : ''}`}>
      <span className="to-lbl">⏱ {T('Ajuste', 'Adjust')}</span>
      <HelpTip text={T(
        'O horário do servidor do jogo nem sempre está perfeitamente sincronizado com o horário global, podendo apresentar pequenas variações de alguns segundos ao longo do tempo. Por isso, disponibilizamos a opção de ajuste manual do tempo, permitindo adiantar ou atrasar o temporizador, caso necessário, para sincronizá-lo com o horário real dos eventos dentro do jogo e garantir maior precisão.',
        'The game server time is not always perfectly in sync with global time, and can drift by a few seconds over time. That is why we offer a manual time adjustment, letting you move the timer ahead or behind when needed, to sync it with the real time of the events in the game and keep it accurate.',
      )} />
      <select value={ahead ? 'ahead' : 'behind'} aria-label={T('Direção do ajuste', 'Adjustment direction')} onChange={(e) => setOffset((e.target.value === 'ahead' ? 1 : -1) * seconds)}>
        <option value="ahead">{T('Adiantar', 'Ahead')}</option>
        <option value="behind">{T('Atrasar', 'Behind')}</option>
      </select>
      <input
        inputMode="numeric" aria-label={T('Segundos', 'Seconds')} value={String(seconds)}
        onChange={(e) => setOffset((ahead ? 1 : -1) * Math.min(MAX_OFFSET, Number(e.target.value.replace(/\D/g, '') || 0)))}
        onFocus={(e) => e.target.select()}
      />
      <span className="to-unit">s</span>
      {offset !== 0 && <button type="button" className="to-reset" onClick={() => setOffset(0)}>{T('Zerar', 'Reset')}</button>}
    </div>
  );
}

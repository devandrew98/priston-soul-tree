// Volume of the spoken alerts, shown on Timer Boss and Timer Fury (one setting for both).
import { useState } from 'react';
import { getVolume, setVolume, speak } from '../lib/alert';
import { useI18n } from '../lib/i18n';

export function AlertVolume() {
  const { t, lang } = useI18n();
  const [vol, setVol] = useState(getVolume);

  const change = (v: number) => { setVol(v); setVolume(v); };
  const test = () => {
    window.speechSynthesis?.cancel(); // do not pile up samples when clicked several times
    speak(t('tb.volume.sample'), lang);
  };

  return (
    <span className="tb-volume">
      <label className="tb-volume-lbl">
        <span>{vol === 0 ? '🔇' : vol < 50 ? '🔉' : '🔊'} {t('tb.volume')}</span>
        <input type="range" min={0} max={100} step={5} value={vol} onChange={(e) => change(Number(e.target.value))} aria-valuetext={`${vol}%`} />
        <b>{vol}%</b>
      </label>
      <button type="button" className="btn sm" onClick={test} disabled={vol === 0}>{t('tb.volume.test')}</button>
    </span>
  );
}

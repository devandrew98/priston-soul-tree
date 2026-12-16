import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { detectTz, fmtCountdown, fmtSince, localTime, nextOccurrence, tzOffsetLabel } from '../lib/bosses';
import { VENGEFUL_SLOTS, buildVengefulEvents, formatUtcMin, speechMap } from '../lib/vengeful';
import { speak } from '../lib/alert';
import { AlertVolume } from './AlertVolume';
import { useI18n } from '../lib/i18n';
import { TimerOffsetControl, useTimerClock } from './TimerOffset';

const IMMINENT = 120; // <= 2 min → pulse
const TONE = '#c9a24a';
const tone = { ['--tone']: TONE } as CSSProperties;
const ALERT_MINS = [10, 5, 2];

export function TimerVengeful() {
  const { t, lang } = useI18n();
  const { now, offset: adjust, setOffset: setAdjust } = useTimerClock('vengeful');

  const tz = useMemo(detectTz, []);
  const offset = tzOffsetLabel(tz);
  const events = useMemo(() => buildVengefulEvents(now, 6), [now]);
  const spawned = events.filter((e) => e.state === 'spawned');
  const upcoming = events.filter((e) => e.state === 'upcoming');
  const hero = upcoming[0];
  const rest = upcoming.slice(1);
  const nextMin = hero?.slot.utcMin;

  const [audioOn, setAudioOn] = useState(() => localStorage.getItem('tv-audio') === '1');
  const [alertMins, setAlertMins] = useState<Record<number, boolean>>(() => {
    try {
      return { 10: true, 5: true, 2: true, ...JSON.parse(localStorage.getItem('tv-alertmins') || '{}') };
    } catch {
      return { 10: true, 5: true, 2: true };
    }
  });
  const announced = useRef<Set<string>>(new Set());
  const prevSec = useRef<Map<string, number>>(new Map());

  // The voice speaks exactly when a countdown crosses each chosen minute mark (downward).
  useEffect(() => {
    const seen = new Set<string>();
    for (const ev of events) {
      if (ev.state !== 'upcoming') continue;
      const evKey = String(ev.when.getTime());
      seen.add(evKey);
      const prev = prevSec.current.get(evKey);
      prevSec.current.set(evKey, ev.sec);
      // Time is tracked even when muted, so turning the audio on never speaks retroactively.
      if (!audioOn || prev === undefined) continue;
      for (const m of ALERT_MINS) {
        if (!alertMins[m]) continue;
        if (prev > m * 60 && ev.sec <= m * 60) {
          const key = `${evKey}-${m}`;
          if (!announced.current.has(key)) {
            announced.current.add(key);
            speak(t('tv.alert.one', { map: speechMap(ev.slot.map, lang), min: m }), lang);
          }
        }
      }
    }
    for (const k of prevSec.current.keys()) if (!seen.has(k)) prevSec.current.delete(k);
    if (announced.current.size > 240) {
      const cutoff = now.getTime() - 3600000;
      for (const k of announced.current) if (Number(k.split('-')[0]) < cutoff) announced.current.delete(k);
    }
  }, [events, audioOn, alertMins, lang, now, t]);

  const toggleAlertMin = (n: number) =>
    setAlertMins((prev) => {
      const nx = { ...prev, [n]: !prev[n] };
      localStorage.setItem('tv-alertmins', JSON.stringify(nx));
      return nx;
    });
  const toggleAudio = () => {
    const nx = !audioOn;
    setAudioOn(nx);
    localStorage.setItem('tv-audio', nx ? '1' : '0');
    if (nx) {
      try {
        window.speechSynthesis?.getVoices();
      } catch {
        /* ignore */
      }
      speak(t('tb.audio.enabled'), lang);
    } else {
      window.speechSynthesis?.cancel();
    }
  };

  return (
    <div className="tb">
      <header className="tb-head">
        <h1 className="tb-h1">{t('tv.title')}</h1>
        <p className="tb-sub">{t('tv.subtitle')}</p>
      </header>

      <div className="tb-controls">
        <TimerOffsetControl offset={adjust} setOffset={setAdjust} />
        <div className="tb-audio-wrap">
          <button className={`btn sm tb-audio ${audioOn ? 'on' : ''}`} onClick={toggleAudio} title={t('tb.audio.hint')}>
            {t('tb.audio.label')} {audioOn ? '✓' : ''}
          </button>
          {audioOn && (
            <span className="tb-audio-times">
              <span className="tb-audio-times-lbl">{t('tb.audio.times')}</span>
              {ALERT_MINS.map((n) => (
                <label key={n} className={`tb-chk ${alertMins[n] ? 'on' : ''}`}>
                  <input type="checkbox" checked={!!alertMins[n]} onChange={() => toggleAlertMin(n)} /> {n} min
                </label>
              ))}
            </span>
          )}
          {audioOn && <AlertVolume />}
        </div>
      </div>

      {spawned.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2 spawn">⚔ {t('tv.justspawned')}</h2>
          <div className="tb-next-grid slim">
            {spawned.map((ev) => (
              <div className="tb-next-card slim spawned" key={ev.when.getTime()} style={tone}>
                <div className="tb-next-names slim">{ev.slot.map}</div>
                <div className="tb-next-count slim spawn">{t('tf.spawnedago', { t: fmtSince(ev.sec) })}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {hero && (
        <section className={`tb-hero ${hero.sec <= IMMINENT ? 'imminent' : ''}`} style={tone}>
          <div className="tb-hero-time">
            <span className="tb-hero-label">{t('tv.nextone')}</span>
            <span className="tb-hero-hhmm">{fmtCountdown(hero.sec)}</span>
          </div>
          <div className="tb-hero-bosses">
            <div className="tb-hero-boss">
              <div className="tb-hero-binfo">
                <strong>{hero.slot.map}</strong>
                <span>{formatUtcMin(hero.slot.utcMin)} GMT · {localTime(hero.when, tz)} {offset && `(${offset})`}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2">⏳ {t('tf.next')}</h2>
          <div className="tb-next-grid slim">
            {rest.map((ev, i) => (
              <div className="tb-next-card slim" key={ev.when.getTime()} style={{ ...tone, animationDelay: `${i * 45}ms` }}>
                <div className="tb-next-names slim">{ev.slot.map}</div>
                <div className="tb-next-count slim">{t('tb.in', { t: fmtCountdown(ev.sec) })}</div>
                <div className="tv-at">{formatUtcMin(ev.slot.utcMin)} GMT · {localTime(ev.when, tz)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="tb-section">
        <h2 className="tb-h2">🗓 {t('tv.all')}</h2>
        <div className="tv-table-wrap">
          <table className="tv-table">
            <thead>
              <tr><th>GMT 0</th><th>{t('tv.local')} {offset && `(${offset})`}</th><th>{t('tv.map')}</th></tr>
            </thead>
            <tbody>
              {VENGEFUL_SLOTS.map((s, i) => (
                <tr key={`${s.utcMin}-${i}`} className={s.utcMin === nextMin ? 'next' : ''}>
                  <td>{formatUtcMin(s.utcMin)}</td>
                  <td>{localTime(nextOccurrence(s.utcMin, now), tz)}</td>
                  <td>{s.map}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tv-note">{t('tv.note')}</p>
      </section>
    </div>
  );
}

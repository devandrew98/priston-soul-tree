import { useMemo, type CSSProperties } from 'react';
import { detectTz, fmtCountdown, fmtSince, localTime, nextOccurrence, tzOffsetLabel } from '../lib/bosses';
import { VENGEFUL_SLOTS, buildVengefulEvents, formatUtcMin } from '../lib/vengeful';
import { useI18n } from '../lib/i18n';
import { TimerOffsetControl, useTimerClock } from './TimerOffset';

const IMMINENT = 120; // <= 2 min → pulse
const TONE = '#c9a24a';
const tone = { ['--tone']: TONE } as CSSProperties;

export function TimerVengeful() {
  const { t } = useI18n();
  const { now, offset: adjust, setOffset: setAdjust } = useTimerClock('vengeful');

  const tz = useMemo(detectTz, []);
  const offset = tzOffsetLabel(tz);
  const events = useMemo(() => buildVengefulEvents(now, 6), [now]);
  const spawned = events.filter((e) => e.state === 'spawned');
  const upcoming = events.filter((e) => e.state === 'upcoming');
  const hero = upcoming[0];
  const rest = upcoming.slice(1);
  const nextMin = hero?.slot.utcMin;

  return (
    <div className="tb">
      <header className="tb-head">
        <h1 className="tb-h1">{t('tv.title')}</h1>
        <p className="tb-sub">{t('tv.subtitle')}</p>
      </header>

      <div className="tb-controls">
        <TimerOffsetControl offset={adjust} setOffset={setAdjust} />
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

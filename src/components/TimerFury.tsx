import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { fmtCountdown, fmtSince } from '../lib/bosses';
import { FURY_LEVELS, buildFuryEvents, nextForLevel } from '../lib/fury';
import { useI18n } from '../lib/i18n';
import { TimerOffsetControl, useTimerClock } from './TimerOffset';
import { speak } from '../lib/alert';
import { AlertVolume } from './AlertVolume';

const IMMINENT = 120; // <= 2 min → pulse
const ALERT_MINS = [10, 5, 2];

const pad = (n: number) => String(n).padStart(2, '0');
const tone = (color: string) => ({ ['--tone']: color } as CSSProperties);

// Transparent Fury portrait with a per-level coloured 3D glow.
function FuryImg({ src, tone: color, size }: { src: string; tone: string; size: 'xl' | 'md' }) {
  return (
    <span className={`tb-portrait ${size}`} style={tone(color)}>
      <img src={src} alt="Fury" loading="lazy" />
    </span>
  );
}

export function TimerFury() {
  const { t, lang } = useI18n();
  const { now, offset, setOffset } = useTimerClock('fury');
  const [audioOn, setAudioOn] = useState(() => localStorage.getItem('tf-audio') === '1');
  const [alertMins, setAlertMins] = useState<Record<number, boolean>>(() => {
    try {
      return { 10: true, 5: true, 2: true, ...JSON.parse(localStorage.getItem('tf-alertmins') || '{}') };
    } catch {
      return { 10: true, 5: true, 2: true };
    }
  });

  const announced = useRef<Set<string>>(new Set());
  const prevSec = useRef<Map<string, number>>(new Map());

  const events = useMemo(() => buildFuryEvents(now), [now]);
  const spawned = events.filter((e) => e.state === 'spawned');
  const upcoming = events.filter((e) => e.state === 'upcoming');
  const hero = upcoming[0];
  const rest = upcoming.slice(1);

  // Voice alerts fire exactly when the countdown crosses each selected minute
  // mark (downward), not anywhere inside a window — so 2 min alerts at 2:00.
  useEffect(() => {
    const seen = new Set<string>();
    for (const ev of events) {
      if (ev.state !== 'upcoming') continue;
      const evKey = `${ev.level.id}-${ev.when.getTime()}`;
      seen.add(evKey);
      const prev = prevSec.current.get(evKey);
      prevSec.current.set(evKey, ev.sec);
      // Track time even when muted, so re-enabling audio never fires retroactively.
      if (!audioOn || prev === undefined) continue;
      for (const T of ALERT_MINS) {
        if (!alertMins[T]) continue;
        const th = T * 60;
        if (prev > th && ev.sec <= th) {
          const key = `${evKey}-${T}`;
          if (!announced.current.has(key)) {
            announced.current.add(key);
            speak(t('tf.alert.one', { name: ev.level.speech[lang], min: T }), lang);
          }
        }
      }
    }
    for (const k of prevSec.current.keys()) if (!seen.has(k)) prevSec.current.delete(k);
    if (announced.current.size > 240) {
      const cutoff = now.getTime() - 3600000;
      for (const k of announced.current) {
        const parts = k.split('-');
        if (Number(parts[parts.length - 2]) < cutoff) announced.current.delete(k);
      }
    }
  }, [events, audioOn, alertMins, lang, now, t]);

  const toggleAlertMin = (n: number) =>
    setAlertMins((prev) => {
      const nx = { ...prev, [n]: !prev[n] };
      localStorage.setItem('tf-alertmins', JSON.stringify(nx));
      return nx;
    });
  const toggleAudio = () => {
    const nx = !audioOn;
    setAudioOn(nx);
    localStorage.setItem('tf-audio', nx ? '1' : '0');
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
      {/* header */}
      <header className="tb-head">
        <h1 className="tb-h1">{t('tf.title')}</h1>
        <p className="tb-sub">{t('tf.subtitle')}</p>
      </header>

      {/* controls */}
      <div className="tb-controls">
        <TimerOffsetControl offset={offset} setOffset={setOffset} />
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

      {/* just appeared (kept ~3 min) */}
      {spawned.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2 spawn">🔥 {t('tf.justspawned')}</h2>
          <div className="tb-next-grid slim">
            {spawned.map((ev) => (
              <div className="tb-next-card slim spawned" key={ev.level.id} style={tone(ev.level.tone)}>
                <div className="tb-next-names slim">{ev.level.name}</div>
                <div className="tb-next-count slim spawn">{t('tf.spawnedago', { t: fmtSince(ev.sec) })}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* hero: next fury overall (countdown only) */}
      {hero && (
        <section className={`tb-hero ${hero.sec <= IMMINENT ? 'imminent' : ''}`} style={tone(hero.level.tone)}>
          <div className="tb-hero-time">
            <span className="tb-hero-label">{t('tf.nextone')}</span>
            <span className="tb-hero-hhmm">{fmtCountdown(hero.sec)}</span>
          </div>
          <div className="tb-hero-bosses">
            <div className="tb-hero-boss">
              <FuryImg src={hero.level.img} tone={hero.level.tone} size="xl" />
              <div className="tb-hero-binfo">
                <strong>{hero.level.name}</strong>
                <span>
                  {t('tf.times')}: {hero.level.hours.map((h) => `${pad(h)}h`).join(' · ')}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* coming up (name + countdown only) */}
      {rest.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2">⏳ {t('tf.next')}</h2>
          <div className="tb-next-grid slim">
            {rest.map((ev, i) => (
              <div
                className={`tb-next-card slim ${ev.sec <= IMMINENT ? 'imminent' : ''}`}
                key={ev.level.id}
                style={{ ...tone(ev.level.tone), animationDelay: `${i * 45}ms` }}
              >
                <div className="tb-next-names slim">{ev.level.name}</div>
                <div className="tb-next-count slim">{t('tb.in', { t: fmtCountdown(ev.sec) })}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* all levels + their hour lists */}
      <section className="tb-section">
        <h2 className="tb-h2">🔥 {t('tf.levels')}</h2>
        <div className="tb-boss-grid">
          {FURY_LEVELS.map((level, i) => {
            const n = nextForLevel(level.id, now);
            return (
              <div
                className="tb-boss-card tf-level-card"
                key={level.id}
                style={{ ...tone(level.tone), animationDelay: `${i * 30}ms` }}
              >
                <FuryImg src={level.img} tone={level.tone} size="md" />
                <div className="tb-boss-body">
                  <strong>{level.name}</strong>
                  <span className="tb-boss-loc">
                    {t('tf.times')}: {level.hours.map((h) => `${pad(h)}h`).join(' · ')}
                  </span>
                  {n && <span className="tb-boss-next">{t('tf.boss.next', { in: fmtCountdown(n.sec) })}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

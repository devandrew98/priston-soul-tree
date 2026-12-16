import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ALL_BOSSES,
  BOSSES,
  type ScheduleEntry,
  buildEvents,
  fmtCountdown,
  fmtSince,
  nextForBoss,
} from '../lib/bosses';
import { useI18n } from '../lib/i18n';
import { TimerOffsetControl, useTimerClock } from './TimerOffset';
import { speak } from '../lib/alert';
import { AlertVolume } from './AlertVolume';

const IMMINENT = 120; // <= 2 min → pulse
const ALERT_MINS = [10, 5, 2];

function buildAlert(ids: string[], min: number, t: (k: string, v?: Record<string, string | number>) => string): string {
  const names = ids.map((id) => BOSSES[id].name);
  const and = t('tb.alert.and');
  const list =
    names.length === 1
      ? names[0]
      : names.length === 2
        ? `${names[0]} ${and} ${names[1]}`
        : `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
  // 2 minutos = chamada URGENTE: manda o jogador pro mapa.
  if (min === 2) {
    return names.length === 1 ? t('tb.alert2.one', { name: list }) : t('tb.alert2.many', { list });
  }
  return names.length === 1 ? t('tb.alert.one', { name: list, min }) : t('tb.alert.many', { list, min });
}

const isHardPrimal = (entry: ScheduleEntry, id: string) => id === 'primal-golem' && entry.hardPrimal;
const tone = (id: string) => ({ ['--tone']: BOSSES[id].tone } as CSSProperties);

// Transparent portrait with a per-boss coloured 3D glow.
function BossImg({ id, size }: { id: string; size: 'xl' | 'lg' | 'md' }) {
  const b = BOSSES[id];
  return (
    <span className={`tb-portrait ${size}`} style={tone(id)} title={`${b.name} — ${b.location}`}>
      <img src={b.img} alt={b.name} loading="lazy" />
    </span>
  );
}

export function TimeBoss() {
  const { t, lang } = useI18n();
  const { now, offset, setOffset } = useTimerClock('boss');

  const [favOnly, setFavOnly] = useState(() => localStorage.getItem('tb-favonly') === '1');
  const [audioOn, setAudioOn] = useState(() => localStorage.getItem('tb-audio') === '1');
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('tb-favorites') || '[]'));
    } catch {
      return new Set();
    }
  });
  const [alertMins, setAlertMins] = useState<Record<number, boolean>>(() => {
    try {
      return { 10: true, 5: true, 2: true, ...JSON.parse(localStorage.getItem('tb-alertmins') || '{}') };
    } catch {
      return { 10: true, 5: true, 2: true };
    }
  });

  const announced = useRef<Set<string>>(new Set());
  const prevSec = useRef<Map<string, number>>(new Map());

  const filter = favOnly && favorites.size ? favorites : undefined;
  const events = useMemo(() => buildEvents(now, filter), [now, favOnly, favorites]);
  const spawned = events.filter((e) => e.state === 'spawned');
  const upcoming = events.filter((e) => e.state === 'upcoming');
  const hero = upcoming[0];
  const rest = upcoming.slice(1, 7);

  // Voice alerts fire exactly when the countdown crosses each selected minute
  // mark (downward), not anywhere inside a window — so 2 min alerts at 2:00.
  useEffect(() => {
    const seen = new Set<string>();
    for (const ev of events) {
      if (ev.state !== 'upcoming') continue;
      const evKey = `${ev.when.getTime()}`;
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
            speak(buildAlert(ev.ids, T, t), lang);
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

  const changeFavOnly = (v: boolean) => {
    setFavOnly(v);
    localStorage.setItem('tb-favonly', v ? '1' : '0');
  };
  const toggleFav = (id: string) =>
    setFavorites((prev) => {
      const nx = new Set(prev);
      if (nx.has(id)) nx.delete(id);
      else nx.add(id);
      localStorage.setItem('tb-favorites', JSON.stringify([...nx]));
      return nx;
    });
  const toggleAlertMin = (n: number) =>
    setAlertMins((prev) => {
      const nx = { ...prev, [n]: !prev[n] };
      localStorage.setItem('tb-alertmins', JSON.stringify(nx));
      return nx;
    });
  const toggleAudio = () => {
    const nx = !audioOn;
    setAudioOn(nx);
    localStorage.setItem('tb-audio', nx ? '1' : '0');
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
        <h1 className="tb-h1">{t('tb.title')}</h1>
        <p className="tb-sub">{t('tb.subtitle')}</p>
      </header>

      {/* controls */}
      <div className="tb-controls">
        <TimerOffsetControl offset={offset} setOffset={setOffset} />
        <div className="tb-seg">
          <button className={!favOnly ? 'on' : ''} onClick={() => changeFavOnly(false)}>
            {t('tb.fav.all')}
          </button>
          <button className={favOnly ? 'on' : ''} onClick={() => changeFavOnly(true)}>
            {t('tb.fav.only')}
          </button>
        </div>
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
      {favOnly && favorites.size === 0 && <p className="tb-hint">{t('tb.fav.hint')}</p>}

      {/* just spawned (kept ~3 min) */}
      {spawned.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2 spawn">⚔ {t('tb.justspawned')}</h2>
          <div className="tb-next-grid big">
            {spawned.map((ev) => (
              <div className="tb-next-card spawned" key={ev.entry.hm}>
                <div className="tb-next-count spawn">{t('tb.spawning')}</div>
                <div className="tb-next-sub">{t('tb.spawnedago', { t: fmtSince(ev.sec) })}</div>
                <div className="tb-next-thumbs big">
                  {ev.ids.map((id) => (
                    <BossImg key={id} id={id} size="lg" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* hero: next spawn (countdown only) */}
      {hero && (
        <section className={`tb-hero ${hero.sec <= IMMINENT ? 'imminent' : ''}`}>
          <div className="tb-hero-time">
            <span className="tb-hero-label">{t('tb.nextone')}</span>
            <span className="tb-hero-hhmm">{fmtCountdown(hero.sec)}</span>
          </div>
          <div className="tb-hero-bosses">
            {hero.ids.map((id) => {
              const b = BOSSES[id];
              return (
                <div className="tb-hero-boss" key={id}>
                  <BossImg id={id} size="xl" />
                  <div className="tb-hero-binfo">
                    <strong>
                      {b.name}
                      {isHardPrimal(hero.entry, id) ? ' (H)' : ''}
                    </strong>
                    <span>
                      {b.location}
                      {b.level ? ` · ${t('tb.lvl')}${b.level}` : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* coming up (name + countdown only, no portraits — cleaner) */}
      {rest.length > 0 && (
        <section className="tb-section">
          <h2 className="tb-h2">⏳ {t('tb.next')}</h2>
          <div className="tb-next-grid slim">
            {rest.map((ev, i) => (
              <div
                className={`tb-next-card slim ${ev.sec <= IMMINENT ? 'imminent' : ''}`}
                key={ev.entry.hm}
                style={{ animationDelay: `${i * 45}ms` }}
              >
                <div className="tb-next-names slim">
                  {ev.ids.map((id) => BOSSES[id].name + (isHardPrimal(ev.entry, id) ? ' (H)' : '')).join(' · ')}
                </div>
                <div className="tb-next-count slim">{t('tb.in', { t: fmtCountdown(ev.sec) })}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* all bosses + favorites */}
      <section className="tb-section">
        <h2 className="tb-h2">👹 {t('tb.allbosses')}</h2>
        <div className="tb-boss-grid">
          {ALL_BOSSES.map((b, i) => {
            const n = nextForBoss(b.id, now);
            const fav = favorites.has(b.id);
            return (
              <div
                className={`tb-boss-card ${fav ? 'fav' : ''}`}
                key={b.id}
                style={{ ...tone(b.id), animationDelay: `${i * 30}ms` }}
              >
                <button
                  className={`tb-star ${fav ? 'on' : ''}`}
                  onClick={() => toggleFav(b.id)}
                  title={fav ? t('tb.fav.remove') : t('tb.fav.add')}
                  aria-label={fav ? t('tb.fav.remove') : t('tb.fav.add')}
                >
                  {fav ? '⭐' : '☆'}
                </button>
                <BossImg id={b.id} size="md" />
                <div className="tb-boss-body">
                  <strong>{b.name}</strong>
                  <span className="tb-boss-loc">
                    {b.location}
                    {b.level ? ` · ${t('tb.lvl')}${b.level}` : ''}
                  </span>
                  {n && <span className="tb-boss-next">{t('tb.boss.next', { in: fmtCountdown(n.sec) })}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

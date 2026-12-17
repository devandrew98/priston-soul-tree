import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { GAME_EVENTS, groupEvents, todayIso, type EventStatus, type GameEvent } from '../lib/events';

const MAX_UPCOMING = 4;

/** Compact panel under the Home logo: events running today and the ones coming up. */
export function HomeEvents() {
  const { t, lang } = useI18n();
  const [today, setToday] = useState(() => todayIso());

  // Re-check every minute so the panel rolls over at midnight without a reload.
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayIso()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const { active, upcoming } = useMemo(() => groupEvents(GAME_EVENTS, today), [today]);
  if (active.length === 0 && upcoming.length === 0) return null;

  const locale = lang === 'pt' ? 'pt-BR' : 'en-US';
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };
  const range = (e: GameEvent) => (e.start === e.end ? fmt(e.start) : `${fmt(e.start)} – ${fmt(e.end)}`);

  const activeLabel = (n: number) =>
    n === 0 ? t('ev.endstoday') : n === 1 ? t('ev.endstomorrow') : t('ev.endsin', { n });
  const upcomingLabel = (n: number) =>
    n === 1 ? t('ev.startstomorrow') : t('ev.startsin', { n });

  const card = (s: EventStatus, kind: 'active' | 'upcoming') => (
    <li key={s.event.id} className={`hev-card ${kind}`}>
      <span className="hev-icon" aria-hidden="true">{s.event.icon}</span>
      <div className="hev-body">
        <b>{lang === 'pt' ? s.event.pt : s.event.en}</b>
        <span className="hev-dates">{range(s.event)}</span>
      </div>
      <span className="hev-badge">{kind === 'active' ? activeLabel(s.days) : upcomingLabel(s.days)}</span>
    </li>
  );

  return (
    <section className="hev">
      <h2 className="hev-title">{t('ev.title')}</h2>
      {active.length > 0 && (
        <>
          <h3 className="hev-h3 active">{t('ev.active')}</h3>
          <ul className="hev-list">{active.map((s) => card(s, 'active'))}</ul>
        </>
      )}
      {upcoming.length > 0 && (
        <>
          <h3 className="hev-h3">{t('ev.upcoming')}</h3>
          <ul className="hev-list">{upcoming.slice(0, MAX_UPCOMING).map((s) => card(s, 'upcoming'))}</ul>
        </>
      )}
      <p className="hev-note">{t('ev.note')}</p>
    </section>
  );
}

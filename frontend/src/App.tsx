import { useEffect, useState } from 'react';
import { ArrowRight } from './icons/ArrowRight';
import {
  getAstronomyEvents,
  getHealth,
  getIssLast,
  getIssTrend,
  getJwstFeed,
  getOsdrList,
  getSpaceLatest,
  refreshSpace,
  syncOsdr,
  triggerIssFetch,
} from './lib/api';
import { IssMap } from './components/IssMap';

type Status = 'idle' | 'loading' | 'error' | 'ready';
const streamingWords = ['ISS', 'OSDR', 'APOD', 'NeoWs', 'DONKI', 'SpaceX', 'JWST', 'AstronomyAPI'];
function Sparkline({ points, valueKey, unit }: { points: any[]; valueKey: string; unit: string }) {
  const values = points.map((p) => Number(p?.[valueKey]) || 0).filter((v) => Number.isFinite(v));
  if (!values.length) return <p className="muted">Нет данных</p>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const firstTime = points[0]?.at ? new Date(points[0].at).toLocaleTimeString() : '';
  const lastTime = points[points.length - 1]?.at ? new Date(points[points.length - 1].at).toLocaleTimeString() : '';

  return (
    <div className="sparkline-box">
      <div className="sparkline-y">
        <span>{max.toFixed(1)}</span>
        <span>{min.toFixed(1)}</span>
      </div>
      <div className="sparkline">
        {points.map((p, idx) => {
          const v = Number(p?.[valueKey]) || 0;
          const ratio = max === min ? 1 : (v - min) / (max - min);
          const height = 20 + ratio * 60;
          return <span key={idx} style={{ height: `${height}px` }} title={`${v.toFixed(1)} ${unit}`} />;
        })}
      </div>
      <div className="sparkline-x">
        <span>{firstTime}</span>
        <span>{lastTime}</span>
      </div>
    </div>
  );
}

function SectionShell({
  id,
  title,
  kicker,
  status,
  children,
  error,
}: {
  id: string;
  title: string;
  kicker?: string;
  status: Status;
  children: React.ReactNode;
  error?: string | null;
}) {
  return (
    <section id={id} className="panel">
      <div className="panel-head">
        <div>
          {kicker && <p className="kicker">{kicker}</p>}
          <h2>{title}</h2>
        </div>
        <span className={`status-dot ${status}`}>
          {status === 'loading' && 'загрузка'}
          {status === 'ready' && 'готово'}
          {status === 'error' && 'ошибка'}
        </span>
      </div>
      {error ? <div className="error">{error}</div> : children}
    </section>
  );
}

export default function App() {
  const [health, setHealth] = useState<any>(null);
  const [issLast, setIssLast] = useState<any>(null);
  const [issTrend, setIssTrend] = useState<any>(null);
  const [osdr, setOsdr] = useState<any[]>([]);
  const [apod, setApod] = useState<any>(null);
  const [neo, setNeo] = useState<any>(null);
  const [flr, setFlr] = useState<any>(null);
  const [cme, setCme] = useState<any>(null);
  const [spacex, setSpacex] = useState<any>(null);
  const [jwst, setJwst] = useState<any[]>([]);
  const [astro, setAstro] = useState<any>(null);

  const [status, setStatus] = useState<Record<string, Status>>({
    health: 'loading',
    iss: 'loading',
    osdr: 'loading',
    apod: 'loading',
    jwst: 'loading',
    astro: 'loading',
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const set = (key: string, st: Status, err: string | null = null) => {
    setStatus((s) => ({ ...s, [key]: st }));
    setErrors((e) => ({ ...e, [key]: err }));
  };

  const loadData = async (withTriggers = false) => {
    if (withTriggers) {
      set('health', 'loading');
      set('iss', 'loading');
      set('osdr', 'loading');
      set('apod', 'loading');
      set('jwst', 'loading');
      set('astro', 'loading');
      setErrors({});
    }

    try {
      if (withTriggers) await triggerIssFetch();
      const [last, trend] = await Promise.all([getIssLast(), getIssTrend()]);
      setIssLast(last);
      setIssTrend(trend);
      set('iss', 'ready');
    } catch (e: any) {
      set('iss', 'error', e.message);
    }

    try {
      if (withTriggers) await syncOsdr();
      const { items } = await getOsdrList();
      setOsdr(items || []);
      set('osdr', 'ready', items?.length ? null : 'Нет данных OSDR');
    } catch (e: any) {
      set('osdr', 'error', e.message);
    }

    try {
      if (withTriggers) await refreshSpace();
      const spaceSources: [string, (data: any) => void][] = [
        ['apod', setApod],
        ['neo', setNeo],
        ['flr', setFlr],
        ['cme', setCme],
        ['spacex', setSpacex],
      ];
      for (const [src, setter] of spaceSources) {
        try {
          const data = await getSpaceLatest(src);
          setter(data);
        } catch (e) {
          // ignore individual source errors
        }
      }
      set('apod', 'ready');
    } catch (e: any) {
      set('apod', 'error', e.message);
    }

    try {
      const h = await getHealth();
      setHealth(h);
      set('health', 'ready');
    } catch (e: any) {
      set('health', 'error', e.message);
    }

    try {
      const data = await getJwstFeed();
      setJwst(data.items || []);
      set('jwst', 'ready', (data.items || []).length ? null : 'Нет изображений');
    } catch (e: any) {
      set('jwst', 'error', e.message);
    }

    try {
      const data = await getAstronomyEvents();
      setAstro(data);
      set('astro', 'ready');
    } catch (e: any) {
      set('astro', 'error', e.message);
    }
  };

  useEffect(() => {
    loadData(true);
    const pollLight = setInterval(() => loadData(false), 30000);
    const pollHeavy = setInterval(() => loadData(true), 300000); // раз в 5 минут с триггерами
    return () => {
      clearInterval(pollLight);
      clearInterval(pollHeavy);
    };
  }, []);

  const navLinks = [
    { href: '#health', label: 'Статус' },
    { href: '#iss', label: 'ISS' },
    { href: '#osdr', label: 'OSDR' },
    { href: '#apod', label: 'NASA / NEO' },
    { href: '#jwst', label: 'JWST' },
    { href: '#astro', label: 'AstronomyAPI' },
  ];

  useEffect(() => {
    const removeHighlight = () => {
      document.querySelectorAll('.section-highlight').forEach((el) => el.classList.remove('section-highlight'));
    };

    const handler = (e: Event) => {
      const target = e.currentTarget as HTMLAnchorElement;
      const href = target.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      const section = document.querySelector(href);
      if (section) {
        section.classList.add('section-highlight');
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.addEventListener('pointerdown', removeHighlight, { once: true });
        setTimeout(removeHighlight, 1200);
      }
    };

    const links = document.querySelectorAll('a[data-scroll]');
    links.forEach((l) => l.addEventListener('click', handler));
    return () => {
      links.forEach((l) => l.removeEventListener('click', handler));
    };
  }, []);

  const neoRows = () => {
    const feed = neo?.payload?.near_earth_objects;
    if (!feed) return [];
    const all: any[] = Object.values(feed).flat() as any[];
    return all;
  };

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">Space Dashboard</div>
        <nav className="nav">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} data-scroll>
              {link.label}
            </a>
          ))}
        </nav>
        <button className="user-profile">
          <span className="user-profile-inner">
            <ArrowRight />
            Обновить
          </span>
        </button>
      </header>

      <main className="content">
        <section className="hero">
          <div className="hero-text">
            <p className="kicker">Space Dashboard / PRD</p>
            <h1>Космическая витрина наблюдений</h1>
            <p className="subtitle">
              ISS, OSDR, APOD, NeoWs, DONKI, SpaceX, JWST, AstronomyAPI — единый фид в космическом фиолетовом стиле.
            </p>
            <div className="card hero-words">
              <div className="loader wide-loader">
                <div className="words">
                  {streamingWords.map((w, idx) => (
                    <span key={idx} className="word">
                      <span className="word-gray">Стриминг</span>&nbsp;<span className="word-purple">{w}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <SectionShell id="health" title="Gateway / Health" status={status.health} error={errors.health || null}>
          <div className="grid two">
            <div className="stat-card">
              <p className="muted">Статус</p>
              <h3>{health?.status ?? '—'}</h3>
              <p className="muted">Время: {health?.now ? new Date(health.now).toLocaleString() : '—'}</p>
            </div>
            <div className="stat-card">
              <p className="muted">API URL</p>
              <h4>{import.meta.env.VITE_API_URL || 'http://localhost:8000'}</h4>
              <p className="muted">Конфиг задаётся через VITE_API_URL</p>
            </div>
          </div>
        </SectionShell>

        <SectionShell id="iss" title="ISS: позиция и тренд" kicker="WhereTheISS / cache" status={status.iss} error={errors.iss || null}>
          <div className="grid two">
            <div className="stat-card">
              <p className="muted">Последняя точка</p>
              <h3>{issLast?.payload ? `${issLast.payload.latitude?.toFixed?.(2)} / ${issLast.payload.longitude?.toFixed?.(2)}` : 'нет данных'}</h3>
              <p className="muted">Скорость: {issLast?.payload?.velocity ? `${issLast.payload.velocity} км/ч` : '—'}</p>
              <p className="muted">Высота: {issLast?.payload?.altitude ? `${issLast.payload.altitude} км` : '—'}</p>
            </div>
            <div className="stat-card">
              <p className="muted">Тренд</p>
              {issTrend?.points?.length ? (
                <ul className="mini-list">
                  {issTrend.points.slice(-4).map((p: any, idx: number) => (
                    <li key={idx}>
                      <span>{new Date(p.at).toLocaleTimeString()}</span>
                      <span>
                        {p.lat?.toFixed?.(2)} / {p.lon?.toFixed?.(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Недостаточно точек</p>
              )}
            </div>
          </div>
          {issTrend?.points?.length ? (
            <div className="map-card">
              <IssMap points={issTrend.points} />
            </div>
          ) : null}
          {issTrend?.points?.length ? (
            <div className="grid two">
              <div className="stat-card">
                <p className="muted">Скорость (км/ч)</p>
                <Sparkline points={issTrend.points} valueKey="velocity" unit="км/ч" />
              </div>
              <div className="stat-card">
                <p className="muted">Высота (км)</p>
                <Sparkline points={issTrend.points} valueKey="altitude" unit="км" />
              </div>
            </div>
          ) : null}
        </SectionShell>

        <SectionShell id="osdr" title="OSDR: datasets" kicker="NASA OSDR" status={status.osdr} error={errors.osdr || null}>
          <div className="grid cards">
            {osdr.slice(0, 6).map((item) => (
              <div className="feature-card" key={item.id}>
                <h3>{item.title || item.dataset_id || 'Без названия'}</h3>
                <p className="muted">Статус: OSDR</p>
                <p className="muted">
                  REST:{' '}
                  {item.rest_url ? (
                    <a className="muted link-trunc" href={item.rest_url} target="_blank" rel="noreferrer">
                      {item.rest_url}
                    </a>
                  ) : (
                    '—'
                  )}
                </p>
                <p className="muted">
                  Обновлено:{' '}
                  {(item.updated_at || item.inserted_at) ? new Date(item.updated_at || item.inserted_at).toLocaleString() : '—'}
                </p>
              </div>
            ))}
            {!osdr.length && <p className="muted">Нет данных OSDR</p>}
          </div>
        </SectionShell>

        <SectionShell id="apod" title="NASA / SpaceX / DONKI" kicker="space_cache" status={status.apod} error={errors.apod || null}>
          <div className="grid four">
            <div className="stat-card">
              <p className="muted">APOD</p>
              <h4>{apod?.payload?.title || '—'}</h4>
              <p className="muted">{apod?.payload?.date}</p>
            </div>
            <div className="stat-card">
              <p className="muted">NEO</p>
              <h4>{neo?.payload ? 'Получено' : '—'}</h4>
              <p className="muted">{neo?.payload?.element_count ? `Объектов: ${neo.payload.element_count}` : ''}</p>
              {neoRows().length ? (
                <div className="neo-table">
                  {neoRows()
                    .slice(0, 5)
                    .map((o: any) => {
                      const approach = o.close_approach_data?.[0] || {};
                      const vel = approach.relative_velocity?.kilometers_per_hour;
                      const dist = approach.miss_distance?.kilometers;
                      const date = approach.close_approach_date_full || approach.close_approach_date;
                      const diam = o.estimated_diameter?.kilometers;
                      const diamStr =
                        diam?.estimated_diameter_min && diam?.estimated_diameter_max
                          ? `${diam.estimated_diameter_min.toFixed(2)}-${diam.estimated_diameter_max.toFixed(2)} км`
                          : 'N/A';
                      return (
                        <div className="neo-row" key={o.id}>
                          <div className="neo-name">{o.name}</div>
                          <div className="neo-meta">
                            <span>{date || '—'}</span>
                            <span>Скорость: {vel ? `${Number(vel).toFixed(0)} км/ч` : '—'}</span>
                            <span>Дистанция: {dist ? `${Number(dist).toFixed(0)} км` : '—'}</span>
                            <span>Диаметр: {diamStr}</span>
                            <span>Статус: {o.is_potentially_hazardous_asteroid ? 'Опасен' : 'Безопасен'}</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="muted">Нет близких сближений</p>
              )}
            </div>
            <div className="stat-card">
              <p className="muted">DONKI FLR/CME</p>
              <h4>{flr?.payload ? 'FLR' : '—'} / {cme?.payload ? 'CME' : '—'}</h4>
            </div>
            <div className="stat-card">
              <p className="muted">SpaceX next</p>
              <h4>{spacex?.payload?.name || '—'}</h4>
              <p className="muted">{spacex?.payload?.date_utc ? new Date(spacex.payload.date_utc).toLocaleString() : ''}</p>
            </div>
          </div>
        </SectionShell>

        <SectionShell id="jwst" title="JWST feed" kicker="jwstapi.com" status={status.jwst} error={errors.jwst || null}>
          <div className="gallery">
            {jwst.length ? (
              jwst.slice(0, 8).map((item, idx) => (
                <a key={idx} className="gallery-item" href={item.link || item.url} target="_blank" rel="noreferrer">
                  <img src={item.url} alt={item.caption || 'JWST'} />
                  <div className="gallery-caption">{item.caption || 'JWST'}</div>
                </a>
              ))
            ) : (
              <p className="muted">Нет изображений</p>
            )}
          </div>
        </SectionShell>

        <SectionShell id="astro" title="AstronomyAPI" kicker="events" status={status.astro} error={errors.astro || null}>
          <div className="stat-card">
            <p className="muted">Координаты</p>
            <h4>
              {astro?.coordinates?.latitude ?? '--'} / {astro?.coordinates?.longitude ?? '--'}
            </h4>
            <p className="muted">Событий: {astro?.events?.length ?? 0}</p>
            <ul className="mini-list">
              {(astro?.events || []).slice(0, 4).map((ev: any, idx: number) => (
                <li key={idx}>
                  <span>{ev?.title || 'Event'}</span>
                  <span>{ev?.type || ''}</span>
                </li>
              ))}
            </ul>
          </div>
        </SectionShell>
      </main>

      <footer className="footer">
        <div>Space Dashboard · live data</div>
        <div className="footer-links">
          <a href="#health">Health</a>
          <a href="#iss">ISS</a>
          <a href="#jwst">JWST</a>
        </div>
      </footer>
    </div>
  );
}


import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, LocateFixed, Maximize2, Minimize2, Navigation, Search, X, ShieldAlert } from 'lucide-react';
import { Page } from '@/components/layout/AppShell';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { PLACE_CATEGORY_LABELS } from '@/lib/labels';
import { CAMPUS_CENTER, CAMPUS_PLACES, mapsSearchUrl, type CampusPlace, type PlaceCategory } from '@/data/places';
import { cn } from '@/lib/cn';
import { CampusTabs } from './CampusTabs';
import { distanceMeters, useMyLocation } from '@/hooks/useMyLocation';
import { t } from '@/i18n/t';
import { CATEGORY_COLORS } from './mapStyle';

const CampusMap = lazy(() => import('./CampusMap'));

// Legend only lists categories that actually have a pin on the map.
const MAPPED_CATS = [...new Set(CAMPUS_PLACES.filter((p) => p.coords).map((p) => p.category))];

const CATS: ('all' | PlaceCategory)[] = ['all', 'academic', 'library', 'admin', 'culture', 'sports', 'service', 'gate', 'other'];

export function searchPlaces(q: string, cat: 'all' | PlaceCategory): CampusPlace[] {
  const s = q.trim().toUpperCase();
  return CAMPUS_PLACES.filter((p) => (cat === 'all' || p.category === cat)).filter((p) => {
    if (!s) return true;
    const roomCode = s.match(/^([A-Z]{1,2})\d/)?.[1];
    return p.code === s || p.code === roomCode || p.name.toUpperCase().includes(s);
  });
}

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState<'all' | PlaceCategory>('all');
  const geo = useMyLocation();
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [full]);
  const [recenter, setRecenter] = useState(0);
  // Every press re-centres and asks for a fresh fix (some phones stall a long-running watch).
  const locate = () => { setRecenter((n) => n + 1); geo.start(); };
  const awayKm = geo.location ? distanceMeters(geo.location, CAMPUS_CENTER) / 1000 : 0;
  const selectedCode = params.get('place');
  const selected = CAMPUS_PLACES.find((p) => p.code === selectedCode) ?? null;
  const results = useMemo(() => searchPlaces(q, cat), [q, cat]);

  const select = (p: CampusPlace | null) => {
    if (p) params.set('place', p.code); else params.delete('place');
    setParams(params, { replace: true });
  };

  return (
    <Page wide>
      <PageHeader
        title={t('explore.title')}
        subtitle={t('explore.subtitle')}
      />
      <CampusTabs />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <div className="order-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="place-q" className="sr-only">{t('explore.search')}</label>
            <input id="place-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('explore.searchPlaceholder')} className="field pl-9" />
            {q && <button type="button" aria-label={t('explore.clear')} onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xs p-1 text-muted hover:text-ink"><X className="h-4 w-4" /></button>}
          </div>
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label={t('explore.categories')}>
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={cn('h-8 shrink-0 rounded-full border px-3 text-caption font-semibold', cat === c ? 'border-primary bg-primary text-white dark:text-[#1A0506]' : 'border-line text-muted hover:text-ink')}
              >
                {c === 'all' ? t('explore.all') : t(`placeCategory.${c}`)}
              </button>
            ))}
          </div>

          {results.length === 0 ? (
            <EmptyState compact title={t('explore.noMatch')} body={t('explore.noMatchBody')} />
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-sm border border-line bg-surface">
              {results.map((p) => (
                <li key={p.code}>
                  <button
                    type="button"
                    onClick={() => select(p)}
                    aria-current={selected?.code === p.code}
                    className={cn('flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-sunken', selected?.code === p.code && 'bg-primary/[0.06]')}
                  >
                    <span className="tabular flex h-9 w-11 shrink-0 items-center justify-center rounded-xs bg-primary/[0.08] text-body font-bold text-primary">{p.code}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-ink">{p.name}</span>
                      <span className="block text-caption text-muted">{PLACE_CATEGORY_LABELS[p.category]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="order-1 grid content-start gap-4">
          <div
            className={cn('overflow-hidden bg-sunken', full ? 'fixed inset-0 z-[1200]' : 'relative h-80 rounded-lg border border-line sm:h-[28rem]')}
            role={full ? 'dialog' : undefined}
            aria-modal={full || undefined}
            aria-label={full ? t('map.label') : undefined}
          >
            <Suspense fallback={<div className="flex h-full items-center justify-center text-caption text-muted">{t('explore.mapLoading')}</div>}>
              <CampusMap places={CAMPUS_PLACES} selected={selected} onSelect={select} me={geo.location} recenter={recenter} />
            </Suspense>
            <button
              type="button"
              onClick={locate}
              aria-label={t('explore.locateMe')}
              aria-busy={geo.locating}
              className={cn('absolute top-1 right-2 z-[1000] flex h-11 items-center gap-1.5 rounded-full bg-surface px-3.5 text-caption font-semibold shadow-lift', geo.location ? 'text-[#2F6FED]' : 'text-ink')}
            >
              <LocateFixed className={cn('h-5 w-5', geo.locating && 'animate-pulse')} aria-hidden />
              {geo.locating ? t('explore.locating') : t('explore.myLocation')}
            </button>
            <button
              type="button"
              onClick={() => setFull((v) => !v)}
              aria-label={full ? t('map3d.exitFullscreen') : t('map3d.fullscreen')}
              aria-pressed={full}
              className="absolute bottom-10 right-2 z-[1000] flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink shadow-lift"
            >
              {full ? <Minimize2 className="h-5 w-5" aria-hidden /> : <Maximize2 className="h-5 w-5" aria-hidden />}
            </button>
          </div>
          <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label={t('map3d.legend')}>
            {MAPPED_CATS.map((c) => (
              <li key={c} className="flex items-center gap-1.5 text-caption text-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[c] }} aria-hidden />
                {t(`placeCategory.${c}`)}
              </li>
            ))}
          </ul>
          <div aria-live="polite">
            {geo.error ? (
              <p role="alert" className="rounded-sm border border-danger/30 bg-danger/5 px-3 py-2 text-caption text-ink">{t(`explore.locErr.${geo.error}`)}</p>
            ) : geo.location ? (
              <p className="text-caption text-muted">
                {awayKm > 2 ? t('explore.awayFromCampus', { km: awayKm.toFixed(1) }) : t('explore.youAreHere', { m: Math.round(geo.location.accuracy) })}
                {' '}{t('explore.locPrivacy')}
              </p>
            ) : null}
          </div>

          {selected ? (
            <PlaceDetail place={selected} onClose={() => select(null)} />
          ) : (
            <p className="text-caption text-muted">
              {t('explore.mapNote', { address: CAMPUS_CENTER.address })}
            </p>
          )}
        </div>
      </div>
    </Page>
  );
}

function PlaceDetail({ place, onClose }: { place: CampusPlace; onClose: () => void }) {
  return (
    <section aria-labelledby="place-title" className="relative rounded-lg border border-line bg-surface p-5">
      <button type="button" onClick={onClose} aria-label={t('explore.closeDetail')} className="absolute right-3 top-3 rounded-xs p-1.5 text-muted hover:bg-sunken hover:text-ink"><X className="h-4 w-4" /></button>
      <p className="tabular text-caption font-semibold text-heritage">{t('explore.code', { code: place.code })}</p>
      <h2 id="place-title" className="mt-0.5 text-h2 text-ink">{place.name}</h2>
      <p className="mt-1 text-caption text-muted">{PLACE_CATEGORY_LABELS[place.category]}{place.note ? `｜${t(`placeNote.${place.code}`, { defaultValue: place.note })}` : ''}</p>
      <p className="mt-3 text-body text-muted">{t('explore.roomsHere', { code: place.code })}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={mapsSearchUrl(place)} target="_blank" rel="noreferrer noopener" className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-primary px-3 text-caption font-semibold text-white dark:text-[#1A0506]">
          <Navigation className="h-4 w-4" />{t('explore.navigate')}
        </a>
      </div>
      <div className="mt-4 flex gap-2 rounded-sm bg-sunken p-3 text-[12px] text-muted">
        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
        <p>
          {place.verified ? t('explore.verified') : t('explore.unverified')}
          {t('common.source')}<a href={place.source.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 underline-offset-2 hover:underline">{place.source.name}<ExternalLink className="h-3 w-3" /></a>
        </p>
      </div>
    </section>
  );
}

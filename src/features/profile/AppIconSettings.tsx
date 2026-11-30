import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '@/components/ui/misc';
import { APP_ICON_IDS, getAppIcon, setAppIcon } from '@/lib/appIcon';
import { cn } from '@/lib/cn';

export function AppIconSettings() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(getAppIcon);
  return (
    <section aria-labelledby="p-app-icon" className="mt-5 rounded-lg border border-line bg-surface p-5">
      <SectionTitle id="p-app-icon">{t('appIcon.title')}</SectionTitle>
      <div role="radiogroup" aria-labelledby="p-app-icon" aria-describedby="app-icon-note" className="grid grid-cols-3 gap-2">
        {APP_ICON_IDS.map((id) => (
          <label key={id} className={cn('relative flex cursor-pointer flex-col items-center gap-2 rounded-sm border p-2 text-center text-caption text-ink',
            selected === id ? 'border-primary bg-primary/[0.06]' : 'border-line hover:bg-sunken')}>
            <input type="radio" name="app-icon" value={id} checked={selected === id}
              aria-label={t(`appIcon.${id}`)}
              onChange={() => setSelected(setAppIcon(id))}
              className="peer sr-only" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-sm peer-focus-visible:ring-2 peer-focus-visible:ring-link peer-focus-visible:ring-offset-2" />
            <img src={`/icons/variants/${id}/apple-touch-icon.png`} width={64} height={64} alt="" loading="lazy" className="h-16 w-16 rounded-md" />
            <span>{t(`appIcon.${id}`)}</span>
            <span aria-hidden="true" className={cn('h-3 w-3 rounded-full border', selected === id ? 'border-primary bg-primary' : 'border-muted')} />
          </label>
        ))}
      </div>
      <p id="app-icon-note" className="mt-3 text-caption text-muted">{t('appIcon.note')}</p>
      <p className="mt-2 text-caption text-muted">{t('appIcon.iphone')}</p>
    </section>
  );
}

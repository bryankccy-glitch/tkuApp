/** Local installation preference, independent of account/profile data. */
export const APP_ICON_IDS = ['flame', 'obsidian', 'black', 'white', 'light-plain', 'light-italic'] as const;
export type AppIconId = typeof APP_ICON_IDS[number];
export const APP_ICON_KEY = 'tku.appIcon';

export function normalizeAppIcon(value: unknown): AppIconId {
  return APP_ICON_IDS.find((id) => id === value) ?? 'flame';
}

export function getAppIcon(): AppIconId {
  try { return normalizeAppIcon(localStorage.getItem(APP_ICON_KEY)); }
  catch { return 'flame'; }
}

/** Keep a single manifest link: adding a second link is ambiguous on mobile. */
export function applyAppIcon(value: unknown): AppIconId {
  const id = normalizeAppIcon(value);
  for (const [rel, href] of [
    ['apple-touch-icon', `/icons/variants/${id}/apple-touch-icon.png`],
    ['manifest', `/manifest-${id}.webmanifest`],
  ] as const) {
    let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.append(link);
    }
    link.setAttribute('href', href);
  }
  return id;
}

export function setAppIcon(value: unknown): AppIconId {
  const id = applyAppIcon(value);
  // Still allow the current installation choice when storage is blocked/full.
  try { localStorage.setItem(APP_ICON_KEY, id); } catch { /* unavailable */ }
  return id;
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_ICON_IDS, APP_ICON_KEY, applyAppIcon, getAppIcon, normalizeAppIcon, setAppIcon } from '../appIcon';

describe('home screen icon preference', () => {
  beforeEach(() => { localStorage.clear(); document.head.innerHTML = ''; });
  afterEach(() => { vi.restoreAllMocks(); document.head.innerHTML = ''; });

  it('defaults to flame and rejects unknown or unsafe ids', () => {
    expect(getAppIcon()).toBe('flame');
    for (const id of ['unknown', '../white', '<script>', '', null, undefined]) {
      expect(normalizeAppIcon(id)).toBe('flame');
    }
    localStorage.setItem(APP_ICON_KEY, 'unknown');
    expect(getAppIcon()).toBe('flame');
  });

  it.each(APP_ICON_IDS)('persists %s, replaces links and restores the choice on startup', (id) => {
    document.head.innerHTML = '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">';
    expect(setAppIcon(id)).toBe(id);
    expect(localStorage.getItem(APP_ICON_KEY)).toBe(id);
    expect(getAppIcon()).toBe(id);
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', '/manifest.webmanifest');
    applyAppIcon(getAppIcon());
    expect(document.querySelector('link[rel="apple-touch-icon"]')).toHaveAttribute('href', `/icons/variants/${id}/apple-touch-icon.png`);
    expect(document.querySelector('link[rel="manifest"]')).toHaveAttribute('href', `/manifest-${id}.webmanifest`);
    expect(document.querySelectorAll('link[rel="manifest"]')).toHaveLength(1);
  });

  it('falls back to flame links for corrupt storage', () => {
    localStorage.setItem(APP_ICON_KEY, '/other-origin');
    applyAppIcon(getAppIcon());
    expect(document.querySelector('link[rel="manifest"]')).toHaveAttribute('href', '/manifest-flame.webmanifest');
  });

  it('continues to apply a choice if storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(getAppIcon()).toBe('flame');
    expect(setAppIcon('white')).toBe('white');
    expect(document.querySelector('link[rel="manifest"]')).toHaveAttribute('href', '/manifest-white.webmanifest');
  });
});

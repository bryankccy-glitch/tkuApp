import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { APP_ICON_IDS } from '../src/lib/appIcon';

test('home screen icon selection persists, supports keyboard and updates install links', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/me');
  const group = page.getByRole('radiogroup', { name: '桌面圖示' });
  await expect(group.getByRole('radio')).toHaveCount(6);
  const flame = group.getByRole('radio', { name: '赤焰' });
  await expect(flame).toBeChecked();
  await flame.focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: '曜石' })).toBeChecked();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest-obsidian.webmanifest');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/icons/variants/obsidian/apple-touch-icon.png');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tku.appIcon'))).toBe('obsidian');
  await page.reload();
  await expect(group.getByRole('radio', { name: '曜石' })).toBeChecked();
  for (const name of ['純黑', '純白', '淺色正體', '淺色斜體', '赤焰']) {
    // People tap the visible card (the <label>); the radio itself is visually hidden.
    await group.locator('label').filter({ has: page.getByRole('radio', { name, exact: true }) }).click();
    await expect(group.getByRole('radio', { name })).toBeChecked();
  }
  const section = page.getByRole('region', { name: '桌面圖示' });
  await expect(section).toContainText('請先刪除原本的圖示');
  await expect(section).toContainText('Safari');
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(async () => { await document.fonts.ready; });
  await mkdir('.tmp/app-icons', { recursive: true });
  await section.screenshot({ path: '.tmp/app-icons/profile-icons-390.png' });
  await page.evaluate(() => localStorage.setItem('tku.appIcon', 'invalid'));
  await page.reload();
  await expect(flame).toBeChecked();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest-flame.webmanifest');
});

test('variant manifests match the PWA manifest except icons and are excluded from precaching', async ({ request }) => {
  const mainResponse = await request.get('/manifest.webmanifest');
  expect(mainResponse.ok()).toBe(true);
  const main: Record<string, unknown> = await mainResponse.json();
  const { icons, ...shared } = main;
  expect(Array.isArray(icons)).toBe(true);
  for (const id of APP_ICON_IDS) {
    const response = await request.get(`/manifest-${id}.webmanifest`);
    expect(response.ok()).toBe(true);
    const variant: Record<string, unknown> = await response.json();
    const { icons: variantIcons, ...rest } = variant;
    expect(rest).toEqual(shared);
    expect(variantIcons).toEqual((icons as { src: string }[]).map((icon) => ({
      ...icon, src: icon.src.replace('/icons/', `/icons/variants/${id}/`),
    })));
    for (const icon of variantIcons as { src: string }[]) {
      expect((await request.get(icon.src)).ok()).toBe(true);
    }
  }
  const sw = await (await request.get('/sw.js')).text();
  expect(sw).not.toContain('icons/variants/');
  expect(sw).not.toMatch(/manifest-(flame|obsidian|black|white|light-plain|light-italic)\.webmanifest/);
  expect(sw).toContain('icons/icon-192.png');
});

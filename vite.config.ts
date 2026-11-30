import { APP_ICON_IDS } from './src/lib/appIcon';
import type { ManifestOptions } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
import { devApi } from './vite-dev-api';

// PREVIEW_BUILD=1 → relative asset paths, hash routing, no service worker (for hosted previews).
const previewBuild = process.env.PREVIEW_BUILD === '1';

const appManifest: Partial<ManifestOptions> = {
  name: 'TKU Campus OS 淡江智慧校園',
  short_name: '淡江校園',
  description: '淡江學生的課表、待辦、校園探索與校園助理。學生自主開發，非淡江大學官方 App。',
  lang: 'zh-Hant-TW',
  theme_color: '#B3262D',
  background_color: '#B3262D', // matches the boot splash, so the system launch screen doesn't flash off-white
  display: 'standalone',
  orientation: 'portrait',
  start_url: '/',
  scope: '/',
  id: '/', // stable installation identity across icon variants
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

// All manifests share the exact same object as vite-plugin-pwa, including identity.
const iconManifests = Object.fromEntries(APP_ICON_IDS.map((id) => [
  `manifest-${id}.webmanifest`,
  JSON.stringify({ ...appManifest, icons: appManifest.icons?.map((icon) => ({
    ...icon, src: icon.src.replace('/icons/', `/icons/variants/${id}/`),
  })) }),
]));

export default defineConfig({
  // Build label shown at the bottom of 關於 (Vercel provides the commit SHA at build time;
  // CLI deploys without git metadata pass it as BUILD_SHA, e.g. `vercel deploy --build-env BUILD_SHA=<sha>`).
  define: { __BUILD__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA || process.env.BUILD_SHA || 'dev').slice(0, 7)) },
  base: previewBuild ? './' : '/',
  plugins: [
    react(),
    devApi(),
    {
      name: 'app-icon-manifests',
      generateBundle() {
        for (const [fileName, source] of Object.entries(iconManifests)) {
          this.emitFile({ type: 'asset', fileName, source });
        }
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const fileName = (req.url ?? '').split('?')[0]?.replace(/^\//, '') ?? '';
          const manifest = Object.hasOwn(iconManifests, fileName) ? iconManifests[fileName] : undefined;
          if (!manifest) return next();
          res.setHeader('Content-Type', 'application/manifest+json');
          res.end(manifest);
        });
      },
    },
    VitePWA({
      disable: previewBuild,
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon-32.png', 'icons/favicon-48.png', 'icons/apple-touch-icon.png', 'brand/logo-128.png', 'brand/logo-256.png'],
      manifest: appManifest,
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        importScripts: ['/push-sw.js'],
        // Keep OCR and the optional 3D renderer out of install-time precaching.
        // Otherwise 2D users would download MapLibre despite the dynamic import.
        globIgnores: ['icons/variants/**', 'manifest-*.webmanifest', 'ocr/**', '**/CampusMap3D-*.js', '**/CampusMap3D-*.css'],
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.startsWith('/ocr/'),
          handler: 'CacheFirst',
          options: { cacheName: 'ocr-engine', expiration: { maxEntries: 8 } },
        }],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    rollupOptions: {
      output: {
        // Libraries change rarely: keep them apart so a deploy only re-downloads the app's own code.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          vendor: ['@tanstack/react-query', 'i18next', 'react-i18next', 'tailwind-merge'],
          forms: ['zod', 'react-hook-form', '@hookform/resolvers'], // only pages with a form load these
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**'],
    // Hermetic: never pick up a developer's .env.local Supabase project in unit tests.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
});

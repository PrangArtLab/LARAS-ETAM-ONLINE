import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig(() => {
  const isOfflineSingleFile = process.env.VITE_OFFLINE_SINGLEFILE === '1';
  const basePath = './';

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      ...(isOfflineSingleFile
        ? [
            viteSingleFile(),
            {
              name: 'offline-pwa-register-stub',
              resolveId(id: string) {
                if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
                return null;
              },
              load(id: string) {
                if (id === '\0virtual:pwa-register') {
                  return 'export function registerSW() { return () => {}; }';
                }
                return null;
              },
            },
          ]
        : [
            VitePWA({
              registerType: 'autoUpdate',
              includeAssets: [
                'icon.svg',
                'apple-touch-icon.png',
                'pwa-192x192.png',
                'pwa-512x512.png',
                'pwa-maskable-512x512.png',
                'fonts/kridhamardawa-regular.otf',
                'fonts/kridhamardawa-bold.otf',
              ],
              manifest: {
                id: './',
                name: 'Laras Etam — Ruang Kreatif Notasi Musik Nusantara',
                short_name: 'Laras Etam',
                description:
                  'Aplikasi penulisan partitur not angka dan kepatihan Jawa mengacu pada Petunjuk Teknis Font Kridhamardawa.',
                start_url: './',
                scope: './',
                display: 'standalone',
                theme_color: '#18181B',
                background_color: '#F5F7FA',
                lang: 'id',
                icons: [
                  {
                    src: 'pwa-192x192.png',
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: 'pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: 'pwa-maskable-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,ttf,otf,wav}'],
                globIgnores: ['**/aistudio/**', '**/laras-etam-offline.html'],
                maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
                navigateFallbackDenylist: [/^\/api/],
                runtimeCaching: [
                  {
                    urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                    handler: 'StaleWhileRevalidate',
                    options: {
                      cacheName: 'google-fonts-stylesheets',
                      cacheableResponse: { statuses: [0, 200] },
                    },
                  },
                  {
                    urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'google-fonts-webfonts',
                      expiration: {
                        maxEntries: 20,
                        maxAgeSeconds: 60 * 60 * 24 * 365,
                      },
                      cacheableResponse: { statuses: [0, 200] },
                    },
                  },
                ],
              },
              devOptions: {
                enabled: false,
                type: 'module',
              },
            }),
          ]),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    ...(isOfflineSingleFile
      ? {}
      : {
          build: {
            chunkSizeWarningLimit: 900,
            rollupOptions: {
              output: {
                manualChunks(id: string) {
                  if (!id.includes('node_modules')) return undefined;
                  if (id.includes('firebase') || id.includes('@firebase')) {
                    return 'vendor-firebase';
                  }
                  if (
                    id.includes('/tone/') ||
                    id.includes('standardized-audio-context') ||
                    id.includes('/tslib/')
                  ) {
                    return 'vendor-audio';
                  }
                  if (
                    id.includes('/react/') ||
                    id.includes('/react-dom/') ||
                    id.includes('/scheduler/')
                  ) {
                    return 'vendor-react';
                  }
                  if (id.includes('lucide-react') || id.includes('/motion/')) {
                    return 'vendor-ui';
                  }
                  return undefined;
                },
              },
            },
          },
        }),
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Mafó Code',
        short_name: 'Mafó Code',
        description:
          'Client-side HTML, CSS and JavaScript playground with live preview, console and local projects.',
        theme_color: '#18191a',
        background_color: '#18191a',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'],
        // The language workers are large (ts.worker alone is ~5.9 MB). They are
        // fetched the first time the editor needs them and cached at runtime, so
        // the install payload stays small instead of downloading everything up front.
        globIgnores: [
          '**/ts.worker-*.js',
          '**/css.worker-*.js',
          '**/html.worker-*.js',
          '**/json.worker-*.js',
        ],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.*worker.*\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'monaco-workers',
              expiration: { maxEntries: 8 },
            },
          },
        ],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/jszip')) return 'jszip';
          if (id.includes('node_modules/dexie')) return 'dexie';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    reporters: 'default',
  },
});

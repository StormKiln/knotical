import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a new version waits until the student taps "Reload" in the toast
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Knotical: Basic Cruising study guide',
        short_name: 'Knotical',
        description: 'Study the Sail Canada Basic Cruising course: lessons, interactive diagrams and randomized quizzes.',
        theme_color: '#0f3a5c',
        background_color: '#f7fafb',
        display: 'standalone',
        // relative to the manifest, so they follow the /knotical/ subpath (hash routes live after the start URL)
        id: './',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // app shell, every lazy chunk, and the latin font files (woff2 only; the woff fallbacks are skipped).
        // main.tsx imports only the latin subsets, so no latin-ext or vietnamese files are emitted.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        // the map library (about 1 MB) is for an online-only panel, so it is fetched on demand rather than precached
        globIgnores: ['**/LiveChartMap-*'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // The live chart's map tiles (tile.openstreetmap.org, tiles.openseamap.org) are never cached: no runtime
        // caching routes here, and tiles are not in the precache glob. src/lib/liveChart.test.ts guards this.
        runtimeCaching: [],
      },
    }),
  ],
  build: {
    // Raised for one chunk only: LiveChartMap (maplibre-gl, about 1.08 MB, a single prebuilt file that cannot be split),
    // loaded only when the live-chart panel is opened (#435). Vite has no per-chunk limit, so
    // scripts/check-chunk-sizes.mjs (make check-preloads) keeps the default 500 kB for every other chunk.
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        // Groups below no longer pull in their dependencies, so a module can land in a different
        // chunk from the code that imports it. Strict order keeps module evaluation in import order
        // across chunks (without it, shared modules are read before they are initialised).
        strictExecutionOrder: true,
        // the course text is the bulk of the app; separate chunks keep each under the 500 kB warning as it grows
        codeSplitting: {
          // By default a group also swallows everything its modules import, which put React, the router
          // and framer-motion inside the course chunks and made the home page load all course content.
          includeDependenciesRecursively: false,
          groups: [
            // the libraries every page needs; uqr (crew QR) and canvas-confetti (quiz) stay in their own lazy chunks
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 10,
            },
            // Course content is not grouped: each sectionsX file is loaded on demand (content/load.ts, #295), so
            // Rolldown gives each its own chunk and puts what several share in shared chunks. Grouping the visuals or
            // widgets into one chunk would make every section page download all of them again.
          ],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    // Bank-wide tests resolve every generator many times; shared CI runners need more than the 5 s default.
    testTimeout: 30_000,
  },
})

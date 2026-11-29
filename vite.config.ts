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
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // the course text is the bulk of the app; two chunks keep each under the 500 kB warning as it grows
        codeSplitting: {
          // course content is large; keep each chunk under the 500 kB warning
          groups: [
            // label-the-diagram generators and the sail close-up data they read (shared by several sections)
            { name: 'course-labels', test: /[\\/]src[\\/](quiz[\\/]labels|content[\\/]sails|visuals[\\/]sailGeometry)\.ts$/ },
            { name: 'course-a', test: /[\\/]src[\\/]content[\\/]sectionsA\.tsx$/ },
            { name: 'course-late', test: /[\\/]src[\\/]content[\\/]sections[DE]\.tsx$/ },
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

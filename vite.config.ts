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
            // label-the-diagram generators and the sail close-up data they read (shared by several sections)
            { name: 'course-labels', test: /[\\/]src[\\/](quiz[\\/]labels|content[\\/]sails|visuals[\\/]sailGeometry)\.ts$/ },
            { name: 'course-a', test: /[\\/]src[\\/]content[\\/]sectionsA\.tsx$/ },
            { name: 'course-b', test: /[\\/]src[\\/]content[\\/]sectionsB\.tsx$/ },
            { name: 'course-c', test: /[\\/]src[\\/]content[\\/]sectionsC\.tsx$/ },
            { name: 'course-late', test: /[\\/]src[\\/]content[\\/]sections[DE]\.tsx$/ },
            // the diagrams and interactive widgets the sections import (shared, so not owned by one section chunk).
            // The home chart draws buoys, so Buoy and the modules it reads stay with the app code.
            // `make check-preloads` fails the build if the home page starts loading a course chunk again.
            { name: 'course-visuals', test: /[\\/]src[\\/]visuals[\\/](?!(Buoy|buoyBlink|lightRhythm|spec)\.)/ },
            { name: 'course-widgets', test: /[\\/]src[\\/]components[\\/]widgets[\\/]/ },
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

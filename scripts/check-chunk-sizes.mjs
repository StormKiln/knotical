// Fails when a built JS chunk is over Vite's default 500 kB warning size, other than the live chart's map chunk and its worker.
// vite.config.ts raises chunkSizeWarningLimit to 1100 for that one chunk (maplibre-gl, #435), which would otherwise
// hide every future oversize chunk; this keeps the 500 kB limit for the rest. Sizes are minified bytes, as Vite reports.
// Workers are emitted as .mjs, so those count too.
import { readdirSync, statSync } from 'node:fs'

const dir = new URL('../dist/assets/', import.meta.url)
const LIMIT = 500 * 1000
// the only chunks allowed over LIMIT: the live chart's map and maplibre's prebuilt web worker (#435), which still fit under
// vite.config.ts's chunkSizeWarningLimit
const EXEMPT = /^(LiveChartMap|maplibre-gl-worker)-[\w-]+\.m?js$/
const EXEMPT_LIMIT = 1100 * 1000

const chunks = readdirSync(dir).filter(f => /\.m?js$/.test(f))
if (chunks.length === 0) {
  console.error('check-chunk-sizes: no JS chunks found in dist/assets (run make build first)')
  process.exit(1)
}
const bad = chunks
  .map(f => ({ f, size: statSync(new URL(f, dir)).size }))
  .filter(({ f, size }) => size > (EXEMPT.test(f) ? EXEMPT_LIMIT : LIMIT))
if (bad.length > 0) {
  console.error('check-chunk-sizes: chunks over the size limit:')
  for (const { f, size } of bad) console.error(`  ${f}: ${(size / 1000).toFixed(2)} kB`)
  console.error('Split the chunk (vite.config.ts codeSplitting) or load it lazily. Only the live chart map and its worker may exceed 500 kB.')
  process.exit(1)
}
console.log(`check-chunk-sizes: ok (${chunks.length} chunks, none over 500 kB except the live chart map and its worker)`)

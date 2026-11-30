// Fails when the built home page would load course content, or the heavy 3D and map libraries (#414), before it paints.
// Every <script> and modulepreload in dist/index.html runs on every page, including #/.
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+\.js)"/g)].map(m => m[1])
// chunk names from vite.config.ts codeSplitting groups, plus the shared quiz/content chunks, three.js and the live chart map
const course = /\/(course-[\w-]+|sections[A-Z]|itemId|terms|three|three-core|three-react|LiveChartMap)-[\w-]+\.js$/
const bad = loaded.filter(f => course.test(f))
if (loaded.length === 0) {
  console.error('check-preloads: no scripts found in dist/index.html')
  process.exit(1)
}
if (bad.length > 0) {
  console.error(`check-preloads: the home page loads course or heavy library chunks:\n  ${bad.join('\n  ')}`)
  console.error('A module the app shell imports was pulled into a course group in vite.config.ts, or imports three.js or the map.')
  process.exit(1)
}
console.log(`check-preloads: ok (${loaded.length} scripts, no course, 3D or map chunks)`)

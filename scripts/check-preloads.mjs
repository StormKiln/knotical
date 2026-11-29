// Fails when the built home page would load course content before it paints.
// Every <script> and modulepreload in dist/index.html runs on every page, including #/.
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+\.js)"/g)].map(m => m[1])
// chunk names from vite.config.ts codeSplitting groups, plus the shared quiz/content chunks
const course = /\/(course-[\w-]+|sections[A-Z]|itemId|terms)-[\w-]+\.js$/
const bad = loaded.filter(f => course.test(f))
if (loaded.length === 0) {
  console.error('check-preloads: no scripts found in dist/index.html')
  process.exit(1)
}
if (bad.length > 0) {
  console.error(`check-preloads: the home page loads course chunks:\n  ${bad.join('\n  ')}`)
  console.error('A module the app shell imports was pulled into a course group in vite.config.ts.')
  process.exit(1)
}
console.log(`check-preloads: ok (${loaded.length} scripts, no course chunks)`)

// Renders the PWA icon PNGs from public/favicon.svg. Run via `make icons`; outputs are committed.
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const NAVY = '#0f3a5c'
// the logo's own shapes without the <svg> wrapper, drawn on a 64x64 grid
const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')

/** Logo scaled about the centre of the 64 grid onto a square canvas. */
const compose = (size, { bg, scale }) => {
  const shift = 32 * (1 - scale)
  const back = bg ? `<rect width="64" height="64" fill="${bg}"/>` : ''
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">${back}<g transform="translate(${shift} ${shift}) scale(${scale})">${inner}</g></svg>`,
  )
}

const out = new URL('../public/', import.meta.url)
const jobs = [
  // "any": the round logo on transparent
  ['pwa-192.png', 192, { scale: 1 }],
  ['pwa-512.png', 512, { scale: 1 }],
  // maskable: full-bleed navy, logo inside the central 80% safe zone
  ['pwa-maskable-512.png', 512, { bg: NAVY, scale: 0.7 }],
  // iOS ignores transparency and applies its own rounding: full-bleed navy
  ['apple-touch-icon.png', 180, { bg: NAVY, scale: 0.8 }],
]
for (const [name, size, opts] of jobs) {
  await sharp(compose(size, opts), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toFile(new URL(name, out).pathname)
  console.log('wrote public/' + name)
}

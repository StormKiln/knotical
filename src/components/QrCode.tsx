import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { encode } from 'uqr'

/** A QR code as one SVG path (no images, nothing sent anywhere). Phones scan it with the ordinary camera app. */
export function QrCode({ text, label, size = 220 }: { text: string; label: string; size?: number }) {
  const reduce = useReducedMotion()
  const qr = useMemo(() => {
    try {
      const { data, size: n } = encode(text, { ecc: 'M', border: 0 })
      let d = ''
      data.forEach((row, y) => {
        for (let x = 0; x < n; x++) {
          if (!row[x]) continue
          let w = 1
          while (x + w < n && row[x + w]) w++
          d += `M${x} ${y}h${w}v1h-${w}z`
          x += w - 1
        }
      })
      return { d, n }
    } catch {
      return undefined // too long for a QR code
    }
  }, [text])
  if (!qr) return null
  const quiet = 3
  const box = qr.n + quiet * 2
  return (
    <motion.svg
      key={text}
      viewBox={`0 0 ${box} ${box}`}
      width={size}
      height={size}
      className="qr"
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      initial={reduce ? false : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22 }}
    >
      <rect width={box} height={box} fill="#fff" />
      <path d={qr.d} transform={`translate(${quiet} ${quiet})`} fill="#0f3a5c" />
    </motion.svg>
  )
}

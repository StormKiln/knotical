import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../lib/motion'
import { blinkFrames, COLOUR_HEX, cyclePeriod, describe, parseCharacter, segments, spellOut } from './lightRhythm'

const W = 360
const BAR_X = 56
const BAR_W = W - BAR_X - 10
const BAR_Y = 18
const BAR_H = 18

/** How many seconds of the light the bar shows: a few periods, or about ten seconds of a quick light. */
const windowFor = (p: number) => (p < 3 ? p * Math.ceil(10 / p) : p * 2.5)

/**
 * A light character drawn the way Chart 1 draws it: a dark band with the light spells cut out of it and a bracket
 * under one period, plus a lamp blinking the same rhythm in real time (steady when the reader prefers reduced motion).
 */
/**
 * `neutral` labels it by its spells of light and dark instead of naming the class, for questions that ask the class.
 */
export function LightCharBar({ char, lamp = true, neutral = false, bar = true, paused = false, className }: { char: string; lamp?: boolean; neutral?: boolean; bar?: boolean; paused?: boolean; className?: string }) {
  const c = parseCharacter(char)
  const p = cyclePeriod(c)
  const segs = segments(c)
  const fixed = c.cls === 'F'
  const win = fixed ? 10 : windowFor(p)
  const k = BAR_W / win
  const colour = COLOUR_HEX[c.colour ?? 'W']
  const reduce = useReducedMotion()
  const lampRef = useRef<SVGCircleElement>(null)
  const headRef = useRef<SVGLineElement>(null)
  const anims = useRef<Animation[]>([])
  const pausedNow = useRef(paused)
  useEffect(() => {
    pausedNow.current = paused
  })

  // the lamp and the playhead start together, so they stay in step; `bar` is a dependency so the playhead
  // that appears when a lamp-only question is answered starts in step with the lamp
  useEffect(() => {
    const el = lampRef.current
    const head = headRef.current
    if (fixed || reduce || !el || typeof el.animate !== 'function') return
    const opts = { duration: p * 1000, iterations: Infinity }
    const a = el.animate(blinkFrames(parseCharacter(char), 0.1), opts)
    const b = head?.animate([{ transform: 'translateX(0px)' }, { transform: `translateX(${p * k}px)` }], { ...opts, easing: 'linear' })
    anims.current = b ? [a, b] : [a]
    if (pausedNow.current) for (const x of anims.current) x.pause()
    return () => {
      a.cancel()
      b?.cancel()
      anims.current = []
    }
  }, [char, p, k, fixed, reduce, bar])
  useEffect(() => {
    for (const x of anims.current) {
      if (paused) x.pause()
      else x.play()
    }
  }, [paused])

  const rects: { x: number; w: number }[] = []
  if (fixed) rects.push({ x: 0, w: win })
  else
    for (let start = 0; start < win; start += p) {
      let t = start
      for (const s of segs) {
        if (s.on && t < win) rects.push({ x: t, w: Math.min(s.s, win - t) })
        t += s.s
      }
    }

  const label = neutral ? spellOut(c) : describe(c)
  const explicit = c.period !== undefined
  const narrow = p * k < 100
  return (
    <svg viewBox={bar ? `0 0 ${W} ${fixed ? 46 : 70}` : '0 7 48 40'} className={`light-rhythm${bar ? '' : ' light-rhythm-lamponly'}${className ? ` ${className}` : ''}`} role="img" aria-label={label}>
      {lamp && (
        <g aria-hidden>
          <circle cx="24" cy={BAR_Y + BAR_H / 2} r="17" fill="#0f2233" />
          <circle ref={lampRef} cx="24" cy={BAR_Y + BAR_H / 2} r="10" fill={colour} style={{ filter: `drop-shadow(0 0 6px ${colour})` }} className="light-rhythm-lamp" />
        </g>
      )}
      {bar && (
      <g aria-hidden className={lamp && !reduce ? 'light-rhythm-bar-in' : undefined}>
        <rect x={BAR_X} y={BAR_Y} width={BAR_W} height={BAR_H} rx="2" fill="#1c2733" />
        {rects.map((r, i) => (
          <rect key={i} x={BAR_X + r.x * k} y={BAR_Y + 3} width={Math.max(1.2, r.w * k)} height={BAR_H - 6} rx="1" fill={colour} />
        ))}
        {!fixed && (
          <>
            <line ref={headRef} x1={BAR_X} x2={BAR_X} y1={BAR_Y - 5} y2={BAR_Y + BAR_H + 5} stroke="var(--magenta, #b0157a)" strokeWidth="2" className="light-rhythm-head" style={{ opacity: reduce || !lamp ? 0 : 1 }} />
            <path d={`M${BAR_X} ${BAR_Y + BAR_H + 8} v8 H${BAR_X + p * k} v-8`} fill="none" stroke="#4a5967" strokeWidth="1.5" />
            <text x={narrow ? BAR_X : BAR_X + (p * k) / 2} y={BAR_Y + BAR_H + 32} textAnchor={narrow ? 'start' : 'middle'} className="light-rhythm-period">
              {explicit ? `period ${p} s` : p <= 1 ? `${Math.round(60 / p)} flashes a minute` : `one cycle, about ${p} s`}
            </text>
          </>
        )}
      </g>
      )}
    </svg>
  )
}

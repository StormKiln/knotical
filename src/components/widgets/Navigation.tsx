import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import { Buoy, LIGHT } from '../../visuals/Buoy'
import type { BuoyKind, ChartSym } from '../../visuals/spec'
import { BUOYS } from '../../content/buoys'
import { ChartSymbol, SYMBOL_INFO } from '../../visuals/ChartSymbol'
import { CurrentGraph, TideGraph } from '../../visuals/TideGraph'
import { currentAt, currentPhase, CURRENT_SPAN, fmt, inCurrentTable, tideAt, tideTrendText } from '../../visuals/tides'
import { ChannelChart } from '../../visuals/Channel'
import { RangeView } from '../../visuals/RangeView'
import { rangeCaption, rangeView } from '../../visuals/range'
import { LightCharBar } from '../../visuals/LightCharBar'
import { describe, family, format, LIGHT_EXAMPLES, lightDark, nationalForm, parseCharacter } from '../../visuals/lightRhythm'
import { LiveReadout } from '../LiveReadout'
import { FigScroll } from '../FigScroll'
import { Tabs } from '../Tabs'
import { TimePlayer } from './TimePlayer'

export function BuoyGallery({ kinds }: { kinds: BuoyKind[] }) {
  const [at, setAt] = useState(0)
  const sel = kinds[at]
  const info = BUOYS[sel]
  return (
    <div className="widget buoys">
      <Tabs
        label="Buoy types"
        variant="cards"
        value={at}
        onChange={setAt}
        items={kinds.map(k => ({
          id: k,
          label: (
            <>
              <span aria-hidden>
                <Buoy kind={k} num={k === 'port' ? 3 : k === 'starboard' ? 4 : undefined} size={84} lit={sel === k} />
              </span>
              <span>{BUOYS[k].name.replace(/ buoy$/, '')}</span>
              <span className="sr-only"> buoy</span>
            </>
          ),
        }))}
      >
      <AnimatePresence mode="wait">
        <motion.div key={sel} className="buoy-detail" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}>
          <div className="buoy-night">
            <Buoy kind={sel} num={sel === 'port' ? 3 : sel === 'starboard' ? 4 : undefined} size={150} />
          </div>
          <div>
            <p className="buoy-name">{info.name}</p>
            <p>{info.desc}</p>
            {info.pass && <p className="buoy-pass">{info.pass}</p>}
            {LIGHT[sel] && <p className="buoy-light-label">Typical light: {LIGHT[sel]!.label}</p>}
          </div>
        </motion.div>
      </AnimatePresence>
      </Tabs>
    </div>
  )
}

export function CardinalExplorer() {
  const [sel, setSel] = useState<'N' | 'E' | 'S' | 'W'>('N')
  const pos = { N: [0, -110], E: [110, 0], S: [0, 110], W: [-110, 0] } as const
  const mnemonic = {
    N: 'Both cones point up, to the north. Black on top.',
    S: 'Both cones point down, to the south. Black on the bottom.',
    E: 'Cones point apart, like an egg on end. Black top and bottom.',
    W: 'Cones point together, like a wineglass (or a W on its side). Black in the middle.',
  }
  return (
    <div className="widget cardinal">
      <svg viewBox="-170 -170 340 340" className="cardinal-svg" role="group" aria-label="Cardinal buoys around a danger">
        <circle r="160" fill="#e6f1f8" />
        <line x1="-150" y1="-150" x2="150" y2="150" stroke="#7fb3d5" strokeDasharray="4 5" />
        <line x1="150" y1="-150" x2="-150" y2="150" stroke="#7fb3d5" strokeDasharray="4 5" />
        {(['N', 'E', 'S', 'W'] as const).map(k => {
          const [x, y] = pos[k]
          const c = ({ N: 0, E: 90, S: 180, W: 270 } as const)[k]
          const pt = (d: number) => `${Math.sin((d * Math.PI) / 180) * 160} ${-Math.cos((d * Math.PI) / 180) * 160}`
          return (
            <g key={k}>
              {sel === k && <motion.path d={`M0 0 L${pt(c - 45)} A160 160 0 0 1 ${pt(c + 45)} Z`} fill="#1f8a4c" initial={{ opacity: 0 }} animate={{ opacity: 0.16 }} />}
              <g transform={`translate(${x - 26} ${y - 52})`} onClick={() => setSel(k)} style={{ cursor: 'pointer' }} role="button" aria-label={`${k} cardinal`} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setSel(k)}>
                <Buoy kind={k} size={88} lit={sel === k} />
              </g>
              <text x={x * 1.33} y={y * 1.33 + 5} textAnchor="middle" className="dial-label strong">
                {k}
              </text>
            </g>
          )
        })}
        <path d="M0 -22 L22 0 L0 22 L-22 0 Z" fill="#f2c230" stroke="#1c2733" strokeWidth="1.5" />
        <text y="4" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1c2733" fontFamily="IBM Plex Sans Condensed">
          DANGER
        </text>
      </svg>
      <div className="cardinal-detail">
        <p className="buoy-name">{BUOYS[sel].name}</p>
        <p>{BUOYS[sel].desc}</p>
        <p className="buoy-pass">{BUOYS[sel].pass}</p>
        <p>{mnemonic[sel]}</p>
        <p className="hint">Tap a buoy. The green wedge shows where the safe water is. Lights follow a clock face: 3 flashes east, 6 south, 9 west, continuous north.</p>
      </div>
    </div>
  )
}

export function SymbolGallery({ syms }: { syms: ChartSym[] }) {
  const [flipped, setFlipped] = useState<Set<ChartSym>>(new Set())
  return (
    <div className="widget symbols">
      <p className="widget-sub">Guess each symbol, then tap to check.</p>
      <div className="symbol-grid">
        {syms.map(s => {
          const on = flipped.has(s)
          return (
            <button key={s} className={`symbol-card${on ? ' on' : ''}`} onClick={() => setFlipped(f => {
              const n = new Set(f)
              if (n.has(s)) n.delete(s)
              else n.add(s)
              return n
            })}>
              <ChartSymbol sym={s} size={72} />
              <span className="symbol-text">
                {on ? (
                  <>
                    <strong>{SYMBOL_INFO[s].name}</strong>
                    <span>{SYMBOL_INFO[s].meaning}</span>
                  </>
                ) : (
                  <span className="recall-hidden">What is this?</span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const FAMILY_RULE = {
  fixed: 'Never dark: a fixed light.',
  flashing: 'Less light than dark in each period, so it belongs to the flashing family.',
  occulting: 'More light than dark in each period, so it is occulting: a light that is mostly on, broken by short eclipses.',
  isophase: 'Light and dark exactly equal, so it is isophase.',
}

export function LightCharExplorer() {
  const [sel, setSel] = useState(LIGHT_EXAMPLES[9].char)
  const c = parseCharacter(sel)
  const fam = family(c)
  const { light, dark } = lightDark(c)
  const nat = nationalForm(c)
  const total = light + dark
  const s1 = (x: number) => `${Math.round(x * 10) / 10} s`
  return (
    <div className="widget light-explorer">
      <p className="widget-sub">Pick a light character. The bar is drawn the way Chart 1 draws it: dark band, light spells cut out, a bracket under one period.</p>
      <div className="chips" role="group" aria-label="Light characters">
        {LIGHT_EXAMPLES.map(e => (
          <button key={e.char} type="button" className={`chip${sel === e.char ? ' on' : ''}`} aria-pressed={sel === e.char} onClick={() => setSel(e.char)}>
            {e.short}
          </button>
        ))}
      </div>
      <div className="light-explorer-stage">
        <LightCharBar key={sel} char={sel} />
      </div>
      <div className="light-explorer-detail" aria-live="polite">
        <p className="light-explorer-abbr">
          <strong>{format(c)}</strong>
          {nat && <span> · Canadian charts may print {[nat, c.colour, c.period !== undefined ? `${c.period}s` : undefined].filter(Boolean).join(' ')}</span>}
        </p>
        <p>{describe(c)}.</p>
        {fam !== 'fixed' && (
          <div className="light-split" aria-hidden>
            <span className="light-split-on" style={{ flexGrow: light / total }}>
              light {s1(light)}
            </span>
            <span className="light-split-off" style={{ flexGrow: dark / total }}>
              dark {s1(dark)}
            </span>
          </div>
        )}
        <p className={`light-family fam-${fam}`}>
          {fam !== 'fixed' && <span className="sr-only">Each period has {s1(light)} of light and {s1(dark)} of dark. </span>}
          {FAMILY_RULE[fam]}
        </p>
      </div>
    </div>
  )
}

export function TideExplorer() {
  const [time, setTime] = useState(14 * 60 + 9)
  const [dst, setDst] = useState(true)
  const [charted, setCharted] = useState(6)
  const h = tideAt(time)
  const depth = charted + h
  const keel = 5.5
  const scale = 9
  return (
    <div className="widget tide">
      <div className="tide-top">
        <label className="toggle">
          <input type="checkbox" checked={dst} onChange={e => setDst(e.target.checked)} />
          <span>Show daylight saving time (add 1 hour)</span>
        </label>
        <label className="num-input">
          Charted depth
          <input type="number" min={0} max={30} value={charted} onChange={e => setCharted(Math.max(0, Math.min(30, +e.target.value)))} /> ft
        </label>
      </div>
      <TideGraph time={time} dst={dst} onTime={setTime} />
      <input className="tide-range" type="range" min={0} max={1439} value={time} onChange={e => setTime(+e.target.value)} aria-label="Time of day for the tide explorer" aria-valuetext={`${fmt(time + (dst ? 60 : 0))} ${dst ? 'DST' : 'PST'}, tide ${tideTrendText(time)}, ${h.toFixed(1)} ft`} />
      <TimePlayer time={time} onTime={setTime} what="tide explorer" />
      <div className="tide-section">
        <svg viewBox="0 0 320 240" role="img" aria-label="Cross-section showing water depth">
          <rect width="320" height="240" fill="#f7fafb" />
          <rect x="0" y={200 - depth * scale} width="320" height={depth * scale + 40} fill="#7fb3d5" opacity=".6" />
          <line x1="0" x2="320" y1={200 - charted * scale} y2={200 - charted * scale} stroke="#1c2733" strokeDasharray="5 4" />
          <text x="6" y={200 - charted * scale - 5} className="axis-label" style={{ fill: 'var(--ink)' }}>
            chart datum
          </text>
          <path d="M0 200 Q160 196 320 204 V240 H0 Z" fill="#c9a96b" />
          <g transform={`translate(160 ${200 - depth * scale})`}>
            <path d="M-50 -14 L50 -14 L40 6 L-42 6 Z" fill="#fff" stroke="#1c2733" strokeWidth="1.5" />
            <path d={`M-8 6 L8 6 L6 ${keel * scale - 6} L-6 ${keel * scale - 6} Z`} fill="#33475b" />
            <line x1="0" y1="-14" x2="0" y2="-80" stroke="#1c2733" strokeWidth="2" />
          </g>
          <g>
            <line x1="290" x2="290" y1={200 - depth * scale} y2="200" stroke="#0f3a5c" strokeWidth="2" />
            <text x="284" y={200 - (depth * scale) / 2 + 14} textAnchor="end" className="pt-label">
              {depth.toFixed(1)} ft
            </text>
          </g>
        </svg>
        <LiveReadout className="tide-read">
          <p className="big">{fmt(time + (dst ? 60 : 0))} {dst ? 'DST' : 'PST'}</p>
          <p>
            Tide height: <strong>{h.toFixed(1)} ft</strong> above chart datum, {tideTrendText(time)}
          </p>
          <p>
            Actual depth = charted depth + tide height = {charted} + {h.toFixed(1)} = <strong>{depth.toFixed(1)} ft</strong>
          </p>
          {depth < keel + 1 && <p className="warn-text">Too shallow for a 5.5 ft keel!</p>}
        </LiveReadout>
      </div>
    </div>
  )
}

export function CurrentExplorer() {
  const [time, setTime] = useState(10 * 60)
  const [dst, setDst] = useState(true)
  const known = inCurrentTable(time)
  // outside the table an ebb is running at an unknown rate: animate a gentle ebb, but don't quote a number
  const r = known ? currentAt(time) : -2
  // the current arrows flow only while the picture is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const reduce = useReducedMotion()
  return (
    <div className="widget current">
      <label className="toggle">
        <input type="checkbox" checked={dst} onChange={e => setDst(e.target.checked)} />
        <span>Show daylight saving time</span>
      </label>
      <FigScroll min={460} label="Current graph">
        <CurrentGraph time={time} dst={dst} onTime={setTime} />
      </FigScroll>
      <input className="tide-range" type="range" min={0} max={1439} value={time} onChange={e => setTime(+e.target.value)} aria-label="Time of day for the current explorer" aria-valuetext={`${fmt(time + (dst ? 60 : 0))} ${dst ? 'DST' : 'PST'}, ${Math.abs(r) < 0.3 ? 'slack water' : `${r > 0 ? 'flood' : 'ebb'} ${Math.abs(r).toFixed(1)} knots`}`} />
      <TimePlayer time={time} onTime={setTime} what="current explorer" />
      <div className="current-read">
        <svg ref={onScreenRef} viewBox="0 0 320 90" className="current-flow" role="img" aria-label="Water flow in the pass">
          <rect width="320" height="90" rx="8" fill="#cfe6f3" />
          <path d="M0 0 H320 V14 Q160 26 0 14 Z M0 90 H320 V76 Q160 64 0 76 Z" fill="#e9d5a1" />
          {!reduce && onScreen &&
            Math.abs(r) > 0.3 &&
            [...Array(7)].map((_, i) => (
              <motion.path
                key={`${Math.sign(r)}-${i}`}
                d={r > 0 ? 'M0 0 l14 0 m-5 -5 l5 5 l-5 5' : 'M14 0 l-14 0 m5 -5 l-5 5 l5 5'}
                stroke="#0f3a5c"
                strokeWidth="2"
                fill="none"
                initial={{ x: r > 0 ? -20 : 340, y: 24 + (i % 4) * 14 }}
                animate={{ x: r > 0 ? 340 : -20 }}
                transition={{ duration: 6 / Math.max(1, Math.abs(r)), repeat: Infinity, delay: i * 0.4, ease: 'linear' }}
              />
            ))}
        </svg>
        <LiveReadout>
          <p className="big">{fmt(time + (dst ? 60 : 0))} {dst ? 'DST' : 'PST'}</p>
          <p>
            {!known
              ? `Outside the table’s turns (${fmt(CURRENT_SPAN[0] + (dst ? 60 : 0))}–${fmt(CURRENT_SPAN[1] + (dst ? 60 : 0))}): an ebb is running, setting 270° true, ${time < CURRENT_SPAN[0] ? 'easing towards the next slack' : 'building after the last slack'}. This table doesn’t give its rate.`
              : Math.abs(r) < 0.3
                ? 'Slack water: the current is turning.'
                : `${r > 0 ? 'Flood' : 'Ebb'} current, about ${Math.abs(r).toFixed(1)} knots, setting ${r > 0 ? '090° true' : '270° true'}, ${{ building: 'building from slack towards the maximum', max: 'at its maximum', easing: 'slowing towards slack', slack: 'slowing towards slack' }[currentPhase(time)]}.`}
          </p>
        </LiveReadout>
      </div>
    </div>
  )
}

/**
 * Ranges (#238): move the boat across the leading line and watch the plan view and the helm's-eye view together.
 * The steering advice comes from the geometry in range.ts, not a lookup table.
 */
export function RangeExplorer() {
  const [offset, setOffset] = useState(-30)
  const [night, setNight] = useState(false)
  const v = rangeView(offset)
  const where = offset === 0 ? 'on the line' : `${Math.abs(offset)} m ${offset < 0 ? 'left' : 'right'} of the line`
  const advice =
    v.steer === 'hold'
      ? 'On the range: the rear mark sits directly above the front one. Hold your course.'
      : `The rear mark appears to the ${v.gap < 0 ? 'left' : 'right'} of the front one, towards your side of the line. Steer ${v.steer}, towards the front mark, until the rear is directly above it.`
  return (
    <div className="widget range-explorer">
      <div className="range-ex-views">
        <figure>
          <ChannelChart spec={{ bif: 'GRG', routes: [], range: { offset }, symbols: 'chart' }} size={300} />
          <figcaption>On the chart</figcaption>
        </figure>
        <figure>
          <div className="range-ex-helm">
            <RangeView offset={offset} night={night} size={340} />
          </div>
          <figcaption>From the helm, looking up the range{night ? ' at night' : ''}</figcaption>
        </figure>
      </div>
      <div className="range-ex-controls">
        <label className="range">
          <span>
            Your boat: <strong>{where}</strong>
          </span>
          <input type="range" min={-60} max={60} step={5} value={offset} onChange={e => setOffset(+e.target.value)} aria-valuetext={where} />
        </label>
        <div className="segmented" role="group" aria-label="Time of day">
          <button type="button" className={night ? '' : 'on'} aria-pressed={!night} onClick={() => setNight(false)}>
            Day: boards
          </button>
          <button type="button" className={night ? 'on' : ''} aria-pressed={night} onClick={() => setNight(true)}>
            Night: lights
          </button>
        </div>
      </div>
      <LiveReadout as="p" className={`range-ex-caption ${v.steer}`}>
        <strong>{rangeCaption(offset)}.</strong> {advice}
      </LiveReadout>
    </div>
  )
}

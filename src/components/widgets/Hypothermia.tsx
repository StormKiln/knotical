import { useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import '../../coldWater.css'
import { BodyFigure, DRESSED, HeatPack, PostureScene, type Palette } from '../../visuals/Body'
import type { BodyRegion } from '../../visuals/spec'
import { AFTERDROP, CORE_SPOTS, POSTURES, REGIONS, STAGES, TREAD_FASTER, heatWisps, nearestRegion, postureChoices, region, relativeSurvival, shiverAt, stageAt, type Posture } from './hypothermiaFacts'

/* ---------- body map: heat loss, rewarming, signs ---------- */

type Mode = 'loss' | 'treat' | 'signs'

const LOSS_TAG = {
  main: 'Main heat-loss area (handout answer)',
  also: 'Also loses a lot of heat',
  core: 'The core',
  limb: 'Cools first',
} as const

/** Blend two #rrggbb colours. */
export function mix(a: string, b: string, t: number) {
  const h = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  const k = Math.max(0, Math.min(1, t))
  return '#' + [0, 1, 2].map(i => Math.round(h(a, i) + (h(b, i) - h(a, i)) * k).toString(16).padStart(2, '0')).join('')
}

export function palette(v: number): Palette {
  const t = v / 100
  return {
    ...DRESSED,
    skin: t < 0.5 ? mix('#efc6a1', '#eadbd0', t * 2) : mix('#eadbd0', '#c4cfdc', (t - 0.5) * 2),
    extremity: t < 0.25 ? mix('#efc6a1', '#dfe3ea', t * 4) : mix('#dfe3ea', '#a9bdd6', (t - 0.25) / 0.75),
  }
}

export function HypothermiaBody() {
  const [mode, setMode] = useState<Mode>('loss')
  const [sel, setSel] = useState<BodyRegion>('groin')
  const [packs, setPacks] = useState<BodyRegion[]>([])
  const [last, setLast] = useState<BodyRegion | null>(null)
  const [cold, setCold] = useState(0)
  const svg = useRef<SVGSVGElement>(null)
  const reduce = useReducedMotion()

  const place = (r: BodyRegion) => {
    setLast(r)
    if (region(r).treat === 'core') setPacks(p => (p.includes(r) ? p : [...p, r]))
  }
  const dropped = (_: unknown, info: PanInfo) => {
    const el = svg.current
    if (!el) return
    const b = el.getBoundingClientRect()
    const cx = info.point.x - window.scrollX
    const cy = info.point.y - window.scrollY
    const r = nearestRegion(((cx - b.left) / b.width) * 240, ((cy - b.top) / b.height) * 420)
    if (r) place(r)
  }

  const stage = stageAt(cold)
  const st = STAGES[stage]
  const info = region(sel)
  const lastInfo = last ? region(last) : null
  const warmed = CORE_SPOTS.filter(r => packs.includes(r)).length
  const lastLimb = lastInfo?.treat === 'limb' ? lastInfo.id : null

  return (
    <div className={`widget hypo hypo-mode-${mode}`}>
      <Segmented
        label="Body map view"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'loss', label: 'Heat loss' },
          { value: 'treat', label: 'Warm them' },
          { value: 'signs', label: 'Signs' },
        ]}
      />
      <div className="hypo-grid">
        <div className="hypo-figure">
          {mode === 'loss' && <BodyFigure thermal selected={sel} onPick={setSel} label="Thermal map of the body. Choose an area to see how much heat it loses." />}
          {mode === 'treat' && (
            <>
              <BodyFigure svgRef={svg} face="cold" palette={palette(40)} shiver={0.4} packs={packs} wrongPack={lastLimb} selected={null} onPick={place} label="A person with mild hypothermia. Choose where to put a heat pack." />
              <div className="hypo-tray">
                <motion.div className="hypo-pack" drag dragSnapToOrigin dragMomentum={false} onDragEnd={dropped} whileDrag={{ scale: 1.25, rotate: -8 }} aria-hidden>
                  <svg viewBox="-16 -12 32 24" width="58" height="44">
                    <HeatPack x={0} y={0} />
                  </svg>
                </motion.div>
                <p className="hypo-tray-note">Drag the heat pack onto the body, or tap (or Tab to) an area.</p>
              </div>
            </>
          )}
          {mode === 'signs' && (
            <div className="hypo-signs-fig">
              <BodyFigure face={stage === 'severe' ? 'drowsy' : stage === 'mild' ? 'cold' : 'ok'} palette={palette(cold)} shiver={shiverAt(cold)} label={`A person: ${st.name.toLowerCase()}. Signs: ${st.signs.join(', ')}.`} />
              <AnimatePresence mode="wait" initial={false}>
                <motion.p key={stage} className={`hypo-says hypo-says-${stage}`} initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} aria-hidden>
                  {st.says}
                </motion.p>
              </AnimatePresence>
            </div>
          )}
        </div>

        <div className="hypo-panel">
          {mode === 'loss' && (
            <>
              <div className="thermal-key" aria-hidden>
                <span>Less heat lost</span>
                <i />
                <span>More</span>
              </div>
              <div className="chips">
                {REGIONS.map(r => (
                  <button key={r.id} className={`chip${sel === r.id ? ' on' : ''}`} aria-pressed={sel === r.id} onClick={() => setSel(r.id)}>
                    {r.name}
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={sel} className={`hypo-card loss-${info.loss}`} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
                  <p className="hypo-card-name">{info.name}</p>
                  <p className="tag">{LOSS_TAG[info.loss]}</p>
                  <p>{info.explore}</p>
                  {info.deckNote && <p className="hypo-deck-note">{info.deckNote}</p>}
                </motion.div>
              </AnimatePresence>
              <p className="widget-note">Exam answer: the main heat-loss areas are the groin, and the armpits and sides of the chest.</p>
            </>
          )}

          {mode === 'treat' && (
            <>
              <p className="widget-sub">Mild hypothermia: they’re shivering, with numb hands. Where do the heat packs go?</p>
              <div className="hypo-progress" role="img" aria-label={`Core warmed: ${warmed} of 3`}>
                {CORE_SPOTS.map(r => (
                  <span key={r} className={packs.includes(r) ? 'on' : ''}>
                    {region(r).name}
                  </span>
                ))}
              </div>
              <div aria-live="polite">
                <AnimatePresence mode="wait">
                  {lastInfo && (
                    <motion.div key={lastInfo.id + packs.length} className={`hypo-card verdict-${lastInfo.treat}`} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <p className="hypo-card-name">
                        {lastInfo.treat === 'core' ? '✓ ' : lastInfo.treat === 'limb' ? '✗ ' : ''}
                        {lastInfo.name}
                      </p>
                      <p>{lastInfo.treatNote}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
                {warmed === 3 && <p className="widget-note ok-text">Core warmed. Now keep them out of the wind, in dry clothes and wrapped up.</p>}
              </div>
              <button
                className="btn-text"
                onClick={() => {
                  setPacks([])
                  setLast(null)
                }}
              >
                Start again
              </button>
              <p className="widget-note">Three things NOT to do: warm the arms and legs, give alcohol, or massage or handle roughly.</p>
            </>
          )}

          {mode === 'signs' && (
            <>
              <label className="range">
                <span>
                  Core cooling: <strong>{st.name}</strong>
                </span>
                <input type="range" min={0} max={100} value={cold} onChange={e => setCold(+e.target.value)} aria-valuetext={st.name} />
              </label>
              <div className="hypo-scale" aria-hidden>
                <span>Normal</span>
                <span>Mild</span>
                <span>Severe</span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={stage} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
                  <ul className={`hypo-signs stage-${stage}`}>
                    {st.signs.map(s => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <div className={`hypo-card care-${stage}`}>
                    <p className="hypo-card-name">{st.care.title}</p>
                    <ul>
                      {st.care.steps.map(s => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  {st.warning && (
                    <p className="hypo-warning">
                      <strong>May appear dead:</strong> {st.warning}
                    </p>
                  )}
                  {st.donts && (
                    <div className="hypo-card hypo-donts">
                      <p className="hypo-card-name">Don’t</p>
                      <ul>
                        {st.donts.map(s => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                      <p className="hypo-afterdrop">{AFTERDROP}</p>
                    </div>
                  )}
                  {st.deckNote && <p className="hypo-deck-note">{st.deckNote}</p>}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- HELP, huddle, swim; tread water or drownproof without a PFD ---------- */

const VERDICT_CARD = { good: 'core', fair: 'cover', bad: 'limb' } as const
const VERDICT_SR = { good: 'longer', fair: 'shorter', bad: 'shortest' } as const

export function ColdWaterPositions() {
  const [pfd, setPfd] = useState(true)
  const [p, setP] = useState<Posture>('help')
  const [clothes, setClothes] = useState(true)
  const [hat, setHat] = useState(true)
  const [climb, setClimb] = useState(false)
  const reduce = useReducedMotion()
  const choices = postureChoices(pfd)
  const info = POSTURES[p]
  const gear = { clothes, hat, climb }
  const wearPfd = (on: boolean) => {
    setPfd(on)
    setP(on ? 'help' : 'tread')
  }
  const rows: { key: string; short: string; v: number; verdict: 'good' | 'fair' | 'bad' | 'ref'; on: boolean }[] = choices.map(k => ({ key: k, short: POSTURES[k].short, v: relativeSurvival(k, gear), verdict: POSTURES[k].verdict, on: k === p }))
  if (!pfd) rows.unshift({ key: 'still', short: 'Still, in a PFD', v: relativeSurvival('still', gear), verdict: 'ref', on: false })
  return (
    <div className="widget positions">
      <div className="positions-bar">
        <label className="toggle">
          <input type="checkbox" checked={pfd} onChange={e => wearPfd(e.target.checked)} />
          <span>Wearing a PFD</span>
        </label>
        <Segmented label="What you do in the water" value={p} onChange={setP} options={choices.map(k => ({ value: k, label: POSTURES[k].short }))} />
      </div>
      <div className="positions-bar positions-gear" role="group" aria-label="What you have on, and getting out">
        <label className="toggle">
          <input type="checkbox" checked={clothes} onChange={e => setClothes(e.target.checked)} />
          <span>Clothes on</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={hat} onChange={e => setHat(e.target.checked)} />
          <span>Hat on</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={climb} onChange={e => setClimb(e.target.checked)} />
          <span>Climb onto the hull</span>
        </label>
      </div>
      <PostureScene posture={p} clothes={clothes} hat={hat} climb={climb} wisps={heatWisps(p, gear)} />
      <div className="positions-body">
        <div aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={p + climb} className={`hypo-card verdict-${VERDICT_CARD[info.verdict]}`} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="hypo-card-name">{climb ? 'Partly out, on the hull' : info.name}</p>
              {climb ? (
                <p>Get out of the water as far as you can, as soon as you can, even partly onto a capsized hull or anything floating: air takes heat far more slowly than water. Do it before your arms stop working. And stay with the boat: it’s easier to spot than a head, and the shore is farther than it looks.</p>
              ) : (
                <p>{info.body}</p>
              )}
              {!clothes && <p className="warn-text">Keep your clothes on: the water trapped in them warms up and slows heat loss, and trapped air helps you float.</p>}
              {!hat && p !== 'drownproof' && <p className="warn-text">Hat and shoes on: your head stays out of the water, and an uncovered head keeps losing heat to the wind.</p>}
            </motion.div>
          </AnimatePresence>
          {!pfd && <p className="widget-note">HELP and the huddle need flotation to hold you still: with no PFD you have to keep moving to keep your head up.</p>}
        </div>
        <div className="survival">
          <p className="survival-title box-title" id="survival-title">
            Survival time, compared
          </p>
          <ul aria-labelledby="survival-title">
            {rows.map(r => (
              <li key={r.key} className={`${r.on ? 'on' : ''}${r.verdict === 'ref' ? ' ref' : ''}`}>
                <span className="survival-name">{r.short}</span>
                <span className="survival-track">
                  <motion.span className={`survival-fill ${r.verdict}`} initial={false} animate={{ width: `${r.v * 100}%` }} transition={{ duration: reduce ? 0 : 0.6 }} />
                </span>
                <span className="sr-only">{r.verdict === 'ref' ? 'for comparison' : VERDICT_SR[r.verdict]}</span>
              </li>
            ))}
          </ul>
          {!pfd && <p className="survival-fact">Treading water: cooling about {Math.round(TREAD_FASTER * 100)}% faster than keeping still in a PFD (course deck).</p>}
          <p className="widget-note">Bars show which way each choice pushes your survival time, not measured minutes. The handout answer: stay as still as possible, keep your clothing on, adopt HELP (or huddle with others). Your Section III slides add: hat and shoes on, get out as far as you can, stay with the boat, and tread water if you have no PFD.</p>
        </div>
      </div>
    </div>
  )
}

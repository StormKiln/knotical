import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { SailDiagram } from '../../visuals/SailDiagrams'
import { SAIL_DIAGRAMS, type Rig, type SailDiagramId } from '../../visuals/sailGeometry'
import { HEADSAILS, RIGS, type HeadsailId } from '../../content/sails'
import { Segmented } from '../ui'
import { StableSlot } from '../StableSlot'

type SailChoice = 'nested' | HeadsailId

const SAIL_OPTIONS: { value: SailChoice; label: string }[] = [{ value: 'nested', label: 'All' }, ...HEADSAILS.map(h => ({ value: h.id, label: `#${h.n}` }))]
const RIG_OPTIONS: { value: Rig; label: string }[] = [
  { value: 'fractional', label: 'Fractional' },
  { value: 'masthead', label: 'Masthead' },
]

/** A sail close-up with tappable parts: tap a dot or a name to see what it is. */
export function SailExplorer({ id }: { id: SailDiagramId }) {
  const reduce = useReducedMotion() ?? false
  const info = SAIL_DIAGRAMS[id]
  const [active, setActive] = useState<string>(info.parts[0].id)
  const [rig, setRig] = useState<Rig>('fractional')
  const [choice, setChoice] = useState<SailChoice>('nested')
  const part = info.parts.find(p => p.id === active)!
  const shown: HeadsailId[] = choice === 'nested' ? ['g1', 'j3', 's4'] : [choice]
  const one = choice === 'nested' ? null : HEADSAILS.find(h => h.id === choice)!
  const pick = (pid: string) => {
    setActive(pid)
    // a headsail that isn't drawn: bring back the full set so it can be seen
    if (['genoa', 'jib', 'stormjib'].includes(pid)) setChoice('nested')
  }
  return (
    <div className={`widget sail-explorer sx-${id}`}>
      {id === 'sailplan' && (
        <div className="sx-controls">
          <Segmented label="Headsails shown" value={choice} options={SAIL_OPTIONS} onChange={setChoice} />
          <Segmented label="Rig" value={rig} options={RIG_OPTIONS} onChange={setRig} />
        </div>
      )}
      <SailDiagram id={id} hotspots active={active} onPick={pick} rig={rig} sails={shown} animate={!reduce} label={`Diagram of ${info.title}. Tap a dot, or choose a name below.`} />
      {id === 'sailplan' && (
        <StableSlot sizes={[...HEADSAILS.map(h => <SailCaption key={h.id} one={h} rig={rig} />), ...RIG_OPTIONS.map(r => <SailCaption key={r.value} one={null} rig={r.value} />)]}>
          <SailCaption one={one} rig={rig} live />
        </StableSlot>
      )}
      <StableSlot
        sizes={info.parts.map(p => (
          <div key={p.id} className="sx-card">
            <p className="anatomy-name">{p.name}</p>
            <p>{p.def}</p>
          </div>
        ))}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={part.id} className="sx-card" aria-live="polite" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.16 }}>
            <p className="anatomy-name">{part.name}</p>
            <p>{part.def}</p>
          </motion.div>
        </AnimatePresence>
      </StableSlot>
      <div className="chips" role="group" aria-label="Parts">
        {info.parts.map(p => (
          <button key={p.id} className={`chip${active === p.id ? ' on' : ''}`} aria-pressed={active === p.id} onClick={() => pick(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function SailCaption({ one, rig, live }: { one: (typeof HEADSAILS)[number] | null; rig: Rig; live?: boolean }) {
  return (
    <p className="sx-caption" aria-live={live ? 'polite' : undefined}>
      {one ? (
        <>
          <strong>{one.name}</strong>: {one.pct ? `${one.pct} of the foretriangle` : 'much smaller than the foretriangle'}. {one.wind}
        </>
      ) : (
        <>
          <strong>{rig === 'fractional' ? 'Fractional rig' : 'Masthead rig'}</strong>: {RIGS[rig]}
        </>
      )}
    </p>
  )
}

export const SailPlanExplorer = () => <SailExplorer id="sailplan" />
export const FurlerExplorer = () => <SailExplorer id="furler" />
export const SheetLeadExplorer = () => <SailExplorer id="sheetlead" />
export const SailPartsExplorer = () => <SailExplorer id="sailparts" />
export const ReefExplorer = () => <SailExplorer id="reef" />

import { useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import '../anchoring.css'
import { ANCHOR_TYPES, BOTTOM_LABEL, type AnchorBottom, type AnchorId, type Holding } from '../content/terms'

/**
 * Line drawings of the anchor types (Section VII Part B, slides 5–9; #232), the lesson's card grid, and slide 9's
 * holding-by-bottom table. Original drawings, upright with the ring at the top.
 */

const INK = '#1c2733'
const STEEL = '#8796a3'
const STEEL_LIGHT = '#c3ccd4'

const ART: Record<AnchorId, ReactNode> = {
  // pivoting twin flukes either side of the shank, a stock across the crown
  fluke: (
    <>
      <path d="M56 94 L30 94 L52 40 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M64 94 L90 94 L68 40 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <line x1="45" y1="68" x2="54" y2="92" stroke={INK} strokeWidth="1" opacity=".5" />
      <line x1="75" y1="68" x2="66" y2="92" stroke={INK} strokeWidth="1" opacity=".5" />
      <rect x="57" y="17" width="6" height="80" rx="2" fill={STEEL} stroke={INK} strokeWidth="1.5" />
      <rect x="48" y="90" width="24" height="10" rx="2" fill={STEEL} stroke={INK} strokeWidth="1.5" />
      <line x1="20" y1="104" x2="100" y2="104" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  // ploughshare blade on a hinged shank
  plough: (
    <>
      <line x1="94" y1="20" x2="50" y2="62" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <line x1="94" y1="20" x2="50" y2="62" stroke={STEEL} strokeWidth="5" strokeLinecap="round" />
      <path d="M46 58 C34 70 20 90 10 112 C30 108 52 104 76 100 C72 86 62 70 46 58 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 64 C40 80 26 98 10 112" fill="none" stroke={INK} strokeWidth="1.8" />
      <path d="M48 64 C58 76 68 88 76 100" fill="none" stroke={INK} strokeWidth="1" opacity=".5" />
      <circle cx="49" cy="62" r="6" fill={STEEL} stroke={INK} strokeWidth="2" />
    </>
  ),
  // dog-leg shank onto a three-pointed claw
  claw: (
    <>
      <path d="M30 16 L40 58 L60 90" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 16 L40 58 L60 90" fill="none" stroke={STEEL} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 74 Q16 102 42 106 L60 116 L78 106 Q104 102 108 74 Q94 90 76 90 L60 96 L44 90 Q26 90 12 74 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M44 92 L60 104 L76 92" fill="none" stroke={INK} strokeWidth="1" opacity=".5" />
    </>
  ),
  // the traditional anchor: stock across the top, curved arms with palms
  kedge: (
    <>
      <path d="M22 72 Q60 122 98 72" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M22 72 Q60 122 98 72" fill="none" stroke={STEEL} strokeWidth="4" strokeLinecap="round" />
      <path d="M14 80 L20 58 L32 76 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M106 80 L100 58 L88 76 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <rect x="57" y="16" width="6" height="82" rx="2" fill={STEEL} stroke={INK} strokeWidth="1.5" />
      <line x1="30" y1="26" x2="90" y2="26" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="28" cy="26" r="4" fill={INK} />
      <circle cx="92" cy="26" r="4" fill={INK} />
    </>
  ),
  // a shaft with four folding tines
  grapnel: (
    <>
      <path d="M60 84 Q72 100 80 84" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <path d="M60 84 Q48 100 40 84" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <rect x="57" y="17" width="6" height="68" rx="2" fill={STEEL} stroke={INK} strokeWidth="1.5" />
      <path d="M60 84 Q30 92 24 60" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M60 84 Q90 92 96 60" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M20 66 L24 54 L30 64" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M100 66 L96 54 L90 64" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <rect x="53" y="76" width="14" height="12" rx="3" fill={STEEL} stroke={INK} strokeWidth="1.5" />
    </>
  ),
  // an upturned bowl on a short shank
  mushroom: (
    <>
      <rect x="57" y="17" width="6" height="62" rx="2" fill={STEEL} stroke={INK} strokeWidth="1.5" />
      <path d="M18 100 Q60 50 102 100 Q60 90 18 100 Z" fill={STEEL_LIGHT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M30 94 Q60 64 90 94" fill="none" stroke={INK} strokeWidth="1" opacity=".45" />
    </>
  ),
}

/** One anchor. In a quiz the label must not give the type away; in the lesson it names it; '' hides it (decorative). */
export function AnchorPicture({ id, label, size }: { id: AnchorId; label?: string; size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="anchor-pic" {...(label === '' ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? 'A drawing of an anchor. Which type is it?' })}>
      {ART[id]}
      {/* the ring the rode shackles to; the plough and claw carry theirs at the end of an angled shank */}
      {id === 'plough' ? <circle cx="98" cy="15" r="5" fill="none" stroke={INK} strokeWidth="2.5" /> : id === 'claw' ? <circle cx="30" cy="12" r="5" fill="none" stroke={INK} strokeWidth="2.5" /> : <circle cx="60" cy="11" r="5" fill="none" stroke={INK} strokeWidth="2.5" />}
    </svg>
  )
}

/** The lesson's card grid: picture, strengths, weaknesses and typical use. */
export function AnchorTypeCards() {
  const reduce = useReducedMotion()
  return (
    <ul className="anchor-cards">
      {ANCHOR_TYPES.map((a, i) => (
        <motion.li key={a.id} className={`anchor-card${a.deck ? '' : ' extra'}`} initial={reduce ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -40px 0px' }} transition={{ duration: 0.35, delay: Math.min(i, 5) * 0.06 }}>
          <AnchorPicture id={a.id} label={`${a.name} anchor`} />
          <div>
            <h3>{a.name}</h3>
            <p>
              <strong>Good:</strong> {a.good}
            </p>
            <p>
              <strong>Watch out:</strong> {a.poor}
            </p>
            <p>
              <strong>Use:</strong> {a.use}
            </p>
            {a.sec9 && (
              <p className="anchor-sec9">
                <strong>Section IX slides:</strong> {a.sec9}
              </p>
            )}
          </div>
        </motion.li>
      ))}
    </ul>
  )
}

const BOTTOMS: AnchorBottom[] = ['mud', 'sand', 'weed', 'rock']
const HOLD_TEXT: Record<Holding, string> = { yes: 'Yes', fair: 'Fair', no: '–' }

/**
 * Slide 9 as a table (rows anchors, columns bottoms; text, not colour only). Pick a bottom to light up its column and
 * read out the anchors that hold there.
 */
export function HoldingTable() {
  const [bottom, setBottom] = useState<AnchorBottom | null>(null)
  const rows = ANCHOR_TYPES.filter(a => a.deck)
  const holders = bottom ? rows.filter(a => a.bottoms[bottom] !== 'no') : []
  return (
    <div className="widget holding">
      <div className="holding-pick" role="group" aria-label="Pick a bottom">
        <span>Pick a bottom:</span>
        {BOTTOMS.map(b => (
          <button key={b} type="button" className={`chip${bottom === b ? ' on' : ''}`} aria-pressed={bottom === b} onClick={() => setBottom(bottom === b ? null : b)}>
            {BOTTOM_LABEL[b]}
          </button>
        ))}
      </div>
      <div className="holding-wrap">
        <table className="holding-table">
          <caption>Where each anchor holds (Section VII Part B, slide 9)</caption>
          <thead>
            <tr>
              <th scope="col">Anchor</th>
              {BOTTOMS.map(b => (
                <th key={b} scope="col" className={bottom === b ? 'on' : undefined}>
                  {BOTTOM_LABEL[b]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(a => (
              <tr key={a.id}>
                <th scope="row">
                  <span className="holding-anchor">
                    <AnchorPicture id={a.id} label="" size={34} />
                    {a.name}
                  </span>
                </th>
                {a.id === 'grapnel' ? (
                  <td colSpan={3} className={`dinghy${bottom && bottom !== 'rock' ? ' on' : ''}`}>
                    Mainly for dinghies
                  </td>
                ) : (
                  BOTTOMS.slice(0, 3).map(b => <Cell key={b} h={a.bottoms[b]} on={bottom === b} />)
                )}
                <Cell h={a.bottoms.rock} on={bottom === 'rock'} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="holding-say" aria-live="polite">
        {bottom ? `${BOTTOM_LABEL[bottom]}: ${holders.map(a => `${a.name}${a.bottoms[bottom] === 'fair' ? ' (fair)' : ''}`).join(', ')}.` : 'Mud and clay hold best, sand is good; weed, rock and shale are poor for most anchors.'}
      </p>
    </div>
  )
}

function Cell({ h, on }: { h: Holding; on: boolean }) {
  return (
    <td className={`hold-${h}${on ? ' on' : ''}`}>
      {h === 'no' ? (
        <>
          <span aria-hidden="true">–</span>
          <span className="sr-only">No</span>
        </>
      ) : (
        HOLD_TEXT[h]
      )}
    </td>
  )
}

import { useId } from 'react'
import '../tackGybe.css'
import { WindArrow } from './TopBoat'
import { TackGybeBoat } from './TackGybeBoat'
import { FRAMES, SPEAKER, type Mode } from './tackGybe'
import { norm } from './sailing'

/** One frame of the tack or gybe animation as a still picture, for the order question's step-through (#387). */
export function TackGybeFrame({ mode, frame }: { mode: Mode; frame: number }) {
  const f = FRAMES[mode][frame]
  const rip = `tgf-ripple-${useId().replace(/:/g, '')}`
  const speaking = f.calls.map(c => c.who)
  const calls = f.calls.map(c => `${SPEAKER[c.who]}: “${c.text}”`).join('; ')
  return (
    <svg viewBox="-160 -160 320 320" className="tg-svg2 tg-frame" role="img" aria-label={`${f.title}. Heading ${Math.round(norm(f.heading))} degrees with the wind from the top.${calls ? ` Calls: ${calls}.` : ''}`}>
      <defs>
        <pattern id={rip} width="46" height="26" patternUnits="userSpaceOnUse">
          <path d="M2 14 q9 -6 18 0 t18 0" fill="none" stroke="#a9cfe6" strokeWidth="1.4" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect x="-160" y="-160" width="320" height="320" rx="16" className="tg-water" />
      <rect x="-160" y="-160" width="320" height="346" fill={`url(#${rip})`} className="tg-ripples" />
      <WindArrow x={-138} y={-152} len={40} />
      <TackGybeBoat heading={f.heading} tiller={f.tiller} boom={f.boom} jib={f.jib} flog={f.luff ? 0.6 : 0} luff={!!f.luff} winch={f.winch} crewSide={f.crewSide} jibAt={f.jibAt} speaking={speaking} boomAlert={!!f.safety} tillerAlert={f.id === 'helmsalee' || f.id === 'gybeho'} />
    </svg>
  )
}

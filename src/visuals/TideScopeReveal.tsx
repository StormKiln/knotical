import { TideGraph } from './TideGraph'
import { RodeFigure, TideSection } from './SetScenes'
import { tideAt } from './tides'
import type { TideReveal } from './spec'

/**
 * The pictures that show the answer to the existing typed tide and anchoring items (#384): the 14 July graph with the
 * time asked about marked, the boat over the seabed at that moment, and the rode paid out to the keyed length.
 */

export function TideRevealFigure({ reveal }: { reveal: TideReveal }) {
  const tide = reveal.height ?? (reveal.at !== undefined ? tideAt(reveal.at) : undefined)
  return (
    <div className="set-tide">
      {reveal.at !== undefined && <TideGraph time={reveal.at} also={reveal.also} dst />}
      {reveal.charted !== undefined && tide !== undefined && <TideSection charted={reveal.charted} tide={tide} />}
    </div>
  )
}

export function ScopeRevealFigure({ charted, rise, bow, ratio }: { charted: number; rise: number; bow: number; ratio: number }) {
  const rode = (charted + rise + bow) * ratio
  return <RodeFigure charted={charted} rise={rise} bow={bow} rode={rode} longest={Math.ceil((rode * 1.2) / 25) * 25} ratio={ratio} />
}

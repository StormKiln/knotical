import { useState } from 'react'
import { FleetView } from '../../visuals/FleetView'
import { BALLOON, explainBoat, FOUR_POWER, giveWayList, randomFleet } from '../../visuals/fleet'
import type { FleetScenario } from '../../visuals/spec'
import { Segmented } from '../ui'

type FleetMode = 'handout' | 'deck12' | 'random'
const SCENE: Record<FleetMode, () => FleetScenario> = { handout: () => BALLOON, deck12: () => FOUR_POWER, random: randomFleet }

/**
 * The handout's balloon puzzle (Section B Q1) as an exercise: pick a boat, tick every boat it must give way to,
 * then check. "Course slide 12" is the Section IV Part B deck's four power-driven boats; "Random" swaps in a fresh
 * 4–5 boat scene.
 */
export function BalloonPuzzle() {
  const [mode, setMode] = useState<FleetMode>('handout')
  const [scene, setScene] = useState<FleetScenario>(BALLOON)
  const [boat, setBoat] = useState(BALLOON.boats[0].label)
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState(false)
  const current = scene.boats.find(b => b.label === boat) ?? scene.boats[0]
  const answer = giveWayList(current, scene.boats)
  const right = checked && answer.length === ticked.size && answer.every(a => ticked.has(a))

  const reset = (s: FleetScenario, label = s.boats[0].label) => {
    setScene(s)
    setBoat(label)
    setTicked(new Set())
    setChecked(false)
  }
  const toggle = (l: string) => {
    setChecked(false)
    setTicked(t => {
      const n = new Set(t)
      if (n.has(l)) n.delete(l)
      else n.add(l)
      return n
    })
  }

  return (
    <div className="widget row-trainer balloon">
      <div className="row-head">
        <Segmented
          label="Which scene"
          value={mode}
          onChange={v => {
            setMode(v)
            reset(SCENE[v]())
          }}
          options={[
            { value: 'handout', label: 'Handout figure (8 boats)' },
            { value: 'deck12', label: 'Course slide 12' },
            { value: 'random', label: 'Random scene' },
          ]}
        />
      </div>
      {mode === 'deck12' ? (
        <p className="widget-sub">Four power-driven boats at about the same speed. A and C are heading the same way, C coming up from dead astern of A. B and D are ahead of them, crossing.</p>
      ) : (
        <p className="widget-sub">All the boats are heading for the balloon at about the same speed. Wind is from the top. Cream hulls are power-driven: D-style powerboats, and sailboats with their engine running (sails down).</p>
      )}
      <FleetView scenario={scene} focus={boat} />
      <p className="widget-sub">You are the skipper of:</p>
      <div className="chips" role="group" aria-label="Choose your boat">
        {scene.boats.map(b => (
          <button key={b.label} className={`chip${b.label === boat ? ' on' : ''}`} aria-pressed={b.label === boat} onClick={() => reset(scene, b.label)}>
            Boat {b.label}
          </button>
        ))}
      </div>
      <p className="widget-sub">Boat {boat} gives way to (tick every one; tick none if it gives way to no one):</p>
      <div className="chips" role="group" aria-label={`Boats that Boat ${boat} gives way to`}>
        {scene.boats
          .filter(b => b.label !== boat)
          .map(b => (
            <button key={b.label} className={`chip${ticked.has(b.label) ? ' on' : ''}`} aria-pressed={ticked.has(b.label)} onClick={() => toggle(b.label)}>
              {b.label}
            </button>
          ))}
      </div>
      <div className="row-opts">
        <button className="btn" onClick={() => setChecked(true)}>
          Check
        </button>
        {mode === 'random' && (
          <button className="btn-ghost" onClick={() => reset(randomFleet())}>
            New scene
          </button>
        )}
      </div>
      {checked && (
        <div className={`feedback ${right ? 'ok' : 'no'}`} role="status">
          <p>
            <strong>{right ? 'Correct.' : `Not quite: Boat ${boat} gives way to ${answer.length ? answer.join(', ') : 'no one'}.`}</strong> {explainBoat(current, scene.boats)}
          </p>
        </div>
      )}
      {mode === 'handout' && checked && <p className="widget-note">Handout answer key (p. 39): Boat C gives way to no one. It is the stand-on vessel over all the others and gets to the balloon first.</p>}
      {mode === 'deck12' && checked && (
        <p className="widget-note">
          Course answers (slide 12): A gives way to B, B to D, C to A and B, D to A and C. Look at A, B and D: A keeps clear of B, B of D, and D of A. It is a loop, so no boat is stand-on over all the others. Each pair still follows Rules 13 and 15, but with three or more boats everyone acts early and keeps a sharp lookout (Rules 2, 8 and 17).
        </p>
      )}
    </div>
  )
}

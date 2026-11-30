import { useState, type ReactNode } from 'react'
import { DndContext, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useReducedMotion } from '../../lib/motion'
import { BAG_CAPACITY, BAG_ITEMS, fits, itemById, judge, pack, unpack, used } from '../../lib/grabBag'
import '../../grabBag.css'

type Zone = 'bag' | 'boat'

function Chip({ id, zone, onTap, blocked }: { id: string; zone: Zone; onTap: () => void; blocked: boolean }) {
  const item = itemById(id)
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id })
  return (
    <li>
      <button
        type="button"
        ref={setNodeRef}
        {...listeners}
        className={`gb-chip${isDragging ? ' drag' : ''}${blocked ? ' full' : ''}`}
        style={{ transform: CSS.Translate.toString(transform) }}
        onClick={onTap}
        aria-disabled={blocked || undefined}
        aria-label={`${item.label}, takes ${item.size} ${item.size === 1 ? 'space' : 'spaces'}. ${zone === 'boat' ? 'Put in the bag' : 'Take out of the bag'}`}
      >
        <span>{item.label}</span>
        <small aria-hidden="true">{item.size}</small>
      </button>
    </li>
  )
}

function Zone({ zone, title, hint, children }: { zone: Zone; title: ReactNode; hint: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: zone })
  return (
    <section ref={setNodeRef} className={`gb-zone gb-${zone}${isOver ? ' over' : ''}`} aria-label={zone === 'bag' ? 'The grab bag' : 'Loose on the boat'}>
      <h4 className="gb-h">{title}</h4>
      <p className="gb-hint">{hint}</p>
      {children}
    </section>
  )
}

/**
 * Pack the grab bag (#425): tap an item, or drag it, between the boat and a bag with limited space, then check the
 * bag against the stowage lesson's grab-bag list. Missing items and items that don't belong are named, with the
 * lesson's reason for each.
 */
export default function GrabBagPacker() {
  const reduce = useReducedMotion() ?? false
  const [packed, setPacked] = useState<readonly string[]>([])
  const [checked, setChecked] = useState(false)
  const [said, setSaid] = useState('')
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }))

  const spaceUsed = used(packed)
  const loose = BAG_ITEMS.filter(i => !packed.includes(i.id))
  const verdict = judge(packed)

  const put = (id: string) => {
    const next = pack(packed, id)
    if (next === packed) {
      if (!packed.includes(id)) setSaid(`${itemById(id).label} won’t fit: the bag has ${BAG_CAPACITY - spaceUsed} spaces left and it takes ${itemById(id).size}. Take something out first.`)
      return
    }
    setPacked(next)
    setChecked(false)
    setSaid(`${itemById(id).label} is in the bag. ${BAG_CAPACITY - used(next)} spaces left.`)
  }
  const take = (id: string) => {
    setPacked(unpack(packed, id))
    setChecked(false)
    setSaid(`${itemById(id).label} is back on the boat.`)
  }
  const onDragEnd = (e: DragEndEvent) => {
    const id = String(e.active.id)
    if (e.over?.id === 'bag' && !packed.includes(id)) put(id)
    else if (e.over?.id === 'boat' && packed.includes(id)) take(id)
  }
  const reset = () => {
    setPacked([])
    setChecked(false)
    setSaid('Everything is back on the boat.')
  }

  return (
    <div className="widget gb" data-reduce={reduce || undefined}>
      <p className="widget-sub">Pack the waterproof emergency (grab) bag. It only holds so much, so choose. Tap an item to move it, or drag it. The number on each item is the space it takes.</p>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="gb-stage">
          <Zone zone="bag" title="Grab bag" hint="Near the companionway, ready to take with you.">
            <div className="gb-meter" role="img" aria-label={`${spaceUsed} of ${BAG_CAPACITY} spaces used`}>
              <span className="gb-fill" style={{ width: `${(spaceUsed / BAG_CAPACITY) * 100}%` }} />
              <span className="gb-count" aria-hidden="true">
                {spaceUsed} / {BAG_CAPACITY}
              </span>
            </div>
            <ul className="gb-list" aria-label="In the grab bag">
              {packed.map(id => (
                <Chip key={id} id={id} zone="bag" onTap={() => take(id)} blocked={false} />
              ))}
            </ul>
            {packed.length === 0 && <p className="gb-empty">Empty. Add items from the boat.</p>}
          </Zone>
          <Zone zone="boat" title="Loose on the boat" hint="Choose what goes in the bag.">
            <ul className="gb-list" aria-label="Loose on the boat">
              {loose.map(i => (
                <Chip key={i.id} id={i.id} zone="boat" onTap={() => put(i.id)} blocked={!fits(packed, i.id)} />
              ))}
            </ul>
            {loose.length === 0 && <p className="gb-empty">Nothing left aboard.</p>}
          </Zone>
        </div>
      </DndContext>
      <p className="gb-said" aria-live="polite">
        {said}
      </p>
      <div className="gb-actions">
        <button type="button" className="btn" onClick={() => setChecked(true)} disabled={packed.length === 0}>
          Check my bag
        </button>
        <button type="button" className="btn-ghost" onClick={reset} disabled={packed.length === 0}>
          Start again
        </button>
      </div>
      <div aria-live="polite" className="gb-result-wrap">
        {checked && (
          <div className={`gb-result${verdict.perfect ? ' ok' : ''}`}>
            {verdict.perfect ? (
              <p>
                <strong>Every item on the lesson’s list is in the bag, and nothing else.</strong>
              </p>
            ) : (
              <>
                <p>
                  <strong>
                    {verdict.right.length} of {BAG_ITEMS.filter(i => i.belongs).length}
                  </strong>{' '}
                  items from the lesson’s list are in the bag.
                </p>
                {verdict.missing.length > 0 && (
                  <>
                    <p className="gb-sub">Missing from the list:</p>
                    <ul>
                      {verdict.missing.map(i => (
                        <li key={i.id}>{i.label}</li>
                      ))}
                    </ul>
                  </>
                )}
                {verdict.wrong.length > 0 && (
                  <>
                    <p className="gb-sub">Doesn’t belong in the bag:</p>
                    <ul>
                      {verdict.wrong.map(i => (
                        <li key={i.id}>
                          <strong>{i.label}.</strong> {i.why}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <p className="widget-note">The list is the one in this lesson. The space numbers and the size of the bag are only there to make you choose; they aren’t real measurements.</p>
    </div>
  )
}

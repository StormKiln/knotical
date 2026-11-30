import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DndContext, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { QUIET } from '../../lib/dnd'
import { useReducedMotion } from '../../lib/motion'
import { BAG_ITEMS, BAG_LIST, itemById, judge, pack, unpack } from '../../lib/grabBag'
import '../../grabBag.css'

type Zone = 'bag' | 'boat'


function Chip({ id, zone, onTap }: { id: string; zone: Zone; onTap: () => void }) {
  const item = itemById(id)
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id })
  return (
    <li>
      <button
        type="button"
        ref={setNodeRef}
        {...listeners}
        data-item={id}
        className={`gb-chip${isDragging ? ' drag' : ''}`}
        style={{ transform: CSS.Translate.toString(transform) }}
        onClick={onTap}
        aria-label={`${item.label}. ${zone === 'boat' ? 'Put in the bag' : 'Take out of the bag'}`}
      >
        {item.label}
      </button>
    </li>
  )
}

function Zone({ zone, title, hint, children }: { zone: Zone; title: ReactNode; hint: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: zone })
  return (
    <section ref={setNodeRef} className={`gb-zone gb-${zone}${isOver ? ' over' : ''}`} aria-label={zone === 'bag' ? 'The grab bag' : 'Loose on the boat'}>
      <h3 className="gb-h plain-h">{title}</h3>
      <p className="gb-hint">{hint}</p>
      {children}
    </section>
  )
}

/**
 * Pack the grab bag (#425): tap an item, or drag it, between the boat and the bag, then check the bag against the
 * stowage lesson's grab-bag list. Missing items and items that don't belong are named, with the
 * lesson's reason for each.
 */
export default function GrabBagPacker() {
  const reduce = useReducedMotion() ?? false
  const [packed, setPacked] = useState<readonly string[]>([])
  const [checked, setChecked] = useState(false)
  const [said, setSaid] = useState('')
  // Dragging is a pointer extra here (tapping is the keyboard route), so these are its own pointer-only sensors rather
  // than useDndSensors, and the widget's live line says what moved, so dnd-kit's announcements are QUIET.
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }))

  const loose = BAG_ITEMS.filter(i => !packed.includes(i.id))
  const verdict = judge(packed)

  // A tapped chip moves to the other list, and Start again disables itself, so the focused button goes away: put focus
  // on the chip that took its place in the list it left (or the one before it), else on the moved chip.
  const root = useRef<HTMLDivElement>(null)
  const refocus = useRef<string | null>(null)
  useEffect(() => {
    const id = refocus.current
    refocus.current = null
    if (id) root.current?.querySelector<HTMLElement>(`[data-item="${id}"]`)?.focus()
  }, [packed])
  const focusAfter = (from: readonly string[], id: string) => {
    if (!root.current?.querySelector(`[data-item="${id}"]`)?.contains(document.activeElement)) return
    const i = from.indexOf(id)
    const rest = from.filter(x => x !== id)
    refocus.current = rest[Math.min(i, rest.length - 1)] ?? id
  }

  const put = (id: string) => {
    focusAfter(loose.map(i => i.id), id)
    setPacked(pack(packed, id))
    setChecked(false)
    setSaid(`${itemById(id).label} is in the bag.`)
  }
  const take = (id: string) => {
    focusAfter(packed, id)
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
    refocus.current = BAG_ITEMS[0].id
    setPacked([])
    setChecked(false)
    setSaid('Everything is back on the boat.')
  }

  return (
    <div ref={root} className="widget gb" data-reduce={reduce || undefined}>
      <p className="widget-sub">Pack the waterproof emergency (grab) bag: choose what you’d take with you off the boat. Tap an item to move it, or drag it.</p>
      <DndContext sensors={sensors} onDragEnd={onDragEnd} accessibility={{ announcements: QUIET }}>
        <div className="gb-stage">
          <Zone zone="bag" title="Grab bag" hint="Near the companionway, ready to take with you.">
            <ul className="gb-list" aria-label="In the grab bag">
              {packed.map(id => (
                <Chip key={id} id={id} zone="bag" onTap={() => take(id)} />
              ))}
            </ul>
            {packed.length === 0 && <p className="gb-empty">Empty. Add items from the boat.</p>}
          </Zone>
          <Zone zone="boat" title="Loose on the boat" hint="Choose what goes in the bag.">
            <ul className="gb-list" aria-label="Loose on the boat">
              {loose.map(i => (
                <Chip key={i.id} id={i.id} zone="boat" onTap={() => put(i.id)} />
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
                    {verdict.right.length} of {BAG_LIST.length}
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
    </div>
  )
}

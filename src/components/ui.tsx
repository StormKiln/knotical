import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useRovingRadios } from '../lib/roving'

export function Callout({ tone = 'note', title, children }: { tone?: 'note' | 'warn' | 'exam' | 'local'; title?: string; children: ReactNode }) {
  return (
    <aside className={`callout callout-${tone}`}>
      {title && <p className="callout-title">{title}</p>}
      {children}
    </aside>
  )
}

/** A definition list styled like chart legend entries. */
export function Legend({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="legend">
      {items.map(([k, v], i) => (
        <div key={i} className="legend-row">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Self-test list: items hidden until tapped. */
export function Recall({ title, items }: { title: string; items: ReactNode[] }) {
  const [shown, setShown] = useState<boolean[]>(() => items.map(() => false))
  const all = shown.every(Boolean)
  return (
    <div className="recall">
      <div className="recall-head">
        <p className="recall-title">{title}</p>
        <button className="btn-text" onClick={() => setShown(items.map(() => !all))}>
          {all ? 'Hide all' : 'Show all'}
        </button>
      </div>
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            <button className={`recall-item${shown[i] ? ' on' : ''}`} onClick={() => setShown(s => s.map((v, j) => (j === i ? !v : v)))} aria-expanded={shown[i]}>
              <span className="recall-num">{i + 1}</span>
              <AnimatePresence mode="wait" initial={false}>
                {shown[i] ? (
                  <motion.span key="a" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {it}
                  </motion.span>
                ) : (
                  <motion.span key="q" className="recall-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    Tap to reveal
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Numbered steps. `start` continues the numbering from an earlier list (a procedure split under headings). */
export function Steps({ items, start = 1 }: { items: ReactNode[]; start?: number }) {
  return (
    <ol className="steps" start={start === 1 ? undefined : start}>
      {items.map((it, i) => (
        <li key={i}>
          <span className="step-n">{i + start}</span>
          <div>{it}</div>
        </li>
      ))}
    </ol>
  )
}

export function Figure({ children, caption }: { children: ReactNode; caption?: ReactNode }) {
  return (
    <figure className="figure">
      {children}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const roving = useRovingRadios(
    options.findIndex(o => o.value === value),
    true,
  )
  return (
    <div className="segmented" role="radiogroup" aria-label={label} {...roving.group}>
      {options.map((o, i) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} {...roving.item(i)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

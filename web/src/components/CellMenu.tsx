import { useEffect, useRef, type ReactNode } from 'react'
import { dayName, needOn, type Plan } from '@stint/core'
import type { Mark } from '../lib/edit.ts'
import { Flag, type Pattern } from './Flag.tsx'
import { NumberInput } from './NumberInput.tsx'

export interface Spot {
  row: number
  day: number
  /** Where the cell is in the bill, and how wide the bill is. */
  x: number
  y: number
  width: number
}

const WIDTH = 264

function Sheet({ spot, title, onClose, children }: { spot: Spot; title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('button, input')?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'nearest' })
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose()
    // The click that opened the menu is still on its way up.
    const t = setTimeout(() => document.addEventListener('pointerdown', out))
    return () => {
      clearTimeout(t)
      document.removeEventListener('pointerdown', out)
    }
  }, [])
  return (
    <div
      ref={box}
      className="sheet"
      role="dialog"
      aria-label={title}
      style={{ left: Math.max(0, Math.min(spot.x, spot.width - WIDTH)), top: spot.y }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && onClose()}
    >
      <h3>{title}</h3>
      {children}
    </div>
  )
}

interface CellProps {
  plan: Plan
  spot: Spot
  codes: string[]
  patterns: Pattern[]
  onClose: () => void
  onPin: (shift: string | null | undefined) => void
  onMark: (m: Mark) => void
}

export function CellMenu({ plan, spot, codes, patterns, onClose, onPin, onMark }: CellProps) {
  const person = plan.people[spot.row]!
  const fixed = plan.pins.find((x) => x.person === person.id && x.day === spot.day)
  return (
    <Sheet spot={spot} title={`${person.name}, ${dayName(plan, spot.day)}`} onClose={onClose}>
      <div className="choices">
        {plan.shifts.map((s, i) => (
          <button key={s.id} type="button" aria-pressed={fixed?.shift === s.id} onClick={() => onPin(fixed?.shift === s.id ? undefined : s.id)}>
            <Flag pattern={patterns[i]!} /> <strong>{codes[i]}</strong> Fix to {s.name}
          </button>
        ))}
        <button type="button" aria-pressed={fixed?.shift === null} onClick={() => onPin(fixed?.shift === null ? undefined : null)}>
          <span className="swatch is-pinned" /> Fix as off
        </button>
        {fixed && (
          <button type="button" onClick={() => onPin(undefined)}>
            <span className="swatch" /> Let Stint decide
          </button>
        )}
      </div>
      <div className="choices">
        <button type="button" aria-pressed={person.away.includes(spot.day)} onClick={() => onMark('away')}>
          <span className="swatch is-away" /> Away
        </button>
        <button type="button" aria-pressed={person.wishes.includes(spot.day)} onClick={() => onMark('wish')}>
          <span className="swatch is-wish" /> Would like it off
        </button>
      </div>
    </Sheet>
  )
}

export function CoverMenu({ plan, spot, shift, onClose, onChange }: { plan: Plan; spot: Spot; shift: number; onClose: () => void; onChange: (c: { count?: number; skilled?: number }) => void }) {
  const n = needOn(plan, spot.day, shift)
  return (
    <Sheet spot={spot} title={`${plan.shifts[shift]!.name}, ${dayName(plan, spot.day)}`} onClose={onClose}>
      <p className="hint">This date only. The usual week is under Shifts and cover.</p>
      <div className="fields">
        <NumberInput label="People" value={n.count} min={0} max={30} onChange={(count) => onChange({ count })} />
        {n.skill && <NumberInput label={`With ${n.skill}`} value={n.skilled} min={0} max={n.count} onChange={(skilled) => onChange({ skilled })} />}
      </div>
      <button type="button" className="btn" onClick={onClose}>
        Done
      </button>
    </Sheet>
  )
}

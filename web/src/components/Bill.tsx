import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { dateOf, dayName, daysOf, needOn, shiftCodes, type Plan, type Rota } from '@stint/core'
import type { Marks } from '../lib/marks.ts'
import { tally } from '../lib/marks.ts'
import { pin, setCoverOn, toggleMark } from '../lib/edit.ts'
import { Flag, patternsOf, type Pattern } from './Flag.tsx'
import { CellMenu, CoverMenu, type Spot } from './CellMenu.tsx'

interface Props {
  plan: Plan
  rota: Rota | null
  marks: Marks | null
  onPlan: (p: Plan) => void
}

/** The watch bill: a row per person, a column per day, and a flag for each shift worked. */
export function Bill({ plan, rota, marks, onPlan }: Props) {
  const days = Array.from({ length: daysOf(plan) }, (_, d) => d)
  const codes = useMemo(() => shiftCodes(plan), [plan])
  const patterns = useMemo(() => patternsOf(plan), [plan])
  const [at, setAt] = useState<[number, number]>([0, 0])
  const [open, setOpen] = useState<Spot | null>(null)
  const body = useRef<HTMLTableElement>(null)
  const rows = plan.people.length + plan.shifts.length

  useEffect(() => {
    setAt(([r, d]) => [Math.min(r, rows - 1), Math.min(d, days.length - 1)])
  }, [rows, days.length])

  // On a narrow screen the clash can lie outside the part that shows.
  useEffect(() => {
    const box = body.current!.parentElement!
    const marked = [...box.querySelectorAll<HTMLElement>('.day.is-clash')].map((c) => c.offsetLeft)
    const names = box.querySelector<HTMLElement>('.name')!.offsetWidth
    const left = Math.min(...marked)
    if (marked.length && (left < box.scrollLeft + names || left + 44 > box.scrollLeft + box.clientWidth)) box.scrollLeft = left - names
  }, [marks])

  const cellAt = (r: number, d: number) => body.current?.querySelector<HTMLElement>(`[data-at="${r} ${d}"]`)
  const move = (r: number, d: number) => {
    const to: [number, number] = [Math.max(0, Math.min(rows - 1, r)), Math.max(0, Math.min(days.length - 1, d))]
    setAt(to)
    cellAt(...to)?.focus()
  }
  const openAt = (r: number, d: number) => {
    const box = cellAt(r, d)!.getBoundingClientRect()
    const frame = body.current!.closest('.bill')!.getBoundingClientRect()
    setAt([r, d])
    setOpen({ row: r, day: d, x: box.left - frame.left, y: box.bottom - frame.top, width: frame.width })
  }
  const close = () => {
    const spot = open
    setOpen(null)
    if (spot) cellAt(spot.row, spot.day)?.focus()
  }
  const keys = (e: KeyboardEvent, r: number, d: number) => {
    const step: Record<string, [number, number]> = { ArrowUp: [r - 1, d], ArrowDown: [r + 1, d], ArrowLeft: [r, d - 1], ArrowRight: [r, d + 1], Home: [r, 0], End: [r, days.length - 1] }
    const to = step[e.key]
    if (to) {
      e.preventDefault()
      move(...to)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      openAt(r, d)
    }
  }
  const cell = (r: number, d: number) => ({
    'data-at': `${r} ${d}`,
    tabIndex: at[0] === r && at[1] === d ? 0 : -1,
    onClick: () => openAt(r, d),
    onKeyDown: (e: KeyboardEvent) => keys(e, r, d),
  })
  const edge = (d: number) => `${d % 7 === 0 && d ? ' is-week' : ''}${d % 7 > 4 ? ' is-weekend' : ''}`
  const hasNights = plan.shifts.some((s) => s.night)

  return (
    <section className="bill" aria-labelledby="bill-h">
      <div className="bill-head">
        <h2 id="bill-h">
          {dayName(plan, 0)} to {dayName(plan, days.length - 1)}
        </h2>
        <ul className="key" aria-label="Key">
          {plan.shifts.map((s, i) => (
            <li key={s.id}>
              <Flag pattern={patterns[i]!} /> <strong>{codes[i]}</strong> {s.name}
            </li>
          ))}
          <li>
            <span className="swatch is-away" /> away
          </li>
          <li>
            <span className="swatch is-wish" /> would like off
          </li>
          <li>
            <span className="swatch is-pinned" /> fixed by you
          </li>
        </ul>
      </div>
      <div className="bill-scroll">
        <table ref={body} role="grid" aria-label="Rota" className={`weeks-${plan.weeks}`}>
          <thead>
            <tr>
              <th scope="col" className="name">
                Name
              </th>
              {days.map((d) => {
                const x = dateOf(plan, d)
                return (
                  <th key={d} scope="col" className={`day${edge(d)}`}>
                    <abbr title={dayName(plan, d)}>{x.weekday.slice(0, 2)}</abbr>
                    <span>{x.date}</span>
                  </th>
                )
              })}
              <th scope="col" className="sum is-week">
                Hours
              </th>
              {hasNights && (
                <th scope="col" className="sum">
                  Nights
                </th>
              )}
              <th scope="col" className="sum">
                Weekends
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.people.map((person, r) => {
              const row = rota?.[r] ?? null
              const sum = row && tally(plan, row)
              return (
                <tr key={person.id}>
                  <th scope="row" className={`name${marks?.people.has(r) ? ' is-clash' : ''}`}>
                    {person.name}
                    {person.skills.length > 0 && <small>{person.skills.join(', ')}</small>}
                  </th>
                  {days.map((d) => (
                    <DayCell key={d} plan={plan} person={r} day={d} shift={row ? row[d]! : undefined} codes={codes} patterns={patterns} className={`day${edge(d)}${marks?.cells.has(`${r} ${d}`) ? ' is-clash' : ''}`} props={cell(r, d)} />
                  ))}
                  <td className="sum is-week">{sum?.hours ?? ''}</td>
                  {hasNights && <td className="sum">{sum?.nights ?? ''}</td>}
                  <td className="sum">{sum?.weekends ?? ''}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            {plan.shifts.map((s, i) => {
              const r = plan.people.length + i
              return (
                <tr key={s.id}>
                  <th scope="row" className="name">
                    {s.name} needs
                  </th>
                  {days.map((d) => {
                    const n = needOn(plan, d, i)
                    const changed = plan.changes.some((c) => c.day === d && c.shift === s.id)
                    const clash = marks?.cover.has(`${d} ${i}`)
                    return (
                      <td
                        key={d}
                        role="gridcell"
                        className={`day${edge(d)}${clash ? ' is-clash' : ''}${changed ? ' is-changed' : ''}`}
                        aria-label={`${s.name} on ${dayName(plan, d)} needs ${n.count}${n.skill && n.skilled ? `, ${n.skilled} with ${n.skill}` : ''}${changed ? ', changed for this date' : ''}${clash ? ', part of the clash' : ''}`}
                        {...cell(r, d)}
                      >
                        {n.count || ''}
                      </td>
                    )
                  })}
                  <td className="sum is-week" colSpan={hasNights ? 3 : 2} />
                </tr>
              )
            })}
          </tfoot>
        </table>
      </div>
      {open && open.row < plan.people.length && (
        <CellMenu
          key={`${open.row} ${open.day}`}
          plan={plan}
          spot={open}
          codes={codes}
          patterns={patterns}
          onClose={close}
          onPin={(shift) => {
            onPlan(pin(plan, open.row, open.day, shift))
            close()
          }}
          onMark={(mark) => {
            onPlan(toggleMark(plan, open.row, open.day, mark))
            close()
          }}
        />
      )}
      {open && open.row >= plan.people.length && <CoverMenu plan={plan} spot={open} shift={open.row - plan.people.length} onClose={close} onChange={(change) => onPlan(setCoverOn(plan, open.day, open.row - plan.people.length, change))} />}
    </section>
  )
}

interface CellProps {
  plan: Plan
  person: number
  day: number
  /** Undefined while there is no rota. */
  shift: number | null | undefined
  codes: string[]
  patterns: Pattern[]
  className: string
  props: Record<string, unknown>
}

function DayCell({ plan, person, day, shift, codes, patterns, className, props }: CellProps) {
  const x = plan.people[person]!
  const fixed = plan.pins.find((q) => q.person === x.id && q.day === day)
  const away = x.away.includes(day)
  const wish = x.wishes.includes(day)
  const shown = shift ?? (fixed?.shift ? plan.shifts.findIndex((s) => s.id === fixed.shift) : null)
  const says = [
    `${x.name}, ${dayName(plan, day)}:`,
    shown !== null ? plan.shifts[shown]!.name : shift === null || fixed ? 'off' : 'open',
    away ? ', away' : '',
    wish ? ', would like it off' : '',
    fixed ? ', fixed' : '',
    className.includes('is-clash') ? ', part of the clash' : '',
  ].join(' ').replace(/ ,/g, ',')
  return (
    <td role="gridcell" aria-label={says} className={`${className}${away ? ' is-away' : ''}${wish ? ' is-wish' : ''}${fixed ? ' is-pinned' : ''}`} {...props}>
      {shown !== null && (
        <span key={shown} className="duty">
          <Flag pattern={patterns[shown]!} />
          <span>{codes[shown]}</span>
        </span>
      )}
      {shown === null && fixed && <span className="duty-off">off</span>}
    </td>
  )
}

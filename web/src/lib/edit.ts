// Changes to a plan, one function each. They never touch the plan they are given.

import { daysOf, type Need, type Person, type Plan, type Rules, type Shift } from '@stint/core'

const toggle = (list: number[], day: number) => (list.includes(day) ? list.filter((d) => d !== day) : [...list, day].sort((a, b) => a - b))

export const setPerson = (p: Plan, i: number, change: Partial<Person>): Plan => ({ ...p, people: p.people.map((x, n) => (n === i ? { ...x, ...change } : x)) })

export type Mark = 'away' | 'wish'

/** Leave and wishes exclude each other, and leave clears a fixed shift. */
export function toggleMark(p: Plan, i: number, day: number, mark: Mark): Plan {
  const x = p.people[i]!
  const away = mark === 'away' ? toggle(x.away, day) : x.away.filter((d) => d !== day)
  const wishes = mark === 'wish' ? toggle(x.wishes, day) : x.wishes.filter((d) => d !== day)
  const next = setPerson(p, i, { away, wishes })
  return mark === 'away' && away.includes(day) ? { ...next, pins: next.pins.filter((q) => q.person !== x.id || q.day !== day) } : next
}

/** Fixes a cell to a shift or to off; undefined frees it. Fixing a shift takes the person off leave that day. */
export function pin(p: Plan, i: number, day: number, shift: string | null | undefined): Plan {
  const x = p.people[i]!
  const pins = p.pins.filter((q) => q.person !== x.id || q.day !== day)
  if (shift === undefined) return { ...p, pins }
  const next = { ...p, pins: [...pins, { person: x.id, day, shift }] }
  return shift === null ? next : setPerson(next, i, { away: x.away.filter((d) => d !== day) })
}

const freeId = (taken: string[], prefix: string) => {
  let n = taken.length + 1
  while (taken.includes(`${prefix}${n}`)) n++
  return `${prefix}${n}`
}

const freeName = (taken: string[], base: string) => {
  let n = taken.length + 1
  while (taken.includes(`${base} ${n}`)) n++
  return `${base} ${n}`
}

export function addPerson(p: Plan): Plan {
  const last = p.people.at(-1)
  const person: Person = { id: freeId(p.people.map((x) => x.id), 'p'), name: freeName(p.people.map((x) => x.name), 'Person'), skills: [], minHours: 0, maxHours: last?.maxHours ?? 40, away: [], wishes: [] }
  return { ...p, people: [...p.people, person] }
}

export function removePerson(p: Plan, i: number): Plan {
  const { id } = p.people[i]!
  return { ...p, people: p.people.filter((_, n) => n !== i), pins: p.pins.filter((x) => x.person !== id) }
}

export function addShift(p: Plan): Plan {
  const shift: Shift = { id: freeId(p.shifts.map((s) => s.id), 's'), name: freeName(p.shifts.map((s) => s.name), 'Shift'), start: 540, end: 1020, night: false }
  return { ...p, shifts: [...p.shifts, shift], needs: [...p.needs, ...Array.from({ length: 7 }, (_, weekday): Need => ({ shift: shift.id, weekday, count: 0, skill: null, skilled: 0 }))] }
}

export const setShift = (p: Plan, i: number, change: Partial<Shift>): Plan => ({ ...p, shifts: p.shifts.map((s, n) => (n === i ? { ...s, ...change } : s)) })

export function removeShift(p: Plan, i: number): Plan {
  const { id } = p.shifts[i]!
  return { ...p, shifts: p.shifts.filter((_, n) => n !== i), needs: p.needs.filter((n) => n.shift !== id), changes: p.changes.filter((c) => c.shift !== id), pins: p.pins.filter((x) => x.shift !== id) }
}

export function setNeed(p: Plan, shift: string, weekdays: number[], change: Partial<Need>): Plan {
  const known = new Set(p.needs.filter((n) => n.shift === shift).map((n) => n.weekday))
  const added = weekdays.filter((d) => !known.has(d)).map((weekday): Need => ({ shift, weekday, count: 0, skill: null, skilled: 0, ...change }))
  return { ...p, needs: [...p.needs.map((n) => (n.shift === shift && weekdays.includes(n.weekday) ? { ...n, ...change } : n)), ...added] }
}

/** The cover on one date; a value equal to the weekday's is no change at all. */
export function setCoverOn(p: Plan, day: number, shift: number, change: { count?: number; skilled?: number }): Plan {
  const { id } = p.shifts[shift]!
  const rest = p.changes.filter((c) => c.day !== day || c.shift !== id)
  const usual = p.needs.find((n) => n.shift === id && n.weekday === day % 7)
  const merged = { ...p.changes.find((c) => c.day === day && c.shift === id), ...change }
  const count = merged.count === (usual?.count ?? 0) ? undefined : merged.count
  const skilled = merged.skilled === (usual?.skilled ?? 0) ? undefined : merged.skilled
  if (count === undefined && skilled === undefined) return { ...p, changes: rest }
  return { ...p, changes: [...rest, { day, shift: id, ...(count === undefined ? {} : { count }), ...(skilled === undefined ? {} : { skilled }) }] }
}

/** A shorter period drops what lies beyond its end. */
export function setWeeks(p: Plan, weeks: number): Plan {
  const next = { ...p, weeks }
  const inside = (d: number) => d < daysOf(next)
  return {
    ...next,
    rules: { ...p.rules, weekendsOff: Math.min(p.rules.weekendsOff, weeks) },
    people: p.people.map((x) => ({ ...x, away: x.away.filter(inside), wishes: x.wishes.filter(inside) })),
    pins: p.pins.filter((x) => inside(x.day)),
    changes: p.changes.filter((c) => inside(c.day)),
  }
}

export const setRule = (p: Plan, rule: keyof Rules, value: number): Plan => ({ ...p, rules: { ...p.rules, [rule]: value } })

/** The Monday of the week a date falls in. */
export function mondayOf(date: string): string | null {
  const t = Date.parse(`${date}T00:00:00Z`)
  if (Number.isNaN(t)) return null
  const back = (new Date(t).getUTCDay() + 6) % 7
  return new Date(t - back * 86_400_000).toISOString().slice(0, 10)
}

export const skillsOf = (p: Plan): string[] => [...new Set([...p.people.flatMap((x) => x.skills), ...p.needs.flatMap((n) => (n.skill ? [n.skill] : []))])].sort()

export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const minutesOf = (text: string): number | null => {
  const m = /^(\d{2}):(\d{2})$/.exec(text)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

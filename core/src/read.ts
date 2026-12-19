// Plans come from links and files, so nothing about their shape is taken for granted.

import { LIMITS, type Change, type Need, type Person, type Pin, type Plan, type Rules, type Shift } from './input.ts'

type Json = unknown
const isObject = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v)

class Refused extends Error {}
const fail = (message: string): never => {
  throw new Refused(message)
}
const object = (v: Json, what: string): Record<string, Json> => (isObject(v) ? v : fail(`${what} is missing.`))
const list = (v: Json, what: string, most: number): Json[] => (!Array.isArray(v) ? fail(`${what} is missing.`) : v.length > most ? fail(`${what}: at most ${most}.`) : v)
const whole = (v: Json, what: string, low: number, high: number): number => (typeof v === 'number' && Number.isInteger(v) && v >= low && v <= high ? v : fail(`${what} must be a whole number from ${low} to ${high}.`))
const amount = (v: Json, what: string, high: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= high ? v : fail(`${what} must be from 0 to ${high}.`))
const text = (v: Json, what: string): string => {
  if (typeof v !== 'string' || !v.trim()) return fail(`${what} needs a name.`)
  return v.length > LIMITS.name ? fail(`${what}: a name has at most ${LIMITS.name} characters.`) : v
}
const unique = (ids: string[], what: string) => (new Set(ids).size < ids.length ? fail(`Two ${what} have the same id.`) : undefined)

const RULE_LIMITS: Record<keyof Rules, number> = { rest: 48, daysInRow: 28, nightsInRow: 28, weekendsOff: LIMITS.weeks }

function rules(v: Json, whom: string, partial: boolean): Partial<Rules> {
  const o = object(v, `The rules for ${whom}`)
  const out: Partial<Rules> = {}
  for (const [key, high] of Object.entries(RULE_LIMITS) as [keyof Rules, number][]) {
    if (o[key] === undefined && partial) continue
    out[key] = whole(o[key], `The rule ${key} for ${whom}`, key === 'daysInRow' || key === 'nightsInRow' ? 1 : 0, high)
  }
  return out
}

export function readPlan(v: Json): { plan: Plan; error: null } | { plan: null; error: string } {
  try {
    return { plan: read(v), error: null }
  } catch (e) {
    if (e instanceof Refused) return { plan: null, error: e.message }
    throw e
  }
}

function read(v: Json): Plan {
  const o = object(v, 'The plan')
  const weeks = whole(o.weeks, 'The number of weeks', 1, LIMITS.weeks)
  const day = (x: Json, what: string) => whole(x, what, 0, 27)
  const monday = typeof o.monday === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.monday) ? o.monday : fail('The first day must be a date.')
  const time = Date.parse(`${monday}T00:00:00Z`)
  if (Number.isNaN(time) || new Date(time).getUTCDay() !== 1) fail('The first day must be a Monday.')

  const shifts = list(o.shifts, 'The shifts', LIMITS.shifts).map((x): Shift => {
    const s = object(x, 'A shift')
    const name = text(s.name, 'A shift')
    return { id: text(s.id, 'A shift'), name, start: whole(s.start, `The start of ${name}`, 0, 1439), end: whole(s.end, `The end of ${name}`, 0, 1439), night: s.night === true }
  })
  if (!shifts.length) fail('Add at least one shift.')
  unique(shifts.map((s) => s.id), 'shifts')
  const shiftId = (x: Json) => (shifts.some((s) => s.id === x) ? (x as string) : fail('The plan names a shift that is not in it.'))

  const people = list(o.people, 'The people', LIMITS.people).map((x): Person => {
    const p = object(x, 'A person')
    const name = text(p.name, 'A person')
    const minHours = amount(p.minHours, `The least hours for ${name}`, LIMITS.hours)
    const maxHours = amount(p.maxHours, `The most hours for ${name}`, LIMITS.hours)
    return {
      id: text(p.id, 'A person'),
      name,
      skills: list(p.skills, `The skills of ${name}`, LIMITS.skills).map((s) => text(s, 'A skill')),
      minHours,
      maxHours,
      away: [...new Set(list(p.away, `The days away of ${name}`, 28).map((d) => day(d, 'A day away')))],
      wishes: [...new Set(list(p.wishes, `The wishes of ${name}`, 28).map((d) => day(d, 'A wish')))],
      ...(p.rules === undefined ? {} : { rules: rules(p.rules, name, true) }),
    }
  })
  if (!people.length) fail('Add at least one person.')
  unique(people.map((p) => p.id), 'people')

  const needs = list(o.needs, 'The cover', LIMITS.shifts * 7).map((x): Need => {
    const n = object(x, 'The cover')
    return {
      shift: shiftId(n.shift),
      weekday: whole(n.weekday, 'A weekday', 0, 6),
      count: whole(n.count, 'The people needed', 0, LIMITS.count),
      skill: n.skill === null ? null : text(n.skill, 'A skill'),
      skilled: whole(n.skilled, 'The skilled people needed', 0, LIMITS.count),
    }
  })
  unique(needs.map((n) => `${n.shift} ${n.weekday}`), 'cover rows')

  const changes = list(o.changes, 'The changed dates', LIMITS.shifts * 28).map((x): Change => {
    const c = object(x, 'A changed date')
    return {
      day: day(c.day, 'A changed date'),
      shift: shiftId(c.shift),
      ...(c.count === undefined ? {} : { count: whole(c.count, 'The people needed', 0, LIMITS.count) }),
      ...(c.skilled === undefined ? {} : { skilled: whole(c.skilled, 'The skilled people needed', 0, LIMITS.count) }),
    }
  })
  unique(changes.map((c) => `${c.shift} ${c.day}`), 'changed dates')

  const pins = list(o.pins, 'The fixed cells', LIMITS.people * 28).map((x): Pin => {
    const p = object(x, 'A fixed cell')
    if (!people.some((q) => q.id === p.person)) fail('A fixed cell names a person who is not in the plan.')
    return { person: p.person as string, day: day(p.day, 'A fixed cell'), shift: p.shift === null ? null : shiftId(p.shift) }
  })
  unique(pins.map((p) => `${p.person} ${p.day}`), 'fixed cells')

  return { title: typeof o.title === 'string' ? o.title.slice(0, LIMITS.name) : '', monday, weeks, shifts, needs, changes, people, rules: rules(o.rules, 'everyone', false) as Rules, pins }
}

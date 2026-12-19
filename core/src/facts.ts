// The facts of a plan: every separate thing the planner entered that can take part in a clash.

import { daysOf, lengthOf, restBetween, type Plan, type Shift } from './input.ts'

export type Fact =
  | { k: 'need'; day: number; shift: number; count: number }
  /** No more than this many: it matters only against minimum hours and fixed cells. */
  | { k: 'cap'; day: number; shift: number; count: number }
  | { k: 'skill'; day: number; shift: number; count: number; skill: string }
  | { k: 'max'; person: number; week: number; hours: number }
  | { k: 'min'; person: number; week: number; hours: number }
  | { k: 'away'; person: number; day: number }
  | { k: 'rest'; person: number; hours: number }
  | { k: 'run'; person: number; days: number }
  | { k: 'nights'; person: number; nights: number }
  | { k: 'weekends'; person: number; count: number }
  | { k: 'pin'; person: number; day: number; shift: number | null }

/** Pairs of shifts too close together when worked `gap` days apart. */
export function tooClose(shifts: readonly Shift[], rest: number): { gap: number; a: number; b: number }[] {
  const out: { gap: number; a: number; b: number }[] = []
  for (let gap = 1; gap < 4; gap++)
    shifts.forEach((x, a) => shifts.forEach((y, b) => {
      if (restBetween(x, y, gap) < rest * 60) out.push({ gap, a, b })
    }))
  return out
}

export function factsOf(p: Plan): Fact[] {
  const out: Fact[] = []
  const days = daysOf(p)
  for (let day = 0; day < days; day++)
    p.shifts.forEach((_, shift) => {
      const n = needOn(p, day, shift)
      if (n.count > 0) out.push({ k: 'need', day, shift, count: n.count })
      if (n.count > 0 && n.skill !== null && n.skilled > 0) out.push({ k: 'skill', day, shift, count: n.skilled, skill: n.skill })
      out.push({ k: 'cap', day, shift, count: n.count })
    })
  const longest = Math.max(0, ...p.shifts.map(lengthOf))
  p.people.forEach((x, person) => {
    const rules = rulesFor(p, person)
    for (const day of x.away) if (day < days) out.push({ k: 'away', person, day })
    for (let week = 0; week < p.weeks; week++) {
      if (x.maxHours * 60 < longest * 7) out.push({ k: 'max', person, week, hours: x.maxHours })
      if (x.minHours > 0) out.push({ k: 'min', person, week, hours: x.minHours })
    }
    if (tooClose(p.shifts, rules.rest).length) out.push({ k: 'rest', person, hours: rules.rest })
    if (rules.daysInRow < days) out.push({ k: 'run', person, days: rules.daysInRow })
    if (p.shifts.some((s) => s.night) && rules.nightsInRow < days) out.push({ k: 'nights', person, nights: rules.nightsInRow })
    if (rules.weekendsOff > 0) out.push({ k: 'weekends', person, count: rules.weekendsOff })
  })
  for (const pin of p.pins) {
    const person = p.people.findIndex((x) => x.id === pin.person)
    const shift = pin.shift === null ? null : p.shifts.findIndex((x) => x.id === pin.shift)
    if (person >= 0 && shift !== -1 && pin.day < days) out.push({ k: 'pin', person, day: pin.day, shift })
  }
  return out
}

/** The cover for one date: a change for that date, or the cover for its weekday. */
export function needOn(p: Plan, day: number, shift: number): { count: number; skill: string | null; skilled: number } {
  const id = p.shifts[shift]!.id
  const usual = p.needs.find((n) => n.shift === id && n.weekday === day % 7) ?? { count: 0, skill: null, skilled: 0 }
  const change = p.changes.find((c) => c.shift === id && c.day === day)
  const count = change?.count ?? usual.count
  // Nobody can be skilled who is not there.
  return { skill: usual.skill, count, skilled: Math.min(count, change?.skilled ?? usual.skilled) }
}

/** The rules for one person: their own where they have them. */
export const rulesFor = (p: Plan, person: number) => ({ ...p.rules, ...p.people[person]!.rules })

export const keyOf = (f: Fact): string => Object.values(f).join(' ')

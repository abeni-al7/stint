// Says facts, counts and changes in the planner's own terms.

import { needOn, type Fact } from './facts.ts'
import type { Count } from './capacity.ts'
import type { Plan } from './input.ts'
import type { Edit, SharedRule } from './solve.ts'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function dateOf(p: Plan, day: number): { weekday: string; date: number; month: string } {
  const d = new Date(Date.parse(`${p.monday}T00:00:00Z`) + day * 86_400_000)
  return { weekday: WEEKDAYS[day % 7]!, date: d.getUTCDate(), month: MONTHS[d.getUTCMonth()]! }
}

/** "Sat 26 Dec" */
export function dayName(p: Plan, day: number): string {
  const d = dateOf(p, day)
  return `${d.weekday} ${d.date} ${d.month}`
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const hours = (n: number) => plural(Math.round(n * 10) / 10, 'hour')
const weekOf = (p: Plan, week: number) => (p.weeks === 1 ? 'that week' : `the week of ${dayName(p, week * 7)}`)

export function factText(p: Plan, f: Fact): string {
  const name = 'person' in f ? p.people[f.person]!.name : ''
  const shift = 'shift' in f && f.shift !== null ? p.shifts[f.shift]!.name : ''
  switch (f.k) {
    case 'need':
      return `${shift} on ${dayName(p, f.day)} needs ${plural(f.count, 'person', 'people')}`
    case 'cap':
      return f.count === 0 ? `${shift} is not needed on ${dayName(p, f.day)}` : `${shift} on ${dayName(p, f.day)} has room for only ${f.count}`
    case 'skill':
      return `${shift} on ${dayName(p, f.day)} needs ${f.skill}: at least ${f.count} of its ${plural(needOn(p, f.day, f.shift).count, 'person', 'people')}`
    case 'max':
      return `${name} works at most ${hours(f.hours)} in ${weekOf(p, f.week)}`
    case 'min':
      return `${name} works at least ${hours(f.hours)} in ${weekOf(p, f.week)}`
    case 'away':
      return `${name} is away on ${dayName(p, f.day)}`
    case 'rest':
      return `${name} gets ${hours(f.hours)} of rest between shifts`
    case 'run':
      return `${name} works at most ${plural(f.days, 'day')} in a row`
    case 'nights':
      return `${name} works at most ${plural(f.nights, 'night')} in a row`
    case 'weekends':
      return `${name} gets ${plural(f.count, 'weekend')} off`
    case 'pin':
      return `${name} is fixed on ${dayName(p, f.day)}: ${f.shift === null ? 'off' : shift}`
  }
}

/** "The weekends from Mon 21 Dec to Sun 3 Jan need 24 shifts filled. Within their limits, everyone together can work 20." */
export function countText(p: Plan, c: Count): string {
  const { group: g } = c
  const what =
    g.k === 'all' ? 'The cover' : g.k === 'nights' ? 'The nights' : g.k === 'weekends' ? (c.to - c.from === 7 ? 'The weekend' : 'The weekends') : g.k === 'shift' ? `${p.shifts[g.shift]!.name}` : `The places that need a ${g.skill}`
  const one = g.k === 'all' || g.k === 'shift' || (g.k === 'weekends' && c.to - c.from === 7)
  return `${what} from ${dayName(p, c.from)} to ${dayName(p, c.to - 1)} ${one ? 'needs' : 'need'} ${plural(c.needed, 'shift')} filled. Within their limits, everyone together can work ${c.possible}.`
}

const RULE: Record<SharedRule, (n: number) => string> = {
  rest: (n) => `${hours(n)} of rest between shifts`,
  daysInRow: (n) => `${plural(n, 'day')} in a row`,
  nightsInRow: (n) => `${plural(n, 'night')} in a row`,
  weekendsOff: (n) => `${plural(n, 'weekend')} off`,
}

export function editText(p: Plan, e: Edit): string {
  const name = 'person' in e ? (p.people[e.person]?.name ?? 'the new person') : ''
  const shift = 'shift' in e ? p.shifts[e.shift]!.name : ''
  switch (e.k) {
    case 'cover':
      return `Have ${e.to} on ${shift} on ${dayName(p, e.day)}, not ${e.from}`
    case 'skill':
      return e.to === 0 ? `Run ${shift} on ${dayName(p, e.day)} with no ${e.skill}` : `Accept ${e.to} (${e.skill}) on ${shift} on ${dayName(p, e.day)}, not ${e.from}`
    case 'max':
      return `Let ${name} work up to ${hours(e.to)} a week, not ${e.from}`
    case 'min':
      return `Accept ${hours(e.to)} a week for ${name}, not ${e.from}`
    case 'max-all':
      return `Let everyone work up to ${hours(e.to)} a week`
    case 'away':
      return `Ask ${name} to work on ${dayName(p, e.day)}`
    case 'pin':
      return `Free ${name}'s fixed cell on ${dayName(p, e.day)}`
    case 'rule':
      if (e.rule === 'weekendsOff') return e.to === 0 ? `Let ${name} work every weekend` : `Give ${name} ${RULE.weekendsOff(e.to)}, not ${e.from}`
      return `Allow ${name} ${RULE[e.rule](e.to)}, not ${e.from}`
    case 'rule-all':
      if (e.rule === 'weekendsOff') return e.to === 0 ? 'Let everyone work every weekend' : `Give everyone ${RULE.weekendsOff(e.to)}, not ${e.from}`
      return `Allow everyone ${RULE[e.rule](e.to)}, not ${e.from}`
    case 'hire':
      return `Add a person${e.skills.length ? ` (${e.skills.join(', ')})` : ''} for ${hours(e.hours)} a week`
  }
}

/** The changes of one remedy as a sentence; equal hires are added up. */
export function editsText(p: Plan, edits: readonly Edit[]): string {
  const hires = edits.filter((e) => e.k === 'hire')
  if (hires.length > 1 && hires.length === edits.length) {
    const h = hires[0]!
    return `Add ${hires.length} people${h.skills.length ? ` (${h.skills.join(', ')})` : ''} for ${hours(h.hours)} a week each`
  }
  return edits.map((e, i) => (i ? editText(p, e).replace(/^./, (c) => c.toLowerCase()) : editText(p, e))).join(', and ')
}

/** How many people a day needs in all, for the grid's foot. */
export const neededOn = (p: Plan, day: number) => p.shifts.reduce((n, _, s) => n + needOn(p, day, s).count, 0)

/** The shortest letters that tell the shifts apart. */
export function shiftCodes(p: Plan): string[] {
  const names = p.shifts.map((s) => s.name.trim().toUpperCase())
  return names.map((n, i) => {
    for (let k = 1; k <= 3; k++) if (!names.some((m, j) => j !== i && m.slice(0, k) === n.slice(0, k))) return n.slice(0, k)
    return `${n.slice(0, 1)}${i + 1}`
  })
}

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** Who could fill the skilled places in a clash, with the sum when it all happens on one day. */
export function whoHas(p: Plan, facts: readonly Fact[]): string[] {
  const asked = facts.filter((f) => f.k === 'skill')
  return [...new Set(asked.map((f) => f.skill))].map((skill) => {
    const who = p.people.flatMap((x, i) => (x.skills.includes(skill) ? [i] : []))
    const names = (people: number[]) => list(people.map((i) => p.people[i]!.name))
    if (who.length < 2) return who.length ? `Only ${names(who)} has the skill "${skill}".` : `Nobody has the skill "${skill}".`
    const all = `${who.length} people have the skill "${skill}": ${names(who)}.`
    const day = asked[0]!.day
    const simple = facts.every((f) => (f.k === 'skill' && f.skill === skill && f.day === day) || (f.k === 'away' && f.day === day))
    if (!simple) return all
    const free = who.filter((i) => !facts.some((f) => f.k === 'away' && f.person === i))
    const places = asked.reduce((n, f) => n + f.count, 0)
    return `${all} On ${dayName(p, day)} ${free.length ? `only ${names(free)} can work` : 'none of them can work'}. That is ${free.length} for ${plural(places, 'place')}.`
  })
}

// The counting argument. Give every place on a shift a price. Work out, for each person alone, the most they could
// earn while keeping their own rules. If everyone together cannot earn what all the places are worth, no rota
// exists, whatever the arrangement. With every price at 1 this says "63 shifts are needed and 60 can be worked".
//
// Prices are searched for by moving them towards the shifts that end up short. The final comparison is made in whole
// numbers, so a clash found here is a proof and not an estimate.

import { tooClose, type Fact } from './facts.ts'
import { lengthOf, type Plan } from './input.ts'

export interface Shortfall {
  from: number
  to: number
  /** Price per place, by day and shift, and the extra price for a skilled one. Whole numbers. */
  price: Map<string, number>
  skilled: Map<string, number>
  /** What the places are worth, and the most that can be earned. */
  needed: number
  possible: number
  /** Every place has the same price, so the two numbers count shifts. */
  plain: boolean
}

interface Worker {
  skills: string[]
  max: number[]
  min: number[]
  away: Set<number>
  pins: Map<number, number | null>
  rest: number
  run: number
  nights: number
  weekends: number
}

const FREE = 99

function workers(p: Plan, facts: readonly Fact[]): Worker[] {
  const out = p.people.map((x): Worker => ({ skills: x.skills, max: [], min: [], away: new Set(), pins: new Map(), rest: 0, run: FREE, nights: FREE, weekends: 0 }))
  for (const f of facts) {
    if (!('person' in f)) continue
    const w = out[f.person]!
    if (f.k === 'max') w.max[f.week] = f.hours * 60
    else if (f.k === 'min') w.min[f.week] = f.hours * 60
    else if (f.k === 'away') w.away.add(f.day)
    else if (f.k === 'pin') w.pins.set(f.day, f.shift)
    else if (f.k === 'rest') w.rest = f.hours
    else if (f.k === 'run') w.run = f.days
    else if (f.k === 'nights') w.nights = f.nights
    else w.weekends = f.count
  }
  return out
}

interface Best {
  value: number
  /** The shift worked each day from `from`, or -1. */
  days: number[]
}

/** The best-paid run of days one person can work. Rules that cross the edge of the range are left out, which only raises it. */
function best(p: Plan, w: Worker, from: number, to: number, pay: (day: number, shift: number) => number): Best | null {
  const close = tooClose(p.shifts, w.rest)
  const lengths = p.shifts.map(lengthOf)
  const whole = from === 0 && to === p.weeks * 7
  interface State { value: number; back: State | null; shift: number; last: number; before: number; run: number; nights: number; minutes: number; free: number }
  let states = new Map<number, State>([[0, { value: 0, back: null, shift: -1, last: -1, before: -1, run: 0, nights: 0, minutes: 0, free: 0 }]])
  const reach = close.some((c) => c.gap > 1)
  for (let d = from; d < to; d++) {
    const next = new Map<number, State>()
    const week = Math.floor(d / 7)
    const pinned = w.pins.get(d)
    for (const s of states.values()) {
      for (let k = -1; k < lengths.length; k++) {
        if (pinned !== undefined && (pinned ?? -1) !== k) continue
        if (k >= 0 && w.away.has(d)) continue
        const minutes = (d % 7 === 0 ? 0 : s.minutes) + (k < 0 ? 0 : lengths[k]!)
        if (minutes > (w.max[week] ?? Infinity)) continue
        if (d % 7 === 6 && minutes < (w.min[week] ?? 0)) continue
        const run = k < 0 ? 0 : s.run + 1
        const nights = k >= 0 && p.shifts[k]!.night ? s.nights + 1 : 0
        if (run > w.run || nights > w.nights) continue
        if (k >= 0 && close.some((c) => c.b === k && ((c.gap === 1 && c.a === s.last) || (c.gap === 2 && c.a === s.before)))) continue
        const free = s.free + (d % 7 === 6 && k < 0 && s.last < 0 && d > from ? 1 : 0)
        const state: State = {
          value: s.value + (k < 0 ? 0 : pay(d, k)),
          back: s,
          shift: k,
          last: k,
          before: reach ? s.last : -1,
          run: w.run === FREE ? 0 : run,
          nights: w.nights === FREE ? 0 : nights,
          minutes,
          free: whole && w.weekends ? Math.min(free, w.weekends) : 0,
        }
        const key = ((((state.last + 1) * 8 + state.before + 1) * 32 + state.run) * 32 + state.nights) * 8 * 12000 + state.free * 12000 + state.minutes
        const known = next.get(key)
        if (!known || known.value < state.value) next.set(key, state)
      }
    }
    states = next
  }
  let top: State | null = null
  for (const s of states.values()) if ((!whole || s.free >= w.weekends) && (!top || s.value > top.value)) top = s
  if (!top) return null
  const days: number[] = []
  for (let s: State = top; s.back; s = s.back) days.push(s.shift)
  return { value: top.value, days: days.reverse() }
}

const ROUNDS = 60
const SCALE = 12

/** Looks for prices that prove these facts cannot hold together between two days. Null means none was found. */
export function shortfall(p: Plan, facts: readonly Fact[], from: number, to: number, hint?: Shortfall): Shortfall | null {
  const people = workers(p, facts)
  const inside = facts.filter((f) => 'day' in f && !('person' in f) && f.day >= from && f.day < to) as Extract<Fact, { k: 'need' | 'cap' | 'skill' }>[]
  const counts = new Map<string, { day: number; shift: number; count: number; need: boolean; cap: boolean }>()
  const skills = inside.filter((f) => f.k === 'skill')
  for (const f of inside) {
    if (f.k === 'skill') continue
    const key = `${f.day} ${f.shift}`
    const c = counts.get(key) ?? { day: f.day, shift: f.shift, count: f.count, need: false, cap: false }
    counts.set(key, { ...c, need: c.need || f.k === 'need', cap: c.cap || f.k === 'cap' })
  }
  const cells = [...counts.entries()]
  const groups = new Map<string, { worker: Worker; size: number }>()
  for (const w of people) {
    const id = JSON.stringify([w.skills, w.max, w.min, [...w.away], [...w.pins], w.rest, w.run, w.nights, w.weekends])
    const g = groups.get(id)
    if (g) g.size++
    else groups.set(id, { worker: w, size: 1 })
  }

  /** Earnings, value of the places, and who ends up where at these prices. */
  const weigh = (price: Map<string, number>, skilled: Map<string, number>) => {
    const used = new Map<string, number>()
    const usedSkill = new Map<string, number>()
    let possible = 0
    for (const { worker, size } of groups.values()) {
      const mine = new Set(skills.filter((f) => worker.skills.includes(f.skill)).map((f) => `${f.day} ${f.shift}`))
      const r = best(p, worker, from, to, (d, s) => {
        const key = `${d} ${s}`
        return (price.get(key) ?? 0) + (mine.has(key) ? (skilled.get(key) ?? 0) : 0)
      })
      if (!r) return null
      possible += r.value * size
      r.days.forEach((s, i) => {
        if (s < 0) return
        const key = `${from + i} ${s}`
        used.set(key, (used.get(key) ?? 0) + size)
        if (mine.has(key)) usedSkill.set(key, (usedSkill.get(key) ?? 0) + size)
      })
    }
    let needed = 0
    for (const [key, c] of cells) needed += (price.get(key) ?? 0) * c.count
    for (const f of skills) needed += (skilled.get(`${f.day} ${f.shift}`) ?? 0) * f.count
    return { possible, needed, used, usedSkill }
  }

  const allowed = (c: { need: boolean; cap: boolean }, v: number) => (v > 0 && !c.need ? 0 : v < 0 && !c.cap ? 0 : v)
  const settle = (price: Map<string, number>, skilled: Map<string, number>, scale: number): Shortfall | null => {
    const whole = (m: Map<string, number>) => new Map([...m].map(([k, v]) => [k, Math.round(v * scale)] as const).filter(([, v]) => v !== 0))
    const a = whole(price)
    const b = whole(skilled)
    const r = weigh(a, b)
    if (r && r.possible >= r.needed) return null
    const values = new Set(a.values())
    const one = values.size === 1 && b.size === 0 ? [...values][0]! : 0
    const unit = one > 0 ? one : 1
    for (const k of a.keys()) a.set(k, a.get(k)! / unit)
    return { from, to, price: a, skilled: b, needed: r ? r.needed / unit : 0, possible: r ? r.possible / unit : 0, plain: one > 0 && r !== null }
  }

  let price = new Map(cells.map(([k, c]) => [k, allowed(c, hint ? (hint.price.get(k) ?? 0) : 1)]))
  let skilled = new Map(skills.map((f) => [`${f.day} ${f.shift}`, hint ? (hint.skilled.get(`${f.day} ${f.shift}`) ?? 0) : 0]))
  if (hint) return settle(price, skilled, 1)

  let lowest = Infinity
  let aim = 1
  for (let round = 0; round < ROUNDS; round++) {
    const r = weigh(price, skilled)
    if (!r) return settle(price, skilled, 1)
    const spare = r.possible - r.needed
    if (spare < -1e-6) {
      const found = settle(price, skilled, 1) ?? settle(price, skilled, SCALE) ?? settle(price, skilled, 1000)
      if (found) return found
    }
    if (spare < lowest - 1e-3) lowest = spare
    else aim *= 0.9
    let size = 0
    const gap = new Map(cells.map(([k, c]) => [k, c.count - (r.used.get(k) ?? 0)]))
    const gapSkill = new Map(skills.map((f) => [`${f.day} ${f.shift}`, f.count - (r.usedSkill.get(`${f.day} ${f.shift}`) ?? 0)]))
    for (const v of [...gap.values(), ...gapSkill.values()]) size += v * v
    if (size === 0) return null
    const step = (aim * (Math.max(spare, 0) + 1)) / size
    price = new Map(cells.map(([k, c]) => [k, allowed(c, price.get(k)! + step * gap.get(k)!)]))
    skilled = new Map([...skilled].map(([k, v]) => [k, Math.max(0, v + step * gapSkill.get(k)!)]))
  }
  return null
}

/** Which places a plain count covers, in words the planner already uses. */
export type Group = { k: 'all' } | { k: 'nights' } | { k: 'weekends' } | { k: 'shift'; shift: number } | { k: 'skill'; skill: string }

export interface Count extends Shortfall {
  group: Group
}

/**
 * Counts that need no clever prices: every place, only nights, only weekends, one shift, one skill; by week and over
 * the whole period. The first that falls short is the easiest to explain.
 */
export function plainCount(p: Plan, facts: readonly Fact[]): Count | null {
  const spans = Array.from({ length: p.weeks }, (_, w) => [w * 7, w * 7 + 7] as const)
  if (p.weeks > 1) spans.push([0, p.weeks * 7])
  const skills = [...new Set(facts.flatMap((f) => (f.k === 'skill' ? [f.skill] : [])))]
  const groups: Group[] = [{ k: 'all' }, { k: 'nights' }, { k: 'weekends' }, ...p.shifts.map((_, shift): Group => ({ k: 'shift', shift })), ...skills.map((skill): Group => ({ k: 'skill', skill }))]
  const covers = (g: Group, day: number, shift: number) =>
    g.k === 'all' || (g.k === 'nights' && p.shifts[shift]!.night) || (g.k === 'weekends' && day % 7 > 4) || (g.k === 'shift' && g.shift === shift)
  for (const group of groups)
    for (const [from, to] of spans) {
      const price = new Map<string, number>()
      const skilled = new Map<string, number>()
      for (const f of facts) {
        if (f.k === 'need' && covers(group, f.day, f.shift)) price.set(`${f.day} ${f.shift}`, 1)
        if (f.k === 'skill' && group.k === 'skill' && f.skill === group.skill) skilled.set(`${f.day} ${f.shift}`, 1)
      }
      const found = shortfall(p, facts, from, to, { from, to, price, skilled, needed: 0, possible: 0, plain: true })
      if (found) return { ...found, plain: true, group }
    }
  return null
}

/** Searches for prices by week, then over the whole period. */
export function anyShortfall(p: Plan, facts: readonly Fact[]): Shortfall | null {
  for (let w = 0; w < p.weeks; w++) {
    const found = shortfall(p, facts, w * 7, w * 7 + 7)
    if (found) return found
  }
  return p.weeks > 1 ? shortfall(p, facts, 0, p.weeks * 7) : null
}

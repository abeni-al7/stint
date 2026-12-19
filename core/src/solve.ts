// Solves a plan. Either a rota that keeps every fact, evened out as far as time allows, or the smallest clash found
// and the changes that resolve it. Every change is a plan of its own that has been solved and checked.

import { anyShortfall, plainCount, shortfall, type Count, type Shortfall } from './capacity.ts'
import { check } from './check.ts'
import { factsOf, keyOf, type Fact } from './facts.ts'
import { daysOf, lengthOf, type Plan, type Person, type Rota } from './input.ts'
import { Model } from './model.ts'
import type { Lit } from './sat.ts'

export interface Quality {
  /** Days worked that someone asked to have off, and whether fewer is impossible. */
  wishes: number
  wishesLeast: boolean
  /** How far the least even person is from a fair share of nights and weekends; null when there are none. */
  nights: number | null
  weekends: number | null
  /** Every aim was settled before the time ran out. */
  settled: boolean
}

export interface Remedy {
  changes: Edit[]
  plan: Plan
  rota: Rota
}

export type SharedRule = 'rest' | 'daysInRow' | 'nightsInRow' | 'weekendsOff'

export type Edit =
  | { k: 'cover'; day: number; shift: number; from: number; to: number }
  | { k: 'skill'; day: number; shift: number; skill: string; from: number; to: number }
  | { k: 'max' | 'min'; person: number; from: number; to: number }
  | { k: 'max-all'; from: number; to: number }
  | { k: 'away'; person: number; day: number }
  | { k: 'pin'; person: number; day: number }
  | { k: 'rule'; rule: SharedRule; person: number; from: number; to: number }
  | { k: 'rule-all'; rule: SharedRule; from: number; to: number }
  | { k: 'hire'; hours: number; skills: string[] }

export type Result =
  | { kind: 'rota'; rota: Rota; quality: Quality }
  | {
      kind: 'clash'
      /** The facts that cannot all hold. With a count they are what the count leans on. */
      facts: Fact[]
      /** Leaving out any one of the facts makes the rest possible. Never claimed for a count. */
      minimal: boolean
      count: Count | null
      remedies: Remedy[]
      /** Every change worth trying was tried. */
      complete: boolean
    }
  | { kind: 'unknown' }

export interface Limits {
  /** Milliseconds for the first answer, for evening out, and for looking for changes. */
  answer: number
  even: number
  remedies: number
}

export const DEFAULT_LIMITS: Limits = { answer: 12_000, even: 4_000, remedies: 10_000 }

export type Progress = (r: Result) => void

const now = () => performance.now()
const until = (ms: number) => {
  const end = now() + ms
  return () => now() > end
}

type Answer = { kind: 'sat'; model: (l: Lit) => boolean } | { kind: 'unsat'; facts: Fact[] } | { kind: 'unknown' }

class Question {
  readonly model: Model
  readonly plan: Plan
  readonly all: Fact[]
  private readonly switchOf: Map<string, Lit>

  constructor(plan: Plan) {
    this.plan = plan
    this.model = new Model(plan)
    this.switchOf = new Map([...this.model.facts].map(([l, f]) => [keyOf(f), l]))
    this.all = [...this.model.facts.values()]
  }

  /** Can these facts hold together? */
  ask(facts: readonly Fact[], stop: () => boolean): Answer {
    const r = this.model.solver.solve(facts.map((f) => this.switchOf.get(keyOf(f))!), stop)
    return r.kind === 'unsat' ? { kind: 'unsat', facts: r.core.map((l) => this.model.facts.get(l)!) } : r
  }
}

/** The facts that a counting argument leans on. */
function involved(facts: readonly Fact[], s: Shortfall): Fact[] {
  return facts.filter((f) => {
    if (f.k === 'need') return (s.price.get(`${f.day} ${f.shift}`) ?? 0) > 0
    if (f.k === 'cap') return (s.price.get(`${f.day} ${f.shift}`) ?? 0) < 0
    if (f.k === 'skill') return (s.skilled.get(`${f.day} ${f.shift}`) ?? 0) > 0
    if ('day' in f) return f.day >= s.from && f.day < s.to
    if ('week' in f) return f.week * 7 >= s.from && f.week * 7 < s.to
    return true
  })
}

type Clash = { facts: Fact[]; minimal: boolean; count: Count | null }

/** A list this long is no explanation; a count is better when there is one. */
const LONG = 10

/**
 * Finds out whether the plan is possible, and if not, why. Search and counting fail in different places: search is
 * quick with small clashes and hopeless with "63 needed, 60 possible", so each gets a turn.
 */
function decide(q: Question, limits: Limits): { kind: 'sat'; model: (l: Lit) => boolean } | { kind: 'clash'; clash: Clash } | { kind: 'unknown' } {
  const { plan, all } = q
  const quick = q.ask(all, until(Math.min(600, limits.answer)))
  if (quick.kind === 'sat') return quick
  const listed = quick.kind === 'unsat' ? shrink(q, quick.facts, until(limits.answer / 3)) : null
  if (listed && listed.facts.length <= LONG) return { kind: 'clash', clash: listed }
  const count = plainCount(plan, all)
  if (count) return { kind: 'clash', clash: { facts: lean(plan, all, count), minimal: false, count } }
  if (listed) return { kind: 'clash', clash: listed }
  const priced = anyShortfall(plan, all)
  if (priced) return { kind: 'clash', clash: { facts: lean(plan, all, priced), minimal: false, count: null } }
  const long = q.ask(all, until(limits.answer))
  if (long.kind !== 'unsat') return long
  return { kind: 'clash', clash: shrink(q, long.facts, until(limits.answer / 3)) }
}

/** Keeps only the kinds of fact that the count needs, so that it blames nothing idle. */
function lean(p: Plan, all: readonly Fact[], s: Shortfall): Fact[] {
  let facts = involved(all, s)
  for (const kind of ['pin', 'away', 'rest', 'nights', 'run', 'weekends', 'min', 'max'] as const) {
    const rest = facts.filter((f) => f.k !== kind)
    if (rest.length < facts.length && shortfall(p, rest, s.from, s.to, s)) facts = rest
  }
  return facts
}

/** Drops facts while the rest still clash: halves first, then one at a time. */
function shrink(q: Question, start: Fact[], stop: () => boolean): Clash {
  let facts = start
  let minimal = true
  const without = (drop: readonly Fact[]): boolean => {
    const gone = new Set(drop)
    const own = until(400)
    const r = q.ask(facts.filter((f) => !gone.has(f)), () => own() || stop())
    if (r.kind === 'unsat') facts = r.facts
    else if (r.kind === 'unknown' && drop.length === 1) minimal = false
    return r.kind === 'unsat'
  }
  for (let size = facts.length >> 1; size > 1; size >>= 1)
    for (let i = 0; i < facts.length && !stop(); ) if (!without(facts.slice(i, i + size))) i += size
  const kept = new Set<string>()
  for (;;) {
    const next = facts.find((f) => !kept.has(keyOf(f)))
    if (!next) return { facts, minimal, count: null }
    if (stop()) return { facts, minimal: false, count: null }
    if (!without([next])) kept.add(keyOf(next))
  }
}

/** One literal per cell of an earlier rota, true while the cell is as it was. */
function cellsOf(m: Model, rota: Rota): Lit[] {
  return rota.flatMap((row, i) => row.flatMap((s, d) => (m.x[i]?.[d] ? [s === null ? -m.on[i]![d]! : m.x[i]![d]![s]!] : [])).filter((l) => l !== undefined))
}

/**
 * Solves with few changes to an earlier rota. All its cells are held at first. Each contradiction names the cells in
 * the way, and only those are let go. That frees more than needed, so once there is an answer they are taken back,
 * half at a time, for as long as an answer remains.
 */
function closest(m: Model, fixed: readonly Lit[], stay: readonly Lit[], stop: () => boolean) {
  let held = stay.slice()
  for (;;) {
    const r = m.solver.solve([...fixed, ...held], stop)
    if (r.kind === 'sat') return takeBack(m, fixed, stay, r, stop)
    if (r.kind === 'unknown') return r
    const blamed = new Set(r.core)
    const left = held.filter((l) => !blamed.has(l))
    if (left.length === held.length) return r
    held = left
  }
}

function takeBack(m: Model, fixed: readonly Lit[], stay: readonly Lit[], found: { kind: 'sat'; model: (l: Lit) => boolean }, stop: () => boolean) {
  let best = found
  const kept = () => stay.filter((l) => best.model(l))
  for (let size = stay.length - kept().length; size >= 1; size = size === 1 ? 0 : Math.ceil(size / 2)) {
    const away = stay.filter((l) => !best.model(l))
    for (let i = 0; i < away.length && !stop(); i += size) {
      const back = away.slice(i, i + size).filter((l) => !best.model(l))
      if (!back.length) continue
      const own = until(TAKE_BACK)
      const r = m.solver.solve([...fixed, ...kept(), ...back], () => own() || stop())
      if (r.kind === 'sat') best = r
    }
  }
  return best
}

const TAKE_BACK = 60

/** An earlier rota. One that people have seen is held, so that little changes; a draft is only where to begin. */
export interface Earlier {
  rota: Rota
  seen: boolean
}

/** Solves, reports the first answer at once, then improves it. The last report is the final one. */
export function solve(plan: Plan, report: Progress = () => {}, limits: Limits = DEFAULT_LIMITS, earlier?: Earlier): Result {
  const q = new Question(plan)
  const cells = earlier ? cellsOf(q.model, earlier.rota) : []
  const near = cells.length ? closest(q.model, q.model.switches, cells, until(limits.answer / 4)) : null
  const stay = earlier?.seen ? cells : []
  const first = near?.kind === 'sat' ? near : decide(q, limits)
  if (first.kind === 'unknown') return first
  if (first.kind === 'sat') return even(q, first.model, stay, until(limits.even), report)

  const order = new Map(q.all.map((f, i) => [f, i]))
  const clash = { ...first.clash, facts: first.clash.facts.slice().sort((a, b) => order.get(a)! - order.get(b)!) }
  const found: Result = { kind: 'clash', ...clash, remedies: [], complete: false }
  report(found)
  const stop = until(limits.remedies)
  const remedies: Remedy[] = []
  const add = (changes: Edit[], solved: { plan: Plan; rota: Rota }) => {
    remedies.push({ changes, ...solved })
    report({ ...found, remedies: remedies.slice() })
  }
  const tried: Edit[][] = []
  let complete = true
  for (const options of candidates(plan, clash.facts)) {
    for (const edits of options) {
      if (stop()) complete = false
      else {
        const changed = apply(plan, edits)
        const rota = quick(changed, until(QUICK))
        if (rota) add(edits, { plan: changed, rota })
        else tried.push(edits)
        if (!rota) continue
      }
      break
    }
  }
  // No single change besides hiring helps: there is more than one clash, so pair a change here with one for the next.
  if (!remedies.some((r) => r.changes.every((e) => e.k !== 'hire'))) {
    const pairs = new Set<string>()
    const kinds = new Map<string, number>()
    for (const first of tried) {
      if (stop()) complete = false
      if (stop() || pairs.size >= PAIRS) break
      const kind = first[0]!.k
      if (first.length > 1 || kind === 'hire' || (kinds.get(kind) ?? 0) >= 2) continue
      const changed = apply(plan, first)
      const next = decide(new Question(changed), { ...limits, answer: 600 })
      if (next.kind !== 'clash') continue
      for (const options of candidates(changed, next.clash.facts)) {
        const second = options[0]!
        const id = [...first, ...second].map((e) => JSON.stringify(e)).sort().join()
        if (stop() || pairs.size >= PAIRS) break
        if (remedies.some((r) => reaches(r.changes, [...first, ...second]))) continue
        if (second.length > 1 || second[0]!.k === 'hire' || pairs.has(id)) continue
        const both = apply(changed, second)
        const rota = quick(both, until(QUICK))
        if (!rota) continue
        pairs.add(id)
        kinds.set(kind, (kinds.get(kind) ?? 0) + 1)
        add([...first, ...second], { plan: both, rota })
        break
      }
    }
  }
  return { ...found, remedies, complete }
}

const QUICK = 1500
const PAIRS = 4

const size = (e: Edit) => ('to' in e && 'from' in e && typeof e.to === 'number' && typeof e.from === 'number' ? Math.abs(e.to - e.from) : 0)
const aim = (e: Edit) => JSON.stringify({ ...e, from: 0, to: 0 })

/** Whether the larger set changes everything the smaller one does, by as much or more. Then it is not worth offering. */
export function reaches(smaller: Edit[], larger: Edit[]): boolean {
  return smaller.every((a) => larger.some((b) => aim(a) === aim(b) && size(a) <= size(b)))
}

/** A checked rota for a plan, or null when there is none or it was not found in time. */
function quick(plan: Plan, stop: () => boolean): Rota | null {
  if (plainCount(plan, factsOf(plan))) return null
  const q = new Question(plan)
  const r = q.ask(q.all, stop)
  if (r.kind !== 'sat') return null
  const rota = q.model.rota(r.model)
  return check(plan, rota).length ? null : rota
}

/** How long to look for a fairer rota that also stays close to the earlier one. */
const HOLD = 1500

/** Wishes first, then nights, then weekends. Each aim is kept while the next is improved. */
function even(q: Question, found: (l: Lit) => boolean, stay: readonly Lit[], stop: () => boolean, report: Progress): Result {
  const { model, plan } = q
  let best = found
  let keep = model.switches
  const quality: Quality = { wishes: 0, wishesLeast: true, nights: null, weekends: null, settled: true }
  const show = (): Result => {
    const rota = model.rota(best)
    // The figures come from the finished rota and not from the aims, which were set for an earlier one.
    const measured = measure(plan, rota)
    if (!measured) throw new Error(`The rota breaks a rule, so it is not shown: ${check(plan, rota)[0]}`)
    return { ...measured, quality: { ...measured.quality, wishesLeast: quality.wishesLeast, settled: quality.settled } }
  }
  const tighten = (more: Lit[]): 'yes' | 'no' | 'late' => {
    const slice = until(HOLD)
    const held = stay.length ? closest(model, [...keep, ...more], stay, () => slice() || stop()) : null
    const r = held && held.kind !== 'unknown' ? held : model.solver.solve([...keep, ...more], stop)
    if (r.kind === 'sat') best = r.model
    return r.kind === 'sat' ? 'yes' : r.kind === 'unsat' ? 'no' : 'late'
  }

  const wished = plan.people.flatMap((p, i) => p.wishes.filter((d) => d < daysOf(plan) && !p.away.includes(d)).map((d) => model.on[i]![d]!))
  quality.wishes = wished.filter(best).length
  const shares = [
    { key: 'nights' as const, rows: plan.people.map((_, i) => model.nights(i)) },
    { key: 'weekends' as const, rows: plan.people.map((_, i) => model.weekends(i)) },
  ].filter((x) => x.rows.every((r) => r !== null)).map((x) => ({ key: x.key, rows: x.rows as Lit[][] }))
  const weight = plan.people.map((p) => p.maxHours)
  const spread = (rows: Lit[][], of: (l: Lit) => boolean) => {
    const counts = rows.map((r) => r.filter(of).length)
    return unevenness(counts, weight)
  }
  for (const s of shares) quality[s.key] = spread(s.rows, best)
  report(show())

  if (quality.wishes > 0) {
    const total = model.count(wished, quality.wishes)
    while (quality.wishes > 0) {
      const r = tighten([-total[quality.wishes - 1]!])
      if (r !== 'yes') {
        if (r === 'late') quality.wishesLeast = quality.settled = false
        break
      }
      quality.wishes = wished.filter(best).length
    }
    if (quality.wishes < total.length) keep = [...keep, -total[quality.wishes]!]
    for (const s of shares) quality[s.key] = spread(s.rows, best)
    report(show())
  }

  for (const s of shares) {
    // The total is nearly fixed by the cover, so fair shares are worked out from the rota in hand.
    const total = s.rows.reduce((n, r) => n + r.filter(best).length, 0)
    const fair = shareOf(total, weight)
    const counters = s.rows.map((r) => model.count(r, r.length))
    const within = (gap: number): Lit[] =>
      counters.flatMap((c, i) => {
        const most = Math.floor(fair[i]! + gap)
        const least = Math.ceil(fair[i]! - gap)
        return [...(most < c.length ? [-c[most]!] : []), ...(least > 0 ? [c[least - 1]!] : [])]
      })
    let held: Lit[] = []
    while (quality[s.key]! > 0.5) {
      const r = tighten(within(quality[s.key]! - 0.25))
      if (r === 'late') quality.settled = false
      if (r !== 'yes') break
      const gap = Math.max(...s.rows.map((row, i) => Math.abs(row.filter(best).length - fair[i]!)))
      held = within(gap)
      quality[s.key] = Math.min(gap, quality[s.key]! - 0.25)
      for (const t of shares) if (t !== s) quality[t.key] = spread(t.rows, best)
    }
    keep = [...keep, ...held]
    report(show())
  }
  return show()
}

/**
 * A finished rota as it stands, when it still keeps every rule of the plan. A rota that was sent or saved is shown
 * this way: solving again could hand the reader a different one that is just as good.
 */
export function measure(plan: Plan, rota: Rota): Extract<Result, { kind: 'rota' }> | null {
  if (check(plan, rota).length) return null
  const weight = plan.people.map((p) => p.maxHours)
  const count = (of: (row: (number | null)[]) => number) => unevenness(rota.map(of), weight)
  const wishes = plan.people.reduce((n, p, i) => n + p.wishes.filter((d) => d < daysOf(plan) && !p.away.includes(d) && rota[i]![d] !== null).length, 0)
  const weeks = Array.from({ length: plan.weeks }, (_, w) => w * 7)
  return {
    kind: 'rota',
    rota,
    quality: {
      wishes,
      wishesLeast: wishes === 0,
      nights: plan.shifts.some((s) => s.night) ? count((row) => row.filter((s) => s !== null && plan.shifts[s]!.night).length) : null,
      weekends: count((row) => weeks.filter((m) => row[m + 5] !== null || row[m + 6] !== null).length),
      settled: true,
    },
  }
}

export const shareOf = (total: number, weight: number[]): number[] => {
  const sum = weight.reduce((a, b) => a + b, 0)
  return weight.map((w) => (sum ? (total * w) / sum : 0))
}

/** The largest distance between what someone has and their share. */
export function unevenness(counts: number[], weight: number[]): number {
  const fair = shareOf(counts.reduce((a, b) => a + b, 0), weight)
  return Math.max(0, ...counts.map((n, i) => Math.abs(n - fair[i]!)))
}

/**
 * Changes worth trying, each from the smallest amount up. A single change can only help if it touches the clash,
 * so nothing outside it is tried.
 */
function* candidates(p: Plan, clash: readonly Fact[]): Generator<Edit[][]> {
  const longest = Math.max(...p.shifts.map(lengthOf)) / 60
  const steps = (from: number, count: number, size: number) => Array.from({ length: count }, (_, i) => from + size * (i + 1))
  const seen = new Set<string>()
  const once = (id: string) => !seen.has(id) && Boolean(seen.add(id))

  const limits = clash.filter((f) => f.k === 'max')
  // In a count every place weighs the same, so one day's cover is no better a change than another's.
  const counted = clash.filter((f) => f.k === 'need').length > LONG
  const people = [...new Set(clash.flatMap((f) => ('person' in f ? [f.person] : [])))]
  for (const f of clash) if (f.k === 'pin') yield [[{ k: 'pin', person: f.person, day: f.day }]]
  if (people.length > 1 || clash.some((f) => f.k === 'need' || f.k === 'skill')) {
    const skills = [...new Set(clash.flatMap((f) => (f.k === 'skill' ? [f.skill] : [])))]
    if (clash.some((f) => f.k === 'need' || f.k === 'skill')) yield [...steps(0, Math.floor(40 / longest), longest).map((hours): Edit[] => [{ k: 'hire', hours, skills }]), ...[2, 3, 4].map((n) => Array.from({ length: n }, (): Edit => ({ k: 'hire', hours: 40, skills })))]
  }
  for (const f of clash) {
    if (f.k === 'away') yield [[{ k: 'away', person: f.person, day: f.day }]]
    if (f.k === 'rest') yield steps(f.hours, 4, -1).filter((to) => to >= 0).map((to) => [{ k: 'rule', rule: 'rest', person: f.person, from: f.hours, to }])
    if (f.k === 'run') yield steps(f.days, 2, 1).map((to) => [{ k: 'rule', rule: 'daysInRow', person: f.person, from: f.days, to }])
    if (f.k === 'nights') yield steps(f.nights, 2, 1).map((to) => [{ k: 'rule', rule: 'nightsInRow', person: f.person, from: f.nights, to }])
    if (f.k === 'weekends') yield [[{ k: 'rule', rule: 'weekendsOff', person: f.person, from: f.count, to: f.count - 1 }]]
    if (f.k === 'need' && !counted) yield steps(f.count, Math.min(2, f.count), -1).map((to) => [{ k: 'cover', day: f.day, shift: f.shift, from: f.count, to }])
    if (f.k === 'cap') yield steps(f.count, 2, 1).map((to) => [{ k: 'cover', day: f.day, shift: f.shift, from: f.count, to }])
    if (f.k === 'skill') yield steps(f.count, f.count, -1).map((to) => [{ k: 'skill', day: f.day, shift: f.shift, skill: f.skill, from: f.count, to }])
    if (f.k === 'max' && once(`max ${f.person}`)) yield steps(f.hours, 2, longest).map((to) => [{ k: 'max', person: f.person, from: f.hours, to }])
    if (f.k === 'min' && once(`min ${f.person}`)) yield steps(f.hours, 3, -longest).map((to) => [{ k: 'min', person: f.person, from: f.hours, to: Math.max(0, to) }])
  }
  if (limits.length > 1) {
    const from = Math.max(...limits.map((f) => f.hours))
    yield steps(from, 2, longest).map((to) => [{ k: 'max-all', from, to }])
  }
  const shared = [
    ['weekends', 'weekendsOff', -1, 1],
    ['rest', 'rest', -1, 3],
    ['run', 'daysInRow', 1, 2],
    ['nights', 'nightsInRow', 1, 2],
  ] as const
  for (const [kind, rule, size, tries] of shared) {
    const from = p.rules[rule]
    if (clash.filter((f) => f.k === kind).length > 1) yield steps(from, tries, size).filter((to) => to >= 0).map((to) => [{ k: 'rule-all', rule, from, to }])
  }
}

export function apply(p: Plan, edits: readonly Edit[]): Plan {
  let out = p
  const person = (i: number, f: (x: Person) => Partial<Person>) => {
    out = { ...out, people: out.people.map((x, n) => (n === i ? { ...x, ...f(x) } : x)) }
  }
  const cover = (day: number, shift: number, change: { count?: number; skilled?: number }) => {
    const id = p.shifts[shift]!.id
    const old = out.changes.find((c) => c.day === day && c.shift === id)
    out = { ...out, changes: [...out.changes.filter((c) => c !== old), { day, shift: id, ...old, ...change }] }
  }
  for (const e of edits) {
    switch (e.k) {
      case 'cover':
        cover(e.day, e.shift, { count: e.to })
        break
      case 'skill':
        cover(e.day, e.shift, { skilled: e.to })
        break
      case 'max':
        person(e.person, () => ({ maxHours: e.to }))
        break
      case 'min':
        person(e.person, () => ({ minHours: e.to }))
        break
      case 'max-all':
        out = { ...out, people: out.people.map((x) => ({ ...x, maxHours: Math.max(x.maxHours, e.to) })) }
        break
      case 'away':
        person(e.person, (x) => ({ away: x.away.filter((d) => d !== e.day) }))
        break
      case 'pin':
        out = { ...out, pins: out.pins.filter((x) => x.day !== e.day || x.person !== p.people[e.person]!.id) }
        break
      case 'rule':
        person(e.person, (x) => ({ rules: { ...x.rules, [e.rule]: e.to } }))
        break
      case 'rule-all':
        out = { ...out, rules: { ...out.rules, [e.rule]: e.to } }
        break
      case 'hire':
        out = { ...out, people: [...out.people, { id: newId(out), name: 'New person', skills: e.skills, minHours: 0, maxHours: e.hours, away: [], wishes: [] }] }
    }
  }
  return out
}

function newId(p: Plan): string {
  for (let n = p.people.length + 1; ; n++) if (!p.people.some((x) => x.id === `p${n}`)) return `p${n}`
}

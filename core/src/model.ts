// Turns a plan into clauses. Every fact the planner entered gets its own switch, a literal that is true when the
// fact is in force. Solving assumes all switches; when that fails, the switches to blame are the facts that clash.

import { factsOf, tooClose, type Fact } from './facts.ts'
import { daysOf, lengthOf, type Plan, type Rota } from './input.ts'
import { Solver, type Lit } from './sat.ts'

export class Model {
  readonly solver = new Solver()
  readonly facts = new Map<Lit, Fact>()
  /** x[person][day][shift]: this person works this shift. */
  readonly x: Lit[][][]
  /** on[person][day]: works at all that day. */
  readonly on: Lit[][]
  private readonly covers = new Map<string, Lit[]>()
  private readonly totals = new Map<string, Map<number, Lit>>()
  /** A literal that is always true. */
  private readonly yes: Lit

  readonly plan: Plan

  constructor(plan: Plan) {
    this.plan = plan
    const s = this.solver
    this.yes = s.newVar()
    s.add([this.yes])
    const days = daysOf(plan)
    this.x = plan.people.map(() => Array.from({ length: days }, () => plan.shifts.map(() => s.newVar())))
    this.on = this.x.map((person) =>
      person.map((shifts) => {
        const on = s.newVar()
        s.add([-on, ...shifts])
        for (const l of shifts) s.add([on, -l])
        for (let a = 0; a < shifts.length; a++) for (let b = a + 1; b < shifts.length; b++) s.add([-shifts[a]!, -shifts[b]!])
        return on
      }),
    )
    for (const f of factsOf(plan)) this.inForce(f, days)
  }

  get switches(): Lit[] {
    return [...this.facts.keys()]
  }

  rota(model: (l: Lit) => boolean): Rota {
    return this.x.map((person) => person.map((shifts) => {
      const at = shifts.findIndex(model)
      return at < 0 ? null : at
    }))
  }

  private inForce(fact: Fact, days: number): void {
    const sw = this.solver.newVar(true)
    this.facts.set(sw, fact)
    for (const c of this.clauses(fact, days)) this.solver.add([-sw, ...c])
  }

  private clauses(f: Fact, days: number): Lit[][] {
    const { plan, x, on } = this
    switch (f.k) {
      case 'need':
        return [[this.staffed(f.day, f.shift, f.count)[f.count - 1]!]]
      case 'cap':
        return f.count >= plan.people.length ? [] : [[-this.staffed(f.day, f.shift, f.count)[f.count]!]]
      case 'skill': {
        const able = plan.people.flatMap((p, i) => (p.skills.includes(f.skill) ? [x[i]![f.day]![f.shift]!] : []))
        return [[this.count(able, f.count)[f.count - 1]!]]
      }
      case 'away':
        return [[-on[f.person]![f.day]!]]
      case 'pin':
        return [[f.shift === null ? -on[f.person]![f.day]! : x[f.person]![f.day]![f.shift]!]]
      case 'max': {
        const total = this.hours(f.person, f.week)
        const over = [...total.keys()].filter((m) => m > f.hours * 60)
        return over.length ? [[-total.get(Math.min(...over))!]] : []
      }
      case 'min': {
        const total = this.hours(f.person, f.week)
        const enough = [...total.keys()].filter((m) => m >= f.hours * 60)
        return [enough.length ? [total.get(Math.min(...enough))!] : []]
      }
      case 'rest':
        return tooClose(plan.shifts, f.hours).flatMap(({ gap, a, b }) => Array.from({ length: Math.max(0, days - gap) }, (_, d) => [-x[f.person]![d]![a]!, -x[f.person]![d + gap]![b]!]))
      case 'run':
        return inRow(on[f.person]!, f.days)
      case 'nights':
        return inRow(this.nights(f.person)!, f.nights)
      case 'weekends': {
        const free = this.weekends(f.person).map((l) => -l)
        return [f.count > free.length ? [] : [this.count(free, f.count)[f.count - 1]!]]
      }
    }
  }

  /** staffed[k]: at least k + 1 people are on this shift. Shared by the facts about it. */
  private staffed(day: number, shift: number, count: number): Lit[] {
    return once(this.covers, `${day} ${shift}`, () => this.count(this.x.map((p) => p[day]![shift]!), count + 1))
  }

  private hours(i: number, week: number): Map<number, Lit> {
    return once(this.totals, `${i} ${week}`, () => this.minutes(i, week))
  }

  /** For each day, whether this person works a night; null when no shift is a night. */
  nights(i: number): Lit[] | null {
    const at = this.plan.shifts.flatMap((x, s) => (x.night ? [s] : []))
    return at.length ? this.x[i]!.map((shifts) => this.any(at.map((s) => shifts[s]!))) : null
  }

  /** For each weekend, whether any of it is worked. */
  weekends(i: number): Lit[] {
    return Array.from({ length: this.plan.weeks }, (_, w) => this.any([this.on[i]![w * 7 + 5]!, this.on[i]![w * 7 + 6]!]))
  }

  private any(lits: Lit[]): Lit {
    if (lits.length === 1) return lits[0]!
    const v = this.solver.newVar()
    this.solver.add([-v, ...lits])
    for (const l of lits) this.solver.add([v, -l])
    return v
  }

  /** out[k] is true exactly when at least k + 1 of the literals are true, for k below `upTo`. */
  count(lits: Lit[], upTo: number): Lit[] {
    let prev: Lit[] = Array.from({ length: upTo }, () => -this.yes)
    for (const l of lits) {
      const next = prev.map((same, k) => {
        const less = k === 0 ? this.yes : prev[k - 1]!
        return this.step(l, less, same)
      })
      prev = next
    }
    return prev
  }

  /** same or (l and less) */
  private step(l: Lit, less: Lit, same: Lit): Lit {
    if (less === -this.yes) return same
    const v = this.solver.newVar()
    this.solver.add([v, -same])
    this.solver.add([v, -l, -less])
    this.solver.add([-v, same, l])
    this.solver.add([-v, same, less])
    return v
  }

  /** For each total that can occur in the week, a literal that is true exactly when at least that many minutes are worked. */
  private minutes(i: number, week: number): Map<number, Lit> {
    const lengths = this.plan.shifts.map(lengthOf)
    let totals = new Map<number, Lit>([[0, this.yes]])
    const atLeast = (from: Map<number, Lit>, m: number): Lit => {
      let best: number | null = null
      for (const t of from.keys()) if (t >= m && (best === null || t < best)) best = t
      return best === null ? -this.yes : from.get(best)!
    }
    for (let d = week * 7; d < week * 7 + 7; d++) {
      const reach = new Set<number>()
      for (const t of totals.keys()) for (const m of [0, ...lengths]) reach.add(t + m)
      const next = new Map<number, Lit>()
      const byLength = [...new Set(lengths)].map((m) => ({ m, lit: this.any(lengths.flatMap((x, s) => (x === m ? [this.x[i]![d]![s]!] : []))) }))
      for (const m of reach) {
        if (m === 0) {
          next.set(0, this.yes)
          continue
        }
        const v = this.solver.newVar()
        const off = -this.on[i]![d]!
        const cases = [{ lit: off, before: atLeast(totals, m) }, ...byLength.map((x) => ({ lit: x.lit, before: m - x.m <= 0 ? this.yes : atLeast(totals, m - x.m) }))]
        for (const c of cases) {
          this.solver.add([v, -c.lit, -c.before])
          this.solver.add([-v, -c.lit, c.before])
        }
        next.set(m, v)
      }
      totals = next
    }
    return totals
  }
}

/** Of any most + 1 in a row, one is false. */
const inRow = (lits: Lit[], most: number): Lit[][] => Array.from({ length: Math.max(0, lits.length - most) }, (_, d) => lits.slice(d, d + most + 1).map((l) => -l))

function once<V>(map: Map<string, V>, key: string, make: () => V): V {
  let v = map.get(key)
  if (v === undefined) map.set(key, (v = make()))
  return v
}

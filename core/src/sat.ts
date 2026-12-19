// A small conflict-driven SAT solver: two watched literals, activity-ordered decisions, learned clauses,
// restarts, and assumptions. When assumptions cannot hold together it says which ones were used to prove it.
//
// Literals are non-zero integers as in DIMACS: 3 is "variable 3 is true", -3 is "variable 3 is false".

export type Lit = number

export type Outcome = { kind: 'sat'; model: (l: Lit) => boolean } | { kind: 'unsat'; core: Lit[] } | { kind: 'unknown' }

interface Clause {
  lits: Int32Array
  learned: boolean
  /** Number of decision levels in the clause when it was learned: fewer means more useful. */
  spread: number
  dead: boolean
}

const index = (l: Lit) => (l > 0 ? 2 * l : -2 * l + 1)

/** 1 1 2 1 1 2 4 ...: how long to search before restarting. */
function luby(i: number): number {
  let k = 1
  while ((1 << k) - 1 < i + 1) k++
  return (1 << k) - 1 === i + 1 ? 1 << (k - 1) : luby(i - (1 << (k - 1)) + 1)
}

export class Solver {
  vars = 0
  conflicts = 0
  /** When set, every learned clause is recorded so that a proof can be checked. */
  proof: Lit[][] | null = null

  private broken = false
  private clauses: Clause[] = []
  private learned: Clause[] = []
  private watches: Clause[][] = [[], []]
  private value: Int8Array = new Int8Array(64)
  private level: Int32Array = new Int32Array(64)
  private reason: (Clause | null)[] = [null]
  private phase: Int8Array = new Int8Array(64)
  private activity: Float64Array = new Float64Array(64)
  private seen: Uint8Array = new Uint8Array(64)
  private bump = 1
  private trail: Lit[] = []
  private marks: number[] = []
  private head = 0
  private heap: number[] = []
  private place: Int32Array = new Int32Array(64).fill(-1)

  newVar(likely = false): Lit {
    const v = ++this.vars
    if (v >= this.value.length) this.grow()
    this.reason.push(null)
    this.watches.push([], [])
    this.phase[v] = likely ? 1 : -1
    this.place[v] = -1
    this.push(v)
    return v
  }

  /** Try this value first when the variable comes up for a decision. */
  prefer(l: Lit): void {
    this.phase[Math.abs(l)] = l > 0 ? 1 : -1
  }

  add(input: readonly Lit[]): void {
    if (this.broken) return
    this.backTo(0)
    const lits: Lit[] = []
    for (const l of new Set(input)) {
      if (this.of(l) === 1 || input.includes(-l)) return
      if (this.of(l) === 0) lits.push(l)
    }
    if (lits.length === 0) this.broken = true
    else if (lits.length === 1) {
      this.assign(lits[0]!, null)
      if (this.propagate()) this.broken = true
    } else this.attach({ lits: Int32Array.from(lits), learned: false, spread: 0, dead: false })
  }

  /** `stop` is asked about every thousand conflicts. */
  solve(assumptions: readonly Lit[] = [], stop: () => boolean = () => false): Outcome {
    if (this.broken) return { kind: 'unsat', core: [] }
    this.backTo(0)
    let round = 0
    let budget = 100 * luby(round)
    let keep = 2000 + this.clauses.length / 3
    for (;;) {
      const clash = this.propagate()
      if (clash) {
        this.conflicts++
        budget--
        if (this.marks.length === 0) {
          this.broken = true
          this.proof?.push([])
          return { kind: 'unsat', core: [] }
        }
        const { lits, back, spread } = this.analyse(clash)
        this.proof?.push(lits.slice())
        this.backTo(back)
        if (lits.length === 1) this.assign(lits[0]!, null)
        else {
          const c: Clause = { lits: Int32Array.from(lits), learned: true, spread, dead: false }
          this.attach(c)
          this.assign(lits[0]!, c)
        }
        this.bump /= 0.95
        if (this.conflicts % 1000 === 0 && stop()) return { kind: 'unknown' }
        continue
      }
      if (budget <= 0) {
        budget = 100 * luby(++round)
        this.backTo(0)
        if (this.learned.length > keep) {
          this.forget()
          keep *= 1.1
        }
        continue
      }
      let next: Lit = 0
      while (this.marks.length < assumptions.length) {
        const a = assumptions[this.marks.length]!
        const v = this.of(a)
        if (v === 1) this.marks.push(this.trail.length)
        else if (v === -1) return { kind: 'unsat', core: this.blame(a) }
        else {
          next = a
          break
        }
      }
      if (!next) {
        const v = this.pick()
        if (!v) {
          const model = this.value.slice()
          this.backTo(0)
          return { kind: 'sat', model: (l) => (l > 0 ? model[l] === 1 : model[-l] === -1) }
        }
        next = this.phase[v] === 1 ? v : -v
      }
      this.marks.push(this.trail.length)
      this.assign(next, null)
    }
  }

  private of(l: Lit): number {
    return l > 0 ? this.value[l]! : -this.value[-l]!
  }

  private grow(): void {
    const n = this.value.length * 2
    const copy = <T extends Int8Array | Int32Array | Float64Array | Uint8Array>(to: T, from: T): T => {
      to.set(from as never)
      return to
    }
    this.value = copy(new Int8Array(n), this.value)
    this.phase = copy(new Int8Array(n), this.phase)
    this.level = copy(new Int32Array(n), this.level)
    this.place = copy(new Int32Array(n).fill(-1), this.place)
    this.activity = copy(new Float64Array(n), this.activity)
    this.seen = copy(new Uint8Array(n), this.seen)
  }

  private attach(c: Clause): void {
    ;(c.learned ? this.learned : this.clauses).push(c)
    this.watches[index(c.lits[0]!)]!.push(c)
    this.watches[index(c.lits[1]!)]!.push(c)
  }

  private assign(l: Lit, why: Clause | null): void {
    const v = Math.abs(l)
    this.value[v] = l > 0 ? 1 : -1
    this.level[v] = this.marks.length
    this.reason[v] = why
    this.trail.push(l)
  }

  private propagate(): Clause | null {
    while (this.head < this.trail.length) {
      const off = -this.trail[this.head++]!
      const list = this.watches[index(off)]!
      let kept = 0
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!
        if (c.dead) continue
        const { lits } = c
        if (lits[0] === off) {
          lits[0] = lits[1]!
          lits[1] = off
        }
        const first = lits[0]!
        if (this.of(first) === 1) {
          list[kept++] = c
          continue
        }
        let moved = false
        for (let k = 2; k < lits.length; k++) {
          if (this.of(lits[k]!) === -1) continue
          lits[1] = lits[k]!
          lits[k] = off
          this.watches[index(lits[1]!)]!.push(c)
          moved = true
          break
        }
        if (moved) continue
        list[kept++] = c
        if (this.of(first) === -1) {
          while (++i < list.length) list[kept++] = list[i]!
          list.length = kept
          this.head = this.trail.length
          return c
        }
        this.assign(first, c)
      }
      list.length = kept
    }
    return null
  }

  /** First unique implication point: the clause that would have prevented this conflict. */
  private analyse(clash: Clause): { lits: Lit[]; back: number; spread: number } {
    const lits: Lit[] = [0]
    const touched: number[] = []
    const here = this.marks.length
    let open = 0
    let at = this.trail.length
    let from: Clause | null = clash
    let uip: Lit = 0
    do {
      for (const l of from!.lits) {
        if (l === uip) continue
        const v = Math.abs(l)
        if (this.seen[v] || this.level[v] === 0) continue
        this.seen[v] = 1
        touched.push(v)
        this.raise(v)
        if (this.level[v] === here) open++
        else lits.push(l)
      }
      do uip = this.trail[--at]!
      while (!this.seen[Math.abs(uip)])
      from = this.reason[Math.abs(uip)]!
      open--
    } while (open > 0)
    lits[0] = -uip

    // Drop literals already implied by the others.
    const short = lits.filter((l, i) => {
      const why = this.reason[Math.abs(l)]
      return i === 0 || !why || why.lits.some((x) => Math.abs(x) !== Math.abs(l) && !this.seen[Math.abs(x)] && this.level[Math.abs(x)]! > 0)
    })
    for (const v of touched) this.seen[v] = 0

    let back = 0
    for (let i = 1; i < short.length; i++) {
      const at = this.level[Math.abs(short[i]!)]!
      if (at > back) {
        back = at
        ;[short[1], short[i]] = [short[i]!, short[1]!]
      }
    }
    return { lits: short, back, spread: new Set(short.map((l) => this.level[Math.abs(l)])).size }
  }

  /** The assumptions that force `a` to be false, with `a` itself. */
  private blame(a: Lit): Lit[] {
    const core = [a]
    const seen = new Set([Math.abs(a)])
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const l = this.trail[i]!
      const v = Math.abs(l)
      if (!seen.has(v) || this.level[v] === 0) continue
      const why = this.reason[v]
      if (why) for (const x of why.lits) seen.add(Math.abs(x))
      else if (l !== a) core.push(l)
    }
    return core
  }

  private backTo(to: number): void {
    if (this.marks.length <= to) return
    const until = this.marks[to]!
    while (this.trail.length > until) {
      const l = this.trail.pop()!
      const v = Math.abs(l)
      this.phase[v] = l > 0 ? 1 : -1
      this.value[v] = 0
      this.reason[v] = null
      if (this.place[v] === -1) this.push(v)
    }
    this.marks.length = to
    this.head = this.trail.length
  }

  /** Forgets the less useful half of what was learned. Called at level 0, so no clause is in use above it. */
  private forget(): void {
    this.learned.sort((a, b) => a.spread - b.spread)
    const half = this.learned.length >> 1
    this.learned = this.learned.filter((c, i) => {
      if (i < half || c.spread <= 2) return true
      c.dead = true
      return false
    })
  }

  private pick(): number {
    while (this.heap.length) {
      const v = this.pop()
      if (this.value[v] === 0) return v
    }
    return 0
  }

  private raise(v: number): void {
    this.activity[v]! += this.bump
    if (this.activity[v]! > 1e100) {
      for (let i = 1; i <= this.vars; i++) this.activity[i]! *= 1e-100
      this.bump *= 1e-100
    }
    if (this.place[v] !== -1) this.up(this.place[v]!)
  }

  // A binary heap of unassigned variables, most active first.
  private push(v: number): void {
    this.place[v] = this.heap.length
    this.heap.push(v)
    this.up(this.heap.length - 1)
  }

  private pop(): number {
    const top = this.heap[0]!
    const last = this.heap.pop()!
    this.place[top] = -1
    if (this.heap.length) {
      this.heap[0] = last
      this.place[last] = 0
      this.down(0)
    }
    return top
  }

  private up(i: number): void {
    const v = this.heap[i]!
    while (i > 0) {
      const p = (i - 1) >> 1
      const w = this.heap[p]!
      if (this.activity[w]! >= this.activity[v]!) break
      this.heap[i] = w
      this.place[w] = i
      i = p
    }
    this.heap[i] = v
    this.place[v] = i
  }

  private down(i: number): void {
    const v = this.heap[i]!
    for (;;) {
      let c = 2 * i + 1
      if (c >= this.heap.length) break
      if (c + 1 < this.heap.length && this.activity[this.heap[c + 1]!]! > this.activity[this.heap[c]!]!) c++
      const w = this.heap[c]!
      if (this.activity[v]! >= this.activity[w]!) break
      this.heap[i] = w
      this.place[w] = i
      i = c
    }
    this.heap[i] = v
    this.place[v] = i
  }
}

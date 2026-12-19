// An independent check of "impossible". Every learned clause must follow from the clauses before it by
// unit propagation alone, and the last one must be empty. Slow and simple on purpose; it shares nothing with the solver.

import type { Lit } from '../src/sat.ts'

function followsByPropagation(vars: number, clauses: readonly Lit[][], target: readonly Lit[]): boolean {
  const value = new Int8Array(vars + 1)
  const of = (l: Lit) => (l > 0 ? value[l]! : -value[-l]!)
  const set = (l: Lit) => (value[Math.abs(l)] = l > 0 ? 1 : -1)
  for (const l of target) {
    if (of(l) === 1) return true
    set(-l)
  }
  for (let changed = true; changed; ) {
    changed = false
    for (const c of clauses) {
      if (c.some((l) => of(l) === 1)) continue
      const open = c.filter((l) => of(l) === 0)
      if (open.length === 0) return true
      if (open.length === 1) {
        set(open[0]!)
        changed = true
      }
    }
  }
  return false
}

export function refutes(vars: number, clauses: readonly Lit[][], proof: readonly Lit[][]): boolean {
  const all = clauses.map((c) => [...new Set(c)])
  for (const step of proof) {
    if (!followsByPropagation(vars, all, step)) return false
    if (step.length === 0) return true
    all.push(step)
  }
  return followsByPropagation(vars, all, [])
}

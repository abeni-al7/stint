import { describe, expect, it } from 'vitest'
import { Solver, type Lit } from '../src/sat.ts'
import { refutes } from './proof.ts'

function numbers(seed: number) {
  return (n: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
}

const random = (next: (n: number) => number, vars: number, count: number): Lit[][] =>
  Array.from({ length: count }, () => Array.from({ length: 2 + next(2) }, () => (next(2) ? 1 : -1) * (1 + next(vars))))

const bruteForce = (vars: number, clauses: Lit[][]): boolean => {
  for (let m = 0; m < 1 << vars; m++) if (clauses.every((c) => c.some((l) => ((m >> (Math.abs(l) - 1)) & 1) === (l > 0 ? 1 : 0)))) return true
  return false
}

const build = (vars: number, clauses: Lit[][]) => {
  const s = new Solver()
  s.proof = []
  for (let i = 0; i < vars; i++) s.newVar()
  for (const c of clauses) s.add(c)
  return s
}

/** n+1 pigeons in n holes: short to state, hard to refute. */
function pigeons(n: number): { vars: number; clauses: Lit[][] } {
  const v = (p: number, h: number) => p * n + h + 1
  const clauses: Lit[][] = []
  for (let p = 0; p <= n; p++) clauses.push(Array.from({ length: n }, (_, h) => v(p, h)))
  for (let h = 0; h < n; h++) for (let p = 0; p <= n; p++) for (let q = p + 1; q <= n; q++) clauses.push([-v(p, h), -v(q, h)])
  return { vars: n * (n + 1), clauses }
}

describe('the solver', () => {
  it('agrees with trying every assignment, 3000 random formulas', () => {
    const next = numbers(11)
    let sat = 0
    for (let i = 0; i < 3000; i++) {
      const vars = 4 + next(7)
      const clauses = random(next, vars, Math.round(vars * (1.5 + next(30) / 10)))
      const s = build(vars, clauses)
      const r = s.solve()
      expect(r.kind).toBe(bruteForce(vars, clauses) ? 'sat' : 'unsat')
      if (r.kind === 'sat') {
        sat++
        expect(clauses.every((c) => c.some(r.model))).toBe(true)
      }
    }
    expect(sat).toBeGreaterThan(500)
    expect(sat).toBeLessThan(2500)
  })

  it('blames only assumptions that really clash, and can be asked again', () => {
    const next = numbers(5)
    let cores = 0
    for (let i = 0; i < 800; i++) {
      const vars = 8
      const clauses = random(next, vars, 14)
      const s = build(vars, clauses)
      for (let round = 0; round < 3; round++) {
        const assume = [...new Set(Array.from({ length: 5 }, () => 1 + next(vars)))].map((v) => (next(2) ? v : -v))
        const r = s.solve(assume)
        expect(r.kind).toBe(bruteForce(vars, [...clauses, ...assume.map((l) => [l])]) ? 'sat' : 'unsat')
        if (r.kind === 'unsat') {
          cores++
          expect(r.core.every((l) => assume.includes(l))).toBe(true)
          expect(bruteForce(vars, [...clauses, ...r.core.map((l) => [l])])).toBe(false)
        } else if (r.kind === 'sat') expect(assume.every(r.model)).toBe(true)
      }
    }
    expect(cores).toBeGreaterThan(200)
  })

  it('refutes the pigeonhole problem with a proof that checks', () => {
    const { vars, clauses } = pigeons(6)
    const s = build(vars, clauses)
    expect(s.solve().kind).toBe('unsat')
    expect(refutes(vars, clauses, s.proof!)).toBe(true)
    expect(refutes(vars, clauses.slice(1), s.proof!)).toBe(false)
  })

  it('stops when told to, without claiming an answer', () => {
    const { vars, clauses } = pigeons(10)
    expect(build(vars, clauses).solve([], () => true).kind).toBe('unknown')
  })
})

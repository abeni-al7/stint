import { expect, it } from 'vitest'
import { check, solve } from '../src/index.ts'
import { isPossible } from './exact.ts'
import { numbers, small } from './small.ts'

it('agrees with listing every possibility, part 2', () => {
  const next = numbers(123)
  const seen = { rota: 0, clash: 0, unknown: 0 }
  for (let i = 0; i < 25; i++) {
    const p = small(next)
    const r = solve(p, () => {}, { answer: 5000, even: 400, remedies: 0 })
    seen[r.kind]++
    expect(r.kind, JSON.stringify(p)).toBe(isPossible(p) ? 'rota' : 'clash')
    if (r.kind === 'rota') expect(check(p, r.rota)).toEqual([])
  }
  expect(Math.min(seen.rota, seen.clash)).toBeGreaterThan(4)
})

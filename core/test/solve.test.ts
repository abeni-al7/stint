import { describe, expect, it } from 'vitest'
import { EXAMPLES, apply, check, factsOf, keyOf, measure, plainCount, reaches, solve, whoHas, type Result } from '../src/index.ts'
import { Model } from '../src/model.ts'
import { numbers, small } from './small.ts'

const FAST = { answer: 5000, even: 400, remedies: 0 }

it('does not offer a change when a smaller one it contains is enough', () => {
  const max = (to: number) => ({ k: 'max-all' as const, from: 40, to })
  const off = { k: 'rule-all' as const, rule: 'weekendsOff' as const, from: 1, to: 0 }
  expect(reaches([max(48), off], [off, max(56)])).toBe(true)
  expect(reaches([max(56), off], [max(48), off])).toBe(false)
  expect(reaches([max(48)], [{ k: 'max', person: 1, from: 40, to: 56 }])).toBe(false)
  expect(reaches([{ k: 'away', person: 1, day: 2 }], [{ k: 'away', person: 1, day: 3 }])).toBe(false)
})

it('measures a finished rota as the solver does, and refuses one that breaks a rule', () => {
  const plan = EXAMPLES.find((e) => e.id === 'cafe')!.plan
  const r = solve(plan, () => {}, FAST)
  if (r.kind !== 'rota') throw new Error(r.kind)
  const m = measure(plan, r.rota)!
  expect(m.rota).toBe(r.rota)
  expect(m.quality.nights).toBeNull()
  const worked = r.rota.map((row) => [5, 12].filter((d) => row[d] !== null || row[d + 1] !== null).length)
  const total = worked.reduce((a, b) => a + b, 0)
  const hours = plan.people.reduce((n, p) => n + p.maxHours, 0)
  const furthest = Math.max(...worked.map((n, i) => Math.abs(n - (total * plan.people[i]!.maxHours) / hours)))
  expect(r.quality.weekends).toBeCloseTo(furthest, 9)
  expect(m.quality.weekends).toBeCloseTo(furthest, 9)
  expect(measure(plan, r.rota.map((row) => row.map(() => null)))).toBeNull()
})

it('keeps most of an earlier rota when one cell is fixed', () => {
  const plan = EXAMPLES.find((e) => e.id === 'cafe')!.plan
  const before = solve(plan)
  if (before.kind !== 'rota') throw new Error(before.kind)
  for (const [person, day] of [[7, 4], [3, 1], [1, 8], [6, 2]] as const) {
    const was = before.rota[person]![day]!
    const pinned = { ...plan, pins: [{ person: plan.people[person]!.id, day, shift: was === null ? plan.shifts[0]!.id : null }] }
    const after = solve(pinned, () => {}, undefined, { rota: before.rota, seen: true })
    if (after.kind !== 'rota') throw new Error(after.kind)
    const changed = after.rota.flatMap((row, i) => row.filter((s, d) => s !== before.rota[i]![d])).length
    expect(changed).toBeGreaterThan(0)
    expect(changed).toBeLessThan(20)
  }
})

it('evens out a change that was solved quickly', () => {
  const ward = EXAMPLES[0]!.plan
  const clash = solve(ward, () => {}, { answer: 8000, even: 1, remedies: 3000 })
  if (clash.kind !== 'clash') throw new Error(clash.kind)
  const { plan, rota } = clash.remedies.at(-1)!
  const draft = solve(plan, () => {}, undefined, { rota, seen: false })
  expect(draft).toMatchObject({ kind: 'rota', quality: { wishes: 0 } })
  if (draft.kind === 'rota') expect(draft.quality.nights).toBeLessThan(1)
})

it('says who has the skill that a clash is about', () => {
  const plan = { ...EXAMPLES[0]!.plan, people: EXAMPLES[0]!.plan.people.slice(4, 7) }
  const needs = factsOf(plan).filter((f) => f.k === 'skill')
  expect(whoHas(plan, needs)).toEqual(['Only Edwin has the skill "charge nurse".'])
  expect(whoHas({ ...plan, people: plan.people.slice(1) }, needs)).toEqual(['Nobody has the skill "charge nurse".'])
  expect(whoHas(plan, [])).toEqual([])
  const ward = EXAMPLES[0]!.plan
  const christmas = factsOf(ward).filter((f) => (f.k === 'skill' || f.k === 'away') && f.day === 4)
  expect(whoHas(ward, christmas)).toEqual(['5 people have the skill "charge nurse": Amara, Bjorn, Chidi, Dalia and Edwin. On Fri 25 Dec only Bjorn and Dalia can work. That is 2 for 3 places.'])
  expect(whoHas(ward, factsOf(ward))[0]).not.toContain('That is')
})

describe('solving', () => {
  it('names a clash that really clashes, with nothing to spare', () => {
    const next = numbers(31)
    let checked = 0
    for (let i = 0; i < 200 && checked < 40; i++) {
      const p = small(next)
      const r = solve(p, () => {}, FAST)
      if (r.kind !== 'clash' || !r.minimal) continue
      checked++
      const m = new Model(p)
      const named = new Set(r.facts.map(keyOf))
      const switches = [...m.facts].filter(([, f]) => named.has(keyOf(f))).map(([l]) => l)
      expect(m.solver.solve(switches).kind).toBe('unsat')
      for (const l of switches) expect(m.solver.solve(switches.filter((x) => x !== l)).kind).toBe('sat')
    }
    expect(checked).toBe(40)
  })

  it('never counts a shortage in a plan that is possible', () => {
    const next = numbers(77)
    let short = 0
    for (let i = 0; i < 300; i++) {
      const p = small(next)
      if (!plainCount(p, factsOf(p))) continue
      short++
      expect(new Model(p).solver.solve(new Model(p).switches).kind).toBe('unsat')
    }
    expect(short).toBeGreaterThan(20)
  })
})

describe('the checker', () => {
  it('notices when any cell of a good rota is changed', () => {
    const p = EXAMPLES.find((e) => e.id === 'cafe')!.plan
    const r = solve(p, () => {}, FAST) as Extract<Result, { kind: 'rota' }>
    expect(check(p, r.rota)).toEqual([])
    r.rota.forEach((row, i) => row.forEach((s, d) => {
      const other = r.rota.map((x) => x.slice())
      other[i]![d] = s === null ? 0 : null
      expect(check(p, other).length).toBeGreaterThan(0)
    }))
  })
})

describe('the examples', () => {
  const run = (id: string) => solve(EXAMPLES.find((e) => e.id === id)!.plan)

  it('explains Christmas on the ward and offers changes that work', () => {
    const r = run('ward')
    expect(r.kind).toBe('clash')
    if (r.kind !== 'clash') return
    expect(r.minimal).toBe(true)
    expect(r.facts.length).toBeLessThan(8)
    expect(r.remedies.length).toBeGreaterThan(1)
    for (const x of r.remedies) {
      expect(check(x.plan, x.rota)).toEqual([])
      expect(apply(EXAMPLES[0]!.plan, x.changes)).toEqual(x.plan)
    }
  })

  it('fills the cafe', () => {
    const r = run('cafe')
    expect(r.kind === 'rota' && r.quality.wishes).toBe(0)
  })

  it('counts the support desk short', () => {
    const r = run('support')
    expect(r.kind === 'clash' && r.count && r.count.needed > r.count.possible).toBe(true)
  })
})

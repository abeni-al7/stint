import { describe, expect, it } from 'vitest'
import { EXAMPLES, factsOf, readPlan, solve, type Plan } from '@stint/core'
import { addPerson, addShift, mondayOf, pin, removePerson, removeShift, setCoverOn, setNeed, setWeeks, toggleMark } from '../src/lib/edit.ts'
import { readProposals } from '../src/lib/gemini.ts'
import { marksOf, tally } from '../src/lib/marks.ts'
import { patternsOf } from '../src/components/Flag.tsx'

const ward = EXAMPLES[0]!.plan
const valid = (p: Plan) => expect(readPlan(JSON.parse(JSON.stringify(p))).error).toBeNull()

describe('editing a plan', () => {
  it('leaves every plan readable', () => {
    for (const p of [addPerson(ward), removePerson(ward, 0), addShift(ward), removeShift(pin(ward, 0, 1, 'late'), 1), setWeeks(ward, 1), setWeeks(ward, 4), pin(ward, 3, 2, null)]) valid(p)
  })

  it('keeps leave, wishes and fixed shifts from contradicting each other', () => {
    const fixed = pin(ward, 0, 4, 'early')
    expect(fixed.people[0]!.away).not.toContain(4)
    const away = toggleMark(fixed, 0, 4, 'away')
    expect(away.pins).toEqual([])
    expect(toggleMark(away, 0, 4, 'wish').people[0]).toMatchObject({ away: [5, 6], wishes: [4] })
    expect(pin(fixed, 0, 4, undefined).pins).toEqual([])
  })

  it('forgets a change that equals the usual week', () => {
    const two = setCoverOn(ward, 4, 0, { count: 2 })
    expect(two.changes).toEqual([{ day: 4, shift: 'early', count: 2 }])
    expect(setCoverOn(two, 4, 0, { count: 3 }).changes).toEqual([])
  })

  it('drops what lies beyond a shorter period', () => {
    const p = setWeeks(setCoverOn(pin(ward, 1, 12, null), 9, 0, { count: 1 }), 1)
    expect([p.pins, p.changes, p.people[11]!.away]).toEqual([[], [], []])
  })

  it('adds cover for a weekday that had none', () => {
    expect(setNeed({ ...ward, needs: [] }, 'early', [2], { count: 1 }).needs).toEqual([{ shift: 'early', weekday: 2, count: 1, skill: null, skilled: 0 }])
  })

  it('finds the Monday of any date', () => {
    expect([mondayOf('2026-12-25'), mondayOf('2026-12-27'), mondayOf('2026-12-21'), mondayOf('x')]).toEqual(['2026-12-21', '2026-12-21', '2026-12-21', null])
  })
})

it('marks the cells, names and cover that a clash names', () => {
  const r = solve(ward, () => {}, { answer: 8000, even: 1, remedies: 0 })
  if (r.kind !== 'clash') throw new Error(r.kind)
  const m = marksOf(ward, r.facts, r.count)
  expect([...m.cells].sort()).toEqual(['0 4', '2 4', '4 4'])
  expect([...m.cover].sort()).toEqual(['4 0', '4 1', '4 2'])
  expect(factsOf(ward).length).toBeGreaterThan(r.facts.length)
})

it('adds up hours, nights and weekends', () => {
  expect(tally(ward, [0, null, 2, null, null, null, 1, null, null, null, null, null, null, null])).toEqual({ hours: 26, nights: 1, weekends: 1 })
})

it('gives every shift its own flag', () => {
  let p = ward
  while (p.shifts.length < 6) p = addShift(p)
  for (const night of [true, false]) expect(new Set(patternsOf({ ...p, shifts: p.shifts.map((s) => ({ ...s, night })) })).size).toBe(6)
})

describe('reading messages', () => {
  const text = 'Bjorn: I have a dentist on  Tuesday the 22nd.\nHana: could I have New Year off?'
  it('keeps what the messages really say', () => {
    const r = readProposals(ward, text, [
      { person: 1, day: 1, kind: 'away', quote: 'a dentist on Tuesday the 22nd' },
      { person: 7, day: 11, kind: 'wish', quote: 'could I have New Year off' },
      { person: 2, day: 3, kind: 'away', quote: 'Chidi is ill' },
      { person: 99, day: 3, kind: 'away', quote: 'dentist' },
      { person: 1, day: 400, kind: 'away', quote: 'dentist' },
      null,
    ])
    expect(r.proposals.map((x) => [x.person, x.day, x.kind])).toEqual([[1, 1, 'away'], [7, 11, 'wish']])
    expect(r.dropped).toBeGreaterThan(2)
  })

  it('refuses an answer that is not a list', () => {
    expect(() => readProposals(ward, text, { ok: true })).toThrow('could not be read')
  })
})

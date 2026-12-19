import { describe, expect, it } from 'vitest'
import { EXAMPLES, fromFragment, readPlan, readShared, solve, toCsv, toFragment, type Plan } from '../src/index.ts'

const cafe = EXAMPLES[1]!.plan
const first = () => {
  const r = solve(cafe, () => {}, { answer: 5000, even: 1, remedies: 0 })
  if (r.kind !== 'rota') throw new Error(r.kind)
  return r.rota
}

describe('links and files', () => {
  it('carries a plan and its rota', async () => {
    const shared = { plan: cafe, rota: first() }
    const link = await toFragment(shared)
    expect(link.length).toBeLessThan(2000)
    expect(await fromFragment(`#${link}`)).toEqual(shared)
  })

  it('drops a rota that breaks the rules of its plan', () => {
    const rota = first().map((r) => r.map(() => 0))
    expect(readShared(JSON.stringify({ plan: cafe, rota })).shared!.rota).toBeNull()
  })

  it.each([
    [null, 'The plan is missing.'],
    [{ ...cafe, weeks: 9 }, 'The number of weeks must be a whole number from 1 to 4.'],
    [{ ...cafe, monday: '2027-01-12' }, 'The first day must be a Monday.'],
    [{ ...cafe, monday: '2027-99-12' }, 'The first day must be a Monday.'],
    [{ ...cafe, shifts: [] }, 'Add at least one shift.'],
    [{ ...cafe, people: [{ ...cafe.people[0], maxHours: 1e9 }] }, 'The most hours for Noor must be from 0 to 80.'],
    [{ ...cafe, pins: [{ person: 'nobody', day: 0, shift: null }] }, 'A fixed cell names a person who is not in the plan.'],
    [{ ...cafe, needs: [{ ...cafe.needs[0], shift: '__proto__' }] }, 'The plan names a shift that is not in it.'],
  ])('refuses a plan with a mistake in it (%#)', (v, message) => {
    expect(readPlan(v).error).toBe(message)
  })

  it('reads its own examples', () => {
    for (const e of EXAMPLES) expect(readPlan(JSON.parse(JSON.stringify(e.plan)))).toEqual({ plan: e.plan, error: null })
  })

  it('ignores a broken link', async () => {
    for (const x of ['#r=abc', '#r=', '#x=1', `#r=${'A'.repeat(9000)}`]) expect(await fromFragment(x)).toBeNull()
  })
})

it('keeps a name from becoming a formula in the spreadsheet', () => {
  const p: Plan = { ...cafe, people: cafe.people.map((x, i) => (i ? x : { ...x, name: '=HYPERLINK("http://x","y")' })) }
  const csv = toCsv(p, first())
  expect(csv).toContain(`"'=HYPERLINK(""http://x"",""y"")"`)
  expect(csv.split('\r\n')[0]).toContain('Name,Mon 11 Jan,')
})

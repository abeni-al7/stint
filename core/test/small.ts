// Random plans that are small enough to settle by listing every possibility.

import type { Plan } from '../src/index.ts'

export function numbers(seed: number) {
  return (n: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
}

/** Three people, one week, two shifts: small enough to list every possibility. */
export function small(next: (n: number) => number): Plan {
  const shifts = [
    { id: 'd', name: 'Day', start: 480, end: 960, night: false },
    { id: 'n', name: 'Night', start: 1320, end: 420, night: true },
  ]
  return {
    title: '', monday: '2026-12-21', weeks: 1, shifts, changes: [],
    needs: shifts.flatMap((s) => Array.from({ length: 7 }, (_, weekday) => ({ shift: s.id, weekday, count: next(9) === 0 ? 2 : next(2), skill: 'lead', skilled: next(6) === 0 ? 1 : 0 }))),
    people: ['Ana', 'Ben', 'Cy'].map((name, i) => ({ id: `p${i}`, name, skills: next(2) ? ['lead'] : [], minHours: next(5) ? 0 : 16 + 8 * next(2), maxHours: 32 + 8 * next(3), away: next(2) ? [next(7)] : [], wishes: [next(7)] })),
    rules: { rest: [0, 11, 24][next(3)]!, daysInRow: 3 + next(4), nightsInRow: 2 + next(2), weekendsOff: next(4) === 0 ? 1 : 0 },
    pins: next(4) === 0 ? [{ person: 'p0', day: next(7), shift: [null, 'd', 'n'][next(3)]! }] : [],
  }
}

// Answers small plans by listing every week each person could work. It uses the checker's rules and none of the solver.

import { check } from '../src/check.ts'
import { daysOf, type Plan, type Rota } from '../src/input.ts'

export function isPossible(p: Plan): boolean {
  const days = daysOf(p)
  const rowsOf = p.people.map((person, i) => {
    const out: (number | null)[][] = []
    const row: (number | null)[] = []
    const blank: Rota = p.people.map(() => Array(days).fill(null))
    const fill = () => {
      if (row.length === days) {
        if (!check(p, blank.map((r, n) => (n === i ? row : r))).some((m) => m.startsWith(`${person.name}:`))) out.push(row.slice())
        return
      }
      for (const s of [null, ...p.shifts.keys()]) {
        row.push(s)
        fill()
        row.pop()
      }
    }
    fill()
    return out
  })
  // Join the people one by one, keeping only what the cover still needs from the rest.
  let left = new Set<string>([JSON.stringify(Array.from({ length: days }, (_, d) => p.shifts.map((s) => {
    const n = p.needs.find((x) => x.shift === s.id && x.weekday === d % 7)
    return [n?.count ?? 0, n?.skill ? Math.min(n.count, n.skilled) : 0]
  })))])
  p.people.forEach((person, i) => {
    const next = new Set<string>()
    const skill = p.needs.find((n) => n.skill)?.skill
    const able = skill !== undefined && skill !== null && person.skills.includes(skill)
    for (const key of left) {
      const need = JSON.parse(key) as number[][][]
      for (const row of rowsOf[i]!) {
        if (row.some((s, d) => s !== null && need[d]![s]![0] === 0)) continue
        next.add(JSON.stringify(need.map((day, d) => day.map(([n, k], s) => (row[d] === s ? [n! - 1, Math.max(0, k! - (able ? 1 : 0))] : [n, k])))))
      }
    }
    left = next
  })
  return [...left].some((key) => (JSON.parse(key) as number[][][]).every((day) => day.every(([n, k]) => n === 0 && k === 0)))
}

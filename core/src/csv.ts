// The rota as a spreadsheet: one row per person, one column per day.

import { lengthOf, type Plan, type Rota } from './input.ts'
import { dayName } from './words.ts'

/** Quotes a cell, and keeps a spreadsheet from reading a name as a formula. */
const cell = (v: string): string => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function toCsv(p: Plan, rota: Rota): string {
  const days = rota[0]?.length ?? 0
  const head = ['Name', ...Array.from({ length: days }, (_, d) => dayName(p, d)), 'Hours']
  const rows = p.people.map((x, i) => {
    const row = rota[i]!
    const minutes = row.reduce<number>((n, s) => n + (s === null ? 0 : lengthOf(p.shifts[s]!)), 0)
    return [x.name, ...row.map((s) => (s === null ? '' : p.shifts[s]!.name)), String(minutes / 60)]
  })
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

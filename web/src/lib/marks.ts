// Which parts of the bill a clash touches.

import { lengthOf, type Count, type Fact, type Plan } from '@stint/core'

export interface Marks {
  cells: Set<string>
  people: Set<number>
  cover: Set<string>
}

export function marksOf(p: Plan, facts: readonly Fact[], count: Count | null): Marks {
  const marks: Marks = { cells: new Set(), people: new Set(), cover: new Set() }
  if (count) {
    for (let d = count.from; d < count.to; d++)
      p.shifts.forEach((s, i) => {
        const g = count.group
        const part = g.k === 'all' || (g.k === 'nights' && s.night) || (g.k === 'weekends' && d % 7 > 4) || (g.k === 'shift' && g.shift === i) || (g.k === 'skill' && count.skilled.has(`${d} ${i}`))
        if (part) marks.cover.add(`${d} ${i}`)
      })
    return marks
  }
  for (const f of facts) {
    if (f.k === 'need' || f.k === 'cap' || f.k === 'skill') marks.cover.add(`${f.day} ${f.shift}`)
    else if (f.k === 'away' || f.k === 'pin') marks.cells.add(`${f.person} ${f.day}`)
    else marks.people.add(f.person)
  }
  return marks
}

export interface Tally {
  hours: number
  nights: number
  weekends: number
}

export function tally(p: Plan, row: (number | null)[]): Tally {
  let minutes = 0
  let nights = 0
  let weekends = 0
  row.forEach((s, d) => {
    if (s !== null) {
      const x = p.shifts[s]!
      minutes += lengthOf(x)
      if (x.night) nights++
    }
    if (d % 7 === 6 && (s !== null || row[d - 1] !== null)) weekends++
  })
  return { hours: Math.round((minutes / 60) * 10) / 10, nights, weekends }
}

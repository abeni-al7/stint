// Reads a finished rota and lists every rule it breaks. It shares no code with the solver's model on purpose:
// a rota is shown only when this finds nothing.

import { daysOf, lengthOf, restBetween, type Plan, type Rota } from './input.ts'

export function check(p: Plan, rota: Rota): string[] {
  const out: string[] = []
  const days = daysOf(p)

  for (let d = 0; d < days; d++) {
    for (const weekly of p.needs) {
      if (weekly.weekday !== d % 7) continue
      const n = { ...weekly, ...p.changes.find((c) => c.day === d && c.shift === weekly.shift) }
      const s = p.shifts.findIndex((x) => x.id === n.shift)
      const on = p.people.filter((_, i) => rota[i]![d] === s)
      if (on.length !== n.count) out.push(`day ${d + 1}: ${p.shifts[s]!.name} has ${on.length} of ${n.count}`)
      const skilled = on.filter((x) => n.skill !== null && x.skills.includes(n.skill)).length
      const must = Math.min(n.count, n.skilled)
      if (n.skill !== null && skilled < must) out.push(`day ${d + 1}: ${p.shifts[s]!.name} has ${skilled} of ${must} with ${n.skill}`)
    }
    p.shifts.forEach((shift, s) => {
      if (!p.needs.some((n) => n.weekday === d % 7 && n.shift === shift.id) && rota.some((r) => r[d] === s)) out.push(`day ${d + 1}: nobody is needed on ${shift.name}`)
    })
  }

  p.people.forEach((person, i) => {
    const row = rota[i]!
    const rules = { ...p.rules, ...person.rules }
    const say = (text: string) => out.push(`${person.name}: ${text}`)
    for (let w = 0; w < p.weeks; w++) {
      let minutes = 0
      for (let d = w * 7; d < w * 7 + 7; d++) if (row[d] !== null) minutes += lengthOf(p.shifts[row[d]!]!)
      if (minutes > person.maxHours * 60) say(`${minutes / 60} hours in week ${w + 1}, over ${person.maxHours}`)
      if (minutes < person.minHours * 60) say(`${minutes / 60} hours in week ${w + 1}, under ${person.minHours}`)
    }
    let run = 0
    let nights = 0
    let free = 0
    for (let d = 0; d < days; d++) {
      const s = row[d]!
      run = s === null ? 0 : run + 1
      nights = s !== null && p.shifts[s]!.night ? nights + 1 : 0
      if (run > rules.daysInRow) say(`more than ${rules.daysInRow} days in a row, at day ${d + 1}`)
      if (nights > rules.nightsInRow) say(`more than ${rules.nightsInRow} nights in a row, at day ${d + 1}`)
      if (s !== null && person.away.includes(d)) say(`works on day ${d + 1} while away`)
      if (d % 7 === 5 && s === null && row[d + 1] === null) free++
      for (let e = d + 1; s !== null && e < Math.min(d + 4, days); e++)
        if (row[e] !== null && restBetween(p.shifts[s]!, p.shifts[row[e]!]!, e - d) < rules.rest * 60) say(`too little rest after day ${d + 1}`)
    }
    if (free < rules.weekendsOff) say(`${free} weekends off of ${rules.weekendsOff}`)
  })

  for (const pin of p.pins) {
    const i = p.people.findIndex((x) => x.id === pin.person)
    const want = pin.shift === null ? null : p.shifts.findIndex((x) => x.id === pin.shift)
    if (rota[i]![pin.day] !== want) out.push(`${p.people[i]!.name}: day ${pin.day + 1} was fixed`)
  }
  return out
}

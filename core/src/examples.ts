// Made-up teams that show a clash, a fair rota and a shortage.

import type { Need, Person, Plan, Shift } from './input.ts'

export interface Example {
  id: string
  title: string
  story: string
  plan: Plan
}

const at = (h: number, m = 0) => h * 60 + m
const person = (id: string, name: string, maxHours: number, skills: string[] = [], more: Partial<Person> = {}): Person => ({ id, name, skills, minHours: 0, maxHours, away: [], wishes: [], ...more })
/** Cover for Monday to Friday, and for the weekend. */
const cover = (shift: string, week: number, weekend: number, skill: string | null = null, skilled = 0): Need[] =>
  Array.from({ length: 7 }, (_, weekday) => ({ shift, weekday, count: weekday < 5 ? week : weekend, skill, skilled }))

const wardShifts: Shift[] = [
  { id: 'early', name: 'Early', start: at(7), end: at(15), night: false },
  { id: 'late', name: 'Late', start: at(14), end: at(22), night: false },
  { id: 'night', name: 'Night', start: at(21, 30), end: at(7, 30), night: true },
]
const CHARGE = 'charge nurse'

const ward: Plan = {
  title: 'Ward 4, Christmas',
  monday: '2026-12-21',
  weeks: 2,
  shifts: wardShifts,
  needs: [...cover('early', 3, 2, CHARGE, 1), ...cover('late', 2, 2, CHARGE, 1), ...cover('night', 2, 2, CHARGE, 1)],
  changes: [],
  people: [
    person('p1', 'Amara', 40, [CHARGE], { away: [4, 5, 6] }),
    person('p2', 'Bjorn', 40, [CHARGE]),
    person('p3', 'Chidi', 40, [CHARGE], { away: [3, 4] }),
    person('p4', 'Dalia', 40, [CHARGE], { wishes: [10, 11] }),
    person('p5', 'Edwin', 32, [CHARGE], { away: [4] }),
    person('p6', 'Farah', 40, [], { wishes: [4] }),
    person('p7', 'Goran', 40, [], { wishes: [4, 5] }),
    person('p8', 'Hana', 40),
    person('p9', 'Ines', 24, [], { wishes: [11] }),
    person('p10', 'Jonas', 40, [], { wishes: [10] }),
    person('p11', 'Kemi', 40),
    person('p12', 'Lucia', 32, [], { away: [7, 8, 9] }),
  ],
  rules: { rest: 11, daysInRow: 5, nightsInRow: 3, weekendsOff: 1 },
  pins: [],
}

const cafe: Plan = {
  title: 'Canal Street Cafe',
  monday: '2027-01-11',
  weeks: 2,
  shifts: [
    { id: 'open', name: 'Open', start: at(6, 30), end: at(14), night: false },
    { id: 'mid', name: 'Middle', start: at(10), end: at(16), night: false },
    { id: 'close', name: 'Close', start: at(14), end: at(21, 30), night: false },
  ],
  needs: [...cover('open', 2, 1, 'keys', 1), ...cover('mid', 1, 1), ...cover('close', 1, 1, 'keys', 1)],
  changes: [],
  people: [
    person('p1', 'Noor', 40, ['keys'], { minHours: 22 }),
    person('p2', 'Otis', 40, ['keys'], { wishes: [5, 6] }),
    person('p3', 'Petra', 30, ['keys'], { away: [0, 1] }),
    person('p4', 'Quinn', 24, ['keys'], { wishes: [2, 9] }),
    person('p5', 'Rosa', 24, [], { wishes: [12] }),
    person('p6', 'Sami', 16, [], { away: [0, 1, 2, 3, 7, 8, 9, 10] }),
    person('p7', 'Tove', 24, [], { wishes: [4, 11] }),
    person('p8', 'Umar', 30),
  ],
  rules: { rest: 11, daysInRow: 5, nightsInRow: 3, weekendsOff: 1 },
  pins: [],
}

const support: Plan = {
  title: 'Support desk, day and night',
  monday: '2027-02-01',
  weeks: 2,
  shifts: [
    { id: 'day', name: 'Day', start: at(8), end: at(16), night: false },
    { id: 'eve', name: 'Evening', start: at(16), end: at(0), night: false },
    { id: 'night', name: 'Night', start: at(0), end: at(8), night: true },
  ],
  needs: [...cover('day', 3, 2), ...cover('eve', 2, 2), ...cover('night', 1, 1)],
  changes: [],
  people: ['Vera', 'Wim', 'Xenia', 'Yusuf', 'Zora', 'Anton', 'Beth', 'Carlos'].map((name, i) => person(`p${i + 1}`, name, i < 6 ? 40 : 24)),
  rules: { rest: 11, daysInRow: 5, nightsInRow: 4, weekendsOff: 1 },
  pins: [],
}

export const EXAMPLES: Example[] = [
  { id: 'ward', title: 'A ward at Christmas', story: 'Twelve nurses, three shifts, and leave that piles up on Christmas Day. No rota exists.', plan: ward },
  { id: 'cafe', title: 'A cafe for two weeks', story: 'Eight people, most of them part time. Someone with keys opens and closes.', plan: cafe },
  { id: 'support', title: 'A support desk that is short', story: 'Eight people cover day and night. There are more shifts than people to work them.', plan: support },
]

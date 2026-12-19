// What the planner enters. Days are numbered from the first Monday; weekdays are 0 (Monday) to 6 (Sunday).

export interface Shift {
  id: string
  name: string
  /** Minutes after midnight. An end at or before the start is on the next day. */
  start: number
  end: number
  night: boolean
}

/** How many people one shift needs on one weekday, and how many of them must have a skill. */
export interface Need {
  shift: string
  weekday: number
  count: number
  skill: string | null
  skilled: number
}

export interface Person {
  id: string
  name: string
  skills: string[]
  /** Hours in each week. */
  minHours: number
  maxHours: number
  /** Days that cannot be worked, such as leave. */
  away: number[]
  /** Days they would like off. */
  wishes: number[]
  /** Rules that differ for this person. */
  rules?: Partial<Rules>
}

export interface Rules {
  /** Hours between the end of one shift and the start of the next. */
  rest: number
  /** Most days worked in a row. */
  daysInRow: number
  /** Most nights in a row. */
  nightsInRow: number
  /** Whole weekends off that everyone gets in the period. */
  weekendsOff: number
}

/** Cover on one date that differs from its weekday. */
export interface Change {
  day: number
  shift: string
  count?: number
  skilled?: number
}

/** A cell the planner fixed by hand: this shift, or off. */
export interface Pin {
  person: string
  day: number
  shift: string | null
}

export interface Plan {
  title: string
  /** The first Monday, as YYYY-MM-DD. */
  monday: string
  weeks: number
  shifts: Shift[]
  needs: Need[]
  changes: Change[]
  people: Person[]
  rules: Rules
  pins: Pin[]
}

/** For each person, the shift worked on each day, or null. Both in the order of the plan. */
export type Rota = (number | null)[][]

export const LIMITS = { weeks: 4, shifts: 6, people: 30, name: 40, skills: 8, hours: 80, count: 30 } as const

export const DAY = 1440
export const daysOf = (p: Plan) => p.weeks * 7
export const lengthOf = (s: Shift) => (s.end > s.start ? s.end - s.start : s.end + DAY - s.start)

/** Minutes of rest from shift a on one day to shift b `gap` days later. */
export const restBetween = (a: Shift, b: Shift, gap: number) => gap * DAY + b.start - (a.start + lengthOf(a))

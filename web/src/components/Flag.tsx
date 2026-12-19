import type { Plan } from '@stint/core'

/**
 * Each shift flies its own flag. Like signal flags they differ in how they are divided, so they can be told apart
 * without colour and on a black and white print. Night shifts take the dark ones.
 */
const DAY = ['halves', 'band', 'diagonal', 'cross', 'saltire', 'quarters'] as const
const NIGHT = ['square', 'stripe', 'corner', 'quarters', 'cross', 'saltire'] as const
export type Pattern = (typeof DAY)[number] | (typeof NIGHT)[number]

export function patternsOf(p: Plan): Pattern[] {
  const taken = new Set<Pattern>()
  return p.shifts.map((s) => {
    const free = (s.night ? NIGHT : DAY).find((x) => !taken.has(x)) ?? [...DAY, ...NIGHT].find((x) => !taken.has(x))!
    taken.add(free)
    return free
  })
}

const B = 'f-blue'
const Y = 'f-yellow'
const W = 'f-white'

const ART: Record<Pattern, [string, string][]> = {
  halves: [[W, 'M0 0h24v16H0z'], [B, 'M0 0h12v16H0z']],
  band: [[Y, 'M0 0h24v16H0z'], [B, 'M0 5h24v6H0z']],
  diagonal: [[Y, 'M0 0h24v16H0z'], [B, 'M0 16L24 0v16z']],
  cross: [[W, 'M0 0h24v16H0z'], [B, 'M9 0h6v16H9zM0 5h24v6H0z']],
  saltire: [[B, 'M0 0h24v16H0z'], [W, 'M0 0h4l20 13.3V16h-4L0 2.7zM24 0h-4L0 13.3V16h4L24 2.7z']],
  quarters: [[W, 'M0 0h24v16H0z'], [B, 'M0 0h12v8H0zM12 8h12v8H12z']],
  square: [[B, 'M0 0h24v16H0z'], [Y, 'M8 4.5h8v7H8z']],
  stripe: [[B, 'M0 0h24v16H0z'], [Y, 'M8 0h3v16H8zM13 0h3v16h-3z']],
  corner: [[B, 'M0 0h24v16H0z'], [Y, 'M0 0h12L0 8z']],
}

export function Flag({ pattern, large = false }: { pattern: Pattern; large?: boolean }) {
  return (
    <svg className={`flag${large ? ' is-large' : ''}`} viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">
      {ART[pattern].map(([c, d]) => (
        <path key={d} className={c} d={d} />
      ))}
      <path className="f-edge" d="M.5.5h23v15H.5z" />
    </svg>
  )
}

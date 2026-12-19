import { countText, editsText, factText, whoHas, type Plan, type Remedy, type Result } from '@stint/core'
import type { Solved } from '../lib/useSolver.ts'

interface Props {
  solved: Solved
  /** The answer is for the plan as it was before the last change. */
  stale: boolean
  rotaShown: boolean
  onStop: () => void
  onRetry: () => void
  onLonger: () => void
  onUse: (r: Remedy) => void
}

const HEAD: Record<Result['kind'], string> = { rota: 'This rota keeps every rule', clash: 'No rota can keep all of this', unknown: 'Not settled in the time allowed' }

/** The answer in one sentence, then what it rests on. While a change is solved the last answer stays in place, so the page does not jump. */
export function Verdict({ solved, stale, rotaShown, onStop, onRetry, onLonger, onUse }: Props) {
  const { result, plan, busy, stopped, failed } = solved
  const open = result === null || stale
  const trying = busy && (open || result.kind === 'unknown')
  const head = failed ? 'The solver stopped' : trying ? 'Looking for a rota' : open ? 'Stopped before an answer' : HEAD[result.kind]
  const doing = open ? 'Working' : { rota: 'Evening it out', clash: 'Looking for changes', unknown: 'Trying for longer' }[result.kind]
  return (
    <section className={`verdict${result?.kind === 'clash' && !open ? ' is-clash' : ''}`} aria-labelledby="verdict-h" aria-busy={trying}>
      <div className="verdict-line">
        <h1 id="verdict-h" tabIndex={-1} aria-live="polite">
          {head}
        </h1>
        {busy && (
          <p className="busy" role="status">
            {doing}
            <button type="button" className="link" onClick={onStop}>
              Stop
            </button>
          </p>
        )}
      </div>
      {!busy && (failed || open) && (
        <p>
          {failed && `It ended with an error: ${failed} `}
          {rotaShown && 'The rota below is from before your last change. '}
          <button type="button" className="link" onClick={onRetry}>
            Start again
          </button>
        </p>
      )}
      {result?.kind === 'unknown' && !busy && !open && (
        <p>
          Stint found neither a rota nor a proof that there is none.{' '}
          <button type="button" className="link" onClick={onLonger}>
            Try for longer
          </button>
        </p>
      )}
      {result?.kind === 'rota' && (busy || !open) && <Evenness result={result} busy={busy} stopped={stopped} onRetry={onRetry} />}
      {result?.kind === 'clash' && plan && (busy || !open) && <Clash plan={plan} result={result} busy={busy} stopped={stopped} stale={stale} onUse={onUse} onRetry={onRetry} />}
    </section>
  )
}

interface EvennessProps {
  result: Extract<Result, { kind: 'rota' }>
  busy: boolean
  stopped: boolean
  onRetry: () => void
}

function Evenness({ result: { quality: q }, busy, stopped, onRetry }: EvennessProps) {
  const done = !busy && !stopped
  const apart = (off: number, one: string) => {
    const n = Math.max(1, Math.ceil(off))
    return `${n} ${one}${n === 1 ? '' : 's'}`
  }
  const shared = [...(q.nights === null ? [] : [{ name: 'Nights', off: apart(q.nights, 'night') }]), ...(q.weekends === null ? [] : [{ name: 'Weekends', off: apart(q.weekends, 'weekend') }])]
  const names = shared.map((x, i) => (i ? x.name.toLowerCase() : x.name)).join(' and ')
  return (
    <p className="even">
      {q.wishes === 0 ? 'Every wish for a day off is met.' : `${q.wishes} ${q.wishes === 1 ? 'wish' : 'wishes'} for a day off could not be met${q.wishesLeast && done ? ', and no rota meets more' : ''}.`}
      {shared.length > 0 && ` ${names} are shared out by each person's hours: nobody is more than ${shared.map((x) => x.off).join(' or ')} away from a fair share.`}
      {!q.settled && done && ' A more even one may exist; the time ran out.'}
      {stopped && (
        <>
          {' You stopped before it was evened out. '}
          <button type="button" className="link" onClick={onRetry}>
            Keep going
          </button>
        </>
      )}
    </p>
  )
}

const SHOWN = 12

interface ClashProps {
  plan: Plan
  result: Extract<Result, { kind: 'clash' }>
  busy: boolean
  stopped: boolean
  stale: boolean
  onUse: (r: Remedy) => void
  onRetry: () => void
}

function Clash({ plan, result, busy, stopped, stale, onUse, onRetry }: ClashProps) {
  const { count, facts, minimal, remedies, complete } = result
  return (
    <div className="clash">
      <div>
        <h2>Why</h2>
        {count ? (
          <>
            <p className="count">{countText(plan, count)}</p>
            <p className="hint">
              That is {count.needed - count.possible} too many, however they are shared out.
            </p>
          </>
        ) : (
          <>
            <ul className="facts">
              {facts.slice(0, SHOWN).map((f, i) => (
                <li key={i}>{factText(plan, f)}</li>
              ))}
              {facts.length > SHOWN && <li>and {facts.length - SHOWN} more</li>}
            </ul>
            {whoHas(plan, facts).map((text) => (
              <p key={text}>{text}</p>
            ))}
            <p className="hint">{minimal ? (facts.length === 1 ? 'This alone cannot be kept.' : 'These cannot all be kept. Changing any one of them settles this clash.') : 'These cannot all be kept together.'}</p>
          </>
        )}
      </div>
      <div>
        <h2>Changes that make a rota possible</h2>
        {remedies.length > 0 && (
          <ul className="remedies">
            {remedies.map((r, i) => (
              <li key={i}>
                <span>{editsText(plan, r.changes)}</span>
                <button type="button" className="btn" disabled={stale} aria-label={`Use this change: ${editsText(plan, r.changes)}`} onClick={() => onUse(r)}>
                  Use this
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">
          {remedies.length > 0 ? 'Each of these has been solved and checked.' : busy ? 'Trying changes one by one.' : stopped ? '' : 'No single change or pair that was tried is enough. Lower the cover or ease a rule, and look again.'}
          {stopped ? (
            <>
              {' You stopped the search for changes. '}
              <button type="button" className="link" onClick={onRetry}>
                Keep looking
              </button>
            </>
          ) : (
            !busy && !complete && ' There was no time to try every change.'
          )}
        </p>
      </div>
    </div>
  )
}

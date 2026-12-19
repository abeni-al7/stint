import { useEffect, useId, useRef, useState } from 'react'
import { dayName, type Plan } from '@stint/core'
import { toggleMark } from '../lib/edit.ts'
import { GeminiError, MESSAGE_LIMIT, loadKey, readMessages, saveKey, type Proposal } from '../lib/gemini.ts'

/** Turns pasted messages about leave into marks on the rota, which the planner ticks before they count. */
export function Messages({ plan, onPlan }: { plan: Plan; onPlan: (p: Plan) => void }) {
  const id = useId()
  const [initial] = useState(loadKey)
  const [key, setKey] = useState(initial.key)
  const [remember, setRemember] = useState(initial.remembered)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [found, setFound] = useState<{ proposals: Proposal[]; dropped: number } | null>(null)
  const [off, setOff] = useState<Set<number>>(new Set())
  const [done, setDone] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const run = async () => {
    saveKey(key.trim(), remember)
    const ctl = new AbortController()
    abort.current = ctl
    setBusy(true)
    setError('')
    setDone('')
    setFound(null)
    setOff(new Set())
    try {
      setFound(await readMessages(key.trim(), plan, text, ctl.signal))
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError(e instanceof GeminiError ? e.message : 'Gemini could not answer. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const use = () => {
    const chosen = found!.proposals.filter((_, i) => !off.has(i))
    const has = (p: Plan, x: Proposal) => (x.kind === 'away' ? p.people[x.person]!.away : p.people[x.person]!.wishes).includes(x.day)
    onPlan(chosen.reduce((p, x) => (has(p, x) ? p : toggleMark(p, x.person, x.day, x.kind)), plan))
    setDone(`${chosen.length} ${chosen.length === 1 ? 'day is' : 'days are'} marked on the rota.`)
    setFound(null)
    setText('')
  }

  return (
    <div className="messages">
      <div>
        <label className="field">
          <span className="field-label">Messages from your staff</span>
          <textarea rows={7} maxLength={MESSAGE_LIMIT} value={text} onChange={(e) => setText(e.target.value)} placeholder={`${plan.people[0]!.name}: I'm at a wedding on the 2nd, can't do that day`} />
        </label>
        <p className="hint">Gemini reads them with your own key. It gets these messages, the names of your people and the dates, and nothing else. You tick what is right before anything changes.</p>
        <label className="field" htmlFor={`${id}-k`}>
          <span className="field-label">Gemini API key</span>
          <input id={`${id}-k`} type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste a key from Google AI Studio" />
        </label>
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember the key on this device
        </label>
        <button type="button" className="btn is-main" disabled={busy || !key.trim() || !text.trim()} onClick={run}>
          {busy ? 'Reading' : 'Read the messages'}
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div aria-live="polite">
        {done && <p>{done}</p>}
        {found && (
          <>
            <h3>{found.proposals.length ? 'Found in the messages' : 'No days found in the messages'}</h3>
            <ul className="proposals">
              {found.proposals.map((x, i) => (
                <li key={i}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!off.has(i)}
                      onChange={() => setOff((s) => (s.has(i) ? new Set([...s].filter((n) => n !== i)) : new Set([...s, i])))}
                    />
                    <span>
                      <strong>
                        {plan.people[x.person]?.name}, {dayName(plan, x.day)}: {x.kind === 'away' ? 'away' : 'would like it off'}
                      </strong>
                      <q>{x.quote}</q>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {found.dropped > 0 && (
              <p className="hint">
                {found.dropped} more {found.dropped === 1 ? 'was' : 'were'} left out: the person, the date or the words quoted are not in what you pasted.
              </p>
            )}
            {found.proposals.length > 0 && (
              <button type="button" className="btn is-main" disabled={off.size === found.proposals.length} onClick={use}>
                Mark these on the rota
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

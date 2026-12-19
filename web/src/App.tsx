import { ChevronDown, Download, FolderOpen, Link2, Printer, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EXAMPLES, fromFragment, readShared, toCsv, toFragment, type Earlier, type Plan, type Remedy, type Shared } from '@stint/core'
import { Bill } from './components/Bill.tsx'
import { TextInput } from './components/NumberInput.tsx'
import { Setup } from './components/Setup.tsx'
import { Verdict } from './components/Verdict.tsx'
import { useCopied } from './components/useCopied.ts'
import { marksOf } from './lib/marks.ts'
import { download, fileName, load, save } from './lib/store.ts'
import { useSolver } from './lib/useSolver.ts'

const HISTORY = 50

function start(): Shared {
  const asked = new URLSearchParams(location.search).get('e')
  const example = EXAMPLES.find((e) => e.id === asked)
  if (example) return { plan: example.plan, rota: null }
  return load() ?? { plan: EXAMPLES[0]!.plan, rota: null }
}

export function App() {
  const [first] = useState(start)
  // The rota here is one that came with the plan. A plan that was just edited has none until it is solved.
  const [{ plan, rota: kept }, setCurrent] = useState(first)
  const [past, setPast] = useState<Shared[]>([])
  const [patience, setPatience] = useState(1)
  const [menu, setMenu] = useState(false)
  const [note, setNote] = useState('')
  const [link, setLink] = useState('')
  const earlier = useRef<Earlier | undefined>(undefined)
  const file = useRef<HTMLInputElement>(null)
  const { copied, copy } = useCopied()
  // The title has no bearing on the answer, so changing it does not start the solver.
  const key = JSON.stringify({ ...plan, title: '' })
  const problem = useMemo(() => JSON.parse(key) as Plan, [key])
  const solved = useSolver(problem, kept, patience, earlier)

  const shown = useRef<Shared>(first)

  const show = useCallback((next: Shared) => {
    const now = shown.current
    setPast((p) => [...p, now].slice(-HISTORY))
    setCurrent(next)
    setPatience(1)
    setNote('')
    setLink('')
  }, [])
  const change = useCallback((next: Plan) => show({ plan: next, rota: null }), [show])

  useEffect(() => {
    if (!location.hash.startsWith('#r=')) return
    void fromFragment(location.hash).then((s) => {
      history.replaceState(null, '', location.pathname)
      if (s) show(s)
      else setNote('This link could not be read. It may have been cut short when it was copied.')
    })
  }, [show])

  const { result } = solved
  // A row or a column may have gone since the last answer, so the old rota is shown only while it still fits.
  const same = solved.plan === problem
  const fits = solved.plan !== null && solved.plan.people.length === plan.people.length && solved.plan.weeks === plan.weeks && solved.plan.shifts.length === plan.shifts.length
  const rota = result?.kind === 'rota' && fits ? result.rota : null
  const marks = useMemo(() => (fits && (same || solved.busy) && result?.kind === 'clash' ? marksOf(solved.plan!, result.facts, result.count) : null), [solved.plan, solved.busy, same, fits, result])

  useEffect(() => {
    shown.current = { plan, rota: same ? rota : null }
    save({ plan, rota: same && !solved.busy ? rota : null })
  }, [plan, rota, same, solved.busy])

  const undo = () => {
    const last = past.at(-1)
    if (!last) return
    setPast(past.slice(0, -1))
    setCurrent(last)
    setPatience(1)
  }
  const toVerdict = () => document.getElementById('verdict-h')?.focus()
  const use = (r: Remedy) => {
    earlier.current = { rota: r.rota, seen: false }
    change({ ...r.plan, title: plan.title })
    toVerdict()
  }
  const share = async () => {
    try {
      const link = `${location.origin}/#${await toFragment({ plan, rota: same ? rota : null })}`
      const done = await copy(link)
      setLink(done ? '' : link)
      setNote(`${done ? 'The link is copied.' : 'The browser did not allow copying. Copy the link from here.'} It holds the whole plan, names included, so send it only to people who may see them.`)
    } catch (e) {
      setNote((e as Error).message)
    }
  }
  const read = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 400_000) return setNote('That file is too large to be a plan.')
    const { shared, error } = readShared(await f.text())
    if (shared) show(shared)
    else setNote(error)
  }

  return (
    <div className="app">
      <header className="top">
        <a className="wordmark" href="/" aria-label="Stint home">
          <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
            <path className="f-blue" d="M0 0h13v18H0z" />
            <path className="f-yellow" d="M13 0h13v18H13z" />
            <path className="f-edge" d="M.5.5h25v17H.5z" />
          </svg>
          Stint
        </a>
        <div className="title">
          <TextInput label="Title of this rota" value={plan.title || 'Untitled rota'} onChange={(title) => show({ plan: { ...plan, title }, rota: kept })} />
        </div>
        <nav aria-label="Rota actions">
          <div
            className="menu-wrap"
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || !menu) return
              setMenu(false)
              document.getElementById('examples')?.focus()
            }}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setMenu(false)}
          >
            <button id="examples" type="button" className="btn" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              Examples <ChevronDown size={16} aria-hidden="true" />
            </button>
            {menu && (
              <ul className="menu">
                {EXAMPLES.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setMenu(false)
                        earlier.current = undefined
                        change(e.plan)
                      }}
                    >
                      <strong>{e.title}</strong>
                      <span>{e.story}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" className="btn" disabled={!past.length} onClick={undo}>
            <Undo2 size={16} aria-hidden="true" /> Undo
          </button>
          <button type="button" className="btn" onClick={share}>
            <Link2 size={16} aria-hidden="true" /> {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button type="button" className="btn" disabled={!rota || !same} onClick={() => download(fileName(plan.title, 'csv'), 'text/csv', toCsv(plan, rota!))}>
            <Download size={16} aria-hidden="true" /> Spreadsheet
          </button>
          <button type="button" className="btn" disabled={!rota || !same} onClick={() => print()}>
            <Printer size={16} aria-hidden="true" /> Print
          </button>
          <button type="button" className="btn" onClick={() => download(fileName(plan.title, 'stint.json'), 'application/json', JSON.stringify({ plan, rota: same ? rota : null }))}>
            <Download size={16} aria-hidden="true" /> Save
          </button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            <FolderOpen size={16} aria-hidden="true" /> Open
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              void read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </nav>
      </header>
      <main>
        {note && (
          <div className="note" role="status">
            <p>{note}</p>
            {link && <input type="text" readOnly aria-label="Link to this rota" value={link} autoFocus onFocus={(e) => e.target.select()} />}
          </div>
        )}
        <Verdict
          solved={solved}
          stale={!same}
          rotaShown={rota !== null}
          onStop={() => {
            solved.stop()
            toVerdict()
          }}
          onRetry={solved.retry}
          onLonger={() => setPatience((n) => n * 4)}
          onUse={use}
        />
        <Bill plan={plan} rota={rota} marks={marks} onPlan={change} />
        <Setup plan={plan} onPlan={change} />
      </main>
      <footer>
        <p>The plan stays in this browser unless you copy a link, save a file or read messages with Gemini. Stint keeps the rules you enter; it does not check employment law. The examples are made up.</p>
      </footer>
    </div>
  )
}

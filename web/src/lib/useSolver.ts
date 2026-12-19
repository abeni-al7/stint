import { useEffect, useRef, useState } from 'react'
import { DEFAULT_LIMITS, measure, type Plan, type Result, type Rota } from '@stint/core'
import type { Ask } from '../worker.ts'

export interface Solved {
  /** The answer, and the plan it belongs to: while a change is being solved the page still shows the last one. */
  result: Result | null
  plan: Plan | null
  busy: boolean
  failed: string
}

const PAUSE = 350

/**
 * Solves the plan in a worker shortly after it stops changing. A new plan ends the work on the old one.
 * A rota that came with the plan is shown as it is, if it keeps the rules.
 */
export function useSolver(plan: Plan, kept: Rota | null, patience: number, previous: { current: Rota | undefined }): Solved & { stop: () => void } {
  const [state, setState] = useState<Solved>({ result: null, plan: null, busy: true, failed: '' })
  const end = useRef(() => {})

  useEffect(() => {
    const result = kept && measure(plan, kept)
    if (result) {
      previous.current = result.rota
      setState({ result, plan, busy: false, failed: '' })
      return
    }
    setState((s) => ({ ...s, busy: true, failed: '' }))
    let worker: Worker | null = null
    const timer = setTimeout(() => {
      const w = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' })
      worker = w
      w.onmessage = (e: MessageEvent<{ result: Result; done: boolean }>) => {
        const { result, done } = e.data
        if (result.kind === 'rota') previous.current = result.rota
        setState({ result, plan, busy: !done, failed: '' })
        if (done) w.terminate()
      }
      w.onerror = (e) => {
        setState((s) => ({ ...s, busy: false, failed: e.message || 'The solver stopped.' }))
        w.terminate()
      }
      const limits = { ...DEFAULT_LIMITS, answer: DEFAULT_LIMITS.answer * patience, remedies: DEFAULT_LIMITS.remedies * patience }
      w.postMessage({ plan, previous: previous.current, limits } satisfies Ask)
    }, PAUSE)
    end.current = () => {
      clearTimeout(timer)
      worker?.terminate()
    }
    return () => end.current()
  }, [plan, kept, patience, previous])

  return {
    ...state,
    stop: () => {
      end.current()
      setState((s) => ({ ...s, busy: false }))
    },
  }
}

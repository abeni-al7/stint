import { solve, type Limits, type Plan, type Rota } from '@stint/core'

export interface Ask {
  plan: Plan
  previous: Rota | undefined
  limits: Limits
}

onmessage = (e: MessageEvent<Ask>) => {
  const { plan, previous, limits } = e.data
  const result = solve(plan, (r) => postMessage({ result: r, done: false }), limits, previous)
  postMessage({ result, done: true })
}

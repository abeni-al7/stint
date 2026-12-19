import { solve, type Earlier, type Limits, type Plan } from '@stint/core'

export interface Ask {
  plan: Plan
  earlier: Earlier | undefined
  limits: Limits
}

onmessage = (e: MessageEvent<Ask>) => {
  const { plan, earlier, limits } = e.data
  const result = solve(plan, (r) => postMessage({ result: r, done: false }), limits, earlier)
  postMessage({ result, done: true })
}

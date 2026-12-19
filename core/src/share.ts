// A shared link carries the plan and its rota in the URL fragment, compressed. Browsers never send the
// fragment to a server, so they go only to whoever opens the link.

import { check } from './check.ts'
import { daysOf, type Plan, type Rota } from './input.ts'
import { readPlan } from './read.ts'

export interface Shared {
  plan: Plan
  rota: Rota | null
}

export const SHARE_LIMIT = 8_000
const UNPACKED_LIMIT = 400_000

const b64url = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = []
  let size = 0
  const reader = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).body!.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > UNPACKED_LIMIT) {
      await reader.cancel()
      return null
    }
    parts.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export async function toFragment(shared: Shared): Promise<string> {
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(shared)), new CompressionStream('deflate-raw'))
  const text = packed && b64url(packed)
  if (!text || text.length > SHARE_LIMIT) throw new Error('This plan is too large for a link. Save it as a file instead.')
  return `r=${text}`
}

export async function fromFragment(hash: string): Promise<Shared | null> {
  const m = /^#?r=([A-Za-z0-9_-]+)$/.exec(hash)
  if (!m || m[1]!.length > SHARE_LIMIT) return null
  try {
    const bytes = await pipe(unb64url(m[1]!), new DecompressionStream('deflate-raw'))
    return bytes && readShared(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).shared
  } catch {
    return null
  }
}

/** Reads a saved file or an unpacked link. A rota that does not fit its plan is dropped, not trusted. */
export function readShared(text: string): { shared: Shared; error: null } | { shared: null; error: string } {
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    return { shared: null, error: 'This file is not a saved plan.' }
  }
  const o = (typeof v === 'object' && v !== null ? v : {}) as { plan?: unknown; rota?: unknown }
  const { plan, error } = readPlan(o.plan)
  return plan ? { shared: { plan, rota: readRota(plan, o.rota) }, error: null } : { shared: null, error }
}

function readRota(p: Plan, v: unknown): Rota | null {
  const cell = (s: unknown) => s === null || (typeof s === 'number' && Number.isInteger(s) && s >= 0 && s < p.shifts.length)
  if (!Array.isArray(v) || v.length !== p.people.length || !v.every((r) => Array.isArray(r) && r.length === daysOf(p) && r.every(cell))) return null
  return check(p, v as Rota).length ? null : (v as Rota)
}

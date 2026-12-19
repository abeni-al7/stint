// The plan is kept in this browser so that closing the tab loses nothing.

import { readShared, type Shared } from '@stint/core'

const KEY = 'stint.plan'

export function load(): Shared | null {
  try {
    const text = localStorage.getItem(KEY)
    return text ? readShared(text).shared : null
  } catch {
    return null
  }
}

export function save(shared: Shared): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(shared))
  } catch {
    // Storage can be full or switched off; the plan on the page is not affected.
  }
}

export function download(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const fileName = (title: string, end: string) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rota'}.${end}`

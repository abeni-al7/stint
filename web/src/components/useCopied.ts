import { useEffect, useRef, useState } from 'react'

/** Copies text and shows "Copied" for a moment. Says whether the browser allowed it. */
export function useCopied() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
      return true
    } catch {
      setCopied(false)
      return false
    }
  }
  return { copied, copy }
}

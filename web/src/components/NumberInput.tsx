import { useEffect, useId, useState } from 'react'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  hideLabel?: boolean
}

/** Keeps what is being typed until it is a number in range, then passes it on. Otherwise it says what the range is. */
export function NumberInput({ label, value, min, max, step = 1, onChange, hideLabel = false }: Props) {
  const [draft, setDraft] = useState(String(value))
  const [refused, setRefused] = useState(false)
  const id = useId()
  useEffect(() => setDraft(String(value)), [value])
  const read = (text: string) => {
    const n = Number(text)
    return text.trim() !== '' && Number.isFinite(n) && n >= min && n <= max && (step < 1 || Number.isInteger(n)) ? n : null
  }
  const bad = read(draft) === null
  return (
    <label className={hideLabel ? 'num' : 'num field'}>
      <span className={hideLabel ? 'sr-only' : 'field-label'}>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft}
        aria-invalid={bad || undefined}
        aria-describedby={bad || refused ? id : undefined}
        onChange={(e) => {
          setDraft(e.target.value)
          setRefused(false)
          const n = read(e.target.value)
          if (n !== null && n !== value) onChange(n)
        }}
        onBlur={() => {
          setRefused(bad)
          setDraft(String(value))
        }}
      />
      {(bad || refused) && (
        <small id={id} className="range">
          From {min} to {max}
        </small>
      )}
    </label>
  )
}

/** Text that is passed on when the planner leaves the field or presses Enter. */
export function TextInput({ label, value, onChange, blank = false }: { label: string; value: string; onChange: (v: string) => void; blank?: boolean }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => {
    if (draft === value) return
    if (blank || draft.trim()) onChange(draft.trim())
    else setDraft(value)
  }
  return (
    <input
      type="text"
      aria-label={label}
      maxLength={blank ? 200 : 40}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  )
}

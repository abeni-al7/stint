import { useEffect, useState } from 'react'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  hideLabel?: boolean
}

/** Keeps what is being typed until it is a number in range, then passes it on. */
export function NumberInput({ label, value, min, max, step = 1, onChange, hideLabel = false }: Props) {
  const [draft, setDraft] = useState(String(value))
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
        title={bad ? `From ${min} to ${max}` : undefined}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = read(e.target.value)
          if (n !== null && n !== value) onChange(n)
        }}
        onBlur={() => setDraft(String(value))}
      />
    </label>
  )
}

/** A name that is passed on only when it is not blank. */
export function TextInput({ label, value, onChange, blank = false }: { label: string; value: string; onChange: (v: string) => void; blank?: boolean }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <input
      type="text"
      aria-label={label}
      maxLength={blank ? 200 : 40}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value)
        if (!blank && e.target.value.trim()) onChange(e.target.value)
      }}
      onBlur={() => (blank ? onChange(draft) : setDraft(value))}
    />
  )
}

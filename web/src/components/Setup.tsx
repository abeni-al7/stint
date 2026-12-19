import { Plus, X } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { LIMITS, dayName, lengthOf, type Plan, type Rules } from '@stint/core'
import { addPerson, addShift, clock, minutesOf, mondayOf, removePerson, removeShift, setNeed, setPerson, setRule, setShift, setWeeks, skillsOf } from '../lib/edit.ts'
import { Flag, patternsOf } from './Flag.tsx'
import { Messages } from './Messages.tsx'
import { NumberInput, TextInput } from './NumberInput.tsx'

const TABS = [
  ['people', 'People'],
  ['shifts', 'Shifts and cover'],
  ['rules', 'Dates and rules'],
  ['messages', 'Leave from messages'],
] as const
type Tab = (typeof TABS)[number][0]

interface Props {
  plan: Plan
  onPlan: (p: Plan) => void
}

export function Setup({ plan, onPlan }: Props) {
  const [tab, setTab] = useState<Tab>('people')
  return (
    <section className="setup" aria-label="Setup">
      <div
        className="tabs"
        role="tablist"
        aria-label="Setup"
        onKeyDown={(e) => {
          const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          if (!by) return
          const to = TABS[(TABS.findIndex(([t]) => t === tab) + by + TABS.length) % TABS.length]![0]
          setTab(to)
          document.getElementById(`tab-${to}`)?.focus()
        }}
      >
        {TABS.map(([id, label]) => (
          <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="setup-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div id="setup-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="panel">
        {tab === 'people' && <People plan={plan} onPlan={onPlan} />}
        {tab === 'shifts' && <Shifts plan={plan} onPlan={onPlan} />}
        {tab === 'rules' && <RulesPanel plan={plan} onPlan={onPlan} />}
        {tab === 'messages' && <Messages plan={plan} onPlan={onPlan} />}
      </div>
    </section>
  )
}

/** Removing a row takes its button away. Focus goes to the one that took its place, or to the button that adds. */
function focusNext(e: MouseEvent<HTMLButtonElement>) {
  const panel = document.getElementById('setup-panel')!
  const all = () => [...panel.querySelectorAll<HTMLButtonElement>('[data-remove]:not(:disabled)')]
  const at = all().indexOf(e.currentTarget)
  setTimeout(() => (all()[at] ?? all().at(-1) ?? panel.querySelector<HTMLButtonElement>('.btn'))?.focus())
}

const OWN: Record<keyof Rules, (n: number) => string> = {
  rest: (n) => `${n} hours of rest`,
  daysInRow: (n) => `${n} days in a row`,
  nightsInRow: (n) => `${n} nights in a row`,
  weekendsOff: (n) => (n === 0 ? 'works every weekend' : `${n} weekends off`),
}

const splitSkills = (text: string) => [...new Set(text.split(',').map((s) => s.trim().slice(0, LIMITS.name)).filter(Boolean))].slice(0, LIMITS.skills)

function People({ plan, onPlan }: Props) {
  return (
    <>
      <p className="hint">Mark leave and wishes on the rota itself: choose a person's day. Separate skills with commas.</p>
      <div className="scroll">
        <table className="list people">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Skills</th>
              <th scope="col">Least hours a week</th>
              <th scope="col">Most hours a week</th>
              <th scope="col">Own rules</th>
              <th scope="col">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.people.map((x, i) => (
              <tr key={x.id}>
                <td className="who">
                  <TextInput label={`Name of person ${i + 1}`} value={x.name} onChange={(name) => onPlan(setPerson(plan, i, { name }))} />
                </td>
                <td className="skills" data-label="Skills">
                  <TextInput label={`Skills of ${x.name}`} blank value={x.skills.join(', ')} onChange={(v) => splitSkills(v).join() !== x.skills.join() && onPlan(setPerson(plan, i, { skills: splitSkills(v) }))} />
                </td>
                <td data-label="Least hours a week">
                  <NumberInput hideLabel label={`Least hours for ${x.name}`} value={x.minHours} min={0} max={LIMITS.hours} step={0.5} onChange={(minHours) => onPlan(setPerson(plan, i, { minHours }))} />
                </td>
                <td data-label="Most hours a week">
                  <NumberInput hideLabel label={`Most hours for ${x.name}`} value={x.maxHours} min={0} max={LIMITS.hours} step={0.5} onChange={(maxHours) => onPlan(setPerson(plan, i, { maxHours }))} />
                </td>
                <td className="own">
                  {(Object.keys(x.rules ?? {}) as (keyof Rules)[]).map((k) => (
                    <span key={k} className="chip">
                      {OWN[k](x.rules![k]!)}
                      <button
                        type="button"
                        data-remove
                        aria-label={`Remove the rule "${OWN[k](x.rules![k]!)}" for ${x.name}`}
                        onClick={(e) => {
                          focusNext(e)
                          const { [k]: _, ...rules } = x.rules!
                          onPlan(setPerson(plan, i, { rules: Object.keys(rules).length ? rules : undefined }))
                        }}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </td>
                <td className="gone">
                  <button
                    type="button"
                    className="icon"
                    data-remove
                    aria-label={`Remove ${x.name}`}
                    disabled={plan.people.length === 1}
                    onClick={(e) => {
                      focusNext(e)
                      onPlan(removePerson(plan, i))
                    }}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn" disabled={plan.people.length >= LIMITS.people} onClick={() => onPlan(addPerson(plan))}>
        <Plus size={18} aria-hidden="true" /> Add a person
      </button>
    </>
  )
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function Shifts({ plan, onPlan }: Props) {
  const patterns = patternsOf(plan)
  const skills = skillsOf(plan)
  return (
    <>
      <p className="hint">How many people each shift needs in a usual week. For one date, change the number under the rota.</p>
      <div className="scroll">
        <table className="list">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Flag</span>
              </th>
              <th scope="col">Shift</th>
              <th scope="col">Starts</th>
              <th scope="col">Ends</th>
              <th scope="col">Night</th>
              {WEEK.map((d) => (
                <th key={d} scope="col">
                  {d}
                </th>
              ))}
              <th scope="col">Of them</th>
              <th scope="col">With skill</th>
              <th scope="col">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.shifts.map((s, i) => {
              const needs = plan.needs.filter((n) => n.shift === s.id)
              const skill = needs.find((n) => n.skill)?.skill ?? ''
              const skilled = Math.max(0, ...needs.map((n) => n.skilled))
              const all = [0, 1, 2, 3, 4, 5, 6]
              return (
                <tr key={s.id}>
                  <td>
                    <Flag pattern={patterns[i]!} large />
                  </td>
                  <td>
                    <TextInput label={`Name of shift ${i + 1}`} value={s.name} onChange={(name) => onPlan(setShift(plan, i, { name }))} />
                    <small>{lengthOf(s) / 60} hours</small>
                  </td>
                  <td>
                    <input type="time" aria-label={`${s.name} starts`} value={clock(s.start)} onChange={(e) => minutesOf(e.target.value) !== null && onPlan(setShift(plan, i, { start: minutesOf(e.target.value)! }))} />
                  </td>
                  <td>
                    <input type="time" aria-label={`${s.name} ends`} value={clock(s.end)} onChange={(e) => minutesOf(e.target.value) !== null && onPlan(setShift(plan, i, { end: minutesOf(e.target.value)! }))} />
                  </td>
                  <td>
                    <input type="checkbox" aria-label={`${s.name} counts as a night`} checked={s.night} onChange={(e) => onPlan(setShift(plan, i, { night: e.target.checked }))} />
                  </td>
                  {all.map((d) => (
                    <td key={d} className="narrow">
                      <NumberInput hideLabel label={`${s.name} on ${WEEK[d]}`} value={needs.find((n) => n.weekday === d)?.count ?? 0} min={0} max={LIMITS.count} onChange={(count) => onPlan(setNeed(plan, s.id, [d], { count }))} />
                    </td>
                  ))}
                  <td>
                    <NumberInput hideLabel label={`Skilled people on ${s.name}`} value={skilled} min={0} max={LIMITS.count} onChange={(n) => onPlan(setNeed(plan, s.id, all, { skilled: n }))} />
                  </td>
                  <td>
                    <select aria-label={`Skill for ${s.name}`} value={skill} onChange={(e) => onPlan(setNeed(plan, s.id, all, e.target.value ? { skill: e.target.value, skilled: skilled || 1 } : { skill: null, skilled: 0 }))}>
                      <option value="">none</option>
                      {skills.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="icon"
                      data-remove
                      aria-label={`Remove ${s.name}`}
                      disabled={plan.shifts.length === 1}
                      onClick={(e) => {
                        focusNext(e)
                        onPlan(removeShift(plan, i))
                      }}
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn" disabled={plan.shifts.length >= LIMITS.shifts} onClick={() => onPlan(addShift(plan))}>
        <Plus size={18} aria-hidden="true" /> Add a shift
      </button>
      {plan.changes.length > 0 && (
        <>
          <h3>Dates that differ</h3>
          <ul className="chips">
            {plan.changes.map((c) => (
              <li key={`${c.day} ${c.shift}`} className="chip">
                {plan.shifts.find((s) => s.id === c.shift)!.name}, {dayName(plan, c.day)}: {[c.count === undefined ? '' : `${c.count} people`, c.skilled === undefined ? '' : `${c.skilled} skilled`].filter(Boolean).join(', ')}
                <button
                  type="button"
                  data-remove
                  aria-label={`Remove the change for ${dayName(plan, c.day)}`}
                  onClick={(e) => {
                    focusNext(e)
                    onPlan({ ...plan, changes: plan.changes.filter((x) => x !== c) })
                  }}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function RulesPanel({ plan, onPlan }: Props) {
  const { rules } = plan
  return (
    <>
      <div className="fields">
        <label className="field">
          <span className="field-label">First week starts</span>
          <input
            type="date"
            value={plan.monday}
            onChange={(e) => {
              const monday = mondayOf(e.target.value)
              if (monday) onPlan({ ...plan, monday })
            }}
          />
        </label>
        <NumberInput label="Weeks" value={plan.weeks} min={1} max={LIMITS.weeks} onChange={(n) => onPlan(setWeeks(plan, n))} />
      </div>
      <div className="fields">
        <NumberInput label="Hours of rest between shifts" value={rules.rest} min={0} max={48} onChange={(n) => onPlan(setRule(plan, 'rest', n))} />
        <NumberInput label="Most days in a row" value={rules.daysInRow} min={1} max={28} onChange={(n) => onPlan(setRule(plan, 'daysInRow', n))} />
        <NumberInput label="Most nights in a row" value={rules.nightsInRow} min={1} max={28} onChange={(n) => onPlan(setRule(plan, 'nightsInRow', n))} />
        <NumberInput label="Whole weekends off each" value={rules.weekendsOff} min={0} max={plan.weeks} onChange={(n) => onPlan(setRule(plan, 'weekendsOff', n))} />
      </div>
      <p className="hint">These are your rules. Stint does not know the employment law where you are.</p>
    </>
  )
}

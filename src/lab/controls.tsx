import type { ReactNode } from 'react'
import { formatObservable, type Observable } from '../physics/core/types'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  format?: (v: number) => string
  hint?: string
}

export function Slider({ label, value, min, max, step, onChange, format, hint }: SliderProps) {
  return (
    <label className="lab-control" title={hint}>
      <span className="lab-control-row">
        <span>{label}</span>
        <output>{format ? format(value) : value}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  )
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="lab-toggle" title={hint}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="lab-switch" aria-hidden="true" />
      <span>{label}</span>
    </label>
  )
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="lab-control">
      <span className="lab-control-row">
        <span>{label}</span>
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Readouts({ items }: { items: Observable[] }) {
  return (
    <dl className="lab-readouts">
      {items.map((o) => (
        <div key={o.label} title={o.hint}>
          <dt>
            {o.label}
            {o.hint && <i className="fa-regular fa-circle-question" aria-hidden="true" />}
          </dt>
          <dd>
            {formatObservable(o)}
            {o.note && <small>{o.note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="lab-panel">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

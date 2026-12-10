/**
 * Shared contract for every simulation in the physics lab.
 *
 * A simulation owns its state and advances it with `step`. It never draws: renderers read the
 * state (or, for GPU simulations, the parameters) and are swapped independently. Observables
 * are the numbers a physicist would watch to know the run is trustworthy, such as energy and
 * angular momentum drift, so the page can show them live next to the picture.
 */
export interface Observable {
  label: string
  value: number
  unit?: string
  /** how to print it: fixed digits, scientific notation, or a date from a Julian day */
  format?: 'fixed' | 'sci' | 'date'
  digits?: number
  hint?: string
  /** a second, quieter line under the value, e.g. the same quantity in other units */
  note?: string
}

export interface Simulation<Params> {
  readonly params: Params
  setParams(patch: Partial<Params>): void
  /** advance by dt in the simulation's own time unit */
  step(dt: number): void
  reset(): void
  observables(): Observable[]
}

export type Vec3 = [number, number, number]

export const formatObservable = (o: Observable): string => {
  if (!Number.isFinite(o.value)) return '—'
  if (o.format === 'date') return julianToDate(o.value)
  const txt = o.format === 'sci' ? o.value.toExponential(o.digits ?? 2) : o.value.toFixed(o.digits ?? 3)
  return o.unit ? `${txt} ${o.unit}` : txt
}

/** Julian day (TDB ≈ UTC for display) → YYYY-MM-DD */
export const julianToDate = (jd: number): string => {
  const ms = (jd - 2440587.5) * 86400000
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toISOString().slice(0, 10)
}

export const dateToJulian = (d: Date): number => d.getTime() / 86400000 + 2440587.5

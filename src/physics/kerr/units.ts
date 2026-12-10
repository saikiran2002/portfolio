/**
 * Converts the simulation's geometric units (G = c = M = 1) into kilometres and seconds for a
 * black hole of a given mass. Every length scales as GM/c² and every time as GM/c³, so one
 * simulation describes holes of any mass.
 */

/** GM☉/c² in km and GM☉/c³ in seconds */
export const SUN_LENGTH_KM = 1.476625
export const SUN_TIME_S = 4.925491e-6

export interface MassPreset {
  id: string
  label: string
  /** null = stay in geometric units */
  solarMasses: number | null
}

export const MASS_PRESETS: MassPreset[] = [
  { id: 'geometric', label: 'Any mass (units of M)', solarMasses: null },
  { id: 'stellar', label: 'Stellar: 10 Suns', solarMasses: 10 },
  { id: 'sgra', label: 'Sagittarius A*: 4.3 million Suns', solarMasses: 4.3e6 },
  { id: 'm87', label: 'M87*: 6.5 billion Suns', solarMasses: 6.5e9 },
]

const AU_KM = 1.495978707e8
const LIGHT_DAY_KM = 2.59020683712e10

const sig = (x: number) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2))

export function formatLength(km: number): string {
  if (km < 1e4) return `${sig(km)} km`
  if (km < 1e6) return `${Math.round(km).toLocaleString('en-US')} km`
  if (km < 0.5 * AU_KM) return `${sig(km / 1e6)} million km`
  if (km < 2000 * AU_KM) return `${sig(km / AU_KM)} AU`
  return `${sig(km / LIGHT_DAY_KM)} light-days`
}

export function formatDuration(s: number): string {
  if (s < 1e-3) return `${sig(s * 1e6)} µs`
  if (s < 1) return `${sig(s * 1e3)} ms`
  if (s < 120) return `${sig(s)} s`
  if (s < 7200) return `${sig(s / 60)} min`
  if (s < 172800) return `${sig(s / 3600)} hours`
  if (s < 2 * 365.25 * 86400) return `${sig(s / 86400)} days`
  return `${sig(s / (365.25 * 86400))} years`
}

/** a length given in M, for a hole of this many solar masses */
export const lengthOf = (m: number, solarMasses: number) => formatLength(m * solarMasses * SUN_LENGTH_KM)
/** a time given in M */
export const durationOf = (m: number, solarMasses: number) => formatDuration(m * solarMasses * SUN_TIME_S)

/**
 * The stars that wander too close, and the encounters they have with the hole.
 *
 * A star of mass m and radius R is pulled apart once the hole's tide beats the star's own
 * gravity, inside the tidal radius r_t = R (M/m)^(1/3). Everything is expressed in the hole's
 * own units (G = c = M = 1), so the same star looks very different to holes of different mass:
 * the Sun is torn apart at 18 M from Sagittarius A*, but M87* is so large that its tide at the
 * horizon is too gentle to break a Sun (the Hills mass), and it swallows such stars whole.
 */
import { SUN_LENGTH_KM } from '../kerr/units'
import { captureAngularMomentum, horizonRadius, parabolicPericenter } from './geodesic'

export const SUN_RADIUS_KM = 695700

export interface StarType {
  id: string
  label: string
  /** solar masses and solar radii */
  mass: number
  radius: number
  /** surface temperature, K */
  teff: number
  /** polytropic index of its interior: 3 for Sun-like stars, 1.5 for fully convective red dwarfs */
  n: number
  /** how deep inside the tidal radius it must pass to be destroyed completely (r_t / r_p) */
  betaFull: number
  /** relative odds of being the next visitor */
  weight: number
}

// betaFull from hydrodynamic simulations (Guillochon & Ramirez-Ruiz 2013): 1.85 for a
// centrally concentrated n = 3 star, 0.9 for n = 1.5; we only show encounters with r_p ≤ r_t.
export const STAR_TYPES: StarType[] = [
  { id: 'sun', label: 'Sun-like star', mass: 1, radius: 1, teff: 5772, n: 3, betaFull: 1.85, weight: 0.45 },
  { id: 'dwarf', label: 'Red dwarf', mass: 0.3, radius: 0.32, teff: 3400, n: 1.5, betaFull: 1, weight: 0.3 },
  { id: 'astar', label: 'Hot A-type star', mass: 2, radius: 1.7, teff: 8600, n: 3, betaFull: 1.85, weight: 0.25 },
]

export interface StarScale {
  /** stellar radius, tidal radius in units of M, and the mass ratio m/M */
  radius: number
  tidal: number
  q: number
}

export function starScale(star: StarType, holeSuns: number): StarScale {
  const radius = (star.radius * SUN_RADIUS_KM) / (SUN_LENGTH_KM * holeSuns)
  const q = star.mass / holeSuns
  return { radius, q, tidal: radius * Math.cbrt(1 / q) }
}

/* ---------- stellar structure: polytropes ---------- */

/**
 * Solve the Lane–Emden equation θ″ + (2/ξ)θ′ + θⁿ = 0 out to the surface (θ = 0). Returns the
 * mass enclosed within each radius, both normalised to 1 at the surface.
 */
export function laneEmden(n: number): { x: Float64Array; m: Float64Array } {
  const xs: number[] = [0]
  const ms: number[] = [0]
  const h = 2e-3
  let xi = 1e-4
  let th = 1 - (xi * xi) / 6
  let dth = -xi / 3
  const f = (x: number, t: number, d: number) => -Math.pow(Math.max(t, 0), n) - (2 / x) * d
  while (th > 0 && xi < 20) {
    xs.push(xi)
    ms.push(-xi * xi * dth)
    const k1t = dth, k1d = f(xi, th, dth)
    const k2t = dth + 0.5 * h * k1d, k2d = f(xi + 0.5 * h, th + 0.5 * h * k1t, k2t)
    const k3t = dth + 0.5 * h * k2d, k3d = f(xi + 0.5 * h, th + 0.5 * h * k2t, k3t)
    const k4t = dth + h * k3d, k4d = f(xi + h, th + h * k3t, k4t)
    th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t)
    dth += (h / 6) * (k1d + 2 * k2d + 2 * k3d + k4d)
    xi += h
  }
  const x1 = xs[xs.length - 1]
  const m1 = ms[ms.length - 1]
  return { x: Float64Array.from(xs, (v) => v / x1), m: Float64Array.from(ms, (v) => v / m1) }
}

/**
 * Density of a polytropic star at a fraction x of its radius, in units of its mean density
 * (from the mass profile: ρ/ρ_mean = (dm/dx) / 3x²).
 */
export function polytropeDensity(n: number): (x: number) => number {
  const { x, m } = laneEmden(n)
  const last = x.length - 2
  return (at: number) => {
    // the grid is evenly spaced in radius (after its first point)
    const j = Math.max(1, Math.min(last, Math.floor(at * (x.length - 1))))
    const mid = 0.5 * (x[j] + x[j + 1])
    return (m[j + 1] - m[j]) / (x[j + 1] - x[j]) / (3 * mid * mid)
  }
}

/**
 * Equal-mass sample points of a polytropic star of unit radius: 3 floats per point. Radii follow
 * the star's mass profile (stratified, so the sample is smooth), directions are random.
 */
export function samplePolytrope(n: number, count: number, rnd: () => number): Float32Array {
  const { x, m } = laneEmden(n)
  const out = new Float32Array(count * 3)
  let j = 0
  for (let i = 0; i < count; i++) {
    const f = (i + rnd()) / count
    while (j < m.length - 2 && m[j + 1] < f) j++
    const r = x[j] + ((x[j + 1] - x[j]) * (f - m[j])) / Math.max(m[j + 1] - m[j], 1e-12)
    const cz = 2 * rnd() - 1
    const az = 2 * Math.PI * rnd()
    const s = Math.sqrt(1 - cz * cz)
    out[3 * i] = r * s * Math.cos(az)
    out[3 * i + 1] = r * s * Math.sin(az)
    out[3 * i + 2] = r * cz
  }
  // shuffle, so that any subset of the points is still a fair sample of the whole star
  for (let i = count - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1))
    for (let q = 0; q < 3; q++) {
      const t = out[3 * i + q]
      out[3 * i + q] = out[3 * k + q]
      out[3 * k + q] = t
    }
  }
  return out
}

/* ---------- encounters ---------- */

export type EncounterKind =
  /** torn apart, swings past: debris returns */
  | 'disrupt'
  /** torn apart on a path that ends in the hole */
  | 'plunge'
  /** too small a tide to break it: crosses the horizon intact */
  | 'swallow'

export interface Encounter {
  star: StarType
  scale: StarScale
  kind: EncounterKind
  /** total angular momentum per unit mass, in units of GM/c */
  ell: number
  /** tilt of the orbit from the hole's equator, radians (> π/2 = against the spin) */
  inc: number
  phase: number
  phi0: number
  /** closest approach of the star's centre in M, if it swings past */
  pericenter: number | null
  /** penetration factor r_t / r_p */
  beta: number | null
}

export function pickStar(rnd: () => number, from: StarType[] = STAR_TYPES): StarType {
  let x = rnd() * from.reduce((s, t) => s + t.weight, 0)
  for (const t of from) if ((x -= t.weight) <= 0) return t
  return from[0]
}

/**
 * Draw the next encounter for a hole of this spin and mass. Orbits come in from far away
 * (parabolic), with random orientation. Angular momenta are drawn uniformly in ℓ², as for stars
 * scattered at random into the loss cone, from the range that gives a complete disruption; about
 * a fifth are aimed inside the capture limit instead and never come back out.
 */
export function drawEncounter(spin: number, holeSuns: number, rnd: () => number, star = pickStar(rnd)): Encounter {
  const scale = starScale(star, holeSuns)
  // isotropic orientation, staying a few degrees clear of exactly polar orbits
  let ci = 0
  while (Math.abs(ci) < 0.1) ci = 2 * rnd() - 1
  const inc = Math.acos(ci)
  const phase = 2 * Math.PI * rnd()
  const phi0 = 2 * Math.PI * rnd()
  const crit = captureAngularMomentum(spin, inc)
  const base = { star, scale, inc, phase, phi0 }
  if (scale.tidal < 1.05 * horizonRadius(spin)) {
    const ell = crit * Math.sqrt(0.15 + 0.8 * rnd())
    return { ...base, kind: 'swallow', ell, pericenter: null, beta: null }
  }
  // largest ℓ that still brings the star in to r_t / betaFull
  const target = scale.tidal / Math.max(1, star.betaFull)
  let lo = crit
  let hi = Math.max(crit + 0.5, Math.sqrt(2 * target) + 2)
  for (let k = 0; k < 50; k++) {
    const m = 0.5 * (lo + hi)
    const rp = parabolicPericenter(spin, m, inc)
    if (rp !== null && rp > target) hi = m
    else lo = m
  }
  const ellMax = hi
  if (rnd() < 0.2 || ellMax <= crit * 1.01) {
    const ell = crit * Math.sqrt(0.5 + 0.47 * rnd())
    return { ...base, kind: 'plunge', ell, pericenter: null, beta: null }
  }
  const l2 = crit * crit * 1.03 + (ellMax * ellMax - crit * crit * 1.03) * rnd()
  const ell = Math.sqrt(l2)
  const pericenter = parabolicPericenter(spin, ell, inc)
  return { ...base, kind: 'disrupt', ell, pericenter, beta: pericenter ? scale.tidal / pericenter : null }
}

/** small seedable random generator (mulberry32), so tests and replays are repeatable */
export function makeRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

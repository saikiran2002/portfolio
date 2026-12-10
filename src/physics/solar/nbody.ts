/**
 * Solar system as a direct-summation N-body problem.
 *
 * Every body attracts every other (O(N²), which is nothing for ten bodies), so the planets
 * perturb one another: Jupiter tugs Saturn, Mercury's perihelion advances, and so on. An
 * optional first post-Newtonian correction for the Sun's field (the Schwarzschild term) adds
 * the general-relativistic part of Mercury's precession, about 43″ per century.
 *
 * Units: AU, days, solar masses, so G = k² (Gaussian constant).
 */
import { SecondOrderStepper, type SecondOrderIntegrator } from '../core/integrators'
import { dateToJulian, type Observable, type Simulation } from '../core/types'
import { elementsToState, GM_SUN, PLANETS, type PlanetSpec } from './ephemeris'

/** speed of light in AU/day */
export const C_AU_DAY = 173.1446326846693
const ARCSEC = 180 / Math.PI * 3600

export interface SolarParams {
  integrator: SecondOrderIntegrator
  /** step size in days */
  dt: number
  /** multiplies Jupiter's real mass */
  jupiterMass: number
  /** add the 1PN (Schwarzschild) correction from the Sun */
  relativity: boolean
}

export interface Body {
  name: string
  mass: number // solar masses
  color: string
  size: number
  rings?: boolean
  visitor?: boolean
}

export const DEFAULT_SOLAR: SolarParams = { integrator: 'yoshida4', dt: 0.1, jupiterMass: 1, relativity: true }

export class SolarSystem implements Simulation<SolarParams> {
  params: SolarParams
  bodies: Body[] = []
  /** positions and velocities, 3 per body */
  x = new Float64Array(0)
  v = new Float64Array(0)
  /** Julian day of the current state */
  jd = 0
  startJd: number
  private stepper = new SecondOrderStepper(0)
  private stepperSize = 0
  private mu = new Float64Array(0) // G·m per body
  private E0 = 0
  private L0 = 0
  /** running least-squares fit of Mercury's perihelion longitude against time */
  private fit = { n: 0, st: 0, sy: 0, stt: 0, sty: 0, jd0: 0, last: 0, unwrap: 0, next: 0 }

  constructor(startDate = new Date(), params: Partial<SolarParams> = {}) {
    this.params = { ...DEFAULT_SOLAR, ...params }
    this.startJd = dateToJulian(startDate)
    this.reset()
  }

  reset(): void {
    const specs: (PlanetSpec | null)[] = [null, ...PLANETS]
    this.bodies = specs.map((p) =>
      p
        ? { name: p.name, mass: 1 / p.massRatio, color: p.color, size: p.size, rings: p.rings }
        : { name: 'Sun', mass: 1, color: '#ffd27a', size: 10 }
    )
    const n = this.bodies.length
    this.x = new Float64Array(3 * n)
    this.v = new Float64Array(3 * n)
    PLANETS.forEach((p, i) => {
      const s = elementsToState(p, this.startJd)
      this.x.set(s.r, 3 * (i + 1))
      this.v.set(s.v, 3 * (i + 1))
    })
    this.jd = this.startJd
    this.applyMasses()
    this.toBarycentre()
    this.rebaseline()
  }

  setParams(patch: Partial<SolarParams>): void {
    const massChanged = patch.jupiterMass !== undefined && patch.jupiterMass !== this.params.jupiterMass
    this.params = { ...this.params, ...patch }
    if (massChanged) {
      this.applyMasses()
      this.toBarycentre()
    }
    // conserved quantities change with the force law, so measure drift from here
    if (massChanged || patch.relativity !== undefined) this.rebaseline()
  }

  /** Fling a star through the outer system: mass in solar masses, closest approach in AU */
  addVisitor(mass: number, periapsis: number, speedKms = 20): void {
    const n = this.bodies.length
    const vau = (speedKms * 86400) / 1.495978707e8 // km/s → AU/day
    const start = 150
    const x = new Float64Array(3 * (n + 1))
    const v = new Float64Array(3 * (n + 1))
    x.set(this.x)
    v.set(this.v)
    // comes in along −x with impact parameter `periapsis` (gravity focusing brings it a bit closer)
    x.set([start, periapsis, 4], 3 * n)
    v.set([-vau, 0, -vau * 0.03], 3 * n)
    this.x = x
    this.v = v
    this.bodies.push({ name: 'Visitor star', mass, color: '#ff9f8a', size: 7, visitor: true })
    this.applyMasses()
    this.toBarycentre()
    this.rebaseline()
  }

  step(dt: number): void {
    let left = dt
    const h = this.params.dt
    while (left > 1e-12) {
      const s = Math.min(h, left)
      this.stepper.step(this.params.integrator, this.x, this.v, s, this.accel)
      this.jd += s
      left -= s
      if (this.jd >= this.fit.next) this.sampleMercury()
    }
  }

  private sampleMercury(): void {
    const f = this.fit
    const w = this.perihelionLongitude(1)
    let d = w - f.last
    d = Math.atan2(Math.sin(d), Math.cos(d))
    f.unwrap += f.n ? d : 0
    f.last = w
    const t = (this.jd - f.jd0) / 36525 // centuries
    const y = f.unwrap * ARCSEC
    f.n++
    f.st += t
    f.sy += y
    f.stt += t * t
    f.sty += t * y
    f.next = this.jd + 5
  }

  /** Newtonian pairwise gravity plus, optionally, the Sun's 1PN term on every other body */
  accel = (x: Float64Array, a: Float64Array): void => {
    const n = this.bodies.length
    const mu = this.mu
    a.fill(0)
    for (let i = 0; i < n; i++) {
      const ix = 3 * i
      for (let j = i + 1; j < n; j++) {
        const jx = 3 * j
        const dx = x[jx] - x[ix]
        const dy = x[jx + 1] - x[ix + 1]
        const dz = x[jx + 2] - x[ix + 2]
        const r2 = dx * dx + dy * dy + dz * dz
        const inv3 = 1 / (r2 * Math.sqrt(r2))
        a[ix] += mu[j] * dx * inv3
        a[ix + 1] += mu[j] * dy * inv3
        a[ix + 2] += mu[j] * dz * inv3
        a[jx] -= mu[i] * dx * inv3
        a[jx + 1] -= mu[i] * dy * inv3
        a[jx + 2] -= mu[i] * dz * inv3
      }
    }
    if (!this.params.relativity) return
    // 1PN Schwarzschild correction in the test-particle limit, relative to the Sun:
    // a = GM/(c² r³) [ (4GM/r − v²) r + 4 (r·v) v ]
    const v = this.v
    const c2 = C_AU_DAY * C_AU_DAY
    for (let i = 1; i < n; i++) {
      const ix = 3 * i
      const rx = x[ix] - x[0], ry = x[ix + 1] - x[1], rz = x[ix + 2] - x[2]
      const ux = v[ix] - v[0], uy = v[ix + 1] - v[1], uz = v[ix + 2] - v[2]
      const r = Math.hypot(rx, ry, rz)
      const u2 = ux * ux + uy * uy + uz * uz
      const rv = rx * ux + ry * uy + rz * uz
      const k = mu[0] / (c2 * r * r * r)
      const f = 4 * mu[0] / r - u2
      const ax = k * (f * rx + 4 * rv * ux)
      const ay = k * (f * ry + 4 * rv * uy)
      const az = k * (f * rz + 4 * rv * uz)
      a[ix] += ax; a[ix + 1] += ay; a[ix + 2] += az
      // equal and opposite on the Sun keeps total momentum fixed
      const back = this.bodies[i].mass / this.bodies[0].mass
      a[0] -= ax * back; a[1] -= ay * back; a[2] -= az * back
    }
  }

  private applyMasses(): void {
    const n = this.bodies.length
    const jup = this.bodies.findIndex((b) => b.name === 'Jupiter')
    if (jup > 0) this.bodies[jup].mass = this.params.jupiterMass / PLANETS[jup - 1].massRatio
    this.mu = Float64Array.from(this.bodies, (b) => GM_SUN * b.mass)
    if (this.stepperSize !== 3 * n) {
      this.stepper = new SecondOrderStepper(3 * n)
      this.stepperSize = 3 * n
    }
  }

  /** shift to the centre-of-mass frame so the system doesn't drift off screen */
  private toBarycentre(): void {
    const n = this.bodies.length
    let M = 0
    const R = [0, 0, 0]
    const P = [0, 0, 0]
    for (let i = 0; i < n; i++) {
      const m = this.bodies[i].mass
      M += m
      for (let k = 0; k < 3; k++) {
        R[k] += m * this.x[3 * i + k]
        P[k] += m * this.v[3 * i + k]
      }
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        this.x[3 * i + k] -= R[k] / M
        this.v[3 * i + k] -= P[k] / M
      }
  }

  private rebaseline(): void {
    this.E0 = this.energy()
    this.L0 = this.angularMomentum()
    this.fit = { n: 0, st: 0, sy: 0, stt: 0, sty: 0, jd0: this.jd, last: 0, unwrap: 0, next: this.jd }
    this.sampleMercury()
  }

  energy(): number {
    const n = this.bodies.length
    let T = 0
    let U = 0
    for (let i = 0; i < n; i++) {
      const m = this.bodies[i].mass
      const ix = 3 * i
      T += 0.5 * m * (this.v[ix] ** 2 + this.v[ix + 1] ** 2 + this.v[ix + 2] ** 2)
      for (let j = i + 1; j < n; j++) {
        const jx = 3 * j
        const r = Math.hypot(this.x[jx] - this.x[ix], this.x[jx + 1] - this.x[ix + 1], this.x[jx + 2] - this.x[ix + 2])
        U -= (GM_SUN * m * this.bodies[j].mass) / r
      }
    }
    return T + U
  }

  /** magnitude of total angular momentum */
  angularMomentum(): number {
    let Lx = 0, Ly = 0, Lz = 0
    this.bodies.forEach((b, i) => {
      const [x, y, z] = this.x.subarray(3 * i, 3 * i + 3)
      const [vx, vy, vz] = this.v.subarray(3 * i, 3 * i + 3)
      Lx += b.mass * (y * vz - z * vy)
      Ly += b.mass * (z * vx - x * vz)
      Lz += b.mass * (x * vy - y * vx)
    })
    return Math.hypot(Lx, Ly, Lz)
  }

  /** Heliocentric osculating elements of body i */
  osculating(i: number): { a: number; e: number; varpi: number } {
    const r = [0, 1, 2].map((k) => this.x[3 * i + k] - this.x[k])
    const u = [0, 1, 2].map((k) => this.v[3 * i + k] - this.v[k])
    const mu = GM_SUN * (this.bodies[0].mass + this.bodies[i].mass)
    const rn = Math.hypot(r[0], r[1], r[2])
    const u2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2
    const rv = r[0] * u[0] + r[1] * u[1] + r[2] * u[2]
    // eccentricity vector e = ((v² − μ/r) r − (r·v) v) / μ; its ecliptic longitude is ϖ
    const ev = [0, 1, 2].map((k) => ((u2 - mu / rn) * r[k] - rv * u[k]) / mu)
    const a = 1 / (2 / rn - u2 / mu)
    const e = Math.hypot(ev[0], ev[1], ev[2])
    // ϖ = Ω + ω: node longitude in the ecliptic plus perihelion argument in the orbit plane
    const h = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]]
    const hn = Math.hypot(h[0], h[1], h[2])
    const node = [-h[1], h[0]] // ẑ × h
    const nn = Math.hypot(node[0], node[1])
    if (nn < 1e-12) return { a, e, varpi: Math.atan2(ev[1], ev[0]) }
    const O = Math.atan2(node[1], node[0])
    // ω from cos = n̂·ê and sin = (n̂ × ê)·ĥ
    const cosw = (node[0] * ev[0] + node[1] * ev[1]) / nn
    const cross = [node[1] * ev[2], -node[0] * ev[2], node[0] * ev[1] - node[1] * ev[0]]
    const sinw = (cross[0] * h[0] + cross[1] * h[1] + cross[2] * h[2]) / (nn * hn)
    return { a, e, varpi: O + Math.atan2(sinw, cosw) }
  }

  perihelionLongitude(i: number): number {
    return this.osculating(i).varpi
  }

  /**
   * Mercury's perihelion advance in arcsec per Julian century: the slope of a least-squares line
   * through its osculating perihelion longitude, sampled every 5 days since the last baseline (shown after 20 years).
   * Fitting averages out the short-period wobble that planetary tugs put on the osculating value.
   */
  mercuryPrecession(): number {
    const f = this.fit
    if ((this.jd - f.jd0) / 365.25 < 20 || f.n < 3) return NaN
    return (f.n * f.sty - f.st * f.sy) / (f.n * f.stt - f.st * f.st)
  }

  observables(): Observable[] {
    return [
      { label: 'Date', value: this.jd, format: 'date' },
      { label: 'Elapsed', value: (this.jd - this.startJd) / 365.25, unit: 'yr', digits: 1 },
      {
        label: 'Energy drift ΔE/E', value: (this.energy() - this.E0) / Math.abs(this.E0), format: 'sci', digits: 1,
        hint: 'Relative change in total Newtonian energy since the last reset. Symplectic integrators keep this tiny and bounded. With relativity on it creeps slowly, since the 1PN force conserves a slightly different energy.',
      },
      {
        label: 'Ang. momentum drift', value: (this.angularMomentum() - this.L0) / this.L0, format: 'sci', digits: 1,
        hint: 'Relative change in total angular momentum. Pairwise forces conserve it to rounding error.',
      },
      {
        label: 'Mercury perihelion shift', value: this.mercuryPrecession(), unit: '″/century', digits: 0,
        hint: 'Slope of Mercury’s perihelion longitude, fitted after 20+ years of simulation. Observed: ~575″/century, of which ~532″ come from the other planets and ~43″ from relativity. A coarse time step adds a spurious precession of its own.',
      },
    ]
  }
}

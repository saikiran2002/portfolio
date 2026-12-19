/**
 * A tidal disruption event, start to finish.
 *
 * 1. Approach. A star falls in from far away on a parabolic Kerr geodesic. Until it reaches the
 *    tidal radius its own gravity holds it together and it moves as one body.
 * 2. Disruption. At the tidal radius the star is released: every piece becomes a free particle,
 *    at rest relative to the star's centre (the standard "frozen-in" model). A piece slightly
 *    nearer the hole is deeper in its potential and ends up bound; one slightly farther out ends
 *    up unbound. The spread, about R/r_t² in units of c², is tiny compared with the orbital
 *    energy but it decides everything that follows. From here every particle follows its own
 *    Kerr geodesic: tides stretch the star into a stream, with no further assumptions.
 * 3. Away. Roughly half the debris escapes for good. The bound half climbs out on long ellipses
 *    and takes weeks to years to come back. Only the region near the hole is drawn, so each
 *    particle that leaves it is flown round the far part of its orbit at once (same equations,
 *    big steps) and scheduled to return. The clock then runs fast: a time-lapse.
 * 4. Fall-back. The debris returns most-bound first, at a rate that settles into the famous
 *    t^(−5/3) decline. The returning stream is drawn moving at the disk's time scale while the
 *    calendar keeps racing, so months of fall-back fit into about a minute.
 * 5. What the gas does. Geodesics alone would keep the debris orbiting for ever. Two sinks of
 *    orbital energy are modelled: gas streams that run into each other collide inelastically
 *    (they share momentum, the lost kinetic energy becomes heat), and debris crossing the disk
 *    is dragged toward the disk's circular motion, heating itself and the patch of disk it hits.
 *    Gas that has lost enough energy to stay near the hole also feels turbulent viscosity: it
 *    sinks inward, glowing, and finally drops through the horizon.
 */
import { iscoRadius } from '../kerr/kerr'
import {
  advance, fromLocal, horizonRadius, keplerLocalSpeed, makeParticles, releaseAt, restFrame, rk4Step, safeStep,
  startParabolic, toLocal, type Particles,
} from './geodesic'
import { makeRandom, polytropeDensity, samplePolytrope, type Encounter } from './star'
import type { PlanetOrbit, PlanetScale, PlanetType } from './planet'
import type { TightPlan } from './tightStar'
import { PlanetBody, type PlanetModel } from './planetBody'

export type TdePhase = 'idle' | 'approach' | 'disruption' | 'away' | 'fallback' | 'orbiting' | 'afterglow'

const NONE = 0
const STAR = 1
const FREE = 2
const AWAY = 3
/** left the drawn region, waiting for its far orbit to be computed */
const QUEUED = 5
/** part of a planet that its own gravity still holds together */
const BOUND = 6

/**
 * floats per particle handed to the renderer: r, θ, φ, p_r, p_θ, E, L, light, temperature, size,
 * time gap to the next piece of stream, then the stream neighbour's r, θ, φ (the gas between the
 * two is drawn too) and a fixed number per piece that the renderer's turbulence pattern follows
 */
export const DEBRIS_STRIDE = 15

/**
 * Gas cooling as the stream is stretched. Each piece is paired with a neighbour along the stream
 * (the piece next but a few to it in orbital energy, so next to it along the stream). How far the
 * pair has been pulled apart, against their distance when they were paired, is the stream's
 * local stretch s. The stream's width is held by its own gravity (Kochanek 1994), so the density
 * falls as 1/s, and for an ideal gas expanding without exchanging heat (γ = 5/3) the temperature
 * goes as ρ^(γ−1) = s^(−2/3). Squeezed gas (s < 1, as at the closest approach) heats the same way.
 * Below STREAM_FLOOR the model stops: hydrogen recombination and then the gas turning
 * see-through keep the visible surface from cooling much further.
 */
export const STREAM_FLOOR = 2000
export function streamTemperature(t0: number, stretch: number): number {
  return Math.max(Math.min(STREAM_FLOOR, t0), t0 * Math.pow(Math.max(stretch, 0.25), -2 / 3))
}
/** pair each piece with the piece this many places further on in orbital energy (per 1000 pieces) */
const PAIR_STEP = 1.6

/**
 * Polar grid (ln r × φ) of the heat debris has dumped into the disk, sampled by the disk shader.
 * Each ring of the grid turns with the disk at its radius (see diskPhase).
 */
export const DISK_NR = 40
export const DISK_NPHI = 160
export const DISK_LN0 = Math.log(1.15)
export const DISK_LN1 = Math.log(26)

/** half-thickness of the disk slab that drags debris, as a fraction of radius */
const SLAB = 0.05
/**
 * Disk drag: the fraction of its speed relative to the disk that returning debris at the peak of
 * the fall-back loses per perpendicular crossing. It is the ratio of the gas the debris sweeps up
 * to its own mass per unit area, so it is small for the dense early stream and grows as the
 * stream thins out. The intact star and the fresh debris are far too dense to notice the disk.
 */
const DRAG = 0.02
/** a heated patch of disk cools over its thermal time 1/(αΩ), with α = 0.1 */
const DISK_ALPHA = 0.1
/**
 * Turbulent viscosity of gas that has settled near the hole: it loses angular momentum at this
 * fraction of its orbital frequency (an α-disk with α ≈ 0.1 and thickness comparable to radius).
 */
const VISC = 0.05
/** streams collide where the spread of velocities in a cell exceeds this fraction of √(M/r) */
const SHOCK = 0.25
/** dynamical time (M) the wait for the first returning debris is squeezed into */
const WAIT = 26
/** during fall-back the calendar grows e-fold per this much dynamical time (M) */
const LAPSE = 70
/** the event is followed until this many times the return time of the most-bound debris */
const T_END = 20
/** heat (per unit mass, c² = 1) at which gas shines twice as brightly as the star's surface did */
const HEAT_UNIT = 1 / 150
/** the glow of what is left is followed for at most this long (M) */
const GLOW_MAX = 1500
/** the same for the ring of gas a planet leaves, which drains more slowly */
const PLANET_GLOW_MAX = 6000
/** a planet is given up for lost once this little of it is still together */
const PLANET_GONE = 0.02
/**
 * Left alone, a planet would repeat nearly the same orbit for millions of years while
 * gravitational waves slowly shrink it. To show its end in a few laps, its closest approach is
 * lowered by about this fraction each time it passes its farthest point.
 */
const SINK = 0.13
/**
 * On a tight orbit all of a star's gas stays near the hole, and it only feels turbulent viscosity
 * once it has been shocked: this much heat (per unit mass, c² = 1) marks gas that has run into
 * itself and settled, rather than the fresh, cold stream still on its first laps.
 */
const SETTLED = 2e-3
/** height of a ring held up by trapped radiation, as a fraction of its radius */
const TRAPPED_HEIGHT = 0.3
/** heat capacity of rock and iron, J per kg per K, and the temperature at which rock boils away */
const HEAT_CAPACITY = 1200
const BOIL = 3400
const C2 = 8.98755e16
/** speed of sound in rock vapour at that temperature, in units of c: how fast freed gas spreads */
const VAPOUR = 3.4e-6
/** a star's debris stream is drawn at least this wide (M, standard deviation of a blob) */
const STREAM_SHOWN = 0.14
/** a blob of a planet's gas is not drawn larger than this (M) */
const PUFF_MAX = 0.4
/**
 * A planet is drawn much larger than life, so its gas would look far too thick: each piece's
 * share of the light is cut by this factor (the planet itself stays opaque)
 */
const PLANET_THIN = 1 / 40
/**
 * Heat to light: gas holding heat h (per unit mass, c² = 1) radiates it over its cooling time,
 * which grows as r^(3/2), so the flux it adds to its surface is ∝ h / r^(3/2). GLOW is that flux
 * in units of σT⁴ with T in K, for h = 1 at r = 12 M. (With it, gas from a Sun-like star shines
 * twice as brightly as the star's surface did when h = HEAT_UNIT at r = 12 M.)
 */
const GLOW = 5772 ** 4 / HEAT_UNIT

export interface PlanetState {
  type: PlanetType
  scale: PlanetScale
  orbit: PlanetOrbit
  body: PlanetBody
  /** layer of each piece (index into type.layers) */
  layer: Uint8Array
  total: number
  /** times it has swung past the hole */
  laps: number
  /** closest it has come so far, and on its latest pass, M */
  closest: number
  lastPeri: number
  inbound: boolean
  /** kelvin per unit of heat (c² = 1) for the real planet, which is `enlarged` times smaller */
  kelvin: number
  /** how fast gas freed from the planet spreads, c (scaled up with the planet) */
  vapour: number
}

export interface TdeCounts {
  total: number
  /** bound to the hole after disruption */
  bound: number
  /** crossed the horizon */
  swallowed: number
  /** left for good */
  escaped: number
  /** bound debris that has come back at least once */
  returned: number
  /** currently followed as free debris */
  free: number
}

export class TdeEngine {
  readonly n: number
  readonly p: Particles
  readonly state: Uint8Array
  readonly heat: Float32Array
  /**
   * How much of the flow each particle stands for on screen. All particles carry the same mass,
   * but during the time-lapse the calendar runs faster and faster while the motion near the hole
   * is still shown at watching speed, so each returning particle stands for a thinner slice of
   * the stream. With this weight the brightness of the stream follows the true fall-back rate.
   */
  readonly weight: Float32Array
  /** each particle's own clock since the disruption, in M */
  private own: Float64Array
  private due: Float64Array
  private entered: Float64Array
  /** how far apart in time returning pieces arrive (M): each is drawn wide enough to meet the next */
  private span: Float32Array
  /**
   * Blob size of each piece relative to the standard one: gas from the star's thin outer layers
   * is spread over more room than gas from its dense core (as a smoothing length in SPH)
   */
  private wide: Float32Array
  /** all the heat a piece has ever been given: shocked gas stays puffed up after it has cooled */
  private burn: Float32Array
  /** temperature each piece had when it became debris, K, and when that was (M) */
  private base: Float32Array
  private born: Float32Array
  /** returning pieces per M of time shown, smoothed */
  private flow = 0
  private passes: Uint8Array
  /** each free piece's neighbour along the stream (−1: none yet), their distance when paired, and the stretch since (smoothed) */
  private partner: Int32Array
  /** the next piece in orbital energy on the same pass: the gas between the two is drawn too */
  private next: Int32Array
  private pairD0: Float32Array
  private stretch: Float32Array
  private cx: Float32Array
  private cy: Float32Array
  private cz: Float32Array
  private pairAt = 0
  /** the step in which the star came apart: pairing its pieces waits a frame, to spread the work */
  private releasedAt = -1
  private prevCos: Float32Array
  private xi: Float32Array = new Float32Array(0)
  private rnd: () => number
  private queue: number[] = []
  private tick = 0
  private glow = 0
  /** is the star's centre of mass still being followed (for the speed readout)? */
  private centre = false
  /** the body's radius as drawn (M), the size of a blob as a fraction of it, and its surface temperature (K) */
  private bodyRadius = 0.1
  private blob = 0.3
  private teff = 5772
  /** pieces the body was made of (each carries an equal share of its light) */
  private pieces = 1
  private lostNow = 0
  /** a planet that is being pulled apart, or the last one while its gas drains */
  planet: PlanetState | null = null
  /**
   * 0 … 1, set from outside (the engine knows no masses): how far the light of a star on a tight
   * orbit is held at the Eddington limit. 1 while more power is released than can shine out: the
   * trapped radiation then holds the shocked gas up as a thick ring, about 0.3 of its radius high.
   * Below 1 as the power drops under the limit, and the ring thins.
   */
  trapped = 0
  /** a star on a tight orbit (followed continuously, no time-lapse of the calendar), with its laps */
  tight: (TightPlan & { laps: number }) | null = null
  /**
   * Orbital energy being turned into heat (and so into light) right now, as a fraction of the
   * body's rest energy m c² per M of time (smoothed), and the total so far. Counted as the
   * energy-at-infinity E that the debris gives up to collisions, the disk and turbulence.
   */
  power = 0
  energy = 0

  phase: TdePhase = 'idle'
  encounter: Encounter | null = null
  spin = 0.9
  diskOuter = 14
  /** radius of the drawn region, M */
  rDom = 30
  /** time since the disruption on the distant observer's clock, M */
  eventTime = 0
  /** how fast that clock is running relative to the motion on screen */
  lapse = 1
  /** first and (estimated) most-bound return times, M */
  tFirst = 0
  tMin = 0
  counts: TdeCounts = { total: 0, bound: 0, swallowed: 0, escaped: 0, returned: 0, free: 0 }
  /** fall-back rate from the debris energies: fraction of the star per M, at log-spaced times */
  curveT = new Float32Array(0)
  curveRate = new Float32Array(0)
  /** largest specific energy among the escaping debris (E − 1) */
  eMax = 0
  /** highest speed the star's centre has reached, as measured by observers at rest there (c = 1) */
  vMax = 0

  readonly render: Float32Array
  renderCount = 0
  readonly disk = new Float32Array(DISK_NR * DISK_NPHI)
  /** how far each ring of the disk grid has turned, radians */
  readonly diskPhase = new Float32Array(DISK_NR)
  diskDirty = false
  private diskLive = false
  private lapseRate = 0

  constructor(n: number, seed = (Math.random() * 2 ** 31) | 0) {
    this.n = n
    this.p = makeParticles(n + 1) // slot n is the star's centre
    this.state = new Uint8Array(n)
    this.heat = new Float32Array(n)
    this.weight = new Float32Array(n)
    this.own = new Float64Array(n)
    this.due = new Float64Array(n)
    this.entered = new Float64Array(n)
    this.span = new Float32Array(n)
    this.wide = new Float32Array(n).fill(1)
    this.burn = new Float32Array(n)
    this.base = new Float32Array(n)
    this.born = new Float32Array(n)
    this.passes = new Uint8Array(n)
    this.partner = new Int32Array(n).fill(-1)
    this.next = new Int32Array(n).fill(-1)
    this.pairD0 = new Float32Array(n)
    this.stretch = new Float32Array(n).fill(1)
    this.cx = new Float32Array(n)
    this.cy = new Float32Array(n)
    this.cz = new Float32Array(n)
    this.prevCos = new Float32Array(n)
    this.rnd = makeRandom(seed)
    this.render = new Float32Array(n * DEBRIS_STRIDE)
  }

  get active(): boolean {
    return this.phase !== 'idle'
  }

  /**
   * Where the star's centre is (index into p), while it is still worth pointing out: on its way
   * in and for a little while after it has been torn apart. −1 otherwise.
   */
  get starIndex(): number {
    if (this.planet) return this.phase === 'orbiting' && !this.planet.body.adrift ? this.n : -1
    if (!this.centre) return -1
    // on a tight orbit the label goes once the star comes apart: its gas is plain to see, and near
    // the hole the lensed image of its former centre races across the picture
    if (this.tight) return this.phase === 'approach' ? this.n : -1
    return this.phase === 'approach' || (this.phase === 'disruption' && this.eventTime < 45) ? this.n : -1
  }

  /** is any heat from debris still on the disk? */
  get diskHot(): boolean {
    return this.diskLive
  }

  /** true while a star or its first fall-back is being followed (a new event should wait) */
  get busy(): boolean {
    return this.phase !== 'idle' && this.phase !== 'afterglow'
  }

  /** begin an event; gas from the previous one that is still near the hole keeps going */
  start(enc: Encounter, rDom: number, plan: TightPlan | null = null): void {
    const { n, state } = this
    this.tight = plan ? { ...plan, laps: 0 } : null
    for (let i = 0; i < n; i++) if (state[i] !== FREE) state[i] = NONE
    this.encounter = enc
    this.planet = null
    this.bodyRadius = enc.scale.radius
    this.blob = 0.3
    this.teff = enc.star.teff
    this.pieces = n
    this.power = 0
    this.energy = 0
    this.rDom = rDom
    this.queue.length = 0
    this.xi = samplePolytrope(enc.star.n, n, this.rnd)
    const density = polytropeDensity(enc.star.n)
    let total = 0
    for (let i = 0; i < n; i++) {
      if (state[i] !== NONE) continue
      state[i] = STAR
      const x = Math.hypot(this.xi[3 * i], this.xi[3 * i + 1], this.xi[3 * i + 2])
      this.wide[i] = Math.max(0.8, Math.min(1.8, Math.cbrt(1 / Math.max(density(x), 1e-3))))
      this.heat[i] = 0
      this.burn[i] = 0
      this.base[i] = enc.star.teff
      this.partner[i] = -1
      this.stretch[i] = 1
      this.span[i] = 0
      this.passes[i] = 0
      this.weight[i] = 1
      total++
    }
    if (plan) {
      // whole and at rest in itself at the far point of its orbit
      const o = plan.orbit
      this.p.r[n] = o.apo
      this.p.th[n] = Math.PI / 2
      this.p.ph[n] = o.phi0
      fromLocal(this.spin, this.p, n, 0, -o.speed * Math.sin(o.inc), o.speed * Math.cos(o.inc))
    } else {
      const r0 = Math.max(rDom, 1.25 * enc.scale.tidal)
      startParabolic(this.spin, this.p, n, enc.ell, enc.inc, r0, enc.phase, enc.phi0)
    }
    this.counts = { total, bound: 0, swallowed: 0, escaped: 0, returned: 0, free: 0 }
    this.phase = 'approach'
    this.eventTime = 0
    this.lapse = 1
    this.glow = 0
    this.flow = 0
    this.vMax = 0
    this.centre = true
    this.tFirst = this.tMin = 0
    this.curveT = new Float32Array(0)
    this.curveRate = new Float32Array(0)
  }

  /**
   * Begin a planet's last orbits. It starts whole and at rest in itself at the far point of its
   * orbit; from then on its pieces are on their own, held together only by their combined
   * gravity and kept apart by their neighbours (PlanetBody).
   */
  startPlanet(type: PlanetType, scale: PlanetScale, orbit: PlanetOrbit, rDom: number, model: PlanetModel): void {
    const { n, state, p } = this
    this.tight = null
    const a = this.spin
    const count = Math.min(model.count, n)
    let room = 0
    for (let i = 0; i < n; i++) {
      if (state[i] !== FREE) state[i] = NONE
      if (state[i] === NONE) room++
    }
    // gas left over from the last event makes way if there is not enough room for the planet
    if (room < count) state.fill(NONE)
    this.encounter = null
    this.rDom = rDom
    this.queue.length = 0
    p.r[n] = orbit.apo
    p.th[n] = Math.PI / 2
    p.ph[n] = orbit.phi0
    fromLocal(a, p, n, 0, -orbit.speed * Math.sin(orbit.inc), orbit.speed * Math.cos(orbit.inc))
    const f = restFrame(a, p, n)
    const R = scale.radius
    const body = new PlanetBody(n)
    body.radius = R
    body.mass = scale.mass
    body.piece = scale.mass / count
    body.held = count
    body.heldLayer = type.layers.map(() => 0)
    body.totalLayer = type.layers.map(() => 0)
    body.sizeMax = R * model.sizeMax
    // the model's spring is in units of G m² / R³
    body.stiff = (model.stiff * scale.mass * scale.mass) / (R * R * R)
    const layer = new Uint8Array(n)
    let k = 0
    for (let i = 0; i < n && k < count; i++) {
      if (state[i] !== NONE) continue
      releaseAt(a, f, p, i, R * model.xi[3 * k], R * model.xi[3 * k + 1], R * model.xi[3 * k + 2])
      layer[i] = model.layer[k]
      body.totalLayer[layer[i]]++
      body.size[i] = R * model.size[k]
      state[i] = BOUND
      this.wide[i] = 1
      this.heat[i] = 0
      this.burn[i] = 0
      this.base[i] = type.teff
      this.partner[i] = -1
      this.stretch[i] = 1
      this.span[i] = 0
      this.passes[i] = 0
      this.weight[i] = 1
      k++
    }
    this.planet = {
      type, scale, orbit, body, layer, total: count, laps: 0, closest: orbit.apo, lastPeri: orbit.apo, inbound: false,
      kelvin: C2 / (HEAT_CAPACITY * scale.enlarged * scale.enlarged),
      vapour: VAPOUR * scale.enlarged,
    }
    this.bodyRadius = R
    // debris is drawn a little larger than the pieces were, so that a stream of it reads as gas
    this.blob = 1.3 * model.sizeMax
    this.teff = type.teff
    this.pieces = count
    this.counts = { total: count, bound: 0, swallowed: 0, escaped: 0, returned: 0, free: 0 }
    this.phase = 'orbiting'
    this.eventTime = 0
    this.lapse = 1
    this.glow = 0
    this.flow = 0
    this.vMax = 0
    this.power = 0
    this.energy = 0
    this.centre = false
    this.tFirst = this.tMin = 0
    this.curveT = new Float32Array(0)
    this.curveRate = new Float32Array(0)
  }

  /** how hot a piece of the planet is: its surface temperature plus what the tide has added */
  private pieceTemperature(i: number): number {
    const pl = this.planet!
    return Math.min(BOIL, pl.type.teff + pl.kelvin * pl.body.warm[i])
  }

  /**
   * The longest step (M) the planet's own forces can be followed with: a fraction of the time
   * two touching pieces take to bounce (the push between pieces goes unstable, and heats the
   * planet out of nothing, at about one and a half times this). Infinity when no planet is
   * being followed.
   */
  get stepLimit(): number {
    const pl = this.planet
    if (!pl || this.phase !== 'orbiting') return Infinity
    return 0.4 / Math.sqrt((2 * pl.body.stiff) / pl.body.piece)
  }

  /** a piece has left the planet for good: from now on it is free debris */
  private strip = (i: number): void => {
    this.base[i] = this.pieceTemperature(i)
    this.partner[i] = -1
    this.stretch[i] = 1
    this.born[i] = this.eventTime
    this.state[i] = FREE
    this.passes[i] = 1
    this.own[i] = this.eventTime
    this.entered[i] = this.eventTime
    this.prevCos[i] = Math.cos(this.p.th[i])
  }

  /** the planet's own gravity, then every piece (and the centre) along its geodesic */
  private stepPlanet(dt: number, rh: number): void {
    const a = this.spin
    const { n, p, state } = this
    const pl = this.planet!
    pl.body.kick(a, p, state, pl.layer, n, n, BOUND, dt, this.strip)
    advance(a, p, n, dt)
    for (let i = 0; i < n; i++) {
      if (state[i] !== BOUND) continue
      advance(a, p, i, dt)
      if (!(p.r[i] > rh + 0.05)) {
        state[i] = NONE
        this.counts.swallowed++
      }
    }
    const r = p.r[n]
    const whole = r > rh + 0.05
    if (whole) {
      const inbound = p.pr[n] < 0
      if (pl.inbound && !inbound) pl.laps++
      if (!pl.inbound && inbound && pl.laps > 0) {
        // at its farthest: slow it a little, so that the next pass is closer (see SINK)
        const f = 1 - (SINK * r) / (2 * (r + pl.lastPeri))
        for (let i = 0; i <= n; i++) {
          if (i < n && state[i] !== BOUND) continue
          const v = toLocal(a, p.r[i], p.th[i], p.pr[i], p.pth[i], p.E[i], p.L[i])
          fromLocal(a, p, i, v.vr * f, v.vth * f, v.vph * f)
        }
        pl.lastPeri = r
      }
      pl.inbound = inbound
      if (r < pl.closest) pl.closest = r
      if (r < pl.lastPeri) pl.lastPeri = r
      const v = toLocal(a, r, p.th[n], p.pr[n], p.pth[n], p.E[n], p.L[n])
      this.vMax = Math.max(this.vMax, Math.hypot(v.vr, v.vth, v.vph))
    }
    if (!whole || pl.body.held < PLANET_GONE * pl.total) {
      // nothing left that holds together: what remains is debris like the rest
      for (let i = 0; i < n; i++) if (state[i] === BOUND) this.strip(i)
      pl.body.held = 0
      pl.body.heldLayer.fill(0)
      this.phase = 'afterglow'
      this.glow = 0
    }
  }

  /** stop everything at once (used when the page asks for a clean slate) */
  clear(): void {
    this.state.fill(NONE)
    this.queue.length = 0
    this.phase = 'idle'
    this.encounter = null
    this.planet = null
    this.tight = null
    this.power = 0
    this.energy = 0
    this.renderCount = 0
    this.counts.free = 0
    if (this.diskLive) {
      this.disk.fill(0)
      this.diskDirty = true
      this.diskLive = false
    }
  }

  /** advance by dt of dynamical time (M): the time scale the disk is animated at */
  step(dt: number): void {
    if (dt <= 0) return
    if (this.phase === 'idle') {
      this.stepDisk(dt) // what the last event left on the disk keeps cooling
      return
    }
    const a = this.spin
    const rh = horizonRadius(a)
    const enc = this.encounter!
    const { n, p, state } = this
    this.tick++
    this.lostNow = 0

    if (this.planet && this.phase === 'orbiting') this.stepPlanet(dt, rh)
    // pieces released during this step are placed where the star (already moved on) now is: they
    // are not moved again until the next step
    let released = false
    if (this.centre && (this.phase === 'approach' || this.phase === 'disruption')) {
      const prBefore = p.pr[n]
      advance(a, p, n, dt)
      // a closest approach of the star's (former) centre: one more lap
      if (this.tight && prBefore < 0 && p.pr[n] >= 0) this.tight.laps++
      if (p.r[n] < rh + 0.05 || (p.r[n] > this.rDom && p.pr[n] > 0)) this.centre = false
      else {
        const v = toLocal(a, p.r[n], p.th[n], p.pr[n], p.pth[n], p.E[n], p.L[n])
        this.vMax = Math.max(this.vMax, Math.hypot(v.vr, v.vth, v.vph))
      }
    }
    if (this.phase === 'approach') {
      if (p.r[n] < rh + 0.05) {
        // swallowed whole
        for (let i = 0; i < n; i++) if (state[i] === STAR) state[i] = NONE
        this.counts.swallowed = this.counts.total
        this.phase = 'afterglow'
      } else if (enc.kind !== 'swallow' && p.r[n] <= enc.scale.tidal && p.pr[n] < 0) {
        this.release()
        released = true
      }
    }

    // free debris: geodesic motion, the horizon, the edge of the drawn region, the disk
    const rin = iscoRadius(a, true)
    const rout = this.diskOuter
    const following =
      this.phase === 'disruption' || this.phase === 'away' || this.phase === 'fallback' || this.phase === 'orbiting' ||
      (this.planet !== null && this.phase === 'afterglow')
    // gas bound tightly enough to stay in the region is followed all the way round; the rest
    // leaves on long ellipses and is brought back when it is due
    const resident = 1 / (1.5 * this.rDom)
    let free = 0
    let firstPass = 0
    for (let i = 0; i < n; i++) {
      if (state[i] !== FREE) continue
      if (!(released && this.own[i] === 0)) {
        advance(a, p, i, dt)
        this.own[i] += dt
      }
      const r = p.r[i]
      if (!(r > rh + 0.05)) {
        state[i] = NONE
        this.counts.swallowed++
        continue
      }
      const E = p.E[i]
      const bind = 1 - E * E
      if (r > this.rDom && p.pr[i] > 0 && bind < resident) {
        if (E >= 1) {
          state[i] = NONE
          this.counts.escaped++
        } else if (following) {
          state[i] = QUEUED
          this.queue.push(i)
        } else state[i] = NONE // back in months: after the part of the event that is followed
        continue
      }
      free++
      if (!this.passes[i]) firstPass++
      const c = Math.cos(p.th[i])
      if (this.passes[i] && r > rin && r < rout) this.diskDrag(i, c, dt, rin, rout)
      this.prevCos[i] = c
      // (On a tight orbit the fresh stream, far denser than the disk, ploughs through it unhindered;
      // only gas that has run into itself and settled is slowed by the disk and by turbulence.)
      if (this.tight && !this.passes[i] && this.burn[i] > SETTLED) this.passes[i] = 1
      if (state[i] === FREE && (this.tight ? this.burn[i] > SETTLED : bind >= resident) && r > rin) {
        // settled gas: turbulence carries its angular momentum away and it sinks toward the hole;
        // the orbital energy it gives up is what makes an accretion flow shine (inside the last
        // stable orbit there is nothing to hold it up: it drops in freely, giving up no more)
        // (the disk's drag may have changed the orbit just above: start from the energy it left)
        const k = (VISC * dt) / (r * Math.sqrt(r))
        const E1 = p.E[i]
        const v = toLocal(a, r, p.th[i], p.pr[i], p.pth[i], E1, p.L[i])
        fromLocal(a, p, i, v.vr * (1 - k), v.vth * (1 - k), v.vph * (1 - k))
        if (E1 > p.E[i]) {
          this.heat[i] += E1 - p.E[i]
          this.burn[i] += E1 - p.E[i]
          this.lostNow += this.weight[i] * (E1 - p.E[i])
        }
      }
      // hot gas radiates its heat away in a fraction of an orbit
      if (this.heat[i] > 0) this.heat[i] *= Math.exp(-dt / (0.6 * r * Math.sqrt(r)))
    }
    this.counts.free = free
    // (not in the step the star comes apart: its pieces are still at rest relative to one another)
    if (free > 1 && !released && (this.tick & 1) === 0) this.collide(2 * dt)
    this.flyQueued(2.5)
    this.stepDisk(dt)

    // the calendar
    const before = this.eventTime
    if (this.tight && this.phase === 'disruption') {
      // nothing leaves for long: the calendar runs at watching speed until the gas is gone
      this.eventTime += dt
      this.lapse = 1
      if (free <= 0.03 * this.counts.total && this.queue.length === 0) this.phase = 'afterglow'
    } else if (this.phase === 'disruption') {
      this.eventTime += dt
      this.lapse = 1
      const crossing = 0.95 * Math.pow(this.rDom, 1.5)
      if (this.queue.length === 0 && (firstPass <= 0.01 * this.counts.total || this.eventTime > 4 * crossing)) {
        let first = Infinity
        for (let i = 0; i < n; i++) if (state[i] === AWAY && this.due[i] < first) first = this.due[i]
        if (first === Infinity) this.phase = 'afterglow'
        else {
          this.tFirst = first
          this.lapseRate = Math.log(Math.max(first / this.eventTime, 1.0001)) / WAIT
          this.phase = 'away'
        }
      }
    } else if (this.phase === 'away') {
      this.lapse = Math.max(1, this.eventTime * this.lapseRate)
      this.eventTime *= Math.exp(this.lapseRate * dt)
      if (this.eventTime >= this.tFirst) this.phase = 'fallback'
    } else if (this.phase === 'fallback') {
      this.lapse = Math.max(1, this.eventTime / LAPSE)
      this.eventTime += dt * this.lapse
      if (this.eventTime > T_END * this.tMin) {
        for (let i = 0; i < n; i++) if (state[i] === AWAY || state[i] === QUEUED) state[i] = NONE
        this.queue.length = 0
        this.phase = 'afterglow'
      }
    } else if (this.phase === 'orbiting') {
      this.lapse = 1
      this.eventTime += dt
    } else if (this.phase === 'afterglow') {
      this.lapse = 1
      this.glow += dt
      if (this.planet) this.eventTime += dt
    }
    // how fast orbital energy is being turned into heat, as a share of the body's rest energy
    const share = this.lostNow / Math.max(this.pieces, 1)
    this.energy += share
    this.power += (share / dt - this.power) * Math.min(1, dt / 25)
    if (this.phase === 'fallback' || this.phase === 'away' || this.planet) {
      const T = this.eventTime
      let arrived = 0
      for (let i = 0; i < n; i++) if (state[i] === AWAY && this.due[i] <= T) arrived++
      this.flow += (arrived / dt - this.flow) * Math.min(1, dt / 4)
      const span = 1 / Math.max(this.flow, 0.5)
      for (let i = 0; i < n; i++) {
        if (state[i] !== AWAY || this.due[i] > T) continue
        state[i] = FREE
        this.span[i] = span
        // It was due at some moment during this step, not at its end: let it move in from the
        // edge for the time it has had since. Otherwise all the pieces of one step would start
        // side by side and the stream would show as a row of slices. (A later pass, brought back
        // at once, is given a random moment of the step.)
        const late = T - this.due[i]
        const had = T > before && late < T - before ? late / (T - before) : this.rnd()
        if (had > 0) advance(a, p, i, had * dt)
        this.prevCos[i] = Math.cos(p.th[i])
        const k = this.passes[i]
        if (this.planet) {
          // no time-lapse here: a piece that went round the far part of its orbit simply comes back
        } else if (!k) {
          this.counts.returned++
          this.weight[i] = Math.min(1, this.tFirst / T)
        } else {
          // a later pass, shown as soon as the piece has left rather than a whole orbit later:
          // reweighted so that the mix of first and later passes on screen is the true one
          this.weight[i] *= Math.pow((k + 1) / k, 2 / 3) * Math.pow(this.entered[i] / T, 5 / 3)
        }
        this.entered[i] = T
        this.own[i] = this.due[i]
        if (k < 255) this.passes[i]++
      }
    }
    if (this.phase === 'afterglow') {
      if (this.glow > (this.planet ? PLANET_GLOW_MAX : GLOW_MAX)) this.clear()
      else if (free === 0 && this.queue.length === 0) this.phase = 'idle'
    }
  }

  /** the moment of disruption: every piece of the star becomes a free particle */
  private release(): void {
    const { n, p, state } = this
    const enc = this.encounter!
    const a = this.spin
    const f = restFrame(a, p, n)
    const R = enc.scale.radius
    let bound = 0
    let eMax = 0
    const periods: number[] = []
    for (let i = 0; i < n; i++) {
      if (state[i] !== STAR) continue
      releaseAt(a, f, p, i, R * this.xi[3 * i], R * this.xi[3 * i + 1], R * this.xi[3 * i + 2])
      state[i] = FREE
      this.own[i] = 0
      this.prevCos[i] = Math.cos(p.th[i])
      if (p.E[i] < 1) {
        bound++
        // Kepler's third law with the relativistic energy: a = M/(1 − E²), period 2π a^(3/2)
        periods.push(2 * Math.PI * Math.pow(1 - p.E[i] * p.E[i], -1.5))
      } else if (p.E[i] - 1 > eMax) eMax = p.E[i] - 1
    }
    this.counts.bound = bound
    this.eMax = eMax
    this.eventTime = 0
    this.phase = 'disruption'
    this.releasedAt = this.tick
    // (the fall-back curve belongs to the far-orbit story; on a tight orbit nothing is away)
    if (periods.length > 8 && !this.tight) {
      periods.sort((x, y) => x - y)
      this.tMin = periods[Math.floor(periods.length * 0.005)]
      // fall-back rate: debris per unit time, in bins evenly spaced in log t
      const bins = 44
      const lo = Math.log(this.tMin * 0.7)
      const hi = Math.log(this.tMin * 40)
      const t = new Float32Array(bins)
      const rate = new Float32Array(bins)
      for (const P of periods) {
        const b = Math.floor(((Math.log(P) - lo) / (hi - lo)) * bins)
        if (b >= 0 && b < bins) rate[b]++
      }
      for (let b = 0; b < bins; b++) {
        const t0 = Math.exp(lo + ((hi - lo) * b) / bins)
        const t1 = Math.exp(lo + ((hi - lo) * (b + 1)) / bins)
        t[b] = Math.sqrt(t0 * t1)
        rate[b] /= this.counts.total * (t1 - t0)
      }
      this.curveT = t
      this.curveRate = rate
    }
  }

  /**
   * Fly particles that left the drawn region round the far part of their orbit, within a time
   * budget per frame. Each comes back to the edge with its return time known.
   */
  private flyQueued(budgetMs: number): void {
    if (!this.queue.length) return
    const a = this.spin
    const { p, state } = this
    const t0 = performance.now()
    const cap = Math.max(this.tMin, 1) * T_END * 1.2
    while (this.queue.length) {
      const i = this.queue.pop()!
      if (state[i] !== QUEUED) continue
      const period = 2 * Math.PI * Math.pow(Math.max(1 - p.E[i] * p.E[i], 1e-12), -1.5)
      if ((this.tMin > 0 && period > cap) || (this.planet && period > PLANET_GLOW_MAX)) {
        state[i] = NONE // comes back later than the event is followed
        if (this.planet) this.counts.escaped++
      } else {
        let elapsed = 0
        let ok = false
        for (let k = 0; k < 6000; k++) {
          const h = 2 * safeStep(p.r[i], p.th[i])
          const r0 = p.r[i], th0 = p.th[i], ph0 = p.ph[i], pr0 = p.pr[i], pth0 = p.pth[i]
          rk4Step(a, p, i, h)
          if (p.r[i] <= this.rDom && p.pr[i] < 0) {
            // Came back inside during this step: redo it with the step that lands exactly on the
            // edge, so that every piece reappears at the same place, in the order it is due.
            let lo = 0
            let hi = h
            for (let q = 0; q < 12; q++) {
              const mid = 0.5 * (lo + hi)
              p.r[i] = r0
              p.th[i] = th0
              p.ph[i] = ph0
              p.pr[i] = pr0
              p.pth[i] = pth0
              rk4Step(a, p, i, mid)
              if (p.r[i] <= this.rDom && p.pr[i] < 0) hi = mid
              else lo = mid
            }
            elapsed += 0.5 * (lo + hi)
            ok = true
            break
          }
          elapsed += h
        }
        if (ok) {
          state[i] = AWAY
          this.due[i] = this.own[i] + elapsed
        } else state[i] = NONE
      }
      if (performance.now() - t0 > budgetMs) break
    }
  }

  /** how much gas the disk has at radius r, relative to its middle (the profile the shader draws) */
  private diskProfile(r: number, rin: number, rout: number): number {
    const s = (e0: number, e1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
      return t * t * (3 - 2 * t)
    }
    return s(rin, rin * 1.12, r) * (1 - s(0.62 * rout, rout, r))
  }

  /**
   * Debris passing through the disk shares momentum with the gas it sweeps up: its velocity
   * relaxes toward the disk's circular motion, faster for slow, grazing or thinned-out debris,
   * and the kinetic energy it loses (measured in the disk's frame) heats it.
   */
  private diskDrag(i: number, c: number, dt: number, rin: number, rout: number): void {
    const inside = Math.abs(c) < SLAB
    if (!inside && c * this.prevCos[i] >= 0) return
    const a = this.spin
    const { p } = this
    const r = p.r[i]
    const v = toLocal(a, r, p.th[i], p.pr[i], p.pth[i], p.E[i], p.L[i])
    const vK = keplerLocalSpeed(a, r)
    const dph = v.vph - vK
    const rel = Math.hypot(v.vr, v.vth, dph)
    // time spent inside the slab during this step
    const tau = inside ? dt : Math.min(dt, (2 * SLAB * r) / Math.max(Math.abs(v.vth), 1e-3))
    // gas swept up along the way, relative to the debris's own column
    const swept = (DRAG / Math.max(this.weight[i], 0.02)) * ((rel * tau) / (2 * SLAB * r)) * this.diskProfile(r, rin, rout)
    const f = 1 - Math.exp(-swept)
    if (f <= 0) return
    const k = 1 - f
    const lost = 0.5 * rel * rel * (1 - k * k)
    this.heat[i] += lost
    this.burn[i] += lost
    // the gas it ran into is shocked just as much: a hot patch on the disk
    this.heatDisk(r, p.ph[i], this.weight[i] * lost)
    const E = p.E[i]
    fromLocal(a, p, i, v.vr * k, v.vth * k, vK + dph * k)
    // what it gave up, as energy counted far from the hole
    this.lostNow += this.weight[i] * (E - p.E[i])
  }

  private heatDisk(r: number, ph: number, amount: number): void {
    const fu = ((Math.log(r) - DISK_LN0) / (DISK_LN1 - DISK_LN0)) * (DISK_NR - 1)
    if (!(fu >= 0 && fu <= DISK_NR - 1)) return
    const { disk, diskPhase } = this
    const iu = Math.min(Math.floor(fu), DISK_NR - 2)
    const wu = fu - iu
    const q = (amount * DISK_NR * DISK_NPHI) / this.n
    for (let j = 0; j < 2; j++) {
      const row = iu + j
      // each ring keeps its own heat in a frame turning with it
      const turn = (ph - diskPhase[row]) / (2 * Math.PI)
      const fv = (turn - Math.floor(turn)) * DISK_NPHI - 0.5
      const iv = Math.floor(fv)
      const wv = fv - iv
      const wr = j ? wu : 1 - wu
      disk[row * DISK_NPHI + ((iv + DISK_NPHI) % DISK_NPHI)] += q * wr * (1 - wv)
      disk[row * DISK_NPHI + ((iv + 1) % DISK_NPHI)] += q * wr * wv
    }
    this.diskLive = true
  }

  /** heated patches of the disk are carried round by its rotation and cool */
  private stepDisk(dt: number): void {
    if (!this.diskLive) return
    const a = this.spin
    const { disk, diskPhase } = this
    let peak = 0
    for (let row = 0; row < DISK_NR; row++) {
      const r = Math.exp(DISK_LN0 + ((DISK_LN1 - DISK_LN0) * row) / (DISK_NR - 1))
      const om = 1 / (r * Math.sqrt(r) + a)
      diskPhase[row] = (diskPhase[row] + om * dt) % (2 * Math.PI)
      const keep = Math.exp(-DISK_ALPHA * om * dt)
      const o = row * DISK_NPHI
      for (let c = 0; c < DISK_NPHI; c++) {
        const v = (disk[o + c] *= keep)
        if (v > peak) peak = v
      }
    }
    this.diskDirty = true
    if (peak < 2e-3) {
      disk.fill(0)
      this.diskLive = false
    }
  }

  private cellOf = new Map<number, number>()
  private cellSum = new Float64Array(0)
  private vx = new Float64Array(0)
  private vy = new Float64Array(0)
  private vz = new Float64Array(0)
  private cellId = new Int32Array(0)

  /**
   * Gas streams cannot pass through each other. Space is cut into cells; where the particles in
   * a cell move with very different velocities (crossing streams, not the gentle shear inside
   * one stream) they are pulled toward the cell's mean velocity. Momentum is conserved, the
   * kinetic energy of the relative motion turns into heat.
   */
  collide(dt: number): void {
    const a = this.spin
    const { n, p, state, weight } = this
    if (this.vx.length < n) {
      this.vx = new Float64Array(n)
      this.vy = new Float64Array(n)
      this.vz = new Float64Array(n)
      this.cellId = new Int32Array(n)
    }
    const { vx, vy, vz, cellId, cellOf } = this
    const hc = Math.max(0.75, this.rDom / 40)
    // inside the last stable orbit gas drops in within a fraction of a turn: no time to shock
    const rin = iscoRadius(a, true)
    cellOf.clear()
    let cells = 0
    let sum = this.cellSum
    for (let i = 0; i < n; i++) {
      cellId[i] = -1
      if (state[i] !== FREE || p.r[i] < rin) continue
      const r = p.r[i], th = p.th[i], ph = p.ph[i]
      const sn = Math.sin(th), cs = Math.cos(th), cp = Math.cos(ph), sp = Math.sin(ph)
      const v = toLocal(a, r, th, p.pr[i], p.pth[i], p.E[i], p.L[i])
      // local velocity in Cartesian components
      vx[i] = v.vr * sn * cp + v.vth * cs * cp - v.vph * sp
      vy[i] = v.vr * sn * sp + v.vth * cs * sp + v.vph * cp
      vz[i] = v.vr * cs - v.vth * sn
      const ix = Math.floor((r * sn * cp) / hc) + 512
      const iy = Math.floor((r * sn * sp) / hc) + 512
      const iz = Math.floor((r * cs) / hc) + 512
      const key = (ix * 1024 + iy) * 1024 + iz
      let c = cellOf.get(key)
      if (c === undefined) {
        c = cells++
        cellOf.set(key, c)
        if (sum.length < 6 * cells) {
          const grown = new Float64Array(Math.max(1536, 12 * cells))
          grown.set(sum)
          sum = this.cellSum = grown
        }
        sum.fill(0, 6 * c, 6 * c + 6)
      }
      cellId[i] = c
      const w = weight[i]
      const q = 6 * c
      sum[q]++
      sum[q + 1] += w
      sum[q + 2] += w * vx[i]
      sum[q + 3] += w * vy[i]
      sum[q + 4] += w * vz[i]
      sum[q + 5] += w * (vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i])
    }
    for (let i = 0; i < n; i++) {
      if (state[i] !== FREE || cellId[i] < 0) continue
      const q = 6 * cellId[i]
      if (sum[q] < 2) continue
      const ws = sum[q + 1]
      const mx = sum[q + 2] / ws, my = sum[q + 3] / ws, mz = sum[q + 4] / ws
      const var_ = sum[q + 5] / ws - (mx * mx + my * my + mz * mz)
      const r = p.r[i]
      if (var_ * r < SHOCK * SHOCK) continue
      const f = 1 - Math.exp((-1.5 * Math.sqrt(var_) * dt) / hc)
      const dx = vx[i] - mx, dy = vy[i] - my, dz = vz[i] - mz
      const k = 1 - f
      const lost = 0.5 * (dx * dx + dy * dy + dz * dz) * (1 - k * k)
      this.heat[i] += lost
      this.burn[i] += lost
      const nx = mx + dx * k, ny = my + dy * k, nz = mz + dz * k
      const th = p.th[i], ph = p.ph[i]
      const sn = Math.sin(th), cs = Math.cos(th), cp = Math.cos(ph), sp = Math.sin(ph)
      const E = p.E[i]
      fromLocal(a, p, i, nx * sn * cp + ny * sn * sp + nz * cs, nx * cs * cp + ny * cs * sp - nz * sn, -nx * sp + ny * cp)
      this.lostNow += weight[i] * (E - p.E[i])
    }
  }

  /**
   * Pair each free piece with a neighbour along the stream and measure how far the pair has been
   * pulled apart since (see streamTemperature). A piece whose neighbour has gone (swallowed, flown
   * away, on another pass) is paired again, keeping its stretch.
   */
  private pairStream(): void {
    const { n, p, state, partner, pairD0, stretch, passes, cx, cy, cz } = this
    let free = 0
    let lost = 0
    for (let i = 0; i < n; i++) {
      if (state[i] !== FREE) continue
      const r = p.r[i], sn = Math.sin(p.th[i])
      cx[i] = r * sn * Math.cos(p.ph[i])
      cy[i] = r * sn * Math.sin(p.ph[i])
      cz[i] = r * Math.cos(p.th[i])
      free++
      const j = partner[i]
      if (j < 0 || state[j] !== FREE || passes[j] !== passes[i]) {
        partner[i] = -1
        lost++
      }
    }
    if (free < 2 || this.tick - this.releasedAt < 3) return
    this.pairAt++
    if (lost > 0.02 * free || this.pairAt > 15) {
      this.pairAt = 0
      const { next } = this
      const list = this.sortedByEnergy(free)
      const step = Math.max(1, Math.round((PAIR_STEP * list.length) / 1000))
      for (let q = 0; q < list.length; q++) {
        const i = list[q]
        next[i] = -1
        for (let w = q + 1; w < list.length && w < q + 4; w++) {
          if (passes[list[w]] === passes[i]) {
            next[i] = list[w]
            break
          }
        }
        if (partner[i] >= 0) continue
        let w = q + step < list.length ? q + step : q - step
        while (w >= 0 && w < list.length && passes[list[w]] !== passes[i]) w += w > q ? 1 : -1
        if (w < 0 || w >= list.length) continue
        const j = list[w]
        partner[i] = j
        const d = Math.hypot(cx[j] - cx[i], cy[j] - cy[i], cz[j] - cz[i])
        pairD0[i] = Math.max(d, 1e-6) / Math.max(stretch[i], 1e-3)
      }
    }
    for (let i = 0; i < n; i++) {
      const j = partner[i]
      if (state[i] !== FREE || j < 0) continue
      const d = Math.hypot(cx[j] - cx[i], cy[j] - cy[i], cz[j] - cz[i])
      // smoothed, so that the colour of a piece does not flicker as its neighbour moves about it
      stretch[i] += (d / pairD0[i] - stretch[i]) * 0.25
    }
  }

  /**
   * The free pieces in order of orbital energy. Neighbours are all that is needed, so a counting
   * sort on a fine grid of energies does (a few times faster than a full sort of thousands).
   */
  private sortedByEnergy(free: number): Int32Array {
    const { n, p, state } = this
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < n; i++) {
      if (state[i] !== FREE) continue
      const E = p.E[i]
      if (E < lo) lo = E
      if (E > hi) hi = E
    }
    const B = Math.max(16, 4 * free)
    const k = hi > lo ? (B - 1) / (hi - lo) : 0
    const count = new Int32Array(B + 1)
    for (let i = 0; i < n; i++) if (state[i] === FREE) count[((p.E[i] - lo) * k) | 0]++
    for (let b = 0, sum = 0; b <= B; b++) {
      const c = count[b]
      count[b] = sum
      sum += c
    }
    const list = new Int32Array(free)
    for (let i = 0; i < n; i++) if (state[i] === FREE) list[count[((p.E[i] - lo) * k) | 0]++] = i
    return list
  }

  /** the stretch of the stream at a free piece since it was paired (1 when it has no neighbour yet) */
  stretchOf(i: number): number {
    return this.stretch[i]
  }

  /**
   * Write what should be drawn into `render`. The intact star is laid out round its centre in
   * its own rest frame (so it appears slightly flattened along its motion, as relativity says).
   */
  collect(): number {
    const { n, p, state, render } = this
    if (this.phase === 'idle') return (this.renderCount = 0)
    const a = this.spin
    const R = this.bodyRadius
    const size = this.blob * R
    // each particle carries an equal share of the body's light: surface brightness × area / N
    const pl = this.planet
    const share = ((Math.PI * R * R) / this.pieces) * (pl ? PLANET_THIN : 1)
    const teff = this.teff
    let k = 0
    let M: number[] | null = null
    let cx = 0, cy = 0, cz = 0
    if (this.phase === 'approach' && this.encounter) {
      const f = restFrame(a, p, n)
      // offsets at equal coordinate time: e_a^i − (u^i/u^t) e_a^t
      M = []
      for (let i = 1; i <= 3; i++) for (let b = 0; b < 3; b++) M.push(f.e[b][i] - (f.u[i] / f.u[0]) * f.e[b][0])
      cx = f.x[1]
      cy = f.x[2]
      cz = f.x[3]
    }
    const edge = this.rDom
    const starStride = Math.max(1, Math.round(this.pieces / 1500))
    this.pairStream()
    const { next, cx: X, cy: Y, cz: Z } = this
    for (let i = 0; i < n; i++) {
      const s = state[i]
      if (s !== STAR && s !== FREE && s !== BOUND) continue
      const o = k * DEBRIS_STRIDE
      // by default the gas is drawn round the piece itself; a free piece is also drawn out toward its neighbour
      render[o + 11] = -1
      render[o + 14] = i
      if (s === BOUND) {
        // a piece of the planet: where it is, moving as it moves
        render[o] = p.r[i]
        render[o + 1] = p.th[i]
        render[o + 2] = p.ph[i]
        render[o + 3] = p.pr[i]
        render[o + 4] = p.pth[i]
        render[o + 5] = p.E[i]
        render[o + 6] = p.L[i]
        render[o + 7] = share
        render[o + 8] = this.pieceTemperature(i)
        render[o + 9] = 1.2 * pl!.body.size[i]
        render[o + 10] = 0
      } else if (s === STAR) {
        if (!M) continue
        // The intact star is opaque: a fair sample of about 1500 of its pieces, each carrying the
        // light of the ones left out, shows it just as well and spares the GPU drawing thousands
        // of blobs on top of one another
        if (i % starStride !== 0) continue
        const x1 = R * this.xi[3 * i], x2 = R * this.xi[3 * i + 1], x3 = R * this.xi[3 * i + 2]
        const x = cx + M[0] * x1 + M[1] * x2 + M[2] * x3
        const y = cy + M[3] * x1 + M[4] * x2 + M[5] * x3
        const z = cz + M[6] * x1 + M[7] * x2 + M[8] * x3
        const r = Math.hypot(x, y, z)
        render[o] = r
        render[o + 1] = Math.acos(z / r)
        render[o + 2] = Math.atan2(y, x)
        render[o + 3] = p.pr[n]
        render[o + 4] = p.pth[n]
        render[o + 5] = p.E[n]
        render[o + 6] = p.L[n]
        render[o + 7] = share * starStride
        render[o + 8] = teff
        render[o + 9] = size
        render[o + 10] = 0
      } else {
        const r = p.r[i]
        const h = Math.min(this.heat[i], 0.25)
        // fade in and out at the edge of the drawn region
        const fade = Math.max(0, Math.min(1, (edge - r) / (0.12 * edge)))
        // Size: cold debris keeps the width of the star (wider for gas from its thin outer layers,
        // so that the edge of the stream is soft instead of grainy); gas that has been shocked
        // puffs up, to a thickness set by how much heat it was given compared with its orbital
        // energy. A piece of the returning stream also stands for the stretch of stream up to the
        // next piece, a time `span` behind it: it is drawn that long along its motion.
        let blob = size * this.wide[i]
        // (On a tight orbit the gas goes on circling where it was shocked, so it is the heat it holds
        // now that sets its thickness: once it has radiated that away it settles into a thin ring.)
        const puff = Math.min(0.3, Math.sqrt((this.tight ? this.heat[i] : this.burn[i]) * r))
        blob = Math.min(Math.max(0.12, blob), blob + 0.25 * r * puff)
        // gas boiled off a planet spreads at its speed of sound
        if (pl) blob = Math.min(PUFF_MAX, Math.max(blob, size + pl.vapour * (this.eventTime - this.born[i])))
        // a star's stream is only about as wide as the star, a pixel or two at this scale: it is
        // drawn wider so that it can be seen (its light is spread out with it, not added to)
        else blob = Math.max(blob, STREAM_SHOWN)
        // shocked gas of a star on a tight orbit, held up by trapped light. The gas is opaque, so a
        // blob shows out to two or three times its width: a third of the ring's height keeps the
        // visible edge at about that height (set, not worked out from a pressure equation: see
        // `trapped`), and no single blob is drawn wider than 1 M.
        if (this.tight && this.burn[i] > SETTLED) blob = Math.max(blob, Math.min(1, (TRAPPED_HEIGHT / 3) * r * this.trapped))
        render[o] = r
        render[o + 1] = p.th[i]
        render[o + 2] = p.ph[i]
        render[o + 3] = p.pr[i]
        render[o + 4] = p.pth[i]
        render[o + 5] = p.E[i]
        render[o + 6] = p.L[i]
        render[o + 7] = share * fade * this.weight[i]
        // heat is radiated as a hotter blackbody (the flux it adds, ∝ T⁴, is the heat held divided
        // by the cooling time), on top of the gas's own temperature after stretching or squeezing
        const t0 = streamTemperature(this.base[i], this.stretch[i])
        render[o + 8] = Math.min(12000, Math.pow(t0 ** 4 + (GLOW * h * 41.57) / (r * Math.sqrt(r)), 0.25))
        render[o + 9] = blob
        render[o + 10] = this.span[i]
        const j = next[i]
        if (j >= 0 && state[j] === FREE) {
          // only bridge to a neighbour that is still close by: a stream, not a jump across the picture
          const d = Math.hypot(X[j] - X[i], Y[j] - Y[i], Z[j] - Z[i])
          // (and never across a large part of the orbit: a straight line between two points on
          // either side of the hole would cut through it)
          if (d < Math.min(Math.max(0.8, 8 * blob), 0.3 * r)) {
            render[o + 11] = p.r[j]
            render[o + 12] = p.th[j]
            render[o + 13] = p.ph[j]
          }
        }
      }
      k++
    }
    return (this.renderCount = k)
  }
}

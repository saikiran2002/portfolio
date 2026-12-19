/**
 * Decides when something comes by, what it is and on what orbit, and keeps the event engine
 * running. Visitors arrive at random, about one every minute or two of watching, stars and
 * planets in turn; one can also be sent on request. What can happen depends on the mass of the
 * hole:
 *
 *  - around a million to a hundred million Suns, a Sun-like star is torn apart outside the horizon;
 *  - a hole as heavy as M87* has such gentle tides at its horizon that the star goes in whole;
 *  - a hole of a few Suns is far smaller than any star, so there is nothing to show at this scale;
 *  - a rocky planet is denser than a star and has to come closer: it can be peeled apart slowly
 *    only by holes of a few million to about twenty million Suns.
 *
 * A star is shown on a tight orbit (tightStar.ts: one unbroken take, every bit of its gas followed
 * until it is in the hole) whenever its type fits the picture round this hole. Only a star type
 * that does not fit, picked by name, comes in from far away, true to size, with its months-long
 * fall-back shown as a time-lapse.
 */
import { TdeEngine, type TdeCounts, type TdePhase } from './engine'
import { planetObstacle, planPlanet, PLANET_HOLE_SUNS, PLANET_TYPES, type PlanetOrbit, type PlanetScale, type PlanetType } from './planet'
import { PlanetBuilder } from './planetBody'
import { drawEncounter, makeRandom, pickStar, starScale, STAR_TYPES, type Encounter, type EncounterKind, type StarType } from './star'
import { planTight, tightObstacle } from './tightStar'

/** mass assumed for the star's size when the page is in pure geometric units (Sagittarius A*) */
export const DEFAULT_HOLE_SUNS = 4.3e6
/** a planet's lap is shown in about this many seconds at the page's standard disk time scale */
const LAP_SECONDS = 15
const STANDARD_SPEED = 6

export interface TdeStatus {
  body: 'star'
  phase: TdePhase
  kind: EncounterKind
  star: StarType
  /** all lengths in M */
  radius: number
  tidal: number
  pericenter: number | null
  beta: number | null
  /** time since the disruption (M) and how fast that clock runs compared with the motion shown */
  eventTime: number
  lapse: number
  tMin: number
  counts: TdeCounts
  vMax: number
  curveT: Float32Array
  curveRate: Float32Array
  /** set for a star on a tight orbit: how many times enlarged it is drawn, laps so far, the time-lapse rate */
  tight: { enlarged: number; laps: number; rate: number; holeSuns: number } | null
  /** fraction of the body's rest energy m c² turned into heat: per M of time now, and in all */
  power: number
  energy: number
}

export interface PlanetStatus {
  body: 'planet'
  phase: TdePhase
  type: PlanetType
  scale: PlanetScale
  orbit: PlanetOrbit
  /** hole mass the sizes are for, in Suns */
  holeSuns: number
  /** where its centre is now and the closest it has come, M (distance null once it is gone) */
  distance: number | null
  closest: number
  laps: number
  /** share of the planet still together, in all and for each layer */
  whole: number
  layers: number[]
  /** shares of the planet now orbiting as debris, and swallowed */
  loose: number
  swallowed: number
  /** time since it was first seen (M) and how much faster than the disk it is shown */
  eventTime: number
  rate: number
  /** fraction of the planet's rest energy m c² turned into heat: per M of time now, and in all */
  power: number
  energy: number
  vMax: number
}

export type EventStatus = TdeStatus | PlanetStatus

export class TdeDirector {
  readonly engine: TdeEngine
  /** visitors arrive by themselves */
  auto = true
  /** what to send: 'random' (stars and planets in turn), 'planet', or the id of a star type */
  choice = 'random'
  /** how much faster than the disk the event runs: a steady time-lapse while a planet is followed, else 1 */
  rate = 1
  private wait: number
  private manual: 'star' | 'planet' | 'any' | null = null
  private spin = -1
  private suns: number | null | undefined = undefined
  private builder: PlanetBuilder
  private planetNext = false
  private holeSuns = PLANET_HOLE_SUNS

  constructor(light: boolean, firstWait = 9 + 6 * Math.random()) {
    this.engine = new TdeEngine(light ? 4000 : 14000)
    this.builder = new PlanetBuilder(PLANET_TYPES[0], light ? 1600 : 4000, makeRandom((Math.random() * 2 ** 31) | 0))
    this.wait = firstWait
  }

  /** why no star can be shown for a hole of this mass, or null if one can */
  static obstacle(suns: number | null): string | null {
    const scale = starScale(STAR_TYPES[0], suns ?? DEFAULT_HOLE_SUNS)
    if (scale.radius > 0.5) return 'A star is far bigger than a hole this light (the hole would be a speck inside it), so there is nothing to show at this scale. Pick a heavier hole.'
    return null
  }

  /** the same for a planet */
  static planetObstacle(spin: number, suns: number | null): string | null {
    return planetObstacle(spin, suns ?? PLANET_HOLE_SUNS)
  }

  /** ask for a visitor as soon as the hole is free: a star, a planet, or whatever `choice` says */
  send(what: 'star' | 'planet' | 'any' = 'any'): void {
    this.manual = what
  }

  /**
   * Once a frame. dt is real seconds, speed the simulated M per second, distance the camera's
   * radius. Changing the hole (spin or mass) ends an event in progress: it was computed for
   * another spacetime.
   */
  update(dt: number, spin: number, suns: number | null, distance: number, diskOuter: number, speed: number): void {
    const e = this.engine
    if (spin !== this.spin || suns !== this.suns) {
      if (this.spin >= 0) e.clear()
      this.spin = spin
      this.suns = suns
    }
    e.spin = spin
    e.diskOuter = diskOuter
    // the planet model settles in the background, a few milliseconds at a time (more once a
    // planet has been asked for and is waiting for it)
    if (!this.builder.done && (!e.busy || this.manual === 'planet')) this.builder.work(this.manual === 'planet' ? 12 : 3)
    if (!e.busy && dt > 0) {
      if (this.auto) this.wait -= dt
      if (this.manual || (this.auto && this.wait <= 0)) this.begin(spin, suns, distance)
    }
    // A planet's lap takes minutes at the disk's usual pace, so its event is shown as a steady
    // time-lapse: one rate, fixed when it arrives, from start to end. The disk keeps its own pace
    // throughout (no speeding up and slowing down of the whole picture).
    if (!(e.planet || e.tight) || e.phase === 'idle') this.rate = 1
    // a star on a tight orbit: is its light held at the Eddington limit? (sets the ring's thickness)
    if (e.tight && e.encounter) {
      const ratio = starWatts(Math.max(e.power, 0), e.encounter.star, this.holeSuns) / eddingtonWatts(this.holeSuns)
      e.trapped += (Math.min(1, ratio) - e.trapped) * Math.min(1, 2 * dt)
    } else e.trapped = 0
    // short steps, so that the moment of disruption, the collisions and the forces inside a
    // planet are resolved at any speed (if that would take too many, time runs slower instead)
    const own = e.stepLimit
    const limit = own === Infinity ? 0.25 : Math.min(0.5, own)
    const steps = Math.max(1, Math.min(8, Math.ceil((dt * speed * this.rate) / limit)))
    const sim = Math.min(dt * speed * this.rate, steps * limit * (e.planet ? 1 : 6))
    for (let k = 0; k < steps; k++) e.step(sim / steps)
  }

  private begin(spin: number, suns: number | null, distance: number): void {
    const e = this.engine
    // the region followed in detail: a little inside the camera's own radius
    const rDom = Math.max(20, Math.min(40, 0.9 * distance))
    const wanted = this.manual && this.manual !== 'any' ? this.manual : this.choice === 'planet' ? 'planet' : this.choice === 'random' ? 'any' : 'star'
    const starOk = TdeDirector.obstacle(suns) === null
    const holeSuns = suns ?? PLANET_HOLE_SUNS
    const planetOk = planetObstacle(spin, holeSuns) === null
    let planet = wanted === 'planet' || (wanted === 'any' && (this.planetNext || !starOk))
    if (planet && !planetOk) planet = false
    if (planet && !this.builder.done) {
      // not settled yet: a requested planet waits for it, otherwise a star goes first
      if (wanted === 'planet' || !starOk) return
      planet = false
    }
    if (!planet && (!starOk || wanted === 'planet')) {
      this.manual = null
      this.wait = 15 + 30 * Math.random()
      return
    }
    if (planet) {
      const plan = planPlanet(spin, holeSuns, rDom, Math.random)
      if (plan) {
        e.startPlanet(plan.type, plan.scale, plan.orbit, plan.rDom, this.builder.model!)
        this.holeSuns = holeSuns
        this.rate = Math.max(1, Math.min(8, plan.orbit.period / (LAP_SECONDS * STANDARD_SPEED)))
        if (wanted === 'any') this.planetNext = false
      }
    } else {
      const starSuns = suns ?? DEFAULT_HOLE_SUNS
      const named = STAR_TYPES.find((t) => t.id === this.choice)
      // a star type named in the controls is shown as it is; otherwise one that fits a tight orbit
      const fits = STAR_TYPES.filter((t) => tightObstacle(t, spin, starSuns) === null)
      const star = named ?? (fits.length ? pickStar(Math.random, fits) : pickStar(Math.random))
      const plan = tightObstacle(star, spin, starSuns) === null ? planTight(spin, star, starSuns, Math.random) : null
      if (plan) {
        const drawn = drawEncounter(spin, starSuns, Math.random, star)
        const enc: Encounter = {
          ...drawn,
          kind: 'disrupt',
          scale: { ...drawn.scale, radius: plan.scale.radius },
          pericenter: plan.orbit.peri,
          beta: plan.scale.tidal / plan.orbit.peri,
        }
        e.start(enc, plan.rDom, plan)
        this.holeSuns = starSuns
        this.rate = Math.max(1, Math.min(8, plan.orbit.period / (LAP_SECONDS * STANDARD_SPEED)))
      } else e.start(drawEncounter(spin, starSuns, Math.random, star), rDom)
      if (wanted === 'any') this.planetNext = true
    }
    this.wait = 15 + 30 * Math.random()
    this.manual = null
  }

  /**
   * 0 … 1: how strongly the debris flares, from the power it is really giving off. For a planet
   * or a far-orbit star, from a millionth of its rest energy per M (nothing to see) to a few
   * ten-thousandths (as bright as it gets). A star on a tight orbit would give off around 10¹⁴
   * Suns, far more than can shine out: its light is capped at the Eddington limit of the hole, and
   * its flare runs from a thousandth of that to the limit itself.
   */
  flare(): number {
    const e = this.engine
    if (e.power <= 0) return 0
    if (e.tight && e.encounter) {
      const L = Math.min(starWatts(e.power, e.encounter.star, this.holeSuns), eddingtonWatts(this.holeSuns))
      // (at most half strength: at the limit the gas would otherwise outshine everything for a minute)
      return 0.5 * Math.max(0, Math.min(1, Math.log10(L / (1e-3 * eddingtonWatts(this.holeSuns))) / 3))
    }
    return e.power > 1e-6 ? Math.min(1, Math.log10(e.power / 1e-6) / 2.3) : 0
  }

  status(): EventStatus | null {
    const e = this.engine
    if (!e.active) return null
    const pl = e.planet
    if (pl) {
      const total = Math.max(pl.total, 1)
      const together = e.phase === 'orbiting'
      return {
        body: 'planet',
        phase: e.phase,
        type: pl.type,
        scale: pl.scale,
        orbit: pl.orbit,
        holeSuns: this.holeSuns,
        distance: together && !pl.body.adrift ? e.p.r[e.n] : null,
        closest: pl.closest,
        laps: pl.laps,
        whole: pl.body.held / total,
        layers: pl.body.heldLayer.map((v, k) => v / Math.max(pl.body.totalLayer[k], 1)),
        loose: e.counts.free / total,
        swallowed: e.counts.swallowed / total,
        eventTime: e.eventTime,
        rate: this.rate,
        power: e.power,
        energy: e.energy,
        vMax: e.vMax,
      }
    }
    const enc = e.encounter
    if (!enc) return null
    return {
      body: 'star',
      phase: e.phase,
      kind: enc.kind,
      star: enc.star,
      radius: enc.scale.radius,
      tidal: enc.scale.tidal,
      pericenter: enc.pericenter,
      beta: enc.beta,
      eventTime: e.eventTime,
      lapse: e.lapse,
      tMin: e.tMin,
      counts: { ...e.counts },
      vMax: e.vMax,
      curveT: e.curveT,
      curveRate: e.curveRate,
      tight: e.tight ? { enlarged: e.tight.scale.enlarged, laps: e.tight.laps, rate: this.rate, holeSuns: this.holeSuns } : null,
      power: e.power,
      energy: e.energy,
    }
  }
}

const SUN_KG = 1.98847e30
const C2 = 8.98755e16
const SUN_WATTS = 3.828e26
/** one M of time for a hole of one solar mass, s */
const SUN_TIME = 4.925491e-6

/** the light a star's gas gives off, W, for a power that is this fraction of its rest energy per M */
export function starWatts(power: number, star: StarType, holeSuns: number): number {
  return (power * star.mass * SUN_KG * C2) / (holeSuns * SUN_TIME)
}

/**
 * The most light gas falling onto a hole can send out before its own radiation pushes the gas
 * away: 3.28 × 10⁴ Suns per solar mass of the hole (for ionised hydrogen). Power beyond it stays
 * trapped in the gas or blows it out as a wind.
 */
export function eddingtonWatts(holeSuns: number): number {
  return 3.28e4 * SUN_WATTS * holeSuns
}

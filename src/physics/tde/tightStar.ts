/**
 * A star on a tight orbit: the one-take version of a tidal disruption.
 *
 * A star that falls in from far away (the usual case, see star.ts) is torn apart in an instant,
 * but its bound gas then takes months to come back. That cannot be watched in one take. A
 * compact star that is already on a tight, stretched orbit round the hole can: stars that have
 * spiralled in close are one explanation for the repeating X-ray eruptions seen from some
 * galaxies. Here the star is put on such an orbit, swings in, is destroyed completely on its
 * first close pass, and its gas is followed continuously as it winds round, runs into itself,
 * settles into a ring and drains into the hole.
 *
 * As with the planet (planet.ts), a real star here would be a few pixels across, so it is
 * simulated and drawn enlarged at its true density. Tides depend on density alone, so the tidal
 * radius, and so where the star comes apart, stays real; the enlarged size is what gives its gas a
 * wide enough spread of orbits to become a long river within one lap.
 */
import { makeParticles, rk4Step, safeStep, fromLocal, horizonRadius } from './geodesic'
import { planetOrbit, type PlanetOrbit } from './planet'
import { SUN_RADIUS_KM, starScale, type StarType } from './star'
import { SUN_LENGTH_KM } from '../kerr/units'

/** radius the star is simulated and drawn at, as a fraction of its tidal radius */
export const TIGHT_SIZE = 0.1
/** farthest point of the orbit, in tidal radii (a compact star keeps all its mass out there) */
export const TIGHT_APO = 2
/** the whole orbit, and the gas flung a little farther out, has to fit the fixed picture */
export const TIGHT_REACH = 18
/** how far the orbit's long axis should swing round each lap, degrees: enough for the head of the stream to cross its tail */
export const SWING_MIN = 120
export const SWING_MAX = 200
/** the closest point aimed for, in tidal radii, before the swing is taken into account */
const PERI_AIM = 1 / 1.6

export interface TightScale {
  /** true radius and the radius it is simulated and drawn at, M */
  trueRadius: number
  radius: number
  /** how many times larger than life */
  enlarged: number
  tidal: number
}

export function tightScale(star: StarType, holeSuns: number): TightScale {
  const s = starScale(star, holeSuns)
  const radius = TIGHT_SIZE * s.tidal
  return { trueRadius: s.radius, radius, enlarged: radius / s.radius, tidal: s.tidal }
}

/**
 * How far the long axis of a bound orbit turns round the hole from one closest approach to the
 * next, in degrees (360° would bring it back where it was). Measured by following the geodesic
 * from the far point through one whole lap.
 */
export function orbitSwing(a: number, orbit: PlanetOrbit): number {
  const p = makeParticles(1)
  p.r[0] = orbit.apo
  p.th[0] = Math.PI / 2
  p.ph[0] = 0
  fromLocal(a, p, 0, 0, -orbit.speed * Math.sin(orbit.inc), orbit.speed * Math.cos(orbit.inc))
  const rh = horizonRadius(a)
  let ph0 = 0
  let wasIn = false
  for (let k = 0; k < 60000; k++) {
    const prBefore = p.pr[0]
    const phBefore = p.ph[0]
    rk4Step(a, p, 0, 0.5 * safeStep(p.r[0], p.th[0]))
    if (!(p.r[0] > rh + 0.1)) return Infinity
    if (prBefore < 0 && p.pr[0] >= 0) {
      // a closest approach, at the interpolated turning point
      const f = prBefore / (prBefore - p.pr[0])
      const ph = phBefore + f * (p.ph[0] - phBefore)
      if (!wasIn) {
        ph0 = ph
        wasIn = true
      } else {
        // the angle swept between two closest approaches, less one full turn
        return (((ph - ph0) * 180) / Math.PI) * Math.sign(Math.cos(orbit.inc)) - 360
      }
    }
  }
  return Infinity
}

export interface TightPlan {
  scale: TightScale
  orbit: PlanetOrbit
  /** degrees the orbit turns round each lap */
  swing: number
  /** radius of the region followed, M */
  rDom: number
}

const cache = new Map<string, { peri: number; swing: number } | string>()

/**
 * The closest point for this star round this hole: the one nearest r_t/1.6 whose orbit swings
 * round by 120° to 200° each lap, no deeper than a bound orbit allows and no shallower than the
 * depth that destroys the star completely. A string says why there is none.
 */
function choosePeri(spin: number, star: StarType, holeSuns: number): { peri: number; swing: number } | string {
  const key = `${spin}|${star.id}|${holeSuns}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const answer = ((): { peri: number; swing: number } | string => {
    const { tidal } = tightScale(star, holeSuns)
    const name = star.id === 'sun' ? 'Sun-like star' : star.label[0].toLowerCase() + star.label.slice(1)
    const apo = TIGHT_APO * tidal
    const rh = horizonRadius(spin)
    if (apo > TIGHT_REACH) {
      return `A ${name} is torn apart about ${Math.round(tidal)} M out round this hole: an orbit that brings it there does not fit the picture.`
    }
    if (tidal < 2 * rh) return `The tidal radius of a ${name} lies too close to this hole's horizon for it to swing past.`
    const shallowest = tidal / Math.max(1, star.betaFull)
    // try closest points from the aim outward, both ways: the first that swings round enough, but not too far, is taken
    const inc = (10 * Math.PI) / 180
    let best: { peri: number; swing: number } | null = null
    const aim = Math.min(PERI_AIM * tidal, shallowest)
    for (let k = 0; k <= 16; k++) {
      for (const dir of k ? [1, -1] : [1]) {
        const peri = aim * (1 + dir * 0.04 * k)
        if (peri > shallowest + 1e-9 || peri < rh + 1) continue
        const orbit = planetOrbit(spin, apo, peri, inc, 0)
        if (!orbit) continue
        const swing = orbitSwing(spin, orbit)
        if (!(swing >= SWING_MIN && swing <= SWING_MAX)) continue
        // the first one found is the nearest to the aim
        best = { peri, swing }
        break
      }
      if (best) break
    }
    if (!best) {
      return `Round this hole no bound orbit takes a ${name} deep enough to destroy it while turning its stream back onto itself: it would plunge or whirl round instead.`
    }
    return best
  })()
  cache.set(key, answer)
  return answer
}

/** why this star cannot be shown on a tight orbit round this hole, or null if it can */
export function tightObstacle(star: StarType, spin: number, holeSuns: number): string | null {
  const c = choosePeri(spin, star, holeSuns)
  return typeof c === 'string' ? c : null
}

/** the orbit for the next star on a tight orbit, with a tilt drawn at random; null if there is none */
export function planTight(spin: number, star: StarType, holeSuns: number, rnd: () => number): TightPlan | null {
  const c = choosePeri(spin, star, holeSuns)
  if (typeof c === 'string') return null
  const scale = tightScale(star, holeSuns)
  // prograde, tilted enough to pass over and under the disk
  const inc = (((6 + 8 * rnd()) * Math.PI) / 180) * (rnd() < 0.5 ? -1 : 1)
  const orbit = planetOrbit(spin, TIGHT_APO * scale.tidal, c.peri, inc, 2 * Math.PI * rnd())
  if (!orbit) return null
  // its least-bound gas swings out to about 1.3 times the star's own farthest point
  // its least-bound gas swings out to about 1.45 times the star's own farthest point; the region
  // followed reaches 1.3 times beyond that
  return { scale, orbit, swing: c.swing, rDom: Math.max(26, 1.3 * 1.45 * orbit.apo) }
}

/** the true radius of a star in M, for the readout */
export function trueStarRadius(star: StarType, holeSuns: number): number {
  return (star.radius * SUN_RADIUS_KM) / (SUN_LENGTH_KM * holeSuns)
}

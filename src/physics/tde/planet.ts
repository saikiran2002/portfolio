/**
 * A planet near a black hole.
 *
 * Where a body is pulled apart depends only on its density and on the hole's mass: the tide
 * across it, ∼ M R / r³, beats its own gravity, ∼ m / R², inside r_t = R (M/m)^(1/3) =
 * (3M / 4πρ)^(1/3). A rocky planet is denser than a star, so it survives closer in, and its iron
 * core (about 11 g/cm³) survives closer still than its rock mantle (about 4.5 g/cm³).
 *
 * The planet is built from equal-mass pieces that attract one another and push one another apart
 * where they touch (see planetBody.ts). The hole's tide is not put in by hand: every piece
 * follows its own Kerr geodesic, and the difference between neighbouring geodesics is the tide.
 *
 * A real planet next to a hole of millions of solar masses is far smaller than a pixel. Tides
 * depend on density, not size, so the planet is simulated and drawn enlarged at its true
 * density: where and how it comes apart is unchanged as long as it stays small compared with
 * its distance from the hole.
 */

import { fromLocal, horizonRadius, makeParticles, rk4Step, safeStep } from './geodesic'

const G_OVER_C2_KM_PER_SUN = 1.4766
const SUN_KG = 1.98847e30

export interface PlanetLayer {
  /** outer edge of the layer as a fraction of the planet's radius */
  to: number
  /** mean density of the layer, g/cm³ */
  density: number
  name: string
}

export interface PlanetType {
  id: string
  label: string
  massKg: number
  radiusKm: number
  /** from the centre outward */
  layers: PlanetLayer[]
  /** temperature its surface glows at this close to a bright accretion disk, before the tide heats it, K */
  teff: number
}

// Earth: iron core out to 3,480 km (10.98 g/cm³ on average), rock above it (4.45 g/cm³)
export const PLANET_TYPES: PlanetType[] = [
  {
    id: 'rocky',
    label: 'Rocky planet',
    massKg: 5.972e24,
    radiusKm: 6371,
    layers: [
      { to: 0.5462, density: 10.98, name: 'iron core' },
      { to: 1, density: 4.45, name: 'rock mantle' },
    ],
    teff: 2200,
  },
]

export interface PlanetScale {
  /** true radius in M */
  trueRadius: number
  /** radius it is simulated and drawn at, M */
  radius: number
  /** mass at that size, in units of the hole's mass */
  mass: number
  /** how many times larger than life it is drawn */
  enlarged: number
  /** tidal radius of the planet as a whole and of each layer's material, M */
  tidal: number
  tidalLayers: number[]
  /** hole mass in kg and one M of time in seconds */
  lengthKm: number
  timeSec: number
}

/** density in units of (hole mass)/(M length)³ per g/cm³ */
function densityUnit(holeSuns: number): number {
  const lengthKm = G_OVER_C2_KM_PER_SUN * holeSuns
  return (1e12 * lengthKm ** 3) / (holeSuns * SUN_KG)
}

const tidalOf = (rho: number) => Math.cbrt(3 / (4 * Math.PI * rho))

export function planetScale(type: PlanetType, holeSuns: number): PlanetScale {
  const lengthKm = G_OVER_C2_KM_PER_SUN * holeSuns
  const unit = densityUnit(holeSuns)
  const meanDensity = (type.massKg / ((4 / 3) * Math.PI * type.radiusKm ** 3)) * 1e-12 // g/cm³
  const tidal = tidalOf(meanDensity * unit)
  const trueRadius = type.radiusKm / lengthKm
  // large enough to see, small enough that the tide across it is still linear
  const radius = Math.max(trueRadius, 0.07 * tidal)
  return {
    trueRadius,
    radius,
    mass: (radius / tidal) ** 3,
    enlarged: radius / trueRadius,
    tidal,
    tidalLayers: type.layers.map((l) => tidalOf(l.density * unit)),
    lengthKm,
    timeSec: (lengthKm / 299792.458),
  }
}

export interface PlanetSample {
  /** positions in units of the planet's radius, 3 per piece */
  xi: Float32Array
  /** which layer each piece belongs to */
  layer: Uint8Array
}

/**
 * Equal-mass pieces laid out at random, layer by layer, with the layers' share of the mass: the
 * starting point from which the planet is left to settle (PlanetBuilder).
 */
export function samplePlanet(type: PlanetType, count: number, rnd: () => number): PlanetSample {
  const layers = type.layers
  const vol = layers.map((l, k) => l.to ** 3 - (k ? layers[k - 1].to ** 3 : 0))
  const total = layers.reduce((s, l, k) => s + l.density * vol[k], 0)
  const frac = layers.map((l, k) => (l.density * vol[k]) / total) // mass fraction of each layer
  const xi = new Float32Array(3 * count)
  const layer = new Uint8Array(count)
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1))
    const t = order[i]
    order[i] = order[k]
    order[k] = t
  }
  for (let q = 0; q < count; q++) {
    const i = order[q]
    // stratified in mass, so the sample is smooth
    const f = (q + rnd()) / count
    let k = 0
    let below = 0
    while (k < layers.length - 1 && f > below + frac[k]) below += frac[k++]
    const lo = k ? layers[k - 1].to : 0
    const x = Math.cbrt(lo ** 3 + ((f - below) / frac[k]) * vol[k])
    const cz = 2 * rnd() - 1
    const az = 2 * Math.PI * rnd()
    const s = Math.sqrt(1 - cz * cz)
    xi[3 * i] = x * s * Math.cos(az)
    xi[3 * i + 1] = x * s * Math.sin(az)
    xi[3 * i + 2] = x * cz
    layer[i] = k
  }
  return { xi, layer }
}

/* ---------- the orbit ---------- */

/** the orbit a planet starts on: farthest and closest distance, tilt, and where on it it begins */
export interface PlanetOrbit {
  apo: number
  peri: number
  inc: number
  phi0: number
  /** speed at the farthest point, as measured by observers at rest there (c = 1) */
  speed: number
  /** time from one closest approach to the next, M */
  period: number
}

/**
 * The bound Kerr orbit that swings between `apo` and `peri` (both in M), tilted by `inc` from
 * the hole's equator where it is farthest out. Found by trying speeds at the far point and
 * following the geodesic in to its closest approach. Null if no such orbit exists (the planet
 * would fall into the hole instead).
 */
export function planetOrbit(a: number, apo: number, peri: number, inc: number, phi0: number): PlanetOrbit | null {
  const p = makeParticles(1)
  const rh = horizonRadius(a)
  let time = 0
  /** closest approach for a given speed at the far point: 0 = falls in, apo = too fast to come closer */
  const closest = (speed: number): number => {
    p.r[0] = apo
    p.th[0] = Math.PI / 2
    p.ph[0] = 0
    fromLocal(a, p, 0, 0, -speed * Math.sin(inc), speed * Math.cos(inc))
    time = 0
    for (let k = 0; k < 20000; k++) {
      const h = safeStep(p.r[0], p.th[0])
      const r0 = p.r[0]
      const pr0 = p.pr[0]
      rk4Step(a, p, 0, h)
      time += h
      if (!(p.r[0] > rh + 0.1)) return 0
      if (p.pr[0] > 0) {
        if (k === 0 || p.r[0] > apo) return apo
        // p_r passed through zero during this step: the turning point lies between the two ends
        const f = pr0 / (pr0 - p.pr[0])
        time -= (1 - f) * h
        return Math.min(r0, p.r[0])
      }
    }
    return 0
  }
  let lo = 0.02
  let hi = 0.7
  if (closest(hi) < peri) return null
  for (let k = 0; k < 44; k++) {
    const mid = 0.5 * (lo + hi)
    if (closest(mid) < peri) lo = mid
    else hi = mid
  }
  const found = closest(hi)
  if (!(found > 0) || found >= apo || Math.abs(found - peri) > 0.05 * peri) return null
  return { apo, peri: found, inc, phi0, speed: hi, period: 2 * time }
}

/* ---------- which planet, on which orbit ---------- */

/** hole mass assumed for a planet when the page is in pure geometric units */
export const PLANET_HOLE_SUNS = 1e7
/**
 * The orbit, in tidal radii. A body with no strength starts to lose its outer layers on passes
 * inside about 1.7 r_t (Sridhar & Tremaine 1992): the first pass is just inside that, and the
 * last one the planet survives is near 1 r_t.
 */
const PERI_FIRST = 1.66
const PERI_LAST = 0.95
const APO = 2.1

export interface PlanetPlan {
  type: PlanetType
  scale: PlanetScale
  orbit: PlanetOrbit
  /** radius of the region to follow, M */
  rDom: number
}


/** why no planet can be shown for a hole of this spin and mass, or null if one can */
export function planetObstacle(spin: number, holeSuns: number): string | null {
  const t = planetScale(PLANET_TYPES[0], holeSuns).tidal
  if (APO * t > 32) {
    return `A hole this light pulls a planet apart about ${Math.round(1.5 * t).toLocaleString('en-US')} M out, far outside the picture. Pick a heavier hole.`
  }
  if (planetOrbit(spin, APO * t, PERI_LAST * t, 0.3, 0) === null) {
    return 'Around a hole this heavy (or one that spins this slowly) a planet falls in whole: no stable orbit comes close enough for the tide to take it apart. Pick a lighter hole.'
  }
  return null
}

/** the next planet: a rocky one on a gently tilted orbit in the direction of the hole's spin */
export function planPlanet(spin: number, holeSuns: number, rDomBase: number, rnd: () => number): PlanetPlan | null {
  const type = PLANET_TYPES[0]
  const scale = planetScale(type, holeSuns)
  if (planetObstacle(spin, holeSuns) !== null) return null
  // tilted enough to pass over and under the disk, not so much that the camera has to back far away
  const inc = ((6 + 8 * rnd()) * Math.PI) / 180 * (rnd() < 0.5 ? -1 : 1)
  const orbit = planetOrbit(spin, APO * scale.tidal, PERI_FIRST * scale.tidal, inc, 2 * Math.PI * rnd())
  if (!orbit) return null
  return { type, scale, orbit, rDom: Math.max(rDomBase, 1.3 * orbit.apo) }
}

/* ---------- the view ---------- */

/** gas closer to the camera than this share of the camera's own distance is being faded out */
const NEAR = 0.4

/**
 * How far from the hole the camera has to be (in M) to keep a planet's whole orbit in the
 * picture and clear of the camera's near limit, where the picture fades things out. The orbit
 * stays within its tilt of the hole's equator but swings round the spin axis lap after lap
 * (frame dragging), so every direction within that band is allowed for.
 * `reach`: the orbit's farthest distance; `tilt`: its tilt from the equator; `thetaCam`: the
 * camera's angle from the spin axis; `tanH`, `tanV`: tangents of half the field of view, across
 * and up.
 */
export function viewDistance(reach: number, tilt: number, thetaCam: number, tanH: number, tanV: number): number {
  const sc = Math.sin(thetaCam)
  const cc = Math.cos(thetaCam)
  const q = 1 - NEAR * NEAR
  let need = 0
  for (let j = -2; j <= 2; j++) {
    const lat = (Math.abs(tilt) * j) / 2
    for (let k = 0; k < 72; k++) {
      const az = (k * Math.PI) / 36
      const x = reach * Math.cos(lat) * Math.cos(az)
      const y = reach * Math.cos(lat) * Math.sin(az)
      const z = reach * Math.sin(lat)
      // toward the camera, and up the picture
      const along = x * sc + z * cc
      const up = -x * cc + z * sc
      need = Math.max(need, along + Math.abs(y) / tanH, along + Math.abs(up) / tanV)
      // not nearer to the camera than NEAR of its distance D: |P - D c| >= NEAR D
      const disc = along * along - q * reach * reach
      if (disc >= 0) need = Math.max(need, (along + Math.sqrt(disc)) / q)
    }
  }
  return need
}

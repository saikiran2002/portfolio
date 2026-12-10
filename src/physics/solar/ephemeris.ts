/**
 * Initial conditions for the solar system from JPL's "Approximate Positions of the Planets"
 * (E. M. Standish, Table 1: Keplerian elements and rates, valid 1800–2050 AD, J2000 ecliptic).
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html
 *
 * The elements only seed the simulation. After that the planets move under their mutual
 * Newtonian gravity, not along these Kepler ellipses.
 *
 * Units throughout: astronomical units, days, solar masses.
 */
import type { Vec3 } from '../core/types'

/** Gaussian gravitational constant: GM_sun = k² in AU³/day² */
export const GAUSS_K = 0.01720209895
export const GM_SUN = GAUSS_K * GAUSS_K
export const J2000 = 2451545.0
const DEG = Math.PI / 180

export interface PlanetSpec {
  name: string
  /** Sun mass / planet mass (IAU), so the planet's mass in solar masses is 1 / this */
  massRatio: number
  color: string
  /** display radius in px at default zoom, not to scale */
  size: number
  /** a, e, I, L, long. perihelion ϖ, long. ascending node Ω at J2000 (AU, -, deg ×4) */
  el: [number, number, number, number, number, number]
  /** rates of the same per Julian century */
  rate: [number, number, number, number, number, number]
  rings?: boolean
}

export const PLANETS: PlanetSpec[] = [
  {
    name: 'Mercury', massRatio: 6023600, color: '#b7aea4', size: 2.6,
    el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  },
  {
    name: 'Venus', massRatio: 408523.71, color: '#e8cf9a', size: 4,
    el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    rate: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  },
  {
    // the Earth–Moon barycentre, carrying the Earth + Moon mass
    name: 'Earth', massRatio: 328900.56, color: '#5b9cff', size: 4.2,
    el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  },
  {
    name: 'Mars', massRatio: 3098708, color: '#e0714a', size: 3.4,
    el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  },
  {
    name: 'Jupiter', massRatio: 1047.3486, color: '#d9b38c', size: 8,
    el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  },
  {
    name: 'Saturn', massRatio: 3497.898, color: '#e9d7a5', size: 7, rings: true,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    rate: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  },
  {
    name: 'Uranus', massRatio: 22902.98, color: '#9fe3e8', size: 5.5,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503],
    rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  },
  {
    name: 'Neptune', massRatio: 19412.24, color: '#5f7cff', size: 5.4,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.01262724],
  },
]

/** Solve Kepler's equation M = E − e sin E by Newton iteration */
export function solveKepler(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI
  for (let i = 0; i < 30; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-14) break
  }
  return E
}

export interface StateVector {
  r: Vec3
  v: Vec3
}

/**
 * Heliocentric ecliptic position and velocity of a planet at Julian day jd, from its osculating
 * elements. mu is the two-body GM (Sun + planet) used for the orbital speed.
 */
export function elementsToState(p: PlanetSpec, jd: number): StateVector {
  const T = (jd - J2000) / 36525
  const [a, e, Ideg, Ldeg, wbarDeg, Odeg] = p.el.map((x, i) => x + p.rate[i] * T)
  const I = Ideg * DEG
  const O = Odeg * DEG
  const w = (wbarDeg - Odeg) * DEG // argument of perihelion
  let M = ((Ldeg - wbarDeg) * DEG) % (2 * Math.PI)
  if (M > Math.PI) M -= 2 * Math.PI
  if (M < -Math.PI) M += 2 * Math.PI
  const E = solveKepler(M, e)
  const mu = GM_SUN * (1 + 1 / p.massRatio)
  const n = Math.sqrt(mu / (a * a * a))
  const cosE = Math.cos(E)
  const sinE = Math.sin(E)
  const denom = 1 - e * cosE
  const b = a * Math.sqrt(1 - e * e)
  // in the orbital plane, x toward perihelion
  const xp = a * (cosE - e)
  const yp = b * sinE
  const vxp = (-a * n * sinE) / denom
  const vyp = (b * n * cosE) / denom
  return { r: rotate(xp, yp, w, O, I), v: rotate(vxp, vyp, w, O, I) }
}

/** perifocal → J2000 ecliptic: Rz(Ω)·Rx(I)·Rz(ω) */
function rotate(x: number, y: number, w: number, O: number, I: number): Vec3 {
  const cw = Math.cos(w), sw = Math.sin(w)
  const cO = Math.cos(O), sO = Math.sin(O)
  const cI = Math.cos(I), sI = Math.sin(I)
  return [
    (cw * cO - sw * sO * cI) * x + (-sw * cO - cw * sO * cI) * y,
    (cw * sO + sw * cO * cI) * x + (-sw * sO + cw * cO * cI) * y,
    sw * sI * x + cw * sI * y,
  ]
}

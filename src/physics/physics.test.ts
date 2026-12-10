import { describe, expect, it } from 'vitest'
import { dopri5 } from './core/integrators'
import { elementsToState, J2000, PLANETS, solveKepler } from './solar/ephemeris'
import { SolarSystem } from './solar/nbody'
import { cameraRay, constraint, diskRedshift, geodesicRHS, landmarks, traceEquatorial, tracePixel, type CameraSpec } from './kerr/kerr'
import { findFeatures } from './kerr/features'
import { durationOf, lengthOf } from './kerr/units'

const j2000 = new Date(Date.UTC(2000, 0, 1, 12))

describe('Kepler and ephemeris', () => {
  it('solves Kepler’s equation', () => {
    for (const e of [0, 0.2, 0.7, 0.95]) {
      for (const M of [-3, -1, 0.1, 2.5]) {
        const E = solveKepler(M, e)
        expect(E - e * Math.sin(E)).toBeCloseTo(M, 12)
      }
    }
  })

  it('puts the Earth near perihelion at J2000 with orbital speed ~30 km/s', () => {
    const earth = PLANETS.find((p) => p.name === 'Earth')!
    const { r, v } = elementsToState(earth, J2000)
    expect(Math.hypot(...r)).toBeCloseTo(0.9833, 3)
    const kms = (Math.hypot(...v) * 1.495978707e8) / 86400
    expect(kms).toBeGreaterThan(30)
    expect(kms).toBeLessThan(30.5)
  })
})

describe('Solar system N-body', () => {
  it('conserves energy and angular momentum over a century with Yoshida', () => {
    const sim = new SolarSystem(j2000, { relativity: false, integrator: 'yoshida4', dt: 0.5 })
    const E0 = sim.energy()
    const L0 = sim.angularMomentum()
    sim.step(36525)
    expect(Math.abs((sim.energy() - E0) / E0)).toBeLessThan(1e-9)
    expect(Math.abs((sim.angularMomentum() - L0) / L0)).toBeLessThan(1e-11)
  })

  it('brings the Earth back to its starting point after one sidereal year', () => {
    const sim = new SolarSystem(j2000)
    const start = sim.x.slice(9, 12)
    sim.step(365.256)
    const end = sim.x.slice(9, 12)
    expect(Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2])).toBeLessThan(0.01)
  })

  it('reproduces Mercury’s perihelion advance: ~532″/century from planets plus ~43″ from relativity', () => {
    const run = (relativity: boolean) => {
      const sim = new SolarSystem(j2000, { relativity, dt: 0.1 })
      sim.step(36525)
      return sim.mercuryPrecession()
    }
    const newton = run(false)
    const gr = run(true)
    expect(newton).toBeGreaterThan(515)
    expect(newton).toBeLessThan(550)
    expect(gr).toBeGreaterThan(560) // JPL's fitted rate is 577.7″/century
    expect(gr).toBeLessThan(590)
    expect(gr - newton).toBeGreaterThan(40)
    expect(gr - newton).toBeLessThan(46)
  }, 60000)
})

describe('Kerr black hole', () => {
  it('matches the Schwarzschild landmarks at a = 0', () => {
    const l = landmarks(0)
    expect(l.horizon).toBeCloseTo(2, 10)
    expect(l.iscoPrograde).toBeCloseTo(6, 10)
    expect(l.photonPrograde).toBeCloseTo(3, 10)
    expect(l.efficiency).toBeCloseTo(1 - Math.sqrt(8 / 9), 10)
  })

  it('approaches the extremal limits as a → 1', () => {
    const l = landmarks(0.9999)
    expect(l.horizon).toBeLessThan(1.02)
    expect(l.iscoPrograde).toBeLessThan(1.1)
    expect(l.iscoRetrograde).toBeCloseTo(9, 1)
    expect(l.photonRetrograde).toBeCloseTo(4, 1)
  })

  it('captures photons inside the critical impact parameter 3√3 M (Schwarzschild)', () => {
    expect(traceEquatorial(0, 5.15).fate).toBe('horizon')
    expect(traceEquatorial(0, 5.25).fate).toBe('escape')
  })

  it('lets co-rotating photons pass closer than counter-rotating ones (a = 0.9)', () => {
    expect(traceEquatorial(0.9, 3.5).fate).toBe('escape')
    expect(traceEquatorial(0.9, -3.5).fate).toBe('horizon')
  })

  it('keeps the null constraint along an off-plane ray', () => {
    const a = 0.8
    const n = [-0.98, 0.12, 0.15]
    const len = Math.hypot(...n)
    const { L, state } = cameraRay(a, 30, 1.4, n[0] / len, n[1] / len, n[2] / len)
    expect(constraint(state, a, L)).toBeCloseTo(0, 8)
    dopri5(geodesicRHS(a, L), state, 0, 0.05, { rtol: 1e-10, atol: 1e-12, h0: 1e-5, hMax: 0.001 })
    expect(state[0]).toBeLessThan(20) // it has travelled in toward the hole
    expect(Math.abs(constraint(state, a, L))).toBeLessThan(1e-5)
  })

  it('gives the disk redshift its Schwarzschild value for face-on light', () => {
    // L = 0: g = 1/u^t = √(1 − 3/r)
    expect(diskRedshift(10, 0, 0)).toBeCloseTo(Math.sqrt(1 - 3 / 10), 10)
  })
})

describe('Black hole image features and units', () => {
  const cam: CameraSpec = { spin: 0.9, distance: 28, inclination: 82, fov: 42, diskOuter: 14, aspect: 1.6 }

  it('sees the horizon straight ahead and the sky in the corner', () => {
    expect(tracePixel(cam, 0, 0.12).kind).toBe('horizon')
    expect(tracePixel(cam, 0.95, 0.95).kind).toBe('sky')
  })

  it('finds the far side above the shadow and the second image below it', () => {
    const f = findFeatures(cam)
    expect(f.far && f.shadow && f.second && f.ring).toBeTruthy()
    expect(f.far!.y).toBeLessThan(f.shadow!.y)
    expect(f.second!.y).toBeGreaterThan(f.shadow!.y)
    expect(f.ring!.x).toBeGreaterThan(0.5)
  })

  it('puts the Doppler-brightened gas on the side that co-rotates toward the camera', () => {
    const f = findFeatures(cam)
    expect(f.bright && f.dim).toBeTruthy()
    expect(Math.abs(f.bright!.x - f.dim!.x)).toBeGreaterThan(0.2)
    // gas moving toward us is blueshifted (g > 1) despite the gravitational redshift
    const u = f.bright!.x * 2 - 1
    expect(tracePixel(cam, u, 0).g).toBeGreaterThan(1)
  })

  it('gives Sagittarius A* a horizon of about 12.7 million km (NASA quotes ~12.5)', () => {
    expect(lengthOf(2, 4.3e6)).toBe('12.7 million km')
    expect(durationOf(1, 10)).toBe('49.3 µs')
  })
})

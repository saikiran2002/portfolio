import { beforeAll, describe, expect, it } from 'vitest'
import { TdeDirector } from './director'
import { TdeEngine } from './engine'
import { advance, fromLocal, keplerLocalSpeed, makeParticles, norm } from './geodesic'
import { PLANET_TYPES, planetObstacle, planetOrbit, planetScale, planPlanet, viewDistance } from './planet'
import { PlanetBuilder, type PlanetModel } from './planetBody'
import { makeRandom } from './star'

const earth = PLANET_TYPES[0]
const SGR_A = 4.3e6

describe('Planets: sizes and orbits', () => {
  it('puts the tidal radius of an Earth-like planet at about 11 M for Sagittarius A*, the core closer in than the mantle', () => {
    const s = planetScale(earth, SGR_A)
    expect(s.tidal).toBeGreaterThan(11)
    expect(s.tidal).toBeLessThan(11.6)
    const [core, mantle] = s.tidalLayers
    expect(core).toBeLessThan(s.tidal)
    expect(mantle).toBeGreaterThan(s.tidal)
    expect(core).toBeCloseTo(9.0, 0)
    // tides depend on density alone: r_t ∝ M^(−2/3) in units of M, whatever the planet's size
    expect(planetScale(earth, 8 * SGR_A).tidal).toBeCloseTo(s.tidal / 4, 6)
  })

  it('enlarges the planet at its true density', () => {
    const s = planetScale(earth, SGR_A)
    expect(s.enlarged).toBeGreaterThan(100)
    expect(s.radius).toBeLessThan(0.1 * s.tidal) // still small against its distance from the hole
    // mean density from the simulated mass and radius gives back the same tidal radius
    expect(s.radius * Math.cbrt(1 / s.mass)).toBeCloseTo(s.tidal, 9)
    // the real planet: 6371 km in units of GM/c² of the hole
    expect(s.trueRadius * s.lengthKm).toBeCloseTo(6371, 6)
  })

  it('finds the bound orbit between two given distances, and none where the planet would fall in', () => {
    const a = 0.9
    const o = planetOrbit(a, 23.7, 19.4, 0.4, 1)!
    expect(o.peri).toBeCloseTo(19.4, 3)
    const p = makeParticles(1)
    p.r[0] = o.apo
    p.th[0] = Math.PI / 2
    p.ph[0] = o.phi0
    fromLocal(a, p, 0, 0, -o.speed * Math.sin(o.inc), o.speed * Math.cos(o.inc))
    let rmin = 1e9
    let rmax = 0
    for (let t = 0; t < 2.5 * o.period; t += 0.25) {
      advance(a, p, 0, 0.25)
      rmin = Math.min(rmin, p.r[0])
      rmax = Math.max(rmax, p.r[0])
    }
    expect(rmin).toBeCloseTo(o.peri, 2)
    expect(rmax).toBeCloseTo(o.apo, 2)
    // slower than a circular orbit there, and back at its closest point after one period
    expect(o.speed).toBeLessThan(keplerLocalSpeed(a, o.apo))
    expect(o.period).toBeGreaterThan(2 * Math.PI * Math.pow(21.5, 1.5) * 0.95)
    // round a hole without spin nothing bound comes within 4 M
    expect(planetOrbit(0, 12, 3, 0.2, 0)).toBeNull()
  })

  it('offers planets only to holes that can take one apart in view', () => {
    expect(planetObstacle(0.9, SGR_A)).toBeNull()
    expect(planetObstacle(0.9, 1e7)).toBeNull()
    expect(planetObstacle(0.9, 10)).toMatch(/light/)
    expect(planetObstacle(0.9, 6.5e9)).toMatch(/heavy/)
    const plan = planPlanet(0.9, SGR_A, 25, makeRandom(5))!
    expect(plan.orbit.peri / plan.scale.tidal).toBeCloseTo(1.66, 1)
    expect(plan.rDom).toBeGreaterThan(plan.orbit.apo)
  })

  it('knows how far back the camera must be to keep the whole orbit in the picture', () => {
    const thc = (82 * Math.PI) / 180
    const tanV = Math.tan((21 * Math.PI) / 180)
    const reach = 23.7
    const tilt = 0.2
    const wide = viewDistance(reach, tilt, thc, 2.2 * tanV, tanV)
    const square = viewDistance(reach, tilt, thc, tanV, tanV)
    expect(wide).toBeGreaterThan(reach / 0.6) // clear of the camera's near limit
    expect(wide).toBeLessThan(45)
    expect(square).toBeGreaterThan(wide) // a narrow picture has to back away further
    expect(viewDistance(2 * reach, tilt, thc, tanV, tanV)).toBeCloseTo(2 * square, 6)
    // from there, every point the planet can reach is inside the picture and not too near
    const rnd = makeRandom(3)
    for (const [D, tanH] of [[wide, 2.2 * tanV], [square, tanV]]) {
      for (let k = 0; k < 400; k++) {
        const r = reach * (0.4 + 0.6 * rnd())
        const lat = tilt * (2 * rnd() - 1)
        const az = 2 * Math.PI * rnd()
        const x = r * Math.cos(lat) * Math.cos(az)
        const y = r * Math.cos(lat) * Math.sin(az)
        const z = r * Math.sin(lat)
        const depth = D - (x * Math.sin(thc) + z * Math.cos(thc))
        const up = -x * Math.cos(thc) + z * Math.sin(thc)
        expect(Math.abs(y)).toBeLessThanOrEqual(tanH * depth * 1.02)
        expect(Math.abs(up)).toBeLessThanOrEqual(tanV * depth * 1.02)
        expect(Math.hypot(depth, y, up)).toBeGreaterThan(0.39 * D)
      }
    }
  })
})

describe('A planet held together by its own gravity', () => {
  let model: PlanetModel
  const N = 1500

  beforeAll(() => {
    const b = new PlanetBuilder(earth, N, makeRandom(11))
    while (!b.work(100)) {
      // settles in a few hundred steps
    }
    model = b.model!
    expect(b.steps).toBeLessThan(2500)
    expect(b.motion).toBeLessThan(1e-4)
  })

  it('settles into a dense iron core inside a lighter rock mantle', () => {
    const d = Array.from({ length: N }, (_, i) => Math.hypot(model.xi[3 * i], model.xi[3 * i + 1], model.xi[3 * i + 2]))
    expect(Math.max(...d)).toBeLessThan(1.08)
    const core = model.layer.reduce((s, v) => s + (v === 0 ? 1 : 0), 0) / N
    expect(core).toBeCloseTo(0.325, 1) // Earth's core holds a third of its mass
    const edge = model.edges[0]
    expect(edge).toBeGreaterThan(0.5)
    expect(edge).toBeLessThan(0.6)
    // densities relative to the planet's mean: Earth's are 1.99 (core) and 0.81 (mantle). The edge
    // is read off single pieces, so with 1500 of them the core's density is good to about a fifth
    expect(core / edge ** 3).toBeGreaterThan(1.6)
    expect(core / edge ** 3).toBeLessThan(2.4)
    expect((1 - core) / (1 - edge ** 3)).toBeGreaterThan(0.7)
    expect((1 - core) / (1 - edge ** 3)).toBeLessThan(0.9)
    // every core piece lies inside every mantle piece's shell, give or take a piece
    const coreMax = Math.max(...d.filter((_, i) => model.layer[i] === 0))
    expect(coreMax).toBeLessThan(edge + 2 * model.sizeMax)
  })

  const run = (peri: number, apo: number, until: (e: TdeEngine) => boolean, rDom = 34) => {
    const a = 0.9
    const scale = planetScale(earth, SGR_A)
    const e = new TdeEngine(N, 3)
    e.spin = a
    const orbit = planetOrbit(a, apo * scale.tidal, peri * scale.tidal, 0.35, 0.5)!
    e.startPlanet(earth, scale, orbit, rDom, model)
    const dt = Math.min(0.2, e.stepLimit)
    for (let k = 0; k < 40000 && !until(e); k++) e.step(dt)
    return e
  }

  it('stays whole, round and on its orbit where the tide is weak', () => {
    const a = 0.9
    const scale = planetScale(earth, SGR_A)
    const e = new TdeEngine(N, 3)
    e.spin = a
    const orbit = planetOrbit(a, 60, 50, 0.35, 0.5)!
    e.startPlanet(earth, scale, orbit, 80, model)
    // a test particle started exactly as the planet's centre
    const p = makeParticles(1)
    p.r[0] = e.p.r[N]
    p.th[0] = e.p.th[N]
    p.ph[0] = e.p.ph[N]
    p.pr[0] = e.p.pr[N]
    p.pth[0] = e.p.pth[N]
    p.E[0] = e.p.E[N]
    p.L[0] = e.p.L[N]
    for (let k = 0; k < 1500; k++) {
      e.step(0.2)
      advance(a, p, 0, 0.2)
    }
    const pl = e.planet!
    expect(pl.body.held).toBe(N)
    expect(e.counts.free).toBe(0)
    // the forces between the pieces are internal: the planet as a whole still follows a geodesic
    expect(Math.abs(e.p.r[N] - p.r[0])).toBeLessThan(0.05)
    expect(Math.abs(e.p.ph[N] - p.ph[0])).toBeLessThan(0.002)
    // and each piece still has its rest mass
    let worst = 0
    let far = 0
    for (let i = 0; i < N; i += 7) {
      worst = Math.max(worst, Math.abs(norm(a, e.p.r[i], e.p.th[i], e.p.pr[i], e.p.pth[i], e.p.E[i], e.p.L[i]) + 1))
      const dx = e.p.r[i] * Math.sin(e.p.th[i]) * Math.cos(e.p.ph[i]) - e.p.r[N] * Math.sin(e.p.th[N]) * Math.cos(e.p.ph[N])
      const dy = e.p.r[i] * Math.sin(e.p.th[i]) * Math.sin(e.p.ph[i]) - e.p.r[N] * Math.sin(e.p.th[N]) * Math.sin(e.p.ph[N])
      const dz = e.p.r[i] * Math.cos(e.p.th[i]) - e.p.r[N] * Math.cos(e.p.th[N])
      far = Math.max(far, Math.hypot(dx, dy, dz))
    }
    expect(worst).toBeLessThan(1e-6)
    expect(far).toBeLessThan(1.1 * scale.radius)
    // it has hardly been heated: far less than its own binding energy per unit mass
    let warm = 0
    for (let i = 0; i < N; i++) warm += pl.body.warm[i]
    expect(warm / N).toBeLessThan(0.02 * (scale.mass / scale.radius))
  })

  it('stays calm when followed with the longest step the engine allows', () => {
    const a = 0.9
    const scale = planetScale(earth, SGR_A)
    const e = new TdeEngine(N, 3)
    e.spin = a
    e.startPlanet(earth, scale, planetOrbit(a, 60, 50, 0.35, 0.5)!, 80, model)
    const dt = e.stepLimit
    expect(dt).toBeGreaterThan(0.25)
    expect(dt).toBeLessThan(1)
    for (let t = 0; t < 300; t += dt) e.step(dt)
    const b = e.planet!.body
    expect(b.held).toBe(N)
    let warm = 0
    for (let i = 0; i < N; i++) warm += b.warm[i]
    // an unstable step would heat the planet out of nothing
    expect(warm / N).toBeLessThan(0.02 * (scale.mass / scale.radius))
  })

  it('loses nothing on a pass at 2.3 tidal radii', () => {
    const e = run(2.3, 2.6, (q) => q.planet!.laps >= 1 && q.p.pr[q.n] < 0)
    expect(e.planet!.body.held).toBe(N)
  })

  it('is peeled on a pass at 1.35 tidal radii: rock mantle first, iron core last', () => {
    const e = run(1.35, 2.1, (q) => q.planet!.laps >= 1 && q.p.pr[q.n] < 0)
    const b = e.planet!.body
    const core = b.heldLayer[0] / b.totalLayer[0]
    const mantle = b.heldLayer[1] / b.totalLayer[1]
    console.log(`after one pass at 1.35 r_t: core ${(100 * core).toFixed(0)}%, mantle ${(100 * mantle).toFixed(0)}% still together`)
    expect(mantle).toBeLessThan(0.6)
    expect(core).toBeGreaterThan(mantle + 0.15)
    // what came off is debris in orbit round the hole (or already inside it), nothing is lost track of
    expect(e.counts.free + e.counts.swallowed + e.counts.escaped).toBeGreaterThan(0.3 * N)
    // the tide kneaded what is left: it is hotter than before
    let warm = 0
    for (let i = 0; i < N; i++) warm += b.warm[i]
    expect(warm / N).toBeGreaterThan(0.01 * (e.planet!.scale.mass / e.planet!.scale.radius))
  })

  it('is destroyed within a few laps as its orbit sinks, and its gas ends up in the hole, giving off energy', () => {
    const e = run(1.66, 2.1, (q) => q.phase !== 'orbiting')
    expect(e.phase).toBe('afterglow')
    const pl = e.planet!
    console.log(`destroyed after ${pl.laps} passes, closest ${(pl.closest / pl.scale.tidal).toFixed(2)} r_t, ${(100 * e.energy).toFixed(1)}% of m c² released so far`)
    expect(pl.laps).toBeGreaterThanOrEqual(3)
    expect(pl.laps).toBeLessThanOrEqual(8)
    expect(pl.closest).toBeLessThan(1.6 * pl.scale.tidal)
    for (let k = 0; k < 20000 && e.phase !== 'idle' && e.counts.swallowed < 0.8 * N; k++) e.step(0.25)
    expect(e.counts.swallowed).toBeGreaterThanOrEqual(0.8 * N)
    // orbital energy turned into heat: a few percent of the rest energy, less than everything
    expect(e.energy).toBeGreaterThan(0.01)
    expect(e.energy).toBeLessThan(0.25)
  })
})

describe('Director: stars and planets', () => {
  it('sends a planet on request, shows it as a steady time-lapse, and reports its state', () => {
    const d = new TdeDirector(true, 1e9)
    d.send('planet')
    for (let k = 0; k < 4000 && !d.engine.planet; k++) d.update(0.016, 0.9, null, 28, 14, 6)
    const s = d.status()!
    expect(s.body).toBe('planet')
    if (s.body !== 'planet') return
    expect(s.holeSuns).toBe(1e7)
    expect(s.whole).toBe(1)
    expect(s.layers).toHaveLength(2)
    // one steady rate from the moment it arrives: no easing in or out
    const rate = d.rate
    expect(rate).toBeGreaterThan(1.5)
    for (let k = 0; k < 200; k++) {
      d.update(0.016, 0.9, null, 28, 14, 6)
      expect(d.rate).toBe(rate)
    }
    expect(d.engine.eventTime).toBeGreaterThan(200 * 0.016 * 6)
    // changing the hole ends the event
    d.update(0.016, 0.5, null, 28, 14, 6)
    expect(d.status()).toBeNull()
  })

  it('does not send planets to holes that cannot show one', () => {
    const d = new TdeDirector(true, 1e9)
    d.send('planet')
    for (let k = 0; k < 600; k++) d.update(0.016, 0.9, 6.5e9, 28, 14, 6)
    expect(d.engine.planet).toBeNull()
    expect(TdeDirector.planetObstacle(0.9, 6.5e9)).not.toBeNull()
    expect(TdeDirector.planetObstacle(0.9, null)).toBeNull()
  })
})

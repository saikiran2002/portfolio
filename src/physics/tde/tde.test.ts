import { describe, expect, it } from 'vitest'
import { circularEnergy } from '../kerr/kerr'
import {
  advance, captureAngularMomentum, carterQ, fromLocal, keplerLocalSpeed, makeParticles, norm, parabolicPericenter,
  releaseAt, restFrame, startParabolic, toLocal,
} from './geodesic'

describe('Kerr timelike geodesics', () => {
  it('conserves the Carter constant and the unit-mass constraint on a tilted orbit round a fast-spinning hole', () => {
    const a = 0.9
    const p = makeParticles(1)
    startParabolic(a, p, 0, 4.6, 1.0, 40, 0.7, 0.3)
    const Q0 = carterQ(a, p.th[0], p.pth[0], p.E[0], p.L[0])
    expect(norm(a, p.r[0], p.th[0], p.pr[0], p.pth[0], 1, p.L[0])).toBeCloseTo(-1, 10)
    let rmin = 1e9
    for (let k = 0; k < 4000; k++) {
      advance(a, p, 0, 0.1)
      rmin = Math.min(rmin, p.r[0])
    }
    expect(p.r[0]).toBeGreaterThan(30) // it swung past and is leaving again
    expect(Math.abs(carterQ(a, p.th[0], p.pth[0], 1, p.L[0]) / Q0 - 1)).toBeLessThan(1e-6)
    expect(norm(a, p.r[0], p.th[0], p.pr[0], p.pth[0], 1, p.L[0])).toBeCloseTo(-1, 6)
    expect(rmin).toBeCloseTo(parabolicPericenter(a, 4.6, 1.0)!, 3)
  })

  it('captures parabolic orbits below the known critical angular momenta', () => {
    expect(captureAngularMomentum(0, 0.4)).toBeCloseTo(4, 4)
    expect(captureAngularMomentum(0.9, 0)).toBeCloseTo(2 * (1 + Math.sqrt(0.1)), 4)
    expect(captureAngularMomentum(0.9, Math.PI)).toBeCloseTo(2 * (1 + Math.sqrt(1.9)), 4)
  })

  it('reproduces the relativistic pericentre advance 6π/ℓ² of a wide parabolic orbit', () => {
    const p = makeParticles(1)
    const ell = 14
    const r0 = 4000
    startParabolic(0, p, 0, ell, 0, r0, 0, 0)
    let guard = 0
    while ((p.pr[0] < 0 || p.r[0] < r0) && guard++ < 1e7) advance(0, p, 0, 0.02 * Math.pow(p.r[0], 1.5))
    // Newton: the angle swept between r0 inbound and r0 outbound is 2ν with cos ν = ℓ²/r0 − 1
    const newton = 2 * Math.acos((ell * ell) / r0 - 1)
    const extra = p.ph[0] - newton - (p.r[0] - r0) * (ell / (r0 * r0)) / Math.sqrt(2 / r0)
    expect(extra).toBeGreaterThan(0.9 * ((6 * Math.PI) / (ell * ell)))
    expect(extra).toBeLessThan(1.25 * ((6 * Math.PI) / (ell * ell)))
  })

  it('keeps gas on a circular orbit, with the textbook energy, when started at the Keplerian speed', () => {
    for (const a of [0, 0.9]) {
      const p = makeParticles(1)
      p.r[0] = 8
      p.th[0] = Math.PI / 2
      fromLocal(a, p, 0, 0, 0, keplerLocalSpeed(a, 8))
      expect(p.E[0]).toBeCloseTo(circularEnergy(8, a), 9)
      for (let k = 0; k < 2000; k++) advance(a, p, 0, 0.1)
      expect(p.r[0]).toBeCloseTo(8, 6)
      const v = toLocal(a, 8, Math.PI / 2, p.pr[0], p.pth[0], p.E[0], p.L[0])
      expect(v.vph).toBeCloseTo(keplerLocalSpeed(a, 8), 8)
    }
  })
})

describe('Releasing a star at the tidal radius', () => {
  it('gives each piece the orbital energy of its own position: spread ≈ R/r², half bound, half unbound', () => {
    const a = 0.9
    const rt = 17.8
    const R = 0.11
    const p = makeParticles(2001)
    startParabolic(a, p, 0, 4.9, 0.8, rt, 0.4, 1.1)
    const f = restFrame(a, p, 0)
    let bound = 0
    let emax = 0
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
    for (let i = 1; i <= 2000; i++) {
      let x = 2, y = 2, z = 2
      while (x * x + y * y + z * z > 1) { x = rnd(); y = rnd(); z = rnd() }
      releaseAt(a, f, p, i, R * x, R * y, R * z)
      expect(norm(a, p.r[i], p.th[i], p.pr[i], p.pth[i], p.E[i], p.L[i])).toBeCloseTo(-1, 9)
      if (p.E[i] < 1) bound++
      emax = Math.max(emax, Math.abs(p.E[i] - 1))
    }
    expect(bound / 2000).toBeGreaterThan(0.45)
    expect(bound / 2000).toBeLessThan(0.55)
    // Newtonian estimate R/r² with a modest relativistic boost at 18 M
    expect(emax / (R / (rt * rt))).toBeGreaterThan(0.9)
    expect(emax / (R / (rt * rt))).toBeLessThan(1.4)
  })

  it('leaves the pieces at rest relative to one another where there is no tide', () => {
    const p = makeParticles(3)
    startParabolic(0, p, 0, 300, 0.5, 2e5, 0.3, 0.2)
    const f = restFrame(0, p, 0)
    releaseAt(0, f, p, 1, 0.5, 0, 0)
    releaseAt(0, f, p, 2, 0, 0, 0)
    const sep = () => {
      const c = (i: number) => [p.r[i] * Math.sin(p.th[i]) * Math.cos(p.ph[i]), p.r[i] * Math.sin(p.th[i]) * Math.sin(p.ph[i]), p.r[i] * Math.cos(p.th[i])]
      const [u, v] = [c(1), c(2)]
      return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])
    }
    const s0 = sep()
    expect(s0).toBeCloseTo(0.5, 3)
    for (let k = 0; k < 50; k++) { advance(0, p, 1, 100); advance(0, p, 2, 100) }
    expect(sep()).toBeCloseTo(s0, 3)
  })
})

import { DEBRIS_STRIDE, DISK_NPHI, DISK_NR, STREAM_FLOOR, streamTemperature, TdeEngine, type TdePhase } from './engine'
import { buildLensTable, lensImage, traceRay } from './lensmap'
import { drawEncounter, laneEmden, makeRandom, samplePolytrope, starScale, STAR_TYPES, type Encounter } from './star'
import { horizonRadius } from './geodesic'

describe('Stars', () => {
  it('builds polytropes with the textbook central concentration', () => {
    // central density over mean density: 54.18 for n = 3 (Sun-like), 5.99 for n = 1.5
    for (const [n, conc] of [[3, 54.18], [1.5, 5.99]] as const) {
      const { x, m } = laneEmden(n)
      const k = 20
      expect(m[k] / x[k] ** 3 / conc).toBeGreaterThan(0.97)
      expect(m[k] / x[k] ** 3 / conc).toBeLessThan(1.03)
      expect(m[m.length - 1]).toBe(1)
    }
    // equal-mass sample of a Sun-like star: half of the mass sits inside about a quarter of the radius
    const pts = samplePolytrope(3, 4000, makeRandom(1))
    const radii = Array.from({ length: 4000 }, (_, i) => Math.hypot(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2])).sort((p, q) => p - q)
    expect(radii[2000]).toBeGreaterThan(0.2)
    expect(radii[2000]).toBeLessThan(0.34)
    expect(radii[3999]).toBeLessThanOrEqual(1)
  })

  it('puts the tidal radius of the Sun at about 18 M for Sagittarius A* and inside the horizon for M87*', () => {
    const sgr = starScale(STAR_TYPES[0], 4.3e6)
    expect(sgr.radius).toBeCloseTo(0.1096, 3)
    expect(sgr.tidal).toBeCloseTo(17.8, 1)
    const m87 = starScale(STAR_TYPES[0], 6.5e9)
    expect(m87.tidal).toBeLessThan(horizonRadius(0.9))
    const rnd = makeRandom(5)
    for (let k = 0; k < 20; k++) expect(drawEncounter(0.9, 6.5e9, rnd).kind).toBe('swallow')
  })

  it('draws encounters that are deep enough to destroy the star, with a minority of direct plunges', () => {
    const rnd = makeRandom(2)
    let plunges = 0
    for (let k = 0; k < 300; k++) {
      const e = drawEncounter(0.9, 4.3e6, rnd)
      if (e.kind === 'plunge') plunges++
      else {
        expect(e.kind).toBe('disrupt')
        expect(e.beta!).toBeGreaterThanOrEqual(Math.max(1, e.star.betaFull) * 0.999)
        expect(e.pericenter!).toBeGreaterThan(horizonRadius(0.9))
      }
    }
    expect(plunges).toBeGreaterThan(30)
    expect(plunges).toBeLessThan(150)
  })
})

describe('Tidal disruption event', () => {
  const sunAtSgrA = (kind: Encounter['kind'], seed: number): Encounter => {
    const rnd = makeRandom(seed)
    let enc = drawEncounter(0.9, 4.3e6, rnd, STAR_TYPES[0])
    for (let k = 0; k < 200 && enc.kind !== kind; k++) enc = drawEncounter(0.9, 4.3e6, rnd, STAR_TYPES[0])
    expect(enc.kind).toBe(kind)
    return enc
  }

  it('follows a star from disruption through fall-back to the last gas draining into the hole', () => {
    const eng = new TdeEngine(1500, 11)
    eng.spin = 0.9
    const enc = sunAtSgrA('disrupt', 7)
    eng.start(enc, 25.2)
    const seen: TdePhase[] = []
    let atAway: { escaped: number; diskMax: number } | null = null
    let diskMax = 0
    let meanWeightLate = 1
    for (let s = 0; s < 40000 && eng.active; s++) {
      eng.step(0.2)
      if (seen[seen.length - 1] !== eng.phase) {
        seen.push(eng.phase)
        if (eng.phase === 'away') atAway = { escaped: eng.counts.escaped, diskMax: Math.max(...eng.disk) }
        if (eng.phase === 'afterglow') {
          let w = 0, k = 0
          for (let i = 0; i < eng.n; i++) if (eng.state[i] === 2) { w += eng.weight[i]; k++ }
          meanWeightLate = w / k
        }
      }
      if (s % 50 === 0) for (const v of eng.disk) if (v > diskMax) diskMax = v
    }
    expect(seen).toEqual(['approach', 'disruption', 'away', 'fallback', 'afterglow', 'idle'])
    const c = eng.counts
    expect(c.total).toBe(1500)
    // the frozen-in spread of energies leaves about half of the star bound
    expect(c.bound / c.total).toBeGreaterThan(0.42)
    expect(c.bound / c.total).toBeLessThan(0.58)
    // everything unbound has left by the time the wait for the fall-back begins; nothing was lost on the way
    expect(atAway!.escaped).toBe(c.total - c.bound)
    // the dense fresh debris does not notice the disk
    expect(atAway!.diskMax).toBe(0)
    // the most-bound debris returns after roughly 2π (r_t²/2R)^(3/2), later for a centrally concentrated star
    const analytic = 2 * Math.PI * Math.pow(enc.scale.tidal ** 2 / (2 * enc.scale.radius), 1.5)
    expect(eng.tMin / analytic).toBeGreaterThan(1)
    expect(eng.tMin / analytic).toBeLessThan(3.5)
    expect(eng.tFirst).toBeGreaterThan(0.8 * analytic)
    expect(eng.tFirst).toBeLessThan(eng.tMin * 1.2)
    expect(eng.eventTime / eng.tMin).toBeGreaterThan(20)
    // most of the bound half came back within the time followed, and what came back ended in the hole
    expect(c.returned).toBeGreaterThan(0.5 * c.bound)
    expect(c.returned).toBeLessThanOrEqual(c.bound)
    expect(c.swallowed).toBeGreaterThan(0.5 * c.returned)
    expect(c.swallowed).toBeLessThanOrEqual(c.returned)
    expect(c.free).toBe(0)
    // late arrivals stand for a thinner stream, and returning debris heated the disk where it crossed
    expect(meanWeightLate).toBeLessThan(0.5)
    expect(diskMax).toBeGreaterThan(0.01)
    expect(eng.disk.length).toBe(DISK_NR * DISK_NPHI)
  })

  it('gives the classic fall-back curve: a rise, a peak and a decline close to t^(-5/3)', () => {
    const eng = new TdeEngine(12000, 3)
    eng.spin = 0.9
    eng.start(sunAtSgrA('disrupt', 7), 25.2)
    for (let s = 0; s < 4000 && eng.phase === 'approach'; s++) eng.step(0.2)
    expect(eng.phase).toBe('disruption')
    const t = Array.from(eng.curveT, (v) => v / eng.tMin)
    const rate = Array.from(eng.curveRate)
    const peak = t[rate.indexOf(Math.max(...rate))]
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThan(6)
    // least-squares slope of log rate against log t at late times
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0
    for (let k = 0; k < t.length; k++) {
      if (t[k] < 10 || rate[k] <= 0) continue
      const x = Math.log(t[k]), y = Math.log(rate[k])
      n++; sx += x; sy += y; sxx += x * x; sxy += x * y
    }
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx)
    expect(slope).toBeGreaterThan(-5 / 3 - 0.3)
    expect(slope).toBeLessThan(-5 / 3 + 0.3)
  })

  it('sends the debris of a star aimed inside the capture limit straight into the hole', () => {
    const eng = new TdeEngine(800, 5)
    eng.spin = 0.9
    eng.start(sunAtSgrA('plunge', 4), 25.2)
    for (let s = 0; s < 20000 && eng.active; s++) eng.step(0.2)
    expect(eng.phase).toBe('idle')
    expect(eng.counts.swallowed).toBeGreaterThan(0.9 * eng.counts.total)
  })

  it('lets M87* swallow a Sun-like star whole', () => {
    const eng = new TdeEngine(500, 5)
    eng.spin = 0.9
    const enc = drawEncounter(0.9, 6.5e9, makeRandom(8), STAR_TYPES[0])
    eng.start(enc, 25.2)
    const seen = new Set<TdePhase>()
    for (let s = 0; s < 20000 && eng.active; s++) {
      eng.step(0.2)
      seen.add(eng.phase)
    }
    expect(seen.has('disruption')).toBe(false)
    expect(eng.counts.swallowed).toBe(500)
    expect(eng.phase).toBe('idle')
  })

  it('conserves momentum when crossing streams collide, and turns the lost motion into heat', () => {
    const a = 0.9
    const eng = new TdeEngine(400, 1)
    eng.spin = a
    eng.rDom = 25
    const rnd = makeRandom(3)
    for (let i = 0; i < 400; i++) {
      eng.state[i] = 2
      eng.weight[i] = i % 2 ? 1 : 0.4
      // two streams through the same small region, crossing at a wide angle
      eng.p.r[i] = 10 + 0.2 * (rnd() - 0.5)
      eng.p.th[i] = 1.2 + 0.02 * (rnd() - 0.5)
      eng.p.ph[i] = 0.5 + 0.02 * (rnd() - 0.5)
      if (i % 2) fromLocal(a, eng.p, i, -0.3, 0.05, 0.25)
      else fromLocal(a, eng.p, i, 0.1, -0.2, 0.3)
    }
    const totals = () => {
      const m = [0, 0, 0]
      let ke = 0, heat = 0
      for (let i = 0; i < 400; i++) {
        const { p } = eng
        const v = toLocal(a, p.r[i], p.th[i], p.pr[i], p.pth[i], p.E[i], p.L[i])
        const sn = Math.sin(p.th[i]), cs = Math.cos(p.th[i]), cp = Math.cos(p.ph[i]), sp = Math.sin(p.ph[i])
        const vx = v.vr * sn * cp + v.vth * cs * cp - v.vph * sp
        const vy = v.vr * sn * sp + v.vth * cs * sp + v.vph * cp
        const vz = v.vr * cs - v.vth * sn
        const w = eng.weight[i]
        m[0] += w * vx; m[1] += w * vy; m[2] += w * vz
        ke += 0.5 * w * (vx * vx + vy * vy + vz * vz)
        heat += w * eng.heat[i]
      }
      return { m, ke, heat }
    }
    const before = totals()
    for (let k = 0; k < 5; k++) eng.collide(0.5)
    const after = totals()
    for (let q = 0; q < 3; q++) expect(after.m[q]).toBeCloseTo(before.m[q], 6)
    expect(after.ke).toBeLessThan(0.9 * before.ke)
    expect(after.heat).toBeGreaterThan(0)
    // energy bookkeeping: what the bulk motion lost is what the gas gained as heat
    expect((before.ke - after.ke) / after.heat).toBeGreaterThan(0.98)
    expect((before.ke - after.ke) / after.heat).toBeLessThan(1.02)
  })
})

describe('How the stream looks', () => {
  it('cools as it is stretched and heats when squeezed, as an ideal gas expanding without heat exchange', () => {
    // T ∝ ρ^(2/3) and ρ ∝ 1/s: stretched 8 times, the temperature falls by a factor 4
    expect(streamTemperature(8000, 8)).toBeCloseTo(2000, 6)
    expect(streamTemperature(5772, 1)).toBe(5772)
    expect(streamTemperature(5772, 0.5)).toBeCloseTo(5772 * Math.pow(2, 2 / 3), 6)
    // no cooler than the floor, and a body that starts cooler than it does not warm up
    expect(streamTemperature(5772, 1000)).toBe(STREAM_FLOOR)
    expect(streamTemperature(1500, 100)).toBe(1500)
    // squeezing is bounded (pairs can pass right by each other)
    expect(streamTemperature(5772, 0)).toBeCloseTo(streamTemperature(5772, 0.25), 9)
  })

  it('stretches the stream after the disruption, turns it red as it thins, and bridges only near neighbours', () => {
    const rnd = makeRandom(5)
    let enc = drawEncounter(0.9, 4.3e6, rnd, STAR_TYPES[0])
    for (let k = 0; k < 200 && enc.kind !== 'disrupt'; k++) enc = drawEncounter(0.9, 4.3e6, rnd, STAR_TYPES[0])
    const eng = new TdeEngine(1500, 3)
    eng.spin = 0.9
    eng.start(enc, 25)
    let stretchLate = 0
    let coolLate = 0
    for (let s = 0; s < 6000 && eng.phase !== 'away'; s++) {
      eng.step(0.1)
      const n = eng.collect()
      if (eng.phase !== 'disruption' || eng.eventTime < 120) continue
      let sum = 0, k = 0, cool = 0, drawn = 0
      for (let i = 0; i < eng.n; i++) if (eng.state[i] === 2) { sum += eng.stretchOf(i); k++ }
      for (let j = 0; j < n; j++) {
        const o = j * DEBRIS_STRIDE
        drawn++
        if (eng.render[o + 8] < 0.75 * enc.star.teff) cool++
        // a bridge never reaches across more than a fraction of the piece's distance from the hole
        if (eng.render[o + 11] > 0) {
          const P = (r: number, th: number, ph: number) => [r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th)]
          const A = P(eng.render[o], eng.render[o + 1], eng.render[o + 2])
          const B = P(eng.render[o + 11], eng.render[o + 12], eng.render[o + 13])
          expect(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])).toBeLessThan(0.3 * eng.render[o] + 1e-9)
        }
      }
      stretchLate = sum / k
      coolLate = cool / drawn
      break
    }
    // the tide has drawn the star out: neighbours along the stream are much farther apart than at the start
    expect(stretchLate).toBeGreaterThan(2)
    // and most of the stream has cooled well below the star's surface temperature
    expect(coolLate).toBeGreaterThan(0.5)
  })

  it('reads a state pushed off its mass shell as moving just under the speed of light, not faster', () => {
    const a = 0.9
    // gas close to the spin axis with angular momentum it cannot have there: L / sin θ blows up
    const v = toLocal(a, 6, 1e-4, 0.1, 0.2, 0.95, 3)
    expect(Math.hypot(v.vr, v.vth, v.vph)).toBeLessThan(1)
    // and fromLocal leaves a piece as it is when handed a speed of light or more
    const p = makeParticles(1)
    startParabolic(a, p, 0, 4.6, 0.3, 30, 0.7, 0.3)
    const E = p.E[0]
    fromLocal(a, p, 0, 0.9, 0.9, 0.9)
    expect(p.E[0]).toBe(E)
  })
})

describe('Lens map: where a point near the hole appears on screen', () => {
  const PX = 4.5e-4 // one drawn pixel at the default field of view, in radians

  /** send photons back from random screen directions and ask the map where points on their paths appear */
  const errors = (a: number, incl: number, opts?: Parameters<typeof buildLensTable>[3]) => {
    const D = 28
    const thc = (incl * Math.PI) / 180
    const table = buildLensTable(a, D, thc, opts)
    const rnd = makeRandom(11)
    const errs: number[][] = [[], []]
    for (let k = 0; k < 500; k++) {
      // half of the rays anywhere on screen, half grazing the hole (those wind far enough for a second image)
      const alpha = k % 2 ? 0.03 + 0.6 * rnd() : Math.asin((4.6 + 2.6 * rnd()) / D)
      const beta = 2 * Math.PI * rnd()
      const pts: number[][] = []
      traceRay(a, D, thc, alpha, beta, 40, undefined, (x, y, z) => pts.push([x, y, z]), 0.01)
      // angle swept round the hole so far, at each point of the path
      let s = 0
      const swept = pts.map((q, i) => {
        if (i) {
          const o = pts[i - 1]
          const c = (q[0] * o[0] + q[1] * o[1] + q[2] * o[2]) / (Math.hypot(...q) * Math.hypot(...o))
          s += Math.acos(Math.max(-1, Math.min(1, c)))
        }
        return s
      })
      for (const layer of [0, 1] as const) {
        if (layer >= table.layers) continue
        const want = layer ? Math.PI * (1.08 + 0.8 * rnd()) : Math.PI * (0.05 + 0.87 * rnd())
        const i = swept.findIndex((v) => v >= want)
        if (i < 0) continue
        const [x, y, z] = pts[i]
        const r = Math.hypot(x, y, z)
        if (r < 2.4 || r > 26) continue
        const im = lensImage(table, r, Math.acos(z / r), Math.atan2(y, x), layer)
        if (!im) continue
        let db = im.beta - beta
        db -= 2 * Math.PI * Math.round(db / (2 * Math.PI))
        errs[layer].push(Math.hypot(im.alpha - alpha, Math.sin(alpha) * db) / PX)
      }
    }
    return errs.map((e) => {
      const q = [...e].sort((x, y) => x - y)
      return { n: q.length, med: q[Math.floor(q.length / 2)], p90: q[Math.floor(q.length * 0.9)] }
    })
  }

  for (const [a, incl] of [[0, 60], [0.9, 82]] as const) {
    it(`finds the direct and the second image to within pixels (spin ${a}, inclination ${incl}°)`, () => {
      const [direct, second] = errors(a, incl)
      console.log(`a=${a} i=${incl}`, JSON.stringify(direct), JSON.stringify(second))
      expect(direct.n).toBeGreaterThan(250)
      expect(direct.med).toBeLessThan(1)
      expect(direct.p90).toBeLessThan(3)
      expect(second.n).toBeGreaterThan(40)
      expect(second.med).toBeLessThan(3.5)
    })
  }

  it('stays accurate with the smaller table used on phones', () => {
    const [direct] = errors(0.9, 82, { detail: 0.6, nbeta: 32, n: 48, nr: 48, layers: 1 })
    console.log('phone', JSON.stringify(direct))
    expect(direct.n).toBeGreaterThan(250)
    expect(direct.med).toBeLessThan(1.5)
    expect(direct.p90).toBeLessThan(5)
  })
})

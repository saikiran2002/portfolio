import { describe, expect, it } from 'vitest'
import { eddingtonWatts, starWatts, TdeDirector } from './director'
import { TdeEngine } from './engine'
import { drawEncounter, makeRandom, STAR_TYPES, type Encounter } from './star'
import { orbitSwing, planTight, SWING_MAX, SWING_MIN, TIGHT_APO, TIGHT_REACH, TIGHT_SIZE, tightObstacle, tightScale } from './tightStar'

const SGR_A = 4.3e6
const sun = STAR_TYPES.find((t) => t.id === 'sun')!
const dwarf = STAR_TYPES.find((t) => t.id === 'dwarf')!
const astar = STAR_TYPES.find((t) => t.id === 'astar')!

/** a red dwarf on its tight orbit round Sagittarius A*, ready for the engine */
function tightDwarf(spin: number, seed: number) {
  const rnd = makeRandom(seed)
  const plan = planTight(spin, dwarf, SGR_A, rnd)!
  const drawn = drawEncounter(spin, SGR_A, rnd, dwarf)
  const enc: Encounter = {
    ...drawn,
    kind: 'disrupt',
    scale: { ...drawn.scale, radius: plan.scale.radius },
    pericenter: plan.orbit.peri,
    beta: plan.scale.tidal / plan.orbit.peri,
  }
  return { plan, enc }
}

describe('Stars on a tight orbit: which fit, and on what orbit', () => {
  it('lets a red dwarf round Sagittarius A* be shown in one take, but not a Sun-like or A-type star', () => {
    expect(tightObstacle(dwarf, 0.9, SGR_A)).toBeNull()
    // their tidal radii (17.8 and 24 M) put an orbit reaching 2 r_t outside the picture
    expect(tightObstacle(sun, 0.9, SGR_A)).toMatch(/does not fit the picture/)
    expect(tightObstacle(astar, 0.9, SGR_A)).toMatch(/does not fit the picture/)
    for (const t of [sun, astar]) expect(TIGHT_APO * tightScale(t, SGR_A).tidal).toBeGreaterThan(TIGHT_REACH)
    // M87*: every star's tidal radius is at or inside the horizon
    for (const t of STAR_TYPES) expect(tightObstacle(t, 0.9, 6.5e9)).toMatch(/horizon/)
    // a hole of ten million Suns with no spin: no bound orbit turns the stream back without plunging or whirling
    expect(tightObstacle(dwarf, 0, 1e7)).toMatch(/no bound orbit/)
    expect(tightObstacle(dwarf, 0.9, 1e7)).toBeNull()
  })

  it('draws the star enlarged at its true density, so the tidal radius stays real', () => {
    const s = tightScale(dwarf, SGR_A)
    expect(s.tidal).toBeCloseTo(8.5, 0)
    expect(s.radius / s.tidal).toBeCloseTo(TIGHT_SIZE, 6)
    expect(s.enlarged).toBeGreaterThan(20)
    expect(s.enlarged).toBeLessThan(30)
  })

  it('chooses the closest point by spin, so that the orbit swings round by 120° to 200° each lap', () => {
    const peris: number[] = []
    for (const a of [0, 0.5, 0.9, 0.998]) {
      const plan = planTight(a, dwarf, SGR_A, makeRandom(1))!
      expect(plan).not.toBeNull()
      expect(plan.swing).toBeGreaterThanOrEqual(SWING_MIN)
      expect(plan.swing).toBeLessThanOrEqual(SWING_MAX)
      // deep enough to destroy the star completely, prograde and gently tilted
      expect(plan.orbit.peri).toBeLessThanOrEqual(plan.scale.tidal / dwarf.betaFull + 1e-6)
      expect(Math.abs(plan.orbit.inc)).toBeLessThan((15 * Math.PI) / 180)
      expect(plan.orbit.apo).toBeCloseTo(2 * plan.scale.tidal, 6)
      // the tilted orbit actually drawn swings round by about as much
      expect(Math.abs(orbitSwing(a, plan.orbit) - plan.swing)).toBeLessThan(20)
      peris.push(plan.orbit.peri)
    }
    // a hole that spins slowly drags the orbit round further for the same closest point: it has to stay farther out
    expect(peris[0]).toBeGreaterThan(peris[2])
  })
})

describe('A star on a tight orbit, start to finish', () => {
  it('keeps all of the star until r_t, then spreads its orbits by the frozen-in amount R/r_t²', () => {
    const { plan, enc } = tightDwarf(0.9, 4)
    const e = new TdeEngine(1500, 7)
    e.spin = 0.9
    e.start(enc, plan.rDom, plan)
    expect(e.counts.total).toBe(1500)
    let s = 0
    for (; s < 5000 && e.phase === 'approach'; s++) {
      e.step(0.3)
      expect(e.counts.swallowed).toBe(0)
    }
    expect(e.phase).toBe('disruption')
    let lo = Infinity, hi = -Infinity, free = 0
    for (let i = 0; i < e.n; i++) {
      if (e.state[i] !== 2) continue
      free++
      lo = Math.min(lo, e.p.E[i])
      hi = Math.max(hi, e.p.E[i])
    }
    expect(free).toBe(1500)
    const predicted = plan.scale.radius / plan.scale.tidal ** 2
    expect((hi - lo) / 2 / predicted).toBeGreaterThan(0.7)
    expect((hi - lo) / 2 / predicted).toBeLessThan(1.4)
    // every piece is bound: nothing of a star on a tight orbit escapes
    expect(hi).toBeLessThan(1)
    // the spread of orbital periods that follows (Kepler: P ∝ (1 − E²)^(−3/2))
    const P = (E: number) => 2 * Math.PI * Math.pow(1 - E * E, -1.5)
    expect(P(hi) / P(lo)).toBeGreaterThan(1.5)
  })

  it('winds its gas round, settles it into a circular ring, then swallows it, giving off 5 to 42% of m c²', () => {
    const { plan, enc } = tightDwarf(0.9, 4)
    const e = new TdeEngine(2000, 9)
    e.spin = 0.9
    e.start(enc, plan.rDom, plan)
    const ecc = () => {
      const v: number[] = []
      for (let i = 0; i < e.n; i++) {
        if (e.state[i] !== 2) continue
        // Newtonian estimate from energy and angular momentum: e² = 1 + 2 ε h²
        const eps = (e.p.E[i] ** 2 - 1) / 2
        v.push(Math.sqrt(Math.max(0, 1 + 2 * eps * e.p.L[i] ** 2)))
      }
      v.sort((x, y) => x - y)
      return v[v.length >> 1]
    }
    let eccAfterFirstLap = -1
    let eccSettled = 1
    let energy = 0
    let escaped = 0
    let steps = 0
    for (; steps < 20000 && e.active; steps++) {
      e.step(0.3)
      if (steps % 50 === 0) e.collect()
      if (e.tight && e.tight.laps === 1 && eccAfterFirstLap < 0 && e.phase === 'disruption' && e.eventTime > 100) eccAfterFirstLap = ecc()
      if (e.phase === 'disruption' && e.counts.swallowed > 0.3 * e.counts.total && e.counts.swallowed < 0.6 * e.counts.total) eccSettled = Math.min(eccSettled, ecc())
      energy = Math.max(energy, e.energy)
      escaped = e.counts.escaped
    }
    expect(e.active).toBe(false) // the event ends
    expect(eccAfterFirstLap).toBeGreaterThan(0.3)
    expect(eccSettled).toBeLessThan(0.5 * eccAfterFirstLap)
    expect(escaped).toBe(0)
    expect(energy).toBeGreaterThan(0.05)
    expect(energy).toBeLessThan(0.42)
  })

  it('is shown at one steady time-lapse from start to end, and its light is capped at the Eddington limit', () => {
    const d = new TdeDirector(true, 1e9)
    d.choice = 'dwarf'
    d.send('star')
    for (let k = 0; k < 600 && !d.engine.tight; k++) d.update(1 / 60, 0.9, SGR_A, 28, 14, 6)
    expect(d.engine.tight).not.toBeNull()
    const rate = d.rate
    // about one lap in 15 seconds at the standard disk pace
    expect(rate).toBeCloseTo(d.engine.tight!.orbit.period / 90, 6)
    for (let k = 0; k < 1200; k++) {
      d.update(1 / 60, 0.9, SGR_A, 28, 14, 6)
      if (!d.engine.tight) break
      expect(d.rate).toBe(rate)
    }
    const s = d.status()
    expect(s && s.body === 'star' && s.tight).toBeTruthy()
    // the raw power of a whole star far exceeds what can shine out
    expect(starWatts(1e-4, dwarf, SGR_A)).toBeGreaterThan(1e3 * eddingtonWatts(SGR_A))
    expect(eddingtonWatts(SGR_A) / 3.828e26).toBeCloseTo(1.41e11, -9)
    expect(d.flare()).toBeLessThanOrEqual(1)
  })

  it('holds the shocked ring up as a thick torus while its light is at the Eddington limit', () => {
    const d = new TdeDirector(true, 1e9)
    d.choice = 'dwarf'
    d.send('star')
    let most = 0
    let thick = 0
    for (let k = 0; k < 60 * 90 && (d.engine.tight || k < 60); k++) {
      d.update(1 / 60, 0.9, SGR_A, 28, 14, 6)
      const e = d.engine
      most = Math.max(most, e.trapped)
      if (k % 30 === 0 && e.trapped > 0.9) {
        const n = e.collect()
        // shocked gas is drawn as blobs up to a third of the ring's height, 0.3 of its radius
        for (let j = 0; j < n; j++) {
          const o = j * 15
          if (e.render[o + 9] > 0.08 * e.render[o]) thick++
        }
      }
    }
    expect(most).toBeGreaterThan(0.9)
    expect(thick).toBeGreaterThan(0)
  })

  it('still sends a star that does not fit on its far, months-long orbit when it is picked by name', () => {
    const d = new TdeDirector(true, 1e9)
    d.choice = 'sun'
    d.send('star')
    for (let k = 0; k < 60 && !d.engine.encounter; k++) d.update(1 / 60, 0.9, SGR_A, 28, 14, 6)
    expect(d.engine.encounter?.star.id).toBe('sun')
    expect(d.engine.tight).toBeNull()
  })
})

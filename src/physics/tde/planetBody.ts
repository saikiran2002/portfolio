/**
 * A planet made of pieces, and the forces that hold it together.
 *
 * Every piece follows its own Kerr geodesic: that is where the hole's tide comes from, nothing
 * about it is put in by hand. On top of that the pieces act on one another, in the planet's own
 * rest frame, where it is a slow, weak-field object:
 *
 *  - Gravity. Each piece is pulled toward the planet's centre by the mass of the pieces that are
 *    closer to the centre than it is (Newton's law for a round body), with the total kept at
 *    zero so that the planet cannot push itself along.
 *  - Pressure. Rock and iron resist being squeezed. Each piece is a soft ball: two that overlap
 *    push each other apart in proportion to the overlap, and lose part of their relative motion
 *    (which turns into heat). This is how rubble piles and tidally disrupted comets are modelled;
 *    pieces that are not touching do not feel each other, so the material has no tensile
 *    strength, as for a planet, whose rock is far too weak to matter against its own weight.
 *
 * Both are turned into a change of each piece's 4-momentum, kept at right angles to its
 * 4-velocity so that its rest mass stays what it is.
 *
 * The centre is where the planet's dense middle is: it is carried along with the pieces, not
 * steered. A piece that has drifted several planet radii away no longer belongs to the planet
 * and is handed over as free debris.
 */
import { fromCart, metricCart, toCart, type Particles } from './geodesic'
import { samplePlanet, type PlanetType } from './planet'

const BINS = 96
/** pieces out to this many planet radii feel its gravity; beyond that they are debris */
const REACH = 5
/** fraction of space filled by balls thrown together at random */
const PACK = 0.64
/** overlap of neighbouring pieces at the planet's centre, as a fraction of their spacing */
const SQUEEZE = 0.16
/** how much of their relative motion two colliding pieces lose (damping ratio of the contact) */
const DAMPING = 0.35

/* ---------- contact forces ---------- */

/**
 * Finds the pieces that touch and adds up the forces between them. The pieces are sorted into a
 * grid of cells one piece-diameter wide, so that only pieces in neighbouring cells have to be
 * compared (each pair once: a cell is compared with itself and with the 13 cells "ahead" of it).
 */
class Contacts {
  private start = new Int32Array(0)
  private cell: Int32Array
  private order: Int32Array
  private sc: Int32Array
  // copies in cell order, so that the inner loop runs through memory in a straight line
  private sx: Float64Array
  private sy: Float64Array
  private sz: Float64Array
  private su: Float64Array
  private sv: Float64Array
  private sw: Float64Array
  private ss: Float64Array
  private fx: Float64Array
  private fy: Float64Array
  private fz: Float64Array
  private sl: Float64Array
  private ahead = new Int32Array(4)

  constructor(n: number) {
    this.cell = new Int32Array(n)
    this.order = new Int32Array(n)
    this.sc = new Int32Array(n)
    const f = () => new Float64Array(n)
    this.sx = f(); this.sy = f(); this.sz = f()
    this.su = f(); this.sv = f(); this.sw = f()
    this.ss = f()
    this.fx = f(); this.fy = f(); this.fz = f()
    this.sl = f()
  }

  /**
   * `list[0..m)` are the pieces taking part; x, v hold 3 numbers per piece, size its contact
   * radius. Only pieces within `half` of the origin are looked at (farther out they are too
   * spread out to touch). Adds the force on each piece to `force` and the heat it gains per unit
   * time to `loss`.
   */
  run(
    list: Int32Array, m: number, x: Float64Array, v: Float64Array, size: Float32Array, width: number, half: number,
    stiff: number, damp: number, force: Float64Array, loss: Float64Array,
  ): void {
    const dim = Math.max(3, Math.min(72, Math.floor((2 * half) / width)))
    const w = (2 * half) / dim
    const inv = 1 / w
    const cells = dim * dim * dim
    if (this.start.length < cells + 2) this.start = new Int32Array(cells + 2)
    const { start, cell, order, sc, sx, sy, sz, su, sv, sw, ss, fx, fy, fz, sl, ahead } = this
    start.fill(0, 0, cells + 2)
    // which cell each piece is in (the outermost layer of cells is left empty, so that every
    // occupied cell has all its neighbours)
    for (let q = 0; q < m; q++) {
      const i = list[q]
      const ix = Math.floor((x[3 * i] + half) * inv)
      const iy = Math.floor((x[3 * i + 1] + half) * inv)
      const iz = Math.floor((x[3 * i + 2] + half) * inv)
      if (ix < 1 || iy < 1 || iz < 1 || ix > dim - 2 || iy > dim - 2 || iz > dim - 2) {
        cell[i] = -1
        continue
      }
      const c = (iz * dim + iy) * dim + ix
      cell[i] = c
      start[c + 1]++
    }
    // counting sort: afterwards the pieces of cell c are at start[c + 1] … start[c + 2] − 1
    for (let c = 0; c < cells; c++) start[c + 1] += start[c]
    const total = start[cells]
    start[cells + 1] = total
    for (let q = m - 1; q >= 0; q--) {
      const i = list[q]
      const c = cell[i]
      if (c >= 0) order[--start[c + 1]] = i
    }
    for (let at = 0; at < total; at++) {
      const i = order[at]
      sc[at] = cell[i]
      sx[at] = x[3 * i]
      sy[at] = x[3 * i + 1]
      sz[at] = x[3 * i + 2]
      su[at] = v[3 * i]
      sv[at] = v[3 * i + 1]
      sw[at] = v[3 * i + 2]
      ss[at] = size[i]
      fx[at] = fy[at] = fz[at] = sl[at] = 0
    }
    // Each pair is met once: a piece is compared with the rest of its own cell and with the 13
    // cells "ahead" of it. Cells next to each other along x are next to each other in the sorted
    // order, so those 14 cells are 5 unbroken runs.
    ahead[0] = dim
    ahead[1] = dim * dim - dim
    ahead[2] = dim * dim
    ahead[3] = dim * dim + dim
    for (let at = 0; at < total; at++) {
      const c = sc[at]
      const xi = sx[at], yi = sy[at], zi = sz[at], si = ss[at]
      const ui = su[at], vi = sv[at], wi = sw[at]
      let ax = 0, ay = 0, az = 0, al = 0
      for (let q = -1; q < 4; q++) {
        let j: number
        let end: number
        if (q < 0) {
          j = at + 1
          end = start[c + 3]
        } else {
          const c2 = c + ahead[q]
          j = start[c2]
          end = start[c2 + 3]
        }
        for (; j < end; j++) {
          const dx = xi - sx[j], dy = yi - sy[j], dz = zi - sz[j]
          const sum = si + ss[j]
          const d2 = dx * dx + dy * dy + dz * dz
          if (d2 >= sum * sum || d2 < 1e-24) continue
          const d = Math.sqrt(d2)
          const nx = dx / d, ny = dy / d, nz = dz / d
          // speed at which the two are moving apart
          const vn = (ui - su[j]) * nx + (vi - sv[j]) * ny + (wi - sw[j]) * nz
          const f = stiff * (sum - d) - damp * vn
          if (f <= 0) continue
          ax += f * nx
          ay += f * ny
          az += f * nz
          fx[j] -= f * nx
          fy[j] -= f * ny
          fz[j] -= f * nz
          const heat = 0.5 * damp * vn * vn
          al += heat
          sl[j] += heat
        }
      }
      fx[at] += ax
      fy[at] += ay
      fz[at] += az
      sl[at] += al
    }
    for (let at = 0; at < total; at++) {
      const i = order[at]
      force[3 * i] += fx[at]
      force[3 * i + 1] += fy[at]
      force[3 * i + 2] += fz[at]
      loss[i] += sl[at]
    }
  }
}

/* ---------- the planet at rest ---------- */

/** A planet in equilibrium, in units of its own radius and mass (G = 1) */
export interface PlanetModel {
  count: number
  /** where each piece sits, 3 numbers per piece */
  xi: Float32Array
  /** contact radius of each piece */
  size: Float32Array
  layer: Uint8Array
  /** force per unit overlap between two touching pieces */
  stiff: number
  /** largest contact radius */
  sizeMax: number
  /** where each layer ends, as measured on the settled planet */
  edges: number[]
}

/**
 * Lets a planet settle: pieces are thrown in at random, layer by layer, and then left to find
 * their balance between gravity and their neighbours' push, with their motion damped away. The
 * result is rescaled so that its radius is exactly 1. Runs in slices (`work`) so that the page
 * stays responsive.
 */
export class PlanetBuilder {
  readonly count: number
  done = false
  model: PlanetModel | null = null
  steps = 0
  /** mean square speed of the pieces at the last step */
  motion = 0
  private x: Float64Array
  private v: Float64Array
  private force: Float64Array
  private loss: Float64Array
  private size: Float32Array
  private layer: Uint8Array
  private list: Int32Array
  private dist: Float64Array
  private hist = new Float64Array(BINS + 1)
  private contacts: Contacts
  private stiff: number
  private sizeMax = 0
  private dt: number
  private type: PlanetType
  private quiet = 0

  constructor(type: PlanetType, count: number, rnd: () => number) {
    this.type = type
    this.count = count
    const s = samplePlanet(type, count, rnd)
    this.x = Float64Array.from(s.xi)
    this.v = new Float64Array(3 * count)
    this.force = new Float64Array(3 * count)
    this.loss = new Float64Array(count)
    this.layer = s.layer
    this.size = new Float32Array(count)
    this.list = Int32Array.from({ length: count }, (_, i) => i)
    this.dist = new Float64Array(count)
    this.contacts = new Contacts(count)
    const layers = type.layers
    const inLayer = layers.map(() => 0)
    for (let i = 0; i < count; i++) inLayer[s.layer[i]]++
    const radius = layers.map((l, k) => Math.cbrt((PACK * (l.to ** 3 - (k ? layers[k - 1].to ** 3 : 0))) / Math.max(inLayer[k], 1)))
    for (let i = 0; i < count; i++) this.size[i] = radius[s.layer[i]]
    this.sizeMax = Math.max(...radius)
    // Stiffness: the weight on a piece at the centre (pressure × the area it holds up, with the
    // pressure of a uniform ball, 3/8π in these units, doubled for the dense core) squeezes it
    // into its neighbours by SQUEEZE of their spacing
    const spacing = Math.cbrt((4 * Math.PI) / 3 / count)
    this.stiff = (0.25 * spacing) / SQUEEZE
    // a tenth of the fastest oscillation of two pieces in contact (mass of a piece: 1/count)
    this.dt = 0.25 / Math.sqrt(2 * this.stiff * count)
  }

  /** work for about `ms` milliseconds; true once the planet is ready */
  work(ms: number): boolean {
    const t0 = performance.now()
    while (!this.done) {
      for (let k = 0; k < 4 && !this.done; k++) this.step()
      if (performance.now() - t0 >= ms) break
    }
    return this.done
  }

  private step(): void {
    const { count, x, v, force, loss, dist, hist, size, list, dt } = this
    const mu = 1 / count
    // keep the middle of the planet at the origin
    let cx = 0, cy = 0, cz = 0
    for (let i = 0; i < count; i++) {
      cx += x[3 * i]
      cy += x[3 * i + 1]
      cz += x[3 * i + 2]
    }
    cx /= count
    cy /= count
    cz /= count
    hist.fill(0)
    const h = 2 / BINS
    for (let i = 0; i < count; i++) {
      const x1 = (x[3 * i] -= cx), x2 = (x[3 * i + 1] -= cy), x3 = (x[3 * i + 2] -= cz)
      const d = Math.sqrt(x1 * x1 + x2 * x2 + x3 * x3)
      dist[i] = d
      hist[Math.min(BINS - 1, Math.floor(d / h))]++
    }
    let run = 0
    for (let b = 0; b <= BINS; b++) {
      const q = hist[b]
      hist[b] = run
      run += q
    }
    force.fill(0)
    loss.fill(0)
    const damp = 2 * 0.7 * Math.sqrt(0.5 * this.stiff * mu)
    this.contacts.run(list, count, x, v, size, 2 * this.sizeMax, 1.5, this.stiff, damp, force, loss)
    let kinetic = 0
    // the motion is also damped as a whole, a little faster than the planet rings
    const drag = Math.exp(-6 * dt)
    for (let i = 0; i < count; i++) {
      const d = dist[i]
      const fb = d / h
      const b = Math.min(BINS - 1, Math.floor(fb))
      const part = b === 0 ? fb * fb * fb : fb - b
      const inside = mu * (hist[b] + (hist[b + 1] - hist[b]) * part)
      const g = -inside / Math.max(d * d * d, 1e-9)
      for (let q = 0; q < 3; q++) {
        const w = (v[3 * i + q] + (force[3 * i + q] / mu + g * x[3 * i + q]) * dt) * drag
        v[3 * i + q] = w
        x[3 * i + q] += w * dt
        kinetic += w * w
      }
    }
    this.steps++
    this.motion = kinetic / count
    // settled once the pieces creep at less than a hundredth of the planet's escape speed
    if (this.motion < 5e-5) this.quiet++
    else this.quiet = 0
    if ((this.quiet > 20 && this.steps > 300) || this.steps >= 2500) this.finish()
  }

  private finish(): void {
    const { count, x, size, layer, dist } = this
    const layers = this.type.layers
    // Radius. The pieces are balls, so the surface is bumpy; the radius is taken to be where the
    // surface would be if the outer layer ran on at its own density until all the mass is inside
    // (measured between the 70th and 90th percentile of mass).
    const sorted = Float64Array.from(dist).sort()
    const r70 = sorted[Math.floor(0.7 * count)]
    const r90 = sorted[Math.floor(0.9 * count)]
    const R = Math.cbrt(r90 ** 3 + (0.1 * (r90 ** 3 - r70 ** 3)) / 0.2)
    const xi = new Float32Array(3 * count)
    for (let i = 0; i < 3 * count; i++) xi[i] = x[i] / R
    const out = new Float32Array(count)
    for (let i = 0; i < count; i++) out[i] = size[i] / R
    const edges = layers.map((_, k) => {
      let far = 0
      let near = Infinity
      for (let i = 0; i < count; i++) {
        if (layer[i] === k) far = Math.max(far, dist[i])
        else if (layer[i] === k + 1) near = Math.min(near, dist[i])
      }
      return k === layers.length - 1 ? 1 : (0.5 * (far + near)) / R
    })
    // lengths shrink by R; the balance of forces is kept if the stiffness grows by R³
    this.model = { count, xi, size: out, layer, stiff: this.stiff * R ** 3, sizeMax: this.sizeMax / R, edges }
    this.done = true
  }
}

/* ---------- the planet near the hole ---------- */

export class PlanetBody {
  /** radius (M) and mass (hole masses) of the planet as simulated */
  radius = 0
  mass = 0
  /** mass of one piece */
  piece = 0
  /** pieces still within two radii of the centre, in all and per layer */
  held = 0
  heldLayer: number[] = []
  totalLayer: number[] = []
  /** contact radius of each piece (M) and the spring between touching pieces */
  readonly size: Float32Array
  sizeMax = 0
  stiff = 0
  /** heat each piece has gained from being kneaded by the tide, per unit mass (c² = 1) */
  readonly warm: Float32Array
  /** set once too few pieces are left in the middle to say where the centre is */
  adrift = false
  private xi: Float64Array
  private vel: Float64Array
  private force: Float64Array
  private loss: Float64Array
  private u: Float64Array
  private trig: Float64Array
  private dist: Float64Array
  private pull: Float64Array
  private list: Int32Array
  private contacts: Contacts
  private hist = new Float64Array(BINS + 1)
  private g = new Float64Array(16)
  private e = [new Float64Array(4), new Float64Array(4), new Float64Array(4)]
  private ec = [new Float64Array(4), new Float64Array(4), new Float64Array(4)]

  constructor(n: number) {
    this.xi = new Float64Array(3 * n)
    this.vel = new Float64Array(3 * n)
    this.force = new Float64Array(3 * n)
    this.loss = new Float64Array(n)
    this.u = new Float64Array(4 * n)
    this.trig = new Float64Array(4 * n)
    this.dist = new Float64Array(n)
    this.pull = new Float64Array(n)
    this.list = new Int32Array(n)
    this.size = new Float32Array(n)
    this.warm = new Float32Array(n)
    this.contacts = new Contacts(n)
  }

  /** an orthonormal frame at rest with the centre: e[a][μ], and the same with the index lowered */
  private frame(a: number, x: number[], u: number[]): void {
    const { g, e, ec } = this
    metricCart(a, x[1], x[2], x[3], g)
    const dot = (v: ArrayLike<number>, w: ArrayLike<number>) => {
      let s = 0
      for (let m = 0; m < 4; m++) for (let k = 0; k < 4; k++) s += g[4 * m + k] * v[m] * w[k]
      return s
    }
    for (let k = 0; k < 3; k++) {
      const v = e[k]
      v.fill(0)
      v[k + 1] = 1
      const vu = dot(v, u)
      for (let m = 0; m < 4; m++) v[m] += vu * u[m]
      for (let q = 0; q < k; q++) {
        const c = dot(v, e[q])
        for (let m = 0; m < 4; m++) v[m] -= c * e[q][m]
      }
      const len = Math.sqrt(dot(v, v))
      for (let m = 0; m < 4; m++) v[m] /= len
    }
    for (let k = 0; k < 3; k++) for (let m = 0; m < 4; m++) {
      let s = 0
      for (let q = 0; q < 4; q++) s += g[4 * m + q] * e[k][q]
      ec[k][m] = s
    }
  }

  /**
   * One step of the planet's own forces acting for dt (M) on the pieces whose state is `bound`.
   * `c` is the slot of the centre. Pieces that have left are passed to `strip`.
   */
  kick(
    a: number, p: Particles, state: Uint8Array, layer: Uint8Array, n: number, c: number, bound: number, dt: number,
    strip: (i: number) => void,
  ): void {
    const { xi, vel, force, loss, u, trig, dist, pull, hist, list, e, ec, g, size, warm } = this
    const R = this.radius
    let { x: xc, u: uc } = toCart(a, p, c)
    this.frame(a, xc, uc)

    // where each piece is and how it moves in the planet's rest frame, and where the dense
    // middle has got to
    let k0 = 0
    let mx = 0, my = 0, mz = 0
    let m1 = 0, m2 = 0, m3 = 0
    const mu = [0, 0, 0, 0]
    const core2 = 0.25 * R * R
    for (let i = 0; i < n; i++) {
      if (state[i] !== bound) continue
      const r = p.r[i], th = p.th[i], ph = p.ph[i]
      const sn = Math.sin(th), cs = Math.cos(th), cp = Math.cos(ph), sp = Math.sin(ph)
      trig[4 * i] = sn
      trig[4 * i + 1] = cs
      trig[4 * i + 2] = cp
      trig[4 * i + 3] = sp
      const dx = r * sn * cp - xc[1], dy = r * sn * sp - xc[2], dz = r * cs - xc[3]
      const x1 = ec[0][1] * dx + ec[0][2] * dy + ec[0][3] * dz
      const x2 = ec[1][1] * dx + ec[1][2] * dy + ec[1][3] * dz
      const x3 = ec[2][1] * dx + ec[2][2] * dy + ec[2][3] * dz
      xi[3 * i] = x1
      xi[3 * i + 1] = x2
      xi[3 * i + 2] = x3
      // the piece's 4-velocity
      const sig = r * r + a * a * cs * cs
      const D = r * r - 2 * r + a * a
      const P = p.E[i] * (r * r + a * a) - a * p.L[i]
      const T = p.L[i] / sn - a * p.E[i] * sn
      const ut = (((r * r + a * a) * P) / D + a * T * sn) / sig
      const ur = (D * p.pr[i]) / sig
      const uth = p.pth[i] / sig
      const uph = ((a * P) / D + T / sn) / sig
      const ux = sn * cp * ur + r * cs * cp * uth - r * sn * sp * uph
      const uy = sn * sp * ur + r * cs * sp * uth + r * sn * cp * uph
      const uz = cs * ur - r * sn * uth
      u[4 * i] = ut
      u[4 * i + 1] = ux
      u[4 * i + 2] = uy
      u[4 * i + 3] = uz
      // its velocity as the planet sees it (slow, so no Lorentz factor is needed)
      vel[3 * i] = ec[0][0] * ut + ec[0][1] * ux + ec[0][2] * uy + ec[0][3] * uz
      vel[3 * i + 1] = ec[1][0] * ut + ec[1][1] * ux + ec[1][2] * uy + ec[1][3] * uz
      vel[3 * i + 2] = ec[2][0] * ut + ec[2][1] * ux + ec[2][2] * uy + ec[2][3] * uz
      if (x1 * x1 + x2 * x2 + x3 * x3 < core2) {
        k0++
        mx += dx
        my += dy
        mz += dz
        m1 += x1
        m2 += x2
        m3 += x3
        mu[0] += ut
        mu[1] += ux
        mu[2] += uy
        mu[3] += uz
      }
    }
    if (k0 >= 24) {
      // move the centre onto the middle of the planet and give it the middle's motion
      mx /= k0; my /= k0; mz /= k0
      m1 /= k0; m2 /= k0; m3 /= k0
      fromCart(a, p, c, xc[1] + mx, xc[2] + my, xc[3] + mz, mu.map((v) => v / k0))
      const moved = toCart(a, p, c)
      xc = moved.x
      uc = moved.u
      this.frame(a, xc, uc)
      this.adrift = false
    } else {
      m1 = m2 = m3 = 0
      this.adrift = true
    }

    // how much mass lies within each distance of the centre
    hist.fill(0)
    const h = (REACH * R) / BINS
    const reach2 = REACH * REACH * R * R
    const held2 = 4 * R * R
    let held = 0
    let m = 0
    const heldLayer = this.heldLayer
    heldLayer.fill(0)
    for (let i = 0; i < n; i++) {
      if (state[i] !== bound) continue
      const x1 = (xi[3 * i] -= m1), x2 = (xi[3 * i + 1] -= m2), x3 = (xi[3 * i + 2] -= m3)
      const d2 = x1 * x1 + x2 * x2 + x3 * x3
      if (d2 >= reach2) {
        strip(i)
        continue
      }
      const d = Math.sqrt(d2)
      dist[i] = d
      list[m++] = i
      force[3 * i] = force[3 * i + 1] = force[3 * i + 2] = 0
      loss[i] = 0
      hist[Math.min(BINS - 1, Math.floor(d / h))]++
      if (d2 < held2) {
        held++
        heldLayer[layer[i]]++
      }
    }
    this.held = held
    // cumulative: hist[b] = pieces inside bin b's inner edge
    let run = 0
    for (let b = 0; b <= BINS; b++) {
      const q = hist[b]
      hist[b] = run
      run += q
    }

    // pieces pressing on their neighbours
    const piece = this.piece
    const damp = 2 * DAMPING * Math.sqrt(0.5 * this.stiff * piece)
    this.contacts.run(list, m, xi, vel, size, 2 * this.sizeMax, 2.5 * R, this.stiff, damp, force, loss)

    // Gravity toward the centre. Pulling every piece toward one point is not quite a set of
    // equal and opposite pulls between pieces: where the planet is lopsided (a tail on one side)
    // the pulls would not add up to zero and the planet would push itself along. The leftover
    // is shared out evenly, so that the planet as a whole feels no force from itself.
    let g1 = 0, g2 = 0, g3 = 0
    for (let q = 0; q < m; q++) {
      const i = list[q]
      const d = dist[i]
      const fb = d / h
      const b = Math.min(BINS - 1, Math.floor(fb))
      // mass inside d: whole bins below, and this bin's share (as volume in the innermost bin)
      const part = b === 0 ? fb * fb * fb : fb - b
      const inside = piece * (hist[b] + (hist[b + 1] - hist[b]) * part)
      const gs = -inside / Math.max(d * d * d, 1e-12 * R * R * R)
      pull[i] = gs
      g1 += gs * xi[3 * i]
      g2 += gs * xi[3 * i + 1]
      g3 += gs * xi[3 * i + 2]
    }
    if (m > 0) {
      g1 /= m
      g2 /= m
      g3 /= m
    }
    for (let q = 0; q < m; q++) {
      const i = list[q]
      const gs = pull[i]
      const a1 = gs * xi[3 * i] - g1 + force[3 * i] / piece
      const a2 = gs * xi[3 * i + 1] - g2 + force[3 * i + 1] / piece
      const a3 = gs * xi[3 * i + 2] - g3 + force[3 * i + 2] / piece
      // the acceleration as a 4-vector, then with its index lowered
      const A0 = a1 * e[0][0] + a2 * e[1][0] + a3 * e[2][0]
      const A1 = a1 * e[0][1] + a2 * e[1][1] + a3 * e[2][1]
      const A2 = a1 * e[0][2] + a2 * e[1][2] + a3 * e[2][2]
      const A3 = a1 * e[0][3] + a2 * e[1][3] + a3 * e[2][3]
      let f0 = g[0] * A0 + g[1] * A1 + g[2] * A2 + g[3] * A3
      let f1 = g[4] * A0 + g[5] * A1 + g[6] * A2 + g[7] * A3
      let f2 = g[8] * A0 + g[9] * A1 + g[10] * A2 + g[11] * A3
      let f3 = g[12] * A0 + g[13] * A1 + g[14] * A2 + g[15] * A3
      // the piece's own 4-velocity (upper index) and 4-momentum (lower index)
      const r = p.r[i]
      const sn = trig[4 * i], cs = trig[4 * i + 1], cp = trig[4 * i + 2], sp = trig[4 * i + 3]
      const ut = u[4 * i], ux = u[4 * i + 1], uy = u[4 * i + 2], uz = u[4 * i + 3]
      const x = r * sn * cp, y = r * sn * sp, z = r * cs
      const rho = r * sn
      // p_k = p_r ∂r/∂x^k + p_θ ∂θ/∂x^k + L ∂φ/∂x^k
      const px = (p.pr[i] * x) / r + (p.pth[i] * x * z) / (r * r * rho) - (p.L[i] * y) / (rho * rho)
      const py = (p.pr[i] * y) / r + (p.pth[i] * y * z) / (r * r * rho) + (p.L[i] * x) / (rho * rho)
      const pz = (p.pr[i] * z) / r - (p.pth[i] * rho) / (r * r)
      // remove the part along the piece's own motion: a force never changes rest mass
      const along = f0 * ut + f1 * ux + f2 * uy + f3 * uz
      f0 += along * -p.E[i]
      f1 += along * px
      f2 += along * py
      f3 += along * pz
      const dtau = dt / ut
      p.E[i] -= f0 * dtau
      p.pr[i] += ((f1 * x + f2 * y + f3 * z) / r) * dtau
      p.pth[i] += (f1 * z * cp + f2 * z * sp - f3 * rho) * dtau
      p.L[i] += (f2 * x - f1 * y) * dtau
      // the kick keeps the rest mass only to first order in the step: put it back exactly
      const sig = r * r + a * a * cs * cs
      const D = r * r - 2 * r + a * a
      const P = p.E[i] * (r * r + a * a) - a * p.L[i]
      const T = p.L[i] / sn - a * p.E[i] * sn
      const mass = Math.sqrt(-(D * p.pr[i] * p.pr[i] + p.pth[i] * p.pth[i] - (P * P) / D + T * T) / sig)
      p.E[i] /= mass
      p.pr[i] /= mass
      p.pth[i] /= mass
      p.L[i] /= mass
      warm[i] += (loss[i] / piece) * dtau
    }
  }
}

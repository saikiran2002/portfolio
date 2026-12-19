/**
 * Where does a point near the hole appear on the screen?
 *
 * The disk is drawn by following one photon back from every pixel, which answers the opposite
 * question (what does this pixel see?). Debris is thousands of moving points, so here a few
 * thousand photons are traced once per camera position and their paths are turned inside out
 * into a table: for a point in space it gives the screen direction in which the camera sees it.
 *
 * The traced photons form a curved 3D grid: screen direction (α, β) × distance along the path.
 * Each cell of that grid is a small box in space whose corners know which screen direction they
 * belong to. Cutting every box into tetrahedra and interpolating inside them fills a regular
 * table over space. Nothing is assumed about the shape of the paths, so frame dragging, the
 * lopsided bending round a spinning hole and its caustics come out by themselves.
 *
 * Light reaches the camera from a point by more than one route. Paths that have swept less than
 * half a turn round the hole give the direct image (layer 0); those that swept between half a
 * turn and a full turn went round the far side and give the second image (layer 1), a thin arc
 * hugging the shadow on the opposite side.
 *
 * Table coordinates: ln r, and the direction of the point seen from the hole, laid out on two
 * flat charts (one centred on the direction towards the camera, one on the opposite direction)
 * so that there is no pole where interpolation breaks down.
 */
import { cameraRay } from '../kerr/kerr'

export interface LensTable {
  spin: number
  /** camera radius (M) and polar angle (rad) the table was traced for */
  distance: number
  thetaCam: number
  /** nodes along ln r, and along each side of a chart */
  nr: number
  n: number
  layers: number
  lnRmin: number
  lnRmax: number
  /**
   * 4 floats per node: bx, by, Δp_r/(r² + a²), p_θ. Node (i, x, y) of chart c in layer l is at
   * index ((((l·2 + c)·nr + i)·n + y)·n + x)·4. (bx, by) = D sin α (cos β, sin β) is the image's
   * offset from the screen centre as an impact parameter; layer 0 stores it minus its
   * straight-line value, which keeps the table smooth where the bending is weak.
   * bx = NO_IMAGE where no light path reaches the camera.
   */
  data: Float32Array
}

export const NO_IMAGE = -1e4
/** a chart covers directions up to this angle from its centre (a little over a hemisphere) */
export const CHART_REACH = Math.PI / 2 + 0.14

export interface LensOptions {
  nr?: number
  n?: number
  /** 1 = direct image only, 2 = direct and second image */
  layers?: number
  /** largest radius the table covers, in M */
  rMax?: number
  /** rays per direction: 1 = full, smaller for phones */
  detail?: number
  /** screen directions traced */
  nbeta?: number
}

const TWO_PI = 2 * Math.PI
const ALPHA_MAX = 1.36

let qR = 0
let qTh = 0
let qPh = 0
let qPr = 0
let qPth = 0

/** Mino-time derivatives of a photon with E = 1, p_φ = L (the equations of kerr.ts) */
function photonDeriv(a: number, L: number, r: number, th: number, pr: number, pth: number): void {
  let sn = Math.sin(th)
  if (Math.abs(sn) < 1e-7) sn = sn < 0 ? -1e-7 : 1e-7
  const cs = Math.cos(th)
  const D = r * r - 2 * r + a * a
  const dD = 2 * r - 2
  const P = r * r + a * a - a * L
  const T = L / sn - a * sn
  const dT = (-L * cs) / (sn * sn) - a * cs
  qR = D * pr
  qTh = pth
  qPh = (a * P) / D + T / sn
  qPr = -0.5 * (dD * pr * pr - (4 * r * P) / D + (P * P * dD) / (D * D))
  qPth = -T * dT
}

export type RayFate = 'horizon' | 'escape' | 'limit'

/** a ray sampled at equal steps of the angle it has swept round the hole: 6 floats per sample */
interface RayRecord {
  /** ln r, direction (x, y, z), Δp_r/(r²+a²), p_θ; ln r = NaN where the ray has ended */
  v: Float64Array
  ns: number
  ds: number
}

/**
 * Follow the photon that arrives at the camera from screen direction (α, β) back along its path.
 * Optionally records it at equal steps of swept angle and/or reports every step to `visit`.
 */
export function traceRay(
  a: number,
  dist: number,
  thc: number,
  alpha: number,
  beta: number,
  rStop: number,
  rec?: RayRecord,
  visit?: (x: number, y: number, z: number) => void,
  eps = 0.03,
): RayFate {
  const sa = Math.sin(alpha)
  const { L, state } = cameraRay(a, dist, thc, Math.cos(alpha), sa * Math.sin(beta), -sa * Math.cos(beta))
  let r = state[0], th = state[1], ph = 0, pr = state[3], pth = state[4]
  const rh = 1 + Math.sqrt(1 - a * a)
  let px = Math.sin(th), py = 0, pz = Math.cos(th)
  let lr = Math.log(r)
  let wr = ((r * r - 2 * r + a * a) * pr) / (r * r + a * a)
  let s = 0
  let next = 0
  const put = (m: number, f: number, lr0: number, x0: number, y0: number, z0: number, wr0: number, pt0: number) => {
    const o = 6 * m
    const v = rec!.v
    v[o] = lr0 + f * (lr - lr0)
    v[o + 1] = x0 + f * (px - x0)
    v[o + 2] = y0 + f * (py - y0)
    v[o + 3] = z0 + f * (pz - z0)
    v[o + 4] = wr0 + f * (wr - wr0)
    v[o + 5] = pt0 + f * (pth - pt0)
  }
  if (rec) put(next++, 1, lr, px, py, pz, wr, pth)
  visit?.(r * px, 0, r * pz)
  let fate: RayFate = 'limit'
  for (let step = 0; step < 6000; step++) {
    photonDeriv(a, L, r, th, pr, pth)
    const a1 = qR, b1 = qTh, c1 = qPh, d1 = qPr, e1 = qPth
    const sth = Math.max(Math.abs(Math.sin(th)), 1e-4)
    const speed = Math.abs(a1) / r + (Math.abs(b1) + Math.abs(c1) * sth) * Math.max(1, 0.3 / sth)
    let h = -eps / Math.max(speed, 1e-9)
    // never step more than part of the way to the horizon, where these coordinates break down
    if (Math.abs(h * a1) > 0.4 * (r - rh)) h = (-0.4 * (r - rh)) / Math.abs(a1)
    photonDeriv(a, L, r + 0.5 * h * a1, th + 0.5 * h * b1, pr + 0.5 * h * d1, pth + 0.5 * h * e1)
    const a2 = qR, b2 = qTh, c2 = qPh, d2 = qPr, e2 = qPth
    photonDeriv(a, L, r + 0.5 * h * a2, th + 0.5 * h * b2, pr + 0.5 * h * d2, pth + 0.5 * h * e2)
    const a3 = qR, b3 = qTh, c3 = qPh, d3 = qPr, e3 = qPth
    photonDeriv(a, L, r + h * a3, th + h * b3, pr + h * d3, pth + h * e3)
    const rNew = r + (h / 6) * (a1 + 2 * a2 + 2 * a3 + qR)
    th += (h / 6) * (b1 + 2 * b2 + 2 * b3 + qTh)
    ph += (h / 6) * (c1 + 2 * c2 + 2 * c3 + qPh)
    pr += (h / 6) * (d1 + 2 * d2 + 2 * d3 + qPr)
    const ptPrev = pth
    pth += (h / 6) * (e1 + 2 * e2 + 2 * e3 + qPth)
    let flip = false
    if (th < 0) {
      th = -th
      pth = -pth
      ph += Math.PI
      flip = true
    } else if (th > Math.PI) {
      th = TWO_PI - th
      pth = -pth
      ph += Math.PI
      flip = true
    }
    const outward = rNew > r
    r = rNew
    if (!(r > rh * 1.01 + 0.004)) {
      fate = 'horizon'
      break
    }
    const sn = Math.sin(th)
    const x0 = px, y0 = py, z0 = pz, lr0 = lr, wr0 = wr
    px = sn * Math.cos(ph)
    py = sn * Math.sin(ph)
    pz = Math.cos(th)
    visit?.(r * px, r * py, r * pz)
    if (rec) {
      lr = Math.log(r)
      wr = ((r * r - 2 * r + a * a) * pr) / (r * r + a * a)
      const dot = x0 * px + y0 * py + z0 * pz
      const sNew = s + Math.acos(dot > 1 ? 1 : dot < -1 ? -1 : dot)
      // p_θ changes sign where the path crosses the axis; don't interpolate through that
      const pt0 = flip ? pth : ptPrev
      while (next < rec.ns && next * rec.ds <= sNew) {
        put(next, sNew > s ? (next * rec.ds - s) / (sNew - s) : 1, lr0, x0, y0, z0, wr0, pt0)
        next++
      }
      s = sNew
      if (next >= rec.ns) return outward && r > rStop ? 'escape' : 'limit'
    }
    if (r > rStop && outward) {
      fate = 'escape'
      break
    }
  }
  if (rec && fate === 'escape') {
    // gone for good: the rest of its samples sit "at infinity" in the direction it left
    for (; next < rec.ns; next++) put(next, 1, lr, px, py, pz, wr, pth)
  }
  return fate
}

/** D sin α of the straight-line image of a point at radius r, angle ψ from the camera direction */
export function flatImpact(r: number, psi: number, D: number): number {
  const s = Math.sin(psi)
  return (D * r * s) / Math.sqrt(D * D + r * r - 2 * D * r * Math.cos(psi))
}

interface Column {
  alphas: number[]
  recs: RayRecord[]
  P?: Float64Array
}

// a box of the ray grid cut into six tetrahedra round its long diagonal (corner bits: s, β, α)
const TETS = [0, 1, 3, 7, 0, 3, 2, 7, 0, 2, 6, 7, 0, 6, 4, 7, 0, 4, 5, 7, 0, 5, 1, 7]

/**
 * Builds a LensTable a slice at a time, so the page keeps drawing while it works: call step()
 * with a time budget every frame until it returns true.
 */
export class LensBuilder {
  readonly table: LensTable
  private nbeta: number
  private detail: number
  private column = 0
  private lastCritical = 0
  private first: Column | null = null
  private prev: Column | null = null
  /** table coordinates and attributes of the 8 corners of the box being filled */
  private cu = new Float64Array(8)
  private cx = new Float64Array(16)
  private cy = new Float64Array(16)
  private att = new Float64Array(32)
  private readonly ns = 141
  private readonly ds = TWO_PI / 128
  done = false

  constructor(spin: number, distance: number, thetaCam: number, opts: LensOptions = {}) {
    const nr = opts.nr ?? 64
    const n = opts.n ?? 64
    const layers = opts.layers ?? 2
    const rh = 1 + Math.sqrt(1 - spin * spin)
    const rMax = opts.rMax ?? Math.max(80, 1.3 * distance)
    this.detail = opts.detail ?? 1
    this.nbeta = opts.nbeta ?? 48
    this.table = {
      spin, distance, thetaCam, nr, n, layers,
      lnRmin: Math.log(rh * 1.03 + 0.01),
      lnRmax: Math.log(rMax),
      data: new Float32Array(layers * 2 * nr * n * n * 4).fill(NO_IMAGE),
    }
  }

  get progress(): number {
    return this.column / (this.nbeta + 1)
  }

  /** work for about budgetMs; returns true once the table is complete */
  step(budgetMs: number): boolean {
    if (this.done) return true
    const t0 = performance.now()
    while (this.column <= this.nbeta) {
      const k = this.column++
      let col: Column
      if (k === this.nbeta) {
        // the last boxes close the circle: column 0 again, seen as direction 2π
        col = { alphas: this.first!.alphas, recs: this.first!.recs }
        this.prepare(col, k)
      } else {
        col = this.traceColumn(k)
        this.prepare(col, k)
      }
      if (k === 0) this.first = col
      else this.fill(this.prev!, col)
      this.prev = col
      if (performance.now() - t0 > budgetMs && this.column <= this.nbeta) return false
    }
    this.first = this.prev = null
    this.done = true
    return true
  }

  /** all photons arriving from one screen direction β */
  private traceColumn(k: number): Column {
    const t = this.table
    const { spin: a, distance: D, thetaCam: thc } = t
    const beta = (TWO_PI * k) / this.nbeta
    const rStop = 30 * Math.exp(t.lnRmax)
    // the critical direction: photons inside it end on the horizon, outside it they escape
    let lo = 1e-3
    let hi = ALPHA_MAX
    // it changes little from one column to the next: start from the last one when that brackets it
    if (this.lastCritical > 0) {
      const l = 0.93 * this.lastCritical
      const h = 1.07 * this.lastCritical
      if (traceRay(a, D, thc, l, beta, rStop) !== 'escape' && traceRay(a, D, thc, h, beta, rStop) === 'escape') {
        lo = l
        hi = h
      }
    }
    while (hi - lo > 2e-9 * hi) {
      const m = 0.5 * (lo + hi)
      if (traceRay(a, D, thc, m, beta, rStop) === 'escape') hi = m
      else lo = m
    }
    const ac = hi
    this.lastCritical = ac
    // Every column uses the same list of directions relative to its own critical one, so that
    // ray j of one column lines up with ray j of the next. Sparse far inside, dense on both
    // sides of the critical direction (where light winds round the hole), then evenly outward.
    const d = this.detail
    const us: number[] = [1e-3, 3e-3, 0.01]
    const n0 = Math.round(40 * d)
    for (let i = 1; i < n0; i++) us.push(i / n0)
    const n1 = Math.round(34 * d)
    for (let i = n1; i >= 0; i--) us.push(1 - 1e-6 * Math.pow(2e4, i / n1))
    for (let i = 0; i <= n1; i++) us.push(1 + 1e-6 * Math.pow(2e4, i / n1))
    const n2 = Math.round(24 * d)
    for (let i = 1; i <= n2; i++) us.push(1.02 + (0.48 * i) / n2)
    const n3 = Math.round(48 * d)
    const alphas = us.map((u) => u * ac)
    for (let i = 1; i <= n3; i++) alphas.push(1.5 * ac + ((ALPHA_MAX - 1.5 * ac) * i) / n3)
    const recs = alphas.map((alpha) => {
      const rec: RayRecord = { v: new Float64Array(this.ns * 6).fill(NaN), ns: this.ns, ds: this.ds }
      traceRay(a, D, thc, alpha, beta, rStop, rec)
      return rec
    })
    return { alphas, recs }
  }

  /**
   * Table coordinates and attributes of every sample of a column: per sample
   * [u, x0, y0, x1, y1, bx, by, flat bx, flat by, w_r, p_θ, flags], u = NaN where the ray ended.
   */
  private prepare(col: Column, k: number): void {
    const t = this.table
    const { distance: D, thetaCam: thc, nr, n } = t
    const sc = Math.sin(thc)
    const cc = Math.cos(thc)
    const du = (t.lnRmax - t.lnRmin) / (nr - 1)
    const half = (n - 1) / 2
    const scale = half / CHART_REACH
    const beta = (TWO_PI * k) / this.nbeta
    const cb = Math.cos(beta)
    const sb = Math.sin(beta)
    const ns = this.ns
    const P = new Float64Array(col.alphas.length * ns * 12)
    for (let j = 0; j < col.alphas.length; j++) {
      const v = col.recs[j].v
      const b = D * Math.sin(col.alphas[j])
      for (let m = 0; m < ns; m++) {
        const o = 6 * m
        const q = (j * ns + m) * 12
        const lr = v[o]
        if (!(lr === lr)) {
          P[q] = NaN
          continue
        }
        const len = Math.hypot(v[o + 1], v[o + 2], v[o + 3])
        const x = v[o + 1] / len, y = v[o + 2] / len, z = v[o + 3] / len
        const psi = Math.acos(Math.max(-1, Math.min(1, x * sc + z * cc)))
        // direction of the point off the camera–hole line, as (right, up) on the screen
        let ex = y
        let ey = -cc * x + sc * z
        const el = Math.hypot(ex, ey)
        if (el > 1e-12) {
          ex /= el
          ey /= el
        } else {
          ex = cb
          ey = sb
        }
        P[q] = (lr - t.lnRmin) / du
        // chart 0 is centred on the camera direction, chart 1 on the opposite one
        P[q + 1] = half + psi * ex * scale
        P[q + 2] = half + psi * ey * scale
        P[q + 3] = half + (Math.PI - psi) * ex * scale
        P[q + 4] = half + (Math.PI - psi) * ey * scale
        P[q + 5] = b * cb
        P[q + 6] = b * sb
        // at the camera itself (m = 0) the straight-line image is the ray's own direction
        const bf = m === 0 ? b : flatImpact(Math.exp(lr), psi, D)
        P[q + 7] = bf * (m === 0 ? cb : ex)
        P[q + 8] = bf * (m === 0 ? sb : ey)
        P[q + 9] = v[o + 4]
        P[q + 10] = v[o + 5]
        P[q + 11] = (psi < CHART_REACH + 0.2 ? 1 : 0) + (Math.PI - psi < CHART_REACH + 0.2 ? 2 : 0)
      }
    }
    col.P = P
  }

  /** fill the table from the boxes between two neighbouring columns of rays */
  private fill(c0: Column, c1: Column): void {
    const t = this.table
    const { nr, n } = t
    const ns = this.ns
    const mPi = Math.round(Math.PI / this.ds)
    const mEnd = t.layers > 1 ? Math.round(TWO_PI / this.ds) : mPi
    const { cu, cx, cy, att } = this
    const cols = [c0.P!, c1.P!]
    for (let j = 0; j + 1 < c0.alphas.length; j++) {
      for (let m = 0; m < mEnd; m++) {
        const layer = m < mPi ? 0 : 1
        let valid = true
        let flags = 3
        let uLo = Infinity, uHi = -Infinity
        for (let q = 0; q < 8; q++) {
          const P = cols[(q >> 1) & 1]
          const o = ((j + ((q >> 2) & 1)) * ns + m + (q & 1)) * 12
          const u = P[o]
          if (!(u === u)) {
            valid = false
            break
          }
          cu[q] = u
          if (u < uLo) uLo = u
          if (u > uHi) uHi = u
          cx[2 * q] = P[o + 1]
          cy[2 * q] = P[o + 2]
          cx[2 * q + 1] = P[o + 3]
          cy[2 * q + 1] = P[o + 4]
          att[4 * q] = layer ? P[o + 5] : P[o + 5] - P[o + 7]
          att[4 * q + 1] = layer ? P[o + 6] : P[o + 6] - P[o + 8]
          att[4 * q + 2] = P[o + 9]
          att[4 * q + 3] = P[o + 10]
          flags &= P[o + 11]
        }
        // most boxes are thin slivers with no table node inside: skip those early
        if (!valid || !flags || Math.ceil(uLo - 1e-9) > Math.floor(uHi + 1e-9) || uHi < 0 || uLo > nr - 1) continue
        for (let chart = 0; chart < 2; chart++) {
          if (!(flags & (1 << chart))) continue
          let xLo = Infinity, xHi = -Infinity, yLo = Infinity, yHi = -Infinity
          for (let q = 0; q < 8; q++) {
            const x = cx[2 * q + chart], y = cy[2 * q + chart]
            if (x < xLo) xLo = x
            if (x > xHi) xHi = x
            if (y < yLo) yLo = y
            if (y > yHi) yHi = y
          }
          if (Math.ceil(xLo - 1e-9) > Math.floor(xHi + 1e-9) || Math.ceil(yLo - 1e-9) > Math.floor(yHi + 1e-9)) continue
          if (xHi < 0 || yHi < 0 || xLo > n - 1 || yLo > n - 1) continue
          const base = (layer * 2 + chart) * nr
          for (let tt = 0; tt < 24; tt += 4) this.tet(TETS[tt], TETS[tt + 1], TETS[tt + 2], TETS[tt + 3], chart, base)
        }
      }
    }
  }

  /** write every table node inside one tetrahedron, interpolating its corners' attributes */
  private tet(q0: number, q1: number, q2: number, q3: number, chart: number, base: number): void {
    const { cu, cx, cy, att } = this
    const { nr, n, data } = this.table
    const u0 = cu[q0], x0 = cx[2 * q0 + chart], y0 = cy[2 * q0 + chart]
    const u1 = cu[q1], x1 = cx[2 * q1 + chart], y1 = cy[2 * q1 + chart]
    const u2 = cu[q2], x2 = cx[2 * q2 + chart], y2 = cy[2 * q2 + chart]
    const u3 = cu[q3], x3 = cx[2 * q3 + chart], y3 = cy[2 * q3 + chart]
    const iu0 = Math.max(0, Math.ceil(Math.min(u0, u1, u2, u3) - 1e-9))
    const iu1 = Math.min(nr - 1, Math.floor(Math.max(u0, u1, u2, u3) + 1e-9))
    if (iu0 > iu1) return
    const ix0 = Math.max(0, Math.ceil(Math.min(x0, x1, x2, x3) - 1e-9))
    const ix1 = Math.min(n - 1, Math.floor(Math.max(x0, x1, x2, x3) + 1e-9))
    if (ix0 > ix1) return
    const iy0 = Math.max(0, Math.ceil(Math.min(y0, y1, y2, y3) - 1e-9))
    const iy1 = Math.min(n - 1, Math.floor(Math.max(y0, y1, y2, y3) + 1e-9))
    if (iy0 > iy1) return
    // invert [P1−P0, P2−P0, P3−P0]
    const a11 = u1 - u0, a12 = u2 - u0, a13 = u3 - u0
    const a21 = x1 - x0, a22 = x2 - x0, a23 = x3 - x0
    const a31 = y1 - y0, a32 = y2 - y0, a33 = y3 - y0
    const c11 = a22 * a33 - a23 * a32
    const c12 = a23 * a31 - a21 * a33
    const c13 = a21 * a32 - a22 * a31
    const det = a11 * c11 + a12 * c12 + a13 * c13
    if (Math.abs(det) < 1e-12) return
    const id = 1 / det
    const tol = -1e-7
    for (let iu = iu0; iu <= iu1; iu++)
      for (let iy = iy0; iy <= iy1; iy++)
        for (let ix = ix0; ix <= ix1; ix++) {
          const du = iu - u0, dx = ix - x0, dy = iy - y0
          const l1 = (c11 * du + (a13 * a32 - a12 * a33) * dx + (a12 * a23 - a13 * a22) * dy) * id
          const l2 = (c12 * du + (a11 * a33 - a13 * a31) * dx + (a13 * a21 - a11 * a23) * dy) * id
          const l3 = (c13 * du + (a12 * a31 - a11 * a32) * dx + (a11 * a22 - a12 * a21) * dy) * id
          const l0 = 1 - l1 - l2 - l3
          if (l0 < tol || l1 < tol || l2 < tol || l3 < tol) continue
          const o = (((base + iu) * n + iy) * n + ix) * 4
          if (data[o] !== NO_IMAGE) continue
          for (let c = 0; c < 4; c++) data[o + c] = l0 * att[4 * q0 + c] + l1 * att[4 * q1 + c] + l2 * att[4 * q2 + c] + l3 * att[4 * q3 + c]
        }
  }
}

export function buildLensTable(spin: number, distance: number, thetaCam: number, opts?: LensOptions): LensTable {
  const b = new LensBuilder(spin, distance, thetaCam, opts)
  while (!b.step(1e9));
  return b.table
}

export interface LensImage {
  alpha: number
  beta: number
  /** photon momentum at the point: Δp_r/(r² + a²) and p_θ (E = 1) */
  wr: number
  pth: number
}

/**
 * Screen direction of the image of the point (r, θ, φ) for a camera at azimuth 0. Layer 0 is the
 * direct image, 1 the second image. Returns null where there is none. The vertex shader in
 * shaders.ts does exactly this arithmetic on the GPU.
 */
export function lensImage(t: LensTable, r: number, th: number, ph: number, layer: 0 | 1, distance = t.distance, thetaCam = t.thetaCam): LensImage | null {
  if (layer >= t.layers) return null
  const sc = Math.sin(thetaCam)
  const cc = Math.cos(thetaCam)
  const sn = Math.sin(th)
  const x = sn * Math.cos(ph)
  const y = sn * Math.sin(ph)
  const z = Math.cos(th)
  const psi = Math.acos(Math.max(-1, Math.min(1, x * sc + z * cc)))
  let ex = y
  let ey = -cc * x + sc * z
  const el = Math.hypot(ex, ey)
  if (el > 1e-12) {
    ex /= el
    ey /= el
  } else {
    ex = 1
    ey = 0
  }
  const chart = psi < Math.PI / 2 ? 0 : 1
  const rho = chart ? Math.PI - psi : psi
  const half = (t.n - 1) / 2
  const fx = half + (rho * ex * half) / CHART_REACH
  const fy = half + (rho * ey * half) / CHART_REACH
  const fu = ((Math.log(r) - t.lnRmin) / (t.lnRmax - t.lnRmin)) * (t.nr - 1)
  if (fu < 0 || fu > t.nr - 1) return null
  const iu = Math.min(Math.floor(fu), t.nr - 2)
  const ix = Math.min(Math.floor(fx), t.n - 2)
  const iy = Math.min(Math.floor(fy), t.n - 2)
  const wu = fu - iu, wx = fx - ix, wy = fy - iy
  const out = [0, 0, 0, 0]
  const base = (layer * 2 + chart) * t.nr
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 2; c++) {
        const o = (((base + iu + a) * t.n + iy + b) * t.n + ix + c) * 4
        if (t.data[o] === NO_IMAGE) return null
        const w = (a ? wu : 1 - wu) * (b ? wy : 1 - wy) * (c ? wx : 1 - wx)
        for (let q = 0; q < 4; q++) out[q] += w * t.data[o + q]
      }
  let bx = out[0]
  let by = out[1]
  if (layer === 0) {
    const bf = flatImpact(r, psi, distance)
    bx += bf * ex
    by += bf * ey
  }
  const sinA = Math.hypot(bx, by) / distance
  if (sinA >= 1) return null
  // a point farther than the camera and behind it would need an image angle beyond 90°
  let alpha = Math.asin(sinA)
  if (layer === 0 && r * Math.cos(psi) > distance) alpha = Math.PI - alpha
  return { alpha, beta: Math.atan2(by, bx), wr: out[2], pth: out[3] }
}

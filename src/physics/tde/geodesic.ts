/**
 * Matter moving freely around a Kerr black hole: timelike geodesics.
 *
 * Same coordinates and conventions as the photon tracer in kerr/kerr.ts (G = c = M = 1,
 * Boyer–Lindquist r, θ, φ), with the rest mass switched on. In Mino time λ (dτ = Σ dλ) the
 * Hamiltonian constraint for a particle of unit mass is
 *
 *   F = Δ p_r² + p_θ² − P²/Δ + T² + Σ = 0,   P = E(r² + a²) − aL,   T = L/sinθ − aE sinθ
 *
 *   dr/dλ = Δ p_r     dθ/dλ = p_θ     dφ/dλ = aP/Δ + T/sinθ     dt/dλ = (r² + a²)P/Δ + aT sinθ
 *   dp_r/dλ = −½ ∂F/∂r               dp_θ/dλ = −½ ∂F/∂θ
 *
 * E = −p_t and L = p_φ are conserved because the metric does not depend on t or φ. The debris
 * is advanced in coordinate time t (every derivative divided by dt/dλ), so that all particles
 * are shown at the same instant of the distant observer's clock, like the disk.
 */

/** Particle arrays (struct of arrays, so the hot loop allocates nothing) */
export interface Particles {
  r: Float64Array
  th: Float64Array
  ph: Float64Array
  pr: Float64Array
  pth: Float64Array
  E: Float64Array
  L: Float64Array
}

export function makeParticles(n: number): Particles {
  const f = () => new Float64Array(n)
  return { r: f(), th: f(), ph: f(), pr: f(), pth: f(), E: f(), L: f() }
}

export const horizonRadius = (a: number) => 1 + Math.sqrt(1 - a * a)

// derivative outputs (module scope: no allocation in the inner loop)
let dR = 0
let dTh = 0
let dPh = 0
let dPr = 0
let dPth = 0

/** d/dt of (r, θ, φ, p_r, p_θ) for a particle with constants E, L */
function deriv(a: number, r: number, th: number, pr: number, pth: number, E: number, L: number): void {
  let sn = Math.sin(th)
  if (Math.abs(sn) < 1e-7) sn = sn < 0 ? -1e-7 : 1e-7
  const cs = Math.cos(th)
  const D = r * r - 2 * r + a * a
  const dD = 2 * r - 2
  const r2a = r * r + a * a
  const P = E * r2a - a * L
  const T = L / sn - a * E * sn
  const dT = (-L * cs) / (sn * sn) - a * E * cs
  const inv = 1 / ((r2a * P) / D + a * T * sn)
  dR = D * pr * inv
  dTh = pth * inv
  dPh = ((a * P) / D + T / sn) * inv
  dPr = -0.5 * (dD * pr * pr - (4 * r * E * P) / D + (P * P * dD) / (D * D) + 2 * r) * inv
  dPth = (-T * dT + a * a * sn * cs) * inv
}

/** one classical RK4 step of size dt (coordinate time; may be negative) for particle i */
export function rk4Step(a: number, p: Particles, i: number, dt: number): void {
  const E = p.E[i]
  const L = p.L[i]
  const r0 = p.r[i], th0 = p.th[i], ph0 = p.ph[i], pr0 = p.pr[i], pth0 = p.pth[i]
  deriv(a, r0, th0, pr0, pth0, E, L)
  const a1 = dR, b1 = dTh, c1 = dPh, d1 = dPr, e1 = dPth
  const h = 0.5 * dt
  deriv(a, r0 + h * a1, th0 + h * b1, pr0 + h * d1, pth0 + h * e1, E, L)
  const a2 = dR, b2 = dTh, c2 = dPh, d2 = dPr, e2 = dPth
  deriv(a, r0 + h * a2, th0 + h * b2, pr0 + h * d2, pth0 + h * e2, E, L)
  const a3 = dR, b3 = dTh, c3 = dPh, d3 = dPr, e3 = dPth
  deriv(a, r0 + dt * a3, th0 + dt * b3, pr0 + dt * d3, pth0 + dt * e3, E, L)
  const w = dt / 6
  p.r[i] = r0 + w * (a1 + 2 * a2 + 2 * a3 + dR)
  let th = th0 + w * (b1 + 2 * b2 + 2 * b3 + dTh)
  let ph = ph0 + w * (c1 + 2 * c2 + 2 * c3 + dPh)
  p.pr[i] = pr0 + w * (d1 + 2 * d2 + 2 * d3 + dPr)
  let pth = pth0 + w * (e1 + 2 * e2 + 2 * e3 + dPth)
  // a path that passes over a pole leaves (0, π): continue it on the other side of the axis
  if (th < 0) {
    th = -th
    pth = -pth
    ph += Math.PI
  } else if (th > Math.PI) {
    th = 2 * Math.PI - th
    pth = -pth
    ph += Math.PI
  }
  p.th[i] = th
  p.ph[i] = ph
  p.pth[i] = pth
}

/**
 * Largest step that keeps RK4 accurate at this position: a small fraction of the local orbital
 * time, shorter still close to the spin axis, where φ turns quickly.
 */
export function safeStep(r: number, th: number): number {
  const s = Math.abs(Math.sin(th))
  return 0.035 * r * Math.sqrt(r) * Math.min(1, 0.15 + 4 * s * s)
}

/** advance particle i by dt, splitting it into as many safe steps as needed */
export function advance(a: number, p: Particles, i: number, dt: number): void {
  const hMax = safeStep(p.r[i], p.th[i])
  const n = Math.max(1, Math.ceil(Math.abs(dt) / hMax))
  const h = dt / n
  for (let k = 0; k < n; k++) rk4Step(a, p, i, h)
}

/** the constraint F/Σ + … written as g^{μν} p_μ p_ν, which must stay −1 */
export function norm(a: number, r: number, th: number, pr: number, pth: number, E: number, L: number): number {
  const sn = Math.sin(th)
  const cs = Math.cos(th)
  const D = r * r - 2 * r + a * a
  const P = E * (r * r + a * a) - a * L
  const T = L / sn - a * E * sn
  return (D * pr * pr + pth * pth - (P * P) / D + T * T) / (r * r + a * a * cs * cs)
}

/** Carter's constant Q, the third conserved quantity (Q = 0 for orbits in the equatorial plane) */
export function carterQ(a: number, th: number, pth: number, E: number, L: number): number {
  const sn = Math.sin(th)
  const cs = Math.cos(th)
  return pth * pth + cs * cs * (a * a * (1 - E * E) + (L * L) / (sn * sn))
}

/* ---------- local velocities: the frame of zero-angular-momentum observers (ZAMOs) ---------- */

export interface LocalVelocity {
  /** velocity components along r, θ, φ measured by the local ZAMO, in units of c */
  vr: number
  vth: number
  vph: number
  gamma: number
}

export function toLocal(a: number, r: number, th: number, pr: number, pth: number, E: number, L: number): LocalVelocity {
  const sn = Math.sin(th)
  const cs = Math.cos(th)
  const sig = r * r + a * a * cs * cs
  const D = r * r - 2 * r + a * a
  const A = (r * r + a * a) ** 2 - a * a * D * sn * sn
  const lapse = Math.sqrt((sig * D) / A)
  const omega = (2 * a * r) / A
  const gamma = (E - omega * L) / lapse
  let vr = (Math.sqrt(D / sig) * pr) / gamma
  let vth = pth / Math.sqrt(sig) / gamma
  let vph = (L * Math.sqrt(sig / A)) / sn / gamma
  // Close to the hole, and above all close to the spin axis where L/sin θ is a ratio of two small
  // numbers, rounding error can push a state off its mass shell, so that it reads as faster than
  // light. Read such a state as moving at just under c in the same direction: the drag, viscosity
  // and collisions that act on it then stay finite instead of turning it into a huge energy.
  const v2 = vr * vr + vth * vth + vph * vph
  if (!(v2 < 0.98)) {
    const f = v2 > 0 && Number.isFinite(v2) ? Math.sqrt(0.98 / v2) : 0
    vr *= f
    vth *= f
    vph *= f
  }
  return { vr, vth, vph, gamma }
}

/** inverse of toLocal: writes p_r, p_θ, E, L of particle i from a local velocity (|v| < 1) */
export function fromLocal(a: number, p: Particles, i: number, vr: number, vth: number, vph: number): void {
  const r = p.r[i]
  const th = p.th[i]
  const sn = Math.sin(th)
  const cs = Math.cos(th)
  const sig = r * r + a * a * cs * cs
  const D = r * r - 2 * r + a * a
  const A = (r * r + a * a) ** 2 - a * a * D * sn * sn
  const lapse = Math.sqrt((sig * D) / A)
  const omega = (2 * a * r) / A
  // A speed of light or more can only come from a state that numerical error near the hole has
  // pushed off its mass shell: leave such a piece as it is rather than give it a huge energy.
  const v2 = vr * vr + vth * vth + vph * vph
  if (!(v2 < 0.9999)) return
  const gamma = 1 / Math.sqrt(1 - v2)
  const L = gamma * vph * sn * Math.sqrt(A / sig)
  p.pr[i] = gamma * vr * Math.sqrt(sig / D)
  p.pth[i] = gamma * vth * Math.sqrt(sig)
  p.L[i] = L
  p.E[i] = lapse * gamma + omega * L
}

/** local velocity of gas on a prograde circular orbit in the equatorial plane (the disk) */
export function keplerLocalSpeed(a: number, r: number): number {
  const D = r * r - 2 * r + a * a
  const A = (r * r + a * a) ** 2 - a * a * D
  const omega = (2 * a * r) / A
  const Om = 1 / (Math.pow(r, 1.5) + a)
  return ((Om - omega) * A) / (r * r * Math.sqrt(D))
}

/* ---------- parabolic encounters ---------- */

/**
 * Radial potential of an orbit that starts from rest far away (E = 1) with total angular
 * momentum ℓ, tilted by inc from the hole's equator (L_z = ℓ cos inc, Q = ℓ² sin² inc):
 *   R(r) = 2r³ − ℓ² r² + 2[(L_z − a)² + Q] r − a² Q     (dr/dλ = ±√R)
 */
export function parabolicR(a: number, ell: number, inc: number, r: number): number {
  const Lz = ell * Math.cos(inc)
  const Q = ell * ell * Math.sin(inc) ** 2
  return 2 * r * r * r - ell * ell * r * r + 2 * ((Lz - a) ** 2 + Q) * r - a * a * Q
}

/**
 * Closest approach of that orbit, or null when the star has too little angular momentum to
 * swing past and falls straight in.
 */
export function parabolicPericenter(a: number, ell: number, inc: number): number | null {
  const rh = horizonRadius(a)
  // scan inward from far out for the first sign change of R
  let hi = Math.max(60, ell * ell)
  if (parabolicR(a, ell, inc, hi) <= 0) return null
  let lo = hi
  while (lo > rh) {
    lo = Math.max(rh, lo * 0.99)
    if (parabolicR(a, ell, inc, lo) < 0) break
    hi = lo
    if (lo === rh) return null
  }
  for (let k = 0; k < 60; k++) {
    const m = 0.5 * (lo + hi)
    if (parabolicR(a, ell, inc, m) < 0) lo = m
    else hi = m
  }
  return hi
}

/** smallest ℓ that still swings past the hole at this tilt (below it the star is captured whole) */
export function captureAngularMomentum(a: number, inc: number): number {
  let lo = 0.5
  let hi = 8
  for (let k = 0; k < 50; k++) {
    const m = 0.5 * (lo + hi)
    if (parabolicPericenter(a, m, inc) === null) lo = m
    else hi = m
  }
  return hi
}

/**
 * Put particle i on the inbound leg of a parabolic orbit at radius r0. `phase` (0…2π) picks
 * where along its up-and-down motion through the equator the orbit starts, phi0 its azimuth.
 */
export function startParabolic(a: number, p: Particles, i: number, ell: number, inc: number, r0: number, phase: number, phi0: number): void {
  const Lz = ell * Math.cos(inc)
  const Q = ell * ell * Math.sin(inc) ** 2
  // θ swings between θmin and π − θmin, where Θ(θ) = Q − L_z² cot²θ vanishes: cos θmin = sin inc
  const cmax = Math.abs(Math.sin(inc))
  const cth = cmax * Math.sin(phase)
  const th = Math.acos(cth)
  const sn = Math.sin(th)
  const Theta = Math.max(0, Q - (cth * cth * Lz * Lz) / (sn * sn))
  const D = r0 * r0 - 2 * r0 + a * a
  p.r[i] = r0
  p.th[i] = th
  p.ph[i] = phi0
  p.pr[i] = -Math.sqrt(Math.max(0, parabolicR(a, ell, inc, r0))) / D
  // cos θ = cmax sin(phase) rising means θ falling
  p.pth[i] = (Math.cos(phase) >= 0 ? -1 : 1) * Math.sqrt(Theta)
  p.E[i] = 1
  p.L[i] = Lz
}

/* ---------- a locally flat frame around a moving point (for releasing the star) ---------- */

/** Kerr metric g_μν in the Cartesian-like coordinates x = r sinθ cosφ, y = r sinθ sinφ, z = r cosθ */
export function metricCart(a: number, x: number, y: number, z: number, g: Float64Array): void {
  const r = Math.hypot(x, y, z)
  const rho2 = Math.max(x * x + y * y, 1e-20)
  const rho = Math.sqrt(rho2)
  const cs = z / r
  const sn2 = rho2 / (r * r)
  const sig = r * r + a * a * cs * cs
  const D = r * r - 2 * r + a * a
  const gtt = -(1 - (2 * r) / sig)
  const gtp = (-2 * a * r * sn2) / sig
  const grr = sig / D
  const gthth = sig
  const gpp = (r * r + a * a + (2 * a * a * r * sn2) / sig) * sn2
  // rows of the Jacobian ∂(r, θ, φ)/∂(x, y, z)
  const jr = [x / r, y / r, z / r]
  const jt = [(x * z) / (r * r * rho), (y * z) / (r * r * rho), -rho / (r * r)]
  const jp = [-y / rho2, x / rho2, 0]
  g.fill(0)
  g[0] = gtt
  for (let i = 0; i < 3; i++) {
    g[i + 1] = g[4 * (i + 1)] = gtp * jp[i]
    for (let j = 0; j < 3; j++) g[4 * (i + 1) + j + 1] = grr * jr[i] * jr[j] + gthth * jt[i] * jt[j] + gpp * jp[i] * jp[j]
  }
}

function invert4(m: Float64Array, out: Float64Array): void {
  const A = Array.from({ length: 4 }, (_, i) => Array.from({ length: 8 }, (_, j) => (j < 4 ? m[4 * i + j] : j - 4 === i ? 1 : 0)))
  for (let c = 0; c < 4; c++) {
    let piv = c
    for (let r = c + 1; r < 4; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    ;[A[c], A[piv]] = [A[piv], A[c]]
    const d = A[c][c]
    for (let j = 0; j < 8; j++) A[c][j] /= d
    for (let r = 0; r < 4; r++) {
      if (r === c) continue
      const f = A[r][c]
      if (f !== 0) for (let j = 0; j < 8; j++) A[r][j] -= f * A[c][j]
    }
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out[4 * i + j] = A[i][j + 4]
}

/** Christoffel symbols Γ^μ_{αβ} (index 16μ + 4α + β) in those coordinates, by central differences */
export function christoffelCart(a: number, x: number, y: number, z: number): Float64Array {
  const g = new Float64Array(16)
  const gi = new Float64Array(16)
  metricCart(a, x, y, z, g)
  invert4(g, gi)
  const h = 1e-5 * Math.hypot(x, y, z)
  // dg[k][4μ + ν] = ∂_k g_μν (k = 0 is time: the metric is stationary)
  const dg = [new Float64Array(16), new Float64Array(16), new Float64Array(16), new Float64Array(16)]
  const gp = new Float64Array(16)
  const gm = new Float64Array(16)
  const off = [0, 0, 0]
  for (let k = 0; k < 3; k++) {
    off[0] = off[1] = off[2] = 0
    off[k] = h
    metricCart(a, x + off[0], y + off[1], z + off[2], gp)
    metricCart(a, x - off[0], y - off[1], z - off[2], gm)
    for (let q = 0; q < 16; q++) dg[k + 1][q] = (gp[q] - gm[q]) / (2 * h)
  }
  const G = new Float64Array(64)
  for (let m = 0; m < 4; m++)
    for (let al = 0; al < 4; al++)
      for (let be = 0; be < 4; be++) {
        let s = 0
        for (let n = 0; n < 4; n++) s += gi[4 * m + n] * (dg[al][4 * n + be] + dg[be][4 * n + al] - dg[n][4 * al + be])
        G[16 * m + 4 * al + be] = 0.5 * s
      }
  return G
}

/** position and 4-velocity (t, x, y, z components) of particle i in the Cartesian-like coordinates */
export function toCart(a: number, p: Particles, i: number): { x: number[]; u: number[] } {
  const r = p.r[i], th = p.th[i], ph = p.ph[i]
  const sn = Math.sin(th), cs = Math.cos(th), cp = Math.cos(ph), sp = Math.sin(ph)
  const sig = r * r + a * a * cs * cs
  const D = r * r - 2 * r + a * a
  const P = p.E[i] * (r * r + a * a) - a * p.L[i]
  const T = p.L[i] / sn - a * p.E[i] * sn
  const ut = (((r * r + a * a) * P) / D + a * T * sn) / sig
  const ur = (D * p.pr[i]) / sig
  const uth = p.pth[i] / sig
  const uph = ((a * P) / D + T / sn) / sig
  return {
    x: [0, r * sn * cp, r * sn * sp, r * cs],
    u: [ut, sn * cp * ur + r * cs * cp * uth - r * sn * sp * uph, sn * sp * ur + r * cs * sp * uth + r * sn * cp * uph, cs * ur - r * sn * uth],
  }
}

/** set particle i from a position and 4-velocity in the Cartesian-like coordinates (u is renormalised) */
export function fromCart(a: number, p: Particles, i: number, x: number, y: number, z: number, u: number[]): void {
  const g = new Float64Array(16)
  metricCart(a, x, y, z, g)
  let n = 0
  for (let m = 0; m < 4; m++) for (let k = 0; k < 4; k++) n += g[4 * m + k] * u[m] * u[k]
  const s = 1 / Math.sqrt(-n)
  const r = Math.hypot(x, y, z)
  const rho2 = x * x + y * y
  const rho = Math.sqrt(rho2)
  const th = Math.acos(z / r)
  const ut = u[0] * s
  const ur = ((x * u[1] + y * u[2] + z * u[3]) / r) * s
  const uth = (((z * (x * u[1] + y * u[2])) / rho - rho * u[3]) / (r * r)) * s
  const uph = ((x * u[2] - y * u[1]) / rho2) * s
  const sn2 = rho2 / (r * r)
  const cs = z / r
  const sig = r * r + a * a * cs * cs
  const D = r * r - 2 * r + a * a
  const gtt = -(1 - (2 * r) / sig)
  const gtp = (-2 * a * r * sn2) / sig
  const gpp = (r * r + a * a + (2 * a * a * r * sn2) / sig) * sn2
  p.r[i] = r
  p.th[i] = th
  p.ph[i] = Math.atan2(y, x)
  p.pr[i] = (sig / D) * ur
  p.pth[i] = sig * uth
  p.E[i] = -(gtt * ut + gtp * uph)
  p.L[i] = gtp * ut + gpp * uph
}

/**
 * The rest frame of a body moving through curved spacetime: three unit vectors e_a orthogonal to
 * its 4-velocity u and to one another (Gram–Schmidt with the Kerr metric), plus the Christoffel
 * symbols at its position. With them a point at offset ξ^a in the body's own flat frame sits at
 *   x^μ = x₀^μ + ξ^μ − ½ Γ^μ_{αβ} ξ^α ξ^β,   ξ^μ = e_a^μ ξ^a
 * and something at rest in that frame there has 4-velocity u^μ − Γ^μ_{αβ} ξ^α u^β (parallel
 * transport). In these coordinates Γ is purely gravitational (∼M/r²), so the expansion is very
 * accurate for a star far smaller than its distance from the hole.
 */
export interface RestFrame {
  x: number[]
  u: number[]
  /** e[a][μ], a = 0, 1, 2 */
  e: number[][]
  gamma: Float64Array
}

export function restFrame(a: number, p: Particles, i: number): RestFrame {
  const { x, u } = toCart(a, p, i)
  const g = new Float64Array(16)
  metricCart(a, x[1], x[2], x[3], g)
  const dot = (v: number[], w: number[]) => {
    let s = 0
    for (let m = 0; m < 4; m++) for (let k = 0; k < 4; k++) s += g[4 * m + k] * v[m] * w[k]
    return s
  }
  const e: number[][] = []
  for (let k = 0; k < 3; k++) {
    let v = [0, 0, 0, 0]
    v[k + 1] = 1
    const vu = dot(v, u)
    v = v.map((c, m) => c + vu * u[m]) // remove the part along u (u·u = −1)
    for (const prev of e) {
      const c = dot(v, prev)
      v = v.map((q, m) => q - c * prev[m])
    }
    const len = Math.sqrt(dot(v, v))
    e.push(v.map((q) => q / len))
  }
  return { x, u, e, gamma: christoffelCart(a, x[1], x[2], x[3]) }
}

/**
 * Release a piece of the body at offset (ξ1, ξ2, ξ3) in its rest frame, at rest relative to its
 * centre, as particle i. The piece's own clock reading differs from the centre's coordinate time
 * (the rest frame's "now" is tilted), so it is then moved along its geodesic to the same t.
 */
export function releaseAt(a: number, f: RestFrame, p: Particles, i: number, xi1: number, xi2: number, xi3: number): void {
  const xi = [0, 0, 0, 0]
  for (let m = 0; m < 4; m++) xi[m] = f.e[0][m] * xi1 + f.e[1][m] * xi2 + f.e[2][m] * xi3
  const x = [0, 0, 0, 0]
  const u = [0, 0, 0, 0]
  for (let m = 0; m < 4; m++) {
    let qx = 0
    let qu = 0
    for (let al = 0; al < 4; al++)
      for (let be = 0; be < 4; be++) {
        const G = f.gamma[16 * m + 4 * al + be]
        qx += G * xi[al] * xi[be]
        qu += G * xi[al] * f.u[be]
      }
    x[m] = f.x[m] + xi[m] - 0.5 * qx
    u[m] = f.u[m] - qu
  }
  fromCart(a, p, i, x[1], x[2], x[3], u)
  if (x[0] !== 0) advance(a, p, i, -x[0])
}

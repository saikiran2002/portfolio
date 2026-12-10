/**
 * Numerical integrators shared by the lab's simulations.
 *
 * Second-order systems (x'' = a(x), e.g. gravity) use flat Float64Arrays of positions and
 * velocities so the hot loops allocate nothing. Symplectic schemes (leapfrog, Yoshida) keep
 * energy errors bounded over millions of steps; RK4 is included because its slow, steady
 * energy drift is the textbook contrast.
 *
 * General first-order systems (y' = f(t, y), e.g. geodesics) use adaptive Dormand–Prince 5(4).
 */

/** writes the acceleration for positions x into out */
export type AccelFn = (x: Float64Array, out: Float64Array) => void

export type SecondOrderIntegrator = 'leapfrog' | 'yoshida4' | 'rk4'

export const INTEGRATOR_INFO: Record<SecondOrderIntegrator, { label: string; order: number; symplectic: boolean }> = {
  leapfrog: { label: 'Leapfrog (KDK)', order: 2, symplectic: true },
  yoshida4: { label: 'Yoshida 4th order', order: 4, symplectic: true },
  rk4: { label: 'Runge–Kutta 4', order: 4, symplectic: false },
}

/** Owns its scratch buffers, so one stepper per simulation */
export class SecondOrderStepper {
  private a: Float64Array
  private k: Float64Array[]
  private tmpX: Float64Array
  private tmpV: Float64Array

  constructor(private n: number) {
    this.a = new Float64Array(n)
    this.k = Array.from({ length: 8 }, () => new Float64Array(n))
    this.tmpX = new Float64Array(n)
    this.tmpV = new Float64Array(n)
  }

  step(kind: SecondOrderIntegrator, x: Float64Array, v: Float64Array, dt: number, acc: AccelFn): void {
    if (kind === 'leapfrog') this.leapfrog(x, v, dt, acc)
    else if (kind === 'yoshida4') this.yoshida4(x, v, dt, acc)
    else this.rk4(x, v, dt, acc)
  }

  /** kick–drift–kick leapfrog (velocity Verlet) */
  leapfrog(x: Float64Array, v: Float64Array, dt: number, acc: AccelFn): void {
    const { a, n } = this
    acc(x, a)
    for (let i = 0; i < n; i++) v[i] += 0.5 * dt * a[i]
    for (let i = 0; i < n; i++) x[i] += dt * v[i]
    acc(x, a)
    for (let i = 0; i < n; i++) v[i] += 0.5 * dt * a[i]
  }

  /** Yoshida (1990) 4th-order symplectic: three leapfrog drifts with tuned weights */
  yoshida4(x: Float64Array, v: Float64Array, dt: number, acc: AccelFn): void {
    const cbrt2 = Math.cbrt(2)
    const w1 = 1 / (2 - cbrt2)
    const w0 = -cbrt2 / (2 - cbrt2)
    const c = [w1 / 2, (w0 + w1) / 2, (w0 + w1) / 2, w1 / 2]
    const d = [w1, w0, w1]
    const { a, n } = this
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < n; i++) x[i] += c[s] * dt * v[i]
      if (s < 3) {
        acc(x, a)
        for (let i = 0; i < n; i++) v[i] += d[s] * dt * a[i]
      }
    }
  }

  /** classical RK4 on the first-order system (x, v)' = (v, a(x)) */
  rk4(x: Float64Array, v: Float64Array, dt: number, acc: AccelFn): void {
    const { n, tmpX, tmpV } = this
    const [kx1, kv1, kx2, kv2, kx3, kv3, kx4, kv4] = this.k
    kx1.set(v)
    acc(x, kv1)
    for (let i = 0; i < n; i++) {
      tmpX[i] = x[i] + 0.5 * dt * kx1[i]
      tmpV[i] = v[i] + 0.5 * dt * kv1[i]
    }
    kx2.set(tmpV)
    acc(tmpX, kv2)
    for (let i = 0; i < n; i++) {
      tmpX[i] = x[i] + 0.5 * dt * kx2[i]
      tmpV[i] = v[i] + 0.5 * dt * kv2[i]
    }
    kx3.set(tmpV)
    acc(tmpX, kv3)
    for (let i = 0; i < n; i++) {
      tmpX[i] = x[i] + dt * kx3[i]
      tmpV[i] = v[i] + dt * kv3[i]
    }
    kx4.set(tmpV)
    acc(tmpX, kv4)
    for (let i = 0; i < n; i++) {
      x[i] += (dt / 6) * (kx1[i] + 2 * kx2[i] + 2 * kx3[i] + kx4[i])
      v[i] += (dt / 6) * (kv1[i] + 2 * kv2[i] + 2 * kv3[i] + kv4[i])
    }
  }
}

/* ---------- adaptive Dormand–Prince 5(4) for y' = f(t, y) ---------- */

export type OdeFn = (t: number, y: Float64Array, dy: Float64Array) => void

export interface Dopri5Options {
  rtol?: number
  atol?: number
  h0?: number
  hMax?: number
  maxSteps?: number
  /** called after every accepted step; return true to stop */
  onStep?: (t: number, y: Float64Array) => boolean | void
}

const A = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
]
const C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1]
const B5 = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0]
const B4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40]

/** Integrates y in place from t0 to t1 (or until onStep returns true). Returns the final t. */
export function dopri5(f: OdeFn, y: Float64Array, t0: number, t1: number, opts: Dopri5Options = {}): number {
  const n = y.length
  const rtol = opts.rtol ?? 1e-8
  const atol = opts.atol ?? 1e-10
  const hMax = opts.hMax ?? Math.abs(t1 - t0)
  const maxSteps = opts.maxSteps ?? 100000
  const dir = Math.sign(t1 - t0) || 1
  let h = Math.min(opts.h0 ?? Math.abs(t1 - t0) / 100, hMax) * dir
  const k = Array.from({ length: 7 }, () => new Float64Array(n))
  const tmp = new Float64Array(n)
  const y5 = new Float64Array(n)
  let t = t0
  f(t, y, k[0])
  for (let steps = 0; steps < maxSteps && dir * (t1 - t) > 0; steps++) {
    if (dir * (t + h - t1) > 0) h = t1 - t
    for (let s = 1; s < 7; s++) {
      for (let i = 0; i < n; i++) {
        let acc = y[i]
        for (let j = 0; j < s; j++) acc += h * A[s][j] * k[j][i]
        tmp[i] = acc
      }
      f(t + C[s] * h, tmp, k[s])
    }
    let err = 0
    for (let i = 0; i < n; i++) {
      let s5 = y[i]
      let s4 = y[i]
      for (let j = 0; j < 7; j++) {
        s5 += h * B5[j] * k[j][i]
        s4 += h * B4[j] * k[j][i]
      }
      y5[i] = s5
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(s5))
      err = Math.max(err, Math.abs(s5 - s4) / sc)
    }
    if (err <= 1 || Math.abs(h) < 1e-14) {
      t += h
      y.set(y5)
      k[0].set(k[6]) // first-same-as-last
      if (opts.onStep?.(t, y)) return t
    }
    const fac = err === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * Math.pow(err, -0.2)))
    h = dir * Math.min(Math.abs(h * fac), hMax)
  }
  return t
}

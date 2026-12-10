/**
 * Kerr black hole: analytic landmarks and null geodesics.
 *
 * Geometric units G = c = M = 1, Boyer–Lindquist coordinates (t, r, θ, φ), spin 0 ≤ a < 1.
 * Photons are traced with the Hamiltonian H = ½ g^{μν} p_μ p_ν = 0. Because the metric does not
 * depend on t or φ, p_t = −E and p_φ = L are conserved; we set E = 1. Multiplying the equations
 * by Σ = r² + a² cos²θ (switching to "Mino time") removes the 1/Σ factor everywhere, so
 *
 *   ΣH·2 = F = Δ p_r² + p_θ² − P²/Δ + T²,   P = (r² + a²) − aL,   T = L/sinθ − a sinθ
 *
 *   dr/dλ = Δ p_r          dθ/dλ = p_θ          dφ/dλ = aP/Δ + T/sinθ
 *   dp_r/dλ = −½ ∂F/∂r     dp_θ/dλ = −T ∂T/∂θ
 *
 * with Δ = r² − 2r + a². The GPU shader (shaders.ts) integrates exactly these equations; this
 * CPU version is used for the equatorial ray diagram and for the unit tests that check them.
 */
import { dopri5 } from '../core/integrators'

export interface KerrLandmarks {
  horizon: number
  innerHorizon: number
  /** equatorial radius of the ergosphere (static limit) */
  ergosphere: number
  iscoPrograde: number
  iscoRetrograde: number
  photonPrograde: number
  photonRetrograde: number
  /** fraction of rest-mass energy a thin disk radiates before falling in from the ISCO */
  efficiency: number
}

export function iscoRadius(a: number, prograde = true): number {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
  const z2 = Math.sqrt(3 * a * a + z1 * z1)
  const s = Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))
  return prograde ? 3 + z2 - s : 3 + z2 + s
}

/** circular equatorial photon orbit radius (Bardeen 1972) */
export function photonOrbit(a: number, prograde = true): number {
  return 2 * (1 + Math.cos((2 / 3) * Math.acos(prograde ? -a : a)))
}

/** specific energy of a prograde circular equatorial orbit at r */
export function circularEnergy(r: number, a: number): number {
  const s = Math.sqrt(r)
  return (1 - 2 / r + a / (r * s)) / Math.sqrt(1 - 3 / r + (2 * a) / (r * s))
}

/** angular velocity dφ/dt of a prograde Keplerian orbit */
export const keplerOmega = (r: number, a: number) => 1 / (Math.pow(r, 1.5) + a)

export function landmarks(a: number): KerrLandmarks {
  const root = Math.sqrt(1 - a * a)
  const isco = iscoRadius(a, true)
  return {
    horizon: 1 + root,
    innerHorizon: 1 - root,
    ergosphere: 2,
    iscoPrograde: isco,
    iscoRetrograde: iscoRadius(a, false),
    photonPrograde: photonOrbit(a, true),
    photonRetrograde: photonOrbit(a, false),
    efficiency: 1 - circularEnergy(isco, a),
  }
}

/**
 * Redshift factor g = ν_observed / ν_emitted for light from disk gas on a prograde Keplerian
 * orbit at radius r, reaching a distant observer with angular momentum L (E = 1):
 * g = 1 / (u^t (1 − Ω L)). It combines gravitational redshift, time dilation and Doppler.
 */
export function diskRedshift(r: number, a: number, L: number): number {
  const om = keplerOmega(r, a)
  const gtt = -(1 - 2 / r)
  const gtp = (-2 * a) / r
  const gpp = r * r + a * a + (2 * a * a) / r
  const norm = -(gtt + 2 * gtp * om + gpp * om * om)
  if (norm <= 0) return 0
  const ut = 1 / Math.sqrt(norm)
  return 1 / (ut * (1 - om * L))
}

/** state: r, θ, φ, p_r, p_θ */
export type RayState = Float64Array

export function geodesicRHS(a: number, L: number) {
  return (_t: number, y: Float64Array, dy: Float64Array) => {
    const r = y[0], th = y[1], pr = y[3], pth = y[4]
    let s = Math.sin(th)
    // keep the sign of sin θ so a ray can pass smoothly over a pole, but never divide by zero
    if (Math.abs(s) < 1e-9) s = s < 0 ? -1e-9 : 1e-9
    const c = Math.cos(th)
    const D = r * r - 2 * r + a * a
    const dD = 2 * r - 2
    const P = r * r + a * a - a * L
    const T = L / s - a * s
    const dT = -L * c / (s * s) - a * c
    dy[0] = D * pr
    dy[1] = pth
    dy[2] = (a * P) / D + T / s
    dy[3] = -0.5 * (dD * pr * pr - (4 * r * P) / D + (P * P * dD) / (D * D))
    dy[4] = -T * dT
  }
}

/** the null constraint F (should stay ≈ 0 along a ray) */
export function constraint(y: Float64Array, a: number, L: number): number {
  const r = y[0], th = y[1], pr = y[3], pth = y[4]
  const s = Math.sin(th)
  const D = r * r - 2 * r + a * a
  const P = r * r + a * a - a * L
  const T = L / s - a * s
  return D * pr * pr + pth * pth - (P * P) / D + T * T
}

/**
 * Initial ray for a camera at (r, θ) whose local frame is the zero-angular-momentum observer
 * (ZAMO). (nr, nth, nph) is the unit view direction in that frame: nr < 0 looks at the hole,
 * nth > 0 points toward increasing θ (down), nph > 0 along the rotation. Returns L and the state,
 * normalised to E = 1.
 */
export function cameraRay(a: number, r: number, th: number, nr: number, nth: number, nph: number) {
  const s = Math.sin(th), c = Math.cos(th)
  const sig = r * r + a * a * c * c
  const D = r * r - 2 * r + a * a
  const A = (r * r + a * a) ** 2 - a * a * D * s * s
  const lapse = Math.sqrt((sig * D) / A)
  const omega = (2 * a * r) / A
  const pr = Math.sqrt(sig / D) * nr
  const pth = Math.sqrt(sig) * nth
  const pph = Math.sqrt(A / sig) * s * nph
  const E = lapse + omega * pph
  return { L: pph / E, state: Float64Array.from([r, th, 0, pr / E, pth / E]) }
}

export type RayFate = 'horizon' | 'escape' | 'disk'

export interface TracedRay {
  fate: RayFate
  /** equatorial-plane points (x, y) for drawing, in units of M */
  path: [number, number][]
  diskR?: number
}

/**
 * Trace an equatorial photon (θ = π/2) coming in from x = x0 with impact parameter b
 * (= L for E = 1). Positive b passes the hole on the side moving with its spin.
 */
export function traceEquatorial(a: number, b: number, x0 = 30, rEscape = 40): TracedRay {
  // start on the line x = x0, offset sideways by b, heading in −x: then L = b at large distance
  const r0 = Math.hypot(x0, b)
  const phi0 = Math.atan2(b, x0)
  const L = b
  const D = r0 * r0 - 2 * r0 + a * a
  const P = r0 * r0 + a * a - a * L
  const T = L - a
  const rad = (P * P) / D - T * T
  if (rad < 0) return { fate: 'escape', path: [] }
  const y = Float64Array.from([r0, Math.PI / 2, phi0, -Math.sqrt(rad / D), 0])
  const rh = 1 + Math.sqrt(1 - a * a)
  const path: [number, number][] = [[x0, b]]
  let fate: RayFate = 'escape'
  dopri5(geodesicRHS(a, L), y, 0, 50, {
    rtol: 1e-9,
    atol: 1e-11,
    h0: 1e-4,
    hMax: 0.05,
    maxSteps: 20000,
    onStep: (_t, s) => {
      path.push([s[0] * Math.cos(s[2]), s[0] * Math.sin(s[2])])
      if (s[0] < rh * 1.01) {
        fate = 'horizon'
        return true
      }
      if (s[0] > rEscape && s[3] > 0) return true
    },
  })
  return { fate, path }
}

/* ---------- tracing single camera pixels on the CPU (for labels and tests) ---------- */

export interface CameraSpec {
  spin: number
  /** camera radius in M */
  distance: number
  /** polar angle from the spin axis, degrees */
  inclination: number
  /** vertical field of view, degrees */
  fov: number
  diskOuter: number
  /** image width / height */
  aspect: number
}

export interface PixelTrace {
  kind: 'disk' | 'horizon' | 'sky'
  /** disk hits: radius, cos of the azimuth relative to the camera (+1 = nearest point), redshift g */
  r: number
  cosPhi: number
  g: number
  /** how many times the ray crossed the equatorial plane outside the disk before this */
  order: number
}

/**
 * Where does the light arriving at image position (u, v) come from? u and v run from −1 to 1
 * across the image (v up). This mirrors the GPU tracer in shaders.ts step for step in physics,
 * but uses the adaptive integrator, so it doubles as an independent check on it.
 */
export function tracePixel(cam: CameraSpec, u: number, v: number): PixelTrace {
  const a = cam.spin
  const t = Math.tan((cam.fov * Math.PI) / 360)
  const n = [-1, -v * t, u * cam.aspect * t]
  const len = Math.hypot(n[0], n[1], n[2])
  // the photon that reaches the camera travels along −n; we follow it backward in time
  const { L, state: y } = cameraRay(a, cam.distance, (cam.inclination * Math.PI) / 180, -n[0] / len, -n[1] / len, -n[2] / len)
  const rin = iscoRadius(a, true)
  const rh = 1 + Math.sqrt(1 - a * a)
  const rEsc = Math.max(cam.distance * 1.6, 50)
  const out: PixelTrace = { kind: 'horizon', r: 0, cosPhi: 0, g: 0, order: 0 }
  let pr = y[0], pth = y[1], pph = y[2]
  dopri5(geodesicRHS(a, L), y, 0, -200, {
    rtol: 1e-7,
    atol: 1e-9,
    h0: 1e-4,
    hMax: 0.002,
    maxSteps: 40000,
    onStep: (_t, s) => {
      const c0 = Math.cos(pth)
      const c1 = Math.cos(s[1])
      if (c0 * c1 <= 0 && c0 !== c1) {
        const f = c0 / (c0 - c1)
        const rr = pr + (s[0] - pr) * f
        if (rr > rin && rr < cam.diskOuter) {
          const ph = pph + (s[2] - pph) * f
          const th = pth + (s[1] - pth) * f
          out.kind = 'disk'
          out.r = rr
          // past a pole, θ leaves (0, π) and the true azimuth is φ + π
          out.cosPhi = Math.cos(ph) * Math.sign(Math.sin(th))
          out.g = diskRedshift(rr, a, L)
          return true
        }
        out.order++
      }
      if (s[0] < rh * 1.01 + 0.005) return true
      if (s[0] > rEsc && s[0] > pr) {
        out.kind = 'sky'
        return true
      }
      pr = s[0]
      pth = s[1]
      pph = s[2]
    },
  })
  return out
}

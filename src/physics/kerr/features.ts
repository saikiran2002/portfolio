/**
 * Finds where the recognisable parts of a black hole image sit for a given camera, so the page
 * can label them. It traces a column and a row of pixels on the CPU and looks for the runs of
 * each kind of light:
 *
 *  - shadow:  rays that end on the event horizon
 *  - far:     direct image of the disk's far side, lifted into view by light bending
 *  - second:  light that first passed through the disk plane outside the disk, swung round the
 *             hole and hit the disk from the other face (the image under the shadow)
 *  - ring:    the edge of the shadow, where light circles the hole before escaping
 *  - bright / dim: the sides of the disk moving toward and away from the camera
 *
 * Positions are fractions of the image: x from the left, y from the top.
 */
import { tracePixel, type CameraSpec, type PixelTrace } from './kerr'

export type FeatureId = 'shadow' | 'far' | 'second' | 'ring' | 'bright' | 'dim'
export type Features = Partial<Record<FeatureId, { x: number; y: number }>>

type Kind = 'sky' | 'horizon' | 'far' | 'near' | 'second'

const classify = (p: PixelTrace): Kind => {
  if (p.kind !== 'disk') return p.kind
  if (p.order > 0) return 'second'
  return p.cosPhi < 0 ? 'far' : 'near'
}

const COLUMN = 140
const ROW = 90

export function findFeatures(cam: CameraSpec): Features {
  const out: Features = {}
  const toX = (u: number) => (u + 1) / 2
  const toY = (v: number) => (1 - v) / 2

  // centre column, top to bottom: longest run of each kind
  const vs = Array.from({ length: COLUMN }, (_, i) => 1 - (2 * (i + 0.5)) / COLUMN)
  const kinds = vs.map((v) => classify(tracePixel(cam, 0, v)))
  const best: Partial<Record<Kind, { from: number; to: number }>> = {}
  for (let i = 0; i < COLUMN; ) {
    let j = i
    while (j + 1 < COLUMN && kinds[j + 1] === kinds[i]) j++
    const cur = best[kinds[i]]
    if (!cur || j - i > cur.to - cur.from) best[kinds[i]] = { from: i, to: j }
    i = j + 1
  }
  const mid = (k: Kind, minLen: number) => {
    const run = best[k]
    if (!run || run.to - run.from + 1 < minLen) return undefined
    return (vs[run.from] + vs[run.to]) / 2
  }
  const vShadow = mid('horizon', 3)
  const vFar = mid('far', 3)
  const vSecond = mid('second', 3)
  if (vShadow !== undefined) out.shadow = { x: 0.5, y: toY(vShadow) }
  if (vFar !== undefined) out.far = { x: 0.5, y: toY(vFar) }
  if (vSecond !== undefined) out.second = { x: 0.5, y: toY(vSecond) }

  // photon ring: walk right from the middle of the shadow to its edge, then bisect
  if (vShadow !== undefined) {
    const inShadow = (u: number) => tracePixel(cam, u, vShadow).kind === 'horizon'
    let lo = 0
    let hi = 0
    while (hi < 1 && inShadow(hi)) {
      lo = hi
      hi += 0.03
    }
    if (hi < 1) {
      for (let k = 0; k < 7; k++) {
        const m = (lo + hi) / 2
        if (inShadow(m)) lo = m
        else hi = m
      }
      out.ring = { x: toX(hi), y: toY(vShadow) }
    }
  }

  // Doppler: along the row through the image centre, compare the direct disk light on the two
  // sides of the hole. The side with the larger mean redshift factor g is coming toward us.
  const sides = [
    { us: [] as number[], g: 0 },
    { us: [] as number[], g: 0 },
  ]
  for (let i = 0; i < ROW; i++) {
    const u = -1 + (2 * (i + 0.5)) / ROW
    const p = tracePixel(cam, u, 0)
    if (p.kind !== 'disk' || p.order > 0) continue
    const side = sides[u < 0 ? 0 : 1]
    side.us.push(u)
    side.g += p.g
  }
  if (sides[0].us.length > 2 && sides[1].us.length > 2) {
    const [l, r] = sides.map((s) => ({ g: s.g / s.us.length, u: s.us[Math.floor(s.us.length / 2)] }))
    if (Math.abs(l.g - r.g) > 0.08) {
      const [hi, lo] = l.g > r.g ? [l, r] : [r, l]
      out.bright = { x: toX(hi.u), y: 0.5 }
      out.dim = { x: toX(lo.u), y: 0.5 }
    }
  }
  return out
}

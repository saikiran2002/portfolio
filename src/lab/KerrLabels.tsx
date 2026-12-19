import { useEffect, useRef, useState } from 'react'
import { findFeatures, type FeatureId, type Features } from '../physics/kerr/features'

interface KerrLabelsProps {
  spin: number
  inclination: number
  distance: number
  fov: number
  diskOuter: number
  /** the Doppler labels only make sense while the effect is switched on */
  doppler: boolean
  /**
   * Part of the image (pixels) that another readout occupies: a box at the top left, or a strip
   * of height h along the bottom. Labels there are left out.
   */
  clear?: { w: number; h: number; bottom?: boolean }
}

// Text for each feature and where its label sits relative to the point it names
// (fractions of the image; the leader line joins the two).
const LABELS: Record<FeatureId, { title: string; sub?: string; dx: number; dy: number }> = {
  shadow: { title: 'SHADOW', dx: 0, dy: 0 },
  far: { title: 'Far side of the disk', sub: 'its light bends around the hole', dx: 0.2, dy: -0.12 },
  ring: { title: 'Photon ring', sub: 'light that circled the hole', dx: 0.21, dy: -0.04 },
  second: { title: 'Second image', sub: "the far disk's other face", dx: -0.23, dy: 0.09 },
  bright: { title: 'Gas moving toward you', sub: 'brighter and bluer', dx: 0, dy: -0.2 },
  dim: { title: 'Gas moving away', sub: 'dimmer and redder', dx: 0.02, dy: 0.19 },
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/**
 * NASA-style callouts over the ray-traced image. The positions are not hand-placed: they are
 * found by tracing a few hundred photons on the CPU for the current camera (see features.ts),
 * so the labels follow the image as the spin, inclination or distance change.
 */
export default function KerrLabels({ spin, inclination, distance, fov, diskOuter, doppler, clear }: KerrLabelsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [aspect, setAspect] = useState(1.6)
  const [found, setFound] = useState<{ key: string; features: Features } | null>(null)
  const key = [spin, inclination, distance, fov, diskOuter, aspect.toFixed(3)].join('|')

  useEffect(() => {
    const el = ref.current!
    const measure = () => el.clientHeight > 0 && setAspect(el.clientWidth / el.clientHeight)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return () => ro.disconnect()
  }, [])

  // recompute once the camera has settled; meanwhile the stale labels fade out
  useEffect(() => {
    const t = setTimeout(() => {
      setFound({ key, features: findFeatures({ spin, inclination, distance, fov, diskOuter, aspect }) })
    }, 180)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const items = (Object.keys(LABELS) as FeatureId[])
    .filter((id) => found?.features[id] && (doppler || (id !== 'bright' && id !== 'dim')))
    .map((id) => {
      const a = found!.features[id]!
      const l = LABELS[id]
      return { id, a, l, tx: clamp(a.x + l.dx, 0.14, 0.86), ty: clamp(a.y + l.dy, 0.07, 0.84) }
    })
    .filter((i) => {
      if (!clear || i.id === 'shadow') return true
      const el = ref.current
      if (!el) return true
      // a label is about 170 px wide and 40 px tall, centred on (tx, ty)
      if (clear.bottom) return i.ty * el.clientHeight + 20 < el.clientHeight - clear.h
      return i.tx * el.clientWidth - 85 > clear.w || i.ty * el.clientHeight - 20 > clear.h
    })

  return (
    <div ref={ref} className={`kerr-labels${found?.key === key ? '' : ' stale'}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {items
          .filter((i) => i.id !== 'shadow')
          .map((i) => (
            <line key={i.id} x1={i.a.x * 100} y1={i.a.y * 100} x2={i.tx * 100} y2={i.ty * 100} />
          ))}
      </svg>
      {items.map((i) =>
        i.id === 'shadow' ? (
          <span key={i.id} className="kerr-label bare" style={{ left: `${i.tx * 100}%`, top: `${i.ty * 100}%` }}>
            {i.l.title}
          </span>
        ) : (
          <span key={i.id}>
            <span className="kerr-dot" style={{ left: `${i.a.x * 100}%`, top: `${i.a.y * 100}%` }} />
            <span className="kerr-label" style={{ left: `${i.tx * 100}%`, top: `${i.ty * 100}%` }}>
              {i.l.title}
              {i.l.sub && <small>{i.l.sub}</small>}
            </span>
          </span>
        )
      )}
    </div>
  )
}

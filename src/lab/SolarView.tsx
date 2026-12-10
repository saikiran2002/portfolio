import { useEffect, useRef, useState } from 'react'
import { INTEGRATOR_INFO, type SecondOrderIntegrator } from '../physics/core/integrators'
import type { Observable } from '../physics/core/types'
import { PLANETS } from '../physics/solar/ephemeris'
import { DEFAULT_SOLAR, SolarSystem, type SolarParams } from '../physics/solar/nbody'
import { Panel, Readouts, Select, Slider, Toggle } from './controls'

interface ViewState {
  yaw: number
  pitch: number
  zoom: number
  compressed: boolean
  labels: boolean
}

const PERIOD_DAYS: Record<string, number> = Object.fromEntries(
  PLANETS.map((p) => [p.name, 365.25 * Math.pow(p.el[0], 1.5)])
)
const TRAIL_POINTS = 260

interface Trail {
  pts: Float64Array // x, y, z ring buffer
  head: number
  count: number
  every: number // days between samples
  nextAt: number
}

export default function SolarView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const simRef = useRef<SolarSystem | null>(null)
  const [params, setParams] = useState<SolarParams>(DEFAULT_SOLAR)
  const [yearsPerSec, setYearsPerSec] = useState(0.5)
  const [playing, setPlaying] = useState(true)
  const [readouts, setReadouts] = useState<Observable[]>([])
  const [view, setView] = useState<ViewState>({ yaw: -0.4, pitch: 0.95, zoom: 1.3, compressed: true, labels: true })
  const live = useRef({ yearsPerSec, playing, view })
  live.current = { yearsPerSec, playing, view }
  const trails = useRef<Trail[]>([])
  const [resetKey, setResetKey] = useState(0)

  if (!simRef.current) simRef.current = new SolarSystem(new Date(), DEFAULT_SOLAR)

  useEffect(() => {
    simRef.current!.setParams(params)
  }, [params])

  // the render/step loop
  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const sim = simRef.current!
    trails.current = []
    let raf = 0
    let last = performance.now()
    let lastReadout = 0
    let w = 0
    let h = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    const ensureTrails = () => {
      while (trails.current.length < sim.bodies.length) {
        const b = sim.bodies[trails.current.length]
        const period = b.visitor ? 365.25 * 400 : (PERIOD_DAYS[b.name] ?? 365)
        trails.current.push({ pts: new Float64Array(TRAIL_POINTS * 3), head: 0, count: 0, every: (period * 0.92) / TRAIL_POINTS, nextAt: sim.jd })
      }
    }

    const sampleTrails = () => {
      ensureTrails()
      sim.bodies.forEach((_, i) => {
        const t = trails.current[i]
        if (sim.jd < t.nextAt || i === 0) return
        t.pts.set(sim.x.subarray(3 * i, 3 * i + 3), 3 * t.head)
        t.head = (t.head + 1) % TRAIL_POINTS
        t.count = Math.min(TRAIL_POINTS, t.count + 1)
        t.nextAt = sim.jd + t.every
      })
    }

    const loop = (now: number) => {
      const dtReal = Math.min(0.05, (now - last) / 1000)
      last = now
      const { yearsPerSec, playing, view } = live.current
      if (playing) {
        // advance in chunks so trails get sampled finely enough
        let days = Math.min(yearsPerSec * 365.25 * dtReal, 4000 * sim.params.dt)
        const chunk = 2
        while (days > 0) {
          const d = Math.min(chunk, days)
          sim.step(d)
          sampleTrails()
          days -= d
        }
      }
      draw(ctx, sim, trails.current, view, w, h)
      if (now - lastReadout > 250) {
        lastReadout = now
        setReadouts(sim.observables())
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [resetKey])

  // drag to orbit the view, wheel / pinch to zoom
  useEffect(() => {
    const canvas = canvasRef.current!
    const pointers = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    const move = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d0 = Math.hypot(a.x - b.x, a.y - b.y)
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const [c, d] = [...pointers.values()]
        const d1 = Math.hypot(c.x - d.x, c.y - d.y)
        if (pinch && d0 > 0) setView((v) => ({ ...v, zoom: clampZoom(v.zoom * (d1 / d0)) }))
        pinch = d1
        return
      }
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      setView((v) => ({ ...v, yaw: v.yaw + dx * 0.006, pitch: Math.max(0, Math.min(Math.PI / 2, v.pitch - dy * 0.006)) }))
    }
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      pinch = 0
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      setView((v) => ({ ...v, zoom: clampZoom(v.zoom * Math.exp(-e.deltaY * 0.0015)) }))
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, { passive: false })
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
    }
  }, [])

  const patch = (p: Partial<SolarParams>) => setParams((prev) => ({ ...prev, ...p }))
  const reset = () => {
    simRef.current = new SolarSystem(new Date(), params)
    setResetKey((k) => k + 1)
  }
  const launchVisitor = () => {
    simRef.current!.addVisitor(0.5, 25 + Math.random() * 20)
    setYearsPerSec((y) => Math.max(y, 20))
  }

  return (
    <div className="lab-layout">
      <div className="lab-stage">
        <canvas ref={canvasRef} className="lab-canvas" aria-label="Solar system simulation. Drag to rotate, scroll to zoom." />
        <div className="lab-stage-bar">
          <button className="lab-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
            <i className={playing ? 'fa-solid fa-pause' : 'fa-solid fa-play'} />
          </button>
          <button className="lab-btn" onClick={reset} title="Back to today's real planet positions">
            <i className="fa-solid fa-rotate-left" /> Today
          </button>
          <button className="lab-btn" onClick={launchVisitor} title="Send a half-solar-mass star through the outer system">
            <i className="fa-solid fa-meteor" /> Stellar flyby
          </button>
          <span className="lab-stage-hint">Drag to rotate · scroll to zoom</span>
        </div>
      </div>

      <aside className="lab-side">
        <Panel title="Live measurements">
          <Readouts items={readouts} />
        </Panel>
        <Panel title="Controls">
          <Slider
            label="Speed"
            value={Math.log10(yearsPerSec)}
            min={-2}
            max={2}
            step={0.01}
            onChange={(v) => setYearsPerSec(Math.pow(10, v))}
            format={(v) => {
              const y = Math.pow(10, v)
              return y < 1 ? `${Math.round(y * 365)} days/s` : `${y.toFixed(y < 10 ? 1 : 0)} yr/s`
            }}
          />
          <Slider
            label="Jupiter mass"
            value={params.jupiterMass}
            min={1}
            max={80}
            step={1}
            onChange={(v) => patch({ jupiterMass: v })}
            format={(v) => `${v}×`}
            hint="Scale Jupiter up toward a brown dwarf and watch the inner planets' orbits get pumped and destabilised."
          />
          <Select<SecondOrderIntegrator>
            label="Integrator"
            value={params.integrator}
            options={(Object.keys(INTEGRATOR_INFO) as SecondOrderIntegrator[]).map((k) => ({ value: k, label: INTEGRATOR_INFO[k].label }))}
            onChange={(v) => patch({ integrator: v })}
          />
          <Select
            label="Time step"
            value={String(params.dt)}
            options={['0.05', '0.1', '0.5', '2', '8', '20'].map((d) => ({ value: d, label: `${d} days` }))}
            onChange={(v) => patch({ dt: +v })}
          />
          <Toggle
            label="General relativity (1PN Sun)"
            checked={params.relativity}
            onChange={(v) => patch({ relativity: v })}
            hint="Adds the Schwarzschild correction to the Sun's gravity, responsible for 43″/century of Mercury's precession."
          />
          <Toggle label="Compress distances (√r)" checked={view.compressed} onChange={(v) => setView((s) => ({ ...s, compressed: v }))} />
          <Toggle label="Labels" checked={view.labels} onChange={(v) => setView((s) => ({ ...s, labels: v }))} />
        </Panel>
      </aside>
    </div>
  )
}

const clampZoom = (z: number) => Math.max(0.15, Math.min(40, z))

function draw(ctx: CanvasRenderingContext2D, sim: SolarSystem, trails: Trail[], view: ViewState, w: number, h: number) {
  ctx.fillStyle = '#04060f'
  ctx.fillRect(0, 0, w, h)
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw)
  const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch)
  const outer = view.compressed ? Math.sqrt(32) : 32
  const scale = (Math.min(w, h) * 0.46 * view.zoom) / outer
  const sun = [sim.x[0], sim.x[1], sim.x[2]]

  // heliocentric → screen. Pitch 0 looks edge-on, π/2 looks down on the ecliptic.
  const project = (x: number, y: number, z: number) => {
    x -= sun[0]; y -= sun[1]; z -= sun[2]
    if (view.compressed) {
      const r = Math.hypot(x, y, z)
      const k = r > 0 ? Math.sqrt(r) / r : 0
      x *= k; y *= k; z *= k
    }
    const x1 = cy * x - sy * y
    const y1 = sy * x + cy * y
    const sx = x1
    const syy = sp * y1 - cp * z
    const depth = cp * y1 + sp * z
    return [w / 2 + sx * scale, h / 2 + syy * scale, depth] as const
  }

  // trails
  ctx.lineWidth = 1.1
  trails.forEach((t, i) => {
    if (i === 0 || t.count < 2 || i >= sim.bodies.length) return
    const b = sim.bodies[i]
    ctx.strokeStyle = b.color
    for (let k = 1; k < t.count; k++) {
      const i0 = (t.head - t.count + k - 1 + TRAIL_POINTS) % TRAIL_POINTS
      const i1 = (i0 + 1) % TRAIL_POINTS
      const p0 = project(t.pts[3 * i0], t.pts[3 * i0 + 1], t.pts[3 * i0 + 2])
      const p1 = project(t.pts[3 * i1], t.pts[3 * i1 + 1], t.pts[3 * i1 + 2])
      ctx.globalAlpha = 0.05 + 0.5 * (k / t.count)
      ctx.beginPath()
      ctx.moveTo(p0[0], p0[1])
      ctx.lineTo(p1[0], p1[1])
      ctx.stroke()
    }
  })
  ctx.globalAlpha = 1

  // bodies, far to near
  const order = sim.bodies.map((_, i) => ({ i, p: project(sim.x[3 * i], sim.x[3 * i + 1], sim.x[3 * i + 2]) }))
  order.sort((a, b) => a.p[2] - b.p[2])
  ctx.font = '500 11px Inter, system-ui, sans-serif'
  for (const { i, p } of order) {
    const b = sim.bodies[i]
    const [x, y] = p
    const r = b.size * Math.min(1.6, Math.max(0.7, Math.sqrt(view.zoom)))
    if (i === 0 || b.visitor) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4)
      g.addColorStop(0, b.visitor ? 'rgba(255,170,140,.9)' : 'rgba(255,225,150,.95)')
      g.addColorStop(0.3, b.visitor ? 'rgba(255,120,90,.35)' : 'rgba(255,190,90,.35)')
      g.addColorStop(1, 'rgba(255,150,60,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r * 4, 0, Math.PI * 2)
      ctx.fill()
    }
    if (b.rings) {
      ctx.strokeStyle = 'rgba(233,215,165,.7)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.ellipse(x, y, r * 2, r * 2 * Math.max(0.2, Math.sin(view.pitch)), 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = b.color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    if (view.labels && i > 0) {
      ctx.fillStyle = 'rgba(220,230,250,.75)'
      ctx.fillText(b.name, x + r + 4, y - r - 2)
    }
  }
}

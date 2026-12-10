import { useEffect, useMemo, useRef, useState } from 'react'
import type { Observable } from '../physics/core/types'
import { keplerOmega, landmarks, traceEquatorial, type TracedRay } from '../physics/kerr/kerr'
import { DEFAULT_KERR, KerrRenderer, type KerrParams } from '../physics/kerr/KerrRenderer'
import { durationOf, lengthOf, MASS_PRESETS } from '../physics/kerr/units'
import { Panel, Readouts, Select, Slider, Toggle } from './controls'
import KerrLabels from './KerrLabels'

export default function KerrView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<KerrRenderer | null>(null)
  const [params, setParams] = useState<KerrParams>(DEFAULT_KERR)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [mode, setMode] = useState('')
  const [labels, setLabels] = useState(true)
  const [massId, setMassId] = useState('sgra')
  // the readouts and controls stay out of the way until someone asks for them
  const [panelOpen, setPanelOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!panelOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setPanelOpen(false)
      toggleRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panelOpen])

  // set up WebGL and the frame loop; `generation` bumps when the browser restores a lost context
  const [generation, setGeneration] = useState(0)
  const paramsRef = useRef(params)
  paramsRef.current = params
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let renderer: KerrRenderer
    try {
      renderer = new KerrRenderer(canvas)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return
    }
    setError(null)
    rendererRef.current = renderer
    if (new URLSearchParams(location.search).get('quality') === 'full') renderer.autoEconomy = false
    renderer.setParams(paramsRef.current)
    setMode(renderer.progressive ? 'GPU ray tracing, progressive' : 'GPU ray tracing, static (no float render targets)')
    const ro = new ResizeObserver(() => renderer.resize(canvas.clientWidth, canvas.clientHeight))
    ro.observe(canvas)
    renderer.resize(canvas.clientWidth, canvas.clientHeight)
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = performance.now()
    let shownProgress = -1
    const loop = (now: number) => {
      const dt = reduce ? 0 : Math.min(0.05, (now - last) / 1000)
      last = now
      renderer.frame(dt)
      if (renderer.progress !== shownProgress) {
        shownProgress = renderer.progress
        setProgress(shownProgress)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // if the GPU drops the context, pause and rebuild everything once the browser restores it
    const lost = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(raf)
      setProgress(0)
    }
    const restored = () => setGeneration((g) => g + 1)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      renderer.dispose()
      rendererRef.current = null
    }
  }, [generation])

  useEffect(() => {
    rendererRef.current?.setParams(params)
  }, [params])

  // drag: horizontal turns the camera round the spin axis, vertical changes inclination
  useEffect(() => {
    const canvas = canvasRef.current!
    let drag: { x: number; y: number; id: number } | null = null
    let idle = 0
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      if (Math.abs(dy) > 0) rendererRef.current?.setInteracting(true)
      setParams((p) => ({
        ...p,
        azimuth: p.azimuth - dx * 0.3,
        inclination: Math.max(3, Math.min(177, p.inclination + dy * 0.25)),
      }))
    }
    const up = () => {
      drag = null
      rendererRef.current?.setInteracting(false)
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      rendererRef.current?.setInteracting(true)
      clearTimeout(idle)
      idle = window.setTimeout(() => rendererRef.current?.setInteracting(false), 200)
      setParams((p) => ({ ...p, distance: Math.max(8, Math.min(60, p.distance * Math.exp(e.deltaY * 0.001))) }))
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

  const lm = landmarks(params.spin)
  // with a mass chosen, every length (∝ GM/c²) and time (∝ GM/c³) also gets real units
  const suns = MASS_PRESETS.find((m) => m.id === massId)?.solarMasses ?? null
  const km = (m: number) => (suns ? lengthOf(m, suns) : undefined)
  const iscoPeriod = (2 * Math.PI) / keplerOmega(lm.iscoPrograde, params.spin)
  const readouts: Observable[] = [
    { label: 'Event horizon r₊', value: lm.horizon, unit: 'M', digits: 3, note: km(lm.horizon), hint: 'r₊ = M + √(M² − a²). Nothing, not even light, gets back out from inside.' },
    { label: 'Ergosphere (equator)', value: lm.ergosphere, unit: 'M', digits: 1, note: km(lm.ergosphere), hint: 'Inside the static limit, frame dragging forces everything to co-rotate with the hole.' },
    { label: 'Photon orbit, prograde', value: lm.photonPrograde, unit: 'M', digits: 3, note: km(lm.photonPrograde), hint: 'Light can circle the hole here; it outlines the edge of the shadow on the co-rotating side.' },
    { label: 'Photon orbit, retrograde', value: lm.photonRetrograde, unit: 'M', digits: 3, note: km(lm.photonRetrograde) },
    { label: 'ISCO (disk inner edge)', value: lm.iscoPrograde, unit: 'M', digits: 3, note: km(lm.iscoPrograde), hint: 'Innermost stable circular orbit. Gas inside it plunges, so the disk ends here.' },
    { label: 'Orbit time at the ISCO', value: iscoPeriod, unit: 'M', digits: 1, note: suns ? durationOf(iscoPeriod, suns) : undefined, hint: 'How long gas at the inner edge takes to circle the hole, as timed by a distant observer: T = 2π(r^1.5 + a) GM/c³.' },
    { label: 'Radiative efficiency', value: lm.efficiency * 100, unit: '%', digits: 1, hint: 'Fraction of rest-mass energy radiated by gas spiralling down to the ISCO: 5.7% at a = 0, 32% at a = 0.998.' },
  ]

  const patch = (p: Partial<KerrParams>) => setParams((prev) => ({ ...prev, ...p }))
  const deg = (v: number) => `${Math.round(v)}°`

  return (
    <div className={`lab-layout${panelOpen ? ' panel-open' : ''}`}>
      <div className="lab-stage">
        <canvas ref={canvasRef} className="lab-canvas" aria-label="Ray-traced Kerr black hole. Drag to orbit, scroll to zoom." />
        {labels && !error && (
          <KerrLabels spin={params.spin} inclination={params.inclination} distance={params.distance} fov={params.fov} diskOuter={params.diskOuter} doppler={params.doppler} />
        )}
        {error && (
          <div className="lab-error">
            <i className="fa-solid fa-triangle-exclamation" /> This simulation needs WebGL2, which isn't available here: {error}
          </div>
        )}
        <button
          ref={toggleRef}
          type="button"
          className="lab-btn lab-side-toggle"
          aria-expanded={panelOpen}
          aria-controls="kerr-side"
          onClick={() => setPanelOpen((o) => !o)}
        >
          <i className={panelOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-sliders'} aria-hidden="true" />
          {panelOpen ? 'Hide controls' : 'Controls and readouts'}
        </button>
        <div className="lab-stage-bar">
          {progress < 1 && !error && (
            <span className="lab-progress">
              <i className="fa-solid fa-spinner fa-spin" /> Tracing photons… {Math.round(progress * 100)}%
            </span>
          )}
          <span className="lab-stage-hint">Drag to orbit · scroll to zoom</span>
        </div>
      </div>

      {panelOpen && (
      <aside className="lab-side" id="kerr-side" aria-label="Black hole readouts and controls">
        <div className="lab-side-head">
          <span>Controls and readouts</span>
          <button type="button" className="lab-side-close" aria-label="Hide controls" onClick={() => setPanelOpen(false)}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <Panel title="Black hole">
          <Select label="Mass" value={massId} options={MASS_PRESETS.map((m) => ({ value: m.id, label: m.label }))} onChange={setMassId} />
          <Readouts items={readouts} />
          {mode && <p className="lab-note">{mode}</p>}
        </Panel>
        <Panel title="Controls">
          <Toggle label="Labels" checked={labels} onChange={setLabels} hint="Callouts placed by tracing photons for the current view, so they follow the image as you change it." />
          <Slider label="Spin a/M" value={params.spin} min={0} max={0.998} step={0.001} onChange={(v) => patch({ spin: v })} format={(v) => v.toFixed(3)} hint="0 is a Schwarzschild (non-rotating) hole; 0.998 is Thorne's limit for holes spun up by a disk." />
          <Slider label="Inclination" value={params.inclination} min={3} max={177} step={1} onChange={(v) => patch({ inclination: v })} format={deg} hint="Angle between the line of sight and the spin axis. 90° is edge-on." />
          <Slider label="Camera distance" value={params.distance} min={8} max={60} step={0.5} onChange={(v) => patch({ distance: v })} format={(v) => `${v.toFixed(1)} M`} />
          <Slider label="Disk outer edge" value={params.diskOuter} min={6} max={24} step={0.5} onChange={(v) => patch({ diskOuter: v })} format={(v) => `${v.toFixed(1)} M`} />
          <Slider label="Field of view" value={params.fov} min={15} max={80} step={1} onChange={(v) => patch({ fov: v })} format={deg} />
          <Slider label="Exposure" value={params.exposure} min={0.5} max={8} step={0.1} onChange={(v) => patch({ exposure: v })} format={(v) => v.toFixed(1)} />
          <Slider label="Disk time scale" value={params.speed} min={0} max={30} step={1} onChange={(v) => patch({ speed: v })} format={(v) => `${v} M/s`} hint={`How many units of GM/c³ pass per real second.${suns ? ` For this hole, 1 M = ${durationOf(1, suns)}.` : ' For a 10-solar-mass hole, 1 M ≈ 49 µs.'}`} />
          <Toggle label="Doppler beaming and redshift" checked={params.doppler} onChange={(v) => patch({ doppler: v })} hint="Switch off to see the disk as if every part emitted at its rest frequency: the lopsided brightness disappears." />
        </Panel>
        <Panel title="Equatorial light paths">
          <RayDiagram spin={params.spin} />
        </Panel>
      </aside>
      )}
    </div>
  )
}

/** Top-down view of photons in the equatorial plane, traced on the CPU with the same equations */
function RayDiagram({ spin }: { spin: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [debounced, setDebounced] = useState(spin)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(spin), 120)
    return () => clearTimeout(t)
  }, [spin])

  const rays = useMemo(() => {
    const out: (TracedRay & { b: number })[] = []
    for (let b = -9; b <= 9.001; b += 0.6) out.push({ ...traceEquatorial(debounced, b, 22, 26), b })
    return out
  }, [debounced])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const size = canvas.clientWidth
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const s = size / 2 / 13
    const X = (x: number) => size / 2 - x * s // rotate 180° so rays enter from the left
    const Y = (y: number) => size / 2 + y * s
    ctx.fillStyle = '#04060f'
    ctx.fillRect(0, 0, size, size)
    const lm = landmarks(debounced)
    const circle = (r: number, stroke: string, dash: number[] = [], fill?: string) => {
      ctx.beginPath()
      ctx.setLineDash(dash)
      ctx.arc(size / 2, size / 2, r * s, 0, Math.PI * 2)
      if (fill) {
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.strokeStyle = stroke
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.lineWidth = 1
    circle(lm.iscoPrograde, 'rgba(255,190,110,.6)', [3, 3])
    circle(lm.photonPrograde, 'rgba(160,190,255,.55)', [2, 3])
    circle(lm.photonRetrograde, 'rgba(160,190,255,.55)', [2, 3])
    circle(lm.ergosphere, 'rgba(200,140,255,.6)', [4, 2], 'rgba(120,70,200,.12)')
    circle(lm.horizon, 'rgba(0,0,0,1)', [], '#000')
    for (const ray of rays) {
      ctx.strokeStyle = ray.fate === 'horizon' ? 'rgba(255,120,90,.8)' : 'rgba(140,200,255,.75)'
      ctx.beginPath()
      ray.path.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))))
      ctx.stroke()
    }
    // spin direction arrow
    ctx.strokeStyle = 'rgba(255,255,255,.6)'
    ctx.beginPath()
    const ra = (lm.horizon + 0.2) * s
    ctx.arc(size / 2, size / 2, ra * 0.6, -0.6, 0.6)
    ctx.stroke()
  }, [rays, debounced])

  return (
    <figure className="lab-diagram">
      <canvas ref={canvasRef} />
      <figcaption>
        Photons arrive from the left with different impact parameters.{' '}
        <span style={{ color: '#ff8a6a' }}>Red</span> ones cross the horizon; <span style={{ color: '#8cc8ff' }}>blue</span> ones escape. Rings: horizon (black), ergosphere (violet), photon orbits (blue), ISCO (orange). Spin makes it lopsided: co-rotating light can skim much closer.
      </figcaption>
    </figure>
  )
}

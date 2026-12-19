import { useEffect, useMemo, useRef, useState } from 'react'
import type { Observable } from '../physics/core/types'
import { keplerOmega, landmarks, traceEquatorial, type TracedRay } from '../physics/kerr/kerr'
import { DEFAULT_KERR, KerrRenderer, type KerrParams } from '../physics/kerr/KerrRenderer'
import { durationOf, lengthOf, MASS_PRESETS } from '../physics/kerr/units'
import { DEFAULT_HOLE_SUNS, TdeDirector, type EventStatus } from '../physics/tde/director'
import { lensImage, type LensTable } from '../physics/tde/lensmap'
import { LensService } from '../physics/tde/lensService'
import { STAR_TYPES } from '../physics/tde/star'
import { tightObstacle } from '../physics/tde/tightStar'
import { Panel, Readouts, Select, Slider, Toggle } from './controls'
import KerrLabels from './KerrLabels'
import TdeHud from './TdeHud'

/** how far back the camera can go, in M */
const MAX_DISTANCE = 80

export default function KerrView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<KerrRenderer | null>(null)
  const [params, setParams] = useState<KerrParams>(DEFAULT_KERR)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [mode, setMode] = useState('')
  const [labels, setLabels] = useState(true)
  const [massId, setMassId] = useState('sgra')
  // stars that stray too close: they arrive at random, or when asked for in the controls
  const [stars, setStars] = useState(true)
  const [starChoice, setStarChoice] = useState('random')
  const [tde, setTde] = useState<EventStatus | null>(null)
  const [canShowStars, setCanShowStars] = useState(true)
  const directorRef = useRef<TdeDirector | null>(null)
  // a ring and a name that follow the incoming star, which is only a few pixels across
  const markerRef = useRef<HTMLDivElement>(null)
  // on a phone the star readout is a strip along the bottom of the image instead of a box at its top left
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 600px)').matches)
  useEffect(() => {
    const q = matchMedia('(max-width: 600px)')
    const on = () => setNarrow(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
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
  const sunsRef = useRef<number | null>(null)
  sunsRef.current = MASS_PRESETS.find((m) => m.id === massId)?.solarMasses ?? null
  const starsRef = useRef({ auto: stars, choice: starChoice })
  starsRef.current = { auto: stars, choice: starChoice }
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
    // star events: the engine that moves the debris, and the lens map that says where it appears
    const light = matchMedia('(max-width: 700px), (pointer: coarse)').matches
    const showStars = renderer.canDrawDebris && !reduce
    setCanShowStars(showStars)
    const director = showStars ? new TdeDirector(light) : null
    renderer.smooth = light ? 0 : 3
    let table: LensTable | null = null
    const lens = showStars
      ? new LensService(light, (t) => {
          table = t
          renderer.setLens(t)
        })
      : null
    directorRef.current = director
    if (director && new URLSearchParams(location.search).get('star') === 'now') director.send('star')
    if (director && new URLSearchParams(location.search).get('planet') === 'now') director.send('planet')
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as Record<string, unknown>).__kerr = { director, renderer }
    // The camera stays where the viewer put it during every event: moving it would make the
    // picture re-trace (and blur) and the lens map recompute frame after frame.
    let statusAt = 0
    let hadStatus = false
    let raf = 0
    let last = performance.now()
    let shownProgress = -1
    // On a screen that refreshes much faster than 60 times a second (120 Hz ProMotion and the like)
    // the ray-traced picture and the gas cannot both be redrawn every refresh: every second one
    // is skipped, so the motion keeps one steady 60 fps cadence instead of stuttering between the
    // two. The screen's rate is measured from the first few frames.
    const intervals: number[] = []
    let fast = false
    let odd = false
    let prevNow = 0
    const loop = (now: number) => {
      if (intervals.length < 30) {
        if (prevNow) intervals.push(now - prevNow)
        prevNow = now
        if (intervals.length === 30) fast = [...intervals].sort((a, b) => a - b)[15] < 11
      }
      odd = !odd
      if (fast && odd) {
        raf = requestAnimationFrame(loop)
        return
      }
      const dt = reduce ? 0 : Math.min(0.05, (now - last) / 1000)
      last = now
      if (director && lens) {
        const p = paramsRef.current
        lens.request(p.spin, p.distance, (p.inclination * Math.PI) / 180)
        lens.tick()
        director.auto = starsRef.current.auto
        director.choice = starsRef.current.choice
        director.update(dt, p.spin, sunsRef.current, p.distance, p.diskOuter, p.speed)
        const e = director.engine
        const pieces = e.collect()
        // A star that has just been torn apart is thousands of pieces packed close together: it
        // needs no filling in, and drawing each piece several times then costs frames
        renderer.setDebrisChildren(light ? (pieces > 6000 ? 1 : 2) : pieces > 8000 ? 1 : pieces > 4000 ? 2 : 4)
        renderer.setDebris(e.render, pieces)
        // the flare follows the power the gas is really giving off: from a millionth of its rest
        // energy per M (nothing to see) to a few ten-thousandths (as bright as it gets)
        renderer.setFlare(director.flare())
        if (e.diskDirty) {
          renderer.setDiskHeat(e.diskHot ? e.disk : null, e.diskPhase)
          e.diskDirty = false
        }
        // the marker sits where the lens map says the star's centre appears
        const marker = markerRef.current
        if (marker) {
          let shown = false
          const k = e.starIndex
          const thc = (p.inclination * Math.PI) / 180
          if (k >= 0 && table && table.spin === p.spin && table.distance === p.distance && Math.abs(table.thetaCam - thc) < 1e-9) {
            const r = e.p.r[k]
            const ph = e.p.ph[k] - (p.azimuth * Math.PI) / 180
            const im = lensImage(table, r, e.p.th[k], ph, 0)
            // not while it is right in front of the lens (the picture fades it out there too)
            const cpsi = Math.sin(e.p.th[k]) * Math.cos(ph) * Math.sin(thc) + Math.cos(e.p.th[k]) * Math.cos(thc)
            const far = p.distance * p.distance + r * r - 2 * p.distance * r * cpsi > 0.17 * p.distance * p.distance
            if (im && im.alpha < 1.2 && far) {
              const t = Math.tan(((p.fov / 2) * Math.PI) / 180)
              const y = (Math.tan(im.alpha) * Math.sin(im.beta)) / t
              const x = (Math.tan(im.alpha) * Math.cos(im.beta)) / t / (canvas.clientWidth / canvas.clientHeight)
              if (Math.abs(x) < 0.97 && Math.abs(y) < 0.95) {
                shown = true
                const px = (x * 0.5 + 0.5) * canvas.clientWidth
                const py = (0.5 - 0.5 * y) * canvas.clientHeight
                marker.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
                // keep the name on the picture: left of the star near the right edge, below it near the top
                marker.classList.toggle('tde-marker-left', px > canvas.clientWidth - 150)
                marker.classList.toggle('tde-marker-below', py < 64)
              }
            }
          }
          marker.style.opacity = shown ? '1' : '0'
        }
        // the readout: a few times a second is plenty
        if (now - statusAt > 200) {
          statusAt = now
          const status = director.status()
          if (status || hadStatus) setTde(status)
          hadStatus = !!status
        }
      }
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
      lens?.dispose()
      directorRef.current = null
      setTde(null)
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
      setParams((p) => ({ ...p, distance: Math.max(8, Math.min(MAX_DISTANCE, p.distance * Math.exp(e.deltaY * 0.001))) }))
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
  const starObstacle = TdeDirector.obstacle(suns)
  const planetObstacle = useMemo(() => TdeDirector.planetObstacle(params.spin, suns), [params.spin, suns])
  // which star types can be shown on a tight orbit, in one take, round this hole
  // (worked out once the spin slider has come to rest: each new spin needs a few orbits traced)
  const [restSpin, setRestSpin] = useState(params.spin)
  useEffect(() => {
    const t = setTimeout(() => setRestSpin(params.spin), 150)
    return () => clearTimeout(t)
  }, [params.spin])
  const tightFits = useMemo(() => STAR_TYPES.filter((t) => tightObstacle(t, restSpin, suns ?? DEFAULT_HOLE_SUNS) === null), [restSpin, suns])
  // a new visitor has to wait until the last one has been dealt with
  const busy = !!tde && tde.phase !== 'afterglow'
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
        {/* while a planet is in orbit its own name moves across the picture: the feature names step aside */}
        {labels && !error && !(tde?.body === 'planet' && tde.phase === 'orbiting') && (
          <KerrLabels
            spin={params.spin}
            inclination={params.inclination}
            distance={params.distance}
            fov={params.fov}
            diskOuter={params.diskOuter}
            doppler={params.doppler}
            clear={!tde ? undefined : narrow ? { w: 0, h: 118, bottom: true } : { w: 268, h: tde.body === 'planet' || tde.tight ? 285 : tde.curveT.length ? 300 : 215 }}
          />
        )}
        {tde && !error && (
          <div ref={markerRef} className="tde-marker" style={{ opacity: 0 }} aria-hidden="true">
            <span className="tde-marker-ring" />
            <span className="tde-marker-label">{tde.body === 'planet' ? tde.type.label : tde.star.label}</span>
          </div>
        )}
        {tde && !error && <TdeHud status={tde} suns={suns} speed={params.speed} />}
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
          <Slider
            label="Camera distance"
            value={params.distance}
            min={8}
            max={MAX_DISTANCE}
            step={0.5}
            onChange={(v) => patch({ distance: v })}
            format={(v) => `${v.toFixed(1)} M`}
          />
          <Slider label="Disk outer edge" value={params.diskOuter} min={6} max={24} step={0.5} onChange={(v) => patch({ diskOuter: v })} format={(v) => `${v.toFixed(1)} M`} />
          <Slider label="Field of view" value={params.fov} min={15} max={80} step={1} onChange={(v) => patch({ fov: v })} format={deg} />
          <Slider label="Exposure" value={params.exposure} min={0.5} max={8} step={0.1} onChange={(v) => patch({ exposure: v })} format={(v) => v.toFixed(1)} />
          <Slider label="Disk time scale" value={params.speed} min={0} max={30} step={1} onChange={(v) => patch({ speed: v })} format={(v) => `${v} M/s`} hint={`How many units of GM/c³ pass per real second.${suns ? ` For this hole, 1 M = ${durationOf(1, suns)}.` : ' For a 10-solar-mass hole, 1 M ≈ 49 µs.'}`} />
          <Toggle label="Doppler beaming and redshift" checked={params.doppler} onChange={(v) => patch({ doppler: v })} hint="Switch off to see the disk as if every part emitted at its rest frequency: the lopsided brightness disappears." />
        </Panel>
        <Panel title="Stars and planets">
          {(starObstacle && planetObstacle) || !canShowStars ? (
            <p className="lab-note lab-note-first">
              {!canShowStars ? 'These events need animation and floating-point rendering, which are switched off or unavailable here.' : starObstacle}
            </p>
          ) : (
            <>
              <Toggle label="Visitors arrive at random" checked={stars} onChange={setStars} hint="Every minute or two a star or a planet strays too close. Its orbit and tilt are drawn at random each time." />
              <Select
                label="Next visitor"
                value={starChoice}
                options={[
                  { value: 'random', label: 'Stars and planets in turn' },
                  ...(planetObstacle ? [] : [{ value: 'planet', label: 'Rocky planet' }]),
                  ...(starObstacle
                    ? []
                    : STAR_TYPES.map((t) => ({ value: t.id, label: tightFits.includes(t) ? t.label : `${t.label} (true size, time-lapse)` }))),
                ]}
                onChange={setStarChoice}
              />
              <div className="lab-star-btns">
                <button type="button" className="lab-btn lab-star-btn" disabled={busy || !!starObstacle} onClick={() => directorRef.current?.send('star')}>
                  <i className="fa-solid fa-star" aria-hidden="true" /> {busy && tde?.body === 'star' ? 'A star is on its way' : 'Send a star'}
                </button>
                <button type="button" className="lab-btn lab-star-btn" disabled={busy || !!planetObstacle} onClick={() => directorRef.current?.send('planet')}>
                  <i className="fa-solid fa-earth-americas" aria-hidden="true" /> {busy && tde?.body === 'planet' ? 'A planet is in orbit' : 'Send a planet'}
                </button>
              </div>
              <p className="lab-note">
                {starObstacle
                  ? starObstacle
                  : suns && suns > 1e8
                    ? 'This hole is so heavy that the tides at its horizon are gentle: a Sun-like star crosses it in one piece and simply vanishes.'
                    : tightFits.length
                      ? `A ${tightFits.map((t) => t.label.toLowerCase().replace('sun-like', 'Sun-like').replace('a-type', 'A-type')).join(' or ')} is shown on a tight orbit, in one unbroken take: drawn enlarged at its true density, torn apart on its first close pass, its stream winds round, runs into itself, forms a ring and drains into the hole. None of it escapes.${STAR_TYPES.length > tightFits.length ? ' A star type marked "true size" comes in from far away instead: about half of it is flung away, the rest falls back over months, shown as a time-lapse.' : ''}`
                      : 'A star is torn apart where the tides beat its own gravity. About half of it is flung away; the rest falls back over months, shown as a time-lapse.'}
                {!suns && ' Star sizes are taken for a hole of 4.3 million Suns.'}
              </p>
              <p className="lab-note">
                {planetObstacle ??
                  'A planet is denser, so it gets closer. On an orbit that sinks a little each lap it is peeled apart: rock first, iron core last. Its gas heats up as it grinds its way in and lights up the disk.'}
                {!suns && !planetObstacle && ' Planet sizes are taken for a hole of 10 million Suns.'}
                {!planetObstacle && ' The camera stays put: zoom out to about 45 M to keep its whole orbit in view. Its laps are shown as a steady time-lapse; the disk keeps its own pace.'}
              </p>
            </>
          )}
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

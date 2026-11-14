import { useEffect, useRef, useState } from 'react'
import { panels, reportUrl } from '../data/vis2026Pipeline'

// Minimal shapes of the run's chart gallery (c-chart-gallery.json)
interface GalleryChart {
  id: string
  chart_title: string
  question: string
  table: string
  spec: Record<string, unknown> & { params?: { bind?: unknown }[]; layer?: unknown; hconcat?: unknown; vconcat?: unknown }
}
interface Gallery {
  charts: GalleryChart[]
  tables: Record<string, unknown[]>
}
type VegaEmbed = (el: HTMLElement, spec: object, opts: object) => Promise<{ view: { finalize(): void } }>

// Load once per page, and only when a visitor first opens Stage C
let ready: Promise<{ gallery: Gallery; embed: VegaEmbed }> | null = null
function loadOnce(toRoot: string) {
  ready ??= (async () => {
    for (const src of panels.vendor) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script')
        s.src = toRoot + src
        s.onload = () => resolve()
        s.onerror = () => reject(new Error(`could not load ${src}`))
        document.head.append(s)
      })
    }
    const gallery = (await (await fetch(toRoot + panels.gallery)).json()) as Gallery
    return { gallery, embed: (window as unknown as { vegaEmbed: VegaEmbed }).vegaEmbed }
  })()
  ready.catch(() => (ready = null)) // allow a retry after a failed load
  return ready
}

// Stage C's popover: pick any of the run's six accepted panels and interact with it live
export default function LivePanels({ toRoot }: { toRoot: string }) {
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState(panels.initial)
  const chartRef = useRef<HTMLDivElement>(null)
  const embed = useRef<VegaEmbed>()

  useEffect(() => {
    let live = true
    loadOnce(toRoot).then(
      (r) => {
        embed.current = r.embed
        if (live) setGallery(r.gallery)
      },
      () => live && setFailed(true)
    )
    return () => {
      live = false
    }
  }, [toRoot])

  const chart = gallery?.charts.find((c) => c.id === selected)

  useEffect(() => {
    if (!chart || !gallery || !chartRef.current || !embed.current) return
    // as the run's own preview does: inline the table, fit the width, and drop legend
    // bindings on layered or concatenated charts (Vega-Lite can't bind those)
    const spec = JSON.parse(JSON.stringify(chart.spec)) as GalleryChart['spec']
    spec.data = { values: gallery.tables[chart.table] }
    const composite = Boolean(spec.layer || spec.hconcat || spec.vconcat)
    if (!spec.hconcat && !spec.vconcat) {
      spec.width = 'container'
      spec.autosize = { type: 'fit', contains: 'padding', resize: true }
    }
    if (composite) spec.params?.forEach((p) => p.bind === 'legend' && delete p.bind)
    let view: { finalize(): void } | null = null
    let current = true
    embed.current(chartRef.current, spec, { actions: false, renderer: 'svg', tooltip: true }).then(
      (r) => (current ? (view = r.view) : r.view.finalize()),
      () => current && setFailed(true)
    )
    return () => {
      current = false
      view?.finalize()
    }
  }, [chart, gallery])

  if (failed)
    return (
      <p className="pop-fine">
        The live chart couldn’t load here.{' '}
        <a href={toRoot + reportUrl} target="_blank" rel="noreferrer">
          Open the interactive report
        </a>{' '}
        instead.
      </p>
    )

  return (
    <>
      <h4>{chart?.chart_title ?? 'Loading the accepted panels…'}</h4>
      <p className="pop-caption">{panels.caption}</p>
      {gallery && (
        <select className="live-select" value={selected} onChange={(e) => setSelected(e.target.value)} aria-label="Panel">
          {gallery.charts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} · {c.chart_title}
            </option>
          ))}
        </select>
      )}
      {chart && <p className="pop-question">“{chart.question}”</p>}
      <div className="live-chart" ref={chartRef} />
      {chart && (
        <>
          <p className="pop-fine">
            Source table: <code>{chart.table}</code>
          </p>
          <details className="live-spec">
            <summary>Accepted visualization specification</summary>
            <pre className="pop-code">{JSON.stringify(chart.spec, null, 2)}</pre>
          </details>
        </>
      )}
      <div className="pop-links">
        <a className="pop-link" href={toRoot + reportUrl} target="_blank" rel="noreferrer">
          Open in the report <i className="fa-solid fa-arrow-up-right-from-square" />
        </a>
        <a className="pop-link" href={toRoot + panels.screenshot.href} target="_blank" rel="noreferrer">
          {panels.screenshot.label} <i className="fa-solid fa-arrow-up-right-from-square" />
        </a>
        <a className="pop-link" href={toRoot + panels.download.href} target="_blank" rel="noreferrer">
          {panels.download.label} <i className="fa-solid fa-arrow-up-right-from-square" />
        </a>
      </div>
    </>
  )
}

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Reveal from './Reveal'
import Lightbox from './Lightbox'
import LivePanels from './LivePanels'
import {
  abstract,
  extraction,
  leaderboard,
  personas,
  report,
  reportUrl,
  run,
  stages,
  validators,
  type RunQuestion,
  type StageId,
} from '../data/vis2026Pipeline'

type Target = { kind: 'stage' | 'check'; id: StageId }
const sameTarget = (a: Target | null, b: Target) => a?.kind === b.kind && a.id === b.id
const HOVER_DELAY = 180 // ms before a hover opens or closes a popover

// "The Work" section of the VIS 2026 award page: the abstract, the pipeline figure — where each
// stage and validator opens the actual output it produced in one run — and the leaderboard
export default function Vis2026Work({ toRoot }: { toRoot: string }) {
  const figureRef = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number>()
  const [open, setOpen] = useState<Target | null>(null)
  const [pinned, setPinned] = useState(false)
  const [place, setPlace] = useState({ left: 0, top: 0, below: true })
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null)

  const close = useCallback(() => {
    setOpen(null)
    setPinned(false)
  }, [])

  // anchor the popover to its trigger, kept inside the figure
  const show = (target: Target, el: HTMLElement, pin = false) => {
    const fig = figureRef.current!.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const width = Math.min(560, fig.width - 16)
    const below = target.kind === 'stage'
    setPlace({
      left: Math.max(8, Math.min(r.left - fig.left, fig.width - width - 8)),
      top: below ? r.top - fig.top + 52 : r.top - fig.top - 8,
      below,
    })
    setOpen(target)
    setPinned(pin)
  }

  const later = (fn: () => void) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(fn, HOVER_DELAY)
  }

  const trigger = (target: Target) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      const el = e.currentTarget
      if (!pinned) later(() => show(target, el))
    },
    onMouseLeave: () => {
      if (!pinned) later(close)
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (!pinned) show(target, e.currentTarget)
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => toggle(target, e.currentTarget),
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      toggle(target, e.currentTarget)
    },
    // the figure's stage columns hold block content, so they're divs acting as buttons
    role: 'button',
    tabIndex: 0,
    'aria-expanded': sameTarget(open, target),
    'aria-controls': 'pipeline-popover',
  })

  // click / tap / Enter pins the popover open, or closes it if it's already pinned there
  const toggle = (target: Target, el: HTMLElement) => {
    window.clearTimeout(timer.current)
    if (sameTarget(open, target) && pinned) close()
    else show(target, el, true)
  }

  // Escape closes; while pinned, so does a click outside the popover and its triggers
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (pinned && !popRef.current?.contains(t) && !(t as Element).closest?.('[aria-controls="pipeline-popover"]')) close()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, pinned, close])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const img = (src: string, alt: string, className?: string) => (
    <button className={`work-img ${className ?? ''}`} onClick={() => setZoom({ src: toRoot + src, alt })} aria-label={`Enlarge: ${alt}`}>
      <img src={toRoot + src} alt={alt} loading="lazy" />
    </button>
  )
  const download = (d: { label: string; href: string }) => (
    <a className="pop-link" href={toRoot + d.href} target="_blank" rel="noreferrer">
      {d.label} <i className="fa-solid fa-arrow-up-right-from-square" />
    </a>
  )

  return (
    <>
      <section className="alt-bg">
        {/* wider than the usual column so the four-stage figure has room, as in the paper */}
        <div className="container wide">
          <Reveal>
            <h2 className="section-title">The Work</h2>
            <p className="work-abstract">{abstract}</p>
          </Reveal>

          <Reveal>
            <div className="pipeline" ref={figureRef}>
              <p className="pipeline-hint">
                Hover over a stage or a validator check to see its actual output from one run ({run.dataset}). Click
                or tap to pin it open.
              </p>
              {/* The paper's pipeline figure, rebuilt in HTML so each part can open its real output */}
              <div className="gvr">
                <div className="gvr-stages">
                  {stages.map((s, i) => (
                    <div
                      key={s.id}
                      className={`gvr-stage${sameTarget(open, { kind: 'stage', id: s.id }) ? ' active' : ''}`}
                      aria-label={`Stage ${s.id}, ${s.name}: show its actual output`}
                      {...trigger({ kind: 'stage', id: s.id })}
                    >
                      <div className="gvr-head">
                        <span>{s.name}</span>
                        <span className="gvr-letter">{s.id}</span>
                      </div>
                      <p className="gvr-role">{s.role}</p>
                      <StageFigure id={s.id} />
                      {i < stages.length - 1 && <span className="gvr-arrow" aria-hidden="true" />}
                    </div>
                  ))}
                </div>
                <div className="gvr-links" aria-hidden="true">
                  {stages.map((s) => (
                    <span key={s.id} />
                  ))}
                </div>
                <div className="gvr-validator">
                  <div className="gvr-validator-head">
                    <strong>Validator</strong> <em>runs at every stage</em>
                  </div>
                  <div className="gvr-validator-grid">
                    {stages.map((s) => (
                      <div
                        key={s.id}
                        className={`gvr-check${sameTarget(open, { kind: 'check', id: s.id }) ? ' active' : ''}`}
                        aria-label={`Validator for stage ${s.id}: show what it caught`}
                        {...trigger({ kind: 'check', id: s.id })}
                      >
                        <span className="gvr-check-stage">
                          Stage {s.id} · {s.name}
                        </span>
                        {validators[s.id].checks.map((c) => (
                          <span className="gvr-check-item" key={c}>
                            {c}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <p className="gvr-note">
                  a failure at any stage returns to the model as a repair instruction, and every stage keeps a valid
                  result to fall back to
                </p>
              </div>

              {open && (
                <div
                  id="pipeline-popover"
                  ref={popRef}
                  className={`pipeline-pop ${place.below ? 'below' : 'above'}`}
                  style={{ left: place.left, top: place.top }}
                  role="dialog"
                  aria-label={open.kind === 'stage' ? `Stage ${open.id} output` : `Validator ${open.id} output`}
                  onMouseEnter={() => window.clearTimeout(timer.current)}
                  onMouseLeave={() => !pinned && later(close)}
                >
                  <div className="pop-bar">
                    <span className="pop-kicker">
                      {open.kind === 'stage' ? `Stage ${open.id}` : `Validator ${open.id}`} · actual run output
                    </span>
                    {!pinned && (
                      <button className="pop-btn" onClick={() => setPinned(true)}>
                        Pin open
                      </button>
                    )}
                    <button className="pop-btn icon" onClick={close} aria-label="Close">
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>
                  <div className="pop-body">
                    {open.kind === 'stage' ? (
                      <StageOutput id={open.id} img={img} download={download} toRoot={toRoot} />
                    ) : (
                      <ValidatorOutput id={open.id} />
                    )}
                  </div>
                </div>
              )}
            </div>
            <p className="work-caption">
              Our multi-agent pipeline for visual data reporting. The Data Extractor (A) converts input datasets into
              actionable tables, the Persona Explorer (B) designs questions for two personas, the Visualization
              Generator (C) creates and frames panels that answer them, and the Report Designer (D) lays the panels out
              into a narrative report. A validator runs at every stage: a failure returns to the model as a repair
              instruction, and every stage keeps a valid result to fall back to.
            </p>
          </Reveal>

          <Reveal>
            <h3 className="work-subtitle">Leaderboard</h3>
            <div className="work-leaderboard">{img(leaderboard.image, 'Final VISxGenAI challenge leaderboard')}</div>
            <p className="work-caption">
              {leaderboard.caption} ·{' '}
              <a href={leaderboard.url} target="_blank" rel="noreferrer">
                Agentic VIS Challenge leaderboard
              </a>
            </p>
          </Reveal>
        </div>
      </section>

      {zoom && <Lightbox items={[zoom]} index={0} onClose={() => setZoom(null)} />}
    </>
  )
}

// The body of each stage column, as drawn in the paper's figure (with the run's corrected facts)
function StageFigure({ id }: { id: StageId }) {
  switch (id) {
    case 'A':
      return (
        <>
          <div className="gvr-box">
            <div className="gvr-label">Input</div>
            <div className="gvr-file">
              <strong>{run.sourceFile}</strong>
              <code>Year,Conference,PaperType,…</code>
            </div>
          </div>
          <div className="gvr-box">
            <div className="gvr-label">Actionable tables</div>
            <table className="gvr-table">
              <thead>
                <tr>
                  <th>year</th>
                  <th>track</th>
                  <th>papers</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1990</td>
                  <td>Vis</td>
                  <td>53</td>
                </tr>
                <tr>
                  <td>2007</td>
                  <td>InfoVis</td>
                  <td>104</td>
                </tr>
                <tr>
                  <td>2024</td>
                  <td>Vis</td>
                  <td>124</td>
                </tr>
              </tbody>
            </table>
            <div className="gvr-note-bar">3,877 source rows · 20 fields retained</div>
            <div className="gvr-note-bar">+ derived analysis tables</div>
          </div>
        </>
      )
    case 'B':
      return (
        <>
          <div className="gvr-box">
            <div className="gvr-label">Personas</div>
            <div className="gvr-persona expert">
              <span className="gvr-dot filled" />
              <span>
                <strong>domain expert</strong>
                <small>depth, mechanism, exceptions</small>
              </span>
            </div>
            <div className="gvr-persona curious">
              <span className="gvr-dot" />
              <span>
                <strong>curious reader</strong>
                <small>orientation, scale, comparison</small>
              </span>
            </div>
          </div>
          <div className="gvr-box">
            <div className="gvr-label">Questions</div>
            <div className="gvr-q-kind guided">guided — main narrative</div>
            <ul className="gvr-qs guided">
              <li>
                <span className="gvr-dot filled sm" /> How did paper volume change?
              </li>
              <li>
                <span className="gvr-dot sm" /> Which tracks grew fastest?
              </li>
            </ul>
            <div className="gvr-q-kind open">open — reader explores</div>
            <ul className="gvr-qs open">
              <li>
                <span className="gvr-dot filled sm" /> Which topics co-occur?
              </li>
              <li>
                <span className="gvr-dot sm" /> Who collaborates most?
              </li>
            </ul>
            <div className="gvr-muted">distinct questions per persona</div>
          </div>
        </>
      )
    case 'C':
      return (
        <>
          <div className="gvr-box">
            <div className="gvr-label">Panel specifications</div>
            <pre className="gvr-code">
              {'{'}
              <K>"mark"</K>:<S>"bar"</S>,{'\n  '}
              <K>"x"</K>: {'{'}
              <K>"field"</K>:<S>"year"</S>
              {'},\n  '}
              <K>"y"</K>: {'{'}
              <K>"aggregate"</K>:<S>"count"</S>
              {'},\n  '}
              <K>"transform"</K>: <span className="p">[{'{'}"filter":…{'}'}]</span>,{'\n  '}
              <K>"summary"</K>:<S>"3× since 1990"</S>
              {'}'}
            </pre>
            <div className="gvr-chip">all panels + framing, one call</div>
          </div>
          <div className="gvr-box">
            <div className="gvr-label">Framed panels</div>
            <div className="gvr-panels">
              <MiniChart kind="bars" />
              <MiniChart kind="lines" />
              <MiniChart kind="stacked" />
            </div>
            <div className="gvr-repair">
              <MiniChart kind="rejected" />
              <span className="gvr-dash-arrow" />
              <MiniChart kind="bars" />
            </div>
            <div className="gvr-reject">rejected: encoded fields C and J do not exist</div>
            <div>redrawn from the stated reason</div>
          </div>
        </>
      )
    case 'D':
      return (
        <>
          <div className="gvr-box">
            <div className="gvr-label">Narrative layout</div>
            <div className="gvr-q-kind guided">guided opening</div>
            <div className="gvr-slot blue">panel 1 · volume over time</div>
            <div className="gvr-slot orange">panel 2 · growth by track</div>
            <div className="gvr-q-kind open">open exploration</div>
            <div className="gvr-slots">
              <div className="gvr-slot red">panel 3</div>
              <div className="gvr-slot teal">panel 4</div>
            </div>
          </div>
          <div className="gvr-box">
            <div className="gvr-label">Report</div>
            <div className="gvr-window">
              <div className="gvr-window-bar">
                <i />
                <i />
                <i />
              </div>
              <strong>IEEE VIS, 1990–2024</strong>
              <span className="gvr-select">Track ▾</span>
              <div className="gvr-panels two">
                <MiniChart kind="bars" />
                <MiniChart kind="tooltip" />
              </div>
              <span className="gvr-line" />
              <span className="gvr-line short" />
            </div>
          </div>
        </>
      )
  }
}

const K = ({ children }: { children: ReactNode }) => <span className="k">{children}</span>
const S = ({ children }: { children: ReactNode }) => <span className="s">{children}</span>

// The small charts in the figure, drawn as in the original
const BLUE = '#5577a5'
const ORANGE = '#e8913a'
const RED = '#d65a5a'
const TEAL = '#7fb8b0'
const GREEN = '#6aa35a'
function MiniChart({ kind }: { kind: 'bars' | 'lines' | 'stacked' | 'rejected' | 'tooltip' }) {
  const axis = <line x1="6" y1="40" x2="84" y2="40" stroke="#c9ccca" strokeWidth="1" />
  return (
    <svg className="gvr-mini" viewBox="0 0 90 46" aria-hidden="true">
      {kind === 'bars' && (
        <>
          {[
            [12, 14, BLUE],
            [30, 24, ORANGE],
            [48, 31, RED],
            [66, 38, TEAL],
          ].map(([x, hgt, c]) => (
            <rect key={x} x={x as number} y={40 - (hgt as number)} width="12" height={hgt as number} fill={c as string} />
          ))}
          {axis}
        </>
      )}
      {kind === 'lines' && (
        <>
          <polyline points="8,36 26,26 44,30 62,14 80,8" fill="none" stroke={BLUE} strokeWidth="2" />
          <polyline points="8,40 26,36 44,33 62,30 80,20" fill="none" stroke={ORANGE} strokeWidth="2" />
          {axis}
        </>
      )}
      {kind === 'stacked' && (
        <>
          {[
            [12, [12, 9, 6]],
            [38, [16, 10, 6]],
            [64, [20, 10, 5]],
          ].map(([x, parts]) => {
            let y = 40
            return (parts as number[]).map((hgt, j) => {
              y -= hgt
              return <rect key={`${x}-${j}`} x={x as number} y={y} width="14" height={hgt} fill={[BLUE, ORANGE, GREEN][j]} />
            })
          })}
          {axis}
        </>
      )}
      {kind === 'rejected' && (
        <>
          {[12, 34, 56].map((x) => (
            <rect key={x} x={x} y="14" width="14" height="26" fill="#d9d9d9" />
          ))}
          <line x1="4" y1="4" x2="86" y2="44" stroke={RED} strokeWidth="2.2" />
          <line x1="86" y1="4" x2="4" y2="44" stroke={RED} strokeWidth="2.2" />
        </>
      )}
      {kind === 'tooltip' && (
        <>
          <polyline points="8,36 26,28 44,31 62,18 82,12" fill="none" stroke={BLUE} strokeWidth="2" />
          <polyline points="8,40 26,37 44,34 62,30 82,26" fill="none" stroke={GREEN} strokeWidth="2" />
          <rect x="44" y="4" width="40" height="11" rx="2" fill="#3d4341" />
          <text x="64" y="12.2" textAnchor="middle" fontSize="7" fill="#fff" fontFamily="Georgia, serif">
            2004 · 174
          </text>
          {axis}
        </>
      )}
    </svg>
  )
}

type Img = (src: string, alt: string, className?: string) => ReactNode
type Download = (d: { label: string; href: string }) => ReactNode

function StageOutput({ id, img, download, toRoot }: { id: StageId; img: Img; download: Download; toRoot: string }) {
  switch (id) {
    case 'A':
      return (
        <>
          <h4>{extraction.headline}</h4>
          <p className="pop-caption">{extraction.caption}</p>
          <div className="pop-stats">
            {extraction.stats.map((s) => (
              <span key={s.label}>
                <strong>{s.value}</strong> {s.label}
              </span>
            ))}
          </div>
          <div className="pop-label">Annual table (excerpt)</div>
          <table className="pop-table">
            <thead>
              <tr>
                <th>year</th>
                <th>count</th>
              </tr>
            </thead>
            <tbody>
              {extraction.annual.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pop-fine">{extraction.annualNote}</p>
          <div className="pop-label">Verified</div>
          <ul className="pop-checks">
            {extraction.checks.map((c) => (
              <li key={c}>
                <i className="fa-solid fa-check" /> {c}
              </li>
            ))}
          </ul>
          {download(extraction.download)}
        </>
      )
    case 'B':
      return (
        <>
          <h4>{personas.headline}</h4>
          <p className="pop-caption">{personas.caption}</p>
          <div className="pop-chips plain">
            {personas.counts.map((c) => (
              <span key={c.label}>
                <strong>{c.value}</strong> {c.label}
              </span>
            ))}
          </div>
          <div className="pop-personas">
            {personas.readers.map((p) => (
              <div className={`pop-persona ${p.tone}`} key={p.name}>
                <div className="pop-label">{p.name}</div>
                <p className="pop-persona-q">{p.featured.text}</p>
                <p className="pop-meta">{questionMeta(p.featured)}</p>
                <details>
                  <summary>Why this question is answerable</summary>
                  <p>{p.featured.because}</p>
                </details>
                <details>
                  <summary>Open-exploration question</summary>
                  <p>
                    <strong>{p.open.text}</strong>
                  </p>
                  <p className="pop-meta">{questionMeta(p.open)}</p>
                  <p>{p.open.because}</p>
                </details>
              </div>
            ))}
          </div>
          <div className="pop-links">{download(personas.download)}</div>
        </>
      )
    case 'C':
      return <LivePanels toRoot={toRoot} />
    case 'D':
      return (
        <>
          <h4>{report.headline}</h4>
          <p className="pop-caption">{report.caption}</p>
          {img(report.image, 'Opening of the generated interactive report')}
          <div className="pop-sequence">
            <div>
              <div className="pop-label">Guided sequence</div>
              <ul>
                {report.guided.map((p) => (
                  <li key={p.id}>
                    <code>{p.id}</code> {p.title}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="pop-label">Open exploration</div>
              <ul>
                {report.open.map((p) => (
                  <li key={p.id}>
                    <code>{p.id}</code> {p.title}
                  </li>
                ))}
              </ul>
              <p className="pop-fine">{report.check}</p>
            </div>
          </div>
          <div className="pop-links">
            <a className="pop-link" href={toRoot + reportUrl} target="_blank" rel="noreferrer">
              Open the interactive report <i className="fa-solid fa-arrow-up-right-from-square" />
            </a>
            {download(report.screenshot)}
            {download(report.download)}
          </div>
        </>
      )
  }
}

// "h1 · guided · medium complexity"
const questionMeta = (q: RunQuestion) => `${q.id} · ${q.kind} · ${q.complexity} complexity`

function ValidatorOutput({ id }: { id: StageId }) {
  const v = validators[id]
  return (
    <>
      <h4>{v.title}</h4>
      {v.rejection && (
        <>
          <div className="pop-label">Recorded rejection</div>
          <pre className="pop-code reject">{v.rejection}</pre>
        </>
      )}
      {v.accepted && (
        <>
          <div className="pop-label">Accepted output</div>
          <div className="pop-accept">{v.accepted}</div>
        </>
      )}
      {v.encoding && (
        <table className="pop-table">
          <thead>
            <tr>
              <th>Channel</th>
              <th>Accepted field (h2)</th>
            </tr>
          </thead>
          <tbody>
            {v.encoding.map((e) => (
              <tr key={e.channel}>
                <td>{e.channel}</td>
                <td>
                  <code>{e.field}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {v.rendered && (
        <>
          <div className="pop-accept">
            <strong>status: ok</strong> — every chart rendered, with no failed charts, no console errors and no
            reported problems.
          </div>
          <div className="pop-chips">
            {v.rendered.map((r) => (
              <span key={r}>
                <i className="fa-solid fa-check" /> {r}
              </span>
            ))}
          </div>
        </>
      )}
      {v.boundary && <p className="pop-fine">{v.boundary}</p>}
      <p className="pop-fine">Source: {v.source}</p>
    </>
  )
}

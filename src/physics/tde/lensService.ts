/**
 * Keeps a lens map ready for the current view. Asks a background worker to trace it (falling
 * back to small slices on the main thread where workers are not available) and hands each
 * finished map to `onTable`.
 */
import { LensBuilder, type LensOptions, type LensTable } from './lensmap'
import type { LensJob, LensResult } from './lens.worker'

/** a quick map first so debris shows up at once, then the full-quality one */
const DESKTOP: LensOptions[] = [{ detail: 0.6, nbeta: 32, n: 48, nr: 48, layers: 1 }, {}]
/** phones keep the small map: direct image only */
const PHONE: LensOptions[] = [{ detail: 0.6, nbeta: 32, n: 48, nr: 48, layers: 1 }]

export class LensService {
  private worker: Worker | null = null
  private id = 0
  private key = ''
  private local: { builder: LensBuilder; stage: number; job: LensJob } | null = null
  /** true once the map for the latest request has fully arrived */
  ready = false

  constructor(private light: boolean, private onTable: (t: LensTable) => void) {
    try {
      this.worker = new Worker(new URL('./lens.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e: MessageEvent<LensResult>) => {
        const r = e.data
        if (r.id !== this.id) return // for a view that has since changed
        this.ready = r.last
        this.onTable(r)
      }
      this.worker.onerror = () => {
        // e.g. blocked by the browser: do the work here instead
        this.worker?.terminate()
        this.worker = null
        const key = this.key
        this.key = ''
        if (key) {
          const [spin, distance, thetaCam] = key.split('|').map(Number)
          this.request(spin, distance, thetaCam)
        }
      }
    } catch {
      this.worker = null
    }
  }

  /** ask for the map of this view; repeated calls with the same view do nothing */
  request(spin: number, distance: number, thetaCam: number): void {
    const key = `${spin}|${distance}|${thetaCam}`
    if (key === this.key) return
    this.key = key
    this.ready = false
    const job: LensJob = { id: ++this.id, spin, distance, thetaCam, stages: this.light ? PHONE : DESKTOP }
    if (this.worker) this.worker.postMessage(job)
    else this.local = { builder: new LensBuilder(spin, distance, thetaCam, job.stages[0]), stage: 0, job }
  }

  /** call once a frame: does a little of the work here when there is no worker */
  tick(budgetMs = 3): void {
    const l = this.local
    if (!l) return
    if (!l.builder.step(budgetMs)) return
    const last = l.stage === l.job.stages.length - 1
    this.ready = last
    this.onTable(l.builder.table)
    if (last) this.local = null
    else {
      l.stage++
      l.builder = new LensBuilder(l.job.spin, l.job.distance, l.job.thetaCam, l.job.stages[l.stage])
    }
  }

  dispose(): void {
    this.worker?.terminate()
    this.worker = null
    this.local = null
  }
}

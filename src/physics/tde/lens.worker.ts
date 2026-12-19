/**
 * Builds lens maps off the main thread, so the page keeps animating while photons are traced.
 * Each request is answered in stages (a quick coarse map first, then the full one); a newer
 * request abandons whatever is in progress.
 */
import { LensBuilder, type LensOptions } from './lensmap'

export interface LensJob {
  id: number
  spin: number
  distance: number
  thetaCam: number
  stages: LensOptions[]
}

export interface LensResult {
  id: number
  stage: number
  last: boolean
  spin: number
  distance: number
  thetaCam: number
  nr: number
  n: number
  layers: number
  lnRmin: number
  lnRmax: number
  data: Float32Array
}

let pending: LensJob | null = null
let running = false
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

async function run(): Promise<void> {
  running = true
  while (pending) {
    const job = pending
    pending = null
    for (let stage = 0; stage < job.stages.length && !pending; stage++) {
      const builder = new LensBuilder(job.spin, job.distance, job.thetaCam, job.stages[stage])
      // work in short slices, looking between them for a newer request
      while (!builder.step(40) && !pending) await breathe()
      if (pending) break
      const t = builder.table
      const out: LensResult = { id: job.id, stage, last: stage === job.stages.length - 1, ...t }
      ;(self as unknown as Worker).postMessage(out, [t.data.buffer])
      await breathe()
    }
  }
  running = false
}

self.onmessage = (e: MessageEvent<LensJob>) => {
  pending = e.data
  if (!running) void run()
}

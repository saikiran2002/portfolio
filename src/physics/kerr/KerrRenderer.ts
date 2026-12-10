/**
 * WebGL2 host for the Kerr ray tracer: compiles the shaders, owns the "photon record" textures
 * and schedules work so the page stays responsive.
 *
 * Tracing is progressive. After any change the whole image is traced at quarter resolution in
 * one go (fast), then the full-resolution record is filled in a strip at a time over the next
 * frames. Turning the camera around the spin axis needs no re-trace at all: spacetime is
 * axisymmetric, so it only rotates the sky and the disk pattern in the shading pass.
 *
 * Every frame the records are shaded into a linear-light (HDR) image, which then goes through a
 * small camera pipeline: bloom, tone curve, edge smoothing. The image is traced at two rays per
 * CSS pixel in each direction whatever the screen, so a standard-density display gets four rays
 * averaged into each of its pixels.
 */
import { landmarks } from './kerr'
import { BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, COMBINED_FRAG, COPY_FRAG, FINAL_FRAG, FXAA_FRAG, SHADE_FRAG, TRACE_FRAG, VERT } from './shaders'

export interface KerrParams {
  /** dimensionless spin a/M, 0 … 0.998 */
  spin: number
  /** camera polar angle from the spin axis, degrees (90 = edge-on) */
  inclination: number
  /** camera azimuth, degrees: free, since it doesn't need a re-trace */
  azimuth: number
  /** camera distance in M */
  distance: number
  /** outer edge of the disk in M */
  diskOuter: number
  /** vertical field of view, degrees */
  fov: number
  /** apply redshift / Doppler beaming */
  doppler: boolean
  exposure: number
  /** time scale: simulated M per real second */
  speed: number
}

export const DEFAULT_KERR: KerrParams = {
  spin: 0.9,
  inclination: 82,
  azimuth: 0,
  distance: 28,
  diskOuter: 14,
  fov: 42,
  doppler: true,
  exposure: 2.4,
  speed: 6,
}

/** Display colour temperature of the hottest gas, in kelvin (see the note on the lab page) */
const TPEAK = 4600
/** How much of the picture's light is spread into the glow round bright gas */
const BLOOM_AMOUNT = 0.14
/** Upper limit on traced pixels, which bounds GPU memory on very large windows */
const MAX_TRACE_PIXELS = 4.2e6

/** A photon record: two float textures (what each ray meets first, and what lies behind that) */
interface Target {
  tex: WebGLTexture
  texB: WebGLTexture
  fbo: WebGLFramebuffer
  w: number
  h: number
}

/** An ordinary colour image the GPU can draw into and read back with smooth filtering */
interface Color {
  tex: WebGLTexture
  fbo: WebGLFramebuffer
  w: number
  h: number
}

type Uniforms = Record<string, WebGLUniformLocation | null>
type Program = { prog: WebGLProgram; u: Uniforms }

export class KerrRenderer {
  readonly gl: WebGL2RenderingContext
  /** false when the GPU can't render to float textures: we fall back to a static single pass */
  readonly progressive: boolean
  params: KerrParams = { ...DEFAULT_KERR }
  /** 0–1, how much of the full-resolution trace is done */
  progress = 0

  private trace?: Program
  private shade?: Program
  private combined?: Program
  private copy?: Program
  private bloomDown?: Program
  private bloomUp?: Program
  private final?: Program
  private fxaa?: Program
  private low: Target | null = null
  private mid: Target | null = null
  private high: Target | null = null
  /** linear-light image at trace resolution, and the coarse previews shaded at their own size */
  private scene: Color | null = null
  private lowHdr: Color | null = null
  private midHdr: Color | null = null
  /** tone-mapped image, input to the edge-smoothing pass */
  private ldr: Color | null = null
  private down: Color[] = []
  private up: Color[] = []
  private noise: WebGLTexture
  /** set when this GPU can't keep the animation smooth at full size: shade at half size instead */
  private economy = false
  /** set false to keep full-size shading whatever the frame rate (the page's ?quality=full) */
  autoEconomy = true
  private slowFrames = 0
  private lastFrame = 0
  private lowDirty = true
  private midCursor = 0 // next row of the half-resolution target to trace
  private cursor = 0 // next row of the high target to trace
  private interacting = false
  private combinedDirty = true
  private simTime = 0
  private quality = 1
  /** traced pixels per frame for the refinement passes */
  private static readonly PIXELS_PER_FRAME = 40000

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL2 is not available')
    this.gl = gl
    this.progressive = !!gl.getExtension('EXT_color_buffer_float')
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    if (this.progressive) {
      this.trace = this.program(TRACE_FRAG)
      this.shade = this.program(SHADE_FRAG)
      this.copy = this.program(COPY_FRAG)
      this.bloomDown = this.program(BLOOM_DOWN_FRAG)
      this.bloomUp = this.program(BLOOM_UP_FRAG)
      this.final = this.program(FINAL_FRAG)
      this.fxaa = this.program(FXAA_FRAG)
    } else {
      this.combined = this.program(COMBINED_FRAG)
    }
    this.noise = this.makeNoise()
    // phones get a lighter trace
    this.quality = matchMedia('(max-width: 700px), (pointer: coarse)').matches ? 0.75 : 1
  }

  private program(frag: string): Program {
    const gl = this.gl
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader error')
      return sh
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag))
    gl.bindAttribLocation(prog, 0, 'aPos')
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link error')
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const u: Uniforms = {}
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(prog, i)!.name
      u[name] = gl.getUniformLocation(prog, name)
    }
    return { prog, u }
  }

  /** a small repeating 3D texture of random numbers (four channels) that the gas turbulence reads */
  private makeNoise(): WebGLTexture {
    const gl = this.gl
    const N = 32
    const data = new Float32Array(N * N * N * 4)
    let seed = 0x9e3779b9
    for (let i = 0; i < data.length; i++) {
      // mulberry32: a fixed seed, so the disk looks the same on every visit
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      data[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_3D, tex)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, N, N, N, 0, gl.RGBA, gl.FLOAT, data)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT)
    return tex
  }

  private makeTarget(w: number, h: number): Target {
    const gl = this.gl
    const make = () => {
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return tex
    }
    const tex = make()
    const texB = make()
    const fbo = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texB, 0)
    // the trace shader writes both records at once (this setting is stored with the framebuffer)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { tex, texB, fbo, w, h }
  }

  private freeTarget(t: Target | null) {
    if (!t) return
    this.gl.deleteTexture(t.tex)
    this.gl.deleteTexture(t.texB)
    this.gl.deleteFramebuffer(t.fbo)
  }

  private makeColor(w: number, h: number, hdr: boolean): Color {
    const gl = this.gl
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const fbo = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { tex, fbo, w, h }
  }

  private freeColor(c: Color | null) {
    if (!c) return
    this.gl.deleteTexture(c.tex)
    this.gl.deleteFramebuffer(c.fbo)
  }

  private freeAll() {
    this.freeTarget(this.low)
    this.freeTarget(this.mid)
    this.freeTarget(this.high)
    for (const c of [this.scene, this.lowHdr, this.midHdr, this.ldr, ...this.down, ...this.up]) this.freeColor(c)
    this.low = this.mid = this.high = null
    this.scene = this.lowHdr = this.midHdr = this.ldr = null
    this.down = []
    this.up = []
  }

  /** CSS size of the canvas; call on layout changes */
  resize(cssW: number, cssH: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(64, Math.round(cssW * dpr * this.quality))
    const h = Math.max(64, Math.round(cssH * dpr * this.quality))
    if (w === this.canvas.width && h === this.canvas.height && (this.high || !this.progressive)) return
    this.canvas.width = w
    this.canvas.height = h
    if (this.progressive) {
      // Trace finer than the canvas where the screen has fewer than two device pixels per CSS
      // pixel; the last pass averages the extra rays down. Dense screens already get 1:1.
      let ss = Math.max(1, 2 / dpr)
      if (w * h * ss * ss > MAX_TRACE_PIXELS) ss = Math.max(1, Math.sqrt(MAX_TRACE_PIXELS / (w * h)))
      const rw = Math.round(w * ss)
      const rh = Math.round(h * ss)
      this.freeAll()
      this.low = this.makeTarget(Math.ceil(rw / 4), Math.ceil(rh / 4))
      this.mid = this.makeTarget(Math.ceil(rw / 2), Math.ceil(rh / 2))
      this.high = this.makeTarget(rw, rh)
      this.scene = this.makeColor(rw, rh, true)
      this.lowHdr = this.makeColor(this.low.w, this.low.h, true)
      this.midHdr = this.makeColor(this.mid.w, this.mid.h, true)
      this.ldr = this.makeColor(rw, rh, false)
      // bloom pyramid: each level half the one before, down to a few pixels across
      let bw = rw
      let bh = rh
      for (let i = 0; i < 7; i++) {
        bw = Math.max(1, bw >> 1)
        bh = Math.max(1, bh >> 1)
        if (Math.min(bw, bh) < 6) break
        this.down.push(this.makeColor(bw, bh, true))
      }
      for (let i = 0; i < this.down.length - 1; i++) this.up.push(this.makeColor(this.down[i].w, this.down[i].h, true))
    }
    this.invalidate()
  }

  setParams(patch: Partial<KerrParams>): void {
    const prev = this.params
    this.params = { ...prev, ...patch }
    const geometric: (keyof KerrParams)[] = ['spin', 'inclination', 'distance', 'diskOuter', 'fov']
    if (geometric.some((k) => patch[k] !== undefined && patch[k] !== prev[k])) this.invalidate()
    else if (!this.progressive) this.combinedDirty = true
  }

  /** while true, only the quick quarter-resolution trace runs */
  setInteracting(on: boolean): void {
    this.interacting = on
  }

  invalidate(): void {
    this.lowDirty = true
    this.midCursor = 0
    this.cursor = 0
    this.progress = 0
    this.combinedDirty = true
  }

  private setTraceUniforms(u: Uniforms, w: number, h: number) {
    const gl = this.gl
    const p = this.params
    const lm = landmarks(p.spin)
    gl.uniform2f(u.uRes, w, h)
    gl.uniform1f(u.uA, p.spin)
    gl.uniform1f(u.uRcam, p.distance)
    gl.uniform1f(u.uThcam, (p.inclination * Math.PI) / 180)
    gl.uniform1f(u.uTanHalfFov, Math.tan(((p.fov / 2) * Math.PI) / 180))
    gl.uniform1f(u.uRin, lm.iscoPrograde)
    gl.uniform1f(u.uRout, p.diskOuter)
    gl.uniform1f(u.uRh, lm.horizon)
    gl.uniform1f(u.uEps, 0.045)
    gl.uniform1f(u.uResEscape, Math.max(p.distance * 1.6, 50))
  }

  private setShadeUniforms(u: Uniforms) {
    const gl = this.gl
    const p = this.params
    gl.uniform1f(u.uTime, this.simTime)
    gl.uniform1f(u.uA, p.spin)
    gl.uniform1f(u.uRin, landmarks(p.spin).iscoPrograde)
    gl.uniform1f(u.uRout, p.diskOuter)
    gl.uniform1f(u.uPhiCam, (p.azimuth * Math.PI) / 180)
    gl.uniform1f(u.uDoppler, p.doppler ? 1 : 0)
    if (u.uExposure) gl.uniform1f(u.uExposure, p.exposure) // only the single-pass fallback tone-maps here
    gl.uniform1f(u.uTpeak, TPEAK)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_3D, this.noise)
    gl.uniform1i(u.uNoise, 2)
  }

  private traceInto(t: Target, y0: number, rows: number) {
    const gl = this.gl
    const { prog, u } = this.trace!
    gl.useProgram(prog)
    this.setTraceUniforms(u, t.w, t.h)
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo)
    gl.viewport(0, 0, t.w, t.h)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, y0, t.w, rows)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.SCISSOR_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  /** advance the disk by dt real seconds and draw */
  frame(dt: number): void {
    const gl = this.gl
    this.simTime += dt * this.params.speed
    if (!this.progressive) {
      // static fallback: the trace is too heavy to redo every frame
      if (!this.combinedDirty) return
      const { prog, u } = this.combined!
      gl.useProgram(prog)
      this.setTraceUniforms(u, this.canvas.width, this.canvas.height)
      this.setShadeUniforms(u)
      gl.viewport(0, 0, this.canvas.width, this.canvas.height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      this.combinedDirty = false
      this.progress = 1
      return
    }
    const low = this.low!
    const mid = this.mid!
    const high = this.high!
    // Refine in three passes (quarter, half, full resolution). Each frame traces a fixed pixel
    // budget so a big canvas never hands the GPU one long draw (which can reset the context).
    const rowsFor = (t: Target) => Math.max(2, Math.ceil(KerrRenderer.PIXELS_PER_FRAME / t.w))
    if (this.lowDirty) {
      this.traceInto(low, 0, low.h)
      this.lowDirty = false
    } else if (!this.interacting && this.midCursor < mid.h) {
      const rows = Math.min(rowsFor(mid), mid.h - this.midCursor)
      this.traceInto(mid, this.midCursor, rows)
      this.midCursor += rows
    } else if (!this.interacting && !this.economy && this.cursor < high.h) {
      const rows = Math.min(rowsFor(high), high.h - this.cursor)
      this.traceInto(high, this.cursor, rows)
      this.cursor += rows
    }
    const midDone = this.midCursor >= mid.h
    const highDone = !this.economy && this.cursor >= high.h
    this.progress = this.economy
      ? Math.min(1, this.midCursor / mid.h)
      : Math.min(1, (this.midCursor / mid.h) * 0.2 + (this.cursor / high.h) * 0.8)
    // Watch the frame rate once the full-size picture is up. If the GPU keeps missing frames
    // (under about 22 a second), drop to shading at half size, which costs a quarter as much.
    const now = performance.now()
    if (highDone && this.lastFrame && now - this.lastFrame < 500) {
      this.slowFrames = now - this.lastFrame > 45 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
      if (this.slowFrames > 45 && this.autoEconomy) this.economy = true
    }
    this.lastFrame = now
    // shade the best finished level, then the finished rows of the level being traced on top
    const base = highDone ? high : midDone ? mid : low
    this.shadeLevel(base, base.h)
    if (!highDone && !(this.economy && midDone)) {
      if (midDone && this.cursor > 0) this.shadeLevel(high, this.cursor)
      else if (!midDone && this.midCursor > 0) this.shadeLevel(mid, this.midCursor)
    }
    this.post()
  }

  /** draw a full-screen triangle into `dst` (null = the canvas), optionally only its lowest rows */
  private draw(dst: Color | null, rows?: number) {
    const gl = this.gl
    const w = dst ? dst.w : this.canvas.width
    const h = dst ? dst.h : this.canvas.height
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null)
    gl.viewport(0, 0, w, h)
    const partial = rows !== undefined && rows < h
    if (partial) {
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, 0, w, Math.max(0, rows))
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (partial) gl.disable(gl.SCISSOR_TEST)
  }

  private bind(unit: number, tex: WebGLTexture, loc: WebGLUniformLocation | null) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(loc, unit)
  }

  /**
   * Shade the lowest `rows` rows of a trace record into the scene image. Coarse levels are shaded
   * at their own size and then stretched smoothly, so a preview looks soft instead of blocky.
   */
  private shadeLevel(t: Target, rows: number) {
    const gl = this.gl
    const scene = this.scene!
    const own = t === this.high ? scene : t === this.mid ? this.midHdr! : this.lowHdr!
    const { prog, u } = this.shade!
    gl.useProgram(prog)
    this.setShadeUniforms(u)
    this.bind(0, t.tex, u.uRecord)
    this.bind(1, t.texB, u.uRecordB)
    this.draw(own, rows)
    if (own === scene) return
    gl.useProgram(this.copy!.prog)
    this.bind(0, own.tex, this.copy!.u.uTex)
    // stop one row short of the trace front, so the smooth stretch never reads a stale row
    this.draw(scene, rows >= t.h ? scene.h : Math.floor(((rows - 1) / t.h) * scene.h))
  }

  /** the camera pipeline: bloom, tone curve, edge smoothing, onto the canvas */
  private post() {
    const gl = this.gl
    const scene = this.scene!
    const ldr = this.ldr!
    // bloom, down: ever smaller, ever blurrier copies of the picture
    let src = scene
    gl.useProgram(this.bloomDown!.prog)
    for (const level of this.down) {
      this.bind(0, src.tex, this.bloomDown!.u.uTex)
      gl.uniform2f(this.bloomDown!.u.uTexel, 1 / src.w, 1 / src.h)
      this.draw(level)
      src = level
    }
    // bloom, up: add them together, from the widest blur to the tightest
    let wide = this.down[this.down.length - 1]
    gl.useProgram(this.bloomUp!.prog)
    for (let i = this.up.length - 1; i >= 0; i--) {
      this.bind(0, this.down[i].tex, this.bloomUp!.u.uBase)
      this.bind(1, wide.tex, this.bloomUp!.u.uWide)
      gl.uniform2f(this.bloomUp!.u.uTexel, 1 / wide.w, 1 / wide.h)
      this.draw(this.up[i])
      wide = this.up[i]
    }
    // sharp image + glow → display colour
    const f = this.final!
    gl.useProgram(f.prog)
    this.bind(0, scene.tex, f.u.uScene)
    this.bind(1, wide.tex, f.u.uBloom)
    gl.uniform1f(f.u.uBloomNorm, 1 / this.down.length)
    gl.uniform1f(f.u.uBloomAmount, BLOOM_AMOUNT)
    gl.uniform1f(f.u.uExposure, this.params.exposure)
    this.draw(ldr)
    // edge smoothing onto the canvas (which also averages the extra rays on standard screens)
    const x = this.fxaa!
    gl.useProgram(x.prog)
    this.bind(0, ldr.tex, x.u.uTex)
    gl.uniform2f(x.u.uTexel, 1 / ldr.w, 1 / ldr.h)
    this.draw(null)
  }

  /**
   * Free GPU resources. Deliberately does not force-lose the context: React (StrictMode, tab
   * switches) can mount the view again on the same canvas, and a lost context can't be reused.
   */
  dispose(): void {
    const gl = this.gl
    if (gl.isContextLost()) return
    this.freeAll()
    gl.deleteTexture(this.noise)
    for (const p of [this.trace, this.shade, this.combined, this.copy, this.bloomDown, this.bloomUp, this.final, this.fxaa]) if (p) gl.deleteProgram(p.prog)
  }
}

import { useEffect, useRef } from 'react'
import { durationOf, formatDuration, lengthOf, SUN_TIME_S } from '../physics/kerr/units'
import { DEFAULT_HOLE_SUNS, eddingtonWatts, starWatts, type EventStatus, type PlanetStatus, type TdeStatus } from '../physics/tde/director'

const YEAR_S = 365.25 * 86400

/** what is going on right now, in a few words */
function headline(s: TdeStatus): string {
  if (s.kind === 'swallow') return s.phase === 'approach' ? 'Falling in: tides too weak to break it' : 'Swallowed whole'
  switch (s.phase) {
    case 'approach':
      return 'Falling toward the hole'
    case 'disruption':
      return s.kind === 'plunge' ? 'Torn apart on its way in' : 'Torn apart by tides'
    case 'away':
      return 'Debris far out on long orbits'
    case 'fallback':
      return 'Debris falling back'
    default:
      return 'Last of the gas draining in'
  }
}

const C2 = 8.98755e16
const SUN_WATTS = 3.828e26

/** a power in units of the Sun's output, in words */
function inSuns(watts: number): string {
  const n = watts / SUN_WATTS
  const two = (x: number) => (x >= 10 ? Math.round(x).toString() : x.toFixed(1))
  if (n >= 1e12) return `${two(n / 1e12)} trillion Suns`
  if (n >= 1e9) return `${two(n / 1e9)} billion Suns`
  if (n >= 1e6) return `${two(n / 1e6)} million Suns`
  return `${Math.round(n).toLocaleString('en-US')} Suns`
}

function planetHeadline(s: PlanetStatus): string {
  if (s.phase !== 'orbiting') return 'Gone: its gas is draining into the hole'
  if (s.whole > 0.97) return s.laps === 0 ? 'In orbit, coming closer each lap' : 'Grazing the edge of what it can survive'
  if (s.layers.length > 1 && s.layers[s.layers.length - 1] < 0.12) return 'Rock stripped away: the iron core is going'
  return 'Being peeled apart, lap after lap'
}

/**
 * Readout for a planet on its last orbits: how much of it is left, how close it comes, and how
 * much power its gas gives off on the way in.
 */
function PlanetHud({ status: s, suns, speed }: { status: PlanetStatus; suns: number | null; speed: number }) {
  const mass = s.holeSuns
  const pct = (x: number) => `${Math.round(100 * Math.max(0, Math.min(1, x)))}%`
  // one M of time for this hole, in seconds
  const unit = mass * SUN_TIME_S
  const watts = (s.power * s.type.massKg * C2) / unit
  const perSecond = Math.max(speed, 0) * s.rate
  const fast = s.rate > 1.05
  const names = s.type.layers.map((l) => l.name.split(' ').pop())
  return (
    <div className={`tde-hud tde-planet${fast ? ' lapsing' : ''}`} role="status" aria-live="off">
      <div className="tde-hud-head">
        <i className="fa-solid fa-earth-americas" aria-hidden="true" />
        <span>
          <strong>{s.type.label}</strong>
          <small>{planetHeadline(s)}</small>
        </span>
      </div>
      <dl className="tde-hud-rows">
        <div title={`A real planet next to a hole this size is far smaller than a pixel. Where it is torn apart depends on its density, not its size, so it is simulated and drawn enlarged at its true density.${suns ? '' : ` Sizes are for a hole of ${(mass / 1e6).toFixed(0)} million Suns.`}`}>
          <dt>Drawn</dt>
          <dd>{Math.round(s.scale.enlarged).toLocaleString('en-US')}× life size</dd>
        </div>
        <div title="The hole's tide beats the planet's own gravity at about this distance: r_t = (3M / 4πρ)^(1/3). A planet with no strength starts to lose its outer layers on passes inside about 1.7 r_t.">
          <dt>Tidal radius</dt>
          <dd>
            {s.scale.tidal.toFixed(1)} M<small>{lengthOf(s.scale.tidal, mass)}</small>
          </dd>
        </div>
        <div title="How far the planet's centre is from the hole now, and the closest it has come. Its orbit is made to sink a little each lap.">
          <dt>
            Distance<span className="tde-more"> / closest</span>
          </dt>
          <dd>
            {s.distance !== null ? s.distance.toFixed(1) : '–'}
            <span className="tde-more"> / {s.closest.toFixed(1)}</span>
            {s.distance !== null ? ' M' : <span className="tde-more"> M</span>}
          </dd>
        </div>
        <div title="How much of the planet is still held together by its own gravity. The light rock goes first, the dense iron core last.">
          <dt>Still together</dt>
          <dd>
            {pct(s.whole)}
            <small>{s.layers.map((v, k) => `${names[k]} ${pct(v)}`).join(' · ')}</small>
          </dd>
        </div>
        <div className="tde-more" title="Share of the planet now orbiting the hole as debris, and share that has crossed the horizon.">
          <dt>Loose / swallowed</dt>
          <dd>
            {pct(s.loose)} / {pct(s.swallowed)}
          </dd>
        </div>
        {s.vMax > 0 && (
          <div className="tde-more" title="Highest speed of the planet's centre so far, measured by observers at rest where it is.">
            <dt>Top speed</dt>
            <dd>{Math.round(s.vMax * 100)}% of light</dd>
          </div>
        )}
        <div title="Orbital energy that the planet's debris is turning into heat, and so into light, as it grinds its way in: for a planet of Earth's mass, in units of the Sun's output. In all, a few percent of the planet's rest energy m c² is released.">
          <dt>
            Power<span className="tde-more"> released</span>
          </dt>
          <dd>
            {watts > SUN_WATTS ? inSuns(watts) : '–'}
            {s.energy > 5e-4 && <small>{(100 * s.energy).toFixed(1)}% of m c² so far</small>}
          </dd>
        </div>
        {perSecond > 0 && (
          <div className="tde-clock" title="A lap takes minutes at the disk's usual pace, so the planet and its debris are shown as a steady time-lapse. The disk keeps its own pace.">
            <dt>
              {fast ? (
                <>
                  <span className="tde-more">Shown </span>
                  {s.rate.toFixed(1)}× faster
                </>
              ) : (
                'Clock'
              )}
            </dt>
            <dd>1 s = {formatDuration(perSecond * unit)}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

/**
 * Readout for a star being disrupted: what kind of star, the numbers of its orbit, the calendar
 * (which runs as a time-lapse while the debris is away) and the fall-back curve.
 */
export default function TdeHud({ status, suns, speed }: { status: EventStatus; suns: number | null; speed: number }) {
  if (status.body === 'planet') return <PlanetHud status={status} suns={suns} speed={speed} />
  if (status.tight) return <TightHud status={status} suns={suns} speed={speed} />
  const s = status
  const c = s.counts
  // star sizes are real, so real units are always known; with "any mass" they assume Sagittarius A*
  const mass = suns ?? DEFAULT_HOLE_SUNS
  const pct = (x: number) => `${Math.round((100 * x) / Math.max(c.total, 1))}%`
  const torn = s.phase !== 'approach' && s.kind !== 'swallow'
  // one second of watching, in the hole's own time
  const perSecond = Math.max(speed, 0) * s.lapse
  const lapsing = s.lapse > 1.5

  return (
    <div className={`tde-hud${lapsing ? ' lapsing' : ''}`} role="status" aria-live="off">
      <div className="tde-hud-head">
        <i className="fa-solid fa-star" aria-hidden="true" />
        <span>
          <strong>{s.star.label}</strong>
          <small>{headline(s)}</small>
        </span>
      </div>
      <dl className="tde-hud-rows">
        <div title="Inside this distance the hole's tides beat the star's own gravity: r_t = R (M/m)^(1/3).">
          <dt>Tidal radius</dt>
          <dd>
            {s.tidal.toFixed(1)} M<small>{lengthOf(s.tidal, mass)}</small>
          </dd>
        </div>
        {s.kind === 'disrupt' && s.pericenter !== null && (
          <div title="Closest point of the star's orbit. β is how many times deeper than the tidal radius it goes.">
            <dt>Closest approach</dt>
            <dd>
              {s.pericenter.toFixed(1)} M<small>β = {s.beta?.toFixed(1)}</small>
            </dd>
          </div>
        )}
        {s.kind === 'plunge' && (
          <div title="Its angular momentum is below the capture limit: the orbit has no closest point outside the horizon.">
            <dt>Closest approach</dt>
            <dd>none: it goes in</dd>
          </div>
        )}
        {s.vMax > 0 && (
          <div title="Highest speed of the star's centre so far, measured by observers at rest where it is.">
            <dt>Top speed</dt>
            <dd>{Math.round(s.vMax * 100)}% of light</dd>
          </div>
        )}
        {torn && (
          <div title="Time since the star was torn apart, on a distant observer's clock.">
            <dt>Since disruption</dt>
            <dd>{durationOf(s.eventTime, mass)}</dd>
          </div>
        )}
        {torn && perSecond > 0 && (
          <div className="tde-clock" title="While the debris is away the calendar runs as a time-lapse. Debris near the hole is still shown at watching speed.">
            <dt>{lapsing ? 'Time-lapse' : 'Clock'}</dt>
            <dd>1 s = {formatDuration(perSecond * mass * SUN_TIME_S)}</dd>
          </div>
        )}
        {torn && (
          <div className="tde-more" title="Pieces nearer the hole end up bound to it, pieces farther out fly away for good: about half each.">
            <dt>Bound / flung out</dt>
            <dd>
              {pct(c.bound)} / {pct(c.total - c.bound)}
            </dd>
          </div>
        )}
        {torn && (c.returned > 0 || c.swallowed > 0) && (
          <div className="tde-more" title="How much of the star has come back so far, and how much has crossed the horizon.">
            <dt>Returned / swallowed</dt>
            <dd>
              {pct(c.returned)} / {pct(c.swallowed)}
            </dd>
          </div>
        )}
      </dl>
      {s.curveT.length > 0 && s.kind === 'disrupt' && <FallbackCurve status={s} mass={mass} />}
    </div>
  )
}

/** the rate at which debris returns, against time since disruption, both on logarithmic scales */
function FallbackCurve({ status, mass }: { status: TdeStatus; mass: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { curveT, curveRate, eventTime, tMin, star } = status
  let peak = 0
  for (const v of curveRate) peak = Math.max(peak, v)
  // fraction of the star per M of time → solar masses per year
  const peakRate = (peak * star.mass * YEAR_S) / (mass * SUN_TIME_S)
  // Eddington accretion rate for 10% efficiency: 2.2e-8 solar masses a year per solar mass
  const eddington = peakRate / (2.2e-8 * mass)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !curveT.length) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const x0 = Math.log(curveT[0])
    const x1 = Math.log(curveT[curveT.length - 1])
    const y1 = Math.log(peak * 1.6)
    const y0 = y1 - Math.log(400)
    const X = (t: number) => ((Math.log(t) - x0) / (x1 - x0)) * w
    const Y = (v: number) => h - ((Math.log(Math.max(v, 1e-300)) - y0) / (y1 - y0)) * h
    // the t^(-5/3) law, drawn through the late part of the curve
    const k = Math.floor(curveT.length * 0.8)
    let ref53 = 0
    let cnt = 0
    for (let i = k - 3; i <= k + 3; i++) {
      if (curveRate[i] > 0) {
        ref53 += curveRate[i] * Math.pow(curveT[i], 5 / 3)
        cnt++
      }
    }
    if (cnt) {
      ref53 /= cnt
      ctx.strokeStyle = 'rgba(160,190,255,.55)'
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(X(tMin * 1.5), Y(ref53 * Math.pow(tMin * 1.5, -5 / 3)))
      ctx.lineTo(X(curveT[curveT.length - 1]), Y(ref53 * Math.pow(curveT[curveT.length - 1], -5 / 3)))
      ctx.stroke()
      ctx.setLineDash([])
    }
    // the curve itself, lightly smoothed (it is a count of particles), bright up to the present moment
    const smooth = Array.from(curveRate, (_, i) => {
      const a = curveRate[Math.max(0, i - 1)]
      const b = curveRate[Math.min(curveRate.length - 1, i + 1)]
      return 0.25 * a + 0.5 * curveRate[i] + 0.25 * b
    })
    const line = (upTo: number, style: string, width: number) => {
      ctx.strokeStyle = style
      ctx.lineWidth = width
      ctx.beginPath()
      let started = false
      for (let i = 0; i < curveT.length; i++) {
        if (curveT[i] > upTo || smooth[i] <= 0) continue
        if (started) ctx.lineTo(X(curveT[i]), Y(smooth[i]))
        else ctx.moveTo(X(curveT[i]), Y(smooth[i]))
        started = true
      }
      ctx.stroke()
    }
    line(Infinity, 'rgba(230,236,250,.3)', 1)
    line(eventTime, '#ffc98a', 1.6)
    if (eventTime > curveT[0] && eventTime < curveT[curveT.length - 1]) {
      ctx.strokeStyle = 'rgba(255,255,255,.7)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(X(eventTime), 0)
      ctx.lineTo(X(eventTime), h)
      ctx.stroke()
    }
  }, [curveT, curveRate, peak, tMin, Math.round(Math.log(Math.max(eventTime, 1)) * 40)])

  const rate = `${peakRate >= 10 ? peakRate.toFixed(0) : peakRate.toPrecision(2)} Suns a year`
  const edd = eddington >= 0.1 ? `, ${eddington >= 10 ? eddington.toFixed(0) : eddington.toPrecision(2)} times the Eddington limit` : ''
  return (
    <figure
      className="tde-curve tde-more"
      title={`How fast debris returns to the hole, against time since the disruption (both on logarithmic scales). It peaks at about ${rate}${edd}, then settles onto the t^(-5/3) decline (dashed) that telescopes see in real events.`}
    >
      <canvas ref={ref} />
      <figcaption>
        Fall-back rate, peak {rate}; dashed: t<sup>−5/3</sup>
      </figcaption>
    </figure>
  )
}

function tightHeadline(s: TdeStatus): string {
  const t = s.tight!
  if (s.phase === 'approach') return 'On a tight orbit, swinging in'
  if (s.phase !== 'disruption') return 'The last of its gas is draining in'
  if (t.laps <= 1) return 'Torn apart: its gas is winding round'
  if (s.counts.swallowed < 0.25 * s.counts.total) return 'The stream runs into itself'
  return 'A ring of hot gas, draining into the hole'
}

/**
 * Readout for a star on a tight orbit, followed in one take: how much it is enlarged, its orbit,
 * where its gas is, and the light it gives off (capped at the Eddington limit).
 */
function TightHud({ status: s, suns, speed }: { status: TdeStatus; suns: number | null; speed: number }) {
  const t = s.tight!
  const mass = t.holeSuns
  const c = s.counts
  const pct = (x: number) => `${Math.round((100 * x) / Math.max(c.total, 1))}%`
  const torn = s.phase !== 'approach'
  const unit = mass * SUN_TIME_S
  const raw = starWatts(s.power, s.star, mass)
  const limit = eddingtonWatts(mass)
  const shown = Math.min(raw, limit)
  const perSecond = Math.max(speed, 0) * t.rate
  const fast = t.rate > 1.05
  return (
    <div className={`tde-hud${fast ? ' lapsing' : ''}`} role="status" aria-live="off">
      <div className="tde-hud-head">
        <i className="fa-solid fa-star" aria-hidden="true" />
        <span>
          <strong>{s.star.label}</strong>
          <small>{tightHeadline(s)}</small>
        </span>
      </div>
      <dl className="tde-hud-rows">
        <div title={`A real star here would be a few pixels across. Where it is torn apart depends on its density, not its size, so it is simulated and drawn enlarged at its true density.${suns ? '' : ` Sizes are for a hole of ${(mass / 1e6).toFixed(1)} million Suns.`}`}>
          <dt>Drawn</dt>
          <dd>{Math.round(t.enlarged).toLocaleString('en-US')}× life size</dd>
        </div>
        <div title="Inside this distance the hole's tides beat the star's own gravity: r_t = R (M/m)^(1/3).">
          <dt>Tidal radius</dt>
          <dd>
            {s.tidal.toFixed(1)} M<small>{lengthOf(s.tidal, mass)}</small>
          </dd>
        </div>
        {s.pericenter !== null && (
          <div title="Closest point of the star's orbit. β is how many times deeper than the tidal radius it goes.">
            <dt>Closest approach</dt>
            <dd>
              {s.pericenter.toFixed(1)} M<small>β = {s.beta?.toFixed(1)}</small>
            </dd>
          </div>
        )}
        {torn && (
          <div title="Close passes of the orbit the star was on. Its gas keeps winding round after it has come apart.">
            <dt>Laps</dt>
            <dd>{t.laps}</dd>
          </div>
        )}
        {torn && (
          <div title="Share of the star still orbiting the hole as gas, and share that has crossed the horizon. On a tight orbit none of it escapes.">
            <dt>In orbit / swallowed</dt>
            <dd>
              {pct(c.total - c.swallowed)} / {pct(c.swallowed)}
            </dd>
          </div>
        )}
        {s.vMax > 0 && (
          <div className="tde-more" title="Highest speed of the star's centre so far, measured by observers at rest where it is.">
            <dt>Top speed</dt>
            <dd>{Math.round(s.vMax * 100)}% of light</dd>
          </div>
        )}
        {torn && (
          <div title={`Orbital energy the gas is turning into heat as it runs into itself and spirals in. For a whole star that is far more than can shine out: the light is capped at the Eddington limit of this hole (${inSuns(limit)}), where the radiation itself pushes the gas away; the rest stays trapped in the gas or is blown out as a wind.`}>
            <dt>
              Light<span className="tde-more"> given off</span>
            </dt>
            <dd>
              {shown > SUN_WATTS ? inSuns(shown) : '–'}
              {raw > limit && <small>at the Eddington limit</small>}
              {s.energy > 5e-4 && <small>{(100 * s.energy).toFixed(1)}% of m c² released so far</small>}
            </dd>
          </div>
        )}
        {perSecond > 0 && (
          <div className="tde-clock" title="A lap takes minutes at the disk's usual pace, so the star and its gas are shown as a steady time-lapse. The disk keeps its own pace.">
            <dt>
              {fast ? (
                <>
                  <span className="tde-more">Shown </span>
                  {t.rate.toFixed(1)}× faster
                </>
              ) : (
                'Clock'
              )}
            </dt>
            <dd>1 s = {formatDuration(perSecond * unit)}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

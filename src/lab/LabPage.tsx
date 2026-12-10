import type { ReactNode } from 'react'
import { useTheme } from '../hooks/useTheme'
import KerrView from './KerrView'

type SimId = 'blackhole'

interface SimInfo {
  id: SimId
  title: string
  icon: string
  tagline: string
  physics: ReactNode
}

// The lab shows one simulation for now. Later themes (binary black holes, gravitational waves,
// galaxies, quantum mechanics, tidal disruption, nebulae) plug in here as further entries; the tab
// row and hash routing come back once there is more than one. The solar system view
// (SolarView.tsx, physics/solar) is kept in the code but not shown.
const SIMS: SimInfo[] = [
  {
    id: 'blackhole',
    title: 'Spinning black hole',
    icon: 'fa-solid fa-circle-dot',
    tagline: 'Every pixel is a photon traced backward through Kerr spacetime on your GPU.',
    physics: (
      <>
        <p>
          A rotating black hole of mass M and spin a is described by the <strong>Kerr metric</strong>. In Boyer–Lindquist
          coordinates, with G = c = M = 1, light obeys H = ½ g<sup>μν</sup>p<sub>μ</sub>p<sub>ν</sub> = 0. The metric doesn't
          depend on t or φ, so each photon keeps its energy E and angular momentum L. That leaves four coupled equations:
        </p>
        <pre className="lab-eq">
          {`dr/dλ   = Δ p_r                     dθ/dλ   = p_θ
dφ/dλ   = aP/Δ + T/sin θ            dp_θ/dλ = −T ∂T/∂θ
dp_r/dλ = −½ ∂/∂r ( Δ p_r² − P²/Δ )

Δ = r² − 2r + a²    P = r² + a² − aL    T = L/sin θ − a sin θ`}
        </pre>
        <p>
          For each pixel, the shader sets up the photon in the local frame of a camera that co-rotates with the space around
          it (a zero-angular-momentum observer). It then integrates backward with 4th-order Runge–Kutta, using adaptive steps,
          until the photon hits the disk, falls through the horizon, or escapes to the stars. The same equations run on the
          CPU for the side diagram and the unit tests. Those tests check the Schwarzschild capture radius 3√3 M, the spin
          asymmetry, and that the null constraint is conserved.
        </p>
        <p>
          The disk is a thin layer of gas that ends at the <strong>innermost stable circular orbit</strong>. Its temperature
          follows a thin-disk profile, T ∝ [r⁻³(1 − √(r<sub>in</sub>/r))]<sup>¼</sup>. What you see is shifted by
          g = 1 / [u<sup>t</sup>(1 − ΩL)], which combines gravitational redshift, time dilation and Doppler shift. Brightness
          scales as g⁴, which makes the approaching side blaze. Light from the far side is bent over the top of the shadow.
          The thin ring hugging the shadow is light that circled the hole before reaching you.
        </p>
        <p>
          The gas is a turbulent layer with some thickness, not a painted sheet. Each time a photon's path passes through
          it, the shader samples the gas at three heights along that leaning path, so sheets of gas at different depths
          slide over one another as you change the view. The turbulence is carried round at the Keplerian rate,
          Ω = 1/(r<sup>3/2</sup> + a). Inner gas laps outer gas, which winds the turbulence into trailing streaks, with
          brighter knots riding in it. The gas is partly see-through: each ray records the first two times it passes
          through the disk, so the far side, the stars and the shadow show through the thinner parts.
        </p>
        <p>
          The last step treats that light as a camera would. Bright gas spills a soft glow into its surroundings, as it
          does in any real lens. A film-like response curve fits the huge range of brightness onto a screen. Detail finer
          than a pixel is averaged, and edges are smoothed, so thin features such as the photon ring don't flicker.
        </p>
        <p className="lab-note">
          Simplifications: light is bent as if the gas lay exactly in the equatorial plane, and its thickness is added
          when the picture is coloured; each ray sees at most two passages through the disk; the turbulence is a random
          pattern that is sheared by the rotation, not a fluid simulation; light travel-time differences across the disk are
          ignored; and the picture is adjusted for display: the hottest gas is shown at about 4,600 K so the blue and red
          shifts stay visible, and brightness is gently compressed so the faint side of the disk doesn't vanish next to the
          bright one.
        </p>
      </>
    ),
  },
]

export default function LabPage() {
  const { theme, toggle } = useTheme()
  const sim = SIMS[0]

  return (
    <>
      <nav>
        <div className="nav-inner lab-nav">
          <a className="brand" href="../">
            Naga Datha Saikiran
          </a>
          <button id="theme-toggle" aria-label="Toggle dark mode" onClick={toggle}>
            <i className={theme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun'} />
          </button>
        </div>
      </nav>
      <main className="lab">
        <div className="container wide">
          <a className="back-link" href="../#about">
            <i className="fa-solid fa-arrow-left" /> Back to portfolio
          </a>
          <header className="lab-header">
            <h1>Simulation</h1>
            <p>The real simulation behind the black hole theme on my homepage. It runs live in your browser, and the equations are below.</p>
          </header>
          <h2 className="lab-sim-title">
            <i className={sim.icon} /> {sim.title}
          </h2>
          <p className="lab-tagline">{sim.tagline}</p>
          <KerrView />
          <section className="lab-physics">
            <h2 className="section-title">The physics</h2>
            {sim.physics}
          </section>
        </div>
      </main>
    </>
  )
}

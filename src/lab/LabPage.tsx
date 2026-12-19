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
// galaxies, quantum mechanics, nebulae) plug in here as further entries; the tab row and hash
// routing come back once there is more than one. Stars torn apart by the hole are part of this
// simulation (KerrView, physics/tde). The solar system view (SolarView.tsx, physics/solar) is
// kept in the code but not shown.
const SIMS: SimInfo[] = [
  {
    id: 'blackhole',
    title: 'Spinning black hole',
    icon: 'fa-solid fa-circle-dot',
    tagline: 'Every pixel is a photon traced backward through Kerr spacetime on your GPU. Now and then a star or a planet strays too close and is torn apart.',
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

        <h3 className="lab-sub">When a star comes too close</h3>
        <p>
          Every minute or two a star or a planet strays too close; you can also send one from the controls. A star can meet
          its end in two ways, and both are simulated here. The usual way is for it to fall in from far away, on a
          parabolic orbit of the kind that scatterings in a galactic nucleus produce: it is torn apart in an instant, but
          its gas then takes months to come back. That is described first. The way shown by default, a compact star on a
          tight orbit that is destroyed and swallowed in one unbroken take, comes after it. In both, the star's centre follows a{' '}
          <strong>timelike Kerr geodesic</strong>: the same equations as for light, but for a body with mass
          (g<sup>μν</sup>p<sub>μ</sub>p<sub>ν</sub> = −1), stepped in time with 4th-order Runge–Kutta. So the orbit
          precesses, is dragged round by the spin, and plunges if its angular momentum is below the capture limit, exactly
          as relativity says.
        </p>
        <pre className="lab-eq">
          {`r_t = R (M/m)^(1/3)                 tidal radius: inside it the tide beats the star's gravity
ΔE  ≈ ± G M R / r_t²                spread of orbital energy across the star
t   = 2π G M (−2E)^(−3/2)           time for a bound piece to come back (Kepler)
dM/dt = (dM/dE)(dE/dt) ∝ t^(−5/3)   rate at which the debris returns`}
        </pre>
        <p>
          The star is a polytrope (a Sun-like star, a red dwarf or a hot A-type star, each with its real mass, radius and
          temperature) built from thousands of equal-mass pieces. At the <strong>tidal radius</strong> r<sub>t</sub> the
          hole's tide overcomes the star's own gravity. From there each piece moves on its own geodesic, and the star is
          drawn out along its orbit. A piece on the side nearer the hole sits deeper in the hole's gravity and ends
          up bound to it; a piece on the far side ends up unbound. That is why about half of the star is flung away for
          good, and why the other half comes back spread out over years: the most tightly bound gas first, the rest in a
          tail that declines as t<sup>−5/3</sup>. The curve in the readout is counted from the pieces' actual energies. The
          numbers depend on the hole: for Sagittarius A* a Sun-like star breaks up at about 18 M, while M87* is so
          large that the tidal radius lies inside its horizon and the star is swallowed whole.
        </p>
        <p>
          The first return takes months, so the calendar runs as a time-lapse while the debris is away (the readout shows
          the rate), and the gas near the hole still moves at watching speed. The returning stream swings round the hole,
          and relativity turns its orbit so that it runs into gas still arriving. Where streams cross at high relative
          speed, the pieces share their momentum and the motion that is lost becomes heat. Gas that crosses the disk is
          slowed by it and heats both itself and the disk, which glows there until the heat is radiated away. Gas that
          has lost enough energy to stay near the hole is slowed further, as turbulence does in a real accretion flow, and
          spirals in through the horizon.
        </p>
        <p>
          The debris is lensed like everything else. For each view the photon equations are solved once more, in the
          background, to build a map of where a point anywhere near the hole appears on screen, both directly and by the path round the far
          side of the hole. Each piece of gas is drawn where that map puts it, stretched the way the lens stretches it,
          and coloured by its temperature and by the same shift factor g as the disk, taken from the photon's momentum
          and the gas's own velocity. Stellar gas is opaque, so the pieces are not simply added up: their optical depths
          are summed first, which shows the star and the stream as glowing surfaces with darker edges, and lets thinned-out
          gas turn see-through. Disk gas in front of the debris dims it. Each piece stands for a stretch of gas, not a
          point, so it is drawn as several smaller blobs spread toward its neighbour along the stream (the piece next to
          it in orbital energy), and the stream shows as one continuous body with a fine spray where it is thin. Where
          the gas is thick, its summed optical depth and colour are averaged over a few pixels, so that it reads as smoke
          rather than as the blobs it is drawn with (on phones this step is left out).
        </p>
        <p>
          The colour comes from a temperature with a reason behind it. Each piece is paired with a neighbour along the
          stream, and how far the tide has pulled the pair apart is the stream's local stretch <em>s</em>. The stream's
          width is held by its own gravity, so its density falls as 1/<em>s</em>, and gas that expands without
          exchanging heat cools as T ∝ ρ<sup>2/3</sup>: a stream stretched eight times has cooled by a factor four, from
          the star's white-yellow toward a deep red. Gas squeezed at the closest approach heats the same way, and on top
          of that comes the heat from collisions, the disk and turbulence, radiated over its cooling time. While the gas
          is giving up orbital energy fast (the power in the readout) its hottest parts flare well above the rest. The
          tests check the orbits against known results
          (capture limits, precession, conserved quantities), the energy spread at the tidal radius, the t<sup>−5/3</sup>{' '}
          decline, momentum in collisions, and the lens map against directly traced photons.
        </p>
        <p className="lab-note">
          Simplifications: once the star breaks up, its pieces feel only the hole, not each other's gravity or pressure,
          so the stream is not held as thin as in a full fluid simulation; shocks are treated as sticky collisions
          between pieces, and only inside the region shown; gas that leaves the region on a second orbit is brought back
          at once instead of an orbit later, with its brightness adjusted so that the mix on screen is the true one; the
          drag from the disk and from turbulence are simple friction laws; the disk itself is only heated by the debris,
          not reshaped; light travel-time differences are ignored; gas that passes very close to the camera is faded out;
          the opacity and brightness of the gas are set for display; the stream is only about as wide as the star, a pixel
          or two here, so it is drawn several times wider; the cooling stops at 2000 K, where hydrogen has recombined and
          the gas turns see-through; the smoky texture is a fixed random pattern carried along with each piece of gas,
          not computed turbulence; and the flare is the same dissipated power shown brighter, not a separate
          calculation. A hole of a few solar masses is far smaller than a
          star, so star events are switched off for it.
        </p>

        <h3 className="lab-sub">A star on a tight orbit, in one take</h3>
        <p>
          The far-orbit story cannot be watched in one sitting: the gas is away for months. A star that is already on a
          tight, stretched orbit round the hole can be, and such stars are a real idea: stars that have spiralled in close
          are one explanation for the repeating X-ray eruptions seen from some galaxies. So by default a star is put on
          such an orbit, in the same way as the planet below: a bound Kerr geodesic whose farthest point is twice the
          tidal radius and whose closest point is chosen for the hole's spin, so that the orbit's long axis turns round by
          120° to 200° each lap (for a red dwarf round Sagittarius A* at a spin of 0.9: closest 5.3 M, 137°). The star
          starts whole at its farthest point and is released into pieces where it crosses r<sub>t</sub> on the way in, by
          the same frozen-in rule as above. From then on every piece is followed without a break.
        </p>
        <p>
          On the first pass the star is drawn into a short comet, whips round the hole and swings back out as a growing
          river: the spread of energies across it, about R/r<sub>t</sub>², gives its pieces orbital periods that differ
          by half or more. On the second lap the head of the river comes back round, turned by the spin and by relativity,
          and runs into its own tail. The collisions take the motion out of the gas and turn it into heat, the gas settles
          into a lopsided ring at about one and a half to two times the closest distance, and turbulence then drains the
          ring into the hole, lighting up the disk as it goes. While more energy is released than can shine out, the
          trapped light holds the ring up: it stays puffed up, about 0.3 of its radius high, and thins as the power drops
          below the limit. None of it escapes, unlike the far-orbit case. On the way in
          the gas gives up about the same share of its rest energy as the disk does, around 16% for a spin of 0.9. For a
          whole star that would be some 10<sup>14</sup> Suns, far more than can shine out: radiation that strong pushes the
          gas away. So the light shown is capped at the <strong>Eddington limit</strong> of the hole, 3.3 × 10
          <sup>4</sup> Suns per solar mass of the hole (about 140 billion Suns for Sagittarius A*), and the flare follows
          that capped light. Only star types whose orbit fits the picture are shown this way (round Sagittarius A*, the red
          dwarf); a larger star picked by name comes in from far away, true to size, with its time-lapse.
        </p>
        <p className="lab-note">
          Simplifications: a real star here would be a few pixels across, so it is simulated and drawn about 24 to 32
          times enlarged at its true density, which keeps the tidal radius, and so where it comes apart, unchanged, and
          widens the spread of its gas's orbits by the same factor; the orbit is put there by hand, not grown from a
          history of close encounters; once the star breaks up its pieces feel only the hole, not each other's gravity or
          pressure; shocks are sticky collisions between pieces; the fresh stream, far denser than the disk, passes through
          it unhindered, and only gas that has run into itself is slowed by the disk and by turbulence; the light is capped
          at the Eddington limit rather than worked out from how radiation leaks out of the gas; and the ring's thickness
          while the light is at that limit is set at 0.3 of its radius, not computed from a pressure equation. The other simplifications listed above apply too.
        </p>

        <h3 className="lab-sub">When a planet comes too close</h3>
        <p>
          A planet meets a slower end. Where a body is pulled apart depends only on its density and on the hole's mass,
          and rock and iron are denser than a star, so a planet survives closer in. For Sagittarius A* the tidal radius
          is about 11 M for an Earth-like planet as a whole, 12 M for its rock mantle and 9 M for its iron core. The
          planet shown is on a bound, tilted orbit round the hole: a Kerr geodesic again, found by solving for the speed
          at the far point that gives the wanted closest approach.
        </p>
        <pre className="lab-eq">
          {`r_t = (3M / 4πρ)^(1/3)              tidal radius, from the density ρ alone
r_p < about 1.7 r_t                 a body without strength starts to shed its outer layers
F   = k·overlap − c·(closing speed) push between two touching pieces
dQ/dt = c·(closing speed)²          motion lost in that push: heat (tidal heating)
L   = −dE/dt · m c²                 light from the orbital energy E the gas gives up`}
        </pre>
        <p>
          The planet is a ball of a few thousand equal pieces, iron inside rock. They pull on each other (each is drawn
          toward the centre by the mass that lies closer in) and push each other apart where they touch, like soft
          balls that lose part of their relative motion as heat. That is how rubble piles and tidally disrupted comets
          are modelled, and it is a fair picture of a planet, whose rock is far too weak to matter against its own
          weight. Before the ball is used it is left to settle until gravity and pressure balance; it ends up with
          Earth's proportions, a core holding a third of the mass at twice the mean density. The tide is not put in by
          hand. Every piece follows its own geodesic, and the difference between neighbouring geodesics is the tide; the
          planet's own forces are worked out in its rest frame and added as a change of each piece's 4-momentum.
        </p>
        <p>
          On each close pass the tide stretches the planet along the line to the hole. Material at the two ends is no
          longer held and leaves in <strong>two tails</strong>, one inside the planet's orbit and one outside it. The
          light rock goes first and the dense core holds out longest, as the tidal radii above say it should. What is
          left is kneaded by the tide, and the friction between its pieces heats it by thousands of degrees, so the
          planet glows brighter after every pass (the temperature is capped where rock boils). Left alone it would
          repeat nearly the same orbit for millions of years while gravitational waves slowly shrink it. To show its
          end in a few laps, its closest approach is lowered by about an eighth each time it passes its far point, and
          the planet and its gas are shown as a steady time-lapse, several times faster than the disk, which keeps its
          own pace; the readout says how much. The camera stays where you put it: zoom out to about 45 M to see the
          whole orbit round Sagittarius A*.
        </p>
        <p>
          The gas that comes off spreads out at its speed of sound, runs into itself as relativity turns its orbit, is
          slowed by the disk and by turbulence, and spirals in. The orbital energy it gives up on the way becomes heat
          and then light: the gas glows and so do the patches of disk it hits. By the innermost stable orbit that
          adds up to between 6% of its rest energy m c² (no spin) and 42% (fastest spin), about 16% at a spin of 0.9.
          For a planet of Earth's mass swallowed over a few hours that is the output of billions of Suns, which is the
          power shown in the readout. Planets in front of the disk also hide it: you may catch one crossing as a dark
          dot before the tide has heated it.
        </p>
        <p className="lab-note">
          Simplifications: a real planet here would be far smaller than a pixel, so it is simulated and drawn several
          hundred times enlarged at its true density, which leaves where and how it comes apart unchanged as long as it
          stays small compared with its distance from the hole (its gas is drawn thinner to make up for the size); its
          own gravity is that of a round body, so the pull of its tails on it is left out; pressure is the push between
          touching pieces rather than a full equation of state, and melting and boiling appear only as a cap on the
          temperature; the sinking of the orbit is put in by hand and enormously sped up; and once gas has left the
          planet it is treated like the debris of a star, with the simplifications listed above. Planets are shown for
          holes from about three million to a few tens of millions of Suns: a lighter hole pulls a planet apart far
          outside the picture, and round a heavier one (or one that spins too slowly) no stable orbit comes close
          enough, so the planet falls in whole. With "any mass" selected, planet sizes are taken for ten million Suns.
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

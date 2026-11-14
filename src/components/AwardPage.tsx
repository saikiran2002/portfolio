import { useState, type ReactNode } from 'react'
import Reveal from './Reveal'
import Lightbox from './Lightbox'
import { useTheme } from '../hooks/useTheme'
import { profile, type Award, type AwardDetail } from '../data/content'

interface AwardPageProps {
  award: Award
  detail: AwardDetail
  /** Award-specific sections, shown between the header and the photos; given the path to the site root */
  children?: (toRoot: string) => ReactNode
}

// A standalone page for one award: what it was for, who it was with, and its photos
export default function AwardPage({ award, detail, children }: AwardPageProps) {
  const { theme, toggle } = useTheme()
  const [open, setOpen] = useState<number | null>(null)
  // photo paths are relative to the site root; this page sits `detail.path` deep
  const toRoot = '../'.repeat(detail.path.split('/').filter(Boolean).length)
  const photos = detail.galleries.flatMap((g) => g.photos)
  const href = (h: string) => (/^https?:/.test(h) ? h : toRoot + h)

  return (
    <>
      <nav>
        <div className="nav-inner">
          <a className="brand" href={toRoot}>
            Naga Datha Saikiran
          </a>
          <button id="theme-toggle" aria-label="Toggle dark mode" onClick={toggle}>
            <i className={theme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun'} />
          </button>
        </div>
      </nav>

      <main>
        <section className="award-hero">
          <div className="container">
            <a className="back-link" href={`${toRoot}#awards`}>
              <i className="fa-solid fa-arrow-left" /> Back to portfolio
            </a>
            <Reveal>
              <span className="award-badge">
                <i className="fa-solid fa-trophy" /> {award.category} · {award.date}
              </span>
              <h1>{award.title}</h1>
              <p className="award-event">{detail.event}</p>
              <dl className="award-facts">
                <dt>Work</dt>
                <dd>{detail.work}</dd>
                <dt>Team</dt>
                <dd>{detail.team}</dd>
                <dt>When</dt>
                <dd>{detail.where}</dd>
              </dl>
              <p className="award-summary">{award.description}</p>
              {detail.links ? (
                <div className="award-links">
                  {detail.links.map((l, i) => (
                    <a
                      key={l.label}
                      className={i === 0 ? 'btn' : 'btn btn-outline'}
                      href={href(l.href)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <i className={l.icon} /> {l.label}
                    </a>
                  ))}
                </div>
              ) : (
                award.url && (
                  <a className="btn" href={award.url} target="_blank" rel="noreferrer">
                    View on the IEEE VIS program{' '}
                    <i className="fa-solid fa-arrow-up-right-from-square" style={{ marginLeft: '.4rem' }} />
                  </a>
                )
              )}
            </Reveal>
          </div>
        </section>

        {children?.(toRoot)}

        {detail.galleries.map((g, gi) => (
          // alternate backgrounds; award-specific sections (tinted) come first when present
          <section key={g.title} className={(gi + (children ? 1 : 0)) % 2 === 0 ? 'alt-bg' : undefined}>
            <div className="container">
              <Reveal>
                <h2 className="section-title">{g.title}</h2>
              </Reveal>
              <div className="gallery">
                {g.photos.map((p, i) => (
                  <Reveal key={p.src} delay={i * 0.05}>
                    <button className="gallery-item" onClick={() => setOpen(photos.indexOf(p))}>
                      <img src={toRoot + p.thumb} alt={p.alt} loading="lazy" />
                      <span className="gallery-caption">{p.caption}</span>
                    </button>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer>
        © {new Date().getFullYear()} {profile.name} · <a href={toRoot}>Back to portfolio</a>
      </footer>

      {open !== null && (
        <Lightbox
          items={photos.map((p) => ({ src: toRoot + p.src, alt: p.alt, caption: p.caption }))}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}

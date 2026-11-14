import Reveal from './Reveal'
import { awards, type Award } from '../data/content'

function AwardBody({ award: a }: { award: Award }) {
  // a peek at the award page's photos: the first of each gallery
  const peek = a.detail?.galleries.slice(0, 3).map((g) => g.photos[0]) ?? []
  return (
    <>
      <div className="award-date">{a.date}</div>
      <div>
        <span className="award-badge">
          <i className="fa-solid fa-trophy" /> {a.category}
        </span>
        <h3>
          {a.url && !a.detail ? (
            <a href={a.url} target="_blank" rel="noreferrer">
              {a.title}{' '}
              <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
            </a>
          ) : (
            a.title
          )}
        </h3>
        <p>{a.description}</p>
        {peek.length > 0 && (
          <div className="award-peek">
            {peek.map((p) => (
              <img key={p.thumb} src={p.thumb} alt="" loading="lazy" />
            ))}
          </div>
        )}
        {a.detail && (
          <span className="award-more">
            View photos &amp; details <i className="fa-solid fa-arrow-right" />
          </span>
        )}
      </div>
    </>
  )
}

export default function AwardsSection() {
  return (
    <section id="awards">
      <div className="container">
        <Reveal>
          <h2 className="section-title">Awards</h2>
        </Reveal>
        {awards.map((a, i) => (
          <Reveal key={a.title} delay={i * 0.05}>
            {a.detail ? (
              <a className="award-item award-link" href={a.detail.path}>
                <AwardBody award={a} />
              </a>
            ) : (
              <div className="award-item">
                <AwardBody award={a} />
              </div>
            )}
          </Reveal>
        ))}
      </div>
    </section>
  )
}

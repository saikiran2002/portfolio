import { useState } from 'react'
import Reveal from './Reveal'
import Lightbox from './Lightbox'
import { news, type NewsMedia } from '../data/content'

export default function NewsSection() {
  const years = [...new Set(news.map((n) => n.year))].sort((a, b) => b - a)
  const [active, setActive] = useState<NewsMedia | null>(null)

  return (
    <section id="news" className="alt-bg">
      <div className="container">
        <Reveal>
          <h2 className="section-title">News</h2>
        </Reveal>
        {years.map((year) => (
          <Reveal key={year}>
            <div className="year-group">
              <div className="year-label">{year}</div>
              <div>
                {news
                  .filter((n) => n.year === year)
                  .map((n, i) => (
                    <div className="news-item" key={i}>
                      <span className="date">{n.date}</span>
                      {n.text}
                      {n.media && (
                        <div className="news-media">
                          {n.media.map((m) =>
                            m.thumb ? (
                              <button
                                key={m.url}
                                className={`media-thumb${m.type === 'video' ? ' video' : ''}`}
                                onClick={() => setActive(m)}
                                aria-label={`Open ${m.type}: ${m.label}`}
                                title={m.label}
                              >
                                <img src={m.thumb} alt={m.label} loading="lazy" />
                                {m.type === 'video' && <i className="fa-solid fa-play" aria-hidden="true" />}
                              </button>
                            ) : (
                            <button
                              key={m.url}
                              className="media-link"
                              onClick={() => setActive(m)}
                              aria-label={`Open ${m.type}: ${m.label}`}
                            >
                              <i
                                className={
                                  m.type === 'video' ? 'fa-solid fa-video' : 'fa-solid fa-camera'
                                }
                              />
                              {m.label}
                            </button>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      {active && (
        <Lightbox
          items={[{ src: active.url, alt: active.label, type: active.type }]}
          index={0}
          onClose={() => setActive(null)}
        />
      )}
    </section>
  )
}

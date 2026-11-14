import { useEffect } from 'react'

export interface LightboxItem {
  src: string
  alt: string
  type?: 'photo' | 'video'
  caption?: string
}

interface LightboxProps {
  items: LightboxItem[]
  index: number
  onClose: () => void
  /** Pass to browse between items with arrows and the ← → keys */
  onIndex?: (index: number) => void
}

export default function Lightbox({ items, index, onClose, onIndex }: LightboxProps) {
  const item = items[index]
  const browse = onIndex && items.length > 1 ? onIndex : null
  const count = items.length
  const step = (by: number) => browse?.((index + by + count) % count)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') browse?.((index + 1) % count)
      else if (e.key === 'ArrowLeft') browse?.((index - 1 + count) % count)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [index, count, browse, onClose])

  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true" aria-label={item.alt}>
      <button className="lightbox-close" aria-label="Close" onClick={onClose}>
        <i className="fa-solid fa-xmark" />
      </button>
      {browse && (
        <button
          className="lightbox-nav prev"
          aria-label="Previous photo"
          onClick={(e) => {
            e.stopPropagation()
            step(-1)
          }}
        >
          <i className="fa-solid fa-chevron-left" />
        </button>
      )}
      <figure className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        {item.type === 'video' ? (
          <video src={item.src} controls autoPlay playsInline />
        ) : (
          <img src={item.src} alt={item.alt} />
        )}
        {item.caption && (
          <figcaption>
            {item.caption}
            {browse && (
              <span className="lightbox-count">
                {index + 1} / {items.length}
              </span>
            )}
          </figcaption>
        )}
      </figure>
      {browse && (
        <button
          className="lightbox-nav next"
          aria-label="Next photo"
          onClick={(e) => {
            e.stopPropagation()
            step(1)
          }}
        >
          <i className="fa-solid fa-chevron-right" />
        </button>
      )}
    </div>
  )
}

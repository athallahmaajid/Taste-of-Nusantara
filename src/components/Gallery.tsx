import { useEffect, useRef, useState } from 'react'
import { trapTabKey } from '../lib/focus'
import { resolveImage } from '../lib/format'

interface GalleryItem {
  src: string
  alt: string
}

const GALLERY: GalleryItem[] = [
  { src: 'img/gallery/hero.jpg', alt: 'Hidangan utama lengkap Taste of Nusantara' },
  { src: 'img/gallery/soto-betawi.jpg', alt: 'Soto Betawi' },
  { src: 'img/gallery/es-cendol-dawet.jpg', alt: 'Es Cendol Dawet' },
  { src: 'img/gallery/klepon-gula-aren.jpg', alt: 'Klepon Gula Aren' },
  { src: 'img/gallery/ikan-bakar-dabu-dabu.jpg', alt: 'Ikan Bakar Dabu-dabu' },
  { src: 'img/gallery/nasi-goreng-kampung.jpg', alt: 'Nasi Goreng Kampung' },
  { src: 'img/gallery/ayam-goreng-lengkuas.jpg', alt: 'Ayam Goreng Lengkuas' },
  { src: 'img/gallery/gulai-nangka-muda.jpg', alt: 'Gulai Nangka Muda' },
  { src: 'img/gallery/kue-lapis-tepung.jpg', alt: 'Kue Lapis Tepung' },
  { src: 'img/gallery/bubur-sumsum.jpg', alt: 'Bubur Sumsum' },
  { src: 'img/gallery/lupis.jpg', alt: 'Lupis' },
  { src: 'img/gallery/es-teler.jpg', alt: 'Es Teler' },
  { src: 'img/gallery/Es-Teh.jpg', alt: 'Es Teh' },
  { src: 'img/gallery/es-kelapa-muda.jpg', alt: 'Es Kelapa Muda' },
  { src: 'img/gallery/wedang-jahe.jpg', alt: 'Wedang Jahe' },
]

export function Gallery() {
  const [active, setActive] = useState<GalleryItem | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lightboxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setActive(null)
        return
      }
      if (event.key === 'Tab' && lightboxRef.current) {
        trapTabKey(event, lightboxRef.current)
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      triggerRef.current?.focus()
    }
  }, [active])

  function openLightbox(item: GalleryItem, trigger: HTMLButtonElement) {
    triggerRef.current = trigger
    setActive(item)
  }

  return (
    <section id="galeri" className="my-16 scroll-mt-24">
      <p className="gal-eyebrow">Galeri</p>
      <h2 className="gal-title">Dari dapur ke meja</h2>
      <p className="gal-sub">Klik salah satu gambar untuk melihatnya lebih besar.</p>

      <div className="gal-grid">
        {GALLERY.map((item, index) => (
          <button
            key={item.src}
            type="button"
            className={index === 0 ? 'gal-card gal-card--big' : 'gal-card'}
            onClick={(event) => openLightbox(item, event.currentTarget)}
          >
            <img src={resolveImage(item.src)} alt={item.alt} loading="lazy" />
            <span className="tag">FOTO</span>
          </button>
        ))}
      </div>

      {active && (
        <div
          ref={lightboxRef}
          className="lightbox is-open"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau gambar"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActive(null)
          }}
        >
          <button
            ref={closeRef}
            type="button"
            className="lightbox-close"
            aria-label="Tutup"
            onClick={() => setActive(null)}
          >
            &times;
          </button>
          <img src={resolveImage(active.src)} alt={active.alt} />
          <p className="lightbox-cap">{active.alt}</p>
        </div>
      )}
    </section>
  )
}

import { Link } from 'react-router-dom'
import { Gallery } from '../components/Gallery'
import { ReservationSection } from '../components/ReservationSection'
import { useMenus } from '../context/MenuContext'
import { resolveImage } from '../lib/format'

export function HomePage() {
  const { menus, status } = useMenus()
  const categoryCount = new Set(menus.map((menu) => menu.kategori)).size
  const menuLabel = status === 'ready' ? String(menus.length) : '…'
  const categoryLabel = status === 'ready' ? String(categoryCount) : '…'
  return (
    <div className="mx-auto w-3/4 p-4">
      <section className="hero my-16">
        <div className="flex flex-col justify-end gap-10 md:flex-row-reverse md:justify-between">
          <div className="hero-photo w-full md:w-1/2">
            <img
              src={resolveImage('img/hero.jpg')}
              className="rounded-md"
              alt="Hidangan utama Taste of Nusantara"
            />
          </div>

          <div className="hero-text flex flex-col justify-between gap-6 md:w-1/2">
            <h1>
              Rempah
              <br />
              yang <em>jujur</em>,<br />
              dimasak seperti di rumah.
            </h1>

            <p className="quote">
              &ldquo;Bumbu turun-temurun, disajikan hangat setiap hari.&rdquo;
            </p>

            <p className="desc max-w-3xl">
              Taste of Nusantara menghadirkan kelezatan autentik masakan
              tradisional Indonesia dengan cita rasa khas yang kaya akan rempah.
              Dari rendang yang dimasak perlahan hingga empuk dan meresap, hingga
              es cendol buatan sendiri yang menyegarkan, setiap hidangan dibuat
              dengan bahan pilihan dan penuh perhatian. Semua menu disiapkan
              berdasarkan pesanan untuk menjaga kualitas dan kesegarannya, tanpa
              penggunaan penyedap rasa secara berlebihan. Nikmati kehangatan
              kuliner Nusantara dalam setiap sajian, karena setiap hidangan
              memiliki cerita dan keistimewaan tersendiri.
            </p>

            <div className="btns">
              <Link to="/katalog" className="btn btn-primary">
                Lihat Menu
              </Link>
              <Link to="/#reservasi" className="btn btn-ghost">
                Reservasi Meja
              </Link>
            </div>

            <div className="stats">
              <div>
                <strong>{menuLabel}</strong>
                <span>menu pilihan</span>
              </div>
              <div>
                <strong>{categoryLabel}</strong>
                <span>kategori</span>
              </div>
              <div>
                <strong>10–21</strong>
                <span>jam buka</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ReservationSection />
      <Gallery />
    </div>
  )
}

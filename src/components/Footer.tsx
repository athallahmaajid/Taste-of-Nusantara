import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid mx-auto w-3/4 p-4">
        <div>
          <h3>
            Taste of <span>Nusantara</span>
          </h3>
          <p>Masakan tradisional Indonesia, dimasak seperti di rumah.</p>
        </div>
        <div>
          <h4>Jelajahi</h4>
          <Link to="/katalog">Menu</Link>
          <Link to="/#reservasi">Reservasi</Link>
          <Link to="/#galeri">Galeri</Link>
        </div>
        <div>
          <h4>Kontak</h4>
          <p>
            Jl. Contoh No. 12, Kota Anda
            <br />
            Buka 10.00 – 21.00
            <br />
            0812-3456-7890
          </p>
        </div>
      </div>
      <p className="copy flex flex-row justify-center">
        &copy; 2026 Taste of Nusantara
      </p>
    </footer>
  )
}

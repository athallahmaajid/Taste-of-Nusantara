import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'

export function Navbar() {
  const { count } = useCart()
  const { pathname } = useLocation()

  return (
    <header className="mx-auto w-3/4 p-4">
      <div className="flex flex-wrap flex-row items-center justify-between gap-4">
        <Link className="brand" to="/">
          Taste of Nusantara
        </Link>

        <ul className="nav-links">
          <li>
            <Link to="/katalog">Menu</Link>
          </li>
          <li>
            <Link to="/pesanan">Pesanan Anda</Link>
          </li>
          <li>
            <Link to="/#reservasi">Reservasi</Link>
          </li>
          <li>
            <Link to="/#galeri">Galeri</Link>
          </li>
        </ul>

        <Link
          to="/pesanan"
          className={
            'cart-btn' + (pathname === '/pesanan' ? ' ring-2 ring-[#f0a93a]' : '')
          }
        >
          Pesanan Anda <span>{count}</span>
        </Link>
      </div>
    </header>
  )
}

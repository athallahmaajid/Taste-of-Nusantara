import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const AUTH_BUTTON_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-brown no-underline transition-colors hover:border-rust hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none'

export function Navbar() {
  const { count } = useCart()
  const { isLoggedIn, session, logout } = useAuth()
  const pathname = useLocation().pathname
  const navigate = useNavigate()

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

        <div className="flex items-center gap-2">
          <Link
            to="/pesanan"
            className={
              'cart-btn' + (pathname === '/pesanan' ? ' ring-2 ring-[#f0a93a]' : '')
            }
          >
            Pesanan Anda <span>{count}</span>
          </Link>

          {isLoggedIn ? (
            <button
              type="button"
              className={AUTH_BUTTON_CLASS}
              title={
                session
                  ? `Masuk sebagai ${session.nama || session.email}`
                  : undefined
              }
              onClick={() => {
                logout()
                navigate('/', { replace: true })
              }}
            >
              Keluar
            </button>
          ) : (
            <Link to="/auth" className={AUTH_BUTTON_CLASS}>
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Penjaga rute: halaman hanya bisa diakses bila pengguna sudah masuk.
 * Belum masuk diarahkan ke /auth, dengan alamat tujuan disimpan di state
 * `from` agar setelah login pengguna dikembalikan ke halaman semula.
 */
export function RequireAuth() {
  const { isLoggedIn } = useAuth()
  const location = useLocation()

  if (!isLoggedIn) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}

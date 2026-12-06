import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { SiteLayout } from './components/SiteLayout'
import { RequireAuth } from './components/RequireAuth'
import { AdminPage } from './pages/AdminPage'
import { AuthPage } from './pages/AuthPage'
import { CartPage } from './pages/CartPage'
import { CatalogPage } from './pages/CatalogPage'
import { HomePage } from './pages/HomePage'
import { KelolaPelangganPage } from './pages/KelolaPelangganPage'
import { KelolaReservasiPage } from './pages/KelolaReservasiPage'

function ScrollToHash() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      const element = document.getElementById(id)
      if (element) {
        window.requestAnimationFrame(() =>
          element.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        )
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <>
      <ScrollToHash />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="katalog" element={<CatalogPage />} />
          <Route path="pesanan" element={<CartPage />} />
        </Route>
        <Route path="auth" element={<AuthPage />} />
        <Route element={<RequireAuth />}>
          <Route path="kelola-menu" element={<AdminPage />} />
          <Route path="kelola-pelanggan" element={<KelolaPelangganPage />} />
          <Route path="kelola-reservasi" element={<KelolaReservasiPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

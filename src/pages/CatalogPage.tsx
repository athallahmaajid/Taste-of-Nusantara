import { useMemo, useRef, useState } from 'react'
import { MenuCard } from '../components/MenuCard'
import { MenuDetailModal } from '../components/MenuDetailModal'
import { useCart } from '../context/CartContext'
import { useMenus } from '../context/MenuContext'
import { useToast } from '../context/ToastContext'
import type { Menu } from '../types'

type Filter = 'semua' | 'makanan utama' | 'minuman' | 'makanan penutup'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'makanan utama', label: 'Makanan Utama' },
  { value: 'minuman', label: 'Minuman' },
  { value: 'makanan penutup', label: 'Makanan Penutup' },
]

export function CatalogPage() {
  const [filter, setFilter] = useState<Filter>('semua')
  const [selected, setSelected] = useState<Menu | null>(null)
  const { addItem, changeQuantity } = useCart()
  const { menus, status, error, refresh } = useMenus()
  const { showToast } = useToast()
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const visibleMenus = useMemo(
    () =>
      menus.filter(
        (menu) => filter === 'semua' || menu.kategori.toLowerCase() === filter,
      ),
    [menus, filter],
  )

  function addToCart(menu: Menu, qty: number) {
    addItem(menu.nama, qty, menu.harga)
    showToast(`${menu.nama} (${qty}x) ditambahkan ke Pesanan.`, {
      actionLabel: 'Urungkan',
      onAction: () => changeQuantity(menu.nama, -qty),
    })
  }

  function openDetail(menu: Menu, trigger?: HTMLElement) {
    lastTriggerRef.current = trigger ?? null
    setSelected(menu)
  }

  function closeDetail() {
    setSelected(null)
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus())
  }

  return (
    <div className="mx-auto w-3/4 p-4">
      <header>
        <div className="max-w-2xl text-left">
          <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#1b2f4f]">
            menu
          </span>
          <h1 className="mb-4 font-serif text-4xl font-bold tracking-tight text-[#2c1a0e] md:text-5xl">
            Pilihan dari dapur kami
          </h1>
          <p className="text-sm leading-relaxed text-[#6b5b4b] md:text-base">
            {status === 'ready'
              ? `${menus.length} hidangan tersedia dari dapur kami — masakan utama, minuman, dan pencuci mulut dalam tiga kategori agar mudah dipilih.`
              : 'Masakan utama, minuman, dan pencuci mulut — dikelompokkan dalam tiga kategori agar mudah dipilih.'}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2" id="filter-buttons">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              data-filter={item.value}
              onClick={() => setFilter(item.value)}
              className={
                'filter-btn cursor-pointer rounded-full px-6 py-2 text-sm font-medium shadow-sm transition-all ' +
                (filter === item.value ? 'aktif' : '')
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e4b4ae] bg-[#fdf3f2] px-5 py-4 text-sm leading-relaxed text-[#8a1c12]"
        >
          <p className="m-0">
            <strong>Menu gagal dimuat.</strong> {error}
          </p>
          <button
            type="button"
            onClick={() => {
              void refresh().catch(() => {
                /* pesan error sudah ditampilkan di banner */
              })
            }}
            className="min-h-10 cursor-pointer rounded-full border border-[#c98f87] bg-white px-4 py-2 text-sm font-semibold text-[#8a1c12] transition-colors hover:bg-[#f7e3df]"
          >
            Coba lagi
          </button>
        </div>
      )}

      {status === 'loading' && menus.length === 0 ? (
        <div
          className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          aria-live="polite"
          aria-busy="true"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-lg border border-[#e5d9c3] bg-[#f7efe0] motion-reduce:animate-none"
            />
          ))}
          <span className="sr-only">Memuat menu dari server…</span>
        </div>
      ) : status === 'ready' && visibleMenus.length === 0 ? (
        <p className="mt-10 rounded-lg border border-[#e5d9c3] bg-[#fdfaf3] px-5 py-6 text-center text-sm text-[#6b5b4b]">
          Tidak ada menu pada kategori ini. Coba pilih kategori lain.
        </p>
      ) : (
        <main className="menu-container">
          {visibleMenus.map((menu) => (
            <MenuCard
              key={menu.id}
              menu={menu}
              onOrder={(item) => addToCart(item, 1)}
              onDetail={openDetail}
            />
          ))}
        </main>
      )}

      <MenuDetailModal
        menu={selected}
        onClose={closeDetail}
        onAdd={addToCart}
      />
    </div>
  )
}

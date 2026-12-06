import { useMemo, useRef, useState } from 'react'
import { MenuCard } from '../components/MenuCard'
import { MenuDetailModal } from '../components/MenuDetailModal'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { CATALOG_MENUS } from '../data/menuSeed'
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
  const { showToast } = useToast()
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const visibleMenus = useMemo(
    () =>
      CATALOG_MENUS.filter(
        (menu) => filter === 'semua' || menu.kategori.toLowerCase() === filter,
      ),
    [filter],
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
            15 masakan utama, minuman, dan pencuci mulut — dikelompokkan dalam
            tiga kategori agar mudah dipilih.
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

      <main className="menu-container">
        {visibleMenus.map((menu) => (
          <MenuCard
            key={filter + menu.id}
            menu={menu}
            onOrder={(item) => addToCart(item, 1)}
            onDetail={openDetail}
          />
        ))}
      </main>

      <MenuDetailModal
        menu={selected}
        onClose={closeDetail}
        onAdd={addToCart}
      />
    </div>
  )
}

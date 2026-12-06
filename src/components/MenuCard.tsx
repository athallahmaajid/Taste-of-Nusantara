import { useRef } from 'react'
import { formatRupiah, resolveImage } from '../lib/format'
import type { Menu } from '../types'

interface MenuCardProps {
  menu: Menu
  onOrder: (menu: Menu) => void
  onDetail: (menu: Menu, trigger?: HTMLElement) => void
}

export function MenuCard({ menu, onOrder, onDetail }: MenuCardProps) {
  const detailRef = useRef<HTMLButtonElement>(null)

  return (
    <article
      className="menu-card menu-card--bisa-detail fade-up"
      title={'Klik untuk lihat detail ' + menu.nama}
      onClick={() => onDetail(menu, detailRef.current ?? undefined)}
    >
      <div className="foto-menu">
        <img src={resolveImage(menu.foto)} alt={menu.nama} loading="lazy" />
      </div>

      <div className="isi-menu">
        <span className="kategori">{menu.kategori.toLowerCase()}</span>
        <h2>{menu.nama}</h2>
        <p>{menu.deskripsi}</p>

        <div className="bagian-bawah">
          <span className="harga">{formatRupiah(menu.harga)}</span>
          <button
            ref={detailRef}
            type="button"
            className="detail-btn"
            aria-label={'Lihat detail ' + menu.nama}
            onClick={(event) => {
              event.stopPropagation()
              onDetail(menu, event.currentTarget)
            }}
          >
            Detail
          </button>
          <button
            type="button"
            className="tombol-pesan"
            onClick={(event) => {
              event.stopPropagation()
              onOrder(menu)
            }}
          >
            Pesan
          </button>
        </div>
      </div>
    </article>
  )
}

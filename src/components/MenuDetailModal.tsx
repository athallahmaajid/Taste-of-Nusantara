import { useEffect, useRef, useState } from 'react'
import { trapTabKey } from '../lib/focus'
import { formatRupiah, resolveImage, titleCase } from '../lib/format'
import type { Menu } from '../types'

const MAX_QTY = 10

interface MenuDetailModalProps {
  menu: Menu | null
  onClose: () => void
  onAdd: (menu: Menu, qty: number) => void
}

export function MenuDetailModal({ menu, onClose, onAdd }: MenuDetailModalProps) {
  const [qty, setQty] = useState(1)
  const boxRef = useRef<HTMLDivElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!menu) return

    setQty(1)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    addRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key === 'Tab' && boxRef.current) {
        trapTabKey(event, boxRef.current)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [menu])

  if (!menu) return null

  const subtotal = menu.harga * qty

  return (
    <div
      className="detail-modal is-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-nama"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div ref={boxRef} className="detail-box">
        <div className="detail-wrap">
          <div className="detail-foto">
            {menu.foto ? (
              <img src={resolveImage(menu.foto)} alt={menu.nama} />
            ) : null}
          </div>

          <div className="detail-info">
            <div className="detail-head">
              <div>
                <p className="detail-kategori">{titleCase(menu.kategori)}</p>
                <h2 id="detail-nama">{menu.nama}</h2>
              </div>
              <button
                type="button"
                className="detail-close"
                aria-label="Tutup detail menu"
                onClick={onClose}
              >
                &times;
              </button>
            </div>

            <p className="detail-deskripsi">
              {menu.deskripsi || 'Belum ada deskripsi untuk menu ini.'}
            </p>

            <p className="detail-harga">
              <span>{formatRupiah(menu.harga)}</span> <small>/ porsi</small>
            </p>

            <div className="detail-qty-row">
              <label htmlFor="detail-qty">Jumlah</label>
              <div className="detail-qty">
                <button
                  type="button"
                  aria-label="Kurangi jumlah"
                  disabled={qty <= 1}
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                >
                  &minus;
                </button>
                <input
                  type="number"
                  id="detail-qty"
                  value={qty}
                  min={1}
                  max={MAX_QTY}
                  inputMode="numeric"
                  aria-label="Jumlah porsi"
                  onChange={(event) => {
                    const value = parseInt(event.target.value, 10)
                    if (Number.isNaN(value)) return
                    setQty(Math.min(MAX_QTY, Math.max(1, value)))
                  }}
                />
                <button
                  type="button"
                  aria-label="Tambah jumlah"
                  disabled={qty >= MAX_QTY}
                  onClick={() => setQty((value) => Math.min(MAX_QTY, value + 1))}
                >
                  +
                </button>
              </div>
              <p className="detail-subtotal">
                Subtotal: {formatRupiah(subtotal)}
                {qty > 1 ? ` (${qty} x ${formatRupiah(menu.harga)})` : ''}
              </p>
            </div>

            <div className="detail-actions">
              <button type="button" className="detail-btn-batal" onClick={onClose}>
                Tutup
              </button>
              <button
                ref={addRef}
                type="button"
                className="detail-btn-pesan"
                onClick={() => {
                  onAdd(menu, qty)
                  onClose()
                }}
              >
                Tambah ke Keranjang
              </button>
            </div>

            <p className="detail-note">
              Ditambahkan ke Pesanan Anda, bisa dicek di halaman Pesanan.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { formatRupiah } from '../lib/format'
import { Dialog } from './Dialog'

interface QrisDialogProps {
  open: boolean
  totalPrice: number
  onDone: () => void
  onCancel: () => void
}

export function QrisDialog({ open, totalPrice, onDone, onCancel }: QrisDialogProps) {
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    if (open) setImageError(false)
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      labelledBy="qris-title"
      panelClassName="w-[min(380px,calc(100vw-32px))] p-6 text-center"
    >
      <h3 id="qris-title" className="mb-1.5 text-lg font-semibold text-brown">
        Scan QRIS Pembayaran
      </h3>
      <p className="mb-4 text-[13px] text-[#7a5c4c]">
        Total: <b>{formatRupiah(totalPrice)}</b>
      </p>

      <div className="mb-4 inline-block rounded-lg border border-line bg-white p-3">
        {imageError ? (
          <div className="flex h-[200px] w-[200px] flex-col items-center justify-center gap-2 rounded-md bg-[#faf6ed] p-4 text-center text-xs text-[#7a5c4c]">
            <span className="text-sm font-semibold text-brown">
              Foto QRIS belum tersedia
            </span>
            <span>Silakan hubungi kasir untuk pembayaran.</span>
          </div>
        ) : (
          <img
            src="/img/qris.jpg"
            alt="QRIS Taste of Nusantara"
            className="mx-auto block h-[200px] w-[200px] object-contain"
            onError={() => setImageError(true)}
          />
        )}
      </div>

      <p className="mb-4 text-xs text-[#5a4033]">
        Silakan scan menggunakan m-Banking atau E-Wallet pilihan Anda.
      </p>

      <button
        type="button"
        onClick={onDone}
        className="w-full cursor-pointer rounded-md border-none bg-brown px-6 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-[#3d2614]"
      >
        Saya Sudah Membayar
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="mt-2 w-full cursor-pointer rounded-md border border-line bg-white px-6 py-2 text-[13px] font-semibold text-brown transition-colors hover:border-rust hover:text-rust"
      >
        Batal
      </button>
    </Dialog>
  )
}

import { useEffect, useState } from 'react'
import { formatRupiah } from '../lib/format'
import { Dialog } from './Dialog'

export type PaymentMethod = 'QRIS' | 'Cash'

interface CheckoutDialogProps {
  open: boolean
  tableNumber: string
  totalPrice: number
  notes: string
  items: { name: string; qty: number }[]
  onCancel: () => void
  onConfirm: (method: PaymentMethod) => void
}

export function CheckoutDialog({
  open,
  tableNumber,
  totalPrice,
  notes,
  items,
  onCancel,
  onConfirm,
}: CheckoutDialogProps) {
  const [method, setMethod] = useState<PaymentMethod>('QRIS')

  // Dialog dibuka sebagai pilihan baru setiap kali, sama seperti versi statis.
  useEffect(() => {
    if (open) setMethod('QRIS')
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      labelledBy="checkout-title"
      panelClassName="w-[min(460px,calc(100vw-32px))] p-6"
    >
      <h3
        id="checkout-title"
        className="mb-2 text-center text-lg font-semibold text-brown"
      >
        Konfirmasi Pembayaran
      </h3>
      <p className="mb-4 text-center text-[13px] text-[#7a5c4c]">
        Silakan periksa detail pesanan Anda di bawah ini.
      </p>

      <div className="mb-4 rounded-lg border border-line bg-[#faf6ed] p-3">
        <p className="mb-1 text-[13px]">
          <b>Nomor Meja:</b> {tableNumber}
        </p>
        <p className="mb-1 text-[13px]">
          <b>Menu Dipesan:</b>
        </p>
        <ul className="my-2 list-disc pl-5 text-[13px] text-[#5a4033]">
          {items.map((item) => (
            <li key={item.name}>
              {item.name} ({item.qty}x)
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm font-bold text-brown">
          Total Tagihan: {formatRupiah(totalPrice)}
        </p>
        <p className="mt-1 text-xs text-[#7a5c4c]">
          <b>Catatan:</b> {notes || '-'}
        </p>
      </div>

      <div className="mb-4">
        <span className="mb-1.5 block text-[13px] font-semibold">
          Pilih Metode Pembayaran:
        </span>
        <div className="flex gap-3">
          {(['QRIS', 'Cash'] as const).map((value) => (
            <label
              key={value}
              className="flex flex-1 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-[13px]"
            >
              <input
                type="radio"
                name="payment_method"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value)}
                style={{ accentColor: 'var(--brown)' }}
              />
              {value === 'QRIS' ? 'QRIS' : 'Cash ke Kasir'}
            </label>
          ))}
        </div>
      </div>

      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 cursor-pointer rounded-md border border-brown bg-transparent px-2 py-2 text-sm font-semibold text-brown transition-colors hover:bg-[#f3e8d4]"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => onConfirm(method)}
          className="flex-1 cursor-pointer rounded-md border border-brown bg-brown px-2 py-2 text-sm font-semibold text-cream transition-colors hover:bg-[#3d2614]"
        >
          Kirim Pesanan
        </button>
      </div>
    </Dialog>
  )
}

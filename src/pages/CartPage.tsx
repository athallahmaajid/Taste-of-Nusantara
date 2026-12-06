import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertDialog } from '../components/AlertDialog'
import { CheckoutDialog, type PaymentMethod } from '../components/CheckoutDialog'
import { QrisDialog } from '../components/QrisDialog'
import { useCart } from '../context/CartContext'
import { formatRupiah } from '../lib/format'

interface AlertState {
  message: string
  afterClose?: () => void
}

export function CartPage() {
  const { cart, prices, total, changeQuantity, removeItem, clearCart } = useCart()
  const [tableNumber, setTableNumber] = useState('')
  const [notes, setNotes] = useState('')
  const [alert, setAlert] = useState<AlertState | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [qrisOpen, setQrisOpen] = useState(false)
  const [checkoutTotal, setCheckoutTotal] = useState(0)
  const tableRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const items = useMemo(
    () =>
      Object.entries(cart).map(([name, qty]) => {
        const price = prices[name] ?? 0
        return { name, qty, price, subtotal: price * qty }
      }),
    [cart, prices],
  )

  function handleSubmit() {
    if (!tableNumber.trim()) {
      setAlert({
        message: 'Mohon masukkan nomor meja Anda terlebih dahulu!',
        afterClose: () => tableRef.current?.focus(),
      })
      return
    }

    if (items.length === 0) {
      setAlert({
        message:
          'Keranjang pesanan masih kosong. Silakan pilih menu terlebih dahulu dari Our Menu.',
      })
      return
    }

    setCheckoutTotal(total)
    setCheckoutOpen(true)
  }

  function closeAlert() {
    const after = alert?.afterClose
    setAlert(null)
    after?.()
  }

  function completeOrder(message: string) {
    setAlert({
      message,
      afterClose: () => {
        clearCart()
        navigate('/')
      },
    })
  }

  function handlePayment(method: PaymentMethod) {
    setCheckoutOpen(false)
    if (method === 'QRIS') {
      setQrisOpen(true)
    } else {
      completeOrder(
        'Pesanan berhasil dikirim ke dapur! Silakan lakukan pembayaran ke kasir.',
      )
    }
  }

  return (
    <main className="mx-auto w-3/4 px-4">
      <div
        className="mb-24 mt-12"
        style={{
          background: '#ffffff',
          border: '1px solid var(--line)',
          borderRadius: 8,
          padding: 36,
          boxShadow: '0 4px 12px rgba(44, 26, 14, 0.04)',
        }}
      >
        <h1
          style={{
            fontFamily: 'var(--serif)',
            fontSize: 28,
            color: 'var(--navy)',
            marginBottom: 20,
            borderBottom: '1px solid var(--line)',
            paddingBottom: 12,
          }}
        >
          Ringkasan Pesanan Anda
        </h1>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '14px 20px',
            border: '1px solid var(--line)',
            borderRadius: 6,
            background: '#faf6ed',
            marginBottom: 24,
            width: 'fit-content',
          }}
        >
          <label
            htmlFor="table-number"
            style={{ fontWeight: 600, color: 'var(--brown)', fontSize: 15 }}
          >
            Nomor Meja :
          </label>
          <input
            ref={tableRef}
            id="table-number"
            type="number"
            placeholder="Ketik no..."
            min={1}
            value={tableNumber}
            onChange={(event) => setTableNumber(event.target.value)}
            style={{
              width: 120,
              padding: '8px 12px',
              border: '1px solid var(--sand)',
              borderRadius: 4,
              background: '#fff',
              textAlign: 'center',
              fontWeight: 600,
              fontSize: 15,
            }}
          />
        </div>

        <div
          id="cart-items"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            marginBottom: 32,
          }}
        >
          {items.length === 0 ? (
            <div
              style={{
                padding: 32,
                textAlign: 'center',
                color: 'var(--muted)',
                fontStyle: 'italic',
                background: '#faf6ed',
                borderRadius: 6,
                border: '1px dashed var(--sand)',
              }}
            >
              Keranjang pesanan masih kosong. Silakan pilih menu dari{' '}
              <Link
                to="/katalog"
                style={{ color: 'var(--rust)', textDecoration: 'underline' }}
              >
                Our Menu
              </Link>
              .
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 16,
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  background: '#faf6ed',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <h4
                    style={{
                      fontWeight: 600,
                      color: 'var(--brown)',
                      fontSize: 16,
                      marginBottom: 4,
                    }}
                  >
                    {item.name}
                  </h4>
                  <p style={{ fontSize: 13, color: 'var(--muted)' }}>
                    Harga: {formatRupiah(item.price)}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      border: '1px solid var(--sand)',
                      borderRadius: 4,
                      padding: '4px 10px',
                      background: '#fff',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.name, -1)}
                      aria-label={'Kurangi jumlah ' + item.name}
                      style={{
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        color: 'var(--muted)',
                        border: 'none',
                        background: 'transparent',
                      }}
                    >
                      -
                    </button>
                    <span
                      style={{
                        fontWeight: 600,
                        minWidth: 20,
                        textAlign: 'center',
                      }}
                    >
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.name, 1)}
                      aria-label={'Tambah jumlah ' + item.name}
                      style={{
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        color: 'var(--muted)',
                        border: 'none',
                        background: 'transparent',
                      }}
                    >
                      +
                    </button>
                  </div>

                  <span
                    style={{
                      fontWeight: 600,
                      color: 'var(--brown)',
                      minWidth: 100,
                      textAlign: 'right',
                    }}
                  >
                    {formatRupiah(item.subtotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(item.name)}
                    style={{
                      background: '#fee2e2',
                      color: '#991b1b',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ marginBottom: 32, width: '100%' }}>
          <label
            htmlFor="order-notes"
            style={{
              display: 'block',
              fontWeight: 500,
              marginBottom: 8,
              fontSize: 14,
            }}
          >
            Catatan Khusus Pesanan:
          </label>
          <textarea
            id="order-notes"
            rows={3}
            placeholder="Contoh: Jangan pakai daun bawang..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            style={{
              width: '100%',
              padding: 12,
              border: '1px solid var(--sand)',
              borderRadius: 4,
              background: '#fff',
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid var(--line)',
            paddingTop: 24,
            gap: 16,
          }}
        >
          <div>
            <span
              style={{
                fontSize: 12,
                color: 'var(--muted)',
                display: 'block',
              }}
            >
              Total Keseluruhan Pembayaran
            </span>
            <span
              id="total-price"
              style={{
                fontFamily: 'var(--serif)',
                fontSize: 26,
                color: 'var(--rust)',
              }}
            >
              {formatRupiah(total)}
            </span>
          </div>
          <button
            id="btn-submit-order"
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
          >
            Kirim Pesanan Sekarang
          </button>
        </div>
      </div>

      <AlertDialog
        open={alert !== null}
        message={alert?.message ?? ''}
        onClose={closeAlert}
      />

      <CheckoutDialog
        open={checkoutOpen}
        tableNumber={tableNumber}
        totalPrice={checkoutTotal}
        notes={notes}
        items={items.map((item) => ({ name: item.name, qty: item.qty }))}
        onCancel={() => setCheckoutOpen(false)}
        onConfirm={handlePayment}
      />

      <QrisDialog
        open={qrisOpen}
        totalPrice={checkoutTotal}
        onCancel={() => setQrisOpen(false)}
        onDone={() => {
          setQrisOpen(false)
          completeOrder(
            'Pembayaran QRIS Berhasil! Pesanan Anda telah dikirim ke dapur Taste of Nusantara. Terima kasih!',
          )
        }}
      />
    </main>
  )
}

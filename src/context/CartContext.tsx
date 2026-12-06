import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { sumValues } from '../lib/format'
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage'

type CountRecord = Record<string, number>

interface CartContextValue {
  cart: CountRecord
  prices: CountRecord
  count: number
  total: number
  addItem: (name: string, qty: number, price: number) => void
  changeQuantity: (name: string, delta: number) => void
  setQuantity: (name: string, qty: number) => void
  removeItem: (name: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function sanitizeCounts(value: unknown): CountRecord {
  if (!value || typeof value !== 'object') return {}
  const result: CountRecord = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const qty = Number(raw)
    if (key && Number.isFinite(qty) && qty > 0) result[key] = qty
  }
  return result
}

function sanitizePrices(value: unknown): CountRecord {
  if (!value || typeof value !== 'object') return {}
  const result: CountRecord = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const price = Number(raw)
    if (key && Number.isFinite(price) && price >= 0) result[key] = price
  }
  return result
}

function readCart(): CountRecord {
  return sanitizeCounts(readStorage<unknown>(STORAGE_KEYS.cart, {}))
}

function readPrices(): CountRecord {
  return sanitizePrices(readStorage<unknown>(STORAGE_KEYS.cartPrices, {}))
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CountRecord>(readCart)
  const [prices, setPrices] = useState<CountRecord>(readPrices)

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cart, cart)
  }, [cart])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cartPrices, prices)
  }, [prices])

  // Sinkron antar-tab, sama seperti event "storage" di versi statis.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEYS.cart) setCart(readCart())
      if (event.key === STORAGE_KEYS.cartPrices) setPrices(readPrices())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addItem = useCallback((name: string, qty: number, price: number) => {
    if (!name || qty <= 0) return
    setCart((prev) => ({ ...prev, [name]: (prev[name] ?? 0) + qty }))
    setPrices((prev) => ({ ...prev, [name]: price }))
  }, [])

  const setQuantity = useCallback((name: string, qty: number) => {
    setCart((prev) => {
      const next = { ...prev }
      if (qty <= 0) delete next[name]
      else next[name] = qty
      return next
    })
  }, [])

  const changeQuantity = useCallback(
    (name: string, delta: number) => {
      setCart((prev) => {
        const current = prev[name]
        if (current === undefined) return prev
        const next = { ...prev }
        const updated = current + delta
        if (updated <= 0) delete next[name]
        else next[name] = updated
        return next
      })
    },
    [],
  )

  const removeItem = useCallback((name: string) => {
    setCart((prev) => {
      if (prev[name] === undefined) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }, [])

  const clearCart = useCallback(() => {
    setCart({})
    setPrices({})
  }, [])

  const count = useMemo(() => sumValues(cart), [cart])
  const total = useMemo(
    () =>
      Object.entries(cart).reduce(
        (sum, [name, qty]) => sum + (prices[name] ?? 0) * qty,
        0,
      ),
    [cart, prices],
  )

  const value = useMemo(
    () => ({
      cart,
      prices,
      count,
      total,
      addItem,
      changeQuantity,
      setQuantity,
      removeItem,
      clearCart,
    }),
    [
      cart,
      prices,
      count,
      total,
      addItem,
      changeQuantity,
      setQuantity,
      removeItem,
      clearCart,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart harus dipakai di dalam CartProvider')
  return context
}

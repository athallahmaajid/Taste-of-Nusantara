import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  createMenu as apiCreateMenu,
  deleteMenu as apiDeleteMenu,
  fetchMenus,
  getErrorMessage,
  updateMenu as apiUpdateMenu,
  type MenuPayload,
} from '../lib/api'
import { toMenu } from '../lib/menuStore'
import type { Menu } from '../types'

export type MenuLoadStatus = 'loading' | 'ready' | 'error'

interface MenuContextValue {
  menus: Menu[]
  status: MenuLoadStatus
  error: string | null
  refresh: () => Promise<void>
  createMenu: (payload: MenuPayload) => Promise<Menu>
  updateMenu: (id: string, payload: MenuPayload) => Promise<Menu>
  deleteMenu: (id: string) => Promise<Menu>
}

const MenuContext = createContext<MenuContextValue | null>(null)

export function MenuProvider({ children }: { children: ReactNode }) {
  const [menus, setMenus] = useState<Menu[]>([])
  const [status, setStatus] = useState<MenuLoadStatus>('loading')
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const data = await fetchMenus()
      setMenus(data.map(toMenu))
      setStatus('ready')
    } catch (caught) {
      setError(getErrorMessage(caught))
      setStatus('error')
      throw caught
    }
  }, [])

  useEffect(() => {
    void refresh().catch(() => {
      /* error sudah disimpan di state dan ditampilkan oleh halaman */
    })
  }, [refresh])

  const createMenu = useCallback(async (payload: MenuPayload) => {
    const created = toMenu(await apiCreateMenu(payload))
    setMenus((prev) => [created, ...prev.filter((item) => item.id !== created.id)])
    setStatus('ready')
    setError(null)
    return created
  }, [])

  const updateMenu = useCallback(async (id: string, payload: MenuPayload) => {
    const updated = toMenu(await apiUpdateMenu(id, payload))
    setMenus((prev) => prev.map((item) => (item.id === id ? updated : item)))
    setStatus('ready')
    setError(null)
    return updated
  }, [])

  const deleteMenu = useCallback(async (id: string) => {
    const removed = toMenu(await apiDeleteMenu(id))
    setMenus((prev) => prev.filter((item) => item.id !== id))
    setStatus('ready')
    setError(null)
    return removed
  }, [])

  const value = useMemo(
    () => ({
      menus,
      status,
      error,
      refresh,
      createMenu,
      updateMenu,
      deleteMenu,
    }),
    [menus, status, error, refresh, createMenu, updateMenu, deleteMenu],
  )

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>
}

export function useMenus(): MenuContextValue {
  const context = useContext(MenuContext)
  if (!context) throw new Error('useMenus harus dipakai di dalam MenuProvider')
  return context
}

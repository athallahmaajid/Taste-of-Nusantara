import { MENU_CATEGORIES, MENU_SEED } from '../data/menuSeed'
import type { Menu, MenuCategory } from '../types'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

function sanitizeMenu(item: Menu): Menu {
  const kategori: MenuCategory = MENU_CATEGORIES.includes(item.kategori)
    ? item.kategori
    : 'Makanan Utama'

  return {
    id: String(item.id),
    nama: String(item.nama),
    kategori,
    harga: Number(item.harga) || 0,
    foto: typeof item.foto === 'string' ? item.foto : '',
    status: item.status === 'off' ? 'off' : 'on',
    deskripsi: typeof item.deskripsi === 'string' ? item.deskripsi : '',
  }
}

export function cloneSeed(): Menu[] {
  return MENU_SEED.map((menu) => ({ ...menu }))
}

export function loadMenus(): Menu[] {
  const parsed = readStorage<Menu[] | null>(STORAGE_KEYS.menus, null)
  if (!Array.isArray(parsed)) return cloneSeed()

  const valid = parsed.filter(
    (menu) => menu && typeof menu.id === 'string' && typeof menu.nama === 'string',
  )

  return valid.length > 0 ? valid.map(sanitizeMenu) : cloneSeed()
}

export function saveMenus(menus: Menu[]): boolean {
  return writeStorage(STORAGE_KEYS.menus, menus)
}

export function nextMenuId(menus: Menu[]): string {
  const max = menus.reduce((highest, menu) => {
    const number = parseInt(String(menu.id).replace(/\D/g, ''), 10)
    return !Number.isNaN(number) && number > highest ? number : highest
  }, 0)

  return 'MENU-' + String(max + 1).padStart(3, '0')
}

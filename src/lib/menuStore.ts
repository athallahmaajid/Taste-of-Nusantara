import { MENU_CATEGORIES } from '../data/menuSeed'
import type { Menu, MenuCategory } from '../types'
import type { ApiMenu } from './api'

/**
 * Menormalkan data menu dari server (atau sumber lain) agar selalu sesuai
 * dengan tipe `Menu` yang dipakai komponen UI.
 */
export function sanitizeMenu(item: Menu): Menu {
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

export function toMenu(item: ApiMenu): Menu {
  return sanitizeMenu({
    id: String(item.id),
    nama: item.nama,
    kategori: item.kategori as MenuCategory,
    harga: Number(item.harga),
    foto: typeof item.foto === 'string' ? item.foto : '',
    status: item.status === 'off' ? 'off' : 'on',
    deskripsi: typeof item.deskripsi === 'string' ? item.deskripsi : '',
  })
}

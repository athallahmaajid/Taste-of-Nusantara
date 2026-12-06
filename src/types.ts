export type MenuCategory = 'Makanan Utama' | 'Minuman' | 'Makanan Penutup'

export type MenuStatus = 'on' | 'off'

export interface Menu {
  id: string
  nama: string
  kategori: MenuCategory
  harga: number
  foto: string
  status: MenuStatus
  deskripsi: string
}

export type SortMode = 'nama' | 'harga-asc' | 'harga-desc' | 'kategori'

export type CategoryFilter = 'semua' | MenuCategory

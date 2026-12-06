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

export type TipeMember = 'Reguler' | 'Gold'

export const TIPE_MEMBERS: TipeMember[] = ['Reguler', 'Gold']

export interface Pelanggan {
  id: string
  nama: string
  email: string
  no_hp: string
  tipe_member: TipeMember
  created_at: string
}

export type PelangganSort = 'terbaru' | 'terlama' | 'nama'

export type MemberFilter = 'semua' | TipeMember

export interface Reservasi {
  id: string
  nama: string
  tanggal: string
  jam: string
  jumlah_orang: number
  created_at: string
}

export type ReservasiSort = 'terdekat' | 'terbaru' | 'nama' | 'terbanyak'

export type ReservasiStatus = 'hari-ini' | 'mendatang' | 'selesai'

export type ReservasiStatusFilter = 'semua' | ReservasiStatus

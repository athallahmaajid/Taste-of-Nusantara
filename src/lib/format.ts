export function formatRupiah(value: number): string {
  return 'Rp ' + Number(value).toLocaleString('id-ID')
}

export function titleCase(text: string): string {
  return String(text)
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

/**
 * Seed dan input pengguna memakai path relatif seperti "img/hero.jpg".
 * Di React Router halaman bisa berada di /katalog atau /kelola-menu, jadi
 * path relatif akan salah. Normalisasi ke path absolut dari folder public.
 */
export function resolveImage(src: string): string {
  if (!src) return ''
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) return src
  const clean = src.replace(/^\.?\//, '')
  return `/${clean}`
}

export function sumValues(values: Record<string, number>): number {
  return Object.values(values).reduce((total, value) => total + (Number(value) || 0), 0)
}
